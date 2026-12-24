"""OpenID Connect login (issue #94): a second way into the same session.

An instance whose owner sets ``CSH_OIDC_ISSUER``, ``CSH_OIDC_CLIENT_ID`` and
``CSH_OIDC_CLIENT_SECRET`` offers "Log in with …" next to the profiles' own
passwords. Standard authorization code flow with PKCE: nothing here is
specific to one provider.

**Validating the identity token is delegated to Authlib** (`CodeIDToken`:
issuer, audience, expiry, nonce) and to `joserfc`, its signature library —
never hand-rolled. The three plain HTTP requests go through `httpx`, already
used between paired instances: Authlib's own HTTP client would bring a second
one (`httpx2`) for a single form post.

What a login may do to a profile is in `app/accounts.py::profile_for_identity`.
"""

from __future__ import annotations

import logging
import secrets
from dataclasses import dataclass
from typing import Any
from urllib.parse import quote, urlsplit

import httpx
from authlib.oauth2.rfc6749.parameters import prepare_grant_uri
from authlib.oauth2.rfc7636 import create_s256_code_challenge
from authlib.oidc.core import CodeIDToken
from joserfc import jwt
from joserfc.errors import JoseError
from joserfc.jwk import KeySet
from joserfc.jws import JWSRegistry

from app.config import get_settings

logger = logging.getLogger(__name__)

_TIMEOUT = httpx.Timeout(10.0, connect=5.0)
_SCOPE = "openid email profile"
# Signed with the provider's private key only. Not HS256, where the key is the
# client secret: accepting both families is what makes key confusion possible.
_ALGORITHMS = [
    "RS256", "RS384", "RS512", "PS256", "PS384", "PS512", "ES256", "ES384", "ES512", "EdDSA",
]  # fmt: skip
# Clocks of two home servers are rarely in perfect agreement.
_CLOCK_LEEWAY_S = 60
_MAX_SUBJECT_LENGTH = 255  # OpenID Connect Core §2


class OidcError(Exception):
    """A login that cannot go on. `code` is translated by the login screen
    (`error.<code>`); the details only go to the server's log."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


@dataclass(frozen=True)
class Provider:
    name: str
    issuer: str
    client_id: str
    client_secret: str


@dataclass(frozen=True)
class Flow:
    """One login under way: kept by the browser that started it, in a
    short-lived HttpOnly cookie, and checked when it comes back."""

    state: str
    nonce: str
    verifier: str

    @classmethod
    def new(cls) -> Flow:
        return cls(*(secrets.token_urlsafe(32) for _ in range(3)))

    def to_cookie(self) -> str:
        return ".".join((self.state, self.nonce, self.verifier))

    @classmethod
    def from_cookie(cls, value: str | None) -> Flow | None:
        parts = (value or "").split(".")
        return cls(*parts) if len(parts) == 3 and all(parts) else None


@dataclass(frozen=True)
class Identity:
    """Who the provider says has just logged in."""

    issuer: str
    subject: str
    email: str | None
    email_verified: bool


def provider() -> Provider | None:
    """The configured provider, or None: no OpenID Connect on this instance."""
    settings = get_settings()
    secret = settings.oidc_client_secret.get_secret_value()
    if not (settings.oidc_issuer and settings.oidc_client_id and secret):
        return None
    return Provider(
        name=settings.oidc_name or "OpenID Connect",
        issuer=settings.oidc_issuer,
        client_id=settings.oidc_client_id,
        client_secret=secret,
    )


def warn_if_half_configured() -> None:
    """At startup: a missing variable must not look like "no OpenID Connect"."""
    settings = get_settings()
    given = {
        "CSH_OIDC_ISSUER": bool(settings.oidc_issuer),
        "CSH_OIDC_CLIENT_ID": bool(settings.oidc_client_id),
        "CSH_OIDC_CLIENT_SECRET": bool(settings.oidc_client_secret.get_secret_value()),
    }
    missing = [name for name, is_set in given.items() if not is_set]
    if missing and len(missing) < len(given):
        logger.warning("OpenID Connect login is off: %s not set.", ", ".join(missing))


def authorization_url(provider: Provider, redirect_uri: str, flow: Flow) -> str:
    """Where to send the browser to log in at the provider."""
    with _http_client() as client:
        endpoint = _endpoint(_metadata(client, provider), "authorization_endpoint")
    return prepare_grant_uri(
        endpoint,
        client_id=provider.client_id,
        response_type="code",
        redirect_uri=redirect_uri,
        scope=_SCOPE,
        state=flow.state,
        nonce=flow.nonce,
        code_challenge=create_s256_code_challenge(flow.verifier),
        code_challenge_method="S256",
    )


def identify(provider: Provider, redirect_uri: str, flow: Flow, code: str) -> Identity:
    """Exchange the code the browser came back with for a verified identity."""
    with _http_client() as client:
        metadata = _metadata(client, provider)
        token = _exchange_code(client, provider, metadata, redirect_uri, flow, code)
        claims = _verified_claims(client, provider, metadata, flow, token)
        if "email" not in claims:
            # Allowed by the specification, and what Authelia does: the
            # address is only at the userinfo endpoint.
            claims |= _userinfo(client, metadata, token, claims["sub"])
    email = claims.get("email")
    return Identity(
        issuer=metadata["issuer"],
        subject=claims["sub"],
        email=email if isinstance(email, str) else None,
        # Some providers send the boolean as text.
        email_verified=claims.get("email_verified") in (True, "true"),
    )


def _http_client() -> httpx.Client:
    return httpx.Client(timeout=_TIMEOUT)


def _json_object(response: httpx.Response) -> dict[str, Any]:
    body = response.json()
    if not isinstance(body, dict):
        raise ValueError("not a JSON object")
    return body


def _fetch(client: httpx.Client, url: str, **kwargs: Any) -> dict[str, Any]:
    try:
        return _json_object(client.get(url, **kwargs).raise_for_status())
    except (httpx.HTTPError, httpx.InvalidURL, ValueError) as error:
        logger.warning("OpenID Connect provider: no usable answer from %s: %s", url, error)
        raise OidcError("oidc_unreachable") from error


def _metadata(client: httpx.Client, provider: Provider) -> dict[str, Any]:
    base = provider.issuer.rstrip("/")
    metadata = _fetch(client, f"{base}/.well-known/openid-configuration")
    issuer = metadata.get("issuer")
    # A trailing slash is the usual slip when copying the address.
    if not isinstance(issuer, str) or issuer.rstrip("/") != base:
        logger.warning("CSH_OIDC_ISSUER is %s, the provider says %s", provider.issuer, issuer)
        raise OidcError("oidc_unreachable")
    return metadata


def _endpoint(metadata: dict[str, Any], name: str) -> str:
    url = metadata.get(name)
    if not isinstance(url, str) or urlsplit(url).scheme not in ("https", "http"):
        logger.warning("OpenID Connect provider: no usable %s", name)
        raise OidcError("oidc_unreachable")
    return url


def _exchange_code(
    client: httpx.Client,
    provider: Provider,
    metadata: dict[str, Any],
    redirect_uri: str,
    flow: Flow,
    code: str,
) -> dict[str, Any]:
    form = {
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": redirect_uri,
        "code_verifier": flow.verifier,
    }
    auth = httpx.Auth()  # none
    # Basic is the default when the provider announces nothing.
    methods = metadata.get("token_endpoint_auth_methods_supported") or ["client_secret_basic"]
    if "client_secret_basic" in methods:
        # RFC 6749 §2.3.1: both halves are form-encoded first.
        auth = httpx.BasicAuth(
            quote(provider.client_id, safe=""), quote(provider.client_secret, safe="")
        )
    else:
        form |= {"client_id": provider.client_id, "client_secret": provider.client_secret}

    url = _endpoint(metadata, "token_endpoint")
    try:
        response = client.post(
            url, data=form, auth=auth, headers={"Accept": "application/json"}
        )
        body = _json_object(response)
    except (httpx.HTTPError, httpx.InvalidURL, ValueError) as error:
        logger.warning("OpenID Connect provider: no usable answer from %s: %s", url, error)
        raise OidcError("oidc_unreachable") from error
    if response.status_code != 200:
        # The error code only ("invalid_client"…): never the body, which may
        # hold a token.
        logger.warning("OpenID Connect provider refused the code: %s", body.get("error"))
        raise OidcError("oidc_failed")
    return body


def _verified_claims(
    client: httpx.Client,
    provider: Provider,
    metadata: dict[str, Any],
    flow: Flow,
    token: dict[str, Any],
) -> dict[str, Any]:
    keys = _fetch(client, _endpoint(metadata, "jwks_uri"))
    try:
        decoded = jwt.decode(
            str(token.get("id_token", "")),
            KeySet.import_key_set({"keys": keys["keys"]}),
            algorithms=_ALGORITHMS,
            # Providers may add header fields of their own; they are ignored.
            registry=JWSRegistry(algorithms=_ALGORITHMS, strict_check_header=False),
        )
        claims = CodeIDToken(
            decoded.claims,
            decoded.header,
            options={"iss": {"essential": True, "value": metadata["issuer"]}},
            params={
                "client_id": provider.client_id,
                "nonce": flow.nonce,
                "access_token": token.get("access_token"),
            },
        )
        claims.validate(leeway=_CLOCK_LEEWAY_S)
        subject = claims["sub"]
        if not isinstance(subject, str) or not 0 < len(subject) <= _MAX_SUBJECT_LENGTH:
            raise ValueError("unusable subject")
    except (JoseError, ValueError, KeyError, TypeError) as error:
        logger.warning("OpenID Connect: identity token refused: %r", error)
        raise OidcError("oidc_failed") from error
    return dict(claims)


def _userinfo(
    client: httpx.Client, metadata: dict[str, Any], token: dict[str, Any], subject: str
) -> dict[str, Any]:
    access_token = token.get("access_token")
    if "userinfo_endpoint" not in metadata or not isinstance(access_token, str):
        return {}
    info = _fetch(
        client,
        _endpoint(metadata, "userinfo_endpoint"),
        headers={"Authorization": f"Bearer {access_token}"},
    )
    # OpenID Connect Core §5.3.2: it must be about the same person.
    if info.get("sub") != subject:
        logger.warning("OpenID Connect: userinfo is about someone else")
        raise OidcError("oidc_failed")
    return {key: info[key] for key in ("email", "email_verified") if key in info}
