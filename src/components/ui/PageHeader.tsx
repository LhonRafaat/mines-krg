import type { ReactNode } from "react";
import { getDictionary } from "@/lib/i18n/server";

/** Page title block, in the visitor's language. The rest of most pages is English (see i18n). */
export async function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  const t = await getDictionary();
  return (
    <header lang={t.lang} dir={t.dir} className="mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 sm:pt-16">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-3 max-w-4xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl">{title}</h1>
      {children ? <div className="prose-atlas mt-5 max-w-3xl text-ink-2">{children}</div> : null}
      {t.englishOnly ? <p className="mt-4 text-sm text-ink-3">{t.englishOnly}</p> : null}
    </header>
  );
}

export function Section({ id, eyebrow, title, intro, children, className = "" }: { id?: string; eyebrow?: string; title: string; intro?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`mx-auto max-w-7xl scroll-mt-20 px-4 py-12 sm:px-6 ${className}`}>
      <div className="mb-8 max-w-3xl">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink">{title}</h2>
        {intro ? <div className="prose-atlas mt-3 text-ink-2">{intro}</div> : null}
      </div>
      {children}
    </section>
  );
}
