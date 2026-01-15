/**
 * Type-safe route definitions and utilities
 *
 * This module provides type-safe functions for generating routes and requests
 * for both Next.js router navigation and fetch API calls.
 *
 * Usage:
 * ```typescript
 * // For Next.js router/Link
 * const route = getRoute("/documents", { query: { search: "test" } });
 * router.push(route);
 *
 * // For fetch API
 * const request = getRequest("/api/locale", { body: { locale: "en" } });
 * await fetch(request);
 * ```
 */
import {
  getRoute as untypedGetRoute,
  getRequest as untypedGetRequest,
  type RouteConfigEntry,
} from "@/lib/routes";

// Re-export for easier usage
export type { RouteConfigEntry };

// ============================================================================
// Route Configuration Interface
// ============================================================================

/**
 * RouteConfig is an empty interface that is augmented by module declarations
 * in each route file (page.tsx or route.ts).
 *
 * Each route file registers its route configuration using TypeScript's
 * module augmentation pattern:
 *
 * ```typescript
 * declare module "@/routes" {
 *   interface RouteConfig {
 *     "/my-route": RouteConfigEntry<{
 *       query?: MyQuery;
 *       params?: never;
 *       body?: MyBody;
 *     }>;
 *   }
 * }
 * ```
 *
 * This allows routes to be defined co-located with their implementations,
 * making it easier to maintain and understand route configurations.
 */
export interface RouteConfig {
  /* empty */
}

// ============================================================================
// getRoute() - For Next.js Router/Link
// ============================================================================

type GetRouteOptions<T extends keyof RouteConfig> = RouteConfig[T] & {
  fragment?: string;
};

/**
 * Creates a type-safe route string for Next.js router/Link
 *
 * @param route - The route path (literal string)
 * @param options - Route options (params, query, fragment)
 * @returns A complete route string with query params and fragment
 *
 * @example
 * ```typescript
 * // Static route with query
 * getRoute("/documents", { query: { search: "test", category: "INVOICE" } })
 * // Returns: "/documents?search=test&category=INVOICE"
 *
 * // Dynamic route with params
 * getRoute("/finances/accounts/[id]/edit", { params: { id: "123" } })
 * // Returns: "/finances/accounts/123/edit"
 *
 * // Route with fragment
 * getRoute("/settings", { fragment: "profile" })
 * // Returns: "/settings#profile"
 * ```
 */
export function getRoute<T extends keyof RouteConfig>(
  route: T,
  options?: GetRouteOptions<T>
) {
  return untypedGetRoute(
    route,
    options
  ) as __next_route_internal_types__.RouteImpl<T>;
}

// ============================================================================
// getRequest() - For Fetch API
// ============================================================================

type GetRequestOptions<T extends keyof RouteConfig> = RouteConfig[T] & {
  fragment?: string;
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  headers?: HeadersInit;
};

/**
 * Creates a type-safe Request object for fetch API
 *
 * @param route - The route path (literal string)
 * @param options - Request options (params, query, body, method, headers, fragment)
 * @returns A Request object ready for fetch()
 *
 * @example
 * ```typescript
 * // GET request with query params
 * const request = getRequest("/api/hello", {
 *   query: { name: "John", format: "json" }
 * });
 * const response = await fetch(request);
 *
 * // POST request with body
 * const request = getRequest("/api/locale", {
 *   method: "POST",
 *   body: { locale: "en" }
 * });
 * const response = await fetch(request);
 *
 * // Dynamic route with params
 * const request = getRequest("/api/documents/[id]/download", {
 *   params: { id: "123" }
 * });
 * const response = await fetch(request);
 * ```
 */
export function getRequest<T extends keyof RouteConfig>(
  route: T,
  options?: GetRequestOptions<T>
): Request {
  return untypedGetRequest(route, options);
}
