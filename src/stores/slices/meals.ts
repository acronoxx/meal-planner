import type { Meal } from "../../types";
import { shallowEqual } from "../../utils";

export type MealsState = Record<string, Meal>;

export const mealsInitial: MealsState = {};

export type MealsAction =
  | { type: "meals/created"; payload: Meal }
  | { type: "meals/updated"; payload: Meal }
  | { type: "meals/deleted"; payload: { id: string } };

export function mealsReducer(
  state: MealsState,
  action: MealsAction,
): MealsState {
  switch (action.type) {
    case "meals/created": {
      if (Object.hasOwn(state, action.payload.id)) return state;
      const meal = { ...action.payload, archived: false };
      return { ...state, [action.payload.id]: meal };
    }

    case "meals/updated": {
      if (
        !Object.hasOwn(state, action.payload.id) ||
        shallowEqual(state[action.payload.id], action.payload)
      )
        return state;
      return { ...state, [action.payload.id]: action.payload };
    }

    case "meals/deleted": {
      if (!Object.hasOwn(state, action.payload.id)) return state;
      const rest = { ...state }; // copy, then remove: the state stays immutable
      delete rest[action.payload.id];
      return rest;
    }

    default: {
      return state;
    }
  }
}
