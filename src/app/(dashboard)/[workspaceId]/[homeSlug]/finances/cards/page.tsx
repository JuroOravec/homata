import type { GetServerSideProps } from "next";
import { Plus, Pencil, CreditCard as CardIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import type { BankCard, BankAccount } from "@prisma/client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { prisma } from "@/lib/prisma";
import { getRoute, type RouteConfigEntry } from "@/routes";
import { validateDashboardAccess } from "@/app/(dashboard)/validation";
import { DeleteCardButton } from "./delete-button";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/finances/cards": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string; homeSlug: string };
    }>;
  }
}

interface CardsPageProps {
  workspaceId: string;
  homeSlug: string;
  cards: (BankCard & { bankAccount: BankAccount })[];
}

// See https://nextjs.org/docs/pages/api-reference/functions/get-server-side-props
export const getServerSideProps = (async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  const { params, home } = validation.result;
  const { workspaceId, homeSlug } = params;

  const cards = await prisma.bankCard.findMany({
    where: {
      bankAccount: {
        homeId: home.id,
      },
    },
    include: {
      bankAccount: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return {
    props: {
      workspaceId,
      homeSlug,
      cards,
    },
  }
}) satisfies GetServerSideProps<CardsPageProps, { workspaceId?: string; homeSlug?: string }>

export default async function CardsPage({
  workspaceId,
  homeSlug,
  cards,
}: CardsPageProps) {
  const t = await getTranslations("finances");
  const tCommon = await getTranslations("common");

  const now = new Date();

  const isExpiringSoon = (month: number, year: number) => {
    const expiryDate = new Date(year, month - 1);
    const threeMonthsFromNow = new Date();
    threeMonthsFromNow.setMonth(threeMonthsFromNow.getMonth() + 3);
    return expiryDate <= threeMonthsFromNow;
  };

  const isExpired = (month: number, year: number) => {
    const expiryDate = new Date(year, month);
    return expiryDate < now;
  };

  const newCardRoute = getRoute("/[workspaceId]/[homeSlug]/finances/cards/new", {
    params: { workspaceId, homeSlug },
  });

  return (
    <DashboardLayout workspaceId={workspaceId} homeSlug={homeSlug}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">{t("cards")}</h1>
          <Button asChild>
            <Link href={newCardRoute}>
              <Plus className="mr-2 h-4 w-4" />
              {t("addCard")}
            </Link>
          </Button>
        </div>

        {cards.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground mb-4">{t("noCardsYet")}</p>
              <Button asChild>
                <Link href={newCardRoute}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t("addCard")}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => {
              const expired = isExpired(card.expiryMonth, card.expiryYear);
              const expiringSoon = !expired && isExpiringSoon(card.expiryMonth, card.expiryYear);

              return (
                <Card
                  key={card.id}
                  className={`${!card.isActive || expired ? "opacity-60" : ""}`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center">
                          <CardIcon className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{card.name}</CardTitle>
                          <p className="text-sm text-muted-foreground">
                            {card.bankAccount.bankName}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" asChild>
                          <Link href={getRoute("/[workspaceId]/[homeSlug]/finances/cards/[id]/edit", {
                            params: { workspaceId, homeSlug, id: card.id },
                          })}>
                            <Pencil className="h-4 w-4" />
                          </Link>
                        </Button>
                        <DeleteCardButton cardId={card.id} cardName={card.name} />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-lg">
                          **** **** **** {card.cardLast4}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground">{t("expiryDate")}</p>
                          <p className="font-medium">
                            {String(card.expiryMonth).padStart(2, "0")}/{card.expiryYear}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Badge variant={card.cardType === "CREDIT" ? "default" : "secondary"}>
                            {t(`cardTypes.${card.cardType.toLowerCase()}`)}
                          </Badge>
                          {expired && (
                            <Badge variant="destructive">{t("expired")}</Badge>
                          )}
                          {expiringSoon && (
                            <Badge variant="outline" className="border-orange-500 text-orange-500">
                              {t("expiringSoon")}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {t("linkedTo")}: {card.bankAccount.name}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
