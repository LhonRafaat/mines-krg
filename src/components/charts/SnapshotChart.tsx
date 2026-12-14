"use client";

import { useState } from "react";
import { useWidth } from "./useWidth";

export interface Snapshot {
  id: string;
  year: number; // position on the time axis
  dateLabel: string;
  km2: number;
  qualifier?: string | null;
  kind: "survey" | "official";
  method: string;
  source: string;
}

/**
 * Recorded contamination over time as UNCONNECTED dots: each figure comes from a different
 * survey method, so drawing a line between them would imply a comparability that does not exist.
 */
export function SnapshotChart({ data, height: minHeight = 260 }: { data: Snapshot[]; height?: number }) {
  const [hover, setHover] = useState<string | null>(null);
  // drawn at the rendered width; wide containers keep the 680-wide design's proportions
  const [box, W] = useWidth<HTMLDivElement>(680);
  const height = Math.max(minHeight, Math.round((W * minHeight) / 680));
  const padL = 48;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const minYear = 1990;
  const maxYear = 2026;
  const maxV = 800;
  const x = (yr: number) => padL + ((yr - minYear) / (maxYear - minYear)) * (W - padL - padR);
  const y = (v: number) => padT + (1 - v / maxV) * (height - padT - padB);
  const yTicks = [0, 200, 400, 600, 800];
  const xTicks = [1990, 2000, 2010, 2020];
  const h = data.find((d) => d.id === hover);

  return (
    <div ref={box} className="relative">
      <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} className="block" role="img" aria-label="Recorded contaminated area in the Kurdistan Region at different dates, from different survey methods">
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke={t === 0 ? "#c3c2b7" : "#e1e0d9"} />
            <text x={padL - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="#6b6a65" className="tabular">
              {t}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <text key={t} x={x(t)} y={height - 8} textAnchor="middle" fontSize="11" fill="#6b6a65">
            {t}
          </text>
        ))}
        {data.map((d) => (
          <g key={d.id}>
            <circle
              cx={x(d.year)}
              cy={y(d.km2)}
              r={6}
              fill={d.kind === "official" ? "#2a78d6" : "#fcfcfb"}
              stroke={d.kind === "official" ? "#fcfcfb" : "#2a78d6"}
              strokeWidth={d.kind === "official" ? 2 : 2.5}
              tabIndex={0}
              role="graphics-symbol"
              aria-label={`${d.dateLabel}: ${d.qualifier ?? ""}${d.km2} km², ${d.method}`}
              onMouseEnter={() => setHover(d.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(d.id)}
              onBlur={() => setHover(null)}
            />
            <circle cx={x(d.year)} cy={y(d.km2)} r={14} fill="transparent" onMouseEnter={() => setHover(d.id)} onMouseLeave={() => setHover(null)} />
          </g>
        ))}
        {/* selective direct labels: extremes and the latest value */}
        {data
          .filter((d) => d.id === "ilis-2006" || d.id === "art7-2025" || d.id === "general-survey")
          .map((d) => (
            <text key={d.id} x={x(d.year) + (d.year > 2020 ? -10 : 10)} y={y(d.km2) - 12} textAnchor={d.year > 2020 ? "end" : "start"} fontSize="11.5" fill="#1c1b19" fontWeight={600} className="tabular">
              {d.qualifier ?? ""}
              {d.km2.toLocaleString("en-GB")} km²
            </text>
          ))}
      </svg>
      {h && (
        <div className="pointer-events-none absolute left-14 right-2 top-2 max-w-xs rounded-md border border-rule bg-surface px-3 py-2 text-xs shadow-md">
          <p className="font-semibold text-ink">
            {h.dateLabel}: {h.qualifier ?? ""}
            {h.km2.toLocaleString("en-GB")} km²
          </p>
          <p className="mt-0.5 text-ink-2">{h.method}</p>
          <p className="mt-0.5 text-ink-3">{h.source}</p>
        </div>
      )}
    </div>
  );
}
