import type { BankCard, BankCardType, HomeUser, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import type { OperationResponse } from "@/temporal/types";

export interface CreateBankCardInput {
  userId: string;
  bankAccountId: string;
  name: string;
  cardLast4: string;
  cardType: BankCardType;
  expiryMonth: number;
  expiryYear: number;
  isActive?: boolean;
}

export interface UpdateBankCardInput {
  userId: string;
  cardId: string;
  name?: string;
  cardLast4?: string;
  cardType?: BankCardType;
  expiryMonth?: number;
  expiryYear?: number;
  isActive?: boolean;
}

/**
 * Lists all bank cards for a bank account that the user has access to.
 */
export async function listBankCards(input: {
  userId: string;
  bankAccountId: string;
}): Promise<OperationResponse<BankCard[]>> {
  const { userId, bankAccountId } = input;

  // First, get the bank account to verify it exists and check home access
  const bankAccount = await prisma.bankAccount.findUnique({
    where: { id: bankAccountId },
  });

  if (!bankAccount) {
    return {
      data: null,
      status: 404,
      error: "Bank account not found",
    };
  }

  // Verify user has access to the home that owns this account
  const homeUserResult = await _verifyHomeUserAccess({
    homeId: bankAccount.homeId,
    userId,
    needsMutate: false,
  });
  if (homeUserResult.error) return homeUserResult;

  const bankCards = await prisma.bankCard.findMany({
    where: {
      bankAccountId,
    },
    orderBy: { createdAt: "desc" },
  });

  return {
    data: bankCards,
    status: 200,
    error: null,
  };
}

/**
 * Gets a specific bank card by ID.
 */
export async function getBankCard(input: {
  userId: string;
  cardId: string;
}): Promise<OperationResponse<BankCard>> {
  const { userId, cardId } = input;

  const card = await prisma.bankCard.findUnique({
    where: { id: cardId },
    include: {
      bankAccount: true,
    },
  });

  if (!card) {
    return {
      data: null,
      status: 404,
      error: "Bank card not found",
    };
  }

  // Verify user has access to the home that owns this card's account
  const homeUserResult = await _verifyHomeUserAccess({
    homeId: card.bankAccount.homeId,
    userId,
    needsMutate: false,
  });
  if (homeUserResult.error) return homeUserResult;

  return {
    data: card,
    status: 200,
    error: null,
  };
}

/**
 * Creates a new bank card.
 */
export async function createBankCard(
  input: CreateBankCardInput
): Promise<OperationResponse<BankCard>> {
  const { userId, bankAccountId } = input;

  // First, get the bank account to verify it exists and check home access
  const bankAccount = await prisma.bankAccount.findUnique({
    where: { id: bankAccountId },
  });

  if (!bankAccount) {
    return {
      data: null,
      status: 404,
      error: "Bank account not found",
    };
  }

  // Verify user has access to the home and can mutate (not GUEST)
  const homeUserResult = await _verifyHomeUserAccess({
    homeId: bankAccount.homeId,
    userId,
    needsMutate: true,
  });
  if (homeUserResult.error) return homeUserResult;

  // Validate cardLast4 format (must be 4 digits)
  if (!/^\d{4}$/.test(input.cardLast4)) {
    return {
      data: null,
      status: 400,
      error: "Card last 4 digits must be exactly 4 numbers",
    };
  }

  // Validate expiry month (1-12)
  if (input.expiryMonth < 1 || input.expiryMonth > 12) {
    return {
      data: null,
      status: 400,
      error: "Expiry month must be between 1 and 12",
    };
  }

  // Validate expiry year (must be >= current year)
  const currentYear = new Date().getFullYear();
  if (input.expiryYear < currentYear) {
    return {
      data: null,
      status: 400,
      error: "Expiry year cannot be in the past",
    };
  }

  const bankCard = await prisma.bankCard.create({
    data: {
      name: input.name,
      cardLast4: input.cardLast4,
      cardType: input.cardType,
      expiryMonth: input.expiryMonth,
      expiryYear: input.expiryYear,
      isActive: input.isActive ?? true,
      bankAccountId,
    },
  });

  return {
    data: bankCard,
    status: 200,
    error: null,
  };
}

/**
 * Updates an existing bank card.
 */
export async function updateBankCard(
  input: UpdateBankCardInput
): Promise<OperationResponse<BankCard>> {
  const { userId, cardId, name, cardLast4, cardType, expiryMonth, expiryYear, isActive } = input;

  // First, get the card to verify it exists and check home access
  const existingCard = await prisma.bankCard.findUnique({
    where: { id: cardId },
    include: {
      bankAccount: true,
    },
  });

  if (!existingCard) {
    return {
      data: null,
      status: 404,
      error: "Bank card not found",
    };
  }

  // Verify user has access to the home and can mutate (not GUEST)
  const homeUserResult = await _verifyHomeUserAccess({
    homeId: existingCard.bankAccount.homeId,
    userId,
    needsMutate: true,
  });
  if (homeUserResult.error) return homeUserResult;

  // Validate cardLast4 format if provided
  if (cardLast4 && !/^\d{4}$/.test(cardLast4)) {
    return {
      data: null,
      status: 400,
      error: "Card last 4 digits must be exactly 4 numbers",
    };
  }

  // Validate expiry month if provided
  if (expiryMonth !== undefined && (expiryMonth < 1 || expiryMonth > 12)) {
    return {
      data: null,
      status: 400,
      error: "Expiry month must be between 1 and 12",
    };
  }

  // Validate expiry year if provided
  if (expiryYear !== undefined) {
    const currentYear = new Date().getFullYear();
    if (expiryYear < currentYear) {
      return {
        data: null,
        status: 400,
        error: "Expiry year cannot be in the past",
      };
    }
  }

  const updateData: Prisma.BankCardUpdateInput = {
    ...(name !== undefined ? { name } : null),
    ...(cardLast4 !== undefined ? { cardLast4 } : null),
    ...(cardType !== undefined ? { cardType } : null),
    ...(expiryMonth !== undefined ? { expiryMonth } : null),
    ...(expiryYear !== undefined ? { expiryYear } : null),
    ...(isActive !== undefined ? { isActive } : null),
  };

  const bankCard = await prisma.bankCard.update({
    where: { id: cardId },
    data: updateData,
  });

  return {
    data: bankCard,
    status: 200,
    error: null,
  };
}

/**
 * Deletes a bank card.
 */
export async function deleteBankCard(input: {
  userId: string;
  cardId: string;
}): Promise<OperationResponse<{ success: boolean }>> {
  const { userId, cardId } = input;

  // First, get the card to verify it exists and check home access
  const existingCard = await prisma.bankCard.findUnique({
    where: { id: cardId },
    include: {
      bankAccount: true,
    },
  });

  if (!existingCard) {
    return {
      data: null,
      status: 404,
      error: "Bank card not found",
    };
  }

  // Verify user has access to the home and can mutate (not GUEST)
  const homeUserResult = await _verifyHomeUserAccess({
    homeId: existingCard.bankAccount.homeId,
    userId,
    needsMutate: true,
  });
  if (homeUserResult.error) return homeUserResult;

  await prisma.bankCard.delete({
    where: { id: cardId },
  });

  return {
    data: { success: true },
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


