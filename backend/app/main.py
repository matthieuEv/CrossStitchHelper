"""FastAPI application.

A single process serves the API **and** the built frontend: that is what
makes it possible to ship a single Docker image, on a single port, with no
reverse proxy to configure (specification §3). In development,
``frontend_dist`` is absent: the Vite server serves the frontend and this
process only answers on ``/api``.
"""

from __future__ import annotations

import asyncio
import contextlib
import logging
import mimetypes
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException
from fastapi.responses import FileResponse

from app.api.auth import router as auth_router
from app.api.backup import router as backup_router
from app.api.federation import protocol_router as federation_protocol_router
from app.api.federation import router as federation_router
from app.api.health import router as health_router
from app.api.imports import router as imports_router
from app.api.patterns import router as patterns_router
from app.api.recipes import router as recipes_router
from app.api.shared import router as shared_router
from app.api.threads import router as threads_router
from app.api.users import router as users_router
from app.auth import current_user
from app.auto_backup import run_auto_backup_loop
from app.config import get_settings
from app.db import get_session_factory
from app.federation import run_federation_loop
from app.instance import ensure_instance_id
from app.oidc import warn_if_half_configured
from app.schema import ensure_schema

logger = logging.getLogger(__name__)

# Vite writes application files under `assets/` with a hash in the name:
# their content never changes for a given URL.
_IMMUTABLE_PREFIXES = ("assets/",)

# These files drive the PWA update. Caching them would prevent an already
# installed device from receiving a new version.
_NEVER_CACHED = frozenset(
    {"index.html", "sw.js", "registerSW.js", "manifest.webmanifest", "workbox-window.prod.es5.js"}
)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    settings.ensure_directories()
    warn_if_half_configured()
    if settings.ensure_schema_on_startup:
        ensure_schema()
    with get_session_factory()() as session:
        ensure_instance_id(session)
    logger.info(
        "CrossStitchHelper %s ready — data in %s", settings.app_version, settings.data_dir
    )

    tasks: list[asyncio.Task[None]] = []
    if settings.run_auto_backup_loop:
        tasks.append(
            asyncio.create_task(run_auto_backup_loop(get_session_factory(), settings.backups_dir))
        )
    if settings.run_federation_loop:
        tasks.append(
            asyncio.create_task(
                run_federation_loop(get_session_factory(), settings.federation_sync_interval_s)
            )
        )

    yield

    for task in tasks:
        task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await task


def _cache_headers(relative_path: str) -> dict[str, str]:
    if relative_path in _NEVER_CACHED:
        return {"Cache-Control": "no-cache"}
    if relative_path.startswith(_IMMUTABLE_PREFIXES):
        return {"Cache-Control": "public, max-age=31536000, immutable"}
    return {"Cache-Control": "public, max-age=3600"}


def _register_frontend(app: FastAPI, dist_dir: Path) -> None:
    # Without this registration, the manifest is served as `text/plain` and
    # Safari refuses to install the PWA on the home screen.
    mimetypes.add_type("application/manifest+json", ".webmanifest")
    dist = dist_dir.resolve()

    @app.get("/{requested_path:path}", include_in_schema=False)
    def serve_frontend(requested_path: str) -> FileResponse:
        # A non-existent API route must remain a JSON error. Without this
        # guard, it would return the application's HTML shell and the client
        # would see an incomprehensible JSON parsing error.
        if requested_path == "api" or requested_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Unknown API route")

        candidate = (dist / requested_path).resolve()
        if candidate.is_relative_to(dist) and candidate.is_file():
            return FileResponse(candidate, headers=_cache_headers(requested_path))

        # Any other URL is an application route handled on the client.
        index = dist / "index.html"
        if not index.is_file():
            raise HTTPException(
                status_code=404,
                detail="Frontend not built: run `npm run build` in frontend/.",
            )
        return FileResponse(index, headers={"Cache-Control": "no-cache"})


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="CrossStitchHelper",
        version=settings.app_version,
        summary="Local API for tracking cross-stitch charts.",
        lifespan=lifespan,
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
        redoc_url=None,
    )

    # Reachable without a session: the health check, and what the login
    # screen needs before anyone is logged in (Lot 10).
    app.include_router(health_router, prefix="/api")
    app.include_router(auth_router, prefix="/api")
    # Called by a paired instance's server, authenticated by its own token
    # (Lot 11b) — never by a profile's session.
    app.include_router(federation_protocol_router, prefix="/api")

    # Everything else requires a logged-in profile — declared once here, so a
    # new route can never be forgotten unprotected.
    logged_in = [Depends(current_user)]
    app.include_router(patterns_router, prefix="/api", dependencies=logged_in)
    app.include_router(imports_router, prefix="/api", dependencies=logged_in)
    app.include_router(recipes_router, prefix="/api", dependencies=logged_in)
    app.include_router(backup_router, prefix="/api", dependencies=logged_in)
    app.include_router(users_router, prefix="/api", dependencies=logged_in)
    app.include_router(threads_router, prefix="/api", dependencies=logged_in)
    app.include_router(shared_router, prefix="/api", dependencies=logged_in)
    app.include_router(federation_router, prefix="/api", dependencies=logged_in)

    # Registered last: the catch-all route must never shadow an API route.
    if settings.frontend_dist is not None:
        _register_frontend(app, settings.frontend_dist)
    else:
        logger.info("No built frontend configured — the backend only serves /api.")

    return app


app = create_app()
