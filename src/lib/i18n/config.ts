// Site languages. English is the default and the language of the research content;
// Central Kurdish (Sorani, `ckb`, Arabic script, right-to-left) covers the site shell,
// page introductions and the Safety page. The choice is kept in a cookie so URLs stay
// the same in both languages.

export const LOCALES = ["en", "ckb"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LANG_COOKIE = "lang";

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v);
export const dirOf = (locale: Locale) => (locale === "ckb" ? "rtl" : "ltr");
