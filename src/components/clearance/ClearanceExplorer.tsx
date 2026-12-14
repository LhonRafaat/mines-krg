"use client";

import { useMemo, useState } from "react";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { ColumnChart } from "@/components/charts/ColumnChart";
import { SourceChip } from "@/components/ui/SourceChip";
import { fmtInt, fmtKm2 } from "@/lib/format";
import type { Clearance, DeviceModelRow } from "@/lib/types";

const IMPLEMENTER_DIRECTORATE: Record<string, string | null> = { DMAC: "Duhok", EMAC: "Erbil", SMAC: "Slemani", GMAC: "Slemani", HMAC: "Slemani", MAG: null };
const HAZARD_FILTERS = [
  { id: "all", label: "All types" },
  { id: "ap", label: "Anti-personnel mines" },
  { id: "at", label: "Anti-tank mines" },
  { id: "ill", label: "Illumination mines" },
  { id: "ied", label: "Improvised mines" },
  { id: "uxo", label: "UXO and other items" },
] as const;
type HazardFilter = (typeof HAZARD_FILTERS)[number]["id"];

function rowHazard(r: DeviceModelRow): Exclude<HazardFilter, "all"> {
  if (r.category === "Landmines") return r.subcategory === "Anti-Tank" ? "at" : r.subcategory === "Illumination" ? "ill" : "ap";
  if (r.category === "IED") return "ied";
  return "uxo";
}

export function ClearanceExplorer({ clearance, models, sources, hazardNames }: { clearance: Clearance; models: DeviceModelRow[]; sources: Record<string, string>; hazardNames: Record<string, string> }) {
  const [year, setYear] = useState(String(clearance.years[clearance.years.length - 1]));
  const [directorate, setDirectorate] = useState("all");
  const [operator, setOperator] = useState("all");
  const [hazard, setHazard] = useState<HazardFilter>("all");

  const yr = clearance.by_year[year];
  const dirs = Object.keys(yr.by_directorate);
  const dirRows = Object.values(yr.by_directorate).filter((d) => directorate === "all" || d.directorate === directorate);
  const impl = yr.devices_by_implementer.filter((r) => (directorate === "all" || r.directorate === directorate) && (operator === "all" || r.implementer === operator));
  const sum = (k: "ap" | "at" | "ill" | "ied" | "uxo") => impl.reduce((s, r) => s + r[k], 0);
  const cleared = dirRows.reduce((s, d) => s + d.area_cleared_m2, 0);
  const reduced = dirRows.reduce((s, d) => s + d.area_reduced_m2, 0);

  const modelRows = useMemo(() => {
    const rows = models.filter((r) => {
      if (String(r.year) !== year) return false;
      if (operator !== "all" && r.implementer !== operator) return false;
      if (directorate !== "all") {
        const d = r.directorate ?? IMPLEMENTER_DIRECTORATE[r.implementer];
        if (d !== directorate) return false;
      }
      return hazard === "all" || rowHazard(r) === hazard;
    });
    const agg = new Map<string, { label: string; hazardId: string | null; category: string; count: number }>();
    for (const r of rows) {
      const key = r.hazard_type_id ?? `${r.category}: ${r.model}`;
      const e = agg.get(key) ?? { label: r.hazard_type_id ? hazardNames[r.hazard_type_id] : `${r.category}: ${r.model}`, hazardId: r.hazard_type_id, category: r.category, count: 0 };
      e.count += r.count;
      agg.set(key, e);
    }
    return [...agg.values()].sort((a, b) => b.count - a.count);
  }, [models, year, operator, directorate, hazard, hazardNames]);

  const select = (label: string, value: string, set: (v: string) => void, options: { id: string; label: string }[]) => (
    <label className="flex flex-col gap-1 text-xs text-ink-2">
      {label}
      <select value={value} onChange={(e) => set(e.target.value)} className="rounded-md border border-rule-strong bg-surface px-2 py-1.5 text-sm text-ink">
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );

  const src = (id: string, locator?: string) => <SourceChip id={id} short={sources[id] ?? id} locator={locator} />;

  return (
    <div className="space-y-8">
      <div className="sticky top-0 z-10 -mx-4 flex flex-wrap items-end gap-3 border-y border-rule bg-paper/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-lg sm:border">
        {select("Year", year, setYear, clearance.years.map((y) => ({ id: String(y), label: String(y) })))}
        {select("Directorate", directorate, setDirectorate, [{ id: "all", label: "All directorates" }, ...dirs.map((d) => ({ id: d, label: d }))])}
        {select("Clearance organisation", operator, setOperator, [{ id: "all", label: "All organisations" }, ...Object.entries(clearance.implementers).map(([id, label]) => ({ id, label }))])}
        {select("Hazard type", hazard, (v) => setHazard(v as HazardFilter), HAZARD_FILTERS.map((h) => ({ id: h.id, label: h.label })))}
        <p className="ml-auto max-w-xs text-xs text-ink-3">All figures: IKMAA progress reports for 1 Jan – 31 Dec {year}, published in Iraq&apos;s Article 7 report.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Area cleared" value={operator === "all" ? fmtKm2(cleared) : "—"} note={operator === "all" ? "Manual, mechanical and dog-assisted clearance" : "Area is published per directorate, not per organisation"} cite={src(yr.source_id, "Table 10")} />
        <Tile label="Released by technical survey" value={operator === "all" ? fmtKm2(reduced) : "—"} note={operator === "all" ? "Area reduced — found not to need clearance" : "Area is published per directorate, not per organisation"} cite={src(yr.source_id, "Table 10")} />
        <Tile label="Anti-personnel mines found" value={fmtInt(sum("ap"))} note={`Plus ${fmtInt(sum("at"))} anti-tank, ${fmtInt(sum("ill"))} illumination, ${fmtInt(sum("ied"))} improvised`} cite={src(yr.source_id, "Table 11")} />
        <Tile label="Other explosive items found" value={fmtInt(sum("uxo"))} note="During clearance tasks (dangerous-area tasks are reported separately)" cite={src(yr.source_id, "Table 11")} />
      </div>

      <ChartFrame
        title="Area cleared by directorate"
        subtitle="m² · IKMAA progress reports, all implementers"
        legend={clearance.years.map((y, i) => ({ label: String(y), color: i === clearance.years.length - 1 ? "#2a78d6" : "#eb6834" }))}
        table={
          <table className="table-atlas">
            <thead>
              <tr>
                <th>Directorate</th>
                {clearance.years.map((y) => (
                  <th key={y} className="num">
                    {y} cleared
                  </th>
                ))}
                {clearance.years.map((y) => (
                  <th key={`r${y}`} className="num">
                    {y} reduced
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dirs.map((d) => (
                <tr key={d}>
                  <td>{d}</td>
                  {clearance.years.map((y) => (
                    <td key={y} className="num">
                      {fmtInt(clearance.by_year[y].by_directorate[d]?.area_cleared_m2 ?? 0)}
                    </td>
                  ))}
                  {clearance.years.map((y) => (
                    <td key={`r${y}`} className="num">
                      {fmtInt(clearance.by_year[y].by_directorate[d]?.area_reduced_m2 ?? 0)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        }
        source={
          <>
            Sources: {clearance.years.map((y) => <span key={y}>{src(clearance.by_year[y].source_id, "Table 10")}</span>)}
          </>
        }
      >
        <ColumnChart
          data={dirs.map((d) => ({ category: d, values: Object.fromEntries(clearance.years.map((y) => [String(y), clearance.by_year[y].by_directorate[d]?.area_cleared_m2 ?? 0])) }))}
          series={clearance.years.map((y, i) => ({ key: String(y), label: String(y), color: i === clearance.years.length - 1 ? "#2a78d6" : "#eb6834" }))}
          format="compact"
        />
      </ChartFrame>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-lg border border-rule bg-surface p-5">
          <h3 className="font-semibold text-ink">Items found, by organisation</h3>
          <p className="mt-1 text-sm text-ink-2">{year} · clearance progress reports</p>
          <div className="mt-4 overflow-x-auto">
            <table className="table-atlas">
              <thead>
                <tr>
                  <th>Organisation</th>
                  <th>Directorate</th>
                  <th className="num">AP</th>
                  <th className="num">AT</th>
                  <th className="num">Illum.</th>
                  <th className="num">IED</th>
                  <th className="num">UXO</th>
                </tr>
              </thead>
              <tbody>
                {impl.map((r) => (
                  <tr key={`${r.directorate}-${r.implementer}`}>
                    <td>{clearance.implementers[r.implementer]}</td>
                    <td>{r.directorate}</td>
                    <td className="num">{fmtInt(r.ap)}</td>
                    <td className="num">{fmtInt(r.at)}</td>
                    <td className="num">{fmtInt(r.ill)}</td>
                    <td className="num">{fmtInt(r.ied)}</td>
                    <td className="num">{fmtInt(r.uxo)}</td>
                  </tr>
                ))}
                {!impl.length && (
                  <tr>
                    <td colSpan={7} className="text-ink-3">
                      No records for this combination.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-3">{src(yr.source_id, "Table 11")}</div>
        </section>

        <section className="min-w-0 rounded-lg border border-rule bg-surface p-5">
          <h3 className="font-semibold text-ink">Items found, by type</h3>
          <p className="mt-1 text-sm text-ink-2">
            {year} · as recorded by IKMAA{year === "2025" && directorate !== "all" ? " · MAG rows are excluded when a directorate is selected (not attributed in the 2025 table)" : ""}
          </p>
          <div className="mt-4 max-h-[420px] overflow-y-auto">
            <table className="table-atlas">
              <thead>
                <tr>
                  <th>Type</th>
                  <th className="num">Count</th>
                </tr>
              </thead>
              <tbody>
                {modelRows.map((r) => (
                  <tr key={r.label}>
                    <td>
                      {r.hazardId ? (
                        <a className="link" href={`/hazards/${r.hazardId}`}>
                          {r.label}
                        </a>
                      ) : (
                        <span className="text-ink-2">{r.label}</span>
                      )}
                    </td>
                    <td className="num">{fmtInt(r.count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3">{src(yr.source_id, "Table 12")}</div>
        </section>
      </div>

      <section>
        <h3 className="font-serif text-2xl font-semibold text-ink">Land handed back to owners</h3>
        <p className="mt-2 max-w-3xl text-sm text-ink-2">
          Handovers announced by IKMAA in 2025. Located to district only. Not a complete list — IKMAA does not publish every handover.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {clearance.handovers.map((h) => (
            <li key={h.id} className="rounded-lg border border-rule bg-surface p-4 text-sm">
              <p className="text-xs tabular text-ink-3">{new Date(h.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>
              <p className="mt-1 font-semibold text-ink">{h.site_label}</p>
              <p className="text-ink-2">
                {h.ikmaa_district} district · {h.ikmaa_directorate}
              </p>
              <p className="mt-2 flex items-center gap-2">
                <span aria-hidden className={`inline-block h-3 w-3 rounded-full border-[3px] ${h.status === "handed-over" ? "border-good" : "border-ink-3"}`} />
                <span className="font-semibold tabular text-ink">{fmtInt(h.area_m2)} m²</span> {h.status === "handed-over" ? "handed over" : "cleared so far — site still in progress"}
              </p>
              <p className="mt-1 text-xs text-ink-2">
                {h.implementer}
                {h.devices_note ? ` · ${h.devices_note}` : ""}
              </p>
              <div className="mt-2">{src(h.source_id)}</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Tile({ label, value, note, cite }: { label: string; value: string; note: string; cite: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-rule bg-surface p-5">
      <p className="text-sm font-medium text-ink-2">{label}</p>
      <p className="text-3xl font-semibold tracking-tight text-ink">{value}</p>
      <p className="text-xs leading-relaxed text-ink-2">{note}</p>
      <div className="mt-auto pt-1">{cite}</div>
    </div>
  );
}
