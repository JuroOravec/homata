"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRequest } from "@/routes";

interface AccountFormProps {
  account?: {
    id: string;
    name: string;
    bankName: string;
    accountLast4: string;
    accountType: string;
    currency: string;
    currentBalance: number;
    color: string | null;
    isActive: boolean;
  };
}

const accountTypes = ["CHECKING", "SAVINGS", "INVESTMENT", "LOAN", "MORTGAGE"];
const currencies = ["EUR", "USD", "CZK", "GBP", "CHF"];
const colors = [
  "#6366f1", "#8b5cf6", "#d946ef", "#ec4899", "#f43f5e",
  "#ef4444", "#f97316", "#eab308", "#84cc16", "#22c55e",
  "#14b8a6", "#06b6d4", "#0ea5e9", "#3b82f6", "#64748b",
];

export function AccountForm({ account }: AccountFormProps) {
  const router = useRouter();
  const t = useTranslations("finances");
  const tCommon = useTranslations("common");
  const [loading, setLoading] = useState(false);
  const [selectedColor, setSelectedColor] = useState(account?.color || colors[0]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      bankName: formData.get("bankName") as string,
      accountLast4: formData.get("accountLast4") as string,
      accountType: formData.get("accountType") as string,
      currency: formData.get("currency") as string,
      currentBalance: parseFloat(formData.get("currentBalance") as string),
      color: selectedColor,
      isActive: formData.get("isActive") === "on",
    };

    // TODO - USE tRPC instead.
    try {
      const request = account
        ? getRequest("/api/finances/accounts/[id]", {
          params: { id: account.id },
          method: "PUT",
          body: data,
          headers: { "Content-Type": "application/json" },
        })
        : getRequest("/api/finances/accounts", {
          method: "POST",
          body: data,
          headers: { "Content-Type": "application/json" },
        });

      const res = await fetch(request);

      if (!res.ok) {
        throw new Error("Failed to save");
      }

      toast.success(account ? t("accountUpdated") : t("accountCreated"));
      router.push("/finances/accounts");
      router.refresh();
    } catch {
      toast.error(t("failedToSaveAccount"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>
          {account ? t("editAccount") : t("addAccount")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">{t("accountName")}</Label>
              <Input
                name="name"
                defaultValue={account?.name}
                placeholder="Main Checking"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bankName">{t("bankName")}</Label>
              <Input
                name="bankName"
                defaultValue={account?.bankName}
                placeholder="Tatra Banka"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="accountLast4">{t("lastFourDigits")}</Label>
              <Input
                name="accountLast4"
                defaultValue={account?.accountLast4}
                placeholder="1234"
                maxLength={4}
                pattern="[0-9]{4}"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="accountType">{t("accountType")}</Label>
              <Select name="accountType" defaultValue={account?.accountType || "CHECKING"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {accountTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {t(`types.${type.toLowerCase()}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="currentBalance">{t("balance")}</Label>
              <Input
                name="currentBalance"
                type="number"
                step="0.01"
                defaultValue={account?.currentBalance || 0}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency">{t("currency")}</Label>
              <Select name="currency" defaultValue={account?.currency || "EUR"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {currencies.map((currency) => (
                    <SelectItem key={currency} value={currency}>
                      {currency}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{tCommon("color")}</Label>
            <div className="flex flex-wrap gap-2">
              {colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`h-8 w-8 rounded-full border-2 transition-transform ${selectedColor === color
                      ? "border-foreground scale-110"
                      : "border-transparent"
                    }`}
                  style={{ backgroundColor: color }}
                  onClick={() => setSelectedColor(color)}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={account?.isActive ?? true}
              className="h-4 w-4"
            />
            <Label htmlFor="isActive">{t("activeAccount")}</Label>
          </div>

          <div className="flex gap-4 pt-4">
            <Button type="submit" disabled={loading}>
              {loading ? "..." : tCommon("save")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              {tCommon("cancel")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
