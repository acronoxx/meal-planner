// Dates

export type DateString = string; // "YYYY-MM-DDTHH:MM:SS"

export type DayString = string; // "YYYY-MM-DD"

// Catalog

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

export type Nutriscore = "a" | "b" | "c" | "d" | "e" | null;

export type Unit = "g" | "mL";

export type Row = Record<string, string>;

// Nutrition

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

export type NutrientKey = keyof Goals;

export type Nutrients = Record<NutrientKey, number>;

// Planning

export type Entry = {
  id: string;
  date: DateString;
  mealId: string | null;
  items: MealItem[];
};

export type Meal = {
  id: string;
  name: string;
  image: string;
  color: string;
  items: MealItem[];
  archived: boolean;
};

export type MealItem = { id: string; foodId: string; qty: number };

export type Note = {
  id: string;
  date: DateString;
  content: string;
};

// Profile

export type Profile = {
  weight: number;
  height: number;
  age: number;
  sportHours: number;
  sex: Sex;
  objective: Objective;
};

export type Sex = "man" | "woman" | "other";

export type Objective = "lose" | "maintain" | "gain";

// Interface

export type Status = "idle" | "loading" | "ready" | "error";

export type TileName =
  | "catalog"
  | "dayTotals"
  | "details"
  | "help"
  | "history"
  | "goals"
  | "monthTotals"
  | "weekTotals"
  | "yearTotals";

export type Hovered =
  | { kind: "day"; date: DayString }
  | { kind: "food"; id: string }
  | { kind: "entry"; id: string }
  | { kind: "meal"; id: string }
  | null;

export type SummaryPeriod = "day" | "week" | "month" | "year";

// Save

export type Workspace = {
  calendar: Record<string, Entry>;
  meals: Record<string, Meal>;
  goals: Goals;
  notes: Record<string, Note>;
  profile: Profile;
};
