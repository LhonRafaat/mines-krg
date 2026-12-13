"use client";

import { useState } from "react";

export interface HBarDatum {
  label: string;
  value: number;
  note?: string;
  href?: string;
}

/** One-series horizontal bars (ranking). Value at the bar tip; hairline baseline. */
export function HBarChart({ data, color = "#2a78d6", shareOf }: { data: HBarDatum[]; color?: string; /** show each value's share of this total */ shareOf?: number }) {
  const format = (n: number) => `${n.toLocaleString("en-GB")}${shareOf ? ` (${Math.round((n / shareOf) * 100)}%)` : ""}`;
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="space-y-1.5" role="list">
      {data.map((d, i) => (
        <li
          key={d.label}
          className="grid grid-cols-[minmax(8rem,14rem)_1fr] items-center gap-3 text-sm"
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
          <span className="flex items-center gap-2">
            <span
              className="block h-[14px] rounded-r-[4px]"
              style={{ width: `${Math.max(0.5, (d.value / max) * 82)}%`, background: color, opacity: hover !== null && hover !== i ? 0.45 : 1 }}
              aria-hidden
            />
            <span className="tabular whitespace-nowrap text-xs text-ink">{format(d.value)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
