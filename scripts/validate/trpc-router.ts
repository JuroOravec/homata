#!/usr/bin/env tsx
/**
 * Validates that all feature routers in src/features directories
 * are properly imported and registered in src/lib/trpc/root.ts
 */

import { readFileSync, statSync } from "fs";
import { join, relative } from "path";
import { glob } from "glob";

const FEATURES_DIR = join(process.cwd(), "src", "features");
const ROOT_TRPC_FILE = join(process.cwd(), "src", "lib", "trpc", "root.ts");

interface ValidationError {
  featureDir: string;
  routerName: string;
  message: string;
}

const errors: ValidationError[] = [];

/**
 * Extract feature directory name from file path
 *
 * Example: src/features/auth/trpc.ts -> auth
 * Example: src/features/financeBankAccounts/trpc.ts -> financeBankAccounts
 */
function extractFeatureDir(filePath: string): string {
  const relativePath = relative(FEATURES_DIR, filePath);
  const parts = relativePath.split("/");
  return parts[0]; // First part is the feature directory name
}

/**
 * Derive router name from feature directory
 *
 * Pattern: <featureDir>Router
 * Example: auth -> authRouter
 * Example: financeBankAccounts -> financeBankAccountsRouter
 */
function deriveRouterName(featureDir: string): string {
  return `${featureDir}Router`;
}

/**
 * Check if import statement exists in root.ts
 */
function hasImport(
  content: string,
  routerName: string,
  featureDir: string
): boolean {
  // Pattern: import { <routerName> } from "@/features/<featureDir>/trpc";
  const importPattern = new RegExp(
    `import\\s+\\{\\s*${routerName}\\s*\\}\\s+from\\s+["']@/features/${featureDir}/trpc["'];?`
  );
  return importPattern.test(content);
}

/**
 * Check if router is registered in appRouter object
 */
function hasRegistration(
  content: string,
  featureDir: string,
  routerName: string
): boolean {
  // Find the appRouter object definition
  const appRouterMatch = content.match(
    // Pattern: export const appRouter = createTRPCRouter({ ... });
    /export\s+const\s+appRouter\s*=\s*createTRPCRouter\s*\(\s*\{([\s\S]*?)\}\s*\)/
  );

  if (!appRouterMatch) {
    return false;
  }

  const routerContent = appRouterMatch[1];

  // Pattern: <featureDir>: <routerName>,
  // Allow for whitespace variations
  const registrationPattern = new RegExp(
    `\\b${featureDir}\\s*:\\s*${routerName}\\s*,?`
  );

  return registrationPattern.test(routerContent);
}

/**
 * Find all trpc.ts files in src/features/
 */
async function findTrpcFiles(dir: string): Promise<string[]> {
  // Pattern: src/features/**/trpc.ts
  const pattern = join(dir, "**", "trpc.ts");
  return await glob(pattern);
}

/**
 * Validate a single feature router
 */
function validateFeatureRouter(filePath: string): ValidationError[] {
  const featureDir = extractFeatureDir(filePath);
  const routerName = deriveRouterName(featureDir);
  const errors: ValidationError[] = [];

  // Read root.ts file
  if (!statSync(ROOT_TRPC_FILE).isFile()) {
    errors.push({
      featureDir,
      routerName,
      message: `Root tRPC file not found: ${ROOT_TRPC_FILE}`,
    });
    return errors;
  }

  const rootContent = readFileSync(ROOT_TRPC_FILE, "utf-8");

  // Check import
  if (!hasImport(rootContent, routerName, featureDir)) {
    errors.push({
      featureDir,
      routerName,
      message: `Missing import: import { ${routerName} } from "@/features/${featureDir}/trpc";`,
    });
  }

  // Check registration
  if (!hasRegistration(rootContent, featureDir, routerName)) {
    errors.push({
      featureDir,
      routerName,
      message: `Missing registration: ${featureDir}: ${routerName},`,
    });
  }

  return errors;
}

async function main() {
  if (!statSync(FEATURES_DIR).isDirectory()) {
    console.error(`Error: ${FEATURES_DIR} does not exist`);
    process.exit(1);
  }

  const trpcFiles = await findTrpcFiles(FEATURES_DIR);

  if (trpcFiles.length === 0) {
    console.log("No trpc.ts files found in src/features/");
    process.exit(0);
  }

  for (const filePath of trpcFiles) {
    const fileErrors = validateFeatureRouter(filePath);
    errors.push(...fileErrors);
  }

  if (errors.length > 0) {
    console.error("\n❌ tRPC router validation failed:\n");

    // Group errors by feature directory
    const errorsByFeature = new Map<string, ValidationError[]>();
    for (const error of errors) {
      if (!errorsByFeature.has(error.featureDir)) {
        errorsByFeature.set(error.featureDir, []);
      }
      errorsByFeature.get(error.featureDir)!.push(error);
    }

    for (const [featureDir, featureErrors] of errorsByFeature.entries()) {
      console.error(`  Feature: ${featureDir}`);
      for (const error of featureErrors) {
        console.error(`    ${error.message}`);
      }
      console.error("");
    }
    process.exit(1);
  }

  console.log(
    `✅ tRPC router validation passed (${trpcFiles.length} feature routers checked)`
  );
  process.exit(0);
}

main();
