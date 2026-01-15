import { z } from "zod";
import { BankCardType } from "@prisma/client";

import { createTRPCRouter, protectedProcedure } from "@/lib/trpc/server";
import {
  listBankCardsOp,
  getBankCardOp,
  createBankCardOp,
  updateBankCardOp,
  deleteBankCardOp,
} from "./operations";
import { operationResultToError } from "@/temporal/utils";

export const financeBankCardsRouter = createTRPCRouter({
  list: protectedProcedure
    .input(
      z.object({
        bankAccountId: z.string(),
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      const response = await listBankCardsOp({
        userId: ctx.session.user.id,
        bankAccountId: input.bankAccountId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  get: protectedProcedure
    .input(
      z.object({
        cardId: z.string(),
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      const response = await getBankCardOp({
        userId: ctx.session.user.id,
        cardId: input.cardId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  create: protectedProcedure
    .input(
      z.object({
        bankAccountId: z.string(),
        name: z.string().min(1, "Name cannot be empty"),
        cardLast4: z
          .string()
          .regex(/^\d{4}$/, "Last 4 digits must be exactly 4 numbers"),
        cardType: z.nativeEnum(BankCardType),
        expiryMonth: z.number().min(1).max(12),
        expiryYear: z.number().min(2020),
        isActive: z.boolean().default(true),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      const response = await createBankCardOp({
        userId: ctx.session.user.id,
        bankAccountId: input.bankAccountId,
        name: input.name,
        cardLast4: input.cardLast4,
        cardType: input.cardType,
        expiryMonth: input.expiryMonth,
        expiryYear: input.expiryYear,
        isActive: input.isActive,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  update: protectedProcedure
    .input(
      z.object({
        cardId: z.string(),
        name: z.string().min(1, "Name cannot be empty").optional(),
        cardLast4: z
          .string()
          .regex(/^\d{4}$/, "Last 4 digits must be exactly 4 numbers")
          .optional(),
        cardType: z.nativeEnum(BankCardType).optional(),
        expiryMonth: z.number().min(1).max(12).optional(),
        expiryYear: z.number().min(2020).optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      const { cardId, ...updateData } = input;

      const response = await updateBankCardOp({
        userId: ctx.session.user.id,
        cardId,
        ...updateData,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  delete: protectedProcedure
    .input(
      z.object({
        cardId: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      const response = await deleteBankCardOp({
        userId: ctx.session.user.id,
        cardId: input.cardId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),
});


