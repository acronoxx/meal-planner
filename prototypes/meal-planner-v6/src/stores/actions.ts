import type { CatalogAction } from "./slices/catalog";
import type { CalendarAction } from "./slices/calendar";
import type { MealsAction } from "./slices/meals";
import type { GoalsAction } from "./slices/goals";
import type { NotesAction } from "./slices/notes";
import type { UiAction } from "./slices/ui";
import type { SelectionAction } from "./slices/selection";
import type { WorkspaceAction } from "./slices/workspace";
import type { ProfileAction } from "./slices/profile";

export type Action =
  | CatalogAction
  | CalendarAction
  | MealsAction
  | GoalsAction
  | NotesAction
  | UiAction
  | SelectionAction
  | WorkspaceAction // v6
  | ProfileAction; // v6
