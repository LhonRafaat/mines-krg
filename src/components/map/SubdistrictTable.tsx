"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { fmtInt, fmtKm2 } from "@/lib/format";
import { shortLabel } from "@/lib/labels";
import type { MapBundle } from "@/lib/data";

type SortKey = "name" | "district" | "y2025" | "share" | "areas" | "sha" | "y2023";

/** Accessible twin of the subdistrict layer: every mapped value, sortable and selectable. */
export function SubdistrictTable({ bundle, selectedPcode, onSelect }: { bundle: MapBundle; selectedPcode: string | null; onSelect: (pcode: string) => void }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "y2025", dir: -1 });
  const [showEmpty, setShowEmpty] = useState(false);
  const years = bundle.subdistricts.years;
  const latest = String(years[years.length - 1]);
  const first = String(years[0]);
  const rows = useMemo(
    () =>
      Object.values(bundle.subdistricts.by_pcode).map((s) => {
        const t = s.by_year[latest];
        return {
          pcode: s.pcode,
          name: s.name,
          district: shortLabel(s.map_unit_id),
          ikmaa: s.ikmaa_subdistricts.map((n) => n.replace(/ \(.*\)$/, "")).join(", "),
          y2025: t?.total_area_m2 ?? 0,
          y2023: s.by_year[first]?.total_area_m2 ?? 0,
          share: t ? (t.total_area_m2 / 1e6 / s.area_km2) * 100 : 0,
          areas: t ? t.cha_count + t.sha_count : 0,
          sha: t?.sha_area_m2 ?? 0,
        };
      }),
    [bundle, latest, first],
  );
  const visible = rows.filter((r) => showEmpty || r.y2025 > 0 || r.y2023 > 0);
  const sorted = [...visible].sort((a, b) => {
    const av = a[sort.key], bv = b[sort.key];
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
  const unplacedTotal = Object.values(bundle.subdistricts.unplaced).reduce((s, u) => s + (u[latest]?.total_area_m2 ?? 0), 0);

  return (
    <div className="overflow-x-auto">
      <table className="table-atlas min-w-[820px]">
        <caption className="sr-only">Recorded anti-personnel mine hazard area by official subdistrict</caption>
        <thead>
          <tr>
            {header("name", "Subdistrict", false)}
            {header("district", "District", false)}
            <th>IKMAA subdistrict(s)</th>
            {header("y2025", `${latest} km²`)}
            {header("areas", "Hazardous areas")}
            {header("share", "% of land")}
            {header("sha", "of which suspected, km²")}
            {header("y2023", `${first} km²*`)}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.pcode} className={r.pcode === selectedPcode ? "bg-surface-2" : ""}>
              <td>
                <button type="button" className="text-left font-medium text-link underline decoration-1 underline-offset-2" onClick={() => onSelect(r.pcode)}>
                  {r.name}
                </button>
              </td>
              <td className="text-ink-2">{r.district}</td>
              <td className="text-ink-2">{r.ikmaa || "—"}</td>
              <td className="num font-semibold">{km(r.y2025)}</td>
              <td className="num">{r.areas ? fmtInt(r.areas) : "—"}</td>
              <td className="num">{r.y2025 ? `${r.share.toLocaleString("en-GB", { maximumFractionDigits: 2 })}%` : "—"}</td>
              <td className="num">{km(r.sha)}</td>
              <td className="num">{km(r.y2023)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-3">
        <button type="button" className="link" onClick={() => setShowEmpty((v) => !v)}>
          {showEmpty ? "Hide subdistricts with nothing listed" : "Also show subdistricts with nothing listed"}
        </button>
        <span>
          {fmtKm2(unplacedTotal)} ({latest}) could not be placed in a subdistrict and is counted in the district table only. * The {first} list does
          not fully match that report&apos;s district table (
          <Link href="/sources#discrepancy-ikmaa-annex-vs-table4" className="link">
            details
          </Link>
          ).
        </span>
      </div>
    </div>
  );
}
