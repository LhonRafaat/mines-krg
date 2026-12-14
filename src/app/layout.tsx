import type { Metadata, Viewport } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import localFont from "next/font/local";
import { LanguageModal } from "@/components/site/LanguageModal";
import { MapButton } from "@/components/site/MapButton";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SafetyStrip } from "@/components/site/SafetyStrip";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { getDictionary, getLocaleChoice } from "@/lib/i18n/server";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const serif = Source_Serif_4({ variable: "--font-source-serif", subsets: ["latin"], display: "swap" });
// Kurdish (Sorani) script: the Arabic-script subset of Noto Sans Arabic (variable, SIL OFL —
// see fonts/NotoSansArabic-OFL.txt), restricted to Arabic code points so it is downloaded only
// when Kurdish text is on the page and Latin text falls through to Inter / Source Serif (font
// stacks in globals.css). next/font/google can't be used here: it also emits the font's Latin
// faces, which would take over all English text.
const arabic = localFont({
  src: "./fonts/NotoSansArabic-Arabic.woff2",
  variable: "--font-arabic",
  weight: "100 900",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0600-06FF, U+0750-077F, U+0870-08FF, U+200C-200E, U+FB50-FDFF, U+FE70-FEFC" }],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return {
    title: { default: t.site.title, template: t.site.titleTemplate },
    description: t.site.description,
  };
}

export const viewport: Viewport = {
  themeColor: "#f4f1ea",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const choice = await getLocaleChoice();
  const t = dictionaries[choice ?? DEFAULT_LOCALE];
  const askLanguage = choice === null;
  // Page bodies are English research content; translated blocks set lang/dir themselves.
  const mainLang = t.lang === "en" ? {} : ({ lang: "en", dir: "ltr" } as const);

  return (
    <html lang={t.lang} dir={t.dir} className={`${inter.variable} ${serif.variable} ${arabic.variable} h-full antialiased`}>
      <body className={`flex min-h-full flex-col ${askLanguage ? "overflow-hidden" : ""}`}>
        <div inert={askLanguage} className="flex flex-1 flex-col">
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:inset-s-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
            {t.site.skip}
          </a>
          <SafetyStrip t={t.safetyStrip} />
          <SiteHeader t={{ site: t.site, nav: t.nav, switcher: t.switcher }} />
          <main id="main" className="flex-1" {...mainLang}>
            {children}
          </main>
          <SiteFooter t={t} />
          <MapButton label={t.mapButton} />
        </div>
        {askLanguage ? <LanguageModal /> : null}
      </body>
    </html>
  );
}
