// Top bar. Left: undo/redo, zoom. Centre: today, month « ‹ week › ».
// Right: the pop-ups of v5 (Bilan, Objectifs, Historique, Aide), export/import.

import { useRef, useState } from "react";
import { useStore } from "zustand";
import { Icon } from "../components/Icon";
import { openTile, toggleSidePanel } from "../stores/actionCreators";
import { domain, useAppStore } from "../stores/store";
import {
  addDays,
  formatShort,
  parseDay,
  toDay,
  today,
  weekDays,
} from "../utils/dates";
import { parseWorkspace } from "../utils/validate";

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export function Toolbar() {
  const dispatch = useAppStore((s) => s.dispatch);
  const weekStart = useAppStore((s) => s.ui.weekStart);
  const zoom = useAppStore((s) => s.ui.zoomLevel);
  const helpOpen = useAppStore((s) => s.ui.visibleTiles.help);
  const historyOpen = useAppStore((s) => s.ui.visibleTiles.history);
  const selectionOpen = useAppStore((s) => s.ui.visibleTiles.selection);
  const selectionSize = useAppStore((s) => s.selection.ids.length);
  const canUndo = useStore(
    useAppStore.temporal,
    (s) => s.pastStates.length > 0,
  );
  const canRedo = useStore(
    useAppStore.temporal,
    (s) => s.futureStates.length > 0,
  );
  const { undo, redo } = useAppStore.temporal.getState();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  const flash = (m: string) => {
    setMessage(m);
    window.setTimeout(() => setMessage(null), 3500);
  };

  const exportJson = () => {
    const blob = new Blob(
      [JSON.stringify(domain(useAppStore.getState()), null, 1)],
      {
        type: "application/json",
      },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `meal-planner-${today()}.json`;
    // In the document and revoked later: Firefox ignores a detached link, and
    // revoking the URL right after click() can cancel the download.
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    flash("Espace de travail exporté.");
  };

  const importJson = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES)
      return flash("Fichier trop gros (5 Mo max).");
    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      return flash("Fichier illisible : JSON attendu.");
    }
    const parsed = parseWorkspace(data);
    if (!parsed)
      return flash("Ce fichier n'est pas un espace de travail Meal Planner.");
    dispatch({ type: "workspace/loaded", payload: parsed.workspace });
    const n = Object.keys(parsed.workspace.calendar).length;
    flash(
      `Importé : ${n} entrée(s)${parsed.ignored ? `, ${parsed.ignored} élément(s) invalide(s) ignoré(s)` : ""} · Ctrl Z pour annuler.`,
    );
  };

  const go = (day: string) =>
    dispatch({ type: "ui/weekChanged", payload: { day } });
  const shiftMonth = (n: number) => {
    const d = parseDay(weekStart);
    go(
      toDay(
        new Date(
          d.getFullYear(),
          d.getMonth() + n,
          Math.min(d.getDate(), 28),
          12,
        ),
      ),
    );
  };
  const setZoom = (z: number) =>
    dispatch({ type: "ui/zoomChanged", payload: { zoomLevel: z } });
  const summaryDay = weekDays(weekStart).includes(today())
    ? today()
    : weekStart;

  return (
    <header className="toolbar">
      <div className="toolbar-left">
        <div className="brand">
          <span className="logo">🥗</span>
          <strong>Meal Planner</strong>
        </div>
        <div className="group">
          <button
            className="icon-btn"
            disabled={!canUndo}
            onClick={() => undo()}
            aria-label="Annuler"
            title="Annuler (Ctrl Z)"
          >
            <Icon name="undo" />
          </button>
          <button
            className="icon-btn"
            disabled={!canRedo}
            onClick={() => redo()}
            aria-label="Rétablir"
            title="Rétablir (Ctrl Maj Z)"
          >
            <Icon name="redo" />
          </button>
        </div>
        <div className="group">
          <button
            className="icon-btn"
            onClick={() => setZoom(zoom / 1.2)}
            aria-label="Dézoomer"
            title="Dézoomer (−)"
          >
            <Icon name="minus" />
          </button>
          <span className="zoom-label">{Math.round(zoom * 100)} %</span>
          <button
            className="icon-btn"
            onClick={() => setZoom(zoom * 1.2)}
            aria-label="Zoomer"
            title="Zoomer (+)"
          >
            <Icon name="plus" />
          </button>
          <button
            className="icon-btn"
            onClick={() => {
              dispatch({ type: "ui/viewReset" });
              window.dispatchEvent(new Event("calendar:recenter"));
            }}
            aria-label="Recentrer la vue"
            title="Recentrer (0)"
          >
            <Icon name="focus" />
          </button>
        </div>
      </div>

      <div className="toolbar-center">
        <button className="btn ghost" onClick={() => go(today())}>
          Aujourd'hui
        </button>
        <button
          className="icon-btn"
          onClick={() => shiftMonth(-1)}
          aria-label="Mois précédent"
          title="Mois précédent"
        >
          <Icon name="leftDouble" />
        </button>
        <button
          className="icon-btn"
          onClick={() => go(addDays(weekStart, -7))}
          aria-label="Semaine précédente"
          title="Semaine précédente"
        >
          <Icon name="left" />
        </button>
        <span className="week-label">
          {formatShort(weekStart)} – {formatShort(addDays(weekStart, 6))}
        </span>
        <button
          className="icon-btn"
          onClick={() => go(addDays(weekStart, 7))}
          aria-label="Semaine suivante"
          title="Semaine suivante"
        >
          <Icon name="right" />
        </button>
        <button
          className="icon-btn"
          onClick={() => shiftMonth(1)}
          aria-label="Mois suivant"
          title="Mois suivant"
        >
          <Icon name="rightDouble" />
        </button>
      </div>

      <div className="toolbar-right">
        <button
          className="btn ghost"
          onClick={() =>
            dispatch({
              type: "ui/summaryOpened",
              payload: { period: "week", day: summaryDay },
            })
          }
          title="Bilan du jour, de la semaine, du mois ou de l'année"
        >
          <Icon name="chart" /> Bilan
        </button>
        <button className="btn" onClick={() => openTile("goals")}>
          <Icon name="target" /> Objectifs
        </button>
        <button
          className={`icon-btn round bordered with-count${selectionOpen ? " active" : ""}`}
          aria-pressed={selectionOpen}
          onClick={() => toggleSidePanel("selection")}
          aria-label="Sélection"
          title="Sélection : portions et total (S)"
        >
          <Icon name="list" size={18} />
          {selectionSize > 0 && <span className="btn-count">{selectionSize}</span>}
        </button>
        <button
          className={`icon-btn round bordered${historyOpen ? " active" : ""}`}
          aria-pressed={historyOpen}
          onClick={() => toggleSidePanel("history")}
          aria-label="Historique"
          title="Historique"
        >
          <Icon name="history" size={18} />
        </button>
        <button
          className={`icon-btn round bordered${helpOpen ? " active" : ""}`}
          aria-pressed={helpOpen}
          onClick={() => toggleSidePanel("help")}
          aria-label="Aide"
          title="Aide (?)"
        >
          <Icon name="help" size={18} />
        </button>
        <span className="sep" />
        <button
          className="icon-btn"
          onClick={exportJson}
          title="Exporter l'espace de travail (JSON)"
          aria-label="Exporter"
        >
          <Icon name="download" />
        </button>
        <button
          className="icon-btn"
          onClick={() => fileRef.current?.click()}
          title="Importer un espace de travail (JSON)"
          aria-label="Importer"
        >
          <Icon name="upload" />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            importJson(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </header>
  );
}
