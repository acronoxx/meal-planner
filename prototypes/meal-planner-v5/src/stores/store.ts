'use client'

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { createCalendarSlice, type CalendarSlice } from './slices/calendar'
import { createGoalsSlice, DEFAULT_GOALS, type GoalsSlice } from './slices/goals'
import { createMealsSlice, type MealsSlice } from './slices/meals'

export type AppState = CalendarSlice & MealsSlice & GoalsSlice

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...createCalendarSlice(set),
      ...createMealsSlice(set),
      ...createGoalsSlice(set),
    }),
    {
      name: 'alexis-meal-planner',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ entries, meals, goals }) => ({ entries, meals, goals }),
      version: 1,
      merge: (persisted, current) => {
        const saved = persisted as Partial<AppState>
        return {
          ...current,
          ...saved,
          entries: saved.entries ?? readLegacy('alexis-meal-entries', []),
          meals: saved.meals ?? [],
          goals: saved.goals ?? readLegacy('alexis-meal-goals', DEFAULT_GOALS),
        }
      },
    },
  ),
)

function readLegacy<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const value = window.localStorage.getItem(key)
    if (!value) return fallback
    const parsed = JSON.parse(value) as T
    return Array.isArray(fallback) ? parsed : ({ ...fallback, ...parsed } as T)
  } catch {
    return fallback
  }
}
