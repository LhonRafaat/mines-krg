import type { Metadata } from "next";
import Link from "next/link";
import { Cite } from "@/components/ui/Cite";
import { ConfidenceBadge } from "@/components/ui/ConfidenceBadge";
import { PageHeader, Section } from "@/components/ui/PageHeader";
import { getDiscrepancies, getObservations, getRelease, getSources } from "@/lib/data";
import { fmtDate, fmtObservation } from "@/lib/format";

export const metadata: Metadata = {
  title: "Sources",
  description: "Every source used by the archive — what it provides, how current and precise it is, its limitations — and every recorded disagreement between sources.",
};

const TIERS: { id: string; label: string; description: string }[] = [
  { id: "official-kri", label: "Official — Kurdistan Region / Government of Iraq", description: "IKMAA and Government of Iraq reports, presentations and press releases." },
  { id: "un-treaty", label: "Treaty bodies", description: "Analysis by Mine Ban Treaty committees of Iraq's reporting." },
  { id: "un", label: "United Nations", description: "UNMAS and UN programme records." },
  { id: "mine-action-research", label: "Mine action research", description: "Independent monitoring by Mine Action Review and the Landmine and Cluster Munition Monitor." },
  { id: "mine-action-ngo", label: "Mine action organisations", description: "Operators' own publications." },
  { id: "reference", label: "Reference data", description: "Boundary datasets and ordnance identification references." },
  { id: "historical", label: "Historical reports", description: "Field reports and articles from the 1990s." },
  { id: "media", label: "Media reports", description: "News reports quoting officials. Used only where no official figure exists, or to show a disagreement." },
];

const STATUS = { unresolved: "Unresolved", "partly-explained": "Partly explained", explained: "Explained" } as const;

export default function SourcesPage() {
  const sources = getSources();
  const discrepancies = getDiscrepancies();
  const observations = getObservations();
  const release = getRelease();

  return (
    <>
      <PageHeader eyebrow="Sources and provenance" title="Where every figure comes from">
        <p>
          {sources.length} sources, grouped by type. Each entry says what the source provides, how precise and current it is, whether it is
          suitable for public display, and its limitations. Downloadable documents are hashed (SHA-256) when retrieved so any extraction can
          be checked against the same file. This page describes data release <span className="font-mono text-sm">{release.release_id}</span>.
        </p>
      </PageHeader>

      <nav aria-label="Source types" className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 text-sm sm:px-6">
        {TIERS.filter((t) => sources.some((s) => s.tier === t.id)).map((t) => (
          <a key={t.id} href={`#tier-${t.id}`} className="rounded-full border border-rule bg-surface px-3 py-1 text-ink-2 hover:border-rule-strong hover:text-ink">
            {t.label.split(" — ")[0]} <span className="text-ink-3">({sources.filter((s) => s.tier === t.id).length})</span>
          </a>
        ))}
        <a href="#discrepancies" className="rounded-full border border-ink bg-surface px-3 py-1 text-ink">
          Discrepancies ({discrepancies.length})
        </a>
      </nav>

      {TIERS.map((t) => {
        const list = sources.filter((s) => s.tier === t.id);
        if (!list.length) return null;
        return (
          <Section key={t.id} id={`tier-${t.id}`} title={t.label} intro={<p>{t.description}</p>}>
            <ul className="space-y-4">
              {list.map((s) => (
                <li key={s.id} id={s.id} className="scroll-mt-24 rounded-lg border border-rule bg-surface p-5 target:border-ink target:ring-1 target:ring-ink">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-xs text-ink-3">{s.id}</p>
                      <h3 className="mt-1 font-serif text-xl font-semibold leading-snug text-ink">{s.title}</h3>
                      <p className="mt-1 text-sm text-ink-2">
                        {s.publisher} · {s.published ? fmtDate(s.published, s.published_precision) : "undated"}
                        {s.published_note ? <span className="text-ink-3"> ({s.published_note})</span> : null}
                      </p>
                    </div>
                    <ConfidenceBadge level={s.confidence} />
                  </div>
                  <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm md:grid-cols-2">
                    <div>
                      <dt className="text-xs text-ink-3">Provides</dt>
                      <dd className="text-ink">
                        <ul className="list-disc space-y-0.5 pl-4">
                          {s.provides.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <dt className="text-xs text-ink-3">Geographic precision / GIS</dt>
                        <dd className="text-ink">{s.geographic_precision}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-3">Period covered</dt>
                        <dd className="text-ink">
                          {s.coverage ? `${s.coverage.from ? fmtDate(s.coverage.from) : "—"} – ${s.coverage.to ? fmtDate(s.coverage.to) : "—"}` : "n/a"}
                          {s.coverage?.as_of ? <span className="text-ink-3"> · status as of {fmtDate(s.coverage.as_of)}</span> : null}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-3">Suitable for public display</dt>
                        <dd className="text-ink">{s.public_display}</dd>
                      </div>
                    </div>
                    {s.limitations ? (
                      <div className="md:col-span-2">
                        <dt className="text-xs text-ink-3">Limitations</dt>
                        <dd className="text-ink-2">{s.limitations}</dd>
                      </div>
                    ) : null}
                    <div className="md:col-span-2">
                      <dt className="text-xs text-ink-3">How to cite</dt>
                      <dd className="text-ink-2">{s.citation}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-rule pt-3 text-xs text-ink-3">
                    <a href={s.url} className="link break-all" rel="noopener noreferrer" target="_blank">
                      {s.url}
                    </a>
                    <span>accessed {fmtDate(s.accessed)}</span>
                    {s.license ? <span>licence {s.license}</span> : null}
                    {s.retrieved ? (
                      <span className="font-mono" title={`Retrieved ${s.retrieved.retrieved_at}`}>
                        sha256 {s.retrieved.sha256.slice(0, 16)}…
                      </span>
                    ) : null}
                    <span>cited by {s.cited_by} records</span>
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        );
      })}

      <Section id="discrepancies" eyebrow="Discrepancy register" title="Where sources disagree" intro={<p>When sources disagree we keep both values, say which source each comes from, and explain the difference if we can. Nothing is averaged or silently replaced.</p>}>
        <ul className="space-y-4">
          {discrepancies.map((d) => {
            const obs = observations.filter((o) => o.discrepancy_id === d.id);
            return (
              <li key={d.id} id={`discrepancy-${d.id}`} className="scroll-mt-24 rounded-lg border border-dashed border-rule-strong bg-surface p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-ink">{d.title}</h3>
                  <span className="rounded-full border border-rule px-2 py-0.5 text-[0.7rem] text-ink-2">{STATUS[d.status]}</span>
                </div>
                <p className="mt-2 text-sm text-ink">{d.summary}</p>
                {obs.length ? (
                  <table className="table-atlas mt-3">
                    <thead>
                      <tr>
                        <th>Value</th>
                        <th>As of</th>
                        <th>Confidence</th>
                        <th>Source</th>
                      </tr>
                    </thead>
                    <tbody>
                      {obs.map((o) => (
                        <tr key={o.id}>
                          <td className="font-semibold tabular">{fmtObservation(o)}</td>
                          <td>{fmtDate(o.period.as_of ?? o.period.end)}</td>
                          <td>
                            <ConfidenceBadge level={o.confidence} compact />
                          </td>
                          <td>
                            <Cite id={o.source_id} locator={o.locator} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}
                <p className="mt-3 text-sm text-ink-2">
                  <span className="font-semibold text-ink">Explanation: </span>
                  {d.explanation}
                </p>
                <p className="mt-1 text-xs text-ink-3">How we display it: {d.display_rule}</p>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-sm text-ink-2">
          How confidence levels are assigned, and what we deliberately do not publish, is explained in the{" "}
          <Link href="/about" className="link">
            methodology
          </Link>
          .
        </p>
      </Section>
    </>
  );
}
