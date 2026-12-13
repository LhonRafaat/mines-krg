"use client";

import type { MapBundle } from "@/lib/data";

export const TOGGLEABLE = ["ap-contamination", "sha-presence", "improvised-mines", "casualties", "handovers", "districts", "kri-outline", "governorates", "terrain"] as const;
export const DEFAULT_LAYERS: Record<string, boolean> = {
  "ap-contamination": true,
  "sha-presence": true,
  "improvised-mines": false,
  casualties: false,
  handovers: false,
  districts: true,
  "kri-outline": true,
  governorates: true,
  terrain: true,
};

const STATUS_LABEL: Record<string, string> = {
  "aggregate-only": "Totals only",
  "not-public": "Not public",
  "not-applicable": "Not shown by design",
  "not-yet-available": "Not yet available",
};

export function LayerPanel({ bundle, layers, onToggle, yearView }: { bundle: MapBundle; layers: Record<string, boolean>; onToggle: (id: string) => void; yearView: boolean }) {
  return (
    <div className="space-y-4">
      {bundle.groups.map((g) => {
        const items = bundle.layers.filter((l) => l.group === g.id);
        if (!items.length) return null;
        return (
          <fieldset key={g.id}>
            <legend className="eyebrow mb-1.5">{g.label}</legend>
            <ul className="space-y-1">
              {items.map((l) => {
                const toggleable = (TOGGLEABLE as readonly string[]).includes(l.id);
                if (l.status === "available" && toggleable) {
                  const needsYear = ["ap-contamination", "sha-presence", "improvised-mines", "casualties", "handovers"].includes(l.id);
                  const only2025 = l.id === "improvised-mines" || l.id === "handovers";
                  return (
                    <li key={l.id}>
                      <label className="flex cursor-pointer items-start gap-2 text-sm text-ink" title={l.description}>
                        <input type="checkbox" className="mt-1 accent-[#1c1b19]" checked={!!layers[l.id]} onChange={() => onToggle(l.id)} />
                        <span>
                          {l.title}
                          {needsYear && !yearView ? <span className="block text-xs text-ink-3">Shown for 2023–2025 views</span> : null}
                          {only2025 ? <span className="block text-xs text-ink-3">2025 data</span> : null}
                        </span>
                      </label>
                    </li>
                  );
                }
                if (l.status === "available") {
                  return (
                    <li key={l.id} className="flex items-start gap-2 text-sm text-ink-2" title={l.description}>
                      <span aria-hidden className="mt-0.5 text-ink-3">◷</span>
                      <span>
                        {l.title}
                        <span className="block text-xs text-ink-3">Follows the timeline</span>
                      </span>
                    </li>
                  );
                }
                return (
                  <li key={l.id}>
                    <details className="group text-sm text-ink-3">
                      <summary className="flex cursor-pointer list-none items-start gap-2">
                        <span aria-hidden className="mt-0.5">⊘</span>
                        <span>
                          {l.title}{" "}
                          <span className="rounded-full border border-rule px-1.5 py-px text-[0.68rem] text-ink-2">{STATUS_LABEL[l.status]}</span>
                        </span>
                      </summary>
                      <p className="mt-1 pl-6 text-xs leading-relaxed text-ink-2">
                        {l.description}
                        {l.requested ? " To be requested from IKMAA." : ""}
                      </p>
                    </details>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        );
      })}
    </div>
  );
}
