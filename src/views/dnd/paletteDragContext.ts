// Context of the drag from the palette to the calendar (provider: PaletteDrag.tsx).
// Kept apart from the provider so that PaletteDrag.tsx only exports components
// (needed by React Fast Refresh).

import { createContext, useContext } from "react";
import type { DayString } from "../../types";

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

export type PaletteDragCtx = {
  drag: PaletteDragState | null;
  start: (
    e: React.PointerEvent,
    payload: PalettePayload,
    look: PaletteLook,
    onClick?: () => void,
  ) => void;
};

export const PaletteDragContext = createContext<PaletteDragCtx | null>(null);

export function usePaletteDrag() {
  const ctx = useContext(PaletteDragContext);
  if (!ctx) throw new Error("usePaletteDrag outside PaletteDragProvider");
  return ctx;
}
