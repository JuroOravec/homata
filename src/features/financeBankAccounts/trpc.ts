import { z } from "zod";

import { ZOD } from "@/constants";
import { createTRPCRouter, protectedProcedure } from "@/lib/trpc/server";
import {
  listBankAccountsOp,
  getBankAccountOp,
  createBankAccountOp,
  updateBankAccountOp,
  deleteBankAccountOp,
} from "./operations";
import { operationResultToError } from "@/temporal/utils";
import { BankAccountZod } from "./validators";

export const financeBankAccountsRouter = createTRPCRouter({
  list: protectedProcedure
    .input(
      z.object({
        homeId: ZOD.HOME_ID, // TODO
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      const response = await listBankAccountsOp({
        userId: ctx.session.user.id,
        homeId: input.homeId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  get: protectedProcedure
    .input(
      z.object({
        accountId: BankAccountZod.id,
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      const response = await getBankAccountOp({
        userId: ctx.session.user.id,
        accountId: input.accountId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  create: protectedProcedure
    .input(
      z.object({
        homeId: ZOD.HOME_ID, // TODO
        name: BankAccountZod.name,
        bankName: BankAccountZod.bankName,
        accountLast4: BankAccountZod.accountLast4,
        accountType: BankAccountZod.accountType,
        currency: BankAccountZod.currency,
        currentBalance: BankAccountZod.currentBalance,
        color: BankAccountZod.color,
        isActive: BankAccountZod.isActive,
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      const response = await createBankAccountOp({
        userId: ctx.session.user.id,
        homeId: input.homeId,
        name: input.name,
        bankName: input.bankName,
        accountLast4: input.accountLast4,
        accountType: input.accountType,
        currency: input.currency,
        currentBalance: input.currentBalance,
        color: input.color ?? null,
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
        accountId: BankAccountZod.id,
        name: BankAccountZod.name.optional(),
        bankName: BankAccountZod.bankName.optional(),
        accountLast4: BankAccountZod.accountLast4.optional(),
        accountType: BankAccountZod.accountType.optional(),
        currency: BankAccountZod.currency.optional(),
        currentBalance: BankAccountZod.currentBalance.optional(),
        color: BankAccountZod.color.optional(),
        isActive: BankAccountZod.isActive.optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      const { accountId, ...updateData } = input;

      const response = await updateBankAccountOp({
        userId: ctx.session.user.id,
        accountId,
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
        accountId: BankAccountZod.id,
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      const response = await deleteBankAccountOp({
        userId: ctx.session.user.id,
        accountId: input.accountId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),
});
