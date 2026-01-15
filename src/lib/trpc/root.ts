import { createTRPCRouter } from "./server";
import { authRouter } from "@/features/auth/trpc";
import { documentsRouter } from "@/features/documents/trpc";
import { financeBankAccountsRouter } from "@/features/financeBankAccounts/trpc";
import { financeBankCardsRouter } from "@/features/financeBankCards/trpc";
import { homeRouter } from "@/features/home/trpc";
import { workspaceRouter } from "@/features/workspace/trpc";

/**
 * Root tRPC router combining all feature routers.
 *
 * There is a validation script in `scripts/validate/trpc-router.ts`
 * that ensures all feature routers are registered in this router.
 */
export const appRouter = createTRPCRouter({
  auth: authRouter,
  documents: documentsRouter,
  financeBankAccounts: financeBankAccountsRouter,
  financeBankCards: financeBankCardsRouter,
  home: homeRouter,
  workspace: workspaceRouter,
});

export type AppRouter = typeof appRouter;
