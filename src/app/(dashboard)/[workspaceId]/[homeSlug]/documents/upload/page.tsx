import type { GetServerSideProps } from "next";
import { DocCategory } from "@prisma/client";

import { validateDashboardAccess, type DashboardParams } from "@/app/(dashboard)/validation";
import { type RouteConfigEntry } from "@/routes";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { UploadDocumentForm } from "./upload-doc-form";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/documents/upload": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string; homeSlug: string };
    }>;
  }
}

interface UploadPageProps extends DashboardParams {
  homeId: string;
  categories: DocCategory[];
}

// See https://nextjs.org/docs/pages/api-reference/functions/get-server-side-props
export const getServerSideProps = (async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  const { params, home } = validation.result;
  const { workspaceId, homeSlug } = params;
  const homeId = home.id;

  return {
    props: {
      workspaceId,
      homeSlug,
      homeId,
      categories: Object.values(DocCategory),
    },
  };
}) satisfies GetServerSideProps<UploadPageProps, Partial<DashboardParams>>

export default function UploadPage({
  workspaceId,
  homeSlug,
  homeId,
  categories,
}: UploadPageProps) {
  return (
    <DashboardLayout workspaceId={workspaceId} homeSlug={homeSlug}>
      <UploadDocumentForm
        workspaceId={workspaceId}
        homeSlug={homeSlug}
        homeId={homeId}
        categories={categories}
      />
    </DashboardLayout>
  );
}
