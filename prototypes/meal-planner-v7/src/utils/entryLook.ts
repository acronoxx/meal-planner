// How an entry is drawn: label, icon and colour come from its meal (if any)
// or from its first food.

import type { Entry, Food, Meal } from "../types";
import { groupColor } from "./colors";

export type EntryLook = { label: string; image: string; color: string };

export function entryLook(
  entry: Entry,
  foods: Record<string, Food>,
  meals: Record<string, Meal>,
): EntryLook {
  const meal = entry.mealId ? meals[entry.mealId] : undefined;
  const first = foods[entry.items[0]?.foodId ?? ""];
  if (meal)
    return {
      label: meal.name,
      image: meal.image || first?.image || "",
      color: meal.color,
    };
  const extra = entry.items.length > 1 ? ` +${entry.items.length - 1}` : "";
  return {
    label: first ? first.name + extra : "Chargement…",
    image: first?.image ?? "",
    color: groupColor(first?.group ?? null),
  };
}
