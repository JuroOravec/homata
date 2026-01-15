import { Wallet, Bell, CheckSquare, Wrench } from "lucide-react";
import type { GetServerSideProps } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { prisma } from "@/lib/prisma";
import { getRoute, type RouteConfigEntry } from "@/routes";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { type DashboardParams, type DashboardValidationResult, validateDashboardAccess } from "../../validation";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]": RouteConfigEntry<{
      query?: never;
      params: { workspaceId: string; homeSlug: string };
    }>;
  }
}

interface DashboardPageProps {
  workspaceId: string;
  homeId: string;
  homeSlug: string;
  user: DashboardValidationResult["user"];
}

// See https://nextjs.org/docs/pages/api-reference/functions/get-server-side-props
export const getServerSideProps = (async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  const { workspaceId, homeSlug, homeId, user } = validation.result;

  return {
    props: {
      workspaceId,
      homeSlug,
      homeId,
      user,
    }
  }
}) satisfies GetServerSideProps<DashboardPageProps, Partial<DashboardParams>>

export default async function DashboardPage({ workspaceId, homeSlug, homeId, user }: DashboardPageProps) {
  const t = await getTranslations("dashboard");
  const tCommon = await getTranslations("common");
  const tFinances = await getTranslations("finances");
  const tTasks = await getTranslations("tasks");
  const tRepairs = await getTranslations("repairs");
  const tReminders = await getTranslations("reminders");

  // Fetch dashboard data
  const [bankAccounts, upcomingReminders, recentTasks, pendingRepairs] = await Promise.all([
    prisma.bankAccount.findMany({
      where: { homeId, isActive: true },
      orderBy: { currentBalance: "desc" },
    }),
    prisma.reminder.findMany({
      where: {
        homeId,
        isCompleted: false,
        dueDate: { gte: new Date() },
      },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
    prisma.task.findMany({
      where: {
        homeId,
        status: { in: ["TODO", "IN_PROGRESS"] },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.repair.findMany({
      where: {
        homeId,
        status: { in: ["PENDING", "SCHEDULED", "IN_PROGRESS"] },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  // Calculate total balance per currency
  const balanceByCurrency = bankAccounts.reduce((acc, account) => {
    const currency = account.currency;
    const balance = Number(account.currentBalance);
    acc[currency] = (acc[currency] || 0) + balance;
    return acc;
  }, {} as Record<string, number>);

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat("sk-SK", {
      style: "currency",
      currency,
    }).format(amount);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("sk-SK", {
      day: "numeric",
      month: "short",
    }).format(date);
  };

  // Build route paths with workspace/home
  const accountsRoute = getRoute("/[workspaceId]/[homeSlug]/finances/accounts", {
    params: { workspaceId, homeSlug },
  });
  const remindersRoute = getRoute("/[workspaceId]/[homeSlug]/reminders", {
    params: { workspaceId, homeSlug },
  });
  const tasksRoute = getRoute("/[workspaceId]/[homeSlug]/tasks", {
    params: { workspaceId, homeSlug },
  });
  const repairsRoute = getRoute("/[workspaceId]/[homeSlug]/repairs", {
    params: { workspaceId, homeSlug },
  });

  return (
    <DashboardLayout workspaceId={workspaceId} homeSlug={homeSlug}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="text-muted-foreground">
            {t("welcome")}, {user.name ?? user.email ?? "Guest"}
          </p>
        </div>

        {/* Total Balance Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Object.entries(balanceByCurrency).map(([currency, total]) => (
            <Card key={currency}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {t("totalBalance")} ({currency})
                </CardTitle>
                <Wallet className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(total, currency)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {bankAccounts.filter((a) => a.currency === currency).length} {tFinances("bankAccounts").toLowerCase()}
                </p>
              </CardContent>
            </Card>
          ))}

          {Object.keys(balanceByCurrency).length === 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t("totalBalance")}</CardTitle>
                <Wallet className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">-</div>
                <p className="text-xs text-muted-foreground">
                  <Link href={accountsRoute} className="text-primary hover:underline">
                    {tFinances("addAccount")}
                  </Link>
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t("upcomingReminders")}</CardTitle>
              <Bell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{upcomingReminders.length}</div>
              <p className="text-xs text-muted-foreground">
                <Link href={remindersRoute} className="text-primary hover:underline">
                  {tCommon("viewAll")}
                </Link>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t("pendingRepairs")}</CardTitle>
              <Wrench className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingRepairs.length}</div>
              <p className="text-xs text-muted-foreground">
                <Link href={repairsRoute} className="text-primary hover:underline">
                  {tCommon("viewAll")}
                </Link>
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Accounts Overview */}
        {bankAccounts.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{tFinances("bankAccounts")}</CardTitle>
                <Link
                  href={accountsRoute}
                  className="text-sm text-primary hover:underline"
                >
                  {tCommon("viewAll")}
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {bankAccounts.slice(0, 5).map((account) => (
                  <div
                    key={account.id}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="h-10 w-10 rounded-full flex items-center justify-center text-white text-sm font-medium"
                        style={{ backgroundColor: account.color || "#6366f1" }}
                      >
                        {account.bankName.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium">{account.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {account.bankName} ****{account.accountLast4}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">
                        {formatCurrency(Number(account.currentBalance), account.currency)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {tFinances(`types.${account.accountType.toLowerCase()}`)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {/* Recent Tasks */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{t("recentTasks")}</CardTitle>
                <Link
                  href={tasksRoute}
                  className="text-sm text-primary hover:underline"
                >
                  {tCommon("viewAll")}
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {recentTasks.length === 0 ? (
                <p className="text-muted-foreground text-sm">{t("noPendingTasks")}</p>
              ) : (
                <div className="space-y-3">
                  {recentTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <CheckSquare className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{task.title}</span>
                      </div>
                      <Badge
                        variant={
                          task.priority === "URGENT"
                            ? "destructive"
                            : task.priority === "HIGH"
                              ? "default"
                              : "secondary"
                        }
                      >
                        {tTasks(`priority.${task.priority.toLowerCase()}`)}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Reminders */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{t("upcomingReminders")}</CardTitle>
                <Link
                  href={remindersRoute}
                  className="text-sm text-primary hover:underline"
                >
                  {tCommon("viewAll")}
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {upcomingReminders.length === 0 ? (
                <p className="text-muted-foreground text-sm">{t("noUpcomingReminders")}</p>
              ) : (
                <div className="space-y-3">
                  {upcomingReminders.map((reminder) => (
                    <div
                      key={reminder.id}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <Bell className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{reminder.title}</span>
                      </div>
                      <Badge variant="outline">
                        {formatDate(reminder.dueDate)}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
