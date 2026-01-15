import { createSafeRoute } from "next-safe-route";
import { z } from "zod";
import { NextResponse } from "next/server";

import { toSyncHandler } from "@/lib/route";
import { type RouteConfigEntry } from "@/routes";

// Query parameter types for this route
export interface HelloQuery {
  name?: string;
  format?: "json" | "text";
}

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/api/hello": RouteConfigEntry<{
      query: HelloQuery;
      params?: never;
    }>;
  }
}

/**
 * REST API Example Endpoint
 *
 * This endpoint demonstrates how to create REST API routes in Next.js.
 * REST APIs are used for external/public APIs that need to be consumed by:
 * - Third-party services
 * - Mobile apps (iOS/Android)
 * - Other applications not using TypeScript
 * - Public API documentation (OpenAPI/Swagger)
 *
 * When to use REST:
 * - External/public APIs
 * - Multi-language client support needed
 * - Standard HTTP caching/CDN requirements
 * - API gateway integration
 * - When you need resource-based URLs (GET /api/users/123)
 *
 * When to use tRPC (internal API):
 * - Internal API calls within the same TypeScript codebase
 * - Full-stack TypeScript applications
 * - When type safety is critical
 * - When you want automatic type inference
 * - For better developer experience with autocomplete
 *
 * See `src/lib/trpc/` for tRPC setup and usage examples.
 *
 * This endpoint also demonstrates the use of `next-safe-route` for type-safe
 * route input validation. See `docs/ROUTE_VALIDATION.md` for more information.
 */

// Optional query parameters schema (demonstrates query validation)
const querySchema = z.object({
  name: z.string().optional(),
  format: z.enum(["json", "text"]).optional(),
});

// Create the safe route handler
const safeRouteHandler = createSafeRoute()
  .query(querySchema)
  .handler((request, context) => {
    // context.query is fully typed and validated
    const { name, format } = context.query;

    const message = name
      ? `Hello ${name} from REST API`
      : "Hello from REST API";

    const data = {
      message,
      timestamp: new Date().toISOString(),
    };

    // Support different response formats (demonstrates query param usage)
    if (format === "text") {
      return new NextResponse(JSON.stringify(data, null, 2), {
        headers: { "Content-Type": "text/plain" },
      });
    }

    return NextResponse.json(data);
  });

// Wrap for Next.js 16 compatibility (params are Promises in Next.js 16)
export const GET = toSyncHandler(safeRouteHandler);
