import type { GetServerSideProps } from "next";
import { Plus, Pencil } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import type { BankAccount, BankCard } from "@prisma/client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { getRoute, type RouteConfigEntry } from "@/routes";
import { validateDashboardAccess } from "@/app/(dashboard)/validation";
import { DeleteAccountButton } from "./delete-button";
import DashboardLayout from "@/components/layout/dashboard-layout";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/finances/accounts": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string; homeSlug: string };
    }>;
  }
}

interface AccountsPageProps {
  workspaceId: string;
  homeSlug: string;
  accounts: (BankAccount & { cards: BankCard[] })[];
}

// See https://nextjs.org/docs/pages/api-reference/functions/get-server-side-props
export const getServerSideProps = (async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  const { params, home } = validation.result;
  const { workspaceId, homeSlug } = params;

  const accounts = await prisma.bankAccount.findMany({
    where: { homeId: home.id },
    include: {
      cards: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return {
    props: {
      workspaceId,
      homeSlug,
      accounts,
    }
  }
}) satisfies GetServerSideProps<AccountsPageProps, { workspaceId?: string; homeSlug?: string }>

export default async function AccountsPage({
  workspaceId,
  homeSlug,
  accounts,
}: AccountsPageProps) {
  const t = await getTranslations("finances");
  const tCommon = await getTranslations("common");

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat("sk-SK", {
      style: "currency",
      currency,
    }).format(amount);
  };

  // Calculate totals per currency
  const totals = accounts.reduce((acc, account) => {
    if (account.isActive) {
      const currency = account.currency;
      const balance = Number(account.currentBalance);
      acc[currency] = (acc[currency] || 0) + balance;
    }
    return acc;
  }, {} as Record<string, number>);

  const newAccountRoute = getRoute("/[workspaceId]/[homeSlug]/finances/accounts/new", {
    params: { workspaceId, homeSlug },
  });

  return (
    <DashboardLayout workspaceId={workspaceId} homeSlug={homeSlug}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{t("bankAccounts")}</h1>
            <div className="flex gap-4 mt-1">
              {Object.entries(totals).map(([currency, total]) => (
                <span key={currency} className="text-muted-foreground">
                  {tCommon("total")} ({currency}): <strong>{formatCurrency(total, currency)}</strong>
                </span>
              ))}
            </div>
          </div>
          <Button asChild>
            <Link href={newAccountRoute}>
              <Plus className="mr-2 h-4 w-4" />
              {t("addAccount")}
            </Link>
          </Button>
        </div>

        {accounts.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground mb-4">{t("noBankAccountsYet")}</p>
              <Button asChild>
                <Link href={newAccountRoute}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t("addAccount")}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {accounts.map((account) => (
              <Card key={account.id} className={!account.isActive ? "opacity-60" : ""}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className="h-12 w-12 rounded-full flex items-center justify-center text-white font-medium"
                        style={{ backgroundColor: account.color || "#6366f1" }}
                      >
                        {account.bankName.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <CardTitle className="text-lg">{account.name}</CardTitle>
                        <p className="text-sm text-muted-foreground">
                          {account.bankName}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" asChild>
                        <Link href={getRoute("/[workspaceId]/[homeSlug]/finances/accounts/[id]/edit", {
                          params: { workspaceId, homeSlug, id: account.id },
                        })}>
                          <Pencil className="h-4 w-4" />
                        </Link>
                      </Button>
                      <DeleteAccountButton accountId={account.id} accountName={account.name} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        ****{account.accountLast4}
                      </span>
                      <Badge variant={account.isActive ? "default" : "secondary"}>
                        {t(`types.${account.accountType.toLowerCase()}` as any)}
                      </Badge>
                    </div>
                    <div className="text-2xl font-bold">
                      {formatCurrency(Number(account.currentBalance), account.currency)}
                    </div>
                    {account.cards.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {t("cardsLinked", { count: account.cards.length })}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
