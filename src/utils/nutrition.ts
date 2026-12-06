// Nutrition helpers: totals of items, entries, days.

import type {
  Entry,
  Food,
  Goals,
  MealItem,
  NutrientKey,
  Nutrients,
} from "../types";

export const NUTRIENTS: readonly {
  key: NutrientKey;
  label: string;
  unit: string;
}[] = [
  { key: "kcal", label: "Énergie", unit: "kcal" },
  { key: "protein", label: "Protéines", unit: "g" },
  { key: "carbs", label: "Glucides", unit: "g" },
  { key: "sugars", label: "dont sucres", unit: "g" },
  { key: "fat", label: "Lipides", unit: "g" },
  { key: "saturatedFat", label: "dont saturés", unit: "g" },
  { key: "fiber", label: "Fibres", unit: "g" },
  { key: "sodium", label: "Sodium", unit: "g" },
];

export const EMPTY: Nutrients = {
  kcal: 0,
  protein: 0,
  fat: 0,
  carbs: 0,
  sugars: 0,
  sodium: 0,
  fiber: 0,
  saturatedFat: 0,
};

export function itemNutrients(food: Food, qty: number): Nutrients {
  const f = qty / 100;
  return {
    kcal: food.kcal_100 * f,
    protein: food.protein_100 * f,
    fat: food.fat_100 * f,
    carbs: food.carbs_100 * f,
    sugars: food.sugars_100 * f,
    sodium: food.sodium_100 * f,
    fiber: food.fiber_100 * f,
    saturatedFat: food.saturatedFat_100 * f,
  };
}

export function add(a: Nutrients, b: Nutrients): Nutrients {
  const out = { ...a };
  for (const k of Object.keys(out) as NutrientKey[]) out[k] += b[k];
  return out;
}

// Items whose food is not loaded (yet) count as 0.
export function itemsNutrients(
  items: MealItem[],
  foods: Record<string, Food>,
): Nutrients {
  let total = EMPTY;
  for (const it of items) {
    const food = foods[it.foodId];
    if (food) total = add(total, itemNutrients(food, it.qty));
  }
  return total;
}

export function entryNutrients(
  entry: Entry,
  foods: Record<string, Food>,
): Nutrients {
  return itemsNutrients(entry.items, foods);
}

// Protein and fiber are minimums to reach: going above is fine.
export const MINIMUMS: readonly NutrientKey[] = ["protein", "fiber"];

// Nutrients whose total is above the target (null target = no limit; minimums never count).
export function overTargets(total: Nutrients, goals: Goals): NutrientKey[] {
  return (Object.keys(goals) as NutrientKey[]).filter((k) => {
    const g = goals[k];
    return g !== null && !MINIMUMS.includes(k) && total[k] > g;
  });
}

export function fmt(value: number, digits = 0): string {
  return value.toLocaleString("fr-FR", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  });
}
