import type { Workspace } from "../../types";

export type WorkspaceAction = { type: "workspace/loaded"; payload: Workspace };
