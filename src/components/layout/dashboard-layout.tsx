import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";

interface DashboardLayoutProps {
  workspaceId: string;
  homeSlug: string;
  children: React.ReactNode;
}

export default function DashboardLayout({
  children,
  workspaceId,
  homeSlug,
}: DashboardLayoutProps) {
  return (
    <div className="flex h-screen">
      <Sidebar workspaceId={workspaceId} homeSlug={homeSlug} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto bg-background p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
