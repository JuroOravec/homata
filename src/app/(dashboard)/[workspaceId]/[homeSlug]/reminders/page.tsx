import { Bell } from "lucide-react";
import type { GetServerSideProps } from "next";
import { getTranslations } from "next-intl/server";

import { type RouteConfigEntry } from "@/routes";
import { type DashboardParams, validateDashboardAccess } from "@/app/(dashboard)/validation";
import { Card, CardContent } from "@/components/ui/card";
import DashboardLayout from "@/components/layout/dashboard-layout";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/reminders": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string; homeSlug: string };
    }>;
  }
}

interface RemindersPageProps {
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
}) satisfies GetServerSideProps<RemindersPageProps, Partial<DashboardParams>>

export default async function RemindersPage({ workspaceId, homeSlug }: RemindersPageProps) {
  const t = await getTranslations("reminders");

  return (
    <DashboardLayout workspaceId={workspaceId} homeSlug={homeSlug}>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Bell className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              Reminders system coming soon...
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Get notified about payments, expiries, and important dates
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
