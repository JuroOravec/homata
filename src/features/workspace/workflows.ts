import { proxyActivities } from "@temporalio/workflow";

import type { OperationResponse } from "@/temporal/types";
import type { Workspace } from "@prisma/client";
import type { WorkspaceUserWithWorkspace } from "./types";
import type * as activities from "./activities";
import type { CreateWorkspaceInput, UpdateWorkspaceInput } from "./activities";

const {
  listWorkspaces,
  getWorkspace,
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
} = proxyActivities<typeof activities>({
  startToCloseTimeout: "30 seconds",
  retry: {
    maximumAttempts: 3,
  },
});

export interface ListWorkspacesInput {
  userId: string;
}

export interface GetWorkspaceInput {
  userId: string;
  workspaceId: string;
}

export interface DeleteWorkspaceInput {
  userId: string;
  workspaceId: string;
}

export async function listWorkspacesWorkflow(
  input: ListWorkspacesInput
): Promise<OperationResponse<WorkspaceUserWithWorkspace[]>> {
  const result = await listWorkspaces(input);
  return result;
}

export async function getWorkspaceWorkflow(
  input: GetWorkspaceInput
): Promise<OperationResponse<WorkspaceUserWithWorkspace>> {
  const result = await getWorkspace(input);
  return result;
}

export async function createWorkspaceWorkflow(
  input: CreateWorkspaceInput
): Promise<OperationResponse<WorkspaceUserWithWorkspace>> {
  const result = await createWorkspace(input);
  return result;
}

export async function updateWorkspaceWorkflow(
  input: UpdateWorkspaceInput
): Promise<OperationResponse<Workspace>> {
  const result = await updateWorkspace(input);
  return result;
}

export async function deleteWorkspaceWorkflow(
  input: DeleteWorkspaceInput
): Promise<OperationResponse<{ success: boolean }>> {
  const result = await deleteWorkspace(input);
  return result;
}
