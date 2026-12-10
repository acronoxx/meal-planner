// UI: search, zoom and pan of the main view, visible tiles, clipboard.
// v6: + displayed week, inspected food, zoom clamped.

import type { DayString, Entry, SummaryPeriod, TileName } from "../../types";
import { mondayOf, today } from "../../utils/dates";

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 2.5;

export type UiState = {
  searchText: string;
  zoomLevel: number; // 1 = 100%
  visibleTiles: Record<TileName, boolean>;
  clipboard: Entry[];
  weekStart: DayString; // v6: Monday of the displayed week
  inspectedFoodId: string | null; // v6: food shown in the details pop-up
  summary: { period: SummaryPeriod; day: DayString } | null; // v6: "Bilan" pop-up
  mealEditor: { mealId: string | null; fromIds: string[] } | null; // v6: meal pop-up
  notesDay: DayString | null; // v6: notes pop-up of this day
};

export const uiInitial: UiState = {
  searchText: "",
  zoomLevel: 1,
  visibleTiles: {
    catalog: true,
    details: false,
    help: false,
    history: false,
    goals: false,
    nutrientMap: false, // not displayed for now (NutrientMapTile kept for later)
  },
  clipboard: [],
  weekStart: mondayOf(today()),
  inspectedFoodId: null,
  summary: null,
  mealEditor: null,
  notesDay: null,
};

export type UiAction =
  | { type: "ui/searchChanged"; payload: { text: string } }
  | { type: "ui/zoomChanged"; payload: { zoomLevel: number } }
  | { type: "ui/viewReset" }
  | { type: "ui/tileToggled"; payload: { tile: TileName } }
  | { type: "ui/copied"; payload: { entries: Entry[] } }
  | { type: "ui/weekChanged"; payload: { day: DayString } } // v6: any day of the week
  | { type: "ui/foodInspected"; payload: { id: string | null } } // v6
  | {
      type: "ui/summaryOpened";
      payload: { period: SummaryPeriod; day: DayString };
    } // v6
  | { type: "ui/summaryClosed" } // v6
  // v6: mealId = null -> new meal, prefilled with the items of the entries `fromIds`
  | {
      type: "ui/mealEditorOpened";
      payload: { mealId: string | null; fromIds: string[] };
    }
  | { type: "ui/mealEditorClosed" } // v6
  | { type: "ui/notesOpened"; payload: { day: DayString } } // v6
  | { type: "ui/notesClosed" }; // v6

export function uiReducer(state: UiState, action: UiAction): UiState {
  switch (action.type) {
    case "ui/searchChanged": {
      return { ...state, searchText: action.payload.text };
    }
    case "ui/zoomChanged": {
      const zoomLevel = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, action.payload.zoomLevel),
      );
      if (zoomLevel === state.zoomLevel) return state;
      return { ...state, zoomLevel };
    }
    case "ui/viewReset": {
      return { ...state, zoomLevel: uiInitial.zoomLevel };
    }
    case "ui/tileToggled": {
      const tile = action.payload.tile;
      return {
        ...state,
        visibleTiles: {
          ...state.visibleTiles,
          [tile]: !state.visibleTiles[tile],
        },
      };
    }
    case "ui/copied": {
      return { ...state, clipboard: action.payload.entries };
    }
    case "ui/weekChanged": {
      const weekStart = mondayOf(action.payload.day);
      if (weekStart === state.weekStart) return state;
      return { ...state, weekStart };
    }
    case "ui/foodInspected": {
      if (action.payload.id === state.inspectedFoodId) return state;
      return { ...state, inspectedFoodId: action.payload.id };
    }
    case "ui/summaryOpened": {
      return { ...state, summary: action.payload };
    }
    case "ui/summaryClosed": {
      return state.summary === null ? state : { ...state, summary: null };
    }
    case "ui/mealEditorOpened": {
      return { ...state, mealEditor: action.payload };
    }
    case "ui/mealEditorClosed": {
      return state.mealEditor === null ? state : { ...state, mealEditor: null };
    }
    case "ui/notesOpened": {
      return { ...state, notesDay: action.payload.day };
    }
    case "ui/notesClosed": {
      return state.notesDay === null ? state : { ...state, notesDay: null };
    }
    default: {
      return state;
    }
  }
}
