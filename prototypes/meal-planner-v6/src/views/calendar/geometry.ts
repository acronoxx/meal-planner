// Geometry of the week calendar, shared by rendering and hit-testing.
//
// Adaptive time scale: an hour without any entry (on the whole week) is
// compressed; an hour with entries grows to show them all. Inside a cell
// (day x hour) the entries are laid out left to right, sorted by time.
//
// Visual encoding of an entry:
//   column = day, row = hour (exact time in the details),
//   size = energy (kcal) -> resizing the chip changes the portion,
//   colour = meal colour or PNNS group, icon = OpenMoji;
//   a single food is drawn as its icon only, a meal / several foods as a pill.

import type { DayString, Entry, Food } from "../../types";
import { snap, splitDate } from "../../utils/dates";
import { entryNutrients } from "../../utils/nutrition";

export const GUTTER = 56; // width of the hours column (px)
export const HEADER_H = 58;
const COMPACT_H = 20; // empty hour, at zoom 1
const MIN_BUSY_H = 46; // hour with entries, at zoom 1
const PAD = 5; // padding inside a cell
const GAP = 4; // between chips

export type Kind = "chip" | "pill";
export type Box = {
  id: string;
  dayIndex: number;
  hour: number;
  left: number;
  top: number;
  width: number;
  height: number;
  kcal: number;
  kind: Kind;
};
export type Layout = {
  hourTop: number[];
  hourH: number[];
  busy: boolean[]; // hours with at least one entry
  total: number;
  boxes: Map<string, Box>;
};

// Size of an entry from its energy (area ~ kcal), and the inverse.
export function chipSize(kcal: number, zoom: number) {
  return Math.round(
    (24 + 14 * Math.sqrt(Math.min(Math.max(kcal, 0), 1500) / 300)) * zoom,
  );
}
export function kcalFromSize(size: number, zoom: number) {
  const r = Math.max(0, size / zoom - 24) / 14;
  return r * r * 300;
}

export const kindOf = (e: Entry): Kind =>
  e.mealId !== null || e.items.length > 1 ? "pill" : "chip";

export function computeLayout(
  days: DayString[],
  byDay: Record<DayString, Entry[]>,
  foods: Record<string, Food>,
  colW: number,
  zoom: number,
  compact: boolean, // semantic zoom: pills drawn as chips
  minTotal = 0, // height to fill (the empty hours share the free space)
): Layout {
  const hourH = Array.from({ length: 24 }, () => Math.round(COMPACT_H * zoom));
  const busy = Array.from({ length: 24 }, () => false);
  const cells: { dayIndex: number; hour: number; boxes: Box[] }[] = [];

  days.forEach((day, dayIndex) => {
    const byHour = new Map<number, Entry[]>();
    for (const e of byDay[day] ?? []) {
      const h = Math.floor(splitDate(e.date).minutes / 60);
      byHour.set(h, [...(byHour.get(h) ?? []), e]);
    }
    for (const [hour, entries] of byHour) {
      // Flow layout inside the cell (relative coordinates).
      const boxes: Box[] = [];
      let x = PAD;
      let y = PAD;
      let rowH = 0;
      for (const e of entries) {
        const kcal = entryNutrients(e, foods).kcal;
        const s = chipSize(kcal, zoom);
        const kind: Kind = compact ? "chip" : kindOf(e);
        const w = kind === "pill" ? colW - 2 * PAD : s;
        if (x > PAD && x + w > colW - PAD) {
          x = PAD;
          y += rowH + GAP;
          rowH = 0;
        }
        boxes.push({
          id: e.id,
          dayIndex,
          hour,
          left: x,
          top: y,
          width: w,
          height: s,
          kcal,
          kind,
        });
        x += w + GAP;
        rowH = Math.max(rowH, s);
      }
      cells.push({ dayIndex, hour, boxes });
      hourH[hour] = Math.round(
        Math.max(hourH[hour], MIN_BUSY_H * zoom, y + rowH + PAD),
      );
      busy[hour] = true;
    }
  });

  // If the day is shorter than the view, the empty hours share the free space.
  const used = hourH.reduce((a, b) => a + b, 0);
  const quiet = busy.filter((b) => !b).length;
  if (minTotal > used && quiet > 0) {
    const extra = Math.floor((minTotal - used) / quiet);
    for (let h = 0; h < 24; h++) if (!busy[h]) hourH[h] += extra;
  }

  const hourTop: number[] = [];
  let acc = 0;
  for (let h = 0; h < 24; h++) {
    hourTop.push(acc);
    acc += hourH[h];
  }

  const boxes = new Map<string, Box>();
  for (const c of cells)
    for (const b of c.boxes)
      boxes.set(b.id, {
        ...b,
        left: GUTTER + c.dayIndex * colW + b.left,
        top: hourTop[c.hour] + b.top,
      });
  return { hourTop, hourH, busy, total: acc, boxes };
}

// Content y (px) -> minutes of the day, snapped to 15 min.
export function minutesAt(layout: Layout, y: number): number {
  let h = 23;
  for (let i = 0; i < 24; i++)
    if (y < layout.hourTop[i] + layout.hourH[i]) {
      h = i;
      break;
    }
  const frac = Math.max(
    0,
    Math.min(0.99, (y - layout.hourTop[h]) / layout.hourH[h]),
  );
  return Math.min(h * 60 + 45, h * 60 + snap(frac * 60, 15));
}

// Minutes -> content y (px).
export function yOf(layout: Layout, minutes: number): number {
  const h = Math.min(23, Math.floor(minutes / 60));
  return layout.hourTop[h] + ((minutes % 60) / 60) * layout.hourH[h];
}

export function intersects(
  a: { left: number; top: number; width: number; height: number },
  b: { left: number; top: number; width: number; height: number },
) {
  return (
    a.left < b.left + b.width &&
    b.left < a.left + a.width &&
    a.top < b.top + b.height &&
    b.top < a.top + a.height
  );
}

// The calendar publishes its current "y -> minutes" so that the palette drag
// (another component) can compute the drop time.
let currentMinutesAt: ((y: number) => number) | null = null;
export function setMinutesAt(f: ((y: number) => number) | null) {
  currentMinutesAt = f;
}
export const getMinutesAt = () => currentMinutesAt;
