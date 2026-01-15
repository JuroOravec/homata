import type { GetServerSideProps } from "next";
import type { BankAccount } from "@prisma/client";

import { validateDashboardAccess } from "@/app/(dashboard)/validation";
import { prisma } from "@/lib/prisma";
import { type RouteConfigEntry } from "@/routes";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { CardForm } from "../card-form";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/finances/cards/new": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string; homeSlug: string };
    }>;
  }
}

interface NewCardPageProps {
  workspaceId: string;
  homeSlug: string;
  bankAccounts: Pick<BankAccount, "id" | "name" | "bankName">[];
}

// See https://nextjs.org/docs/pages/api-reference/functions/get-server-side-props
export const getServerSideProps = (async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  const { params, home } = validation.result;
  const { workspaceId, homeSlug } = params;

  const bankAccounts = await prisma.bankAccount.findMany({
    where: { homeId: home.id, isActive: true },
    select: { id: true, name: true, bankName: true },
    orderBy: { name: "asc" },
  });

  return {
    props: {
      workspaceId,
      homeSlug,
      bankAccounts,
    } as NewCardPageProps
  }
}) satisfies GetServerSideProps<NewCardPageProps, { workspaceId?: string; homeSlug?: string }>

export default function NewCardPage({
  workspaceId,
  homeSlug,
  bankAccounts,
}: NewCardPageProps) {
  return (
    <DashboardLayout workspaceId={workspaceId} homeSlug={homeSlug}>
      <CardForm bankAccounts={bankAccounts} />
    </DashboardLayout>
  );
}
