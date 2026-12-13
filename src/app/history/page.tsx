import type { Metadata } from "next";
import Link from "next/link";
import { Cite } from "@/components/ui/Cite";
import { ConfidenceBadge } from "@/components/ui/ConfidenceBadge";
import { DiscrepancyNote } from "@/components/ui/Discrepancy";
import { PageHeader } from "@/components/ui/PageHeader";
import { getHazardCatalogue, getTimeline } from "@/lib/data";

export const metadata: Metadata = {
  title: "History",
  description: "How landmine and explosive contamination developed in the Kurdistan Region of Iraq, from the 1960s to today — with sources and stated uncertainty.",
};

export default function HistoryPage() {
  const { periods, events, zones } = getTimeline();
  const categories = Object.fromEntries(getHazardCatalogue().categories.map((c) => [c.id, c.label]));

  return (
    <>
      <PageHeader eyebrow="History" title="How the Kurdistan Region became one of the most mined places on earth">
        <p>
          Sixty years of conflict, told through the sources that document it. Each event states how well it is documented and what is not
          known. Where no reliable geography exists, the map shows whole districts named in the sources — never invented boundaries.
        </p>
      </PageHeader>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[230px_1fr]">
        <nav aria-label="Periods" className="no-print lg:sticky lg:top-6 lg:self-start">
          <ol className="flex gap-2 overflow-x-auto pb-2 lg:block lg:space-y-0.5 lg:overflow-visible">
            {periods.map((p) => (
              <li key={p.id} className="shrink-0">
                <a href={`#${p.id}`} className="block rounded-md border border-rule bg-surface px-3 py-2 text-sm hover:border-rule-strong lg:border-0 lg:bg-transparent lg:px-2 lg:py-1.5 lg:hover:bg-surface-2">
                  <span className="block text-xs tabular text-ink-3">{p.range}</span>
                  <span className="text-ink">{p.label}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div>
          <ol className="relative border-l border-rule-strong">
            {periods.map((p) => {
              const periodEvents = events.filter((e) => e.period_id === p.id);
              const periodZones = zones.filter((z) => p.map.zone_ids?.includes(z.id) && z.period_id === p.id);
              return (
                <li key={p.id} id={p.id} className="scroll-mt-24 pb-14 pl-6 sm:pl-10">
                  <span aria-hidden className="absolute -left-[7px] mt-2 h-3.5 w-3.5 rounded-full border-2 border-paper bg-ink" />
                  <p className="text-sm font-semibold tabular text-ink-3">{p.range}</p>
                  <h2 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-ink">{p.label}</h2>
                  <p className="prose-atlas mt-3 max-w-3xl text-ink">{p.summary}</p>

                  <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-rule bg-surface p-3 text-sm">
                    <span aria-hidden className="text-history">◫</span>
                    <span className="text-ink-2">{p.map.caption}</span>
                    {p.map.kind !== "none" && (
                      <Link href={p.id === "current" ? "/map" : `/map?view=${p.id}`} className="ml-auto rounded-md border border-ink px-3 py-1 text-xs font-semibold text-ink hover:bg-ink hover:text-white">
                        View on the map
                      </Link>
                    )}
                  </div>
                  {periodZones.map((z) => (
                    <p key={z.id} className="mt-2 text-xs leading-relaxed text-ink-3">
                      <strong className="font-semibold text-ink-2">Why these areas: </strong>
                      {z.rationale} <ConfidenceBadge level={z.confidence} compact />
                    </p>
                  ))}

                  <ol className="mt-6 space-y-4">
                    {periodEvents.map((e) => (
                      <li key={e.id} id={e.id} className="scroll-mt-24 rounded-lg border border-rule bg-surface p-5">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <p className="text-sm font-semibold tabular text-ink-3">{e.date}</p>
                          <h3 className="font-serif text-xl font-semibold text-ink">{e.title}</h3>
                        </div>
                        <p className="mt-2 leading-relaxed text-ink">{e.description}</p>
                        <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                          <div>
                            <dt className="text-xs text-ink-3">Affected areas</dt>
                            <dd className="text-ink-2">{e.affected_areas}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-ink-3">Conflict</dt>
                            <dd className="text-ink-2">{e.conflict ?? "—"}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-ink-3">Types of contamination</dt>
                            <dd className="text-ink-2">{e.contamination_types.length ? e.contamination_types.map((t) => categories[t] ?? t).join(", ") : "—"}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-ink-3">Confidence</dt>
                            <dd>
                              <ConfidenceBadge level={e.confidence} compact />
                            </dd>
                          </div>
                        </dl>
                        {e.uncertainty ? (
                          <p className="mt-3 border-l-2 border-rule-strong pl-3 text-sm text-ink-2">
                            <span className="font-semibold text-ink">Uncertainty: </span>
                            {e.uncertainty}
                          </p>
                        ) : null}
                        {e.discrepancy_id ? (
                          <div className="mt-4">
                            <DiscrepancyNote id={e.discrepancy_id} compact />
                          </div>
                        ) : null}
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {e.sources.map((s) => (
                            <Cite key={s.id} id={s.id} locator={s.locator} />
                          ))}
                        </div>
                      </li>
                    ))}
                  </ol>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </>
  );
}
