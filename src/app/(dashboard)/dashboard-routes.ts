import { readdirSync, statSync, existsSync } from "fs";
import { join } from "path";

/**
 * Dashboard route patterns discovered from the file system
 * Cached after first discovery
 */
let cachedRoutes: Set<string> | null = null;
let cachedRoutePatterns: Array<{ pattern: RegExp; original: string }> | null = null;

/**
 * Convert a Next.js file path to a URL route pattern
 * Examples:
 * - "documents/page.tsx" -> "/documents"
 * - "finances/accounts/[id]/edit/page.tsx" -> "/finances/accounts/[id]/edit"
 * - "page.tsx" -> "/"
 */
function filePathToRoute(filePath: string): string {
  // Remove file extension and "page.tsx"
  let route = filePath
    .replace(/\/page\.tsx$/, "")
    .replace(/\.tsx$/, "")
    .replace(/\.ts$/, "");

  // Convert to URL path
  if (!route || route === ".") {
    return "/";
  }

  return "/" + route;
}

/**
 * Convert a route pattern with [param] to a regex
 * Example: "/finances/accounts/[id]/edit" -> /^\/finances\/accounts\/[^/]+\/edit$/
 */
function routePatternToRegex(pattern: string): RegExp {
  // Escape special regex characters except [ and ]
  let regexPattern = pattern
    .replace(/[.+?^${}()|[\]\\]/g, (char) => {
      if (char === "[" || char === "]") return char;
      return "\\" + char;
    })
    // Replace [param] with [^/]+ (one or more non-slash characters)
    .replace(/\[([^\]]+)\]/g, "[^/]+");

  return new RegExp(`^${regexPattern}$`);
}

/**
 * Discover all dashboard routes by scanning the directory structure
 * This should be called once at server start
 */
function discoverDashboardRoutes(): {
  exactRoutes: Set<string>;
  patternRoutes: Array<{ pattern: RegExp; original: string }>;
} {
  const dashboardDir = join(process.cwd(), "src/app/(dashboard)");
  const exactRoutes = new Set<string>();
  const patternRoutes: Array<{ pattern: RegExp; original: string }> = [];

  function scanDirectory(dir: string, basePath: string = "") {
    if (!existsSync(dir)) {
      return;
    }

    const entries = readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      const relativePath = basePath
        ? `${basePath}/${entry.name}`
        : entry.name;

      if (entry.isDirectory()) {
        // Skip special directories
        if (
          entry.name.startsWith("_") ||
          entry.name.startsWith(".") ||
          entry.name === "node_modules"
        ) {
          continue;
        }

        // Recursively scan subdirectories
        scanDirectory(fullPath, relativePath);
      } else if (entry.name === "page.tsx" || entry.name === "page.ts") {
        // Found a page file
        const route = filePathToRoute(relativePath);
        if (route.includes("[")) {
          // Dynamic route - store as pattern
          patternRoutes.push({
            pattern: routePatternToRegex(route),
            original: route,
          });
        } else {
          // Static route - store as exact match
          exactRoutes.add(route);
        }
      }
    }
  }

  scanDirectory(dashboardDir);

  return { exactRoutes, patternRoutes };
}

/**
 * Get all dashboard routes (cached after first call)
 */
export function getDashboardRoutes(): {
  exactRoutes: Set<string>;
  patternRoutes: Array<{ pattern: RegExp; original: string }>;
} {
  if (cachedRoutes === null || cachedRoutePatterns === null) {
    const { exactRoutes, patternRoutes } = discoverDashboardRoutes();
    cachedRoutes = exactRoutes;
    cachedRoutePatterns = patternRoutes;
  }

  return {
    exactRoutes: cachedRoutes,
    patternRoutes: cachedRoutePatterns,
  };
}

/**
 * Check if a path is a valid dashboard route
 * Handles both exact matches and pattern matches (for dynamic routes)
 */
export function isDashboardRoute(path: string): boolean {
  const { exactRoutes, patternRoutes } = getDashboardRoutes();

  // Check exact match first
  if (exactRoutes.has(path)) {
    return true;
  }

  // Check pattern matches
  for (const { pattern } of patternRoutes) {
    if (pattern.test(path)) {
      return true;
    }
  }

  return false;
}

/**
 * Get the first segment of a path
 * Example: "/finances/cards" -> "finances"
 */
export function getFirstPathSegment(path: string): string | null {
  const segments = path.split("/").filter(Boolean);
  return segments.length > 0 ? segments[0] : null;
}

/**
 * Check if a path starts with a dashboard route prefix
 * This is a quick check before doing full route matching
 */
export function isDashboardRoutePrefix(path: string): boolean {
  const firstSegment = getFirstPathSegment(path);
  if (!firstSegment) {
    return false;
  }

  const { exactRoutes, patternRoutes } = getDashboardRoutes();

  // Check if any route starts with this segment
  for (const route of exactRoutes) {
    if (route.startsWith(`/${firstSegment}`)) {
      return true;
    }
  }

  for (const { original } of patternRoutes) {
    if (original.startsWith(`/${firstSegment}`)) {
      return true;
    }
  }

  return false;
}

