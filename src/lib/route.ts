/* eslint-disable @typescript-eslint/no-explicit-any */

import type { NextRequest } from "next/server";

/**
 * Wraps an async route handler to convert async params to sync params.
 * @param handler - The async route handler to wrap.
 * @returns The wrapped handler.
 *
 * @example
 * ```typescript
 * const handler = asyncToSyncHandler(async (request, context) => {
 *   return Response.json({ message: "Hello" });
 * });
 * ```
 */
export const toSyncHandler = <
  T extends (
    request: NextRequest,
    context: { params: Record<string, any> }
  ) => any
>(
  handler: T
) => {
  const wrapper = async (
    request: NextRequest,
    context: { params: Promise<Parameters<T>[1]["params"]> }
  ): Promise<Awaited<ReturnType<T>>> => {
    const resolvedContext = context.params
      ? { params: await context.params }
      : { params: {} as Record<string, unknown> };
    return handler(request, resolvedContext);
  };
  return wrapper;
};
