// v6: whole-workspace action (JSON import). Handled directly by the rootReducer
// because it replaces several slices at once.

import type { Workspace } from "../../types";

export type WorkspaceAction = { type: "workspace/loaded"; payload: Workspace };
