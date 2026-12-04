export type FoodCategory =
  | 'fruit'
  | 'vegetable'
  | 'protein'
  | 'grain'
  | 'dairy'
  | 'drink'
  | 'snack'
  | 'meal'
  | 'sauce'

export type PlannerFood = {
  id: string
  name: string
  brand?: string
  emoji?: string
  fdcId: string
  source: 'foundation' | 'sr-legacy' | 'fndds' | 'open-food-facts'
  category: FoodCategory
  servingSize: number
  servingUnit: 'g' | 'ml'
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  sugar: number
  sodium: number
}

export type MealEntry = {
  id: string
  foodId: string
  week?: string
  day: number
  minutes: number
  amount: number
  quantity: number
  mealId?: string
}

export type SavedMealItem = {
  foodId: string
  amount: number
  quantity: number
}

export type SavedMeal = {
  id: string
  name: string
  emoji: string
  items: SavedMealItem[]
  createdAt: string
}

export type Goals = {
  calories: number
  protein: number
  carbs: number
  fat: number
  weight: number
  height: number
  age: number
  sportHours: number
  gender: 'woman' | 'man' | 'non-binary'
  objective: 'lose' | 'maintain' | 'gain'
}

export type Nutrients = Pick<
  PlannerFood,
  'calories' | 'protein' | 'carbs' | 'fat' | 'fiber' | 'sugar' | 'sodium'
>
