import Link from "next/link";
import { Cite } from "@/components/ui/Cite";
import { HazardFigure } from "@/components/ui/HazardFigure";
import { getHazardCatalogue, getSafety } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/server";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.pages.safety.metaTitle, description: t.pages.safety.metaDescription };
}

export default async function SafetyPage() {
  const t = await getDictionary();
  const s = t.safety;
  // data-driven text (data/release/safety.json) in the visitor's language, English if not translated
  const tr = (text: string) => t.safetyText[text] ?? text;
  const english = t.lang === "en" ? {} : ({ lang: "en", dir: "ltr" } as const);

  const safety = getSafety();
  const hotline = safety.contacts.find((c) => c.id === "ikmaa-hotline")!;
  const others = safety.contacts.filter((c) => c.id !== "ikmaa-hotline");
  // photographs of devices as people actually encounter them: in the ground, weathered, scattered
  const asFound = getHazardCatalogue()
    .hazards.flatMap((h) => h.images.map((img) => ({ img, hazard: h })))
    .filter(({ img }) => ["in-ground", "as-found", "recovered"].includes(img.context) || img.id === "uxo-scattered-iraq-2005");
  const call182 = (
    <a href="tel:182" className="font-semibold text-ink underline">
      182
    </a>
  );

  return (
    <div lang={t.lang} dir={t.dir}>
      <section className="bg-[var(--safety-bg)] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[3fr_2fr]">
          <div>
            <p className="eyebrow !text-white/70">{s.eyebrow}</p>
            <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight sm:text-5xl">{s.title}</h1>
            <ol className="mt-8 space-y-5">
              {safety.key_messages.map((m, i) => (
                <li key={m.id} className="flex gap-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--safety-accent)] text-lg font-bold text-[var(--safety-bg)]">{i + 1}</span>
                  <span>
                    <span className="block text-xl font-semibold">{tr(m.title)}</span>
                    <span className="mt-1 block text-white/80">{tr(m.text)}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <aside className="self-start rounded-xl bg-white p-6 text-ink">
            <p className="eyebrow">{s.reportIt}</p>
            <p className="mt-2 text-sm text-ink-2">{tr(hotline.label)}</p>
            <a href={hotline.href} className="mt-1 block text-6xl font-bold tracking-tight text-ink">
              {hotline.value}
            </a>
            <p className="mt-3 text-sm text-ink-2">{tr(hotline.description)}</p>
            <div className="mt-4 space-y-2 border-t border-rule pt-3 text-xs text-ink-3">
              {hotline.sources.map((src) => (
                <p key={src.id} {...english}>
                  &ldquo;{src.quote}&rdquo; <Cite id={src.id} />
                </p>
              ))}
              <p>
                {s.lastChecked} <bdi>{fmtDate(hotline.last_verified)}</bdi>.
              </p>
            </div>
            {others.map((c) => (
              <p key={c.id} className="mt-4 text-sm">
                {tr(c.label)}:{" "}
                <a className="link" href={c.href} rel="noopener noreferrer" target="_blank">
                  <bdi>{c.value}</bdi>
                </a>
              </p>
            ))}
          </aside>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6" aria-labelledby="as-found">
        <h2 id="as-found" className="font-serif text-3xl font-semibold text-ink">
          {s.asFoundTitle}
        </h2>
        <p className="prose-atlas mt-3 max-w-3xl text-ink-2">{s.asFoundText(call182)}</p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {asFound.map(({ img, hazard }) => (
            <li key={img.id}>
              <div {...english}>
                <HazardFigure image={img} compact sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" />
              </div>
              <Link href={`/hazards/${hazard.id}`} className="link mt-1 inline-block text-xs">
                <bdi>{hazard.name}</bdi> — {s.catalogueEntry}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2">
        <section>
          <h2 className="font-serif text-2xl font-semibold text-ink">{tr(safety.signs.title)}</h2>
          <ul className="mt-4 space-y-3">
            {safety.signs.items.map((item) => (
              <li key={item} className="flex gap-3 text-ink">
                <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink" />
                {tr(item)}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-ink-2">
            {tr(safety.signs.context)} <Cite id={safety.signs.context_source.id} locator={safety.signs.context_source.locator} />
          </p>
        </section>
        <section>
          <h2 className="font-serif text-2xl font-semibold text-ink">{s.never}</h2>
          <ul className="mt-4 space-y-3">
            {safety.never.map((item) => (
              <li key={item} className="flex gap-3 text-ink">
                <span aria-hidden className="font-bold text-link">✕</span>
                {tr(item)}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-ink-2">
            {s.mapNote(
              <Link href="/map" className="link">
                {s.mapWord}
              </Link>,
            )}
          </p>
        </section>
      </div>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-lg border border-dashed border-rule-strong bg-surface p-5 text-sm">
          <h2 className="font-semibold text-ink">{s.pendingTitle}</h2>
          <p className="mt-1 text-ink-2">{s.pendingIntro}</p>
          <ul className="mt-2 list-disc space-y-1 ps-5 text-ink-2">
            {[...safety.pending_verification.map(tr), ...s.extraPending].map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
