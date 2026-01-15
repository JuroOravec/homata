import { redirect, notFound } from "next/navigation";

import { auth } from "@/lib/auth";
import { getRoute, type RouteConfigEntry } from "@/routes";
import { listHomesOp } from "@/features/home/operations";
import { getWorkspaceOp } from "@/features/workspace/operations";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string };
    }>;
  }
}

interface WorkspacePageProps {
  params: Promise<{ workspaceId: string }>;
}

/**
 * Workspace route handler - redirects to default home in the workspace
 */
export default async function WorkspacePage({ params }: WorkspacePageProps) {
  const session = await auth();
  const { workspaceId } = await params;

  if (!session?.user?.id) {
    redirect(getRoute("/login"));
  }

  // TODO - HANDLE OP PROPERLY IN GET_SERVER_SIDE_PROPS AND CONVERT TO PROPS
  // TODO - HANDLE OP PROPERLY IN GET_SERVER_SIDE_PROPS AND CONVERT TO PROPS
  // TODO - HANDLE OP PROPERLY IN GET_SERVER_SIDE_PROPS AND CONVERT TO PROPS

  // Validate workspace exists and user has access
  const workspaceResult = await getWorkspaceOp({
    workspaceId,
    userId: session.user.id,
  });
  if (workspaceResult.error || !workspaceResult.data) {
    // Workspace doesn't exist or user doesn't have access
    notFound();
  }

  // Get homes in this workspace (sorted by role: OWNER > MEMBER > GUEST)
  const homeUsersResult = await listHomesOp({
    workspaceId,
    userId: session.user.id,
  });
  if (homeUsersResult.error || !homeUsersResult.data) {
    // Error getting homes - redirect to fallback page
    redirect(`/${workspaceId}/no-homes`);
  }

  const homeUsers = homeUsersResult.data;
  if (homeUsers.length === 0) {
    // No homes - redirect to fallback page
    redirect(`/${workspaceId}/no-homes`);
  }

  // Select first home (highest priority role)
  const firstHome = homeUsers[0].home;

  // Redirect to workspace/home dashboard
  redirect(`/${workspaceId}/${firstHome.slug}`);
}
