import { CONFIDENCE_TEXT } from "@/lib/classes";
import type { Confidence } from "@/lib/types";

const GLYPH: Record<Confidence, string> = { HIGH: "●●●", MEDIUM: "●●○", LOW: "●○○", UNKNOWN: "○○○" };

/** Confidence is shown as a filled-dot scale plus a word — never by colour alone. */
export function ConfidenceBadge({ level, compact = false }: { level: Confidence; compact?: boolean }) {
  const info = CONFIDENCE_TEXT[level];
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-rule bg-surface px-2 py-0.5 text-[0.72rem] font-medium text-ink-2"
      title={`${info.label} confidence — ${info.description}`}
    >
      <span aria-hidden className="tracking-[-0.15em] text-ink">{GLYPH[level]}</span>
      <span>{compact ? info.label : `${info.label} confidence`}</span>
    </span>
  );
}
