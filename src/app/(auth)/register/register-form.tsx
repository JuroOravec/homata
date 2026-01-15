"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc/react";

const FormFields = {
  NAME: "name",
  EMAIL: "email",
  PASSWORD: "password",
  CONFIRM_PASSWORD: "confirmPassword",
} as const;

export function RegisterForm() {
  const router = useRouter();
  const t = useTranslations("auth");

  const [error, setError] = useState<string | null>(null);

  const registerMutation = trpc.auth.register.useMutation({
    onSuccess: () => {
      router.push("/login");
    },
    onError: (err) => {
      // Map server error messages to translation keys
      const errorMessage = err.message;
      if (errorMessage === "User already exists") {
        setError(t("userAlreadyExists"));
      } else if (errorMessage === "Email and password are required") {
        setError(t("emailAndPasswordRequired"));
      } else {
        setError(t("registrationFailed"));
      }
    },
  });

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    // Prevent double submission
    if (registerMutation.isPending) return;

    setError(null);

    const formData = new FormData(e.currentTarget);
    const name = formData.get(FormFields.NAME) as string;
    const email = formData.get(FormFields.EMAIL) as string;
    const password = formData.get(FormFields.PASSWORD) as string;
    const confirmPassword = formData.get(FormFields.CONFIRM_PASSWORD) as string;

    if (password !== confirmPassword) {
      setError(t("passwordsDoNotMatch"));
      return;
    }

    registerMutation.mutate({
      name: name || null,
      email,
      password,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={FormFields.NAME}>{t("name")}</Label>
        <Input
          name={FormFields.NAME}
          type="text"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={FormFields.EMAIL}>{t("email")}</Label>
        <Input
          name={FormFields.EMAIL}
          type="email"
          placeholder="you@example.com"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={FormFields.PASSWORD}>{t("password")}</Label>
        <Input
          name={FormFields.PASSWORD}
          type="password"
          minLength={8}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={FormFields.CONFIRM_PASSWORD}>{t("confirmPassword")}</Label>
        <Input
          name={FormFields.CONFIRM_PASSWORD}
          type="password"
          minLength={8}
          required
        />
      </div>
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
      <Button type="submit" className="w-full" disabled={registerMutation.isPending}>
        {registerMutation.isPending ? "..." : t("register")}
      </Button>
    </form>
  );
}

