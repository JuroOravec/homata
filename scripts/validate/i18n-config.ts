#!/usr/bin/env tsx
/**
 * Validates that all message JSON files in messages/ directory
 * are properly registered in src/i18n/config.ts
 */

import { readFileSync, statSync } from "fs";
import { join } from "path";
import { glob } from "glob";

const MESSAGES_DIR = join(process.cwd(), "messages");
const I18N_CONFIG_FILE = join(process.cwd(), "src", "i18n", "config.ts");

interface ValidationError {
  locale: string;
  message: string;
}

const errors: ValidationError[] = [];

/**
 * Extract locale ID from file path
 * Example: messages/en.json -> en
 * Example: messages/sk.json -> sk
 */
function extractLocale(filePath: string): string {
  const fileName = filePath.split("/").pop() || "";
  return fileName.replace(".json", "");
}

/**
 * Extract locales array from config.ts
 */
function extractLocales(content: string): string[] {
  // Pattern: export const locales = ["en", "sk"] as const;
  const localesMatch = content.match(
    /export\s+const\s+locales\s*=\s*\[([\s\S]*?)\]\s+as\s+const/
  );

  if (!localesMatch) {
    return [];
  }

  const localesContent = localesMatch[1];
  // Extract quoted strings from the array
  const localeMatches = localesContent.matchAll(/"([^"]+)"/g);
  return Array.from(localeMatches, (match) => match[1]);
}

/**
 * Extract localeNames object from config.ts
 */
function extractLocaleNames(content: string): string[] {
  // Pattern: export const localeNames: Record<Locale, string> = { en: "English", sk: "Slovenčina" };
  const localeNamesMatch = content.match(
    /export\s+const\s+localeNames[^=]*=\s*\{([\s\S]*?)\};/
  );

  if (!localeNamesMatch) {
    return [];
  }

  const localeNamesContent = localeNamesMatch[1];
  // Extract keys from the object (e.g., en:, sk:)
  const keyMatches = localeNamesContent.matchAll(/(\w+)\s*:/g);
  return Array.from(keyMatches, (match) => match[1]);
}

/**
 * Find all JSON files in messages/
 */
async function findMessageFiles(dir: string): Promise<string[]> {
  // Pattern: messages/*.json
  const pattern = join(dir, "*.json");
  return await glob(pattern);
}

/**
 * Validate a single message file
 */
function validateMessageFile(
  filePath: string,
  locales: string[],
  localeNames: string[]
): ValidationError[] {
  const locale = extractLocale(filePath);
  const errors: ValidationError[] = [];

  // Check if locale exists in locales array
  if (!locales.includes(locale)) {
    errors.push({
      locale,
      message: `Missing in locales array. Add "${locale}" to: export const locales = [..., "${locale}"] as const;`,
    });
  }

  // Check if locale exists in localeNames object
  if (!localeNames.includes(locale)) {
    errors.push({
      locale,
      message: `Missing in localeNames object. Add "${locale}": "..." to: export const localeNames = { ..., "${locale}": "..." };`,
    });
  }

  return errors;
}

async function main() {
  if (!statSync(MESSAGES_DIR).isDirectory()) {
    console.error(`Error: ${MESSAGES_DIR} does not exist`);
    process.exit(1);
  }

  // Read i18n config file
  if (!statSync(I18N_CONFIG_FILE).isFile()) {
    console.error(`Error: ${I18N_CONFIG_FILE} does not exist`);
    process.exit(1);
  }

  const configContent = readFileSync(I18N_CONFIG_FILE, "utf-8");
  const locales = extractLocales(configContent);
  const localeNames = extractLocaleNames(configContent);

  if (locales.length === 0) {
    console.error(
      `Error: Could not find locales array in ${I18N_CONFIG_FILE}`
    );
    process.exit(1);
  }

  if (localeNames.length === 0) {
    console.error(
      `Error: Could not find localeNames object in ${I18N_CONFIG_FILE}`
    );
    process.exit(1);
  }

  const messageFiles = await findMessageFiles(MESSAGES_DIR);

  if (messageFiles.length === 0) {
    console.log("No JSON files found in messages/");
    process.exit(0);
  }

  for (const filePath of messageFiles) {
    const fileErrors = validateMessageFile(filePath, locales, localeNames);
    errors.push(...fileErrors);
  }

  if (errors.length > 0) {
    console.error("\n❌ i18n config validation failed:\n");

    // Group errors by locale
    const errorsByLocale = new Map<string, ValidationError[]>();
    for (const error of errors) {
      if (!errorsByLocale.has(error.locale)) {
        errorsByLocale.set(error.locale, []);
      }
      errorsByLocale.get(error.locale)!.push(error);
    }

    for (const [locale, localeErrors] of errorsByLocale.entries()) {
      console.error(`  Locale: ${locale}`);
      for (const error of localeErrors) {
        console.error(`    ${error.message}`);
      }
      console.error("");
    }
    process.exit(1);
  }

  console.log(
    `✅ i18n config validation passed (${messageFiles.length} locale files checked)`
  );
  process.exit(0);
}

main();
