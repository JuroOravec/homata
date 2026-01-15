import { getTemporalClient, TASK_QUEUE } from "@/temporal/client";
import type { OperationResponse } from "@/temporal/types";
import { processWorkflowError } from "@/temporal/utils";
import type { BankAccount } from "@prisma/client";
import type {
  ListBankAccountsInput,
  GetBankAccountInput,
  DeleteBankAccountInput,
} from "./workflows";
import {
  listBankAccountsWorkflow,
  getBankAccountWorkflow,
  createBankAccountWorkflow,
  updateBankAccountWorkflow,
  deleteBankAccountWorkflow,
} from "./workflows";
import type {
  CreateBankAccountInput,
  UpdateBankAccountInput,
} from "./activities";

export async function listBankAccountsOp(input: ListBankAccountsInput): Promise<OperationResponse<BankAccount[]>> {
  const { userId, homeId } = input;
  try {
    const client = await getTemporalClient();

    const workflowInput: ListBankAccountsInput = {
      userId,
      homeId,
    };

    const handle = await client.workflow.start(listBankAccountsWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `list-bank-accounts-${homeId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to list bank accounts");
  }
}

export async function getBankAccountOp(input: {
  userId: string;
  accountId: string;
}): Promise<OperationResponse<BankAccount>> {
  const { userId, accountId } = input;
  try {
    const client = await getTemporalClient();

    const workflowInput: GetBankAccountInput = {
      userId,
      accountId,
    };

    const handle = await client.workflow.start(getBankAccountWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `get-bank-account-${accountId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to get bank account");
  }
}

export async function createBankAccountOp(
  input: CreateBankAccountInput
): Promise<OperationResponse<BankAccount>> {
  const { homeId, userId } = input;
  try {
    const client = await getTemporalClient();

    const handle = await client.workflow.start(createBankAccountWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `create-bank-account-${homeId}-${userId}-${Date.now()}`,
      args: [input],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to create bank account");
  }
}

export async function updateBankAccountOp(
  input: UpdateBankAccountInput
): Promise<OperationResponse<BankAccount>> {
  try {
    const client = await getTemporalClient();

    const handle = await client.workflow.start(updateBankAccountWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `update-bank-account-${input.accountId}-${
        input.userId
      }-${Date.now()}`,
      args: [input],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to update bank account");
  }
}

export async function deleteBankAccountOp(input: {
  userId: string;
  accountId: string;
}): Promise<OperationResponse<{ success: boolean }>> {
  const { userId, accountId } = input;
  try {
    const client = await getTemporalClient();

    const workflowInput: DeleteBankAccountInput = {
      userId,
      accountId,
    };

    const handle = await client.workflow.start(deleteBankAccountWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `delete-bank-account-${accountId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to delete bank account");
  }
}
