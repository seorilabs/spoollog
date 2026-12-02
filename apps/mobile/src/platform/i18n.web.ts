import {
  formatMessage,
  resolveSupportedLocale,
  type SupportedLocale,
  type TranslationCatalog,
} from "@seorilabs/product-core";

export function detectDeviceLocale(): SupportedLocale {
  if (typeof window !== "undefined") {
    const queryLang = new URLSearchParams(window.location.search).get("lang");
    if (queryLang) {
      return resolveSupportedLocale(queryLang);
    }
    if (typeof navigator !== "undefined" && navigator.language) {
      return resolveSupportedLocale(navigator.language);
    }
  }
  return "en";
}

export function createAppTranslator(
  appCatalog: TranslationCatalog,
  locale: SupportedLocale = detectDeviceLocale(),
) {
  return (key: string, params?: Record<string, string | number>): string =>
    formatMessage(appCatalog, locale, key, params);
}
