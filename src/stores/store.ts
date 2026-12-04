import { create } from "zustand";
import { persist, redux } from "zustand/middleware";
import { temporal } from "zundo";
import { shallow } from "zustand/shallow";

import type { Action } from "./actions";
import {
  catalogInitial,
  catalogReducer,
  type CatalogState,
  type CatalogAction,
} from "./slices/catalog";
import {
  calendarInitial,
  calendarReducer,
  type CalendarState,
  type CalendarAction,
} from "./slices/calendar";
import {
  mealsInitial,
  mealsReducer,
  type MealsState,
  type MealsAction,
} from "./slices/meals";
import {
  goalsInitial,
  goalsReducer,
  type GoalsState,
  type GoalsAction,
} from "./slices/goals";
import {
  notesInitial,
  notesReducer,
  type NotesState,
  type NotesAction,
} from "./slices/notes";
import { uiInitial, uiReducer, type UiState, type UiAction } from "./slices/ui";
import {
  selectionInitial,
  selectionReducer,
  type SelectionState,
  type SelectionAction,
} from "./slices/selection";

export type AppState = {
  catalog: CatalogState;
  calendar: CalendarState;
  meals: MealsState;
  goals: GoalsState;
  notes: NotesState;
  ui: UiState;
  selection: SelectionState;
};

export const initialState: AppState = {
  catalog: catalogInitial,
  calendar: calendarInitial,
  meals: mealsInitial,
  goals: goalsInitial,
  notes: notesInitial,
  ui: uiInitial,
  selection: selectionInitial,
};

export function rootReducer(state: AppState, action: Action): AppState {
  const catalog = catalogReducer(state.catalog, action as CatalogAction);
  const calendar = calendarReducer(
    state.calendar,
    action as CalendarAction | MealsAction,
  );
  const meals = mealsReducer(state.meals, action as MealsAction);
  const goals = goalsReducer(state.goals, action as GoalsAction);
  const notes = notesReducer(state.notes, action as NotesAction);
  const ui = uiReducer(state.ui, action as UiAction);
  const selection = selectionReducer(
    state.selection,
    action as SelectionAction | CalendarAction | MealsAction,
  );

  if (
    catalog === state.catalog &&
    calendar === state.calendar &&
    meals === state.meals &&
    goals === state.goals &&
    notes === state.notes &&
    ui === state.ui &&
    selection === state.selection
  )
    return state;

  return { catalog, calendar, meals, goals, notes, ui, selection };
}

// Domain data: the part saved in localStorage and tracked by undo/redo.
// catalog (reloaded from the CSV), ui and selection are left out.
const domain = (state: AppState) => ({
  calendar: state.calendar,
  meals: state.meals,
  goals: state.goals,
  notes: state.notes,
});

export const useAppStore = create(
  persist(
    temporal(redux(rootReducer, initialState), {
      partialize: domain,
      // Only record a step when the domain data changed (not on ui/selection).
      equality: shallow,
      limit: 100,
    }),
    {
      name: "meal-planner",
      version: 1,
      partialize: domain,
    },
  ),
);
