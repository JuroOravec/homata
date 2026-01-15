import { createSafeRoute } from "next-safe-route";
import { z } from "zod";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";

import { appRouter } from "@/lib/trpc/root";
import { createTRPCContext } from "@/lib/trpc/server";
import { toSyncHandler } from "@/lib/route";
import { type RouteConfigEntry } from "@/routes";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/api/trpc/[trpc]": RouteConfigEntry<{
      query?: never;
      params: { trpc: string };
    }>;
  }
}

/**
 * tRPC API Endpoint Handler
 *
 * This is the single entry point for all tRPC API calls in the application.
 * All tRPC procedures (queries and mutations) are routed through this endpoint.
 *
 * How tRPC works:
 * - Single endpoint handles all API calls (unlike REST which uses multiple endpoints)
 * - Procedure names and arguments are sent in the request body
 * - Full type safety from client to server (TypeScript types are shared)
 * - Automatic type inference - no code generation needed
 * - Optimized for JSON responses (not binary data)
 *
 * Structure:
 * - All feature routers are combined in appRouter (auth, documents, accounts, cards)
 * - Each procedure is namespaced: trpc.auth.register, trpc.documents.list, etc.
 * - Context is created per request (includes authenticated session)
 * - Errors are automatically formatted and typed
 *
 * This endpoint handles both GET and POST requests (tRPC uses POST for mutations,
 * but can use GET for queries with proper configuration).
 *
 * This endpoint uses `next-safe-route` to validate the dynamic `trpc` path parameter.
 * The parameter is validated to ensure it's a non-empty string. See
 * `docs/ROUTE_VALIDATION.md` for more information.
 */

// Path parameters schema - validates the dynamic [trpc] segment
const paramsSchema = z.object({
  trpc: z.string().min(1, "trpc parameter cannot be empty"),
});

// Create the safe route handler
const safeRouteHandler = createSafeRoute()
  .params(paramsSchema)
  .handler(async (request) => {
    // Pass the request to tRPC's fetchRequestHandler
    // tRPC handles the actual routing based on the request body/query
    // The params are validated but not used directly since tRPC manages routing
    return fetchRequestHandler({
      endpoint: "/api/trpc",
      req: request,
      router: appRouter,
      createContext: createTRPCContext,
    });
  });

export const GET = toSyncHandler(safeRouteHandler);
export const POST = toSyncHandler(safeRouteHandler);
