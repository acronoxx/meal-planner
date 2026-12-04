// Side panel: history of the manipulations (zundo temporal store).
// Click a step to jump back (undo n) or forward (redo n) to that state.

import { useStore } from "zustand";
import { Tile } from "../../components/Tile";
import { useAppStore } from "../../stores/store";
import type { Workspace } from "../../types";

type Snapshot = Partial<Workspace>;

// What changed between two consecutive states, in a few words.
function describe(prev: Snapshot | undefined, next: Snapshot): string {
  if (!prev) return "État initial";
  const parts: string[] = [];
  const pc = prev.calendar ?? {},
    nc = next.calendar ?? {};
  const added = Object.keys(nc).filter((id) => !(id in pc)).length;
  const removed = Object.keys(pc).filter((id) => !(id in nc)).length;
  const changed = Object.keys(nc).filter(
    (id) => id in pc && pc[id] !== nc[id],
  ).length;
  if (added) parts.push(`+${added} entrée${added > 1 ? "s" : ""}`);
  if (removed) parts.push(`−${removed} entrée${removed > 1 ? "s" : ""}`);
  if (changed) parts.push(`${changed} modifiée${changed > 1 ? "s" : ""}`);
  if (prev.meals !== next.meals) parts.push("repas");
  if (prev.goals !== next.goals) parts.push("objectifs");
  if (prev.notes !== next.notes) parts.push("notes");
  if (prev.profile !== next.profile) parts.push("profil");
  return parts.join(" · ") || "Modification";
}

export function HistoryPanel() {
  const past = useStore(
    useAppStore.temporal,
    (s) => s.pastStates,
  ) as Snapshot[];
  const future = useStore(
    useAppStore.temporal,
    (s) => s.futureStates,
  ) as Snapshot[];
  const undo = useStore(useAppStore.temporal, (s) => s.undo);
  const redo = useStore(useAppStore.temporal, (s) => s.redo);
  const current = useAppStore((s) => s.calendar);
  const meals = useAppStore((s) => s.meals);
  const goals = useAppStore((s) => s.goals);
  const notes = useAppStore((s) => s.notes);
  const profile = useAppStore((s) => s.profile);
  const now: Snapshot = { calendar: current, meals, goals, notes, profile };

  // Chronological list: past..., current, future (futureStates is stored newest-first).
  const timeline = [...past, now, ...[...future].reverse()];
  const nowIndex = past.length;

  return (
    <Tile
      tile="history"
      title="Historique"
      subtitle={`${past.length} étape(s) annulable(s) · cliquer pour y revenir`}
    >
      <ol className="history">
        {timeline
          .map((s, i) => {
            const steps = i - nowIndex;
            return (
              <li key={i}>
                <button
                  className={
                    steps === 0 ? "current" : steps > 0 ? "future" : ""
                  }
                  disabled={steps === 0}
                  onClick={() => (steps < 0 ? undo(-steps) : redo(steps))}
                >
                  <span className="dot" />
                  <span>{describe(timeline[i - 1], s)}</span>
                  <span className="muted small">
                    {Object.keys(s.calendar ?? {}).length} entrées
                  </span>
                </button>
              </li>
            );
          })
          .reverse()}
      </ol>
    </Tile>
  );
}
