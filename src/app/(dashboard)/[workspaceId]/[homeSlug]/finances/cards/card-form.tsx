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

interface BankAccount {
  id: string;
  name: string;
  bankName: string;
}

interface CardFormProps {
  card?: {
    id: string;
    name: string;
    cardLast4: string;
    cardType: string;
    expiryMonth: number;
    expiryYear: number;
    bankAccountId: string;
    isActive: boolean;
  };
  bankAccounts: BankAccount[];
}

const cardTypes = ["DEBIT", "CREDIT"];

// Generate years from current year to 10 years in the future
const currentYear = new Date().getFullYear();
const years = Array.from({ length: 11 }, (_, i) => currentYear + i);
const months = Array.from({ length: 12 }, (_, i) => i + 1);

export function CardForm({ card, bankAccounts }: CardFormProps) {
  const router = useRouter();
  const t = useTranslations("finances");
  const tCommon = useTranslations("common");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      cardLast4: formData.get("cardLast4") as string,
      cardType: formData.get("cardType") as string,
      expiryMonth: parseInt(formData.get("expiryMonth") as string),
      expiryYear: parseInt(formData.get("expiryYear") as string),
      bankAccountId: formData.get("bankAccountId") as string,
      isActive: formData.get("isActive") === "on",
    };

    // TODO - USE tRPC instead.
    try {
      const request = card
        ? getRequest("/[workspaceId]/[homeSlug]/api/finances/cards/[id]", {
          params: { workspaceId, homeSlug, id: card.id },
          method: "PUT",
          body: data,
          headers: { "Content-Type": "application/json" },
        })
        : getRequest("/[workspaceId]/[homeSlug]/api/finances/cards", {
          params: { workspaceId, homeSlug },
          method: "POST",
          body: data,
          headers: { "Content-Type": "application/json" },
        });

      const res = await fetch(request);
      if (!res.ok) {
        throw new Error("Failed to save");
      }

      toast.success(card ? t("cardUpdated") : t("cardCreated"));
      router.push("/finances/cards");
      router.refresh();
    } catch {
      toast.error(t("failedToSaveCard"));
    } finally {
      setLoading(false);
    }
  }

  if (bankAccounts.length === 0) {
    return (
      <Card className="max-w-2xl">
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground mb-4">
            {t("createBankAccountFirst")}
          </p>
          <Button onClick={() => router.push("/finances/accounts/new")}>
            {t("createBankAccount")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>{card ? t("editCard") : t("addCard")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">{t("cardName")}</Label>
              <Input
                name="name"
                defaultValue={card?.name}
                placeholder="Visa Gold"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bankAccountId">{t("bankAccount")}</Label>
              <Select
                name="bankAccountId"
                defaultValue={card?.bankAccountId || bankAccounts[0]?.id}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      {account.name} ({account.bankName})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cardLast4">{t("lastFourDigits")}</Label>
              <Input
                name="cardLast4"
                defaultValue={card?.cardLast4}
                placeholder="1234"
                maxLength={4}
                pattern="[0-9]{4}"
                required
              />
              <p className="text-xs text-muted-foreground">
                {t("securityNote")}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cardType">{t("cardType")}</Label>
              <Select name="cardType" defaultValue={card?.cardType || "DEBIT"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {cardTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {t(`cardTypes.${type.toLowerCase()}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t("expiryDate")}</Label>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                name="expiryMonth"
                defaultValue={String(card?.expiryMonth || new Date().getMonth() + 1)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={tCommon("month")} />
                </SelectTrigger>
                <SelectContent>
                  {months.map((month) => (
                    <SelectItem key={month} value={String(month)}>
                      {String(month).padStart(2, "0")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                name="expiryYear"
                defaultValue={String(card?.expiryYear || currentYear)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={tCommon("year")} />
                </SelectTrigger>
                <SelectContent>
                  {years.map((year) => (
                    <SelectItem key={year} value={String(year)}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={card?.isActive ?? true}
              className="h-4 w-4"
            />
            <Label htmlFor="isActive">{t("activeCard")}</Label>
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
