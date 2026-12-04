import type { Goals, Nutrients, PlannerFood } from '@/types'

export const EMPTY_NUTRIENTS: Nutrients = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  fiber: 0,
  sugar: 0,
  sodium: 0,
}

export function normalizeText(value: string) {
  return value
    .toLocaleLowerCase('fr')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function addNutrients(a: Nutrients, b: Nutrients): Nutrients {
  return {
    calories: a.calories + b.calories,
    protein: a.protein + b.protein,
    carbs: a.carbs + b.carbs,
    fat: a.fat + b.fat,
    fiber: a.fiber + b.fiber,
    sugar: a.sugar + b.sugar,
    sodium: a.sodium + b.sodium,
  }
}

export function scaleFood(food: PlannerFood, amount: number, quantity: number): Nutrients {
  const factor = (amount * quantity) / 100
  return {
    calories: food.calories * factor,
    protein: food.protein * factor,
    carbs: food.carbs * factor,
    fat: food.fat * factor,
    fiber: food.fiber * factor,
    sugar: food.sugar * factor,
    sodium: food.sodium * factor,
  }
}

export function fmt(value: number, digits = 0) {
  return value.toLocaleString('fr-FR', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  })
}

export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function estimateDailyGoals(goals: Goals) {
  const genderAdjustment = goals.gender === 'man' ? 5 : goals.gender === 'woman' ? -161 : -78
  const baseMetabolism = 10 * goals.weight + 6.25 * goals.height - 5 * goals.age + genderAdjustment
  const activityFactor = Math.min(1.75, 1.2 + goals.sportHours * 0.045)
  const objectiveAdjustment =
    goals.objective === 'lose' ? -350 : goals.objective === 'gain' ? 250 : 0
  const calories = Math.max(
    1200,
    Math.round((baseMetabolism * activityFactor + objectiveAdjustment) / 10) * 10,
  )
  const protein = Math.round(goals.weight * (goals.objective === 'maintain' ? 1.4 : 1.8))
  const fat = Math.round(goals.weight * 0.9)
  const carbs = Math.max(50, Math.round((calories - protein * 4 - fat * 9) / 4))
  return { calories, protein, carbs, fat }
}
