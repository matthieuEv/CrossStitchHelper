"""Login, first-launch setup and "my account" routes (Lot 10, issue #77).

The only API routes reachable without a session, besides `/api/health`, are
here: the status the frontend reads at startup, the first-launch setup (only
while no profile exists), the profile list of the login screen, and the
login itself — by password, or through the OpenID Connect provider (issue
#94), whose two routes are pages the browser visits rather than calls of the
frontend: they answer with a redirect, errors included.
"""

from __future__ import annotations

import hashlib
import logging
import secrets
from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import accounts, oidc
from app.auth import (
    CurrentUser,
    client_address,
    close_session,
    login_throttle,
    open_session,
    require_client_header,
    session_token,
    user_for_request,
    verify_password,
)
from app.config import get_settings
from app.db import get_session
from app.http import api_error
from app.instance import instance_id
from app.models import User
from app.schemas import (
    AuthStatus,
    LoginRequest,
    MeUpdate,
    PasswordChange,
    ProfileCard,
    SetupRequest,
    UserOut,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])


def initials_of(user: User) -> str:
    return (user.first_name[:1] + user.last_name[:1]).upper()


def avatar_hue_of(user_id: str) -> int:
    return int(hashlib.sha256(user_id.encode("ascii")).hexdigest()[:8], 16) % 360


def user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        role="admin" if user.role == "admin" else "user",
        initials=initials_of(user),
        avatar_hue=avatar_hue_of(user.id),
        created_at=user.created_at,
    )


@router.get("/status", response_model=AuthStatus, summary="Setup state and current profile")
def status(request: Request, session: Annotated[Session, Depends(get_session)]) -> AuthStatus:
    user = user_for_request(session, request)
    provider = oidc.provider()
    return AuthStatus(
        setup_required=not accounts.has_users(session),
        user=user_out(user) if user is not None else None,
        oidc_name=provider.name if provider is not None else None,
    )


@router.post(
    "/setup",
    response_model=UserOut,
    status_code=201,
    summary="First launch: create the first admin",
    dependencies=[Depends(require_client_header)],
)
def setup(
    payload: SetupRequest,
    request: Request,
    response: Response,
    session: Annotated[Session, Depends(get_session)],
) -> UserOut:
    admin = accounts.create_first_admin(
        session,
        email=payload.email,
        first_name=payload.first_name,
        last_name=payload.last_name,
        password=payload.password,
    )
    open_session(session, admin, request, response)
    return user_out(admin)


@router.get("/profiles", response_model=list[ProfileCard], summary="Profiles of the login screen")
def profiles(session: Annotated[Session, Depends(get_session)]) -> list[ProfileCard]:
    users = session.execute(select(User).order_by(User.first_name, User.created_at)).scalars()
    return [
        ProfileCard(
            id=user.id,
            first_name=user.first_name,
            initials=initials_of(user),
            avatar_hue=avatar_hue_of(user.id),
        )
        for user in users
    ]


@router.post(
    "/login",
    response_model=UserOut,
    summary="Log in to a profile",
    dependencies=[Depends(require_client_header)],
)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    session: Annotated[Session, Depends(get_session)],
) -> UserOut:
    client = client_address(request)
    retry_after = login_throttle.retry_after(client, payload.user_id)
    if retry_after > 0:
        raise api_error(429, "login_throttled", seconds=retry_after)

    user = session.get(User, payload.user_id)
    if not verify_password(payload.password, user.password_hash if user else None):
        login_throttle.record_failure(client, payload.user_id)
        raise api_error(401, "login_failed")
    assert user is not None

    login_throttle.reset(client, payload.user_id)
    open_session(session, user, request, response)
    return user_out(user)


# --- OpenID Connect (issue #94) ----------------------------------------------

_OIDC_PATH = "/api/auth/oidc"
_OIDC_FLOW_LIFETIME_S = 600


def _oidc_cookie_name(session: Session) -> str:
    # Per instance, like the session cookie (`app/auth.py::cookie_name`).
    return f"csh_oidc_{instance_id(session)[:12]}"


def _oidc_redirect_uri(request: Request) -> str:
    base = get_settings().public_url or str(request.base_url)
    return f"{base.rstrip('/')}{_OIDC_PATH}/callback"


def _configured_provider() -> oidc.Provider:
    provider = oidc.provider()
    if provider is None:
        raise api_error(404, "oidc_not_configured")
    return provider


def _back_to_login(code: str) -> RedirectResponse:
    """The login screen shows `error.<code>` (`LoginScreen.tsx`)."""
    return RedirectResponse(f"/?login_error={code}", status_code=303)


@router.get("/oidc/login", summary="Log in through the OpenID Connect provider")
def oidc_login(
    request: Request, session: Annotated[Session, Depends(get_session)]
) -> RedirectResponse:
    provider = _configured_provider()
    flow = oidc.Flow.new()
    try:
        url = oidc.authorization_url(provider, _oidc_redirect_uri(request), flow)
    except oidc.OidcError as error:
        return _back_to_login(error.code)
    response = RedirectResponse(url, status_code=303)
    response.set_cookie(
        _oidc_cookie_name(session),
        flow.to_cookie(),
        max_age=_OIDC_FLOW_LIFETIME_S,
        httponly=True,
        # Lax, not Strict: the way back is a link from the provider's site.
        samesite="lax",
        secure=request.url.scheme == "https",
        path=_OIDC_PATH,
    )
    return response


@router.get("/oidc/callback", summary="Back from the OpenID Connect provider")
def oidc_callback(
    request: Request,
    session: Annotated[Session, Depends(get_session)],
    state: str = "",
    code: str = "",
    error: str = "",
) -> RedirectResponse:
    provider = _configured_provider()
    cookie = _oidc_cookie_name(session)
    flow = oidc.Flow.from_cookie(request.cookies.get(cookie))
    try:
        # Only the browser that started this login may finish it: without
        # this, a link could log someone in to another person's profile.
        if flow is None or not secrets.compare_digest(flow.state.encode(), state.encode()):
            raise oidc.OidcError("oidc_expired")
        if error or not code:
            logger.warning("OpenID Connect provider sent the browser back with %.80r", error)
            raise oidc.OidcError("oidc_denied" if error == "access_denied" else "oidc_failed")
        identity = oidc.identify(provider, _oidc_redirect_uri(request), flow, code)
        user = accounts.profile_for_identity(session, identity)
        response = RedirectResponse("/", status_code=303)
        open_session(session, user, request, response)  # commits the new link too
    except oidc.OidcError as failure:
        response = _back_to_login(failure.code)
    response.delete_cookie(cookie, path=_OIDC_PATH)
    return response


@router.post(
    "/logout",
    status_code=204,
    summary="Log out of this device",
    dependencies=[Depends(require_client_header)],
)
def logout(
    request: Request, session: Annotated[Session, Depends(get_session)]
) -> Response:
    response = Response(status_code=204)
    close_session(session, request, response)
    return response


@router.get("/me", response_model=UserOut, summary="My profile")
def me(user: CurrentUser) -> UserOut:
    return user_out(user)


@router.patch("/me", response_model=UserOut, summary="Edit my profile")
def update_me(
    payload: MeUpdate, user: CurrentUser, session: Annotated[Session, Depends(get_session)]
) -> UserOut:
    accounts.update_profile(
        session,
        user,
        email=payload.email,
        first_name=payload.first_name,
        last_name=payload.last_name,
    )
    session.commit()
    return user_out(user)


@router.post("/me/password", status_code=204, summary="Change my password")
def change_password(
    payload: PasswordChange,
    request: Request,
    user: CurrentUser,
    session: Annotated[Session, Depends(get_session)],
) -> Response:
    if not verify_password(payload.current_password, user.password_hash):
        raise api_error(400, "current_password_wrong")
    accounts.set_password(
        session, user, payload.new_password, keep_token=session_token(session, request)
    )
    session.commit()
    return Response(status_code=204)
