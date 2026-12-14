import { setLanguage } from "@/lib/i18n/actions";

/**
 * Shown on a visitor's first page view (no `lang` cookie yet). Rendered on the server, so it
 * appears without a flash and its buttons work without JavaScript; the rest of the page is
 * made inert behind it (see app/layout.tsx). English is the focused default.
 */
export function LanguageModal() {
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-ink/60 p-4 backdrop-blur-sm">
      <form
        action={setLanguage}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lang-title"
        aria-describedby="lang-desc"
        className="w-full max-w-sm rounded-2xl bg-surface p-6 shadow-2xl ring-1 ring-black/5 sm:p-7"
      >
        <p className="eyebrow" lang="en">Landmine Atlas</p>
        <h2 id="lang-title" className="mt-2 font-serif text-2xl font-semibold text-ink" lang="en">
          Choose your language
        </h2>
        <p id="lang-desc" className="mt-1 text-sm text-ink-2" lang="en">
          Continue in your preferred language.
        </p>
        <div lang="ckb" dir="rtl" className="mt-4 border-t border-rule pt-4">
          <p className="font-serif text-xl font-semibold text-ink">زمانەکەت هەڵبژێرە</p>
          <p className="mt-1 text-sm text-ink-2">بە زمانی دڵخوازی خۆت بەردەوام بە.</p>
        </div>
        <div className="mt-6 grid gap-3">
          <button
            type="submit"
            name="lang"
            value="en"
            autoFocus
            lang="en"
            className="rounded-lg bg-ink px-5 py-3 text-base font-semibold text-white hover:bg-ink/90"
          >
            Continue with English
          </button>
          <button
            type="submit"
            name="lang"
            value="ckb"
            lang="ckb"
            dir="rtl"
            className="rounded-lg border border-ink px-5 py-3 text-base font-semibold text-ink hover:bg-surface-2"
          >
            بە کوردی بەردەوام بە
          </button>
        </div>
      </form>
    </div>
  );
}
