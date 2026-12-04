import type { Food, Status } from "../../types";

export type CatalogState = {
  foods: Record<string, Food>;
  status: Status;
  rejected: number;
  error: string | null;
};

export const catalogInitial: CatalogState = {
  foods: {},
  status: "idle",
  rejected: 0,
  error: null,
};

export type CatalogAction =
  | { type: "catalog/loadStarted" }
  | {
      type: "catalog/chunkLoaded";
      payload: { foods: Food[]; rejected: number };
    }
  | { type: "catalog/loaded"; payload: { total: number; rejected: number } }
  | { type: "catalog/loadFailed"; payload: { message: string } };

export function catalogReducer(
  state: CatalogState,
  action: CatalogAction,
): CatalogState {
  switch (action.type) {
    case "catalog/loadStarted": {
      return { ...catalogInitial, status: "loading" };
    }

    case "catalog/chunkLoaded": {
      return {
        ...state,
        foods: {
          ...state.foods,
          ...Object.fromEntries(action.payload.foods.map((it) => [it.id, it])),
        },
        rejected: state.rejected + action.payload.rejected,
      };
    }

    case "catalog/loaded": {
      return {
        ...state,
        status: "ready",
      };
    }

    case "catalog/loadFailed": {
      return {
        ...state,
        status: "error",
        error: action.payload.message,
      };
    }

    default: {
      return state;
    }
  }
}
