import { getTemporalClient, TASK_QUEUE } from "@/temporal/client";
import type { OperationResponse } from "@/temporal/types";
import { processWorkflowError } from "@/temporal/utils";
import type {
  ListWorkspacesInput,
  GetWorkspaceInput,
  DeleteWorkspaceInput,
} from "./workflows";
import {
  listWorkspacesWorkflow,
  getWorkspaceWorkflow,
  createWorkspaceWorkflow,
  updateWorkspaceWorkflow,
  deleteWorkspaceWorkflow,
} from "./workflows";
import type { CreateWorkspaceInput, UpdateWorkspaceInput } from "./activities";
import type { Workspace } from "@prisma/client";
import type { WorkspaceUserWithWorkspace } from "./types";

export async function listWorkspacesOp(
  userId: string
): Promise<OperationResponse<WorkspaceUserWithWorkspace[]>> {
  try {
    const client = await getTemporalClient();

    const workflowInput: ListWorkspacesInput = {
      userId,
    };

    const handle = await client.workflow.start(listWorkspacesWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `list-workspaces-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // This catches system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to list workspaces");
  }
}

export async function getWorkspaceOp(input: {
  userId: string;
  workspaceId: string;
}): Promise<OperationResponse<WorkspaceUserWithWorkspace>> {
  try {
    const client = await getTemporalClient();

    const workflowInput: GetWorkspaceInput = {
      userId: input.userId,
      workspaceId: input.workspaceId,
    };

    const handle = await client.workflow.start(getWorkspaceWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `get-workspace-${input.workspaceId}-${
        input.userId
      }-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to get workspace");
  }
}

export async function createWorkspaceOp(
  input: CreateWorkspaceInput
): Promise<OperationResponse<WorkspaceUserWithWorkspace>> {
  try {
    const client = await getTemporalClient();

    const handle = await client.workflow.start(createWorkspaceWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `create-workspace-${input.userId}-${Date.now()}`,
      args: [input],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to create workspace");
  }
}

export async function updateWorkspaceOp(
  input: UpdateWorkspaceInput
): Promise<OperationResponse<Workspace>> {
  try {
    const client = await getTemporalClient();

    const handle = await client.workflow.start(updateWorkspaceWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `update-workspace-${input.workspaceId}-${
        input.userId
      }-${Date.now()}`,
      args: [input],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to update workspace");
  }
}

export async function deleteWorkspaceOp(input: {
  userId: string;
  workspaceId: string;
}): Promise<OperationResponse<{ success: boolean }>> {
  try {
    const client = await getTemporalClient();

    const workflowInput: DeleteWorkspaceInput = {
      userId: input.userId,
      workspaceId: input.workspaceId,
    };

    const handle = await client.workflow.start(deleteWorkspaceWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `delete-workspace-${input.workspaceId}-${
        input.userId
      }-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to delete workspace");
  }
}
