"""OpenID Connect login (issue #94), against a fake provider: a real signing
key and real tokens, answering through `httpx.MockTransport` — no network."""

from __future__ import annotations

import time
from base64 import b64decode
from collections.abc import Callable
from typing import Any
from urllib.parse import parse_qs, parse_qsl, unquote, urlsplit

import httpx
import pytest
from authlib.oauth2.rfc7636 import create_s256_code_challenge
from conftest import ADMIN_PASSWORD, as_app_client
from fastapi.testclient import TestClient
from joserfc import jwt
from joserfc.jwk import KeySet, OctKey, RSAKey

from app import oidc
from app.config import get_settings

MakeUser = Callable[..., TestClient]

_ISSUER = "https://id.example.test"
_CLIENT_ID = "stitch"
_CLIENT_SECRET = "s3cret&+/ of the tests"
_CALLBACK = "http://testserver/api/auth/oidc/callback"


class FakeProvider:
    """What the tests change is a public attribute; `requests` is what the
    application asked."""

    def __init__(self) -> None:
        self.issuer = _ISSUER
        self.key: RSAKey | OctKey = RSAKey.generate_key(2048, {"kid": "k1"}, private=True)
        self.published_key = self.key
        self.algorithm = "RS256"
        self.account: dict[str, Any] = {
            "sub": "account-1",
            "email": "admin@example.com",
            "email_verified": True,
        }
        self.claims: dict[str, Any] = {}
        self.metadata: dict[str, Any] = {}
        self.userinfo: dict[str, Any] | None = None
        self.down = False
        self.authorization: dict[str, str] = {}
        self.requests: list[httpx.Request] = []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        if self.down:
            raise httpx.ConnectError("connection refused", request=request)
        endpoints: dict[str, Callable[[httpx.Request], httpx.Response]] = {
            "/.well-known/openid-configuration": self._configuration,
            "/jwks": self._jwks,
            "/token": self._token,
            "/userinfo": self._userinfo,
        }
        return endpoints[request.url.path](request)

    def _configuration(self, request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "issuer": self.issuer,
                "authorization_endpoint": f"{_ISSUER}/authorize?tenant=home",
                "token_endpoint": f"{_ISSUER}/token",
                "jwks_uri": f"{_ISSUER}/jwks",
                "userinfo_endpoint": f"{_ISSUER}/userinfo",
                **self.metadata,
            },
        )

    def _jwks(self, request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=KeySet([self.published_key]).as_dict(private=False))

    def _token(self, request: httpx.Request) -> httpx.Response:
        form = dict(parse_qsl(request.content.decode()))
        challenge = create_s256_code_challenge(form["code_verifier"])
        if form["code"] != "good-code" or challenge != self.authorization["code_challenge"]:
            return httpx.Response(400, json={"error": "invalid_grant"})
        now = int(time.time())
        claims = {
            "iss": self.issuer,
            "aud": _CLIENT_ID,
            "iat": now,
            "exp": now + 300,
            "nonce": self.authorization["nonce"],
            **self.account,
            **self.claims,
        }
        header = {"alg": self.algorithm, "kid": "k1"}
        token = jwt.encode(header, claims, self.key, algorithms=[self.algorithm])
        return httpx.Response(200, json={"access_token": "access-1", "id_token": token})

    def _userinfo(self, request: httpx.Request) -> httpx.Response:
        assert request.headers["authorization"] == "Bearer access-1"
        return httpx.Response(200, json=self.userinfo)


@pytest.fixture
def fake(monkeypatch: pytest.MonkeyPatch) -> FakeProvider:
    provider = FakeProvider()
    monkeypatch.setenv("CSH_OIDC_ISSUER", _ISSUER)
    monkeypatch.setenv("CSH_OIDC_CLIENT_ID", _CLIENT_ID)
    monkeypatch.setenv("CSH_OIDC_CLIENT_SECRET", _CLIENT_SECRET)
    monkeypatch.setenv("CSH_OIDC_NAME", "Maison")
    monkeypatch.setattr(
        oidc, "_http_client", lambda: httpx.Client(transport=httpx.MockTransport(provider))
    )
    return provider


@pytest.fixture
def browser(fake: FakeProvider, client: TestClient) -> TestClient:
    """A logged-out browser on an instance whose admin is admin@example.com."""
    return as_app_client(TestClient(client.app))


def _start(browser: TestClient, fake: FakeProvider) -> str:
    """Click "Log in with Maison"; returns the `state` sent to the provider."""
    response = browser.get("/api/auth/oidc/login", follow_redirects=False)
    assert response.status_code == 303
    query = parse_qs(urlsplit(response.headers["location"]).query)
    fake.authorization = {name: values[0] for name, values in query.items()}
    return fake.authorization["state"]


def _come_back(browser: TestClient, **params: str) -> str:
    """The provider sends the browser back; returns where the app sends it."""
    response = browser.get("/api/auth/oidc/callback", params=params, follow_redirects=False)
    assert response.status_code == 303
    location: str = response.headers["location"]
    return location


def _log_in(browser: TestClient, fake: FakeProvider) -> str:
    return _come_back(browser, state=_start(browser, fake), code="good-code")


def _users(client: TestClient) -> dict[str, dict[str, Any]]:
    return {user["email"]: user for user in client.get("/api/users").json()}


# --- Configuration -------------------------------------------------------------


def test_without_configuration_there_is_no_openid_connect(client: TestClient) -> None:
    assert client.get("/api/auth/status").json()["oidc_name"] is None
    for path in ("login", "callback"):
        response = client.get(f"/api/auth/oidc/{path}")
        assert response.status_code == 404
        assert response.json()["detail"]["code"] == "oidc_not_configured"


def test_a_half_configured_provider_is_off_and_reported(
    fake: FakeProvider,
    browser: TestClient,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    # What `${CSH_OIDC_CLIENT_SECRET:-}` gives when it is not set.
    monkeypatch.setenv("CSH_OIDC_CLIENT_SECRET", "")
    get_settings.cache_clear()
    assert browser.get("/api/auth/status").json()["oidc_name"] is None
    oidc.warn_if_half_configured()
    assert "CSH_OIDC_CLIENT_SECRET not set" in caplog.text


def test_the_secret_never_shows_in_the_settings(fake: FakeProvider, browser: TestClient) -> None:
    assert _CLIENT_SECRET not in repr(get_settings())


# --- Logging in ------------------------------------------------------------------


def test_login_asks_the_provider_with_pkce(fake: FakeProvider, browser: TestClient) -> None:
    assert browser.get("/api/auth/status").json()["oidc_name"] == "Maison"
    response = browser.get("/api/auth/oidc/login", follow_redirects=False)
    url = urlsplit(response.headers["location"])
    query = dict(parse_qsl(url.query))
    assert f"{url.scheme}://{url.netloc}{url.path}" == f"{_ISSUER}/authorize"
    assert query["tenant"] == "home"  # the provider's own parameter is kept
    assert query["response_type"] == "code"
    assert query["client_id"] == _CLIENT_ID
    assert query["redirect_uri"] == _CALLBACK
    assert query["scope"] == "openid email profile"
    assert query["code_challenge_method"] == "S256"
    cookie = response.headers["set-cookie"]
    assert "HttpOnly" in cookie and "SameSite=lax" in cookie and "Path=/api/auth/oidc" in cookie


def test_the_public_address_replaces_the_one_of_the_request(
    fake: FakeProvider, browser: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("CSH_PUBLIC_URL", "https://stitch.example.test/")
    get_settings.cache_clear()
    _start(browser, fake)
    expected = "https://stitch.example.test/api/auth/oidc/callback"
    assert fake.authorization["redirect_uri"] == expected


def test_first_login_links_the_profile_with_the_verified_email(
    fake: FakeProvider, browser: TestClient, client: TestClient
) -> None:
    fake.account["email"] = "Admin@Example.com"
    assert _users(client)["admin@example.com"]["oidc_linked"] is False
    assert _log_in(browser, fake) == "/"
    assert browser.get("/api/auth/me").json()["email"] == "admin@example.com"
    assert _users(client)["admin@example.com"]["oidc_linked"] is True

    # The client secret travels in the Authorization header, encoded.
    [exchange] = [request for request in fake.requests if request.url.path == "/token"]
    basic = b64decode(exchange.headers["authorization"].removeprefix("Basic ")).decode()
    assert [unquote(part) for part in basic.split(":")] == [_CLIENT_ID, _CLIENT_SECRET]
    assert b"client_secret" not in exchange.content


def test_the_link_outlives_the_email_and_the_password_still_works(
    fake: FakeProvider, browser: TestClient, client: TestClient
) -> None:
    assert _log_in(browser, fake) == "/"
    fake.account |= {"email": "new-address@example.com", "email_verified": False}
    again = as_app_client(TestClient(client.app))
    assert _log_in(again, fake) == "/"
    me = again.get("/api/auth/me").json()
    assert me["email"] == "admin@example.com"

    by_password = as_app_client(TestClient(client.app))
    login = {"user_id": me["id"], "password": ADMIN_PASSWORD}
    assert by_password.post("/api/auth/login", json=login).status_code == 200


def test_provider_wanting_the_secret_in_the_form(
    fake: FakeProvider, browser: TestClient
) -> None:
    fake.metadata["token_endpoint_auth_methods_supported"] = ["client_secret_post"]
    assert _log_in(browser, fake) == "/"
    [exchange] = [request for request in fake.requests if request.url.path == "/token"]
    assert "authorization" not in exchange.headers
    assert dict(parse_qsl(exchange.content.decode()))["client_secret"] == _CLIENT_SECRET


def test_email_only_at_the_userinfo_endpoint(fake: FakeProvider, browser: TestClient) -> None:
    fake.account = {"sub": "account-1"}
    fake.userinfo = {"sub": "account-1", "email": "admin@example.com", "email_verified": True}
    assert _log_in(browser, fake) == "/"


# --- Refusals ---------------------------------------------------------------------


def _refused(browser: TestClient, location: str, code: str) -> None:
    assert location == f"/?login_error={code}"
    assert browser.get("/api/auth/me").status_code == 401


def test_unknown_account_is_refused_and_adds_no_profile(
    fake: FakeProvider, browser: TestClient, client: TestClient
) -> None:
    fake.account["email"] = "stranger@example.com"
    _refused(browser, _log_in(browser, fake), "oidc_unknown_account")
    assert list(_users(client)) == ["admin@example.com"]


@pytest.mark.parametrize("account", [
    {"email": "admin@example.com", "email_verified": False},
    {"email": "admin@example.com"},
])  # fmt: skip
def test_unverified_email_never_opens_a_profile(
    fake: FakeProvider, browser: TestClient, account: dict[str, Any]
) -> None:
    fake.account = {"sub": "account-1", **account}
    _refused(browser, _log_in(browser, fake), "oidc_email_unverified")


def test_a_linked_profile_refuses_another_account_with_its_email(
    fake: FakeProvider, browser: TestClient, client: TestClient
) -> None:
    assert _log_in(browser, fake) == "/"
    fake.account["sub"] = "account-2"
    other = as_app_client(TestClient(client.app))
    _refused(other, _log_in(other, fake), "oidc_already_linked")


@pytest.mark.parametrize(
    "claims",
    [
        {"nonce": "another-login"},
        {"aud": "another-application"},
        {"iss": "https://elsewhere.example.test"},
        {"exp": int(time.time()) - 3600},
        {"sub": ""},
        {"sub": "x" * 256},
    ],
)
def test_token_not_meant_for_this_login_is_refused(
    fake: FakeProvider, browser: TestClient, claims: dict[str, Any]
) -> None:
    fake.claims = claims
    _refused(browser, _log_in(browser, fake), "oidc_failed")


def test_token_signed_by_someone_else_is_refused(
    fake: FakeProvider, browser: TestClient
) -> None:
    fake.key = RSAKey.generate_key(2048, {"kid": "k1"}, private=True)
    _refused(browser, _log_in(browser, fake), "oidc_failed")


def test_token_signed_with_the_client_secret_is_refused(
    fake: FakeProvider, browser: TestClient
) -> None:
    fake.key = OctKey.import_key(_CLIENT_SECRET.ljust(32, "."), {"kid": "k1"})
    fake.algorithm = "HS256"
    _refused(browser, _log_in(browser, fake), "oidc_failed")


def test_userinfo_about_someone_else_is_refused(fake: FakeProvider, browser: TestClient) -> None:
    fake.account = {"sub": "account-1"}
    fake.userinfo = {"sub": "account-2", "email": "admin@example.com", "email_verified": True}
    _refused(browser, _log_in(browser, fake), "oidc_failed")


def test_only_the_browser_that_started_a_login_finishes_it(
    fake: FakeProvider, browser: TestClient, client: TestClient
) -> None:
    state = _start(browser, fake)
    victim = as_app_client(TestClient(client.app))
    _refused(victim, _come_back(victim, state=state, code="good-code"), "oidc_expired")
    _refused(browser, _come_back(browser, state="é", code="good-code"), "oidc_expired")
    # That failed attempt used the login up: the right state no longer works.
    _refused(browser, _come_back(browser, state=state, code="good-code"), "oidc_expired")


def test_errors_of_the_provider_come_back_to_the_login_screen(
    fake: FakeProvider, browser: TestClient
) -> None:
    denied = _come_back(browser, state=_start(browser, fake), error="access_denied")
    _refused(browser, denied, "oidc_denied")
    broken = _come_back(browser, state=_start(browser, fake), error="server_error")
    _refused(browser, broken, "oidc_failed")
    bad_code = _come_back(browser, state=_start(browser, fake), code="stale-code")
    _refused(browser, bad_code, "oidc_failed")


def test_unreachable_or_mistaken_provider(fake: FakeProvider, browser: TestClient) -> None:
    state = _start(browser, fake)
    fake.down = True
    _refused(browser, _come_back(browser, state=state, code="good-code"), "oidc_unreachable")
    response = browser.get("/api/auth/oidc/login", follow_redirects=False)
    assert response.headers["location"] == "/?login_error=oidc_unreachable"
    fake.down = False
    fake.issuer = "https://elsewhere.example.test"
    response = browser.get("/api/auth/oidc/login", follow_redirects=False)
    assert response.headers["location"] == "/?login_error=oidc_unreachable"


# --- Managing links ---------------------------------------------------------------


def test_an_admin_unlinks_a_profile(
    fake: FakeProvider, browser: TestClient, client: TestClient, make_user: MakeUser
) -> None:
    zoe = make_user("zoe@example.com")
    fake.account["email"] = "zoe@example.com"
    assert _log_in(browser, fake) == "/"
    profile = _users(client)["zoe@example.com"]
    assert profile["oidc_linked"] is True
    assert zoe.delete(f"/api/users/{profile['id']}/oidc").status_code == 403

    response = client.delete(f"/api/users/{profile['id']}/oidc")
    assert response.status_code == 200
    assert response.json()["oidc_linked"] is False
    # Its devices are logged out; another provider account may now be linked.
    assert browser.get("/api/auth/me").status_code == 401
    fake.account["sub"] = "account-2"
    assert _log_in(browser, fake) == "/"


def test_an_admin_unlinking_themselves_stays_logged_in(
    fake: FakeProvider, browser: TestClient
) -> None:
    assert _log_in(browser, fake) == "/"
    me = browser.get("/api/auth/me").json()
    assert browser.delete(f"/api/users/{me['id']}/oidc").status_code == 200
    assert browser.get("/api/auth/me").status_code == 200


def test_changing_provider_links_again_by_email(
    fake: FakeProvider, browser: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    assert _log_in(browser, fake) == "/"
    # The new provider numbers its accounts its own way: the same subject is
    # not the same person.
    new_issuer = "https://new.example.test"
    monkeypatch.setenv("CSH_OIDC_ISSUER", new_issuer)
    get_settings.cache_clear()
    fake.issuer = new_issuer
    browser.post("/api/auth/logout")
    fake.account["email"] = "stranger@example.com"
    _refused(browser, _log_in(browser, fake), "oidc_unknown_account")
    fake.account["email"] = "admin@example.com"
    assert _log_in(browser, fake) == "/"


def test_a_backup_keeps_the_links(fake: FakeProvider, browser: TestClient) -> None:
    assert _log_in(browser, fake) == "/"
    document = browser.get("/api/backup").json()
    assert document["users"][0]["oidc_subject"] == "account-1"
    me = browser.get("/api/auth/me").json()
    browser.delete(f"/api/users/{me['id']}/oidc")
    assert browser.post("/api/backup/restore", json=document).status_code == 200
    assert _users(browser)["admin@example.com"]["oidc_linked"] is True

    # A backup made before OpenID Connect has no such fields.
    for field in ("oidc_issuer", "oidc_subject"):
        del document["users"][0][field]
    assert browser.post("/api/backup/restore", json=document).status_code == 200
    assert _users(browser)["admin@example.com"]["oidc_linked"] is False
