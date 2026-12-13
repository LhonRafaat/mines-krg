import Link from "next/link";
import { getDiscrepancy, getObservations } from "@/lib/data";
import { fmtDate, fmtObservation } from "@/lib/format";
import { Cite } from "./Cite";
import { ConfidenceBadge } from "./ConfidenceBadge";

const STATUS_LABEL = { unresolved: "Unresolved", "partly-explained": "Partly explained", explained: "Explained" } as const;

/** Shows every conflicting value side by side, with its source. Never picks one silently. */
export function DiscrepancyNote({ id, compact = false }: { id: string; compact?: boolean }) {
  const d = getDiscrepancy(id);
  if (!d) throw new Error(`unknown discrepancy ${id}`);
  const obs = getObservations().filter((o) => o.discrepancy_id === id);
  return (
    <aside className="rounded-lg border border-dashed border-rule-strong bg-surface-2/60 p-4 text-sm" aria-label={`Sources disagree: ${d.title}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden className="font-mono text-ink">≠</span>
        <p className="font-semibold text-ink">Sources disagree: {d.title}</p>
        <span className="rounded-full border border-rule px-2 py-0.5 text-[0.7rem] text-ink-2">{STATUS_LABEL[d.status]}</span>
      </div>
      {obs.length === 0 && <p className="mt-2 leading-relaxed text-ink">{d.summary}</p>}
      {obs.length > 0 && (
        <ul className="mt-3 space-y-2">
          {obs.map((o) => (
            <li key={o.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="font-semibold tabular text-ink">{fmtObservation(o)}</span>
              <span className="text-ink-3">as of {fmtDate(o.period.as_of ?? o.period.end)}</span>
              <ConfidenceBadge level={o.confidence} compact />
              <Cite id={o.source_id} locator={o.locator} />
            </li>
          ))}
        </ul>
      )}
      {!compact && <p className="mt-3 leading-relaxed text-ink-2">{d.explanation}</p>}
      <Link href={`/sources#discrepancy-${d.id}`} className="link mt-2 inline-block text-xs">
        All recorded discrepancies
      </Link>
    </aside>
  );
}
