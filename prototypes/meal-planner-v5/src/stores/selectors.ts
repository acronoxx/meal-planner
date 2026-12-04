import type { MealEntry, Nutrients, PlannerFood } from '@/types'
import { addNutrients, EMPTY_NUTRIENTS, scaleFood } from '@/utils'

export function dayTotals(entries: MealEntry[], foods: Map<string, PlannerFood>, day: number) {
  return entries
    .filter((entry) => entry.day === day)
    .reduce<Nutrients>((total, entry) => {
      const food = foods.get(entry.foodId)
      return food ? addNutrients(total, scaleFood(food, entry.amount, entry.quantity)) : total
    }, EMPTY_NUTRIENTS)
}

export function weekTotals(days: Nutrients[]) {
  return days.reduce(addNutrients, EMPTY_NUTRIENTS)
}
