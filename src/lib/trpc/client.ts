import { createCallerFactory, createTRPCContext } from "./server";
import { appRouter } from "./root";

/**
 * Server-side tRPC caller
 * For use in Server Components and Server Actions
 * This directly calls procedures without HTTP overhead
 */
const createCaller = createCallerFactory(appRouter);

export async function getTRPCClient() {
  const ctx = await createTRPCContext();
  return createCaller(ctx);
}
