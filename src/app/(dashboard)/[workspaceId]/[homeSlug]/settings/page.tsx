import { Settings } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { GetServerSideProps } from "next";

import { type RouteConfigEntry } from "@/routes";
import { DashboardParams, validateDashboardAccess } from "@/app/(dashboard)/validation";
import { Card, CardContent } from "@/components/ui/card";
import DashboardLayout from "@/components/layout/dashboard-layout";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/settings": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string; homeSlug: string };
    }>;
  }
}

interface SettingsPageProps {
  workspaceId: string;
  homeSlug: string;
}

// See https://nextjs.org/docs/pages/api-reference/functions/get-server-side-props
export const getServerSideProps = (async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  const { workspaceId, homeSlug } = validation.result;

  return {
    props: {
      workspaceId,
      homeSlug,
    }
  }
}) satisfies GetServerSideProps<SettingsPageProps, Partial<DashboardParams>>

export default async function SettingsPage({ workspaceId, homeSlug }: SettingsPageProps) {
  const t = await getTranslations("nav");

  return (
    <DashboardLayout workspaceId={workspaceId} homeSlug={homeSlug}>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">{t("settings")}</h1>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Settings className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              Settings coming soon...
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Manage homes, users, and app preferences
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
