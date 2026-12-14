// Server-side access to the visitor's language. Reading the cookie makes pages render per
// request (dynamic rendering); the data they read is cached in memory (src/lib/data.ts).

import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LANG_COOKIE, isLocale, type Locale } from "./config";
import { dictionaries, type Dictionary, type PageKey } from "./dictionaries";

/** The language the visitor chose, or null if they have not chosen yet (show the modal). */
export async function getLocaleChoice(): Promise<Locale | null> {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  return isLocale(value) ? value : null;
}

export async function getLocale(): Promise<Locale> {
  return (await getLocaleChoice()) ?? DEFAULT_LOCALE;
}

export async function getDictionary(): Promise<Dictionary> {
  return dictionaries[await getLocale()];
}

/** generateMetadata for a page: translated title; the description stays with the page. */
export function pageMetadata(page: PageKey, description: string) {
  return async (): Promise<Metadata> => {
    const t = await getDictionary();
    return { title: t.pages[page].metaTitle, description };
  };
}
