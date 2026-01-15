import { Wrench } from "lucide-react";
import type { GetServerSideProps } from "next";
import { getTranslations } from "next-intl/server";

import { type RouteConfigEntry } from "@/routes";
import { type DashboardParams, validateDashboardAccess } from "@/app/(dashboard)/validation";
import { Card, CardContent } from "@/components/ui/card";
import DashboardLayout from "@/components/layout/dashboard-layout";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/repairs": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string; homeSlug: string };
    }>;
  }
}

interface RepairsPageProps {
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
}) satisfies GetServerSideProps<RepairsPageProps, Partial<DashboardParams>>

export default async function RepairsPage({ workspaceId, homeSlug }: RepairsPageProps) {
  const t = await getTranslations("repairs");

  return (
    <DashboardLayout workspaceId={workspaceId} homeSlug={homeSlug}>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Wrench className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              Repairs tracking coming soon...
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Track home repairs, costs, and coordinate with contractors
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
