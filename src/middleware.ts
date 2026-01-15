import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import {
  isDashboardRoute,
  isDashboardRoutePrefix,
} from "@/app/(dashboard)/dashboard-routes";
import { getDefaultWorkspaceHome } from "@/app/(dashboard)/workspace-home";

export default auth(async (req) => {
  const isLoggedIn = !!req.auth;
  const isOnLoginPage = req.nextUrl.pathname.startsWith("/login");
  const isOnRegisterPage = req.nextUrl.pathname.startsWith("/register");
  const isAuthPage = isOnLoginPage || isOnRegisterPage;
  const isApiRoute = req.nextUrl.pathname.startsWith("/api");
  const pathname = req.nextUrl.pathname;

  // Allow API routes to handle their own auth
  if (isApiRoute) {
    return NextResponse.next();
  }

  // Redirect logged-in users away from auth pages
  if (isAuthPage && isLoggedIn) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // Redirect unauthenticated users to login
  if (!isAuthPage && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Handle legacy dashboard URLs (e.g., /finances/cards)
  // Skip if path already has workspace/home structure (e.g., /workspaceId/homeSlug/...)
  if (isLoggedIn && !isAuthPage && !isApiRoute) {
    // Check if path matches pattern: /workspaceId/homeSlug/...
    // This regex matches paths that start with two segments (workspace and home)
    const hasWorkspaceHome = /^\/[^/]+\/[^/]+/.test(pathname);

    if (!hasWorkspaceHome) {
      // Check if this is a legacy dashboard route
      // First, quick check by prefix
      if (isDashboardRoutePrefix(pathname)) {
        // Then, full route check
        if (isDashboardRoute(pathname)) {
          // Get user's default workspace and home
          const { workspaceId, homeSlug } = await getDefaultWorkspaceHome(
            req.auth?.user?.id || ""
          );

          if (workspaceId && homeSlug) {
            // Redirect to new structure
            return NextResponse.redirect(
              new URL(`/${workspaceId}/${homeSlug}${pathname}`, req.url)
            );
          }
          // If no workspace/home, let the root route handler deal with it
        }
      }
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
