# Route Input Validation with next-safe-route

## Overview

`next-safe-route` is a library that provides type-safe validation for Next.js API route inputs (path parameters, query strings, and request bodies) using Zod schemas. This ensures both compile-time type safety and runtime validation for all route inputs.

## Why Use next-safe-route?

- **Type Safety**: All route inputs are typed at compile time, catching errors before runtime
- **Runtime Validation**: Invalid inputs are automatically caught and return proper error responses
- **Better DX**: Autocomplete and type checking in your IDE
- **Consistency**: Standardized validation pattern across all API routes
- **Security**: Prevents invalid or malicious input from reaching your handlers

## Installation

```bash
npm install next-safe-route zod
```

Note: `zod` is already installed in this project.

## Basic Usage

### Simple GET Endpoint

```typescript
import { createSafeRoute } from "next-safe-route";
import { z } from "zod";

export const GET = createSafeRoute().handler((request) => {
  return Response.json({ message: "Hello" });
});
```

### Endpoint with Query Parameters

```typescript
const querySchema = z.object({
  page: z.number().int().positive().optional(),
  filter: z.string().optional(),
});

export const GET = createSafeRoute()
  .query(querySchema)
  .handler((request, context) => {
    // context.query is fully typed and validated
    const { page, filter } = context.query;
    return Response.json({ page, filter });
  });
```

### Endpoint with Request Body

```typescript
const bodySchema = z.object({
  locale: z.enum(["en", "sk"]),
});

export const POST = createSafeRoute()
  .body(bodySchema)
  .handler((request, context) => {
    // context.body is fully typed and validated
    const { locale } = context.body;
    return Response.json({ success: true });
  });
```

### Dynamic Route with Path Parameters

```typescript
const paramsSchema = z.object({
  id: z.string().uuid(), // Validate UUID format
});

export const GET = createSafeRoute()
  .params(paramsSchema)
  .handler((request, context) => {
    // context.params is fully typed and validated
    const { id } = context.params;
    return Response.json({ id });
  });
```

### Complete Example with All Input Types

```typescript
import { createSafeRoute } from "next-safe-route";
import { z } from "zod";

const paramsSchema = z.object({
  userId: z.string(),
});

const querySchema = z.object({
  include: z.enum(["profile", "settings"]).optional(),
});

const bodySchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
});

export const PUT = createSafeRoute()
  .params(paramsSchema)
  .query(querySchema)
  .body(bodySchema)
  .handler((request, context) => {
    // All inputs are validated and typed
    const { userId } = context.params;
    const { include } = context.query;
    const { name, email } = context.body;

    // Your handler logic here
    return Response.json({ success: true });
  });
```

## Error Handling

When validation fails, `next-safe-route` automatically returns a `400 Bad Request` response with details about the validation errors:

```json
{
  "error": "Validation failed",
  "issues": [
    {
      "path": ["locale"],
      "message": "Invalid enum value. Expected 'en' | 'sk', received 'fr'"
    }
  ]
}
```

You can customize error responses by catching validation errors:

```typescript
export const POST = createSafeRoute()
  .body(bodySchema)
  .handler((request, context) => {
    try {
      // Your logic
    } catch (error) {
      if (error instanceof z.ZodError) {
        return Response.json(
          { error: "Invalid input", details: error.errors },
          { status: 400 }
        );
      }
      throw error;
    }
  });
```

## When to Use next-safe-route

### ✅ Use next-safe-route when:

- You have REST API endpoints that accept user input
- You need to validate path parameters, query strings, or request bodies
- You want type safety for route inputs
- You want consistent error handling for invalid inputs

### ❌ Don't use next-safe-route when:

- The endpoint is a simple proxy (no validation needed)
- The endpoint uses tRPC (tRPC has its own validation)
- The endpoint is handled by a third-party library (e.g., NextAuth)

## Examples in This Codebase

See the following files for implementation examples:

1. **`src/app/api/hello/route.ts`** - Basic GET endpoint structure
2. **`src/app/api/locale/route.ts`** - POST endpoint with body validation
3. **`src/app/api/trpc/[trpc]/route.ts`** - Dynamic route with path parameter validation

## Best Practices

1. **Define schemas separately** for reusability:

   ```typescript
   // schemas.ts
   export const userParamsSchema = z.object({
     userId: z.string().uuid(),
   });
   ```

2. **Use descriptive schema names** that indicate their purpose:

   ```typescript
   const createUserBodySchema = z.object({ ... });
   const updateUserBodySchema = z.object({ ... });
   ```

3. **Leverage Zod's built-in validators**:

   ```typescript
   z.string().email(); // Email validation
   z.string().uuid(); // UUID validation
   z.number().int().positive(); // Positive integer
   z.enum(["a", "b"]); // Enum validation
   ```

4. **Keep schemas close to routes** or in a shared `schemas.ts` file in the same directory

5. **Document complex schemas** with comments explaining business rules

## Integration with Existing Code

`next-safe-route` works seamlessly with:

- Next.js App Router route handlers
- Next.js middleware
- Existing error handling patterns
- TypeScript type inference

## Next.js 16 Compatibility

In Next.js 16, route handler `params` are Promises. Since `next-safe-route` expects synchronous params, we wrap the handlers to resolve the async params first:

```typescript
const safeRouteHandler = createSafeRoute()
  .params(paramsSchema)
  .handler((request, context) => {
    // Handler logic
  });

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const resolvedParams = await context.params;
  return safeRouteHandler(request, {
    params: resolvedParams,
    query: {},
    body: {},
    data: {},
  } as ContextType);
}
```

This pattern is used in all three example endpoints (`/api/hello`, `/api/locale`, `/api/trpc/[trpc]`).

## Migration from Plain Routes

To migrate an existing route:

1. Import `createSafeRoute` and `z` from their packages
2. Define Zod schemas for your inputs
3. Replace the route handler with `createSafeRoute().handler()`
4. Access validated inputs from `context.params`, `context.query`, or `context.body`

Example migration:

**Before:**

```typescript
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { locale } = body;
  // No validation, no type safety
}
```

**After:**

```typescript
const bodySchema = z.object({
  locale: z.enum(["en", "sk"]),
});

export const POST = createSafeRoute()
  .body(bodySchema)
  .handler((request, context) => {
    const { locale } = context.body; // Typed and validated
  });
```

## Resources

- [next-safe-route GitHub](https://github.com/richardsolomou/next-safe-route)
- [Zod Documentation](https://zod.dev/)
- [Next.js Route Handlers](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
