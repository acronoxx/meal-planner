// Bottom bar: catalog loading, selection, hint about the shortcuts.

import { useMemo, useSyncExternalStore } from "react";
import { getProgress, subscribeProgress } from "../services/catalogSearch";
import { useAppStore } from "../stores/store";
import { fmt } from "../utils/nutrition";

export function StatusBar() {
  const status = useAppStore((s) => s.catalog.status);
  // The selector only returns a reference (instant); the O(n) count is memoised
  // and recomputed only when `foods` changes, not on every action (hover...).
  const foods = useAppStore((s) => s.catalog.foods);
  const total = useMemo(() => Object.keys(foods).length, [foods]);
  const parsed = useSyncExternalStore(subscribeProgress, getProgress);
  const count = status === "loading" ? parsed : total;
  const rejected = useAppStore((s) => s.catalog.rejected);
  const error = useAppStore((s) => s.catalog.error);
  const selected = useAppStore(
    (s) => s.selection.ids.filter((id) => s.calendar[id]).length,
  );
  const clip = useAppStore((s) => s.ui.clipboard.length);

  return (
    <footer className="statusbar">
      <span>
        {status === "loading" && <span className="spinner small" />}
        {status === "error"
          ? `Catalogue : ${error}`
          : `Catalogue : ${fmt(count)} aliments${status === "loading" ? " (chargement…)" : ""}`}
        {rejected > 0 && (
          <span className="muted"> · {fmt(rejected)} lignes ignorées</span>
        )}
      </span>
      <span>
        {selected > 0 ? `${selected} sélectionnée(s)` : "Aucune sélection"}
        {clip > 0 && ` · presse-papiers : ${clip}`}
      </span>
      <span className="muted">
        <kbd>?</kbd> aide · <kbd>Ctrl Z</kbd> annuler · clic droit : menu
      </span>
    </footer>
  );
}
