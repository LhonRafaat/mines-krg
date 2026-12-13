"use client";

import { useMemo, useState } from "react";
import { fmtInt, fmtKm2 } from "@/lib/format";
import { shortLabel } from "@/lib/labels";
import type { MapBundle } from "@/lib/data";

type SortKey = "name" | "y2025" | "y2024" | "y2023" | "share" | "sha" | "victims";

/** The accessible twin of the map: every value the map encodes, readable and keyboard-selectable. */
export function DistrictTable({ bundle, selectedId, onSelect }: { bundle: MapBundle; selectedId: string | null; onSelect: (id: string) => void }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "y2025", dir: -1 });
  const rows = useMemo(
    () =>
      bundle.units.map((u) => {
        const v = (y: number) => bundle.contamination.by_year[y]?.by_map_unit[u.map_unit_id]?.total_area_m2 ?? 0;
        const sha = bundle.contamination.by_year[2025]?.by_map_unit[u.map_unit_id]?.sha_area_m2 ?? 0;
        const victims = bundle.casualties.years.reduce((s, y) => s + (bundle.casualties.by_year[y].by_map_unit[u.map_unit_id]?.total ?? 0), 0);
        return {
          id: u.map_unit_id,
          name: shortLabel(u.map_unit_id),
          gov: u.cod_ab_governorate,
          outside: u.role !== "kri",
          y2025: v(2025),
          y2024: v(2024),
          y2023: v(2023),
          share: (v(2025) / 1e6 / (bundle.unitAreas[u.map_unit_id] || 1)) * 100,
          sha,
          ied: bundle.contamination.improvised.by_map_unit[u.map_unit_id]?.area_m2 ?? 0,
          victims,
        };
      }),
    [bundle],
  );
  const sorted = [...rows].sort((a, b) => {
    const k = sort.key;
    const av = a[k], bv = b[k];
    return (typeof av === "string" ? av.localeCompare(bv as string) : (av as number) - (bv as number)) * sort.dir;
  });
  const header = (key: SortKey, label: string, num = true) => (
    <th className={num ? "num" : ""} aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" className="font-semibold hover:text-ink" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : num ? -1 : 1 }))}>
        {label}
        {sort.key === key ? (sort.dir === 1 ? " ↑" : " ↓") : ""}
      </button>
    </th>
  );
  const km = (m2: number) => (m2 ? fmtKm2(m2, { digits: 2 }).replace(" km²", "") : "—");

  return (
    <div className="overflow-x-auto">
      <table className="table-atlas min-w-[760px]">
        <caption className="sr-only">Recorded anti-personnel mine hazard area, improvised-mine area and casualties by district</caption>
        <thead>
          <tr>
            {header("name", "District", false)}
            <th>COD-AB governorate</th>
            {header("y2025", "2025 km²")}
            {header("y2024", "2024 km²")}
            {header("y2023", "2023 km²")}
            {header("share", "% of land 2025")}
            {header("sha", "of which suspected, 2025 km²")}
            <th className="num">Improvised mines 2025</th>
            {header("victims", "Killed or injured 2023–25")}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.id} className={r.id === selectedId ? "bg-surface-2" : ""}>
              <td>
                <button type="button" className="text-left font-medium text-link underline decoration-1 underline-offset-2" onClick={() => onSelect(r.id)}>
                  {r.name}
                </button>
              </td>
              <td className="text-ink-2">
                {r.gov}
                {r.outside ? <span className="text-ink-3"> *</span> : null}
              </td>
              <td className="num font-semibold">{km(r.y2025)}</td>
              <td className="num">{km(r.y2024)}</td>
              <td className="num">{km(r.y2023)}</td>
              <td className="num">{r.y2025 ? `${r.share.toLocaleString("en-GB", { maximumFractionDigits: 2 })}%` : "—"}</td>
              <td className="num">{km(r.sha)}</td>
              <td className="num">{r.ied ? `${fmtInt(r.ied)} m²` : "—"}</td>
              <td className="num">{r.victims || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-ink-3">
        * Reported by IKMAA but outside the Duhok, Erbil and Sulaymaniyah governorates in the COD-AB boundary dataset. Source: Iraq Article 7 reports
        (covering 2023, 2024, 2025), IKMAA tables; district totals verified against each report&apos;s printed totals.
      </p>
    </div>
  );
}
