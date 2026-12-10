// Selectors: derived data read by the views. Pure functions of the state, so
// they can be memoised in the components (useMemo) or tested alone.
// They always ignore ids that no longer exist

import type { CalendarState } from "./slices/calendar";
import type { DayString, Entry, Food, Meal, Note, Nutrients } from "../types";
import { add, EMPTY, entryNutrients } from "../utils/nutrition";
import { splitDate, weekDays } from "../utils/dates";

// Entries of the displayed week, grouped by day ("YYYY-MM-DD" -> entries sorted by time).
export function entriesByDay(
  calendar: CalendarState,
  weekStart: DayString,
): Record<DayString, Entry[]> {
  const out: Record<DayString, Entry[]> = Object.fromEntries(
    weekDays(weekStart).map((d) => [d, []]),
  );
  for (const e of Object.values(calendar)) {
    const { day } = splitDate(e.date);
    if (out[day]) out[day].push(e);
  }
  for (const list of Object.values(out))
    list.sort((a, b) => a.date.localeCompare(b.date));
  return out;
}

// Nutrient totals per day, for every day that has entries.
export function totalsByDay(
  calendar: CalendarState,
  foods: Record<string, Food>,
): Map<DayString, Nutrients> {
  const out = new Map<DayString, Nutrients>();
  for (const e of Object.values(calendar)) {
    const { day } = splitDate(e.date);
    out.set(day, add(out.get(day) ?? EMPTY, entryNutrients(e, foods)));
  }
  return out;
}

export function dayTotal(
  totals: Map<DayString, Nutrients>,
  day: DayString,
): Nutrients {
  return totals.get(day) ?? EMPTY;
}

export function sumTotals(
  totals: Map<DayString, Nutrients>,
  days: DayString[],
): Nutrients {
  return days.reduce((acc, d) => add(acc, dayTotal(totals, d)), EMPTY);
}

// Selected entries that still exist.
export function selectedEntries(
  calendar: CalendarState,
  ids: string[],
): Entry[] {
  return ids
    .map((id) => calendar[id])
    .filter((e): e is Entry => e !== undefined);
}

export function selectionTotals(
  entries: Entry[],
  foods: Record<string, Food>,
): Nutrients {
  return entries.reduce((acc, e) => add(acc, entryNutrients(e, foods)), EMPTY);
}

// Meals shown in the library (archived = deleted but still appears for days that used the meal).
export function activeMeals(meals: Record<string, Meal>): Meal[] {
  return Object.values(meals)
    .filter((m) => !m.archived)
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

// Does an entry contain a food? (linking: hovered food -> entries)
export function entryHasFood(entry: Entry, foodId: string): boolean {
  return entry.items.some((it) => it.foodId === foodId);
}

// Notes grouped by day ("YYYY-MM-DD" -> notes in creation order).
export function notesByDay(
  notes: Record<string, Note>,
): Map<DayString, Note[]> {
  const out = new Map<DayString, Note[]>();
  for (const n of Object.values(notes)) {
    const { day } = splitDate(n.date);
    out.set(day, [...(out.get(day) ?? []), n]);
  }
  return out;
}

// Foods and meals contained in the selected entries (linking: highlighted in the catalog).
export function selectionContent(
  calendar: Record<string, Entry>,
  ids: string[],
): { foods: Set<string>; meals: Set<string> } {
  const foods = new Set<string>();
  const meals = new Set<string>();
  for (const id of ids) {
    const e = calendar[id];
    if (!e) continue;
    if (e.mealId) meals.add(e.mealId);
    for (const it of e.items) foods.add(it.foodId);
  }
  return { foods, meals };
}
