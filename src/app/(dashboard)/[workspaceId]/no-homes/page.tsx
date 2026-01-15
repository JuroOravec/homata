import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { auth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getRoute, type RouteConfigEntry } from "@/routes";

// TODO - DELETE THIS FILE. INSTEAD HANDLE "NO HOME" CASE IN DASHBOARD PAGE.
// TODO - DELETE THIS FILE. INSTEAD HANDLE "NO HOME" CASE IN DASHBOARD PAGE.
// TODO - DELETE THIS FILE. INSTEAD HANDLE "NO HOME" CASE IN DASHBOARD PAGE.

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/no-homes": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string };
    }>;
  }
}

interface NoHomesPageProps {
  params: Promise<{ workspaceId: string }>;
}

/**
 * Fallback page when workspace has no homes
 * Allows user to create a new home
 */
export default async function NoHomesPage({ params }: NoHomesPageProps) {
  const session = await auth();
  const { workspaceId } = await params;
  const t = await getTranslations("dashboard");
  const tCommon = await getTranslations("common");

  if (!session?.user?.id) {
    redirect("/login");
  }

  // Redirect to home creation page (to be implemented)
  // For now, just show a message
  const createHomeRoute = getRoute("/[workspaceId]/[homeSlug]/settings", {
    params: { workspaceId, homeSlug: "new" }, // Placeholder
  });

  return (
    <div className="flex h-screen items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t("noHomesTitle")}</CardTitle>
          <CardDescription>{t("noHomesDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <a href={createHomeRoute}>{t("createHome")}</a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

