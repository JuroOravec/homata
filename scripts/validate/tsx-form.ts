#!/usr/bin/env tsx
/**
 * Validates that files containing `<form>` tags with JavaScript handlers are named with `-form.tsx` suffix.
 *
 * Rules:
 * - Only check .tsx files (except src/components/ui/**)
 * - If file contains `<form>` tag with `onXxx` handlers (e.g., `onSubmit={...}`), it must end with `-form.tsx` suffix
 * - Simple forms with just `action` and `method` (no JS handlers) are allowed inline
 */

import { readFileSync, statSync } from "fs";
import { join, relative, basename } from "path";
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

// Regex to find <form> opening tags
const FORM_TAG_REGEX = /<form\s+[^>]*>/g;
// Regex to check for onXxx handlers (e.g., onSubmit={, onChange={, etc.)
const ON_HANDLER_REGEX = /\bon\w+\s*=\s*\{/;

/**
 * Check if file name ends with `-form.tsx` suffix
 */
function isFormFile(filePath: string): boolean {
  const fileName = basename(filePath);
  return fileName.endsWith("-form.tsx");
}

/**
 * Check if a form tag has JavaScript event handlers.
 *
 * Returns true if the form tag contains any `onXxx={` pattern
 */
function hasJavaScriptHandlers(formTag: string): boolean {
  return ON_HANDLER_REGEX.test(formTag);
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

  // Find all <form> opening tags
  const formTags = content.match(FORM_TAG_REGEX);
  if (!formTags || formTags.length === 0) {
    return null;
  }

  // Check if any form has JavaScript handlers
  const hasHandlers = formTags.some((tag) => hasJavaScriptHandlers(tag));

  // Only require -form.tsx suffix if forms have JavaScript handlers
  if (hasHandlers && !isFormFile(filePath)) {
    return {
      file: relative(process.cwd(), filePath),
      message:
        "File contains <form> tag with JavaScript handlers (onXxx) but is not named with -form.tsx suffix. Please refactor the form into its own component file.",
    };
  }

  return null;
}

/**
 * Main validation function
 */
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
    console.error("\n❌ Form component validation failed:\n");
    for (const error of errors) {
      console.error(`  ${error.file}`);
      console.error(`    ${error.message}\n`);
    }
    process.exit(1);
  }

  console.log(
    `✅ Form component validation passed (${tsxFiles.length} files checked)`
  );
  process.exit(0);
}

main();
