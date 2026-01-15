import { createSafeRoute } from "next-safe-route";
import { z } from "zod";
import { NextResponse } from "next/server";

import { locales } from "@/i18n/config";
import { toSyncHandler } from "@/lib/route";
import { type RouteConfigEntry } from "@/routes";

// Request body types for this route
export interface LocaleBody {
  locale: "en" | "sk";
}

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/api/locale": RouteConfigEntry<{
      query?: never;
      params?: never;
      body: LocaleBody;
    }>;
  }
}

/**
 * Locale Setting Endpoint (REST API)
 *
 * This endpoint handles user locale/language preference changes.
 * It sets a cookie with the selected locale that persists across sessions.
 *
 * Why REST instead of tRPC:
 * - Cookie setting is simpler with REST's direct NextResponse access
 * - This is a simple, infrequently changed utility endpoint
 * - Cookie manipulation works more naturally with REST response objects
 * - While tRPC could handle this, REST is more straightforward for cookie operations
 *
 * The locale cookie is read by next-intl middleware to determine which
 * language messages to load for the user.
 *
 * This endpoint uses `next-safe-route` for type-safe request body validation.
 * The locale is validated against the available locales at both compile-time
 * and runtime. See `docs/ROUTE_VALIDATION.md` for more information.
 */

// Request body schema - validates locale against available locales
// Convert readonly array to mutable tuple for z.enum()
const bodySchema = z.object({
  locale: z.enum([...locales] as [string, ...string[]], {
    message: `Locale must be one of: ${locales.join(", ")}`,
  }),
});

// Create the safe route handler
const safeRouteHandler = createSafeRoute()
  .body(bodySchema)
  .handler((request, context) => {
    // context.body is fully typed and validated
    // locale is guaranteed to be one of the valid locales
    const { locale } = context.body;

    const response = NextResponse.json({ success: true });
    response.cookies.set("locale", locale, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365, // 1 year
      sameSite: "lax",
    });

    return response;
  });

export const POST = toSyncHandler(safeRouteHandler);
