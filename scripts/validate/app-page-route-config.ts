#!/usr/bin/env tsx
/**
 * Validates that each page.tsx file in src/app contains a RouteConfig declaration
 * that matches the file's path relative to src/app (skipping parenthesized directories).
 */

import { readFileSync, statSync } from "fs";
import { join, relative, sep } from "path";
import { glob } from "glob";

const APP_DIR = join(process.cwd(), "src", "app");

interface ValidationError {
  file: string;
  message: string;
}

const errors: ValidationError[] = [];

/**
 * Convert file path to route path (skipping parenthesized directories)
 * Example: src/app/(auth)/login/page.tsx -> /login
 * Example: src/app/(dashboard)/[workspaceId]/[homeSlug]/documents/upload/page.tsx -> /[workspaceId]/[homeSlug]/documents/upload
 */
function pathToRoute(filePath: string): string {
  const relativePath = relative(APP_DIR, filePath);
  const parts = relativePath.split(sep);

  // Remove 'page.tsx' at the end
  const withoutPage = parts.slice(0, -1);

  // Filter out parenthesized directories (e.g., (auth), (dashboard))
  const routeParts = withoutPage.filter(
    (part) => !part.startsWith("(") || !part.endsWith(")")
  );

  // Join with '/' and ensure leading slash
  const route = "/" + routeParts.join("/");
  return route;
}

// `declare module "@/routes" {...}` block
const DECLARE_MODULE_SIMPLE_REGEX = /declare\s+module\s+["']@\/routes["']/;
const DECLARE_MODULE_REGEX =
  /declare\s+module\s+["']@\/routes["']\s*\{[\s\S]*?interface\s+RouteConfig\s*\{([\s\S]*?)\}[\s\S]*?\}/;

// RouteConfig keys (e.g., "/login": RouteConfigEntry<...>)
const ROUTE_KEY_REGEX = /["']([^"']+)["']\s*:/g;

/** Extract route keys from RouteConfig declaration */
function extractRouteKeys(content: string): string[] {
  const routeKeys: string[] = [];

  // Find declare module "@/routes" block
  const match = content.match(DECLARE_MODULE_REGEX);

  if (!match) {
    return routeKeys;
  }

  const routeConfigContent = match[1];

  // Extract route keys (e.g., "/login": RouteConfigEntry<...>)
  let routeMatch;

  while ((routeMatch = ROUTE_KEY_REGEX.exec(routeConfigContent)) !== null) {
    routeKeys.push(routeMatch[1]);
  }

  return routeKeys;
}

/** Find all `page.tsx` files using glob */
async function findPageFiles(dir: string): Promise<string[]> {
  const pattern = join(dir, "**", "page.tsx");
  return await glob(pattern);
}

/** Validate a single page.tsx file */
function validateFile(filePath: string): ValidationError | null {
  const content = readFileSync(filePath, "utf-8");

  // Check if RouteConfig declaration exists
  if (!DECLARE_MODULE_SIMPLE_REGEX.test(content)) {
    return {
      file: relative(process.cwd(), filePath),
      message:
        "Missing RouteConfig declaration. Each page.tsx must declare module '@/routes' with RouteConfig interface.",
    };
  }

  // Extract route keys from declaration
  const routeKeys = extractRouteKeys(content);

  if (routeKeys.length === 0) {
    return {
      file: relative(process.cwd(), filePath),
      message: "RouteConfig declaration found but no route keys detected.",
    };
  }

  // Compute expected route path
  const expectedRoute = pathToRoute(filePath);

  // Check if any route key matches the expected path
  if (!routeKeys.includes(expectedRoute)) {
    return {
      file: relative(process.cwd(), filePath),
      message: `RouteConfig key mismatch. Expected "${expectedRoute}" but found: ${routeKeys
        .map((k) => `"${k}"`)
        .join(", ")}`,
    };
  }

  return null;
}

async function main() {
  if (!statSync(APP_DIR).isDirectory()) {
    console.error(`Error: ${APP_DIR} does not exist`);
    process.exit(1);
  }

  const pageFiles = await findPageFiles(APP_DIR);

  if (pageFiles.length === 0) {
    console.log("No page.tsx files found in src/app");
    process.exit(0);
  }

  for (const filePath of pageFiles) {
    const error = validateFile(filePath);
    if (error) {
      errors.push(error);
    }
  }

  if (errors.length > 0) {
    console.error("\n❌ RouteConfig validation failed:\n");
    for (const error of errors) {
      console.error(`  ${error.file}`);
      console.error(`    ${error.message}\n`);
    }
    process.exit(1);
  }

  console.log(
    `✅ RouteConfig validation passed (${pageFiles.length} files checked)`
  );
  process.exit(0);
}

main();
