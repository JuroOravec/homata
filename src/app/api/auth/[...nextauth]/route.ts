import { handlers } from "@/lib/auth";
import { type RouteConfigEntry } from "@/routes";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/api/auth/[...nextauth]": RouteConfigEntry<{
      query?: never;
      params: { catchAll: string[] };
    }>;
  }
}

export const { GET, POST } = handlers;
