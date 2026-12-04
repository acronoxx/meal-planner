import { create } from "zustand";
import { redux } from "zustand/middleware";

import type { Action } from "./actions";
import {
  catalogInitial, catalogReducer,
  type CatalogState, type CatalogAction,
} from "./slices/catalog";
import {
  calendarInitial, calendarReducer,
  type CalendarState, type CalendarAction,
} from "./slices/calendar";
import {
  mealsInitial, mealsReducer,
  type MealsState, type MealsAction,
} from "./slices/meals";
import {
  goalsInitial, goalsReducer,
  type GoalsState, type GoalsAction,
} from "./slices/goals";
import {
  notesInitial, notesReducer,
  type NotesState, type NotesAction,
} from "./slices/notes";

export type AppState = {
  catalog: CatalogState;
  calendar: CalendarState;
  meals: MealsState;
  goals: GoalsState;
  notes: NotesState;
};

export const initialState: AppState = {
  catalog: catalogInitial,
  calendar: calendarInitial,
  meals: mealsInitial,
  goals: goalsInitial,
  notes: notesInitial,
};

export function rootReducer(state: AppState, action: Action): AppState {
  const catalog = catalogReducer(state.catalog, action as CatalogAction);
  const calendar = calendarReducer(state.calendar, action as CalendarAction | MealsAction);
  const meals = mealsReducer(state.meals, action as MealsAction);
  const goals = goalsReducer(state.goals, action as GoalsAction);
  const notes = notesReducer(state.notes, action as NotesAction);

  if (
    catalog === state.catalog && calendar === state.calendar &&
    meals === state.meals && goals === state.goals && notes === state.notes
  ) return state;

  return { catalog, calendar, meals, goals, notes };
}

export const useAppStore = create(redux(rootReducer, initialState));