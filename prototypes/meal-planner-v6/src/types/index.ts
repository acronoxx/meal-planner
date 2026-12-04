// Main types

export type Food = {
  id: string;
  name: string;
  image: string;
  brand: string | null;
  group: string | null;
  subgroup: string | null;
  nutriscore: Nutriscore;
  unit: Unit;
  kcal_100: number;
  protein_100: number;
  fat_100: number;
  carbs_100: number;
  sugars_100: number;
  sodium_100: number;
  fiber_100: number;
  saturatedFat_100: number;
};

export type Meal = {
  id: string;
  name: string;
  image: string;
  color: string;
  items: MealItem[];
  archived: boolean;
};

export type Entry = {
  id: string;
  date: DateString;
  mealId: string | null;
  items: MealItem[];
};

export type Goals = {
  kcal: number | null;
  protein: number | null;
  fat: number | null;
  carbs: number | null;
  sugars: number | null;
  sodium: number | null;
  fiber: number | null;
  saturatedFat: number | null;
};

export type Note = {
  id: string;
  date: DateString;
  content: string;
};

// Secondary types

export type Nutriscore = "a" | "b" | "c" | "d" | "e" | null;

export type DateString = string; // "YYYY-MM-DDTHH:MM:SS"

export type Unit = "g" | "mL";

export type MealItem = { id: string; foodId: string; qty: number };

export type Status = "idle" | "loading" | "ready" | "error";

export type Row = Record<string, string>;

export type TileName =
  "catalog" | "details" | "help" | "history" | "goals" | "nutrientMap"; // v6: replaces dayTotals / weekTotals / monthTotals / yearTotals

export type Hovered =
  | { kind: "day"; date: string }
  | { kind: "food"; id: string }
  | { kind: "entry"; id: string }
  | { kind: "meal"; id: string }
  | null;

// --- Added in prototype v6 ---------------------------------------------------

// The 8 tracked nutrients (same keys as Goals).
export type NutrientKey = keyof Goals;

// Totals of an entry, a day, a selection... (g, except kcal; sodium in g).
export type Nutrients = Record<NutrientKey, number>;

// Day of the calendar, without time: "YYYY-MM-DD".
export type DayString = string;

// Part of the state saved in localStorage, tracked by undo/redo and exported.
export type Workspace = {
  calendar: Record<string, Entry>;
  meals: Record<string, Meal>;
  goals: Goals;
  notes: Record<string, Note>;
  profile: Profile;
};

// Body profile used to compute the goals (Mifflin-St Jeor), from v5.
export type Sex = "man" | "woman" | "other";
export type Objective = "lose" | "maintain" | "gain";
export type Profile = {
  weight: number; // kg
  height: number; // cm
  age: number; // years
  sportHours: number; // hours of sport per week
  sex: Sex;
  objective: Objective;
};

// Pop-ups opened from several views (ui slice).
export type SummaryPeriod = "day" | "week" | "month" | "year";
