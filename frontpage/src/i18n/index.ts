import en from "./locales/en.json";
import zh from "./locales/zh.json";
import ja from "./locales/ja.json";
import ko from "./locales/ko.json";
import de from "./locales/de.json";
import fr from "./locales/fr.json";
import es from "./locales/es.json";
import ru from "./locales/ru.json";
import pt from "./locales/pt.json";

export const defaultLocale = "en";

export const locales = ["en", "zh", "ja", "ko", "de", "fr", "es", "ru", "pt"] as const;

export type Locale = (typeof locales)[number];

const messages: Record<Locale, typeof en> = {
  en,
  zh,
  ja,
  ko,
  de,
  fr,
  es,
  ru,
  pt,
};

export function getMessages(locale: Locale) {
  return messages[locale] ?? messages[defaultLocale];
}

export function isValidLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

/**
 * Simple template interpolation: "{{count}} of {{total}}"
 */
export function interpolate(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) =>
    String(vars[key] ?? "")
  );
}
