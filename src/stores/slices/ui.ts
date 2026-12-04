// UI: search, zoom and pan of the main view, visible tiles, clipboard.

import type { Entry, TileName } from "../../types";

export type UiState = {
  searchText: string;
  zoomLevel: number; // 1 = 100%
  visibleTiles: Record<TileName, boolean>;
  clipboard: Entry[];
};

export const uiInitial: UiState = {
  searchText: "",
  zoomLevel: 1,
  visibleTiles: {
    catalog: true,
    dayTotals: false,
    details: false,
    help: false,
    history: false,
    goals: false,
    monthTotals: false,
    weekTotals: false,
    yearTotals: false,
  },
  clipboard: [],
};

export type UiAction =
  | { type: "ui/searchChanged"; payload: { text: string } }
  | { type: "ui/zoomChanged"; payload: { zoomLevel: number } }
  | { type: "ui/viewReset" }
  | { type: "ui/tileToggled"; payload: { tile: TileName } }
  | { type: "ui/copied"; payload: { entries: Entry[] } };

export function uiReducer(state: UiState, action: UiAction): UiState {
  switch (action.type) {
    case "ui/searchChanged": {
      return {...state, searchText: action.payload.text};
    }
    case "ui/zoomChanged": {
      return {...state, zoomLevel: action.payload.zoomLevel};
    }
    case "ui/viewReset": {
      return {...state, zoomLevel: uiInitial.zoomLevel};
    }
    case "ui/tileToggled": {
      const tile = action.payload.tile;
      return {...state, visibleTiles: { ...state.visibleTiles, [tile]: !state.visibleTiles[tile] }};
    }
    case "ui/copied": {
      return {...state, clipboard: action.payload.entries};
    }
    default: {
      return state;
    }
  }
}
