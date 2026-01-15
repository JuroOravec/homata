import type { Workspace, WorkspaceUser } from "@prisma/client";

export interface WorkspaceUserWithWorkspace extends WorkspaceUser {
  workspace: Workspace;
}
