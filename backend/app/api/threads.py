"""DMC colour chart: read by every profile (issue #39), completed by admins
(issue #99).

Serves the catalogue already used for Lab matching (`app/dmc_catalog.py`) so
the import wizard can fill in a colour and its name from a typed code, merged
with the shades the instance's admins added or changed (`app/models.py::
DmcShade`). Those only complete the chart people pick from: automatic
detection keeps to the built-in catalogue, measured against the reference
fixtures — an approximate colour entered by hand must not be able to change
what it recognises (specification §13).

DMC only: it is the only brand the app knows (specification §13).
"""

from __future__ import annotations

import re
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import require_admin
from app.db import get_session
from app.dmc_catalog import catalog_entries
from app.http import api_error
from app.models import DmcShade
from app.schemas import DMC_CODE_PATTERN, DmcShadeUpdate, ThreadShadeOut

router = APIRouter(prefix="/threads", tags=["threads"])


def _chart_order(code: str, builtin_position: int | None) -> tuple[int, int, str]:
    """Sort key putting shades in the order of a printed DMC chart: the
    named whites first (blanc, white, b5200, ecru, in catalogue order), then
    the numbered shades by number, then the Light Effects (`e…`) by number,
    then any other lettered code an admin added. The catalogue itself is
    grouped by hue, which made the wizard's code suggestions look shuffled
    (issue #39 review)."""
    if code.isdigit():
        return (1, int(code), code)
    if code[:1] == "e" and code[1:].isdigit():
        return (2, int(code[1:]), code)
    if builtin_position is not None:
        return (0, builtin_position, code)
    return (3, 0, code)


def _normalised_code(code: str) -> str:
    normalised = code.strip().lower()
    if re.fullmatch(DMC_CODE_PATTERN, normalised) is None:
        raise api_error(400, "dmc_code_invalid")
    return normalised


@router.get("/dmc", response_model=list[ThreadShadeOut], summary="DMC colour chart")
def list_dmc_shades(session: Annotated[Session, Depends(get_session)]) -> list[ThreadShadeOut]:
    positions: dict[str, int] = {}
    shades: dict[str, ThreadShadeOut] = {}
    for position, (code, name, rgb_hex) in enumerate(catalog_entries()):
        positions[code] = position
        shades[code] = ThreadShadeOut(code=code, name=name, rgb_hex=rgb_hex)
    for row in session.execute(select(DmcShade)).scalars():
        source: Literal["added", "changed"] = "changed" if row.code in positions else "added"
        shades[row.code] = ThreadShadeOut(
            code=row.code, name=row.name, rgb_hex=row.rgb_hex, source=source
        )
    return sorted(shades.values(), key=lambda s: _chart_order(s.code, positions.get(s.code)))


@router.put(
    "/dmc/{code}",
    response_model=ThreadShadeOut,
    summary="Add a shade to the DMC chart, or change one",
    dependencies=[Depends(require_admin)],
)
def put_dmc_shade(
    code: str, payload: DmcShadeUpdate, session: Annotated[Session, Depends(get_session)]
) -> ThreadShadeOut:
    normalised = _normalised_code(code)
    row = session.get(DmcShade, normalised)
    if row is None:
        row = DmcShade(code=normalised)
        session.add(row)
    row.name = payload.name
    row.rgb_hex = payload.rgb_hex.lower()
    session.commit()
    builtin = any(entry[0] == normalised for entry in catalog_entries())
    return ThreadShadeOut(
        code=row.code,
        name=row.name,
        rgb_hex=row.rgb_hex,
        source="changed" if builtin else "added",
    )


@router.delete(
    "/dmc/{code}",
    status_code=204,
    summary="Remove an added shade, or bring a changed one back",
    dependencies=[Depends(require_admin)],
)
def delete_dmc_shade(code: str, session: Annotated[Session, Depends(get_session)]) -> Response:
    row = session.get(DmcShade, code.strip().lower())
    if row is None:
        raise api_error(404, "dmc_shade_not_found")
    session.delete(row)
    session.commit()
    return Response(status_code=204)
