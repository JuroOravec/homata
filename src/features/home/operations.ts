import { getTemporalClient, TASK_QUEUE } from "@/temporal/client";
import type { OperationResponse } from "@/temporal/types";
import { processWorkflowError } from "@/temporal/utils";
import type {
  ListHomesInput,
  GetHomeInput,
  DeleteHomeInput,
  GetHomeBySlugInput,
} from "./workflows";
import {
  listHomesWorkflow,
  getHomeWorkflow,
  createHomeWorkflow,
  updateHomeWorkflow,
  deleteHomeWorkflow,
  getHomeBySlugWorkflow,
} from "./workflows";
import type { CreateHomeInput, UpdateHomeInput } from "./activities";
import type { HomeUserWithHome } from "./types";

export async function listHomesOp(input: {
  workspaceId: string;
  userId: string;
}): Promise<OperationResponse<HomeUserWithHome[]>> {
  const { workspaceId, userId } = input;
  try {
    const client = await getTemporalClient();

    const workflowInput: ListHomesInput = {
      workspaceId,
      userId,
    };

    const handle = await client.workflow.start(listHomesWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `list-homes-${workspaceId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // This catches system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to list homes");
  }
}

export async function getHomeOp(input: {
  userId: string;
  homeId: string;
}): Promise<OperationResponse<HomeUserWithHome>> {
  const { userId, homeId } = input;
  try {
    const client = await getTemporalClient();

    const workflowInput: GetHomeInput = {
      userId,
      homeId,
    };

    const handle = await client.workflow.start(getHomeWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `get-home-${homeId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // This catches system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to get home");
  }
}

export async function getHomeBySlugOp(input: {
  userId: string;
  homeSlug: string;
}): Promise<OperationResponse<HomeUserWithHome>> {
  const { userId, homeSlug } = input;
  try {
    const client = await getTemporalClient();

    const workflowInput: GetHomeBySlugInput = {
      userId,
      homeSlug,
    };

    const handle = await client.workflow.start(getHomeBySlugWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `get-home-by-slug-${homeSlug}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // This catches system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to get home by slug");
  }
}

export async function createHomeOp(
  input: CreateHomeInput
): Promise<OperationResponse<HomeUserWithHome>> {
  try {
    const client = await getTemporalClient();

    const handle = await client.workflow.start(createHomeWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `create-home-${input.workspaceId}-${
        input.userId
      }-${Date.now()}`,
      args: [input],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // This catches system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to create home");
  }
}

export async function updateHomeOp(
  input: UpdateHomeInput
): Promise<OperationResponse<HomeUserWithHome>> {
  try {
    const client = await getTemporalClient();

    const handle = await client.workflow.start(updateHomeWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `update-home-${input.homeId}-${input.userId}-${Date.now()}`,
      args: [input],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // This catches system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to update home");
  }
}

export async function deleteHomeOp(input: {
  userId: string;
  homeId: string;
}): Promise<OperationResponse<{ success: boolean }>> {
  const { userId, homeId } = input;
  try {
    const client = await getTemporalClient();

    const workflowInput: DeleteHomeInput = {
      userId,
      homeId,
    };

    const handle = await client.workflow.start(deleteHomeWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `delete-home-${homeId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // This catches system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to delete home");
  }
}
