import type { GetServerSideProps } from "next";

import { auth } from "@/lib/auth";
import { operationErrorToProps } from "@/temporal/utils";
import { getRoute, type RouteConfigEntry } from "@/routes";
import { listWorkspacesOp } from "@/features/workspace/operations";
import { listHomesOp } from "@/features/home/operations";
import type { DashboardParams, DashboardValidationResult } from "./validation";
import NoWorkspace from "./no-workspace";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/": RouteConfigEntry<{
      query?: never;
      params?: never;
    }>;
  }
}

interface DashboardPageProps {
  user: DashboardValidationResult["user"] | null;
  error: {
    status: number;
    message: string;
  } | null;
}

// User hits this page when they navigate to `/`.
// To make it easier for them, we want to redirect them to their default workspace and home.
// E.g. `/` -> `/workspaceId/homeSlug/...`
// But this can be done only if:
// - User is logged in
// - User belongs to at least one workspace
// - User has at least one home
// If any of these conditions are NOT met, we redirect to the appropriate page.
export const getServerSideProps = (async (context) => {
  // 1. If user is NOT logged in, we redirect to login page.
  //
  // NOTE: This is different from nested pages, e.g. `/workspaceId/homeSlug/...`,
  //       where we return a 404 error when user is NOT logged in.
  //       On nested pages, no matter what workspace/home IDs are in the path, the user
  //       is not logged in, so they can't access them, so we act like they don't exist.
  //
  //       This way, users can differentiate between "Oh, I've entered wrong URL" and
  //       "Oh, I'm not logged in" states.
  const session = await auth();
  if (!session?.user?.id) {
    return {
      redirect: {
        destination: getRoute("/login"),
        permanent: false,
      },
    };
  }

  const user: DashboardValidationResult["user"] = {
    id: session.user.id,
    name: session.user.name ?? null,
    email: session.user.email ?? null,
    image: session.user.image ?? null,
  };

  // 2. Get user's workspaces (sorted by role: OWNER > ADMIN > MEMBER)
  // If there is an error, we render it in the page.
  // NOTE: We do NOT redirect to a generic error page, nor throw an error
  //       to trigger a 500 error. These strategies would cause the page
  //       to redirect.
  //       Instead, we pass the error to the page component and render it
  //       as if it was a regular UI.
  const workspaceUsersRes = await listWorkspacesOp(session.user.id);
  if (workspaceUsersRes.error) {
    context.res.statusCode = workspaceUsersRes.status ?? 500;
    return {
      props: {
        ...operationErrorToProps(workspaceUsersRes),
        user,
      },
    };
  }
  const workspaces = workspaceUsersRes.data ?? [];

  // If user has no workspaces, we render a fallback page
  // where they can create a new workspace.
  if (!workspaces.length) {
    return {
      props: {
        user,
        error: null,
      },
    };
  }

  // If user DOES belong to at least one workspace, pick the first one
  // and this will be the default workspace.
  // So we know half of the puzzle already, we can potentially redirect user
  // from `/` to `/workspaceId/`.
  // But before we fall back to that, let's try if they have a Home in this workspace.
  // - If they DO have a Home, we redirect to `/workspaceId/homeSlug/...`
  // - If they don't, we redirect to `/workspaceId`
  const defaultWorkspace = workspaces[0];
  const workspaceId = defaultWorkspace.workspace.id;

  // Get homes in this default workspace (sorted by role: OWNER > MEMBER > GUEST)
  // If there is an error, we render it in the page.
  const homeUsersResult = await listHomesOp({
    workspaceId,
    userId: user.id,
  });
  if (homeUsersResult.error) {
    context.res.statusCode = homeUsersResult.status ?? 500;
    return {
      props: {
        ...operationErrorToProps(homeUsersResult),
        user,
      },
    };
  }
  const homeUsers = homeUsersResult.data ?? [];

  // If user has no homes, we send user to `/workspaceId/`
  if (homeUsers.length === 0) {
    return {
      redirect: {
        destination: getRoute("/[workspaceId]", {
          params: { workspaceId: defaultWorkspace.workspace.id },
        }),
        permanent: false,
      },
    };
  }

  // Select first home (highest priority role)
  const defaultHome = homeUsers[0];

  // If we got here, then there is least one home, that the user has access to,
  // so we can redirect to it `/workspaceId/homeSlug/...`
  return {
    redirect: {
      destination: getRoute("/[workspaceId]/[homeSlug]", {
        params: {
          workspaceId,
          homeSlug: defaultHome.home.slug,
        },
      }),
      permanent: false,
    },
  };
}) satisfies GetServerSideProps<DashboardPageProps, Partial<DashboardParams>>

// TODO - If Error is not none, render error
// TODO - If Error is not none, render error
// TODO - Otherwise, no workspace, render no-workspace fallback page
export default async function DashboardPage({ user, error }: DashboardPageProps) {
  if (error) {
    return <ErrorPage error={error} />;
  }

  return <NoWorkspace />;
}


// TODO ERROR RENDERED
// TODO ERROR RENDERED
// TODO ERROR RENDERED

// export const operationErrorToPageAction =(
//   operationResult: OperationResponse<any>
// ) => {
//   // {
//   //   redirect: Redirect;
//   // } | {
//   //     notFound: true;
//   // }
//   if (operationResult.status === 404) {
//     return { notFound: true };
//   } else if (operationResult.status === 401) {
//     return { redirect: { destination: getRoute("/login") } };
//   } else if (operationResult.status === 403) {
//     return { redirect: { destination: getRoute("/forbidden") } };
//   } else if (operationResult.status === 400) {
//     return { redirect: { destination: getRoute("/bad-request") } };
//   } else if (operationResult.status === 500) {
//     return { redirect: { destination: getRoute("/error") } };
//   } else {
//     return { redirect: { destination: operationResult.error ?? "Unknown error" } };
//   }
//   return { redirect: { destination: operationResult.error ?? "Unknown error" } };
// }
