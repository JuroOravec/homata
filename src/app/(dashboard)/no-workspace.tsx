"use client";
import { redirect } from "next/navigation";
import { useTranslations } from "next-intl";

import { auth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Fallback page when user has no workspaces
 * Allows user to create a new private workspace and default home
 */
interface NoWorkspaceProps { }

export default function NoWorkspace(_props: NoWorkspaceProps) {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");

  // TODO - REPLACE WITH A MUTATION????
  // TODO - REPLACE WITH A MUTATION????

  async function createWorkspace() {
    "use server";

    const session = await auth();
    if (!session?.user?.id) {
      return;
    }

    // Create a default workspace and home for the user
    // This uses the same logic as registration
    // Note: In a real implementation, you might want to prompt for workspace name
    const firstName = session.user.name?.split(" ")[0] || session.user.email?.split("@")[0] || "User";

    // We need to get the user's password hash, but we don't have it here
    // For now, we'll need to create a workflow/activity to handle this
    // For simplicity, let's redirect to a page that handles this properly
    // This is a placeholder - in production, you'd want a proper form
    redirect("/");
  }

  return (
    <div className="flex h-screen items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t("noWorkspacesTitle")}</CardTitle>
          <CardDescription>{t("noWorkspacesDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createWorkspace}>
            <Button type="submit" className="w-full">
              {t("createWorkspace")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
