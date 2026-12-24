"""DMC colour chart endpoint (issue #39): what the import wizard relies on to
fill in a colour and its name from a typed code, and what admins add to it
(issue #99)."""

from __future__ import annotations

from collections.abc import Callable

from fastapi.testclient import TestClient

from app.dmc_catalog import catalog_entries, dmc_name, nearest_dmc


def test_dmc_chart_lists_the_whole_catalogue(client: TestClient) -> None:
    response = client.get("/api/threads/dmc")
    assert response.status_code == 200
    shades = response.json()
    assert len(shades) == len(catalog_entries())
    by_code = {shade["code"]: shade for shade in shades}
    # The issue's own example, and the two lettered codes.
    assert by_code["3820"] == {
        "code": "3820",
        "name": "Straw-Dark",
        "rgb_hex": "#daa520",
        "source": "builtin",
    }
    assert by_code["310"]["name"] == "Black"
    assert "ecru" in by_code and "b5200" in by_code


def test_dmc_chart_codes_are_unique_and_colours_valid(client: TestClient) -> None:
    shades = client.get("/api/threads/dmc").json()
    codes = [shade["code"] for shade in shades]
    assert len(codes) == len(set(code.lower() for code in codes))
    for shade in shades:
        assert len(shade["rgb_hex"]) == 7 and shade["rgb_hex"].startswith("#")
        int(shade["rgb_hex"][1:], 16)


def test_dmc_chart_is_served_in_chart_order(client: TestClient) -> None:
    """The wizard lists the codes in the order served: named whites first,
    then numbers ascending, then Light Effects — not the catalogue's hue
    grouping (issue #39 review)."""
    codes = [shade["code"].lower() for shade in client.get("/api/threads/dmc").json()]
    assert codes[:4] == ["blanc", "white", "b5200", "ecru"]
    numbered = [int(code) for code in codes if code.isdigit()]
    assert numbered == sorted(numbered)
    light_effects = [code for code in codes if code.startswith("e") and code[1:].isdigit()]
    assert codes[-len(light_effects):] == sorted(light_effects, key=lambda code: int(code[1:]))
    assert codes.index("304") < codes.index("310") < codes.index("816") < codes.index("3820")


def _shade(client: TestClient, code: str) -> dict[str, str] | None:
    shades = client.get("/api/threads/dmc").json()
    return next((shade for shade in shades if shade["code"] == code), None)


def test_an_admin_adds_changes_and_removes_shades(client: TestClient) -> None:
    """Issue #99: an admin completes the chart — a missing shade is added, a
    built-in one renamed, and deleting either undoes it."""
    size = len(client.get("/api/threads/dmc").json())
    assert _shade(client, "3999") is None

    added = client.put("/api/threads/dmc/3999", json={"name": " Moss ", "rgb_hex": "#4A5B2C"})
    assert added.status_code == 200
    expected = {"code": "3999", "name": "Moss", "rgb_hex": "#4a5b2c", "source": "added"}
    assert added.json() == expected
    assert _shade(client, "3999") == expected

    # Saving the same code again changes it, whatever its case.
    builtin = _shade(client, "b5200")
    assert builtin is not None and builtin["source"] == "builtin"
    changed = client.put("/api/threads/dmc/B5200", json={"name": "Neige", "rgb_hex": "#fefefe"})
    assert changed.json()["source"] == "changed"
    assert _shade(client, "b5200") == {
        "code": "b5200",
        "name": "Neige",
        "rgb_hex": "#fefefe",
        "source": "changed",
    }
    assert len(client.get("/api/threads/dmc").json()) == size + 1

    assert client.delete("/api/threads/dmc/b5200").status_code == 204
    assert _shade(client, "b5200") == builtin
    assert client.delete("/api/threads/dmc/3999").status_code == 204
    assert _shade(client, "3999") is None
    missing = client.delete("/api/threads/dmc/3999")
    assert missing.status_code == 404
    assert missing.json()["detail"]["code"] == "dmc_shade_not_found"


def test_added_shades_take_their_place_in_the_chart(client: TestClient) -> None:
    for code in ("3999", "S321", "E99999"):
        response = client.put(f"/api/threads/dmc/{code}", json={"name": "X", "rgb_hex": "#010203"})
        assert response.status_code == 200
    codes = [shade["code"] for shade in client.get("/api/threads/dmc").json()]
    assert codes[:4] == ["blanc", "white", "b5200", "ecru"]
    numbered = [int(code) for code in codes if code.isdigit()]
    assert 3999 in numbered and numbered == sorted(numbered)
    assert codes[-2:] == ["e99999", "s321"]


def test_shades_are_validated(client: TestClient) -> None:
    good = {"name": "Moss", "rgb_hex": "#4a5b2c"}
    for code in ("39-99", "vert mousse", "1" * 17):
        response = client.put(f"/api/threads/dmc/{code}", json=good)
        assert response.status_code == 400, code
        assert response.json()["detail"]["code"] == "dmc_code_invalid"
    for bad in ({"name": "  "}, {"rgb_hex": "red"}, {"rgb_hex": "#12345"}):
        assert client.put("/api/threads/dmc/3999", json={**good, **bad}).status_code == 422
    assert _shade(client, "3999") is None


def test_only_admins_edit_the_chart_everyone_reads_it(
    client: TestClient, make_user: Callable[..., TestClient]
) -> None:
    client.put("/api/threads/dmc/3999", json={"name": "Moss", "rgb_hex": "#4a5b2c"})
    user = make_user()
    shade = _shade(user, "3999")
    assert shade is not None and shade["name"] == "Moss"
    edited = user.put("/api/threads/dmc/3999", json={"name": "No", "rgb_hex": "#000000"})
    assert edited.status_code == 403
    assert user.delete("/api/threads/dmc/3999").status_code == 403
    assert _shade(client, "3999") == shade


def test_detection_ignores_the_shades_of_the_instance(client: TestClient) -> None:
    """Issue #99: a hand-entered colour, however exact, never wins over the
    built-in catalogue when a file's colours are recognised."""
    client.put("/api/threads/dmc/3999", json={"name": "Moss", "rgb_hex": "#4a5b2c"})
    match = nearest_dmc((0x4A / 255, 0x5B / 255, 0x2C / 255))
    assert match.code != "3999"
    assert dmc_name("3999") is None


def test_backup_carries_the_shades(client: TestClient) -> None:
    client.put("/api/threads/dmc/3999", json={"name": "Moss", "rgb_hex": "#4a5b2c"})
    document = client.get("/api/backup").json()
    assert document["dmc_shades"] == [{"code": "3999", "name": "Moss", "rgb_hex": "#4a5b2c"}]

    client.delete("/api/threads/dmc/3999")
    client.put("/api/threads/dmc/4000", json={"name": "Other", "rgb_hex": "#111111"})
    assert client.post("/api/backup/restore", json=document).status_code == 200
    assert _shade(client, "3999") is not None
    assert _shade(client, "4000") is None

    # A backup from before format version 5 knows nothing of them: kept.
    older = {key: value for key, value in document.items() if key != "dmc_shades"}
    older["format_version"] = 4
    assert client.post("/api/backup/restore", json=older).status_code == 200
    assert _shade(client, "3999") is not None
