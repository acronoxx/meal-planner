import type { MealEntry } from '@/types'

export type CalendarSlice = {
  entries: MealEntry[]
  setEntries: (update: MealEntry[] | ((entries: MealEntry[]) => MealEntry[])) => void
  removeEntry: (entryId: string) => void
}

export const createCalendarSlice = (
  set: (update: (state: CalendarSlice) => Partial<CalendarSlice>) => void,
): CalendarSlice => ({
  entries: [],
  setEntries: (update) =>
    set((state) => ({
      entries: typeof update === 'function' ? update(state.entries) : update,
    })),
  removeEntry: (entryId) =>
    set((state) => ({ entries: state.entries.filter((entry) => entry.id !== entryId) })),
})
