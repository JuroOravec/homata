#!/usr/bin/env tsx
/**
 * Validates that all feature activities in src/features directories
 * are properly imported and registered in src/temporal/activities.ts
 */

import { readFileSync, statSync } from "fs";
import { join, relative } from "path";
import { glob } from "glob";

const FEATURES_DIR = join(process.cwd(), "src", "features");
const ACTIVITIES_FILE = join(process.cwd(), "src", "temporal", "activities.ts");

interface ValidationError {
  featureDir: string;
  activitiesName: string;
  message: string;
}

const errors: ValidationError[] = [];

/**
 * Extract feature directory name from file path
 *
 * Example: src/features/auth/activities.ts -> auth
 * Example: src/features/financeBankAccounts/activities.ts -> financeBankAccounts
 */
function extractFeatureDir(filePath: string): string {
  const relativePath = relative(FEATURES_DIR, filePath);
  const parts = relativePath.split("/");
  return parts[0]; // First part is the feature directory name
}

/**
 * Derive activities name from feature directory
 *
 * Pattern: <featureDir>Activities
 * Example: auth -> authActivities
 * Example: financeBankAccounts -> financeBankAccountsActivities
 */
function deriveActivitiesName(featureDir: string): string {
  return `${featureDir}Activities`;
}

/**
 * Check if import statement exists in activities.ts
 */
function hasImport(
  content: string,
  activitiesName: string,
  featureDir: string
): boolean {
  // Pattern: import * as <activitiesName> from "@/features/<featureDir>/activities";
  const importPattern = new RegExp(
    `import\\s+\\*\\s+as\\s+${activitiesName}\\s+from\\s+["']@/features/${featureDir}/activities["'];?`
  );
  return importPattern.test(content);
}

/**
 * Check if activities are spread in the activities object
 */
function hasRegistration(content: string, activitiesName: string): boolean {
  // Find the activities object definition
  const activitiesMatch = content.match(
    // Pattern: export const activities = { ... };
    /export\s+const\s+activities\s*=\s*\{([\s\S]*?)\};/
  );

  if (!activitiesMatch) {
    return false;
  }

  const activitiesContent = activitiesMatch[1];

  // Pattern: ...<activitiesName>,
  // Example: ...authActivities,
  // Allow for whitespace variations
  const registrationPattern = new RegExp(
    `\\.\\.\\.\\s*${activitiesName}\\s*,?`
  );

  return registrationPattern.test(activitiesContent);
}

/**
 * Find all activities.ts files in src/features/
 */
async function findActivitiesFiles(dir: string): Promise<string[]> {
  // Pattern: src/features/**/activities.ts
  const pattern = join(dir, "**", "activities.ts");
  return await glob(pattern);
}

/**
 * Validate a single feature activities file
 */
function validateFeatureActivities(filePath: string): ValidationError[] {
  const featureDir = extractFeatureDir(filePath);
  const activitiesName = deriveActivitiesName(featureDir);
  const errors: ValidationError[] = [];

  // Read activities.ts file in src/temporal/activities.ts
  if (!statSync(ACTIVITIES_FILE).isFile()) {
    errors.push({
      featureDir,
      activitiesName,
      message: `Activities file not found: ${ACTIVITIES_FILE}`,
    });
    return errors;
  }

  const activitiesContent = readFileSync(ACTIVITIES_FILE, "utf-8");

  // Check import
  if (!hasImport(activitiesContent, activitiesName, featureDir)) {
    errors.push({
      featureDir,
      activitiesName,
      message: `Missing import: import * as ${activitiesName} from "@/features/${featureDir}/activities";`,
    });
  }

  // Check registration
  if (!hasRegistration(activitiesContent, activitiesName)) {
    errors.push({
      featureDir,
      activitiesName,
      message: `Missing registration: ...${activitiesName},`,
    });
  }

  return errors;
}

async function main() {
  if (!statSync(FEATURES_DIR).isDirectory()) {
    console.error(`Error: ${FEATURES_DIR} does not exist`);
    process.exit(1);
  }

  const activitiesFiles = await findActivitiesFiles(FEATURES_DIR);

  if (activitiesFiles.length === 0) {
    console.log("No activities.ts files found in src/features/");
    process.exit(0);
  }

  for (const filePath of activitiesFiles) {
    const fileErrors = validateFeatureActivities(filePath);
    errors.push(...fileErrors);
  }

  if (errors.length > 0) {
    console.error("\n❌ Temporal activities validation failed:\n");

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
    `✅ Temporal activities validation passed (${activitiesFiles.length} feature activities checked)`
  );
  process.exit(0);
}

main();
