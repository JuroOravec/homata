"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FileText,
  Wallet,
  CreditCard,
  CheckSquare,
  Wrench,
  Package,
  Building,
  Users,
  Bell,
  Settings,
  Home,
} from "lucide-react";

const navItems = [
  { href: "/", icon: LayoutDashboard, labelKey: "dashboard" },
  { href: "/documents", icon: FileText, labelKey: "documents" },
  { href: "/finances/accounts", icon: Wallet, labelKey: "bankAccounts" },
  { href: "/finances/cards", icon: CreditCard, labelKey: "cards" },
  { href: "/tasks", icon: CheckSquare, labelKey: "tasks" },
  { href: "/repairs", icon: Wrench, labelKey: "repairs" },
  { href: "/inventory", icon: Package, labelKey: "inventory" },
  { href: "/properties", icon: Building, labelKey: "properties" },
  { href: "/persons", icon: Users, labelKey: "persons" },
  { href: "/reminders", icon: Bell, labelKey: "reminders" },
  { href: "/settings", icon: Settings, labelKey: "settings" },
];

export function Sidebar() {
  const pathname = usePathname();
  const t = useTranslations("nav");

  return (
    <aside className="flex h-full w-64 flex-col border-r bg-card">
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <Home className="h-6 w-6 text-primary" />
        <span className="text-xl font-bold">Homata</span>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              {t(item.labelKey)}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
