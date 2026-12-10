// UI: search, zoom of the main view, displayed week, visible tiles, clipboard, pop-ups.

import type { DayString, Entry, SummaryPeriod, TileName } from "../../types";
import { mondayOf, today } from "../../utils/dates";

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 2.5;

export type UiState = {
  searchText: string;
  zoomLevel: number; // 1 = 100%
  weekStart: DayString;
  visibleTiles: Record<TileName, boolean>;
  clipboard: Entry[];
  inspectedFoodId: string | null;
  summary: { period: SummaryPeriod; day: DayString } | null;
  mealEditor: { mealId: string | null; fromIds: string[] } | null;
  notesDay: DayString | null;
};

export const uiInitial: UiState = {
  searchText: "",
  zoomLevel: 1,
  weekStart: mondayOf(today()),
  visibleTiles: {
    catalog: true,
    details: false,
    help: false,
    history: false,
    goals: false,
    nutrientMap: false,
    selection: false, // side panel of the calendar selection
  },
  clipboard: [],
  inspectedFoodId: null,
  summary: null,
  mealEditor: null,
  notesDay: null,
};

export type UiAction =
  | { type: "ui/searchChanged"; payload: { text: string } }
  | { type: "ui/zoomChanged"; payload: { zoomLevel: number } }
  | { type: "ui/viewReset" }
  | { type: "ui/weekChanged"; payload: { day: DayString } }
  | { type: "ui/tileToggled"; payload: { tile: TileName } }
  | { type: "ui/copied"; payload: { entries: Entry[] } }
  | { type: "ui/foodInspected"; payload: { id: string | null } }
  | {
      type: "ui/summaryOpened";
      payload: { period: SummaryPeriod; day: DayString };
    }
  | { type: "ui/summaryClosed" }
  | {
      type: "ui/mealEditorOpened";
      payload: { mealId: string | null; fromIds: string[] };
    }
  | { type: "ui/mealEditorClosed" }
  | { type: "ui/notesOpened"; payload: { day: DayString } }
  | { type: "ui/notesClosed" };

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

    case "ui/weekChanged": {
      const weekStart = mondayOf(action.payload.day);
      if (weekStart === state.weekStart) return state;
      return { ...state, weekStart };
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

    case "ui/foodInspected": {
      if (action.payload.id === state.inspectedFoodId) return state;
      return { ...state, inspectedFoodId: action.payload.id };
    }

    case "ui/summaryOpened": {
      return { ...state, summary: action.payload };
    }

    case "ui/summaryClosed": {
      if (state.summary === null) return state;
      return { ...state, summary: null };
    }

    case "ui/mealEditorOpened": {
      return { ...state, mealEditor: action.payload };
    }

    case "ui/mealEditorClosed": {
      if (state.mealEditor === null) return state;
      return { ...state, mealEditor: null };
    }

    case "ui/notesOpened": {
      return { ...state, notesDay: action.payload.day };
    }

    case "ui/notesClosed": {
      if (state.notesDay === null) return state;
      return { ...state, notesDay: null };
    }

    default: {
      return state;
    }
  }
}
