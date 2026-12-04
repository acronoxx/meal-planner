// Selection: selected entries and hovered element (for linking between views).

import type { Hovered } from "../../types";
import type { CalendarAction } from "./calendar";
import type { MealsAction } from "./meals";

export type SelectionState = {
  ids: string[]; // ids of the selected calendar entries
  hoveredElement: Hovered;
};

export const selectionInitial: SelectionState = {
  ids: [],
  hoveredElement: null,
};

export type SelectionAction =
  | { type: "selection/replaced"; payload: { ids: string[] } } // click, rubber-band
  | { type: "selection/toggled"; payload: { id: string } } // Ctrl/Cmd + click
  | { type: "selection/extended"; payload: { ids: string[] } } // Shift (+ rubber-band)
  | { type: "selection/cleared" } // click on empty space, Escape
  | { type: "selection/hovered"; payload: { hovered: Hovered } };

export function selectionReducer(
  state: SelectionState,
  action: SelectionAction | CalendarAction | MealsAction,
): SelectionState {
  switch (action.type) {
    case "selection/replaced": {
      const ids = [...new Set(action.payload.ids)]; // no duplicates
      if (sameIds(state.ids, ids)) return state;
      return { ...state, ids };
    }

    case "selection/toggled": {
      const id = action.payload.id;
      const ids = state.ids.includes(id)
        ? state.ids.filter((x) => x !== id)
        : [...state.ids, id];
      return { ...state, ids };
    }

    case "selection/extended": {
      const toAdd = action.payload.ids.filter((id) => !state.ids.includes(id));
      if (toAdd.length === 0) return state;
      return { ...state, ids: [...state.ids, ...new Set(toAdd)] };
    }

    case "selection/cleared": {
      if (state.ids.length === 0) return state;
      return { ...state, ids: [] };
    }

    case "selection/hovered": {
      const hovered = action.payload.hovered;
      if (sameHovered(state.hoveredElement, hovered)) return state;
      return { ...state, hoveredElement: hovered };
    }

    // Reactions to other slices: forget deleted elements

    case "calendar/deleted": {
      const deleted = new Set(action.payload.map((p) => p.id));
      return forget(state, deleted, "entry");
    }

    case "meals/deleted": {
      // The entries removed with this meal are not known here (they live in the
      // calendar slice): they are removed from the selection by pruneSelection,
      // called in the rootReducer. Here we only forget the hovered meal.
      return forget(state, new Set([action.payload.id]), "meal");
    }

    default: {
      return state;
    }
  }
}

// Keeps only the selected ids that still exist (e.g. after entries were deleted).
// Called by the rootReducer when the calendar changes.
export function pruneSelection(
  state: SelectionState,
  existingIds: Record<string, unknown>,
): SelectionState {
  const ids = state.ids.filter((id) => Object.hasOwn(existingIds, id));
  const hovered = state.hoveredElement;
  const hoverGone =
    hovered?.kind === "entry" && !Object.hasOwn(existingIds, hovered.id);

  if (ids.length === state.ids.length && !hoverGone) return state;
  return {
    ids: ids.length === state.ids.length ? state.ids : ids,
    hoveredElement: hoverGone ? null : hovered,
  };
}

// Utils

function forget(
  state: SelectionState,
  removed: Set<string>,
  kind: "entry" | "meal",
): SelectionState {
  const ids =
    kind === "entry" ? state.ids.filter((id) => !removed.has(id)) : state.ids;
  const hovered = state.hoveredElement;
  const hoverGone =
    hovered !== null && hovered.kind === kind && removed.has(hovered.id);

  if (ids.length === state.ids.length && !hoverGone) return state;
  return {
    ids: ids.length === state.ids.length ? state.ids : ids,
    hoveredElement: hoverGone ? null : hovered,
  };
}

function sameIds(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

function sameHovered(a: Hovered, b: Hovered): boolean {
  if (a === null || b === null) return a === b;
  if (a.kind !== b.kind) return false;
  if (a.kind === "day" && b.kind === "day") return a.date === b.date;
  return "id" in a && "id" in b && a.id === b.id;
}
