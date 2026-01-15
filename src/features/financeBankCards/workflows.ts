import { proxyActivities } from "@temporalio/workflow";

import type { OperationResponse } from "@/temporal/types";
import type { BankCard } from "@prisma/client";
import type * as activities from "./activities";
import type { CreateBankCardInput, UpdateBankCardInput } from "./activities";

const {
  listBankCards,
  getBankCard,
  createBankCard,
  updateBankCard,
  deleteBankCard,
} = proxyActivities<typeof activities>({
  startToCloseTimeout: "30 seconds",
  retry: {
    maximumAttempts: 3,
  },
});

export interface ListBankCardsInput {
  userId: string;
  bankAccountId: string;
}

export interface GetBankCardInput {
  userId: string;
  cardId: string;
}

export interface DeleteBankCardInput {
  userId: string;
  cardId: string;
}

export async function listBankCardsWorkflow(
  input: ListBankCardsInput
): Promise<OperationResponse<BankCard[]>> {
  const result = await listBankCards(input);
  return result;
}

export async function getBankCardWorkflow(
  input: GetBankCardInput
): Promise<OperationResponse<BankCard>> {
  const result = await getBankCard(input);
  return result;
}

export async function createBankCardWorkflow(
  input: CreateBankCardInput
): Promise<OperationResponse<BankCard>> {
  const result = await createBankCard(input);
  return result;
}

export async function updateBankCardWorkflow(
  input: UpdateBankCardInput
): Promise<OperationResponse<BankCard>> {
  const result = await updateBankCard(input);
  return result;
}

export async function deleteBankCardWorkflow(
  input: DeleteBankCardInput
): Promise<OperationResponse<{ success: boolean }>> {
  const result = await deleteBankCard(input);
  return result;
}
