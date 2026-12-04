// Validation of a workspace coming from outside the app (localStorage, imported
// JSON file). Anything can be in there: never trust it, rebuild a clean copy.
//
// Tolerant: an invalid entry, meal or note is dropped (and counted), numbers
// are clamped, an invalid goal falls back to its default. Only a file that is
// not a workspace at all is refused. (Before: one bad value, e.g. a portion of
// 12 kg, made the whole save rejected, so everything was lost at reload.)

import { goalsInitial } from "../stores/slices/goals";
import { profileInitial } from "../stores/slices/profile";
import type {
  Entry,
  Goals,
  Meal,
  MealItem,
  Note,
  Profile,
  Workspace,
} from "../types";

export const MAX_QTY = 10_000; // g or mL in one item
const MAX_RECORDS = 50_000;
const MAX_ITEMS = 200; // foods in one entry / meal
const DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const IMAGE_RE = /^\/openmoji\/[0-9A-Fa-f-]+\.svg$|^$/; // only our local icons

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown, max = 200): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= max;
const isNum = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
const clamp = (x: number, min: number, max: number) =>
  Math.min(max, Math.max(min, x));

function items(v: unknown): MealItem[] | null {
  if (!Array.isArray(v)) return null;
  const out: MealItem[] = [];
  for (const it of v.slice(0, MAX_ITEMS)) {
    if (
      !isObj(it) ||
      !isStr(it.id) ||
      !isStr(it.foodId) ||
      !isNum(it.qty) ||
      it.qty <= 0
    )
      continue;
    out.push({
      id: it.id,
      foodId: it.foodId,
      qty: clamp(Math.round(it.qty), 1, MAX_QTY),
    });
  }
  return out.length ? out : null;
}

function entry(v: unknown): Entry | null {
  if (!isObj(v) || !isStr(v.id) || !isStr(v.date) || !DATE_RE.test(v.date))
    return null;
  const its = items(v.items);
  if (!its) return null;
  return {
    id: v.id,
    date: v.date,
    mealId: isStr(v.mealId) ? v.mealId : null,
    items: its,
  };
}

function meal(v: unknown): Meal | null {
  if (!isObj(v) || !isStr(v.id)) return null;
  const its = items(v.items);
  if (!its) return null;
  return {
    id: v.id,
    name:
      typeof v.name === "string" && v.name.trim()
        ? v.name.slice(0, 80)
        : "Repas",
    image: typeof v.image === "string" && IMAGE_RE.test(v.image) ? v.image : "",
    color:
      typeof v.color === "string" && COLOR_RE.test(v.color)
        ? v.color
        : "#2f6b4f",
    items: its,
    archived: v.archived === true,
  };
}

function note(v: unknown): Note | null {
  if (
    !isObj(v) ||
    !isStr(v.id) ||
    !isStr(v.date) ||
    !DATE_RE.test(v.date) ||
    typeof v.content !== "string"
  )
    return null;
  return { id: v.id, date: v.date, content: v.content.slice(0, 2000) };
}

function goals(v: unknown): Goals {
  const out = { ...goalsInitial };
  if (!isObj(v)) return out;
  for (const k of Object.keys(out) as (keyof Goals)[]) {
    const x = v[k];
    if (x === null) out[k] = null;
    else if (isNum(x) && x >= 0) out[k] = Math.min(x, 100_000);
  }
  return out;
}

function profile(v: unknown): Profile {
  if (!isObj(v)) return profileInitial;
  const num = (x: unknown, min: number, max: number, def: number) =>
    isNum(x) ? clamp(x, min, max) : def;
  return {
    weight: num(v.weight, 20, 400, profileInitial.weight),
    height: num(v.height, 80, 260, profileInitial.height),
    age: num(v.age, 5, 120, profileInitial.age),
    sportHours: num(v.sportHours, 0, 60, profileInitial.sportHours),
    sex:
      v.sex === "man" || v.sex === "woman" || v.sex === "other"
        ? v.sex
        : profileInitial.sex,
    objective:
      v.objective === "lose" ||
      v.objective === "maintain" ||
      v.objective === "gain"
        ? v.objective
        : profileInitial.objective,
  };
}

// Rebuilds a record, dropping the invalid values. `ignored` counts them.
function record<T extends { id: string }>(
  v: unknown,
  parse: (x: unknown) => T | null,
  count: { ignored: number },
) {
  const out: Record<string, T> = {};
  if (!isObj(v)) return out;
  for (const raw of Object.values(v).slice(0, MAX_RECORDS)) {
    const x = parse(raw);
    if (x) out[x.id] = x;
    else count.ignored++;
  }
  return out;
}

export type ParsedWorkspace = { workspace: Workspace; ignored: number };

// Returns a clean workspace (and how many invalid items were dropped), or null
// if the value is not a workspace at all.
export function parseWorkspace(v: unknown): ParsedWorkspace | null {
  if (!isObj(v) || (!("calendar" in v) && !("meals" in v) && !("goals" in v)))
    return null;
  const count = { ignored: 0 };
  const workspace: Workspace = {
    calendar: record(v.calendar, entry, count),
    meals: record(v.meals, meal, count),
    notes: record(v.notes, note, count),
    goals: goals(v.goals),
    profile: profile(v.profile),
  };
  return { workspace, ignored: count.ignored };
}
