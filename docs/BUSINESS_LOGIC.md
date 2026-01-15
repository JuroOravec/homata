# Business Logic Architecture

This document describes how business logic is structured in Homata, including the relationship between activities, workflows, and operations, and how they're exposed to external systems via tRPC and REST APIs.

## Overview

Homata uses a three-layer architecture for business logic:

1. **Activities** - Pure business logic (database operations, file storage, etc.)
2. **Workflows** - Durable orchestration layer (wraps activities with Temporal)
3. **Operations** - "Public" API layer (what the rest of the codebase uses)

The key principle is: **Activities and workflows are implementation details** that provide atomicity, retries, and durability. **Operations are the public API** that should be used throughout the codebase.

```
┌─────────────────────────────────────────────────────────────┐
│                    External Systems                         │
│  (tRPC endpoints, REST APIs, Server Components, etc.)       │
│  E.g. src/features/*/trpc.ts                                │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    Operations Layer                          │
│  (Public API - what you should use in your code)             │
│  src/features/*/operations.ts                                │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    Workflows Layer                           │
│  (Durable orchestration - Temporal workflows)                │
│  src/features/*/workflows.ts                                 │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    Activities Layer                          │
│  (Atomic business logic - database, storage, external APIs)  │
│  src/features/*/activities.ts                                │
└─────────────────────────────────────────────────────────────┘
```

## The Three Layers

### 1. Activities (`activities.ts`)

**Purpose**: Pure business logic - database operations, file storage, external API calls, etc.

**Characteristics**:

- **Stateless**: No workflow state, just pure functions
- **Idempotent**: Should be safe to retry (Temporal will retry on failure)
- **Return `OperationResponse<T>`**: All activities return `OperationResponse` for consistent error handling.

  - We do this because Temporal workflows catch errors and retry the activities on failure.
    When we want to return a "Access Denied" error, it is NOT a cause for Temporal to re-try.

    So if we want to return "Access Denied", we return `OperationResponse` with `error` field.
    This way, raising exceptions (`throw Error(...)`) is reserved for unexpected system errors.

- **Access control**: Activities handle access validation internally

**Example**:

```typescript
// src/features/home/activities.ts

export async function getHome(input: {
  userId: string;
  homeId: string;
}): Promise<OperationResponse<HomeUserWithHome>> {
  const { userId, homeId } = input;
  // Verify access
  const homeUserResult = await _verifyHomeUserAccess({
    homeId,
    userId,
    neededRoles: null,
  });
  if (homeUserResult.error) return homeUserResult;

  return {
    data: homeUserResult.data!,
    status: 200,
    error: null,
  };
}

export async function createHome(
  input: CreateHomeInput
): Promise<OperationResponse<HomeUserWithHome>> {
  // Business logic: validate, create home, create HomeUser entries
  // ...
}
```

**Best Practices**:

- Extract common validation logic into private helper functions (e.g., `_verifyHomeUserAccess`)
- Use Prisma transactions for multi-step operations that must be atomic
- Always return `OperationResponse<T>` instead of throwing business logic errors
- Handle access control internally (don't require callers to validate access)

### 2. Workflows (`workflows.ts`)

**Purpose**: Durable orchestration - wraps activities with Temporal for atomicity, retries, and observability.

**Characteristics**:

- **Durable**: Workflow state persists across server restarts
- **Orchestration**: Can coordinate multiple activities
- **Thin layer**: Most workflows just call activities and return results
- **Return `OperationResponse<T>`**: Same as activities

**Example**:

```typescript
// src/features/home/workflows.ts

import { proxyActivities } from "@temporalio/workflow";
import type * as activities from "./activities";

const { getHome, createHome } = proxyActivities<typeof activities>({
  startToCloseTimeout: "30 seconds",
  retry: {
    maximumAttempts: 3,
  },
});

export async function getHomeWorkflow(
  input: GetHomeInput
): Promise<OperationResponse<HomeUserWithHome>> {
  // Simply delegate to activity - workflow provides durability
  const result = await getHome(input);
  return result;
}

export async function createHomeWorkflow(
  input: CreateHomeInput
): Promise<OperationResponse<HomeUserWithHome>> {
  // Can orchestrate multiple activities if needed
  const result = await createHome(input);
  return result;
}
```

**Best Practices**:

- Keep workflows thin - most should just delegate to activities
- Use `proxyActivities` to call activities from workflows
- Configure appropriate timeouts and retry policies
- Only add orchestration logic when coordinating multiple activities

### 3. Operations (`operations.ts`)

**Purpose**: "Public" API layer - what the rest of the codebase should use.

**Characteristics**:

- **Public API**: This is what you import and use in your code
- **Temporal client**: Starts workflows via Temporal client
- **Error handling**: Catches system errors (network, Temporal failures) but passes through business logic errors
- **Return `OperationResponse<T>`**: Same as activities and workflows

**Example**:

```ts
// src/features/home/operations.ts

import { getTemporalClient, TASK_QUEUE } from "@/temporal/client";
import { processWorkflowError } from "@/temporal/utils";
import { getHomeWorkflow } from "./workflows";
import type { GetHomeInput } from "./workflows";

export async function getHomeOp(
  input: GetHomeInput
): Promise<OperationResponse<HomeUserWithHome>> {
  const { userId, homeId } = input;
  try {
    const client = await getTemporalClient();

    const workflowInput: GetHomeInput = {
      userId,
      homeId,
    };

    const handle = await client.workflow.start(getHomeWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `get-home-${homeId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // Only catch system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to get home");
  }
}
```

**Best Practices**:

- **Always use operations** - never import activities or workflows directly in your code
- **Destructure input parameters** at the start of the function for cleaner code (e.g., `const { userId, homeId } = input;`)
- Generate unique workflow IDs (include relevant IDs and timestamp)
- Only catch system errors - let business logic errors pass through
- Use `processWorkflowError` utility for consistent error formatting

## Directory Structure

Each feature follows this structure:

```
src/features/
  └── <feature>/
      ├── activities.ts    # Business logic (database, storage, etc.)
      ├── workflows.ts     # Temporal workflows (orchestration)
      ├── operations.ts    # Public API (what you use in code)
      ├── trpc.ts          # tRPC endpoints (exposes operations)
      └── types.ts         # TypeScript types for this feature
```

### File Responsibilities

#### `activities.ts`

- Contains all business logic functions
- Handles database operations (Prisma)
- Handles file storage operations
- Handles external API calls
- Returns `OperationResponse<T>`
- **NEVER import outside of workflows or other activities!!!**
  - Activities functions MUST be isolated from the rest of the codebase.
  - Activities are executed by Temporal worker nodes.

#### `workflows.ts`

- Defines Temporal workflows
- Uses `proxyActivities` to call activities
- Provides durability and retry logic
- Returns `OperationResponse<T>`
- **NEVER import outside of operations!!!**
  - Workflows functions MUST be isolated from the rest of the codebase.
  - Workflows are executed by Temporal worker nodes.

#### `operations.ts`

- Public API functions (suffixed with `Op`, e.g., `listHomesOp`, `createHomeOp`)
- Starts Temporal workflows
- Handles system errors
- Returns `OperationResponse<T>`
- **This is what you import and use in your code**

#### `trpc.ts`

- Defines tRPC procedures (queries and mutations)
- Calls operations (not activities or workflows directly)
- Converts `OperationResponse` to tRPC responses
- Handles authentication via `protectedProcedure`

tRPC API is for internal server-client communication. For public-facing APIs,
define REST API.

## Exposing Operations to External Systems

### tRPC Endpoints

tRPC API is for internal server-client communication. For public-facing APIs,
define REST API.

tRPC endpoints call operations and convert `OperationResponse` to tRPC responses:

```typescript
// src/features/home/trpc.ts

import { getHomeOp, createHomeOp } from "./operations";
import { operationResultToError } from "@/temporal/utils";

export const homeRouter = createTRPCRouter({
  get: protectedProcedure
    .input(z.object({ homeId: ZOD.HOME_ID }))
    .query(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      // Call operation (not activity or workflow directly)
      const response = await getHomeOp({
        userId: ctx.session.user.id,
        homeId: input.homeId,
      });

      // Convert OperationResponse to tRPC response
      if (response.error) {
        throw operationResultToError(response);
      }

      return response.data;
    }),

  create: protectedProcedure
    .input(z.object({ name: z.string(), ... }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      const response = await createHomeOp({
        userId: ctx.session.user.id,
        ...input,
      });

      if (response.error) {
        throw operationResultToError(response);
      }

      return response.data;
    }),
});
```

**Best Practices**:

- Always call operations, never activities or workflows directly
- Use `operationResultToError` to convert `OperationResponse` errors to tRPC errors
- Validate inputs with Zod schemas
- Use `protectedProcedure` for authenticated endpoints

### REST Endpoints

REST endpoints follow the same pattern:

```typescript
// src/app/api/homes/[homeId]/route.ts

import { getHomeOp } from "@/features/home/operations";
import { operationResultToError } from "@/temporal/utils";

export async function GET(
  request: Request,
  { params }: { params: { homeId: string } }
) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  // Call operation
  const response = await getHomeOp({
    userId: session.user.id,
    homeId: params.homeId,
  });

  // Handle error
  if (response.error) {
    return Response.json(
      { error: response.error },
      { status: response.status }
    );
  }

  // Return result
  return Response.json(response.data);
}
```

## Import Restrictions

To maintain proper separation of concerns, there are strict import rules:

- **Activities**

  - ✅ Can be imported in `workflows.ts` or `activities.ts` files
  - ❌ Cannot be imported in any other files

- **Workflows**

  - ✅ Can be imported in `operations.ts` files
  - ❌ Cannot be imported in any other files

- **Operations**
  - ✅ Can be imported anywhere (this is the public API)

Automated scripts check these restrictions. Run `npm run validate` to verify.

## Error Handling

All three layers use `OperationResponse<T>` for consistent error handling:

```typescript
type OperationResponse<T> = {
  data: T | null;
  status: number;
  error: string | null;
};
```

### Business Logic Errors

- Return `OperationResponse` with error
- Status codes: 400, 403, 404, etc.
- Examples: "User not found", "Insufficient permissions", "Invalid input"

### System Errors

- Let errors propagate (throw)
- Temporal will retry automatically
- Examples: Database connection failures, network timeouts

See [TEMPORAL.md](./TEMPORAL.md) for detailed error handling patterns.

## Data Validation

Homata uses a multi-layer validation strategy to ensure data integrity at every entry point. All data going into the database is validated using Zod schemas to ensure type safety and business rule compliance.

### Validator Definitions

To keep validation logic in sync with the database schema, we define validators for **all fields** of each model. These validators are defined in feature-specific `validators.ts` files:

```typescript
// src/features/financeBankAccounts/validators.ts

export const BankAccountZod = {
  id: z.string().nonempty("Account ID cannot be empty"),
  name: z.string().nonempty("Account name cannot be empty"),
  accountLast4: z
    .string()
    .regex(
      ACCOUNT_LAST_4_REGEX,
      "Account last 4 digits must be exactly 4 numbers"
    ),
  accountType: z.enum(
    BankAccountType,
    "Account type must be one of pre-defined values"
  ),
  bankName: z.string().nonempty("Bank name cannot be empty"),
  currency: z
    .string()
    .regex(CURRENCY_REGEX, "Currency must be a valid currency code"),
  currentBalance: z.int("Current balance must be a valid integer"),
  color: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
  lastUpdated: z.date(),
  createdAt: z.date(),
  updatedAt: z.date(),
  homeId: ZOD.HOME_ID,
} satisfies Record<keyof BankAccount, z.ZodSchema>;
```

**Key principle**: By defining validators for every field in the model (using `satisfies Record<keyof Model, z.ZodSchema>`), TypeScript ensures that:

- If a new field is added to the Prisma schema, the validator must be updated
- If a field is removed from the Prisma schema, the validator must be updated
- This keeps validation logic synchronized with the database schema

### Validation in Activities

The primary validation happens in `activities.ts` during create and update operations. This ensures that **all data going into the database is validated**, regardless of which API endpoint was used.

#### Create Operations

For create operations, we validate all required fields:

```typescript
// src/features/financeBankAccounts/activities.ts

export async function createBankAccount(
  input: CreateBankAccountInput
): Promise<OperationResponse<BankAccount>> {
  // ... access control ...

  const createData: Prisma.BankAccountCreateInput = {
    name,
    bankName,
    accountLast4,
    accountType,
    currency,
    currentBalance: new Decimal(currentBalance),
    color,
    isActive: isActive ?? true,
    home: {
      connect: {
        id: homeId,
      },
    },
  };

  // Validate the data - all fields required
  // Skip fields that are set automatically by Prisma or handled via relation syntax
  const validationResult = validateModelFields(createData, BankAccountZod, {
    allowPartial: false,
    allowExtra: false,
    skipFields: ["homeId", "lastUpdated", "createdAt", "updatedAt"],
  });
  if (validationResult.error) {
    return validationResult;
  }

  // Proceed with database operation
  const bankAccount = await prisma.bankAccount.create({
    data: createData,
  });
  // ...
}
```

#### Update Operations

For update operations, we validate only the fields that are being updated (partial validation):

```typescript
// src/features/financeBankAccounts/activities.ts

export async function updateBankAccount(
  input: UpdateBankAccountInput
): Promise<OperationResponse<BankAccount>> {
  // ... access control ...

  const updateData: Prisma.BankAccountUpdateInput = {
    ...(name !== undefined ? { name } : null),
    ...(bankName !== undefined ? { bankName } : null),
    // ... other optional fields ...
  };

  // Validate the data - only fields present are validated
  const validationResult = validateModelFields(updateData, BankAccountZod, {
    allowPartial: true,
    allowExtra: false,
  });
  if (validationResult.error) {
    return validationResult;
  }

  // Proceed with database operation
  const bankAccount = await prisma.bankAccount.update({
    where: { id: accountId },
    data: updateData,
  });
  // ...
}
```

The `validateModelFields` utility function (from `src/lib/validators.ts`) validates individual fields using their corresponding Zod schemas, ensuring:

- Type correctness (strings, numbers, dates, etc.)
- Business rule compliance (regex patterns, enum values, etc.)
- No extra fields (when `allowExtra: false`)
- All required fields present (when `allowPartial: false`)

**When to Use `skipFields`**

The `skipFields` option allows you to exclude specific fields from validation. This is necessary when:

1. **Fields are set automatically by Prisma**: Fields like `id`, `createdAt`, `updatedAt` are managed by Prisma and should be skipped during create operations.

2. **Fields are handled via relation syntax**: When using Prisma's relation syntax (e.g., `home: { connect: { id: homeId } }`), the foreign key field (e.g., `homeId`) doesn't appear directly in the create data object, but it still exists in the validator. Skip it to avoid validation errors.

3. **Fields have special handling**: Some fields may be computed, transformed, or set by the database and shouldn't be validated as user input.

Example usage:

```typescript
// src/features/financeBankAccounts/activities.ts

const validationResult = validateModelFields(createData, BankAccountZod, {
  allowPartial: false,
  allowExtra: false,
  skipFields: ["homeId", "lastUpdated", "createdAt", "updatedAt"],
});
```

The `skipFields` array accepts field names that match keys from either the data object (`TData`) or the validators object (`TValidators`), providing flexibility when the data structure differs from the model (e.g., when using Prisma relation syntax).

### Validation at API Interfaces

In addition to validation in activities, we also validate inputs at the API boundary (REST and tRPC endpoints). This provides:

- Early feedback to clients (errors before Temporal workflow execution)
- Type safety for API consumers
- Consistent validation across all entry points

#### tRPC Validation

tRPC endpoints validate inputs using Zod schemas.

Notice that we reuse the same Zod validators objects from `validators.ts` in tRPC input schemas to ensure consistency.

```typescript
// src/features/financeBankAccounts/trpc.ts
import { HomeZod } from "../home/validators.ts";
import { BankAccountZod } from "./validators.ts";

export const financeBankAccountsRouter = createTRPCRouter({
  create: protectedProcedure
    .input(
      z.object({
        homeId: HomeZod.id,
        name: BankAccountZod.name,
        bankName: BankAccountZod.bankName,
        accountLast4: BankAccountZod.accountLast4,
        accountType: BankAccountZod.accountType,
        currency: BankAccountZod.currency,
        currentBalance: BankAccountZod.currentBalance,
        color: BankAccountZod.color,
        isActive: BankAccountZod.isActive,
      })
    )
    .mutation(async ({ input, ctx }) => {
      // ... call operation ...
    }),

  update: protectedProcedure
    .input(
      z.object({
        accountId: BankAccountZod.id,
        name: BankAccountZod.name.optional(),
        bankName: BankAccountZod.bankName.optional(),
        // ... other optional fields ...
      })
    )
    .mutation(async ({ input, ctx }) => {
      // ... call operation ...
    }),
});
```

#### REST Validation

REST endpoints also validate inputs, typically using `next-safe-route` for type-safe parameter validation:

```typescript
// src/app/api/documents/[id]/download/route.ts
import { DocumentZod } from "@/features/documents.ts";

const safeRouteHandler = createSafeRoute()
  .params(
    z.object({
      documentId: DocumentZod.id,
    })
  )
  .handler(async (request, context) => {
    // context.params is fully typed and validated
    const { documentId } = context.params;
    // ... proceed with operation ...
  });
```

### Validation Strategy Summary

1. **Define validators for all model fields** in `validators.ts` - keeps validation in sync with database schema
2. **Validate in activities** - ensures all database operations are validated, regardless of entry point
3. **Validate at API boundaries** - provides early feedback and type safety for API consumers
4. **Reuse validators** - use the same Zod schemas across tRPC and REST endpoints for consistency

## Common Patterns

### Pattern 1: Simple CRUD Operation

```typescript
// activities.ts
export async function getHome(input: {...}): Promise<OperationResponse<Home>> {
  // Business logic
}

// workflows.ts
export async function getHomeWorkflow(input: {...}): Promise<OperationResponse<Home>> {
  const result = await getHome(input);
  return result;
}

// operations.ts
export async function getHomeOp(input: GetHomeInput): Promise<OperationResponse<Home>> {
  const { userId, homeId } = input;
  // Start workflow, return result
}

// trpc.ts
get: protectedProcedure.query(async ({ input, ctx }) => {
  const response = await getHomeOp({...});
  if (response.error) throw operationResultToError(response);
  return response.data;
})
```

### Pattern 2: Multi-Step Operation with Transaction

```typescript
// activities.ts
export async function createHome(input: {...}): Promise<OperationResponse<Home>> {
  // Use Prisma transaction for atomicity
  const result = await prisma.$transaction(async (tx) => {
    const home = await tx.home.create({...});
    await tx.homeUser.createMany({...});
    return home;
  });
  // ...
}
```

### Pattern 3: Access Control

```typescript
// activities.ts
async function _verifyHomeUserAccess(input: {
  homeId: string;
  userId: string;
  neededRoles: HomeRole[] | null;
}): Promise<OperationResponse<HomeUserWithHome>> {
  // Verify access, return error if denied
}

export async function updateHome(input: {...}): Promise<OperationResponse<Home>> {
  // Verify access first
  const accessResult = await _verifyHomeUserAccess({
    homeId: input.homeId,
    userId: input.userId,
    neededRoles: ["OWNER", "MEMBER"],
  });
  if (accessResult.error) return accessResult;

  // Proceed with update
  // ...
}
```

## Migration Guide

When refactoring existing code to use this architecture:

1. **Extract business logic to activities**

   - Move database operations to `activities.ts`
   - Return `OperationResponse<T>` instead of throwing errors

2. **Create workflows**

   - Create thin workflows that call activities
   - Use `proxyActivities` to type activities

3. **Create operations**

   - Create `operations.ts` with `*Op` functions (e.g., `listHomesOp`, `createHomeOp`)
   - Start workflows via Temporal client
   - Handle system errors only

4. **Update callers**
   - Replace direct database calls with operation calls
