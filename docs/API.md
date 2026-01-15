# API Architecture

This document explains the API architecture decisions and when to use each approach.

> **Note**: For information about how business logic is structured (activities, workflows, operations), see [BUSINESS_LOGIC.md](./BUSINESS_LOGIC.md).

## Overview

This application uses two API patterns:

1. **tRPC** - For internal API calls within the TypeScript codebase
2. **REST** - For external/public APIs and special cases (file downloads, OAuth)

## tRPC (Internal API)

tRPC is used for all internal API communication within the application. It provides:

- **Full type safety** - End-to-end type inference from server to client
- **Better DX** - Autocomplete and compile-time error checking
- **Single source of truth** - Procedures define both client and server contracts
- **No code generation** - Types are inferred automatically

### Structure

tRPC routers are organized by feature in `src/features/*/trpc.ts`:

```
src/features/
  ├── auth/trpc.ts       # Authentication procedures
  ├── documents/trpc.ts  # Document management procedures
  ├── accounts/trpc.ts   # Bank account procedures
  └── cards/trpc.ts      # Credit card procedures
```

All routers are combined in `src/lib/trpc/root.ts` and exposed via a single endpoint at `/api/trpc/[trpc]`.

**Validation**: A validation script (`scripts/validate/trpc-router.ts`) automatically checks that all feature routers are properly imported and registered in the root router. This ensures no feature routers are accidentally missed when adding new features.

### Usage in Client Components

```typescript
import { trpc } from "@/lib/trpc/react";

function MyComponent() {
  // Query (GET-like)
  const { data, isLoading } = trpc.documents.list.useQuery();

  // Mutation (POST/PUT/DELETE-like)
  const createMutation = trpc.documents.create.useMutation({
    onSuccess: () => {
      // Handle success
    },
  });

  return (
    <button onClick={() => createMutation.mutate({ title: "..." })}>
      Create
    </button>
  );
}
```

### Usage in Server Components

```typescript
import { getTRPCClient } from "@/lib/trpc/client";

export default async function ServerComponent() {
  const trpc = getTRPCClient();
  const documents = await trpc.documents.list.query();

  return <div>{/* ... */}</div>;
}
```

### When to Use tRPC

- ✅ Internal API calls within the same codebase
- ✅ When you need type safety
- ✅ Full-stack TypeScript applications
- ✅ When client and server evolve together

## REST API (External API)

REST APIs are used for:

- **External/public APIs** - APIs consumed by third-party services
- **File downloads** - Binary file responses
- **OAuth/authentication callbacks** - NextAuth and similar services
- **Multi-language clients** - When clients aren't TypeScript

### Structure

REST endpoints are in `src/app/api/*/route.ts` following Next.js App Router conventions.

### Example: Hello Endpoint

See `src/app/api/hello/route.ts` for a simple REST endpoint example:

```typescript
export async function GET() {
  return NextResponse.json({
    message: "Hello from REST API",
    timestamp: new Date().toISOString(),
  });
}
```

### When to Use REST

- ✅ Public/external APIs
- ✅ File downloads (binary responses)
- ✅ OAuth callbacks (NextAuth, etc.)
- ✅ Multi-language client support needed
- ✅ Standard HTTP caching/CDN requirements
- ✅ API gateway integration

## Special Cases

### File Downloads

Document downloads use REST at `/api/documents/[id]/download` because:

- They return binary data (files), not JSON
- Direct browser download links work better with REST
- tRPC is optimized for JSON responses

### NextAuth

NextAuth uses REST at `/api/auth/[...nextauth]` because:

- It's a third-party library with its own routing
- OAuth providers expect standard HTTP callbacks
- It's not part of our internal API surface

## Migration Notes

All internal API calls have been migrated from REST to tRPC. The old REST routes have been removed except for:

- `/api/auth/[...nextauth]` - NextAuth (required)
- `/api/documents/[id]/download` - File downloads (binary response)
- `/api/hello` - Example REST endpoint for reference
- `/api/locale` - Locale management (may be migrated later)

## Adding New Features

When adding a new feature:

1. **Create a tRPC router** in `src/features/{feature}/trpc.ts`
2. **Add it to the root router** in `src/lib/trpc/root.ts`:
   - Import the router: `import { {feature}Router } from "@/features/{feature}/trpc";`
   - Register it in `appRouter`: `{feature}: {feature}Router,`
3. **Use tRPC hooks** in client components
4. **Use tRPC client** in server components

**Validation**: Run `npm run validate` to ensure your new router is properly registered. The validation script (`scripts/validate/trpc-router.ts`) automatically checks that all `trpc.ts` files in `src/features/` are imported and registered in the root router.

Only use REST if you have a specific requirement (external API, file download, OAuth callback, etc.).

## Statically-Typed Routes

This project uses a custom type-safe routing system to ensure compile-time type safety when navigating between pages and making API requests.

### Custom Route Utilities (`getRoute()` and `getRequest()`)

We provide two utility functions in `src/routes.ts` for type-safe route generation:

- **`getRoute()`** - Creates type-safe route strings for Next.js router navigation
- **`getRequest()`** - Creates type-safe Request objects for fetch API calls

Both functions are fully typed based on the `RouteConfig` interface, which is augmented by module declarations in each route file.

#### Route Registration Pattern

Routes are registered using TypeScript's module augmentation pattern, co-located with their implementations. Each route file (page.tsx or route.ts) registers its route configuration:

```typescript
// In src/app/(dashboard)/documents/page.tsx
import type { RouteConfigEntry } from "@/routes";

// Query parameter types for this route
export interface DocumentsQuery {
  search?: string;
  category?: string;
}

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/documents": RouteConfigEntry<{
      query?: DocumentsQuery;
      params?: never;
    }>;
  }
}
```

This pattern ensures:

- Routes are defined where they're used (better co-location)
- Query/body types live with their route definitions
- No central registry to maintain
- Type safety is preserved across the application

#### Example Usage

```typescript
import { getRoute, getRequest } from "@/routes";

// For Next.js router navigation
const router = useRouter();
const route = getRoute("/documents", {
  query: { search: "test", category: "INVOICE" },
});
router.push(route);

// For fetch API calls
const request = getRequest("/api/locale", {
  method: "POST",
  body: { locale: "en" },
});
const response = await fetch(request);
```

#### Benefits

- **Invalid route paths** are caught at compile time
- **Required parameters** are enforced
- **Query parameters and request bodies** are properly typed
- **Autocomplete** works in your IDE
- **Co-location** - routes are defined where they're implemented

### Next.js Statically Typed Links

In addition to our custom route utilities, we also use [Next.js's built-in statically typed links](https://nextjs.org/docs/app/api-reference/config/typescript#statically-typed-links) feature. This provides type safety for `router.push()`, `router.replace()`, and `router.prefetch()` calls, as well as the `href` prop in `next/link` components.

#### Configuration

Next.js statically typed links are already enabled in this project via `next.config.ts`:

```typescript
const nextConfig: NextConfig = {
  typedRoutes: true,
  // ...
};
```

This feature is enabled by default in Next.js 13.2.0+ and provides automatic type generation for all routes.

#### How It Works

When running `next dev` or `next build`, Next.js automatically generates a `.d.ts` file in `.next` that contains type information about all valid routes in your application. The TypeScript compiler uses this to:

- Validate literal `href` strings in `Link` components
- Type-check `router.push()`, `router.replace()`, and `router.prefetch()` calls
- Provide autocomplete for valid routes
- Catch typos and invalid routes at compile time

#### Example Usage

```typescript
import Link from "next/link";
import { useRouter } from "next/navigation";

function MyComponent() {
  const router = useRouter();

  // ✅ Valid - TypeScript knows this route exists
  return (
    <>
      <Link href="/documents">Documents</Link>
      <button onClick={() => router.push("/login")}>Login</button>
    </>
  );

  // ❌ Invalid - TypeScript error: route doesn't exist
  // <Link href="/nonexistent">Broken Link</Link>
}
```

#### Benefits

- **Compile-time safety**: Invalid routes are caught before runtime
- **Better DX**: Autocomplete and IntelliSense for all valid routes
- **Refactoring safety**: Renaming or removing routes will show errors everywhere they're used
- **No runtime overhead**: Types are generated at build time, no performance impact

### Combining Both Approaches

You can use both systems together:

```typescript
import { getRoute } from "@/routes";
import { useRouter } from "next/navigation";

function MyComponent() {
  const router = useRouter();

  // Use getRoute() for complex routes with query params
  const route = getRoute("/documents", {
    query: { search: "test" },
  });

  // router.push() is still type-checked by Next.js
  router.push(route);
}
```

## Route Input Validation

For REST API endpoints, we use `next-safe-route` to provide type-safe validation of route inputs (path parameters, query strings, and request bodies). This ensures compile-time type safety and runtime validation.

See `docs/ROUTE_VALIDATION.md` for detailed documentation and examples.
