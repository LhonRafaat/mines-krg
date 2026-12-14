"use client";

import { useState } from "react";
import { useWidth } from "./useWidth";

export interface ColumnSeries {
  key: string;
  label: string;
  color: string; // validated series colour (see docs/research/04-map-design.md)
}

export interface ColumnDatum {
  category: string;
  values: Record<string, number>;
}

const fmt = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: 2 });

/** Round tick step (1, 2, 2.5 or 5 × 10ⁿ) giving about four intervals. */
function niceStep(max: number) {
  if (max <= 0) return 1;
  const raw = max / 4;
  const exp = 10 ** Math.floor(Math.log10(raw));
  const f = raw / exp;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * exp;
}

/**
 * Grouped or stacked columns. Marks: ≤24px wide, 4px rounded data end, square baseline,
 * 2px surface gap between touching fills, hairline grid, hover/focus tooltip.
 */
export function ColumnChart({
  data,
  series,
  stacked = false,
  unit = "",
  height: minHeight = 220,
  format = "decimal",
  valueLabel: customLabel,
}: {
  data: ColumnDatum[];
  series: ColumnSeries[];
  stacked?: boolean;
  unit?: string;
  height?: number;
  /** serialisable formats, usable from server components */
  format?: "decimal" | "int" | "compact";
  /** custom formatter — only from client components */
  valueLabel?: (n: number) => string;
}) {
  const valueLabel =
    customLabel ??
    ((n: number) =>
      format === "int" ? String(Math.round(n)) : format === "compact" ? (n >= 1e6 ? `${(n / 1e6).toLocaleString("en-GB", { maximumFractionDigits: 2 })}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n)) : fmt(n));
  const [hover, setHover] = useState<{ i: number; key?: string } | null>(null);
  // drawn at the rendered width; wide containers keep the 820-wide design's proportions
  const [box, W] = useWidth<HTMLDivElement>(820);
  const height = Math.max(minHeight, Math.round((W * minHeight) / 820));
  const totals = data.map((d) => (stacked ? series.reduce((s, x) => s + (d.values[x.key] ?? 0), 0) : Math.max(...series.map((x) => d.values[x.key] ?? 0))));
  const step = niceStep(Math.max(...totals));
  const max = Math.max(step, Math.ceil(Math.max(...totals) / step) * step);
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step);
  const padL = 48;
  const padB = 28;
  const padT = 12;
  const plotW = W - padL - 8;
  const plotH = height - padB - padT;
  const band = plotW / data.length;
  const barW = Math.min(24, (band * 0.7) / (stacked ? 1 : series.length));
  const y = (v: number) => padT + plotH - (v / max) * plotH;

  return (
    <div ref={box} className="relative">
      <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} className="block" role="img" aria-label={`Chart: ${series.map((s) => s.label).join(", ")} by ${data.map((d) => d.category).join(", ")}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - 8} y1={y(t)} y2={y(t)} stroke={t === 0 ? "#c3c2b7" : "#e1e0d9"} strokeWidth={1} />
            <text x={padL - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="#6b6a65" className="tabular">
              {valueLabel(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = padL + band * i + band / 2;
          let stackBase = 0;
          return (
            <g key={d.category}>
              {series.map((s, si) => {
                const v = d.values[s.key] ?? 0;
                if (v <= 0) return null;
                const x = stacked ? cx - barW / 2 : cx - (barW * series.length + 2 * (series.length - 1)) / 2 + si * (barW + 2);
                const top = stacked ? y(stackBase + v) : y(v);
                const bottom = stacked ? y(stackBase) : y(0);
                const isTop = !stacked || si === series.length - 1 || series.slice(si + 1).every((n) => !(d.values[n.key] > 0));
                stackBase += stacked ? v : 0;
                const h = Math.max(0, bottom - top - (stacked && si > 0 ? 2 : 0)); // 2px surface gap
                const r = isTop ? Math.min(4, h / 2, barW / 2) : 0;
                const path = `M${x},${top + h} L${x},${top + r} Q${x},${top} ${x + r},${top} L${x + barW - r},${top} Q${x + barW},${top} ${x + barW},${top + r} L${x + barW},${top + h} Z`;
                const active = hover?.i === i && (!hover.key || hover.key === s.key);
                return (
                  <path
                    key={s.key}
                    d={path}
                    fill={s.color}
                    opacity={hover && !active ? 0.45 : 1}
                    tabIndex={0}
                    role="graphics-symbol"
                    aria-label={`${d.category}, ${s.label}: ${valueLabel(v)}${unit}`}
                    onMouseEnter={() => setHover({ i, key: s.key })}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover({ i, key: s.key })}
                    onBlur={() => setHover(null)}
                  />
                );
              })}
              <text x={cx} y={height - 8} textAnchor="middle" fontSize="12" fill="#52514e">
                {d.category}
              </text>
              {/* value at the cap (selective: totals only) */}
              <text x={cx} y={y(totals[i]) - 6} textAnchor="middle" fontSize="11" fill="#1c1b19" fontWeight={600} className="tabular">
                {stacked || series.length === 1 ? `${valueLabel(totals[i])}${unit}` : ""}
              </text>
            </g>
          );
        })}
      </svg>
      {hover && (
        <div className="pointer-events-none absolute right-2 top-0 rounded-md border border-rule bg-surface px-2.5 py-1.5 text-xs shadow-md">
          <p className="font-semibold text-ink">{data[hover.i].category}</p>
          {series.map((s) => (
            <p key={s.key} className="flex items-center gap-1.5 text-ink-2">
              <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-[2px]" style={{ background: s.color }} />
              {s.label}: <span className="tabular text-ink">{valueLabel(data[hover.i].values[s.key] ?? 0)}{unit}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
