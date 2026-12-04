import type { Goals } from '@/types'

export const DEFAULT_GOALS: Goals = {
  calories: 2200,
  protein: 120,
  carbs: 250,
  fat: 70,
  weight: 74,
  height: 178,
  age: 32,
  sportHours: 3,
  gender: 'man',
  objective: 'maintain',
}

export type GoalsSlice = {
  goals: Goals
  setGoals: (goals: Goals | ((goals: Goals) => Goals)) => void
}

export const createGoalsSlice = (
  set: (update: (state: GoalsSlice) => Partial<GoalsSlice>) => void,
): GoalsSlice => ({
  goals: DEFAULT_GOALS,
  setGoals: (update) =>
    set((state) => ({ goals: typeof update === 'function' ? update(state.goals) : update })),
})
