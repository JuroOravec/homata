import { getTemporalClient, TASK_QUEUE } from "@/temporal/client";
import type { OperationResponse } from "@/temporal/types";
import { processWorkflowError } from "@/temporal/utils";
import {
  registerUserWorkflow,
  type RegisterUserInput,
  type RegisterUserOutput,
} from "./workflows";

export async function registerUserOp(
  input: RegisterUserInput
): Promise<OperationResponse<RegisterUserOutput>> {
  const { email, password } = input;
  try {
    if (!email || !password) {
      return {
        data: null,
        status: 400,
        error: "Email and password are required",
      };
    }

    const client = await getTemporalClient();

    const handle = await client.workflow.start(registerUserWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `register-user-${email}-${Date.now()}`,
      args: [input],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to register user");
  }
}
