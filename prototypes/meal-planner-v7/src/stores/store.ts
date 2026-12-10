import { create } from "zustand";
import { persist, redux } from "zustand/middleware";
import { temporal } from "zundo";
import { shallow } from "zustand/shallow";

import type { Workspace } from "../types";
import { parseWorkspace } from "../utils/validate";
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
  profileInitial,
  profileReducer,
  type ProfileAction,
  type ProfileState,
} from "./slices/profile";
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
  profile: ProfileState; // v6
};

export const initialState: AppState = {
  catalog: catalogInitial,
  calendar: calendarInitial,
  meals: mealsInitial,
  goals: goalsInitial,
  notes: notesInitial,
  ui: uiInitial,
  selection: selectionInitial,
  profile: profileInitial,
};

export function rootReducer(state: AppState, action: Action): AppState {
  // v6: an imported workspace replaces the domain slices; the selection is reset.
  if (action.type === "workspace/loaded") {
    return { ...state, ...action.payload, selection: selectionInitial };
  }

  const catalog = catalogReducer(state.catalog, action as CatalogAction);
  const calendar = calendarReducer(
    state.calendar,
    action as CalendarAction | MealsAction,
  );
  const meals = mealsReducer(state.meals, action as MealsAction);
  const goals = goalsReducer(state.goals, action as GoalsAction);
  const notes = notesReducer(state.notes, action as NotesAction);
  const ui = uiReducer(state.ui, action as UiAction);
  const profile = profileReducer(state.profile, action as ProfileAction);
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
    selection === state.selection &&
    profile === state.profile
  )
    return state;

  return { catalog, calendar, meals, goals, notes, ui, selection, profile };
}

// Domain data: the part saved in localStorage and tracked by undo/redo.
// catalog (reloaded from the CSV), ui and selection are left out.
export const domain = (state: AppState): Workspace => ({
  calendar: state.calendar,
  meals: state.meals,
  goals: state.goals,
  notes: state.notes,
  profile: state.profile,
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
      name: "meal-planner-v6", // v6: own key, so the prototype never touches the real app's data
      version: 1,
      partialize: domain,
      // v6: localStorage can be edited by anyone: validate before using it.
      merge: (persisted, current) => {
        const saved = parseWorkspace(persisted);
        return saved ? { ...current, ...saved.workspace } : current;
      },
    },
  ),
);
