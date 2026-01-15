#!/usr/bin/env tsx
/**
 * Validates that files with default exports have corresponding Props interfaces.
 *
 * Rules:
 * - Only check .tsx files (except src/components/ui/**)
 * - If file has default export, check for XxxProps interface/type
 * - Component name extracted from:
 *   - `export default function Xxx`
 *   - `export default async function Xxx`
 *   - `export default const Xxx =`
 */

import { readFileSync, statSync } from "fs";
import { join, relative } from "path";
import { glob } from "glob";

const SRC_DIR = join(process.cwd(), "src");
const IGNORED_PATHS = [
  // UI components were auto-generated, no need to validate them
  "src/components/ui",
];

interface ValidationError {
  file: string;
  message: string;
}

const errors: ValidationError[] = [];

/**
 * Check if file path should be ignored
 */
function shouldIgnore(filePath: string): boolean {
  return IGNORED_PATHS.some((ignored) => filePath.includes(ignored));
}

const EXPORT_DEFAULT_REGEX = /export\s+default/;

// Pattern 1: export default [async] function ComponentName
const EXPORT_DEFAULT_FUNCTION_REGEX =
  /export\s+default\s+(?:async\s+)?function\s+([A-Z][a-zA-Z0-9]*)/;
// Pattern 2: export default const ComponentName =
const EXPORT_DEFAULT_CONST_REGEX =
  /export\s+default\s+const\s+([A-Z][a-zA-Z0-9]*)\s*=/;

/**
 * Extract component name from default export
 * Supports:
 * - export default function Xxx
 * - export default async function Xxx
 * - export default const Xxx =
 */
function extractComponentName(content: string): string | null {
  // Pattern 1: export default [async] function ComponentName
  const functionMatch = content.match(EXPORT_DEFAULT_FUNCTION_REGEX);
  if (functionMatch && functionMatch[1]) {
    return functionMatch[1];
  }

  // Pattern 2: export default const ComponentName =
  const constMatch = content.match(EXPORT_DEFAULT_CONST_REGEX);
  if (constMatch && constMatch[1]) {
    return constMatch[1];
  }

  return null;
}

/**
 * Check if file has Props interface/type matching component name
 */
function hasPropsInterface(content: string, componentName: string): boolean {
  const propsName = `${componentName}Props`;

  // Check for interface XxxProps or type XxxProps
  // Pattern 1: interface/type XxxProps [extends ...] {
  // This handles both:
  // - interface XxxProps {
  // - interface XxxProps extends Something {
  // - type XxxProps = ...
  const interfacePattern = new RegExp(
    `(?:interface|type)\\s+${propsName}(?:\\s+extends\\s+[^{=]+)?\\s*[={<]`
  );
  if (interfacePattern.test(content)) {
    return true;
  }

  return false;
}

/**
 * Find all .tsx files using glob
 */
async function findTsxFiles(dir: string): Promise<string[]> {
  const pattern = join(dir, "**", "*.tsx");
  const allFiles = await glob(pattern);

  // Filter out ignored paths
  return allFiles.filter((filePath) => !shouldIgnore(filePath));
}

/**
 * Validate a single .tsx file
 */
function validateFile(filePath: string): ValidationError | null {
  const content = readFileSync(filePath, "utf-8");

  // Only check files with default exports
  if (!EXPORT_DEFAULT_REGEX.test(content)) {
    return null;
  }

  // Extract component name
  const componentName = extractComponentName(content);

  if (!componentName) {
    return {
      file: relative(process.cwd(), filePath),
      message: `Component has default export but we couldn't extract component name.`,
    };
  }

  // Check for Props interface
  if (!hasPropsInterface(content, componentName)) {
    return {
      file: relative(process.cwd(), filePath),
      message: `Component "${componentName}" has default export but missing "${componentName}Props" interface or type definition.`,
    };
  }

  return null;
}

async function main() {
  if (!statSync(SRC_DIR).isDirectory()) {
    console.error(`Error: ${SRC_DIR} does not exist`);
    process.exit(1);
  }

  const tsxFiles = await findTsxFiles(SRC_DIR);

  if (tsxFiles.length === 0) {
    console.log("No .tsx files found in src");
    process.exit(0);
  }

  for (const filePath of tsxFiles) {
    const error = validateFile(filePath);
    if (error) {
      errors.push(error);
    }
  }

  if (errors.length > 0) {
    console.error("\n❌ Props interface validation failed:\n");
    for (const error of errors) {
      console.error(`  ${error.file}`);
      console.error(`    ${error.message}\n`);
    }
    process.exit(1);
  }

  console.log(
    `✅ Props interface validation passed (${tsxFiles.length} files checked)`
  );
  process.exit(0);
}

main();
