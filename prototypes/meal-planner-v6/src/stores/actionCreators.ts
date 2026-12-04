// Action creators: build the payload of an action (new ids, dates, quantities)
// from the current state, then dispatch it. Ids and dates are generated here,
// never in the reducers, so that the reducers stay pure.
// This is where every gesture is committed to the store.

import type { DayString, Entry, MealItem, TileName } from "../types";
import type { Action } from "./actions";
import {
  joinDate,
  parseDay,
  shiftDate,
  snap,
  splitDate,
  today,
  weekDays,
} from "../utils/dates";
import { entriesByDay, selectedEntries } from "./selectors";
import { useAppStore } from "./store";

// crypto.randomUUID only exists in secure contexts (https, localhost): fallback
// when the app is opened from another address (e.g. http://192.168.x.x:5180).
const uid = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const state = () => useAppStore.getState();
const dispatch = (action: Action) => useAppStore.getState().dispatch(action);

// Several actions, ONE undo step: zundo records the state before the first
// action, then is paused for the others.
function dispatchAll(actions: Action[]) {
  const temporal = useAppStore.temporal.getState();
  actions.forEach((a, i) => {
    dispatch(a);
    if (i === 0) temporal.pause();
  });
  temporal.resume();
}

export const DEFAULT_QTY = 100; // g or mL added when a food is dropped
const MIN_QTY = 5;
const MAX_QTY = 5_000; // one item: 5 kg max (keeps the saved data valid)
const clampQty = (q: number) =>
  Math.min(MAX_QTY, Math.max(MIN_QTY, Math.round(q)));

const copyItems = (items: MealItem[], factor = 1): MealItem[] =>
  items.map((it) => ({
    id: uid(),
    foodId: it.foodId,
    qty: clampQty(it.qty * factor),
  }));

// --- Creation ----------------------------------------------------------------

export function addFoodAt(foodId: string, day: DayString, minutes: number) {
  const entry: Entry = {
    id: uid(),
    date: joinDate(day, minutes),
    mealId: null,
    items: [{ id: uid(), foodId, qty: DEFAULT_QTY }],
  };
  dispatch({ type: "calendar/created", payload: [entry] });
  dispatch({ type: "selection/replaced", payload: { ids: [entry.id] } });
}

export function addMealAt(mealId: string, day: DayString, minutes: number) {
  const meal = state().meals[mealId];
  if (!meal) return;
  const entry: Entry = {
    id: uid(),
    date: joinDate(day, minutes),
    mealId,
    items: copyItems(meal.items),
  };
  dispatch({ type: "calendar/created", payload: [entry] });
  dispatch({ type: "selection/replaced", payload: { ids: [entry.id] } });
}

// Dropping a food on an existing entry adds it to that entry.
export function addFoodToEntry(entryId: string, foodId: string) {
  const entry = state().calendar[entryId];
  if (!entry) return;
  const existing = entry.items.find((it) => it.foodId === foodId);
  const items = existing
    ? entry.items.map((it) =>
        it === existing ? { ...it, qty: clampQty(it.qty + DEFAULT_QTY) } : it,
      )
    : [...entry.items, { id: uid(), foodId, qty: DEFAULT_QTY }];
  dispatch({ type: "calendar/updated", payload: [{ ...entry, items }] });
}

// Quick add (+ button): today if it is in the displayed week, else Monday, at noon.
export function quickAddFood(foodId: string) {
  const { weekStart } = state().ui;
  const days = weekDays(weekStart);
  const now = today();
  addFoodAt(foodId, days.includes(now) ? now : weekStart, 12 * 60);
}

// --- Manipulation of entries ---------------------------------------------------

export function moveEntries(ids: string[], days: number, minutes: number) {
  if (days === 0 && minutes === 0) return;
  const moved = selectedEntries(state().calendar, ids).map((e) => ({
    ...e,
    date: shiftDate(e.date, days, minutes),
  }));
  dispatch({ type: "calendar/updated", payload: moved });
}

export function duplicateEntries(ids: string[], days: number, minutes: number) {
  const copies = selectedEntries(state().calendar, ids).map((e) => ({
    ...e,
    id: uid(),
    date: shiftDate(e.date, days, minutes),
    items: copyItems(e.items),
  }));
  if (copies.length === 0) return;
  dispatch({ type: "calendar/created", payload: copies });
  dispatch({
    type: "selection/replaced",
    payload: { ids: copies.map((c) => c.id) },
  });
}

export function deleteEntries(ids: string[]) {
  const existing = selectedEntries(state().calendar, ids);
  if (existing.length === 0) return;
  dispatch({
    type: "calendar/deleted",
    payload: existing.map((e) => ({ id: e.id })),
  });
}

// Portion resizing: every item of the entry is scaled by the same factor.
export function scaleEntry(id: string, factor: number) {
  const entry = state().calendar[id];
  if (!entry || factor === 1) return;
  const items = entry.items.map((it) => ({
    ...it,
    qty: clampQty(it.qty * factor),
  }));
  dispatch({ type: "calendar/updated", payload: [{ ...entry, items }] });
}

export function setItemQty(entryId: string, itemId: string, qty: number) {
  const entry = state().calendar[entryId];
  if (!entry || !Number.isFinite(qty)) return;
  const items = entry.items.map((it) =>
    it.id === itemId ? { ...it, qty: clampQty(qty) } : it,
  );
  dispatch({ type: "calendar/updated", payload: [{ ...entry, items }] });
}

export function removeItem(entryId: string, itemId: string) {
  const entry = state().calendar[entryId];
  if (!entry) return;
  const items = entry.items.filter((it) => it.id !== itemId);
  if (items.length === 0)
    dispatch({ type: "calendar/deleted", payload: [{ id: entryId }] });
  else dispatch({ type: "calendar/updated", payload: [{ ...entry, items }] });
}

// --- Clipboard -----------------------------------------------------------------

export function copyEntries(ids: string[]) {
  const entries = selectedEntries(state().calendar, ids);
  if (entries.length) dispatch({ type: "ui/copied", payload: { entries } });
}

// The earliest copied entry lands on (day, minutes); the others keep their offset.
export function pasteAt(day: DayString, minutes: number) {
  const clip = state().ui.clipboard;
  if (clip.length === 0) return;
  const first = clip.reduce((a, b) => (a.date < b.date ? a : b));
  const origin = splitDate(first.date);
  const dayOffset = Math.round(
    (parseDay(day).getTime() - parseDay(origin.day).getTime()) / 86_400_000,
  );
  const minOffset = snap(minutes, 15) - origin.minutes;
  const copies = clip.map((e) => ({
    ...e,
    id: uid(),
    date: shiftDate(e.date, dayOffset, minOffset),
    items: copyItems(e.items),
  }));
  dispatch({ type: "calendar/created", payload: copies });
  dispatch({
    type: "selection/replaced",
    payload: { ids: copies.map((c) => c.id) },
  });
}

// --- Meals (named groups of foods) ---------------------------------------------

export function updateMeal(
  id: string,
  patch: { name?: string; color?: string },
) {
  const meal = state().meals[id];
  if (!meal) return;
  const name = patch.name?.trim().slice(0, 80);
  dispatch({
    type: "meals/updated",
    payload: { ...meal, ...patch, name: name || meal.name },
  });
}

// Soft delete: the meal leaves the library, its entries stay in the calendar.
export function archiveMeal(id: string) {
  const meal = state().meals[id];
  if (meal)
    dispatch({ type: "meals/updated", payload: { ...meal, archived: true } });
}

// --- Selection helpers -----------------------------------------------------------

export function selectDay(day: DayString, extend: boolean) {
  const { calendar, ui } = state();
  const ids = (entriesByDay(calendar, ui.weekStart)[day] ?? []).map(
    (e) => e.id,
  );
  dispatch({
    type: extend ? "selection/extended" : "selection/replaced",
    payload: { ids },
  });
}

export function selectWeek() {
  const { calendar, ui } = state();
  const ids = Object.values(entriesByDay(calendar, ui.weekStart))
    .flat()
    .map((e) => e.id);
  dispatch({ type: "selection/replaced", payload: { ids } });
}

// --- Pop-ups and panels (visibleTiles of the ui slice) -------------------------

export function openTile(tile: TileName) {
  if (!state().ui.visibleTiles[tile])
    dispatch({ type: "ui/tileToggled", payload: { tile } });
}

export function closeTile(tile: TileName) {
  if (state().ui.visibleTiles[tile])
    dispatch({ type: "ui/tileToggled", payload: { tile } });
}

// Details pop-up: a food of the catalog, or (id = null) the selected entries.
export function showDetails(foodId: string | null) {
  dispatch({ type: "ui/foodInspected", payload: { id: foodId } });
  openTile("details");
}

// --- Meal editor ----------------------------------------------------------------

export function openMealEditor(mealId: string | null, fromIds: string[] = []) {
  dispatch({ type: "ui/mealEditorOpened", payload: { mealId, fromIds } });
}

export type MealDraft = {
  name: string;
  color: string;
  image: string;
  items: { foodId: string; qty: number }[];
};

// Creates (id = null) or updates a meal. Options:
//   replaceIds: calendar entries replaced by ONE entry of this meal (at the earliest time)
//   place: also put the meal in the calendar at this slot
export function saveMeal(
  id: string | null,
  draft: MealDraft,
  options: {
    replaceIds?: string[];
    place?: { day: DayString; minutes: number };
  } = {},
): string | null {
  const name = draft.name.trim().slice(0, 80) || "Repas";
  const items = draft.items
    .filter((it) => it.qty > 0)
    .map((it) => ({
      id: uid(),
      foodId: it.foodId,
      qty: clampQty(it.qty),
    }));
  if (items.length === 0) return null;
  const mealId = id ?? uid();
  const meal = {
    id: mealId,
    name,
    color: draft.color,
    image: draft.image,
    items,
    archived: false,
  };
  const actions: Action[] = [
    { type: id ? "meals/updated" : "meals/created", payload: meal },
  ];

  const replaced = selectedEntries(state().calendar, options.replaceIds ?? []);
  let newEntry: Entry | null = null;
  if (replaced.length) {
    const first = replaced.reduce((a, b) => (a.date < b.date ? a : b));
    newEntry = { id: uid(), date: first.date, mealId, items: copyItems(items) };
    actions.push({
      type: "calendar/deleted",
      payload: replaced.map((e) => ({ id: e.id })),
    });
  } else if (options.place) {
    newEntry = {
      id: uid(),
      date: joinDate(options.place.day, options.place.minutes),
      mealId,
      items: copyItems(items),
    };
  }
  if (newEntry) actions.push({ type: "calendar/created", payload: [newEntry] });
  dispatchAll(actions); // one undo step for the whole operation
  if (newEntry)
    dispatch({ type: "selection/replaced", payload: { ids: [newEntry.id] } });
  return mealId;
}

// Side panel (right): help or history, one at a time.
export function toggleSidePanel(tile: "help" | "history") {
  const other = tile === "help" ? "history" : "help";
  closeTile(other);
  if (state().ui.visibleTiles[tile]) closeTile(tile);
  else openTile(tile);
}

// --- Notes (annotations of a day) ------------------------------------------------

export function openNotes(day: DayString) {
  dispatch({ type: "ui/notesOpened", payload: { day } });
}

export function addNote(day: DayString, content: string) {
  const text = content.trim().slice(0, 2000);
  if (!text) return;
  dispatch({
    type: "notes/created",
    payload: { id: uid(), date: joinDate(day, 0), content: text },
  });
}

export function updateNote(id: string, content: string) {
  const note = state().notes[id];
  const text = content.trim().slice(0, 2000);
  if (!note || text === note.content) return;
  if (!text) dispatch({ type: "notes/deleted", payload: { id } });
  else dispatch({ type: "notes/updated", payload: { ...note, content: text } });
}

export function deleteNote(id: string) {
  dispatch({ type: "notes/deleted", payload: { id } });
}
