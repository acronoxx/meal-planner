import type { SavedMeal } from '@/types'

export type MealsSlice = {
  meals: SavedMeal[]
  saveMeal: (meal: SavedMeal) => void
  removeMeal: (mealId: string) => void
}

export const createMealsSlice = (
  set: (update: (state: MealsSlice) => Partial<MealsSlice>) => void,
): MealsSlice => ({
  meals: [],
  saveMeal: (meal) => set((state) => ({ meals: [...state.meals, meal] })),
  removeMeal: (mealId) =>
    set((state) => ({ meals: state.meals.filter((meal) => meal.id !== mealId) })),
})
