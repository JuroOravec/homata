import { proxyActivities } from "@temporalio/workflow";

import type { OperationResponse } from "@/temporal/types";
import type { BankAccount } from "@prisma/client";
import type * as activities from "./activities";
import type {
  CreateBankAccountInput,
  UpdateBankAccountInput,
} from "./activities";

export type {
  CreateBankAccountInput,
  UpdateBankAccountInput,
} from "./activities";

const {
  listBankAccounts,
  getBankAccount,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
} = proxyActivities<typeof activities>({
  startToCloseTimeout: "30 seconds",
  retry: {
    maximumAttempts: 3,
  },
});

export interface ListBankAccountsInput {
  userId: string;
  homeId: string;
}

export interface GetBankAccountInput {
  userId: string;
  accountId: string;
}

export interface DeleteBankAccountInput {
  userId: string;
  accountId: string;
}

export async function listBankAccountsWorkflow(
  input: ListBankAccountsInput
): Promise<OperationResponse<BankAccount[]>> {
  const result = await listBankAccounts(input);
  return result;
}

export async function getBankAccountWorkflow(
  input: GetBankAccountInput
): Promise<OperationResponse<BankAccount>> {
  const result = await getBankAccount(input);
  return result;
}

export async function createBankAccountWorkflow(
  input: CreateBankAccountInput
): Promise<OperationResponse<BankAccount>> {
  const result = await createBankAccount(input);
  return result;
}

export async function updateBankAccountWorkflow(
  input: UpdateBankAccountInput
): Promise<OperationResponse<BankAccount>> {
  const result = await updateBankAccount(input);
  return result;
}

export async function deleteBankAccountWorkflow(
  input: DeleteBankAccountInput
): Promise<OperationResponse<{ success: boolean }>> {
  const result = await deleteBankAccount(input);
  return result;
}
