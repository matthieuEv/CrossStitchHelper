import { useEffect, useRef, useState, type FormEvent } from "react";

import { useT } from "../i18n";
import {
  deleteDmcShade,
  fetchDmcShades,
  saveDmcShade,
  translateApiError,
  type ApiThreadShade,
} from "../lib/api";
import { DmcCodeInput } from "./DmcCodeInput";

/** Same rules as `backend/app/schemas.py` (`DMC_CODE_PATTERN`, `RGB_HEX_PATTERN`). */
const CODE_PATTERN = /^[a-z0-9]{1,16}$/i;
const HEX_PATTERN = /^#[0-9a-f]{6}$/i;
const DEFAULT_COLOUR = "#808080";

/**
 * Settings > "DMC table", admins only (issue #99): the built-in chart is
 * partial, so an admin adds the missing shades — or renames an existing one —
 * for the whole instance. What is saved here is what the import wizard's
 * Palette step suggests and fills in from a code; automatic detection never
 * uses it (`backend/app/api/threads.py`).
 */
export function DmcTablePanel() {
  const t = useT();
  const [shades, setShades] = useState<ApiThreadShade[]>([]);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [colour, setColour] = useState(DEFAULT_COLOUR);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  // Code of the row as it was when the field got the focus: only a code that
  // really changed loads a shade, never overwriting a name being typed.
  const codeAtFocusRef = useRef("");

  useEffect(() => {
    const controller = new AbortController();
    fetchDmcShades(controller.signal)
      .then(setShades)
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setError(translateApiError(t, reason));
      });
    return () => controller.abort();
  }, [t]);

  const load = (shade: ApiThreadShade): void => {
    codeAtFocusRef.current = shade.code;
    setCode(shade.code);
    setName(shade.name);
    setColour(shade.rgb_hex);
  };

  const clear = (): void => {
    codeAtFocusRef.current = "";
    setCode("");
    setName("");
    setColour(DEFAULT_COLOUR);
  };

  const leaveCode = (): void => {
    if (code === codeAtFocusRef.current) return;
    codeAtFocusRef.current = code;
    const known = shades.find((shade) => shade.code === code.trim().toLowerCase());
    if (known !== undefined) load(known);
  };

  const run = (action: () => Promise<string>): void => {
    setBusy(true);
    setError(null);
    setDone(null);
    action()
      .then(async (message) => {
        setShades(await fetchDmcShades());
        setDone(message);
      })
      .catch((reason: unknown) => setError(translateApiError(t, reason)))
      .finally(() => setBusy(false));
  };

  const save = (event: FormEvent): void => {
    event.preventDefault();
    const wanted = code.trim();
    if (!CODE_PATTERN.test(wanted)) {
      setDone(null);
      setError(t("error.dmc_code_invalid"));
      return;
    }
    if (!HEX_PATTERN.test(colour)) {
      setDone(null);
      setError(t("settings.dmc.colourInvalid"));
      return;
    }
    run(async () => {
      const saved = await saveDmcShade(wanted, { name: name.trim(), rgb_hex: colour });
      clear();
      return t("settings.dmc.saved", { code: saved.code, name: saved.name });
    });
  };

  const remove = (shade: ApiThreadShade): void =>
    run(async () => {
      await deleteDmcShade(shade.code);
      return shade.source === "added"
        ? t("settings.dmc.deleted", { code: shade.code })
        : t("settings.dmc.restored", { code: shade.code });
    });

  return (
    <section className="panel" aria-labelledby="dmc-table-title">
      <div>
        <div id="dmc-table-title" className="panel-title">
          {t("settings.dmc.title")}
        </div>
        <div className="text-muted" style={{ fontSize: 12 }}>
          {t("settings.dmc.hint")}
        </div>
      </div>

      <form onSubmit={save} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <div className="form-field">
            <span aria-hidden>{t("settings.dmc.code")}</span>
            <DmcCodeInput
              value={code}
              shades={shades}
              placeholder="3999"
              label={t("settings.dmc.code")}
              onChange={setCode}
              onFocus={() => {
                codeAtFocusRef.current = code;
              }}
              onBlur={leaveCode}
              onPick={load}
            />
          </div>
          <label className="form-field" style={{ flex: 1, minWidth: 0 }}>
            <span>{t("settings.dmc.name")}</span>
            <input
              className="input"
              required
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-end", flexWrap: "wrap" }}>
          <label className="form-field">
            <span>{t("settings.dmc.colour")}</span>
            <input
              className="input"
              style={{ width: 116 }}
              maxLength={7}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="#RRGGBB"
              value={colour}
              onChange={(event) => setColour(event.target.value.trim())}
            />
          </label>
          <input
            type="color"
            className="colour-well"
            aria-label={t("settings.dmc.pickColour")}
            value={HEX_PATTERN.test(colour) ? colour.toLowerCase() : DEFAULT_COLOUR}
            onChange={(event) => setColour(event.target.value)}
          />
          <div style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ minHeight: 44 }}
              disabled={busy}
              onClick={clear}
            >
              {t("settings.dmc.clear")}
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ minHeight: 44, padding: "0 18px" }}
              disabled={busy}
            >
              {t("settings.dmc.save")}
            </button>
          </div>
        </div>
      </form>

      {error !== null && (
        <div role="alert" className="form-error">
          {error}
        </div>
      )}
      {done !== null && (
        <div role="status" className="text-muted" style={{ fontSize: 13 }}>
          {done}
        </div>
      )}

      {/* Focusable: a scroll area must also be reachable from the keyboard. */}
      <div
        className="dmc-table"
        role="region"
        aria-label={t("settings.dmc.table", { count: shades.length })}
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">{t("settings.dmc.code")}</th>
              <th scope="col">{t("settings.dmc.name")}</th>
              <th scope="col" aria-label={t("settings.dmc.actions")} />
            </tr>
          </thead>
          <tbody>
            {shades.map((shade) => (
              <tr key={shade.code}>
                <td>
                  <span className="dmc-swatch" style={{ background: shade.rgb_hex }} aria-hidden />
                  {shade.code}
                </td>
                <td>
                  {shade.name}
                  {shade.source !== "builtin" && (
                    <span className="tag tag-accent-2">
                      {shade.source === "added"
                        ? t("settings.dmc.added")
                        : t("settings.dmc.changed")}
                    </span>
                  )}
                </td>
                <td>
                  {shade.source !== "builtin" && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ minHeight: 40, color: "var(--color-accent-700)" }}
                      disabled={busy}
                      aria-label={t(
                        shade.source === "added"
                          ? "settings.dmc.deleteLabel"
                          : "settings.dmc.restoreLabel",
                        { code: shade.code },
                      )}
                      onClick={() => remove(shade)}
                    >
                      {shade.source === "added"
                        ? t("settings.dmc.delete")
                        : t("settings.dmc.restore")}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
