export const locales = ["en", "sk"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

/**
 * All locales.
 * 
 * There is a validation script in `scripts/validate/i18n-config.ts`
 * that ensures all message JSONs are registered in this object.
 */
export const localeNames: Record<Locale, string> = {
  en: "English",
  sk: "Slovenčina",
};
