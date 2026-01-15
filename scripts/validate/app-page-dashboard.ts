#!/usr/bin/env tsx
/**
 * Validates `page.tsx` files in `src/app/(dashboard)/`. Files must:
 * 1. Export `getServerSideProps` function (REQUIRED)
 * 2. Call `validateDashboardAccess` within getServerSideProps (REQUIRED)
 * 3. Use `DashboardLayout` component (REQUIRED)
 *
 * This ensures all dashboard pages properly validate workspace/home access
 * and use the correct layout.
 */

import { readFileSync, statSync } from "fs";
import { join, relative } from "path";
import { glob } from "glob";

const DASHBOARD_DIR = join(process.cwd(), "src", "app", "(dashboard)");

interface ValidationError {
  file: string;
  message: string;
}

const errors: ValidationError[] = [];

// Check for export of getServerSideProps (can be async)
// Pattern: export [async] [const] getServerSideProps = ... or export function getServerSideProps
const GET_SERVER_SIDE_PROPS_REGEX =
  /export\s+(?:async\s+)?(?:const\s+)?getServerSideProps\s*=|export\s+(?:async\s+)?function\s+getServerSideProps/;

// Check for call to validateDashboardAccess
// Pattern: await validateDashboardAccess( or validateDashboardAccess(
const VALIDATE_DASHBOARD_ACCESS_REGEX =
  /(?:await\s+)?validateDashboardAccess\s*\(/;

// Check for DashboardLayout opening tag
// Pattern: <DashboardLayout\s*>
const DASHBOARD_LAYOUT_OPENING_REGEX = /<DashboardLayout\s[^>]*>/;

// Check for DashboardLayout closing tag
// Pattern: </DashboardLayout>
const DASHBOARD_LAYOUT_CLOSING_REGEX = /<\/DashboardLayout>/;

/**
 * Find all `page.tsx` files in dashboard directory using glob
 */
async function findPageFiles(dir: string): Promise<string[]> {
  const pattern = join(dir, "**", "page.tsx");
  return await glob(pattern);
}

/** Validate a single page.tsx file */
function validateFile(filePath: string): ValidationError | null {
  const content = readFileSync(filePath, "utf-8");

  const hasServerProps = GET_SERVER_SIDE_PROPS_REGEX.test(content);
  const hasValidateCall = VALIDATE_DASHBOARD_ACCESS_REGEX.test(content);
  const hasDashboardLayoutOpening =
    DASHBOARD_LAYOUT_OPENING_REGEX.test(content);
  const hasDashboardLayoutClosing =
    DASHBOARD_LAYOUT_CLOSING_REGEX.test(content);

  // REQUIRED: getServerSideProps must be present
  if (!hasServerProps) {
    return {
      file: relative(process.cwd(), filePath),
      message:
        "Dashboard page must export getServerSideProps function to validate workspace/home access.",
    };
  }

  // REQUIRED: validateDashboardAccess must be called
  if (!hasValidateCall) {
    return {
      file: relative(process.cwd(), filePath),
      message:
        "Dashboard page must call validateDashboardAccess() within getServerSideProps to validate workspace/home IDs. This is required for all dashboard pages.",
    };
  }

  // REQUIRED: DashboardLayout opening tag must be present
  if (!hasDashboardLayoutOpening) {
    return {
      file: relative(process.cwd(), filePath),
      message:
        "Dashboard page must use DashboardLayout component. Missing opening tag: <DashboardLayout>",
    };
  }

  // REQUIRED: DashboardLayout closing tag must be present
  if (!hasDashboardLayoutClosing) {
    return {
      file: relative(process.cwd(), filePath),
      message:
        "Dashboard page must use DashboardLayout component. Missing closing tag: </DashboardLayout>",
    };
  }

  return null;
}

/**
 * Main validation function
 */
async function main() {
  if (!statSync(DASHBOARD_DIR).isDirectory()) {
    console.error(`Error: ${DASHBOARD_DIR} does not exist`);
    process.exit(1);
  }

  const pageFiles = await findPageFiles(DASHBOARD_DIR);

  if (pageFiles.length === 0) {
    console.log("No page.tsx files found in src/app/(dashboard)");
    process.exit(0);
  }

  for (const filePath of pageFiles) {
    const error = validateFile(filePath);
    if (error) {
      errors.push(error);
    }
  }

  if (errors.length > 0) {
    console.error("\n❌ Dashboard validation failed:\n");
    for (const error of errors) {
      console.error(`  ${error.file}`);
      console.error(`    ${error.message}\n`);
    }
    process.exit(1);
  }

  console.log(
    `✅ Dashboard validation passed (${pageFiles.length} files checked)`
  );
  process.exit(0);
}

main();
