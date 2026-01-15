import type {
  BankAccount,
  BankAccountType,
  HomeUser,
  Prisma,
} from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";

import { prisma } from "@/lib/prisma";
import type { OperationResponse } from "@/temporal/types";
import { BankAccountZod } from "./validators";
import { validateModelFields } from "@/lib/validators";

export interface CreateBankAccountInput {
  userId: string;
  homeId: string;
  name: string;
  bankName: string;
  accountLast4: string;
  accountType: BankAccountType;
  currency: string;
  currentBalance: number;
  color: string | null;
  isActive?: boolean;
}

export interface UpdateBankAccountInput {
  userId: string;
  accountId: string;
  name?: string;
  bankName?: string;
  accountLast4?: string;
  accountType?: BankAccountType;
  currency?: string;
  currentBalance?: number;
  color?: string | null;
  isActive?: boolean;
}

/** Lists all bank accounts for a home that the user has access to. */
export async function listBankAccounts(input: {
  userId: string;
  homeId: string;
}): Promise<OperationResponse<BankAccount[]>> {
  const { userId, homeId } = input;

  // Verify user has access to this home
  const homeUserResult = await _verifyHomeUserAccess({
    homeId,
    userId,
    needsMutate: false,
  });
  if (homeUserResult.error) return homeUserResult;

  const bankAccounts = await prisma.bankAccount.findMany({
    where: {
      homeId,
    },
    orderBy: { createdAt: "desc" },
  });

  return {
    data: bankAccounts,
    status: 200,
    error: null,
  };
}

/** Gets a specific bank account by ID. */
export async function getBankAccount(input: {
  userId: string;
  accountId: string;
}): Promise<OperationResponse<BankAccount>> {
  const { userId, accountId } = input;

  const accountResult = await _verifyBankAccountAccess({
    accountId,
    userId,
    needsMutate: false,
  });
  if (accountResult.error) return accountResult;

  const account = accountResult.data!;
  return {
    data: account,
    status: 200,
    error: null,
  };
}

/** Creates a new bank account */
export async function createBankAccount(
  input: CreateBankAccountInput
): Promise<OperationResponse<BankAccount>> {
  const {
    userId,
    homeId,
    name,
    bankName,
    accountLast4,
    accountType,
    currency,
    currentBalance,
    color,
    isActive,
  } = input;

  // Verify user has access to this home and can mutate (not GUEST)
  const homeUserResult = await _verifyHomeUserAccess({
    homeId,
    userId,
    needsMutate: true,
  });
  if (homeUserResult.error) return homeUserResult;

  const createData: Prisma.BankAccountCreateInput = {
    name,
    bankName,
    accountLast4,
    accountType,
    currency,
    currentBalance: new Decimal(currentBalance),
    color,
    isActive: isActive ?? true,
    home: {
      connect: {
        id: homeId,
      },
    },
  };

  // Validate the data
  const validationResult = validateModelFields(createData, BankAccountZod, {
    allowPartial: false,
    allowExtra: false,
    skipFields: ["id", "homeId", "lastUpdated", "createdAt", "updatedAt"],
  });
  if (validationResult.error) {
    return validationResult;
  }

  const bankAccount = await prisma.bankAccount.create({
    data: createData,
  });

  return {
    data: bankAccount,
    status: 200,
    error: null,
  };
}

/** Updates an existing bank account */
export async function updateBankAccount(
  input: UpdateBankAccountInput
): Promise<OperationResponse<BankAccount>> {
  const {
    userId,
    accountId,
    name,
    bankName,
    accountLast4,
    accountType,
    currency,
    currentBalance,
    color,
    isActive,
  } = input;

  // Verify the account exists and the user has access to it
  // and can mutate (not GUEST)
  const accountResult = await _verifyBankAccountAccess({
    accountId,
    userId,
    needsMutate: true,
  });
  if (accountResult.error) return accountResult;

  const updateData: Prisma.BankAccountUpdateInput = {
    ...(name !== undefined ? { name } : null),
    ...(bankName !== undefined ? { bankName } : null),
    ...(accountLast4 !== undefined ? { accountLast4 } : null),
    ...(accountType !== undefined ? { accountType } : null),
    ...(currency !== undefined ? { currency } : null),
    ...(currentBalance !== undefined
      ? { currentBalance: new Decimal(currentBalance) }
      : null),
    ...(color !== undefined ? { color } : null),
    ...(isActive !== undefined ? { isActive } : null),
  };

  // Validate the data
  const validationResult = validateModelFields(updateData, BankAccountZod, {
    allowPartial: true,
    allowExtra: false,
    skipFields: ["id", "homeId", "lastUpdated", "createdAt", "updatedAt"],
  });
  if (validationResult.error) {
    return validationResult;
  }

  const bankAccount = await prisma.bankAccount.update({
    where: { id: accountId },
    data: updateData,
  });

  return {
    data: bankAccount,
    status: 200,
    error: null,
  };
}

/**
 * Deletes a bank account.
 */
export async function deleteBankAccount(input: {
  userId: string;
  accountId: string;
}): Promise<OperationResponse<{ success: boolean }>> {
  const { userId, accountId } = input;

  // Verify the account exists and the user has access to it
  // and can mutate (not GUEST)
  const accountResult = await _verifyBankAccountAccess({
    accountId,
    userId,
    needsMutate: true,
  });
  if (accountResult.error) return accountResult;

  await prisma.bankAccount.delete({
    where: { id: accountId },
  });

  return {
    data: { success: true },
    status: 200,
    error: null,
  };
}

async function _verifyBankAccountAccess(input: {
  accountId: string;
  userId: string;
  needsMutate: boolean;
}): Promise<OperationResponse<BankAccount>> {
  const { accountId, userId, needsMutate } = input;
  const account = await prisma.bankAccount.findUnique({
    where: {
      id: accountId,
      home: {
        users: {
          some: {
            workspaceUser: {
              userId,
            },
          },
        },
      },
    },
    include: {
      home: {
        include: {
          users: true,
        },
      },
    },
  });

  if (!account) {
    return {
      data: null,
      status: 404,
      error: "Bank account not found or access denied",
    };
  }

  const homeUser = account.home.users[0];
  if (needsMutate && homeUser && homeUser.role === "GUEST") {
    return {
      data: null,
      status: 403,
      error: "GUEST role cannot perform mutations",
    };
  }

  return {
    data: account,
    status: 200,
    error: null,
  };
}

/**
 * Internal helper function to verify user has access to a home.
 */
async function _verifyHomeUserAccess(input: {
  homeId: string;
  userId: string;
  needsMutate: boolean;
}): Promise<OperationResponse<HomeUser>> {
  const homeUser = await prisma.homeUser.findFirst({
    where: {
      homeId: input.homeId,
      workspaceUser: { userId: input.userId },
    },
  });

  if (!homeUser) {
    return {
      data: null,
      status: 404,
      error: "Home not found or access denied",
    };
  }

  if (input.needsMutate && homeUser.role === "GUEST") {
    return {
      data: null,
      status: 403,
      error: "GUEST role cannot perform mutations",
    };
  }

  return {
    data: homeUser,
    status: 200,
    error: null,
  };
}
