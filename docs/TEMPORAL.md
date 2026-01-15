# Temporal Workflows and Error Handling

This document describes the error handling pattern used in Temporal workflows and activities to distinguish between business logic errors and system errors.

## Overview

Temporal workflows automatically retry activities when they throw errors. However, not all errors should trigger retries. Business logic errors (e.g., "user already exists", "document not found") are valid responses that should not be retried, while system errors (e.g., database connection failures, network timeouts) should trigger retries.

## Structure

Temporal workflows and activities are organized by feature in `src/features/*/`:

```
src/features/
  ├── auth/
  │   ├── activities.ts    # Business logic (DB, storage ops)
  │   └── workflows.ts     # Durable workflow definitions
  ├── documents/
  │   ├── activities.ts
  │   └── workflows.ts
  └── ...
```

All activities are combined in `src/temporal/activities.ts` and all workflows are exported from `src/temporal/workflows.ts`.

### Import Restrictions

To maintain proper separation of concerns and prevent circular dependencies, there are strict rules about where activities and workflows can be imported:

**Activities** (`activities.ts` files) can only be imported in:

- `workflows.ts` files (workflows use activities via `proxyActivities`)
- `activities.ts` files (activities can import other activities)

**Workflows** (`workflows.ts` files) can only be imported in:

- `workflows.ts` files (workflows can import other workflows)
- `operations.ts` files (operations call workflows)

**Restrictions:**

- ❌ Activities cannot be imported in `operations.ts`, `trpc.ts`, or any other files
- ❌ Workflows cannot be imported in `activities.ts` or any other files
- ✅ Files in `src/temporal/` are exempt from these restrictions

**Validation**: Validation scripts automatically check:

- `scripts/validate/temporal-activities.ts` - Ensures all `activities.ts` files are imported and spread in the activities object
- `scripts/validate/temporal-workflows.ts` - Ensures all `workflows.ts` files are exported from the workflows file
- `scripts/validate/temporal-activities-import.ts` - Ensures activities are only imported in allowed files
- `scripts/validate/temporal-workflows-import.ts` - Ensures workflows are only imported in allowed files

Run `npm run validate` to check that all feature activities and workflows are properly registered and that import restrictions are followed.

## Error Handling Pattern

### Workflows Return `OperationResponse`

All workflows should return `OperationResponse<T>` instead of throwing errors for business logic cases:

```typescript
import type { OperationResponse } from "@/types/operations";

export async function myWorkflow(
  input: MyInput
): Promise<OperationResponse<MyOutput>> {
  // Business logic validation - return error response, don't throw
  if (someBusinessCondition) {
    return {
      data: null,
      status: 400,
      error: "Business logic error message",
    };
  }

  // Success case
  const result = await someActivity();
  return {
    data: result,
    status: 200,
    error: null,
  };
}
```

### Operations Handle `OperationResponse`

Operations should unwrap the `OperationResponse` from workflows and return it directly. Only system errors (network failures, Temporal failures) should be caught:

```typescript
export async function myOperationOp(
  input: MyInput
): Promise<OperationResponse<MyOutput>> {
  const { userId, someId } = input;
  try {
    const client = await getTemporalClient();

    const workflowInput: MyInput = {
      userId,
      someId,
    };

    const handle = await client.workflow.start(myWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `my-workflow-${someId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    // Workflow returns OperationResponse directly
    const result = await handle.result();
    return result;
  } catch (error) {
    // Only catch system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to execute operation");
  }
}
```

## When to Use Each Pattern

### Return `OperationResponse` (Business Logic Errors)

Use `OperationResponse` for:

- **Validation errors**: Invalid input, missing required fields
- **Not found errors**: Entity doesn't exist or user doesn't have access
- **Business rule violations**: User already exists, insufficient permissions, etc.
- **Client errors (4xx)**: Any error that indicates the client's request was invalid

Examples:

- "User already exists" → `{ data: null, status: 400, error: "User already exists" }`
- "Document not found" → `{ data: null, status: 404, error: "Document not found" }`
- "File too large" → `{ data: null, status: 400, error: "File too large. Maximum size is 10MB" }`
- "GUEST role cannot perform mutations" → `{ data: null, status: 400, error: "GUEST role cannot perform mutations" }`

### Throw Errors (System Errors)

Let errors propagate (or catch and re-throw) for:

- **Database connection failures**: Prisma connection errors
- **Network timeouts**: External API failures
- **Temporal infrastructure errors**: Workflow execution failures
- **Server errors (5xx)**: Any error that indicates a system problem

These errors will be automatically retried by Temporal based on the activity's retry configuration.

## Benefits

1. **No unnecessary retries**: Business logic errors don't trigger Temporal retries
2. **Clear error semantics**: The distinction between business and system errors is explicit
3. **Consistent error handling**: All operations follow the same pattern
4. **Better observability**: System errors are clearly separated from business logic errors

## Examples

### ✅ Correct: Business Logic Error

```typescript
export async function getDocumentWorkflow(
  input: GetDocumentInput
): Promise<OperationResponse<Document>> {
  const document = await getDocument(input.documentId, input.homeId);
  if (!document) {
    // Return error response, don't throw
    return {
      data: null,
      status: 404,
      error: "Document not found",
    };
  }

  return {
    data: document,
    status: 200,
    error: null,
  };
}
```

### ❌ Incorrect: Throwing Business Logic Error

```typescript
export async function getDocumentWorkflow(
  input: GetDocumentInput
): Promise<Document> {
  const document = await getDocument(input.documentId, input.homeId);
  if (!document) {
    // ❌ This will trigger Temporal retries unnecessarily
    throw new Error("Document not found");
  }

  return document;
}
```

### ✅ Correct: System Error (Let it propagate)

```typescript
export async function createDocumentWorkflow(
  input: CreateDocumentInput
): Promise<OperationResponse<Document>> {
  // Database operations may throw connection errors
  // These should propagate and be retried by Temporal
  const document = await createDocument({
    // ... document data
  });

  return {
    data: document,
    status: 200,
    error: null,
  };
}
```

## Migration Checklist

When refactoring existing workflows:

- [ ] Change workflow return type from `T` to `OperationResponse<T>`
- [ ] Replace `throw new Error(...)` with `return { data: null, status: XXX, error: "..." }`
- [ ] Wrap success cases in `{ data: result, status: 200, error: null }`
- [ ] Update operations to return workflow result directly
- [ ] Update operations catch blocks to only handle system errors (status 500)
