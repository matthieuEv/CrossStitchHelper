import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

import { PatternThumbnail } from "../components/PatternThumbnail";
import { CloseIcon, PlusIcon } from "../components/Icons";
import { LabelPicker } from "../components/LabelPicker";
import { useT } from "../i18n";
import { translateApiError, type ApiSharedTarget } from "../lib/api";
import { useCompareText, useRelativeTime } from "../lib/format";
import { allLabels, sameLabel } from "../lib/labels";
import {
  LIBRARY_SORTS,
  readStoredLibrarySort,
  storeLibrarySort,
  type LibrarySort,
} from "../lib/librarySort";
import {
  SHARED_SORTS,
  SharedSortContext,
  readStoredSharedSort,
  storeSharedSort,
  type SharedSort,
} from "../lib/sharedSort";
import { summarise, countByColor } from "../pattern/counts";
import type { Pattern, Progress, SpecialProgress } from "../pattern/types";

export interface LibraryEntry {
  pattern: Pattern;
  progress: Progress;
  /** When the pattern was last stitched, in milliseconds since the epoch. */
  lastActivityAt: number;
  /** Progress version known to the server; absent for a purely local pattern. */
  version?: number;
  /** Special stitch progress (Lot 8); absent for a purely local demo pattern
   * (`demo/`), which never has any — see `emptySpecialProgress` for the
   * fallback in `App.tsx`. */
  special?: SpecialProgress;
  /** The shared pattern this one is a copy of, or was shared as (Lot 11). */
  originId?: string | null;
  /** That shared original's content changed since: "update available". */
  updateAvailable?: boolean;
}

export type LibraryTab = "mine" | "shared";

interface LibraryScreenProps {
  /** Shown at the right of the title, before "Sort" — the profile menu on a
   * narrow screen (Lot 10). */
  headerAccessory?: ReactNode;
  entries: readonly LibraryEntry[];
  /** The library is still loading: `entries` is not the real list yet. */
  loading?: boolean;
  wide: boolean;
  onOpen: (patternId: string) => void;
  onImport: () => void;
  /**
   * Pattern actions (issue #52), absent when they cannot apply — the built-in
   * demo patterns, or a library served from the offline cache: both need the
   * server. Each resolves once the library has been refreshed.
   */
  onDuplicate?: (patternId: string, name: string) => Promise<void>;
  onDelete?: (patternId: string) => Promise<void>;
  /** "Edit" action (issue #57): name and labels. */
  onEdit?: (patternId: string, changes: { name: string; labels: string[] }) => Promise<void>;
  /**
   * Shared library (Lot 11, issue #78). With `sharedView`, the Library shows
   * two tabs — one's own patterns, and the shared library this node renders.
   * `sharedBadge` counts what waits for the logged-in profile there (pending
   * requests, for an admin).
   */
  sharedView?: ReactNode;
  sharedBadge?: number;
  /** Number of shared patterns, for the subtitle while that tab is shown. */
  sharedCount?: number;
  tab?: LibraryTab;
  onTabChange?: (tab: LibraryTab) => void;
  /** Put a copy of one's pattern in a shared library — this instance's
   * (`null`), or a paired host's (Lot 11b). */
  onShare?: (patternId: string, targetPeerId: string | null) => Promise<void>;
  /** The shared libraries one can add to; a choice is offered when there is
   * more than one. */
  shareTargets?: ReadonlyArray<ApiSharedTarget>;
  /** Bring a copy up to its shared original; resolves to whether it was
   * done in place (`false`: a new copy was made, see `app/shared.py`). */
  onUpdateFromOrigin?: (patternId: string, newCopyName: string) => Promise<boolean>;
}

/** Holding a card this long opens its actions, like a native long-press. */
const LONG_PRESS_MS = 550;
/** Moving the finger further than this cancels the long-press (a scroll). */
const LONG_PRESS_SLOP_PX = 10;

export function LibraryScreen({
  entries,
  loading = false,
  wide,
  onOpen,
  onImport,
  onDuplicate,
  onDelete,
  onEdit,
  headerAccessory,
  sharedView,
  sharedBadge = 0,
  sharedCount = 0,
  tab = "mine",
  onTabChange,
  onShare,
  shareTargets = [],
  onUpdateFromOrigin,
}: LibraryScreenProps) {
  const t = useT();
  const hasActions = onDuplicate !== undefined && onDelete !== undefined;
  const [actionsFor, setActionsFor] = useState<LibraryEntry | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingShare, setConfirmingShare] = useState(false);
  const [shareTarget, setShareTarget] = useState("");
  // Shown in the sheet after an update that had to make a new copy.
  const [notice, setNotice] = useState<string | null>(null);
  const showingShared = sharedView !== undefined && tab === "shared";
  // The "Edit" form's values while it is open (issue #57).
  const [editing, setEditing] = useState<{ name: string; labels: string[] } | null>(null);
  // Label the library is filtered on (issue #57); `null` = every pattern.
  const [filter, setFilter] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const openActions = (entry: LibraryEntry): void => {
    setActionsFor(entry);
    setConfirmingDelete(false);
    setConfirmingShare(false);
    setNotice(null);
    setEditing(null);
    setActionError(null);
  };
  const closeActions = (): void => {
    if (!busy) setActionsFor(null);
  };
  // Escape closes the actions, like a tap outside them.
  useEffect(() => {
    if (actionsFor === null) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape" && !busy) setActionsFor(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [actionsFor, busy]);

  const runAction = async (action: () => Promise<void | "keep-open">): Promise<void> => {
    setBusy(true);
    setActionError(null);
    try {
      if ((await action()) !== "keep-open") setActionsFor(null);
    } catch (error) {
      setActionError(translateApiError(t, error));
    } finally {
      setBusy(false);
    }
  };

  // Long-press on a card (touch or mouse): opens its actions instead of the
  // pattern. The click that follows the release must then not open it too.
  const pressRef = useRef<{ timer: number; x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);
  const cancelPress = (): void => {
    if (pressRef.current !== null) window.clearTimeout(pressRef.current.timer);
    pressRef.current = null;
  };
  const startPress = (entry: LibraryEntry) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!hasActions) return;
    cancelPress();
    suppressClickRef.current = false;
    const timer = window.setTimeout(() => {
      pressRef.current = null;
      suppressClickRef.current = true;
      openActions(entry);
    }, LONG_PRESS_MS);
    pressRef.current = { timer, x: event.clientX, y: event.clientY };
  };
  const movePress = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    const press = pressRef.current;
    if (press === null) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > LONG_PRESS_SLOP_PX) {
      cancelPress();
    }
  };
  const relative = useRelativeTime();
  // Ages are worked out on every render, not when the library was loaded:
  // coming back to the library an hour later shows an hour more.
  const now = Date.now();
  const compareText = useCompareText();
  const [sort, setSort] = useState<LibrarySort>(readStoredLibrarySort);
  // The "Shared" tab has its own order (issue #91), from the same button.
  const [sharedSort, setSharedSort] = useState<SharedSort>(readStoredSharedSort);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement>(null);

  // The menu closes on a tap anywhere else, or with Escape.
  useEffect(() => {
    if (!sortMenuOpen) return;
    const onPointerDown = (event: PointerEvent): void => {
      if (!sortMenuRef.current?.contains(event.target as Node)) setSortMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setSortMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sortMenuOpen]);

  const chooseSort = (next: LibrarySort): void => {
    setSort(next);
    storeLibrarySort(next);
    setSortMenuOpen(false);
  };
  const chooseSharedSort = (next: SharedSort): void => {
    setSharedSort(next);
    storeSharedSort(next);
    setSortMenuOpen(false);
  };

  // While loading, nothing is listed rather than the patterns at hand (the
  // demo fallback): showing them, then replacing them with the real list a
  // moment later, looks like patterns being deleted (issue #48).
  const shown = loading ? [] : entries;
  const knownLabels = allLabels(shown.map((entry) => entry.pattern.labels), compareText);
  // A label nobody carries any more (just edited away) filters nothing out.
  const activeFilter = knownLabels.find((label) => filter !== null && sameLabel(label, filter)) ?? null;
  const cards = shown.map((entry) => {
    const totals = summarise(countByColor(entry.pattern, entry.progress));
    return { entry, totals };
  });
  // Ties always fall back to recent activity, then name: the order never
  // depends on the order the server happened to list the patterns in.
  const byRecent = (a: (typeof cards)[number], b: (typeof cards)[number]): number =>
    b.entry.lastActivityAt - a.entry.lastActivityAt;
  const byName = (a: (typeof cards)[number], b: (typeof cards)[number]): number =>
    compareText(a.entry.pattern.name, b.entry.pattern.name);
  // By label (issue #90): a pattern files under its first label in
  // alphabetical order, so patterns sharing a label end up side by side;
  // patterns without any label come last.
  const firstLabel = (card: (typeof cards)[number]): string | null =>
    [...(card.entry.pattern.labels ?? [])].sort(compareText)[0] ?? null;
  const byLabel = (a: (typeof cards)[number], b: (typeof cards)[number]): number => {
    const labelA = firstLabel(a);
    const labelB = firstLabel(b);
    if (labelA === null || labelB === null) return labelA === labelB ? 0 : labelA === null ? 1 : -1;
    return compareText(labelA, labelB);
  };
  cards.sort((a, b) => {
    if (sort === "name") return byName(a, b) || byRecent(a, b);
    if (sort === "label") return byLabel(a, b) || byName(a, b) || byRecent(a, b);
    if (sort === "progress") return b.totals.percent - a.totals.percent || byRecent(a, b) || byName(a, b);
    return byRecent(a, b) || byName(a, b);
  });
  const inProgress = cards.filter(
    (card) => card.totals.percent > 0 && card.totals.percent < 100,
  ).length;
  const visibleCards =
    activeFilter === null
      ? cards
      : cards.filter(({ entry }) =>
          (entry.pattern.labels ?? []).some((label) => sameLabel(label, activeFilter)),
        );

  return (
    <div className="screen">
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 16,
          marginBottom: 18,
        }}
      >
        <div>
          <h2 style={{ margin: "0 0 2px" }}>{t("library.title")}</h2>
          <div className="text-muted" style={{ fontSize: 13 }}>
            {/* A non-breaking space keeps the header's height while loading. */}
            {showingShared
              ? t("library.sharedSummary", { count: sharedCount })
              : loading
                ? "\u00a0"
                : t("library.summary", { count: shown.length, active: inProgress })}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {headerAccessory}
          <div ref={sortMenuRef} style={{ position: "relative" }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: 44, padding: "0 16px" }}
              aria-haspopup="menu"
              aria-expanded={sortMenuOpen}
              onClick={() => setSortMenuOpen((open) => !open)}
            >
              {t("library.sort")}
            </button>
            {sortMenuOpen && (
              <div role="menu" aria-label={t("library.sort")} className="menu elev-md">
                {showingShared
                  ? SHARED_SORTS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        role="menuitemradio"
                        aria-checked={sharedSort === option}
                        className="menu-item"
                        onClick={() => chooseSharedSort(option)}
                      >
                        {t(`library.sort.${option}`)}
                      </button>
                    ))
                  : LIBRARY_SORTS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        role="menuitemradio"
                        aria-checked={sort === option}
                        className="menu-item"
                        onClick={() => chooseSort(option)}
                      >
                        {t(`library.sort.${option}`)}
                      </button>
                    ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {!wide && (
        <button
          type="button"
          className="btn btn-primary btn-block elev-md"
          style={{ minHeight: 56, fontSize: 17, gap: 10, marginBottom: 20 }}
          onClick={onImport}
        >
          <PlusIcon size={22} />
          {t("library.importCta")}
        </button>
      )}

      {sharedView !== undefined && (
        <div role="tablist" aria-label={t("library.title")} className="seg" style={{ marginBottom: 18 }}>
          {(["mine", "shared"] as const).map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              aria-pressed={tab === item}
              onClick={() => onTabChange?.(item)}
            >
              {t(`library.tab.${item}`)}
              {item === "shared" && sharedBadge > 0 && (
                <span className="tab-badge" aria-label={t("library.tab.badge", { count: sharedBadge })}>
                  {sharedBadge}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {showingShared ? (
        <SharedSortContext.Provider value={sharedSort}>{sharedView}</SharedSortContext.Provider>
      ) : (
      <>
      {knownLabels.length > 0 && (
        <div
          role="group"
          aria-label={t("library.filter")}
          style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}
        >
          {[null, ...knownLabels].map((label) => (
            <button
              key={label ?? ""}
              type="button"
              className="badge"
              aria-pressed={activeFilter === label}
              onClick={() => setFilter(label)}
              style={{
                fontSize: 13,
                minHeight: 36,
                border:
                  activeFilter === label
                    ? "2px solid var(--color-accent)"
                    : "2px solid transparent",
              }}
            >
              {label ?? t("library.filter.all")}
            </button>
          ))}
        </div>
      )}

      {!loading && shown.length === 0 && (
        <p className="text-muted" style={{ fontSize: 14 }}>
          {t("library.empty")}
        </p>
      )}

      {activeFilter !== null && visibleCards.length === 0 && (
        <p className="text-muted" style={{ fontSize: 13 }}>
          {t("library.filter.empty")}
        </p>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))",
          gap: 16,
        }}
      >
        {visibleCards.map(({ entry, totals }) => (
          <div key={entry.pattern.id} style={{ position: "relative", display: "grid" }}>
            <button
              type="button"
              className="card elev-sm library-card"
              style={{ border: 0, cursor: "pointer", textAlign: "left", padding: 12, gap: 12 }}
              onClick={() => {
                if (suppressClickRef.current) {
                  suppressClickRef.current = false;
                  return;
                }
                onOpen(entry.pattern.id);
              }}
              onPointerDown={startPress(entry)}
              onPointerMove={movePress}
              onPointerUp={cancelPress}
              onPointerCancel={cancelPress}
              onPointerLeave={cancelPress}
              onContextMenu={(event) => {
                // Right click, or a long-press the browser reports as such.
                if (!hasActions) return;
                event.preventDefault();
                cancelPress();
                openActions(entry);
              }}
            >
              <div
                style={{
                  position: "relative",
                  aspectRatio: "4 / 3",
                  borderRadius: 18,
                  overflow: "hidden",
                  background: "var(--color-neutral-200)",
                }}
              >
                <PatternThumbnail
                  pattern={entry.pattern}
                  progress={entry.progress}
                  label={entry.pattern.name}
                />
                {entry.updateAvailable === true && (
                  <span className="tag update-dot">{t("library.updateAvailable")}</span>
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <div className="card-title">{entry.pattern.name}</div>
                  <div className="text-muted num" style={{ fontSize: 13 }}>
                    {totals.percent}%
                  </div>
                </div>
                <div className="text-muted" style={{ fontSize: 12 }}>
                  {t("library.patternMeta", {
                    size: `${entry.pattern.width} × ${entry.pattern.height}`,
                    colors: entry.pattern.palette.length,
                  })}
                </div>
                <div className="bar">
                  <span
                    style={{
                      width: `${totals.percent}%`,
                      background:
                        totals.percent === 100 ? "var(--color-accent-2)" : "var(--color-accent)",
                    }}
                  />
                </div>
                {(entry.pattern.labels ?? []).length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {(entry.pattern.labels ?? []).map((label) => (
                      <span key={label} className="label-tag" style={{ fontSize: 11 }}>
                        {label}
                      </span>
                    ))}
                  </div>
                )}
                <div className="text-faint" style={{ fontSize: 11 }}>
                  {relative((now - entry.lastActivityAt) / 3_600_000)}
                </div>
              </div>
            </button>
            {hasActions && (
              <button
                type="button"
                className="btn btn-icon btn-secondary library-card-more"
                aria-label={t("library.actions", { name: entry.pattern.name })}
                aria-haspopup="dialog"
                onClick={() => openActions(entry)}
              >
                ⋯
              </button>
            )}
          </div>
        ))}
      </div>
      </>
      )}

      {actionsFor !== null && (
        <div className="drawer-backdrop is-fixed" role="presentation" onClick={closeActions}>
          <div
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-label={t("library.actions", { name: actionsFor.pattern.name })}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "14px 18px 8px",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-heading)",
                  fontSize: 18,
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {actionsFor.pattern.name}
              </div>
              <button
                type="button"
                className="btn btn-icon btn-secondary"
                onClick={closeActions}
                aria-label={t("track.close")}
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "6px 18px 22px" }}>
              {editing !== null ? (
                <>
                  <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className="text-muted" style={{ fontSize: 12 }}>
                      {t("library.edit.name")}
                    </span>
                    <input
                      className="input"
                      style={{ minHeight: 46 }}
                      value={editing.name}
                      maxLength={200}
                      onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                    />
                  </label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className="text-muted" style={{ fontSize: 12 }}>
                      {t("labels.title")}
                    </span>
                    <LabelPicker
                      labels={editing.labels}
                      onChange={(labels) => setEditing({ ...editing, labels })}
                      known={knownLabels}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-block"
                    style={{ minHeight: 48 }}
                    disabled={busy || editing.name.trim() === ""}
                    onClick={() =>
                      void runAction(() =>
                        onEdit!(actionsFor.pattern.id, {
                          name: editing.name.trim(),
                          labels: editing.labels,
                        }),
                      )
                    }
                  >
                    {t("library.edit.save")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-block"
                    style={{ minHeight: 48 }}
                    disabled={busy}
                    onClick={() => setEditing(null)}
                  >
                    {t("library.cancel")}
                  </button>
                </>
              ) : notice !== null ? (
                <>
                  <p style={{ margin: 0 }}>{notice}</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-block"
                    style={{ minHeight: 48 }}
                    onClick={() => setActionsFor(null)}
                  >
                    {t("library.ok")}
                  </button>
                </>
              ) : confirmingShare ? (
                <>
                  <p style={{ margin: 0 }}>{t("library.share.confirm", { name: actionsFor.pattern.name })}</p>
                  {shareTargets.length > 1 && (
                    <label className="form-field">
                      <span>{t("shared.target")}</span>
                      <select
                        className="input"
                        style={{ minHeight: 46 }}
                        value={shareTarget}
                        onChange={(event) => setShareTarget(event.target.value)}
                      >
                        {shareTargets.map((target) => (
                          <option key={target.peer_id ?? ""} value={target.peer_id ?? ""}>
                            {target.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <p className="text-muted" style={{ margin: 0, fontSize: 12, lineHeight: 1.5 }}>
                    {t("shared.rightsNotice")}
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary btn-block"
                    style={{ minHeight: 48 }}
                    disabled={busy}
                    onClick={() =>
                      void runAction(() => onShare!(actionsFor.pattern.id, shareTarget === "" ? null : shareTarget))
                    }
                  >
                    {t("library.share.submit")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-block"
                    style={{ minHeight: 48 }}
                    disabled={busy}
                    onClick={() => setConfirmingShare(false)}
                  >
                    {t("library.cancel")}
                  </button>
                </>
              ) : confirmingDelete ? (
                <>
                  <p style={{ margin: 0 }}>{t("library.deleteConfirm", { name: actionsFor.pattern.name })}</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-block"
                    style={{ minHeight: 48 }}
                    disabled={busy}
                    onClick={() => void runAction(() => onDelete!(actionsFor.pattern.id))}
                  >
                    {t("library.deleteConfirmAction")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-block"
                    style={{ minHeight: 48 }}
                    disabled={busy}
                    onClick={() => setConfirmingDelete(false)}
                  >
                    {t("library.cancel")}
                  </button>
                </>
              ) : (
                <>
                  {actionsFor.updateAvailable === true && onUpdateFromOrigin !== undefined && (
                    <div className="panel" style={{ gap: 8 }}>
                      <span style={{ fontSize: 14 }}>{t("library.update.hint")}</span>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ minHeight: 44, alignSelf: "flex-start", padding: "0 18px" }}
                        disabled={busy}
                        onClick={() =>
                          void runAction(async () => {
                            const inPlace = await onUpdateFromOrigin(
                              actionsFor.pattern.id,
                              t("library.update.newCopyName", { name: actionsFor.pattern.name }),
                            );
                            if (inPlace) return undefined;
                            setNotice(t("library.update.newCopy"));
                            return "keep-open";
                          })
                        }
                      >
                        {t("library.update.submit")}
                      </button>
                    </div>
                  )}
                  {actionsFor.originId != null && (
                    <p className="text-muted" style={{ margin: 0, fontSize: 13 }}>
                      {t("library.linkedToShared")}
                    </p>
                  )}
                  {onEdit !== undefined && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-block"
                      style={{ minHeight: 48 }}
                      disabled={busy}
                      onClick={() =>
                        setEditing({
                          name: actionsFor.pattern.name,
                          labels: [...(actionsFor.pattern.labels ?? [])],
                        })
                      }
                    >
                      {t("library.edit")}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-block"
                    style={{ minHeight: 48 }}
                    disabled={busy}
                    onClick={() =>
                      void runAction(() =>
                        onDuplicate!(
                          actionsFor.pattern.id,
                          t("library.copyName", { name: actionsFor.pattern.name }),
                        ),
                      )
                    }
                  >
                    {t("library.duplicate")}
                  </button>
                  {onShare !== undefined && actionsFor.originId == null && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-block"
                      style={{ minHeight: 48 }}
                      disabled={busy}
                      onClick={() => setConfirmingShare(true)}
                    >
                      {t("library.share")}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-block"
                    style={{ minHeight: 48 }}
                    disabled={busy}
                    onClick={() => setConfirmingDelete(true)}
                  >
                    {t("library.delete")}
                  </button>
                </>
              )}
              {actionError !== null && (
                <p role="alert" className="tag tag-accent" style={{ margin: 0 }}>
                  {actionError}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
