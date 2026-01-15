#!/usr/bin/env tsx
/**
 * Main validation script that runs all validation checks
 * Automatically discovers and runs all .ts files in `scripts/validate/` directory
 */

import { execSync } from "child_process";
import { readdirSync } from "fs";
import { join } from "path";

const VALIDATE_DIR = join(__dirname, "validate");

/**
 * Discover all validation scripts in the validate directory
 */
function discoverValidationScripts(): string[] {
  const files = readdirSync(VALIDATE_DIR);
  return files.filter((file) => file.endsWith(".ts")).sort(); // Sort for consistent execution order
}

function runValidation(name: string, scriptPath: string): boolean {
  try {
    execSync(`tsx ${scriptPath}`, { stdio: "inherit" });
    return true;
  } catch {
    console.error(`\n❌ ${name} validation failed\n`);
    return false;
  }
}

function main() {
  console.log("Running codebase validations...\n");

  const scripts = discoverValidationScripts();

  if (scripts.length === 0) {
    console.error("No validation scripts found in scripts/validate/");
    process.exit(1);
  }

  let allPassed = true;

  for (const script of scripts) {
    const scriptPath = join(VALIDATE_DIR, script);
    const validationName = script.split(".")[0];

    console.log(`\n🔍 Running ${validationName} validation...`);
    const passed = runValidation(validationName, scriptPath);
    if (!passed) {
      allPassed = false;
    }
  }

  if (!allPassed) {
    console.error(
      "\n❌ Some validations failed. Please fix the errors above.\n"
    );
    process.exit(1);
  }

  console.log("\n✅ All validations passed!\n");
  process.exit(0);
}

main();
