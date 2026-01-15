import type { GetServerSideProps } from "next";
import type { BankAccount } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { type RouteConfigEntry } from "@/routes";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { validateDashboardAccess } from "@/app/(dashboard)/validation";
import { AccountForm } from "../../account-form";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/finances/accounts/[id]/edit": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string; homeSlug: string; id: string };
    }>;
  }
}

interface EditAccountPageProps {
  workspaceId: string;
  homeSlug: string;
  account: BankAccount;
}

// See https://nextjs.org/docs/pages/api-reference/functions/get-server-side-props
export const getServerSideProps = (async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  const { params, home } = validation.result;
  const { workspaceId, homeSlug, id } = params;

  if (!id) {
    return { notFound: true };
  }

  const account = await prisma.bankAccount.findFirst({
    where: {
      id,
      homeId: home.id,
    },
  });

  if (!account) {
    return { notFound: true };
  }

  return {
    props: {
      workspaceId,
      homeSlug,
      account,
    } as EditAccountPageProps
  }
}) satisfies GetServerSideProps<EditAccountPageProps, { workspaceId?: string; homeSlug?: string; id?: string }>

export default async function EditAccountPage({
  account,
  workspaceId,
  homeSlug,
}: EditAccountPageProps) {
  return (
    <DashboardLayout workspaceId={workspaceId} homeSlug={homeSlug}>
      <AccountForm
        account={{
          id: account.id,
          name: account.name,
          bankName: account.bankName,
          accountLast4: account.accountLast4,
          accountType: account.accountType,
          currency: account.currency,
          currentBalance: Number(account.currentBalance),
          color: account.color,
          isActive: account.isActive,
        }}
      />
    </DashboardLayout>
  );
}
