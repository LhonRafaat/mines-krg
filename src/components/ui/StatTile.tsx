import type { ReactNode } from "react";
import type { Confidence } from "@/lib/types";
import { ConfidenceBadge } from "./ConfidenceBadge";

/** label · value · reporting period · source — the stat-tile contract used across the site. */
export function StatTile({
  label,
  value,
  unit,
  period,
  confidence,
  cite,
  note,
}: {
  label: string;
  value: string;
  unit?: string;
  period: string;
  confidence: Confidence;
  cite: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-rule bg-surface p-5">
      <p className="text-sm font-medium text-ink-2">{label}</p>
      <p className="text-3xl font-semibold tracking-tight text-ink sm:text-[2.1rem]">
        {value}
        {unit ? <span className="ml-1 text-lg font-medium text-ink-2">{unit}</span> : null}
      </p>
      <p className="text-xs text-ink-3">{period}</p>
      {note ? <div className="text-xs leading-relaxed text-ink-2">{note}</div> : null}
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <ConfidenceBadge level={confidence} compact />
        {cite}
      </div>
    </div>
  );
}
