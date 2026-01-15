import { getTemporalClient, TASK_QUEUE } from "@/temporal/client";
import type { OperationResponse } from "@/temporal/types";
import { processWorkflowError } from "@/temporal/utils";
import type { BankCard, BankCardType } from "@prisma/client";
import type {
  ListBankCardsInput,
  GetBankCardInput,
  DeleteBankCardInput,
} from "./workflows";
import {
  listBankCardsWorkflow,
  getBankCardWorkflow,
  createBankCardWorkflow,
  updateBankCardWorkflow,
  deleteBankCardWorkflow,
} from "./workflows";
import type { CreateBankCardInput, UpdateBankCardInput } from "./activities";

export async function listBankCardsOp(input: {
  userId: string;
  bankAccountId: string;
}): Promise<OperationResponse<BankCard[]>> {
  try {
    const client = await getTemporalClient();

    const workflowInput: ListBankCardsInput = {
      userId: input.userId,
      bankAccountId: input.bankAccountId,
    };

    const handle = await client.workflow.start(listBankCardsWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `list-bank-cards-${input.bankAccountId}-${
        input.userId
      }-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to list bank cards");
  }
}

export async function getBankCardOp(input: {
  userId: string;
  cardId: string;
}): Promise<OperationResponse<BankCard>> {
  try {
    const client = await getTemporalClient();

    const workflowInput: GetBankCardInput = {
      userId: input.userId,
      cardId: input.cardId,
    };

    const handle = await client.workflow.start(getBankCardWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `get-bank-card-${input.cardId}-${input.userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to get bank card");
  }
}

export async function createBankCardOp(
  input: CreateBankCardInput
): Promise<OperationResponse<BankCard>> {
  try {
    const client = await getTemporalClient();

    const handle = await client.workflow.start(createBankCardWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `create-bank-card-${input.bankAccountId}-${
        input.userId
      }-${Date.now()}`,
      args: [input],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to create bank card");
  }
}

export async function updateBankCardOp(
  input: UpdateBankCardInput
): Promise<OperationResponse<BankCard>> {
  try {
    const client = await getTemporalClient();

    const handle = await client.workflow.start(updateBankCardWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `update-bank-card-${input.cardId}-${
        input.userId
      }-${Date.now()}`,
      args: [input],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to update bank card");
  }
}

export async function deleteBankCardOp(input: {
  userId: string;
  cardId: string;
}): Promise<OperationResponse<{ success: boolean }>> {
  try {
    const client = await getTemporalClient();

    const workflowInput: DeleteBankCardInput = {
      userId: input.userId,
      cardId: input.cardId,
    };

    const handle = await client.workflow.start(deleteBankCardWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `delete-bank-card-${input.cardId}-${
        input.userId
      }-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to delete bank card");
  }
}
