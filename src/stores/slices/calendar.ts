import type { Entry } from "../../types";
import type { MealsAction } from "./meals";
import { shallowEqual } from "../../utils";

export type CalendarState = Record<string, Entry>;

export const calendarInitial: CalendarState = {};

export type CalendarAction =
  | { type: "calendar/created"; payload: Entry[] }
  | { type: "calendar/updated"; payload: Entry[] }
  | { type: "calendar/deleted"; payload: { id: string }[] };

export function calendarReducer(
  state: CalendarState,
  action: CalendarAction | MealsAction,
): CalendarState {
  switch (action.type) {
    case "calendar/created": {
      const toAdd = action.payload.filter((e) => !Object.hasOwn(state, e.id));
      if (toAdd.length === 0) return state;
      return { ...state, ...Object.fromEntries(toAdd.map((e) => [e.id, e])) };
    }

    case "calendar/updated": {
      const toUpdate = action.payload.filter(
        (e) => Object.hasOwn(state, e.id) && !shallowEqual(state[e.id], e),
      );
      if (toUpdate.length === 0) return state;
      return {
        ...state,
        ...Object.fromEntries(toUpdate.map((e) => [e.id, e])),
      };
    }

    case "calendar/deleted": {
      const ids = new Set(action.payload.map((p) => p.id));
      if (![...ids].some((id) => Object.hasOwn(state, id))) return state;
      return Object.fromEntries(
        Object.entries(state).filter(([id]) => !ids.has(id)),
      );
    }

    case "meals/deleted": {
      const mealId = action.payload.id;
      const entries = Object.entries(state);
      const kept = entries.filter(([, e]) => e.mealId !== mealId);
      if (kept.length === entries.length) return state;
      return Object.fromEntries(kept);
    }

    default: {
      return state;
    }
  }
}
