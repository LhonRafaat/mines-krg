"use client";

import { useState } from "react";

export interface HBarDatum {
  label: string;
  value: number;
  note?: string;
  href?: string;
}

/**
 * One-series horizontal bars (ranking). Value at the bar tip; hairline baseline.
 * Label beside the bar when the chart is at least 28rem wide, above it when narrower (phones).
 */
export function HBarChart({ data, color = "#2a78d6", shareOf }: { data: HBarDatum[]; color?: string; /** show each value's share of this total */ shareOf?: number }) {
  const format = (n: number) => `${n.toLocaleString("en-GB")}${shareOf ? ` (${Math.round((n / shareOf) * 100)}%)` : ""}`;
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  // room kept at the end of every row for the value text, so the longest bar never squeezes it
  const reserve = shareOf ? "6.5rem" : "4.5rem";
  return (
    <ul className="@container space-y-1.5" role="list">
      {data.map((d, i) => (
        <li
          key={d.label}
          className="grid grid-cols-1 gap-x-3 gap-y-0.5 text-sm @md:grid-cols-[minmax(8rem,14rem)_minmax(0,1fr)] @md:items-center"
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(null)}
        >
          <span className="truncate text-ink-2" title={d.note ?? d.label}>
            {d.href ? (
              <a href={d.href} className="hover:text-ink hover:underline">
                {d.label}
              </a>
            ) : (
              d.label
            )}
          </span>
          <span className="flex min-w-0 items-center gap-2">
            <span
              className="block h-[14px] shrink-0 rounded-r-[4px]"
              style={{ width: `max(2px, calc((100% - ${reserve}) * ${d.value / max}))`, background: color, opacity: hover !== null && hover !== i ? 0.45 : 1 }}
              aria-hidden
            />
            <span className="tabular whitespace-nowrap text-xs text-ink">{format(d.value)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
