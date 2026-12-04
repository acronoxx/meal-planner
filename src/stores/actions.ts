import type { CatalogAction } from "./slices/catalog";
import type { CalendarAction } from "./slices/calendar";
import type { MealsAction } from "./slices/meals";
import type { GoalsAction } from "./slices/goals";
import type { NotesAction } from "./slices/notes";
import type { UiAction } from "./slices/ui";
import type { SelectionAction } from "./slices/selection";

export type Action =
  | CatalogAction
  | CalendarAction
  | MealsAction
  | GoalsAction
  | NotesAction
  | UiAction
  | SelectionAction;
