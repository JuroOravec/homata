import z from "zod";

import { type BankAccount, BankAccountType } from "@prisma/client";
import { ZOD } from "@/constants";

export const ACCOUNT_LAST_4_REGEX = /^\d{4}$/;
export const CURRENCY_REGEX = /^[A-Z]{3}$/;
export const BALANCE_REGEX = z.regexes.integer // /^-?\d+$/

export const BankAccountZod = {
  id: z.string().nonempty("Account ID cannot be empty"),
  name: z.string().nonempty("Account name cannot be empty"),
  accountLast4: z.string().regex(ACCOUNT_LAST_4_REGEX, "Account last 4 digits must be exactly 4 numbers"),
  accountType: z.enum(BankAccountType, "Account type must be one of pre-defined values"),
  bankName: z.string().nonempty("Bank name cannot be empty"),
  // TODO - Use lib of all known currencies
  currency: z.string().regex(CURRENCY_REGEX, "Currency must be a valid currency code"),
  // NOTE: Balance kept as integer to avoid precision issues
  currentBalance: z.int("Current balance must be a valid integer"),
  // TODO??
  color: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
  lastUpdated: z.date(),
  createdAt: z.date(),
  updatedAt: z.date(),
  homeId: ZOD.HOME_ID,
} satisfies Record<keyof BankAccount, z.ZodSchema>;
