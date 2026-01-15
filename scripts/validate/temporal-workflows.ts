#!/usr/bin/env tsx
/**
 * Validates that all feature workflows in src/features directories
 * are properly exported in src/temporal/workflows.ts
 */

import { readFileSync, statSync } from "fs";
import { join, relative } from "path";
import { glob } from "glob";

const FEATURES_DIR = join(process.cwd(), "src", "features");
const WORKFLOWS_FILE = join(process.cwd(), "src", "temporal", "workflows.ts");

interface ValidationError {
  featureDir: string;
  message: string;
}

const errors: ValidationError[] = [];

/**
 * Extract feature directory name from file path
 *
 * Example: src/features/auth/workflows.ts -> auth
 * Example: src/features/financeBankAccounts/workflows.ts -> financeBankAccounts
 */
function extractFeatureDir(filePath: string): string {
  const relativePath = relative(FEATURES_DIR, filePath);
  const parts = relativePath.split("/");
  return parts[0]; // First part is the feature directory name
}

/**
 * Check if export statement exists in workflows.ts
 */
function hasExport(content: string, featureDir: string): boolean {
  // Pattern: export * from "@/features/<featureDir>/workflows";
  const exportPattern = new RegExp(
    `export\\s+\\*\\s+from\\s+["']@/features/${featureDir}/workflows["'];?`
  );
  return exportPattern.test(content);
}

/**
 * Find all workflows.ts files in src/features/
 */
async function findWorkflowFiles(dir: string): Promise<string[]> {
  // Pattern: src/features/**/workflows.ts
  const pattern = join(dir, "**", "workflows.ts");
  return await glob(pattern);
}

/**
 * Validate a single feature workflows file
 */
function validateFeatureWorkflows(filePath: string): ValidationError | null {
  const featureDir = extractFeatureDir(filePath);

  // Read workflows.ts file in src/temporal/workflows.ts
  if (!statSync(WORKFLOWS_FILE).isFile()) {
    return {
      featureDir,
      message: `Workflows file not found: ${WORKFLOWS_FILE}`,
    };
  }

  const workflowsContent = readFileSync(WORKFLOWS_FILE, "utf-8");

  // Check export
  // Pattern: export * from "@/features/<featureDir>/workflows";
  if (!hasExport(workflowsContent, featureDir)) {
    return {
      featureDir,
      message: `Missing export: export * from "@/features/${featureDir}/workflows";`,
    };
  }

  return null;
}

async function main() {
  if (!statSync(FEATURES_DIR).isDirectory()) {
    console.error(`Error: ${FEATURES_DIR} does not exist`);
    process.exit(1);
  }

  const workflowFiles = await findWorkflowFiles(FEATURES_DIR);

  if (workflowFiles.length === 0) {
    console.log("No workflows.ts files found in src/features/");
    process.exit(0);
  }

  for (const filePath of workflowFiles) {
    const error = validateFeatureWorkflows(filePath);
    if (error) {
      errors.push(error);
    }
  }

  if (errors.length > 0) {
    console.error("\n❌ Temporal workflows validation failed:\n");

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
    `✅ Temporal workflows validation passed (${workflowFiles.length} feature workflows checked)`
  );
  process.exit(0);
}

main();
