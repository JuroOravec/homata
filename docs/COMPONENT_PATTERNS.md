# Component Patterns

This document describes the patterns used for writing components in this project, specifically for pages within the dashboard routes that include workspace and home context.

## Overview

We use two main patterns for components:

1. **Server Components** - For pages that need to fetch data from the database
2. **Client Components** - For pages that need interactivity (forms, state management, etc.)

Both patterns handle workspace and home routing parameters, but in different ways.

## Server Components Pattern

Server components are used when you need to:

- Fetch data from the database
- Validate user access to workspace/home
- Perform server-side operations

### Example: `documents/page.tsx`

```typescript
import type { GetServerSideProps } from "next";
import { getTranslations } from "next-intl/server";
import type { Document } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { getRoute, type RouteConfigEntry } from "@/routes";
import { validateDashboardAccess } from "@/app/(dashboard)/validation";

// 1. Define query parameter types (if applicable)
export interface DocumentsQuery {
  search?: string;
  category?: string;
}

// 2. Register route configuration for type safety
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/documents": RouteConfigEntry<{
      query?: DocumentsQuery;
      params: { workspaceId: string; homeSlug: string };
    }>;
  }
}

// 3. Define props interface
interface DocumentsPageProps {
  workspaceId: string;
  homeSlug: string;
  searchQuery?: string;
  categoryFilter?: string;
  documents: Document[];
}

// 4. Export getServerSideProps function
export const getServerSideProps = (async (context) => {
  // 4a. Validate dashboard access (session, params, workspace, home)
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  // 4b. Extract validated data
  const { params, home } = validation.result;
  const { workspaceId, homeSlug } = params;

  // 4c. Extract query parameters (if applicable)
  const searchQuery = Array.isArray(context.query.search)
    ? context.query.search[0]
    : context.query.search;
  const categoryFilter = Array.isArray(context.query.category)
    ? context.query.category[0]
    : context.query.category;

  // 4d. Fetch data from database
  const documents = await prisma.document.findMany({
    where: {
      homeId: home.id,
      // ... filters
    },
    orderBy: { uploadedAt: "desc" },
  });

  // 4e. Return props
  return {
    props: {
      workspaceId,
      homeSlug,
      searchQuery,
      categoryFilter,
      documents,
    } as DocumentsPageProps,
  };
}) satisfies GetServerSideProps<
  DocumentsPageProps,
  { workspaceId?: string; homeSlug?: string }
>;

// 5. Define the component (receives props directly, no await params)
export default async function DocumentsPage({
  workspaceId,
  homeSlug,
  searchQuery,
  categoryFilter,
  documents,
}: DocumentsPageProps) {
  // 5a. Get translations
  const t = await getTranslations("documents");
  const tCommon = await getTranslations("common");

  // 5b. Build routes using getRoute() helper
  const uploadRoute = getRoute("/[workspaceId]/[homeSlug]/documents/upload", {
    params: { workspaceId, homeSlug },
  });

  // 5c. Render the component
  return <div className="space-y-6">{/* Component JSX */}</div>;
}
```

### Key Points for Server Components:

1. **No `"use client"` directive** - Server components run on the server
2. **Use `getServerSideProps`** - Extract params, validate access, fetch data
3. **Use `validateDashboardAccess()`** - Centralized validation function that handles session, params, workspace, and home validation
4. **Props are passed directly** - Component receives props, not `params` Promise
5. **Use `getTranslations` from `next-intl/server`** - Server-side translations
6. **Use `getRoute()` helper** - For type-safe route generation
7. **Always validate access first** - Call `validateDashboardAccess()` at the start of `getServerSideProps`

## Client Components Pattern

Client components are used when you need to:

- Handle user interactions (forms, buttons, etc.)
- Manage component state
- Use React hooks (useState, useEffect, etc.)
- Use tRPC mutations/queries
- Access browser APIs

### Example: `documents/upload/page.tsx`

For pages that need interactivity, we use a hybrid approach: a server component wrapper with `getServerSideProps` for validation, and a client component for the interactive form.

**Server Component Wrapper (`page.tsx`):**

```typescript
import type { GetServerSideProps } from "next";

import type { RouteConfigEntry } from "@/routes";
import { validateDashboardAccess } from "@/app/(dashboard)/validation";
import { UploadForm } from "./upload-form";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/documents/upload": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string; homeSlug: string };
    }>;
  }
}

interface UploadPageProps {
  workspaceId: string;
  homeSlug: string;
}

export const getServerSideProps = (async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  const { params } = validation.result;
  const { workspaceId, homeSlug } = params;

  return {
    props: {
      workspaceId,
      homeSlug,
    } as UploadPageProps,
  };
}) satisfies GetServerSideProps<
  UploadPageProps,
  { workspaceId?: string; homeSlug?: string }
>;

export default function UploadPage({ workspaceId, homeSlug }: UploadPageProps) {
  return <UploadForm workspaceId={workspaceId} homeSlug={homeSlug} />;
}
```

**Client Component (`upload-form.tsx`):**

```typescript
"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { trpc } from "@/lib/trpc/react";
import { getRoute } from "@/routes";

interface UploadFormProps {
  workspaceId: string;
  homeSlug: string;
}

export function UploadForm({ workspaceId, homeSlug }: UploadFormProps) {
  const router = useRouter();
  const t = useTranslations("documents");
  const tCommon = useTranslations("common");

  // Manage component state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [tags, setTags] = useState<string[]>([]);

  // Build routes using getRoute() helper
  const documentsRoute = getRoute("/[workspaceId]/[homeSlug]/documents", {
    params: { workspaceId, homeSlug },
  });

  // Use tRPC mutations
  const createDocumentMutation = trpc.documents.create.useMutation({
    onSuccess: () => {
      toast.success(t("documentUploaded"));
      router.push(documentsRoute);
      router.refresh();
    },
    onError: (err) => {
      toast.error(err.message || t("uploadFailed"));
    },
  });

  // Event handlers and render...
  return <div className="space-y-6">{/* Component JSX */}</div>;
}
```

### Key Points for Client Components:

1. **`"use client"` directive required** - Must be at the top of the client component file
2. **Server wrapper with `getServerSideProps`** - For pages needing validation, use a server component wrapper that validates access and passes props to the client component
3. **Props from server** - Client components receive validated props (workspaceId, homeSlug) from the server wrapper
4. **Use `useTranslations` from `next-intl`** - Client-side translations
5. **Use `useRouter()` from `next/navigation`** - For programmatic navigation
6. **Use `getRoute()` helper** - For type-safe route generation
7. **No data fetching in component** - Use tRPC or fetch in event handlers

## Form Management Patterns

When creating forms that need to send data to the server via JavaScript (e.g., using tRPC mutations, fetch, or form submission handlers), follow these patterns:

### Separate Form Components

Forms should be extracted into separate `*-form.tsx` files when they contain JavaScript handlers (like `onSubmit`, `onChange`, etc.). This keeps the page component clean and makes forms reusable.

**Example Structure:**
- `page.tsx` - Contains the page layout and imports the form component
- `login-form.tsx` - Contains the form with all handlers and state management

**Example: `login/page.tsx`**
```typescript
"use client";

import { LoginForm } from "./login-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Login</CardTitle>
      </CardHeader>
      <CardContent>
        <LoginForm />
      </CardContent>
    </Card>
  );
}
```

**Example: `login/login-form.tsx`**
```typescript
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    // Handle form submission...
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input name="email" type="email" required />
      </div>
      {/* ... */}
    </form>
  );
}
```

### Prevent Re-submission

When fetching data, making mutations, or handling form submissions that wait for completion, **always prevent re-submission** to avoid duplicate requests, race conditions, and poor user experience.

There are two approaches depending on your use case:

#### Using a Loading State Variable

For async operations that aren't tRPC mutations (e.g., `signIn`, `fetch`, custom async functions), use a simple `loading` state variable:

**Example: `login/login-form.tsx`**
```typescript
export function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true); // Set loading at the start

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      // Handle result...
    } catch {
      setError(t("invalidCredentials"));
    } finally {
      setLoading(false); // Always reset in finally block
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {/* ... */}
      <Button type="submit" disabled={loading}>
        {loading ? "..." : t("login")}
      </Button>
    </form>
  );
}
```

#### Using tRPC `.isPending` Field

For tRPC mutations, use the `.isPending` field provided by the mutation object:

**Example: `upload-doc-form.tsx`**
```typescript
export function UploadDocumentForm() {
  const createDocumentMutation = trpc.documents.create.useMutation({
    onSuccess: () => {
      toast.success(t("documentUploaded"));
      router.push(documentsRoute);
    },
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    // Prevent double submission
    if (createDocumentMutation.isPending) return;

    // Validate and submit...
    createDocumentMutation.mutate({ /* ... */ });
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* ... */}
      <Button
        type="submit"
        disabled={!selectedFile || createDocumentMutation.isPending}
      >
        {createDocumentMutation.isPending ? tCommon("uploading") : t("upload")}
      </Button>
    </form>
  );
}
```

**Key Points:**
- Always check loading state at the start of the submit handler
- Disable the submit button when loading/pending
- Update button text to show loading state
- For tRPC mutations, use `.isPending` instead of managing your own loading state
- For other async operations, use a `loading` state variable with `finally` block to ensure it's always reset

### Avoid `id` Attributes on Form Fields

**Do NOT use `id` attributes on form input fields** because:
- Components might be rendered multiple times on a single page
- Duplicate IDs would cause HTML validation errors and accessibility issues
- Labels can be associated with inputs using `htmlFor` pointing to the `name` attribute, or by wrapping the input in the label

**❌ Bad:**
```typescript
<Label htmlFor="email">Email</Label>
<Input id="email" name="email" type="email" />
```

**✅ Good:**
```typescript
<Label htmlFor="email">Email</Label>
<Input name="email" type="email" />
```

Or wrap the input:
```typescript
<Label>
  Email
  <Input name="email" type="email" />
</Label>
```

### FormFields Constants for FormData Access

When accessing form fields via `FormData`, define a `FormFields` object with constants to ensure correct field names across the file. This prevents typos and makes refactoring easier.

**Example: `upload-doc-form.tsx`**
```typescript
const FormFields = {
  TITLE: "title",
  DESCRIPTION: "description",
  CATEGORY: "category",
  TAGS: "tags",
} as const;

export function UploadDocumentForm() {
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    // Use FormFields constants when accessing form data
    const title = formData.get(FormFields.TITLE) as string;
    const description = formData.get(FormFields.DESCRIPTION) as string;
    const category = formData.get(FormFields.CATEGORY) as string;
    
    // Submit data...
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor={FormFields.TITLE}>Title</Label>
        <Input
          name={FormFields.TITLE}
          placeholder="Document title"
          required
        />
      </div>
      {/* ... */}
    </form>
  );
}
```

**Benefits:**
- Type safety - TypeScript will catch typos in field names
- Consistency - Same constant used for both `name` attribute and `FormData.get()`
- Refactoring - Change field name in one place
- Autocomplete - IDE can suggest available field names

## Route Configuration

Both patterns require route configuration for type safety:

```typescript
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/your-route": RouteConfigEntry<{
      query?: YourQueryType; // Optional query parameters
      params: { workspaceId: string; homeSlug: string /* other params */ };
    }>;
  }
}
```

## Type-Safe Route Generation

Always use the `getRoute()` helper for generating routes:

```typescript
// Server component
const editRoute = getRoute("/[workspaceId]/[homeSlug]/documents/[id]/edit", {
  params: { workspaceId, homeSlug, id: documentId },
});

// Client component
const { workspaceId, homeSlug } = useParams<{
  workspaceId: string;
  homeSlug: string;
}>();
const editRoute = getRoute("/[workspaceId]/[homeSlug]/documents/[id]/edit", {
  params: { workspaceId, homeSlug, id: documentId },
});
```

## When to Use Each Pattern

### Use Server Components When:

- ✅ You need to fetch data from the database
- ✅ You need to validate user access
- ✅ The page is primarily read-only
- ✅ You want better SEO (server-rendered content)
- ✅ You want to reduce client-side JavaScript

### Use Client Components When:

- ✅ You need user interactivity (forms, buttons, etc.)
- ✅ You need React hooks (useState, useEffect, etc.)
- ✅ You need to use tRPC mutations
- ✅ You need browser APIs (localStorage, etc.)
- ✅ You need real-time updates

## Common Patterns

### Accessing Route Parameters

**Server Component:**

```typescript
// In getServerSideProps
export const getServerSideProps = async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  const { params } = validation.result;
  const { workspaceId, homeSlug, id } = params;

  // Fetch data, then return props
  return {
    props: {
      workspaceId,
      homeSlug,
      id,
      // ... other props
    } as PageProps,
  };
};

// In component
export default async function Page({ workspaceId, homeSlug, id }: Props) {
  // Use params directly from props
}
```

**Client Component:**

```typescript
// Server wrapper (page.tsx)
export const getServerSideProps = async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  const { params } = validation.result;
  return {
    props: {
      workspaceId: params.workspaceId,
      homeSlug: params.homeSlug,
      id: params.id,
    } as PageProps,
  };
};

export default function Page({ workspaceId, homeSlug, id }: PageProps) {
  return <ClientForm workspaceId={workspaceId} homeSlug={homeSlug} id={id} />;
}

// Client component (form.tsx)
("use client");
export function ClientForm({ workspaceId, homeSlug, id }: PageProps) {
  // Use params from props
}
```

### Navigation

**Server Component:**

```typescript
import Link from "next/link";
import { getRoute } from "@/routes";

const route = getRoute("/[workspaceId]/[homeSlug]/documents", {
  params: { workspaceId, homeSlug },
});

<Link href={route}>Documents</Link>;
```

**Client Component:**

```typescript
import { useRouter } from "next/navigation";
import { getRoute } from "@/routes";

const router = useRouter();
const route = getRoute("/[workspaceId]/[homeSlug]/documents", {
  params: { workspaceId, homeSlug },
});

router.push(route);
```

### Translations

**Server Component:**

```typescript
import { getTranslations } from "next-intl/server";

const t = await getTranslations("documents");
const tCommon = await getTranslations("common");
```

**Client Component:**

```typescript
import { useTranslations } from "next-intl";

const t = useTranslations("documents");
const tCommon = useTranslations("common");
```

## Dashboard Validation

All dashboard pages should use the centralized `validateDashboardAccess()` function at the start of `getServerSideProps`. This function handles:

- User session validation
- Route parameter extraction and validation
- Workspace access validation
- Home access validation

It returns either an error (to return immediately) or a result object containing:

- `session`: The authenticated user session
- `params`: Validated route parameters (workspaceId, homeSlug, and any additional params)
- `home`: The validated Home object
- `workspace`: The validated Workspace object

```typescript
export const getServerSideProps = async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error; // Returns { notFound: true }
  }

  const { params, home, workspace } = validation.result;
  // Continue with data fetching...
};
```

## Best Practices

1. **Always use `validateDashboardAccess()`** at the start of `getServerSideProps` for dashboard pages
2. **Use type-safe routes** with `getRoute()` helper
3. **Register route configurations** for type safety
4. **Extract query parameters** properly (handle array vs string)
5. **Return validation errors immediately** - If `validateDashboardAccess()` returns an error, return it right away
6. **Use appropriate translation functions** (server vs client)
7. **Keep server components async** when using `getTranslations`
8. **Use `satisfies GetServerSideProps`** for type safety in `getServerSideProps`
9. **Type props explicitly** - Use `as PageProps` when returning props to ensure type safety

## Examples

- **Server Component**: [`src/app/(dashboard)/[workspaceId]/[homeSlug]/documents/page.tsx`](<../src/app/(dashboard)/[workspaceId]/[homeSlug]/documents/page.tsx>)
- **Hybrid Pattern (Server + Client)**:
  - Server wrapper: [`src/app/(dashboard)/[workspaceId]/[homeSlug]/documents/upload/page.tsx`](<../src/app/(dashboard)/[workspaceId]/[homeSlug]/documents/upload/page.tsx>)
  - Client form: [`src/app/(dashboard)/[workspaceId]/[homeSlug]/documents/upload/upload-form.tsx`](<../src/app/(dashboard)/[workspaceId]/[homeSlug]/documents/upload/upload-form.tsx>)
- **Validation Function**: [`src/app/(dashboard)/validation.ts`](<../src/app/(dashboard)/validation.ts>)
