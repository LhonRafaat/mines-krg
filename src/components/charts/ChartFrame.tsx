"use client";

import { useState, type ReactNode } from "react";

/** Title, legend, chart/table toggle and source line shared by every chart. */
export function ChartFrame({
  title,
  subtitle,
  legend,
  table,
  source,
  children,
}: {
  title: string;
  subtitle?: string;
  legend?: { label: string; color: string; shape?: "square" | "dot" | "ring" }[];
  table: ReactNode;
  source: ReactNode;
  children: ReactNode;
}) {
  const [showTable, setShowTable] = useState(false);
  return (
    <figure className="min-w-0 rounded-lg border border-rule bg-surface p-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0">
          <figcaption className="font-semibold text-ink">{title}</figcaption>
          {subtitle ? <p className="mt-0.5 text-sm text-ink-2">{subtitle}</p> : null}
        </div>
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          aria-pressed={showTable}
          className="ml-auto rounded border border-rule px-2 py-1 text-xs text-ink-2 hover:border-rule-strong hover:text-ink"
        >
          {showTable ? "Show chart" : "Show table"}
        </button>
      </div>
      {legend && legend.length > 1 && !showTable ? (
        <ul className="mt-3 flex flex-wrap gap-4 text-xs text-ink-2">
          {legend.map((l) => (
            <li key={l.label} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className={`inline-block h-3 w-3 ${l.shape === "dot" ? "rounded-full" : l.shape === "ring" ? "rounded-full border-2 bg-transparent" : "rounded-[3px]"}`}
                style={l.shape === "ring" ? { borderColor: l.color } : { background: l.color }}
              />
              {l.label}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-4">{showTable ? <div className="overflow-x-auto">{table}</div> : children}</div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-rule pt-3 text-xs text-ink-3">{source}</div>
    </figure>
  );
}
