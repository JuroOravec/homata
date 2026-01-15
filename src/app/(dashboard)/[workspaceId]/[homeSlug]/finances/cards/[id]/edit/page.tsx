import type { GetServerSideProps } from "next";
import type { BankCard, BankAccount } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { type RouteConfigEntry } from "@/routes";
import { validateDashboardAccess } from "@/app/(dashboard)/validation";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { CardForm } from "../../card-form";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/finances/cards/[id]/edit": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string; homeSlug: string; id: string };
    }>;
  }
}

interface EditCardPageProps {
  workspaceId: string;
  homeSlug: string;
  card: BankCard;
  bankAccounts: Pick<BankAccount, "id" | "name" | "bankName">[];
}

// See https://nextjs.org/docs/pages/api-reference/functions/get-server-side-props
export const getServerSideProps = (async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  const { params, home } = validation.result;
  const { id } = params;

  if (!id) {
    return { notFound: true };
  }

  const card = await prisma.bankCard.findFirst({
    where: {
      id,
      bankAccount: {
        homeId: home.id,
      },
    },
  });

  if (!card) {
    return { notFound: true };
  }

  const bankAccounts = await prisma.bankAccount.findMany({
    where: { homeId: home.id, isActive: true },
    select: { id: true, name: true, bankName: true },
    orderBy: { name: "asc" },
  });

  return {
    props: {
      card,
      bankAccounts,
    } as EditCardPageProps
  }
}) satisfies GetServerSideProps<EditCardPageProps, { workspaceId?: string; homeSlug?: string; id?: string }>

export default async function EditCardPage({
  workspaceId,
  homeSlug,
  card,
  bankAccounts,
}: EditCardPageProps) {

  return (
    <DashboardLayout workspaceId={workspaceId} homeSlug={homeSlug}>
      <CardForm
        card={{
          id: card.id,
          name: card.name,
          cardLast4: card.cardLast4,
          cardType: card.cardType,
          expiryMonth: card.expiryMonth,
          expiryYear: card.expiryYear,
          bankAccountId: card.bankAccountId,
          isActive: card.isActive,
        }}
        bankAccounts={bankAccounts}
      />
    </DashboardLayout>
  );
}
