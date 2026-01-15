#!/usr/bin/env tsx
/**
 * Validates that each `page.tsx` file in `src/app/` has EITHER:
 * - `"use client"` directive at the top, OR
 * - `getServerSideProps` function exported
 */

import { readFileSync, statSync } from "fs";
import { join, relative } from "path";
import { glob } from "glob";

const APP_DIR = join(process.cwd(), "src", "app");

interface ValidationError {
  file: string;
  message: string;
}

const errors: ValidationError[] = [];

// Check for "use client" at the very beginning (allowing for whitespace)
const USE_CLIENT_REGEX = /^\s*["']use\s+client["']/;

// Check for export of getServerSideProps (can be async)
// Pattern: export [async] [const] getServerSideProps = ... or export function getServerSideProps
const GET_SERVER_SIDE_PROPS_REGEX =
  /export\s+(?:async\s+)?(?:const\s+)?getServerSideProps\s*=|export\s+(?:async\s+)?function\s+getServerSideProps/;

// Check if default export is an async function (App Router server component)
// Check for: `export default async function ...`
const ASYNC_DEFAULT_EXPORT_REGEX = /export\s+default\s+async\s+function/;

/**
 * Find all `page.tsx` files using glob
 */
async function findPageFiles(dir: string): Promise<string[]> {
  const pattern = join(dir, "**", "page.tsx");
  return await glob(pattern);
}

/** Validate a single page.tsx file */
function validateFile(filePath: string): ValidationError | null {
  const content = readFileSync(filePath, "utf-8");

  const hasClient = USE_CLIENT_REGEX.test(content);
  const hasServerProps = GET_SERVER_SIDE_PROPS_REGEX.test(content);
  const hasAsyncDefault = ASYNC_DEFAULT_EXPORT_REGEX.test(content);

  // In Next.js App Router, async default exports are valid server components
  // So we accept: "use client", getServerSideProps, OR async default export
  if (!hasClient && !hasServerProps && !hasAsyncDefault) {
    return {
      file: relative(process.cwd(), filePath),
      message:
        'Page must have either "use client" directive, export getServerSideProps function, or be an async server component (export default async function).',
    };
  }

  if (hasClient && hasServerProps) {
    return {
      file: relative(process.cwd(), filePath),
      message:
        'Page cannot have both "use client" directive and getServerSideProps. Choose one.',
    };
  }

  if (hasClient && hasAsyncDefault) {
    return {
      file: relative(process.cwd(), filePath),
      message:
        'Page cannot have both "use client" directive and async default export. Choose one.',
    };
  }

  return null;
}

/**
 * Main validation function
 */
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
    console.error("\n❌ Client/Server component validation failed:\n");
    for (const error of errors) {
      console.error(`  ${error.file}`);
      console.error(`    ${error.message}\n`);
    }
    process.exit(1);
  }

  console.log(
    `✅ Client/Server component validation passed (${pageFiles.length} files checked)`
  );
  process.exit(0);
}

main();
