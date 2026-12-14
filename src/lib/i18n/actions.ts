"use server";

import { cookies } from "next/headers";
import { LANG_COOKIE, isLocale } from "./config";

/** Form action for the language modal and the header switch. Works without JavaScript. */
export async function setLanguage(formData: FormData) {
  const lang = formData.get("lang");
  if (!isLocale(lang)) return;
  (await cookies()).set(LANG_COOKIE, lang, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
