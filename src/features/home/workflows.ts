import { proxyActivities } from "@temporalio/workflow";

import type { OperationResponse } from "@/temporal/types";
import type { HomeUserWithHome } from "./types";
import type * as activities from "./activities";
import type { CreateHomeInput, UpdateHomeInput } from "./activities";

const {
  listHomes,
  getHome,
  getHomeBySlug,
  createHome,
  updateHome,
  deleteHome,
} = proxyActivities<typeof activities>({
  startToCloseTimeout: "30 seconds",
  retry: {
    maximumAttempts: 3,
  },
});

export interface ListHomesInput {
  workspaceId: string;
  userId: string;
}

export interface GetHomeInput {
  userId: string;
  homeId: string;
}

export interface GetHomeBySlugInput {
  userId: string;
  homeSlug: string;
}

export interface DeleteHomeInput {
  userId: string;
  homeId: string;
}

export async function listHomesWorkflow(
  input: ListHomesInput
): Promise<OperationResponse<HomeUserWithHome[]>> {
  const result = await listHomes(input);
  return result;
}

export async function getHomeWorkflow(
  input: GetHomeInput
): Promise<OperationResponse<HomeUserWithHome>> {
  const result = await getHome(input);
  return result;
}

export async function getHomeBySlugWorkflow(
  input: GetHomeBySlugInput
): Promise<OperationResponse<HomeUserWithHome>> {
  const result = await getHomeBySlug(input);
  return result;
}

export async function createHomeWorkflow(
  input: CreateHomeInput
): Promise<OperationResponse<HomeUserWithHome>> {
  const result = await createHome(input);
  return result;
}

export async function updateHomeWorkflow(
  input: UpdateHomeInput
): Promise<OperationResponse<HomeUserWithHome>> {
  const result = await updateHome(input);
  return result;
}

export async function deleteHomeWorkflow(
  input: DeleteHomeInput
): Promise<OperationResponse<{ success: boolean }>> {
  const result = await deleteHome(input);
  return result;
}
