"use client";

import { Home } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type RouteConfigEntry } from "@/routes";
import { LoginForm } from "./login-form";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/login": RouteConfigEntry<{
      query?: never;
      params?: never;
    }>;
  }
}

interface LoginPageProps { }

export default function LoginPage(_props: LoginPageProps) {
  const t = useTranslations("auth");
  const tCommon = useTranslations("common");

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="flex items-center gap-2">
              <Home className="h-8 w-8 text-primary" />
              <span className="text-2xl font-bold">{tCommon("appName")}</span>
            </div>
          </div>
          <CardTitle className="text-2xl">{t("login")}</CardTitle>
          <CardDescription>
            {t("noAccount")}{" "}
            <Link href="/register" className="text-primary hover:underline">
              {t("register")}
            </Link>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </div>
  );
}
