#!/usr/bin/env tsx
/**
 * Validates that Temporal workflows are only imported in workflows.ts or operations.ts files.
 *
 * Workflows should not be imported in activities.ts or other files.
 */

import { readFileSync, statSync } from "fs";
import { join, relative, basename } from "path";
import { glob } from "glob";

const SRC_DIR = join(process.cwd(), "src");

interface ValidationError {
  file: string;
  importPath: string;
  message: string;
}

const errors: ValidationError[] = [];

/**
 * Check if a file path is within the temporal directory
 */
function isInTemporalDir(filePath: string): boolean {
  const relativePath = relative(process.cwd(), filePath);
  return relativePath.startsWith("src/temporal/");
}

/**
 * Check if a file is allowed to import workflows
 * Allowed files: workflows.ts, operations.ts
 */
function isAllowedFile(filePath: string): boolean {
  const fileName = basename(filePath);
  return fileName === "workflows.ts" || fileName === "operations.ts";
}

/**
 * Check if an import statement imports from a workflows file
 * This matches any of the following patterns:
 * - @/features/<featdir>/workflows
 * - ../../<featdir>/workflows
 * - ./workflows
 * - ../workflows
 * - ../<featdir>/workflows
 */
function isWorkflowsImport(importPath: string): boolean {
  return importPath.endsWith("/workflows");
}

/**
 * Multiline regex to match import statements and extract the import path
 * Matches: import ... from "...", import type ... from "...", etc.
 * Handles multiline imports like:
 *   import type {
 *     Something,
 *   } from "./workflows";
 */
const IMPORT_STATEMENT_REGEX = /import[\s\S]*?from\s+["']([^"']+)["']/g;

/**
 * Validate a single file
 */
function validateFile(filePath: string): ValidationError | null {
  // Check if file is allowed to import workflows
  const isAllowed = isAllowedFile(filePath);
  if (isAllowed) return null;

  const content = readFileSync(filePath, "utf-8");

  // Find all import statements
  const matches = content.matchAll(IMPORT_STATEMENT_REGEX);

  // Find the first problematic import
  for (const match of matches) {
    const importPath = match[1];
    if (isWorkflowsImport(importPath)) {
      return {
        file: relative(process.cwd(), filePath),
        importPath,
        message: `Workflows may only be imported in workflows.ts or operations.ts files. Found import from "${importPath}" in ${basename(
          filePath
        )}.`,
      };
    }
  }

  return null;
}

/**
 * Find all TypeScript files in src/ directory (excluding temporal/)
 */
async function findTypeScriptFiles(dir: string): Promise<string[]> {
  // Pattern: src/**/*.{ts,tsx} but exclude src/temporal/**
  const pattern = join(dir, "**", "*.{ts,tsx}");
  const allFiles = await glob(pattern);

  // Filter out files in temporal directory
  return allFiles.filter((file) => !isInTemporalDir(file));
}

async function main() {
  if (!statSync(SRC_DIR).isDirectory()) {
    console.error(`Error: ${SRC_DIR} does not exist`);
    process.exit(1);
  }

  const files = await findTypeScriptFiles(SRC_DIR);

  if (files.length === 0) {
    console.log("No TypeScript files found in src/");
    process.exit(0);
  }

  for (const filePath of files) {
    const error = validateFile(filePath);
    if (error) {
      errors.push(error);
    }
  }

  if (errors.length > 0) {
    console.error("\n❌ Temporal workflows import validation failed:\n");

    for (const error of errors) {
      console.error(`  ${error.file}`);
      console.error(`    ${error.message}`);
      console.error("");
    }
    process.exit(1);
  }

  console.log(
    `✅ Temporal workflows import validation passed (${files.length} files checked)`
  );
  process.exit(0);
}

main();
