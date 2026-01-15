/**
 * Type-safe route utilities
 *
 * This module provides type-safe functions for generating routes and requests
 * for both Next.js router navigation and fetch API calls.
 *
 * Usage:
 * ```typescript
 * const route = getRoute("/documents", { query: { search: "test" } });
 * router.push(route);
 * ```
 *
 * const request = getRequest("/api/locale", { body: { locale: "en" } });
 * await fetch(request);
 * ```
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

// ============================================================================
// Type Helpers
// ============================================================================

/**
 * Type helper that enforces RouteConfig entry structure:
 * - Either: query + params (both required)
 * - Or: query + params + body (all three required)
 */
export type RouteConfigEntry<
  T extends Record<string, any>
  // Check that the object has only allowed keys: query, params, or body
> = keyof T extends "query" | "params" | "body"
  ? // Check that the object fields are of correct types
    T extends {
      query?: Record<string, any> | never;
      params?: Record<string, string | string[]> | never;
      body?: Record<string, any>;
    }
    ? T
    : never
  : never;

// ============================================================================
// Helper Functions
// ============================================================================

/** Builds a query string from an object */
function buildQueryString(query: Record<string, unknown>): string {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      params.append(key, String(value));
    }
  });
  const queryString = params.toString();
  return queryString ? `?${queryString}` : "";
}

/** Replaces path parameters in a route template */
function replaceParams(
  route: string,
  params: Record<string, string | string[]>
): string {
  let result = route;
  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      // For catch-all routes like /api/auth/[...nextauth]
      result = result.replace(`[${key}]`, value.join("/"));
    } else {
      result = result.replace(`[${key}]`, value);
    }
  });
  return result;
}

// ============================================================================
// getRoute() - For Next.js Router/Link
// ============================================================================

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
export function getRoute(
  route: string,
  options?: {
    fragment?: string;
    params?: Record<string, string | string[]>;
    query?: Record<string, any>;
  }
): string {
  let path = route;

  // Replace path parameters
  if (options && "params" in options && options.params) {
    path = replaceParams(path, options.params);
  }

  // Add query string
  const queryString =
    options && "query" in options && options.query
      ? buildQueryString(options.query)
      : "";

  // Add fragment
  const fragment =
    options && "fragment" in options && options.fragment
      ? `#${options.fragment}`
      : "";

  return `${path}${queryString}${fragment}`;
}

// ============================================================================
// getRequest() - For Fetch API
// ============================================================================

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
export function getRequest(
  route: string,
  options?: {
    body?: Record<string, any>;
    fragment?: string;
    headers?: HeadersInit;
    method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
    params?: Record<string, string | string[]>;
    query?: Record<string, any>;
  }
): Request {
  const url = getRoute(route, options);

  // Build request options
  const method = (options && "method" in options && options.method) || "GET";
  const headers = (options && "headers" in options && options.headers) || {
    "Content-Type": "application/json",
  };

  const requestInit: RequestInit = {
    method,
    headers,
  };

  // Add body for POST/PUT/PATCH requests
  if (
    options &&
    "body" in options &&
    options.body &&
    ["POST", "PUT", "PATCH"].includes(method)
  ) {
    requestInit.body = JSON.stringify(options.body);
  }

  return new Request(url, requestInit);
}
