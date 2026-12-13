import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ConfidenceBadge } from "@/components/ui/ConfidenceBadge";
import { CONTEXT_LABEL, fitClass } from "@/components/ui/HazardFigure";
import { PageHeader } from "@/components/ui/PageHeader";
import { getHazardCatalogue } from "@/lib/data";
import { fmtInt } from "@/lib/format";

export const metadata: Metadata = {
  title: "Hazards",
  description: "Catalogue of landmines and explosive hazards documented in the Kurdistan Region of Iraq — history, origin and humanitarian impact, with sources.",
};

export default function HazardsPage() {
  const { categories, hazards } = getHazardCatalogue();
  return (
    <>
      <PageHeader eyebrow="Hazard catalogue" title="Mines and explosive hazards documented in the Kurdistan Region">
        <p>
          Each entry is included only because a cited source documents it in the Kurdistan Region — in a 1991–92 field survey, in IKMAA&apos;s
          clearance records, or in its casualty records. Counts are attached automatically from the official tables.
        </p>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div role="note" className="rounded-lg border-l-4 border-[var(--safety-accent)] bg-surface p-4 text-sm leading-relaxed text-ink">
          <strong className="font-semibold">Learn what they look like — then never go near one.</strong> The photographs show real examples, some
          as they were found. Mines in the field are often buried, rusted, broken or overgrown and may look nothing like these pictures, so
          never try to confirm what an object is by getting closer. Treat any unknown object as dangerous: do not touch it, move away, and
          call <a className="font-semibold underline" href="tel:182">182</a>.
        </div>

        <nav aria-label="Categories" className="mt-8 flex flex-wrap gap-2 text-sm">
          {categories
            .filter((c) => hazards.some((h) => h.category === c.id))
            .map((c) => (
              <a key={c.id} href={`#${c.id}`} className="rounded-full border border-rule bg-surface px-3 py-1 text-ink-2 hover:border-rule-strong hover:text-ink">
                {c.label} <span className="text-ink-3">({hazards.filter((h) => h.category === c.id).length})</span>
              </a>
            ))}
        </nav>

        {categories.map((c) => {
          const items = hazards.filter((h) => h.category === c.id);
          if (!items.length) return null;
          return (
            <section key={c.id} id={c.id} className="scroll-mt-24 py-10">
              <h2 className="font-serif text-2xl font-semibold text-ink">{c.label}</h2>
              <p className="mt-2 max-w-3xl text-sm text-ink-2">{c.description}</p>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((h) => {
                  const d24 = h.destroyed_by_year["2024"];
                  const d25 = h.destroyed_by_year["2025"];
                  const victims = h.victim_records.reduce((s, v) => s + v.victims, 0);
                  return (
                    <li key={h.id}>
                      <Link href={`/hazards/${h.id}`} className="flex h-full flex-col overflow-hidden rounded-lg border border-rule bg-surface transition-colors hover:border-rule-strong">
                        {h.images[0] ? (
                          <div className="relative">
                            <Image src={h.images[0].src} alt={h.images[0].alt} width={h.images[0].width} height={h.images[0].height} sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className={`aspect-[4/3] w-full ${fitClass(h.images[0])}`} />
                            <span className="absolute left-2 top-2 rounded bg-ink/80 px-1.5 py-0.5 text-[0.68rem] font-medium text-white">{CONTEXT_LABEL[h.images[0].context]}</span>
                          </div>
                        ) : (
                          <div className="grid aspect-[4/3] place-items-center bg-surface-2 px-6 text-center text-xs text-ink-3">No photograph with a verifiable licence yet</div>
                        )}
                        <div className="flex flex-1 flex-col p-5">
                        <p className="eyebrow">{h.type_label}</p>
                        <p className="mt-2 font-serif text-xl font-semibold text-ink">{h.name}</p>
                        {h.alt_names.length ? <p className="text-xs text-ink-3">Also: {h.alt_names.join(", ")}</p> : null}
                        <p className="mt-2 text-sm text-ink-2">{h.summary}</p>
                        <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <dt className="text-ink-3">Origin (as documented)</dt>
                            <dd className="text-ink">{h.origin?.country ?? "Not documented"}</dd>
                          </div>
                          <div>
                            <dt className="text-ink-3">Recorded in clearance</dt>
                            <dd className="tabular text-ink">
                              {d24 || d25 ? [d24 ? `${fmtInt(d24)} (2024)` : null, d25 ? `${fmtInt(d25)} (2025)` : null].filter(Boolean).join(" · ") : "—"}
                            </dd>
                          </div>
                          {victims ? (
                            <div className="col-span-2">
                              <dt className="text-ink-3">Casualty records naming it, 2023–2025</dt>
                              <dd className="tabular text-ink">{victims} {victims === 1 ? "person" : "people"}</dd>
                            </div>
                          ) : null}
                        </dl>
                        <div className="mt-auto pt-4">
                          <ConfidenceBadge level={h.confidence} compact />
                        </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
