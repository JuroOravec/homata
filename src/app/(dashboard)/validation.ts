import type { GetServerSidePropsContext } from "next";
import type { Session } from "next-auth";
import type { Home, Workspace } from "@prisma/client";

import { auth } from "@/lib/auth";
import { getWorkspaceOp } from "@/features/workspace/operations";
import { getHomeBySlugOp } from "@/features/home/operations";

export interface DashboardParams {
  workspaceId: string;
  homeSlug: string;
}

export type DashboardValidationParamsInput = Partial<DashboardParams> & {
  [key: string]: string | string[] | undefined;
};

export interface DashboardValidationResult {
  workspaceId: string;
  homeSlug: string;
  homeId: string;
  userId: string;
  session: Session;
  params: DashboardParams & {
    [key: string]: string;
  };
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  };
  home: Home;
  workspace: Workspace;
}

export interface DashboardValidationError {
  notFound: true;
}

/**
 * Validates dashboard route access for server-side props.
 *
 * This function extracts common validation logic used across all dashboard pages:
 * - Validates user session
 * - Validates route parameters (workspaceId, homeSlug)
 * - Validates workspace access
 * - Validates home access
 *
 * @param context - Next.js GetServerSidePropsContext containing params
 * @returns Either an error object (to return immediately) or a result object with validated data
 *
 * @example
 * ```typescript
 * export const getServerSideProps = (async (context) => {
 *   const validation = await validateDashboardAccess(context);
 *   if (validation.error) {
 *     return validation.error;
 *   }
 *
 *   const { session, params, home, workspace } = validation.result;
 *   // Continue with data fetching...
 * });
 * ```
 */
export async function validateDashboardAccess(
  context: GetServerSidePropsContext<DashboardValidationParamsInput>
): Promise<
  | { error: DashboardValidationError; result?: never }
  | { error?: never; result: DashboardValidationResult }
> {
  // 1. Validate session
  const session = await auth();
  if (!session?.user?.id) {
    return { error: { notFound: true } };
  }

  const user: DashboardValidationResult["user"] = {
    id: session.user.id,
    name: session.user.name ?? null,
    email: session.user.email ?? null,
    image: session.user.image ?? null,
  };

  // 2. Extract and validate route parameters
  const { workspaceId, homeSlug } = context.params || {};
  if (!workspaceId || !homeSlug) {
    return { error: { notFound: true } };
  }

  // TODO - HANDLE OP PROPERLY IN GET_SERVER_SIDE_PROPS AND CONVERT TO PROPS
  // TODO - HANDLE OP PROPERLY IN GET_SERVER_SIDE_PROPS AND CONVERT TO PROPS
  // TODO - HANDLE OP PROPERLY IN GET_SERVER_SIDE_PROPS AND CONVERT TO PROPS

  // 3. Validate workspace access
  const workspaceResult = await getWorkspaceOp({
    workspaceId,
    userId: session.user.id,
  });
  if (workspaceResult.error) {
    return { error: { notFound: true } };
  }
  const workspace = workspaceResult.data!;

  // TODO - HANDLE OP PROPERLY IN GET_SERVER_SIDE_PROPS AND CONVERT TO PROPS
  // TODO - HANDLE OP PROPERLY IN GET_SERVER_SIDE_PROPS AND CONVERT TO PROPS
  // TODO - HANDLE OP PROPERLY IN GET_SERVER_SIDE_PROPS AND CONVERT TO PROPS

  // 4. Validate home access
  const homeResult = await getHomeBySlugOp({
    homeSlug,
    userId: session.user.id,
  });
  if (homeResult.error) {
    return { error: { notFound: true } };
  }
  const home = homeResult.data!;

  // 5. Build params object with all route parameters (for dynamic routes)
  const params: DashboardValidationResult["params"] = {
    workspaceId: workspaceIdStr,
    homeSlug: homeSlugStr,
  };

  // Add any additional params (e.g., id for edit pages)
  if (context.params) {
    for (const [key, value] of Object.entries(context.params)) {
      if (key !== "workspaceId" && key !== "homeSlug" && value) {
        const stringValue = Array.isArray(value) ? value[0] : value;
        if (typeof stringValue === "string") {
          params[key] = stringValue;
        }
      }
    }
  }

  return {
    result: {
      userId: session.user.id,
      workspaceId: workspaceIdStr,
      homeSlug: homeSlugStr,
      homeId: home.id,
      session,
      params,
      home,
      workspace,
      user,
    },
  };
}
