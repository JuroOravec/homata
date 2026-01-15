import type { GetServerSideProps } from "next";

import { validateDashboardAccess } from "@/app/(dashboard)/validation";
import { type RouteConfigEntry } from "@/routes";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { AccountForm } from "../account-form";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/finances/accounts/new": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string; homeSlug: string };
    }>;
  }
}

interface NewAccountPageProps {
  workspaceId: string;
  homeSlug: string;
}

// See https://nextjs.org/docs/pages/api-reference/functions/get-server-side-props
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
    } as NewAccountPageProps
  }
}) satisfies GetServerSideProps<NewAccountPageProps, { workspaceId?: string; homeSlug?: string }>

export default function NewAccountPage({
  workspaceId,
  homeSlug,
}: NewAccountPageProps) {
  return (
    <DashboardLayout workspaceId={workspaceId} homeSlug={homeSlug}>
      <AccountForm />
    </DashboardLayout>
  );
}
