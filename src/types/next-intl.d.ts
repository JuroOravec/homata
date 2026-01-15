import { locales } from "@/i18n/config";
// NOTE: Do not use `@/` alias, otherwise JSON import will break
import messages from "../../messages/en.json";

/**
 * Type augmentation for next-intl
 *
 * This provides type safety for:
 * - Locale: Ensures only valid locales ("en" | "sk") are used
 * - Messages: Ensures only valid translation keys are used
 *
 * With this setup:
 * - getTranslations("dashboard") ✅ vs getTranslations("invalid") ❌
 * - t("title") ✅ vs t("invalidKey") ❌
 * - Full autocomplete support for namespaces and keys
 *
 * See: https://next-intl.dev/docs/workflows/typescript
 */
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof locales)[number];
    Messages: typeof messages;
  }
}
