// Drag from the palette (catalog: foods and meals) to the calendar.
// Own pointer-event logic: the gesture in progress is transient state, kept in
// this provider (React state), never in the store. Only the drop is dispatched.
//
// Drop zones are found under the pointer with document.elementFromPoint:
//   [data-entry-id]  -> add the food to this entry
//   [data-day]       -> new entry at this day and time (snapped to 15 min)
// Escape cancels the drag.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  addFoodAt,
  addFoodToEntry,
  addMealAt,
} from "../../stores/actionCreators";
import type { DayString } from "../../types";
import { getMinutesAt } from "../calendar/geometry";

export type PalettePayload = { kind: "food" | "meal"; id: string };
export type PaletteTarget =
  | { kind: "slot"; day: DayString; minutes: number }
  | { kind: "entry"; id: string }
  | null;
export type PaletteLook = { label: string; image: string; color: string };

export type PaletteDragState = {
  payload: PalettePayload;
  look: PaletteLook;
  x: number;
  y: number;
  target: PaletteTarget;
};

type Ctx = {
  drag: PaletteDragState | null;
  start: (
    e: React.PointerEvent,
    payload: PalettePayload,
    look: PaletteLook,
    onClick?: () => void,
  ) => void;
};

const PaletteDragContext = createContext<Ctx | null>(null);

export function usePaletteDrag() {
  const ctx = useContext(PaletteDragContext);
  if (!ctx) throw new Error("usePaletteDrag outside PaletteDragProvider");
  return ctx;
}

const THRESHOLD = 4; // px before a press becomes a drag

// Finds the drop target under the pointer.
export function findTarget(
  x: number,
  y: number,
  payload: PalettePayload,
): PaletteTarget {
  const el = document.elementFromPoint(x, y);
  if (!(el instanceof Element)) return null;
  const entry = el.closest<HTMLElement>("[data-entry-id]");
  if (entry && payload.kind === "food")
    return { kind: "entry", id: entry.dataset.entryId! };
  const col = el.closest<HTMLElement>("[data-day]");
  if (!col) return null;
  const rect = col.getBoundingClientRect();
  const minutes = getMinutesAt()?.(y - rect.top) ?? 12 * 60;
  return { kind: "slot", day: col.dataset.day!, minutes };
}

export function PaletteDragProvider({ children }: { children: ReactNode }) {
  const [drag, setDrag] = useState<PaletteDragState | null>(null);
  const cleanup = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanup.current?.(), []);

  const start = useCallback<Ctx["start"]>((e, payload, look, onClick) => {
    if (e.button !== 0) return;
    const x0 = e.clientX;
    const y0 = e.clientY;
    let current: PaletteDragState | null = null;

    const move = (ev: PointerEvent) => {
      if (!current && Math.hypot(ev.clientX - x0, ev.clientY - y0) < THRESHOLD)
        return;
      ev.preventDefault();
      current = {
        payload,
        look,
        x: ev.clientX,
        y: ev.clientY,
        target: findTarget(ev.clientX, ev.clientY, payload),
      };
      setDrag(current);
    };
    const up = () => {
      stop();
      if (!current) return onClick?.(); // no movement: it was a click
      const t = current.target;
      if (t?.kind === "slot") {
        if (payload.kind === "food") addFoodAt(payload.id, t.day, t.minutes);
        else addMealAt(payload.id, t.day, t.minutes);
      } else if (t?.kind === "entry") {
        addFoodToEntry(t.id, payload.id);
      }
    };
    const key = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") stop(); // cancel: nothing is dispatched
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("keydown", key);
      document.body.classList.remove("dragging");
      cleanup.current = null;
      setDrag(null);
    };

    cleanup.current?.();
    cleanup.current = stop;
    document.body.classList.add("dragging");
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("keydown", key);
  }, []);

  return (
    <PaletteDragContext.Provider value={{ drag, start }}>
      {children}
      {drag && (
        <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>
          {drag.look.image && (
            <img src={drag.look.image} alt="" width={22} height={22} />
          )}
          <span>{drag.look.label}</span>
          <small>
            {drag.target
              ? drag.target.kind === "entry"
                ? "Ajouter à ce repas"
                : "Déposer"
              : "Échap pour annuler"}
          </small>
        </div>
      )}
    </PaletteDragContext.Provider>
  );
}
