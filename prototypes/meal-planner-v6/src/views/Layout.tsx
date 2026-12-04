// Page layout: toolbar, palette (collapsible catalog panel, as in v5), primary
// view (takes all the remaining width); pop-ups (details, goals, history, help,
// bilan, meal editor). No secondary tile for now (to decide later).

import { Icon } from "../components/Icon";
import { useAppStore } from "../stores/store";
import { CalendarView } from "./calendar/CalendarView";
import { CatalogTile } from "./catalog/CatalogTile";
import { DetailsModal } from "./details/DetailsModal";
import { PaletteDragProvider } from "./dnd/PaletteDrag";
import { GoalsModal } from "./goals/GoalsModal";
import { HelpPanel } from "./help/HelpPanel";
import { HistoryPanel } from "./history/HistoryPanel";
import { NotesModal } from "./notes/NotesModal";
import { StatusBar } from "./StatusBar";
import { SummaryModal } from "./summary/SummaryModal";
import { MealEditorModal } from "./meals/MealEditorModal";
import { Toolbar } from "./Toolbar";

export function Layout() {
  const dispatch = useAppStore((s) => s.dispatch);
  const t = useAppStore((s) => s.ui.visibleTiles);
  const summary = useAppStore((s) => s.ui.summary);
  const mealEditor = useAppStore((s) => s.ui.mealEditor);
  const notesDay = useAppStore((s) => s.ui.notesDay);

  return (
    <PaletteDragProvider>
      <div className="app">
        <Toolbar />
        <main
          className={`workspace${t.catalog ? "" : " catalog-closed"}${t.help || t.history ? " with-side" : ""}`}
        >
          {t.catalog ? (
            <aside className="palette">
              <CatalogTile />
            </aside>
          ) : (
            <aside className="palette-rail">
              <button
                className="icon-btn bordered"
                onClick={() =>
                  dispatch({
                    type: "ui/tileToggled",
                    payload: { tile: "catalog" },
                  })
                }
                aria-label="Déployer le catalogue"
                title="Déployer les aliments"
              >
                <Icon name="panelOpen" />
              </button>
              <span className="rail-label">Aliments</span>
            </aside>
          )}
          <CalendarView />
          {(t.help || t.history) && (
            <aside className="tiles">
              {t.history ? <HistoryPanel /> : <HelpPanel />}
            </aside>
          )}
        </main>
        <StatusBar />
      </div>
      {t.details && <DetailsModal />}
      {t.goals && <GoalsModal />}
      {notesDay && <NotesModal key={notesDay} day={notesDay} />}
      {summary && (
        <SummaryModal
          key={`${summary.period}-${summary.day}`}
          initialPeriod={summary.period}
          initialDay={summary.day}
          onClose={() => dispatch({ type: "ui/summaryClosed" })}
        />
      )}
      {mealEditor && (
        <MealEditorModal
          key={mealEditor.mealId ?? "new"}
          mealId={mealEditor.mealId}
          fromIds={mealEditor.fromIds}
        />
      )}
    </PaletteDragProvider>
  );
}
