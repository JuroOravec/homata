import { proxyActivities } from "@temporalio/workflow";

import type { OperationResponse } from "@/temporal/types";
import type * as activities from "./activities";

const { checkUserExists, hashUserPassword, createUserWithWorkspace } =
  proxyActivities<typeof activities>({
    startToCloseTimeout: "30 seconds",
    retry: {
      maximumAttempts: 3,
    },
  });

export interface RegisterUserInput {
  name: string | null;
  email: string;
  password: string;
}

export interface RegisterUserOutput {
  id: string;
  email: string;
  name: string | null;
}

export async function registerUserWorkflow(
  input: RegisterUserInput
): Promise<OperationResponse<RegisterUserOutput>> {
  // Step 1: Check if user already exists
  const exists = await checkUserExists(input.email);
  if (exists) {
    return {
      data: null,
      status: 400,
      error: "User already exists",
    };
  }

  // Step 2: Hash password
  const passwordHash = await hashUserPassword(input.password);

  // Step 3: Create user with workspace
  const userResult = await createUserWithWorkspace({
    name: input.name,
    email: input.email,
    passwordHash,
  });
  if (userResult.error) return userResult;

  const user = userResult.data!;

  return {
    data: user,
    status: 200,
    error: null,
  };
}
