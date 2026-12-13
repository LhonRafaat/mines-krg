"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { classify, CLASS_LEVEL_WORDS, CONFIDENCE_TEXT, type Metric } from "@/lib/classes";
import { fmtArea, fmtDate, fmtInt, fmtKm2, pct } from "@/lib/format";
import { shortLabel, ZONE_CONFLICT } from "@/lib/labels";
import type { MapBundle } from "@/lib/data";
import type { Confidence, Period } from "@/lib/types";

function SourceLink({ bundle, id, locator }: { bundle: MapBundle; id: string; locator?: string }) {
  const s = bundle.sources[id];
  return (
    <Link href={`/sources#${id}`} className="inline-flex max-w-full items-baseline gap-1 rounded border border-rule bg-surface px-1.5 py-px text-[0.7rem] text-ink-2 hover:border-rule-strong hover:text-ink" title={s?.short}>
      <span aria-hidden>↗</span>
      <span className="truncate">
        {s?.short ?? id}
        {locator ? <span className="text-ink-3"> · {locator}</span> : null}
      </span>
    </Link>
  );
}

function Badge({ level }: { level: Confidence }) {
  const glyph = { HIGH: "●●●", MEDIUM: "●●○", LOW: "●○○", UNKNOWN: "○○○" }[level];
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rule px-1.5 py-px text-[0.68rem] text-ink-2" title={CONFIDENCE_TEXT[level].description}>
      <span aria-hidden className="tracking-[-0.15em] text-ink">{glyph}</span>
      {CONFIDENCE_TEXT[level].label} confidence
    </span>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-1 border-b border-rule py-2 text-[0.82rem] sm:grid-cols-[8.5rem_minmax(0,1fr)]">
      <dt className="text-ink-3">{label}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

const NotPublished = ({ children = "Not published at district level" }: { children?: ReactNode }) => <span className="text-ink-3 italic">{children}</span>;

export function InfoPanel({
  bundle,
  unitId,
  year,
  period,
  metric,
  onClose,
  onSelectSub,
}: {
  bundle: MapBundle;
  unitId: string;
  year: number | null;
  period: Period | null;
  metric: Metric;
  onClose: () => void;
  onSelectSub: (pcode: string) => void;
}) {
  const unit = bundle.units.find((u) => u.map_unit_id === unitId);
  if (!unit) return null;
  const y = year ?? 2025;
  const contamination = bundle.contamination.by_year[y];
  const c = contamination?.by_map_unit[unitId];
  const series = bundle.contamination.years.map((yr) => ({ year: yr, m2: bundle.contamination.by_year[yr].by_map_unit[unitId]?.total_area_m2 ?? 0 }));
  const ied = bundle.contamination.improvised.by_map_unit[unitId];
  const zones = bundle.zonesByUnit[unitId] ?? [];
  const handovers = bundle.clearance.handovers.filter((h) => h.map_unit_id === unitId);
  const devices2024 = bundle.devicesByUnit[unitId]?.["2024"];
  const directorates = [...new Set((c?.ikmaa_districts ?? []).map((d) => d.directorate))];
  const unitAreaKm2 = unitAreaFromSearch(bundle, unitId);
  const share = c && unitAreaKm2 ? (c.total_area_m2 / 1e6 / unitAreaKm2) * 100 : 0;
  const cls = c ? classify(metric === "area" ? c.total_area_m2 / 1e6 : share, metric) : null;
  const casualtyRows = bundle.casualties.years.map((yr) => ({ year: yr, ...(bundle.casualties.by_year[yr].by_map_unit[unitId] ?? { killed: 0, injured: 0, total: 0 }) }));
  const casualtyTotal = casualtyRows.reduce((s, r) => s + r.total, 0);
  const conflicts = [...zones.map((z) => ZONE_CONFLICT[z]).filter(Boolean), ...(ied ? ["ISIS conflict, 2014–2017 (improvised mines recorded)"] : [])];
  const outside = unit.role === "ikmaa-outside-kri-governorates";
  const clearanceYear = bundle.clearance.by_year[String(y)] ? y : 2025;
  const clearanceByDir = bundle.clearance.by_year[String(clearanceYear)]?.by_directorate ?? {};

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start gap-3 border-b border-rule px-5 pb-4 pt-5">
        <div className="min-w-0">
          <p className="eyebrow">District</p>
          <h2 className="mt-1 font-serif text-2xl font-semibold leading-tight text-ink">{shortLabel(unitId)}</h2>
          <p className="mt-1 text-xs text-ink-3">
            COD-AB: {unit.name} · {unit.cod_ab_governorate} governorate
          </p>
        </div>
        <button type="button" onClick={onClose} className="ml-auto rounded border border-rule px-2 py-1 text-xs text-ink-2 hover:bg-surface-2" aria-label="Close district details">
          Close
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
        {(outside || unit.note) && (
          <p className="rounded border border-rule bg-surface-2/70 p-3 text-xs leading-relaxed text-ink-2">
            {outside ? <strong className="font-semibold text-ink">Outside the three KRI governorates in COD-AB. </strong> : null}
            {unit.note}
          </p>
        )}

        {period && period.id !== "current" && year === null ? (
          <section>
            <h3 className="text-sm font-semibold text-ink">{period.label} ({period.range})</h3>
            <p className="mt-1 text-[0.82rem] leading-relaxed text-ink-2">{period.summary}</p>
            <p className="mt-2 text-[0.82rem] text-ink-2">
              {zones.some((z) => period.map.zone_ids?.includes(z))
                ? "This district lies in a generalised zone that historical sources associate with this period."
                : "Historical sources reviewed do not single out this district for this period."}
            </p>
            <p className="mt-2 text-xs text-ink-3">{period.map.caption}</p>
            <Link href={`/history#${period.id}`} className="link mt-2 inline-block text-xs">
              Read the history of this period
            </Link>
          </section>
        ) : null}

        <WhereInDistrict bundle={bundle} unitId={unitId} year={year ?? 2025} onSelectSub={onSelectSub} />

        <section>
          <h3 className="text-sm font-semibold text-ink">Recorded anti-personnel mine contamination</h3>
          <dl className="mt-2">
            <Field label="Hazard status">
              {c ? (
                <>
                  {c.cha_count > 0 && <span className="block">{fmtInt(c.cha_count)} confirmed hazardous {c.cha_count === 1 ? "area" : "areas"} (CHA) · {fmtArea(c.cha_area_m2)}</span>}
                  {c.sha_count > 0 && <span className="block">{fmtInt(c.sha_count)} suspected hazardous {c.sha_count === 1 ? "area" : "areas"} (SHA) · {fmtArea(c.sha_area_m2)}</span>}
                </>
              ) : (
                <span>None recorded in IKMAA&apos;s {y} table. <span className="text-ink-3">This is not a safety guarantee.</span></span>
              )}
            </Field>
            <Field label="Contaminated area">
              {c ? (
                <>
                  <strong className="font-semibold">{fmtKm2(c.total_area_m2)}</strong>{" "}
                  {unitAreaKm2 ? <span className="text-ink-3">({pct(c.total_area_m2 / 1e6, unitAreaKm2, 2)} of district land)</span> : null}
                  {cls ? <span className="mt-0.5 block text-xs text-ink-2">Map class: {CLASS_LEVEL_WORDS[cls.id]} — recorded area, not a mine count</span> : null}
                </>
              ) : (
                "0"
              )}
            </Field>
            <Field label="Trend">
              <ul className="space-y-0.5 tabular">
                {series.map((s) => (
                  <li key={s.year} className={s.year === y ? "font-semibold" : ""}>
                    {s.year}: {s.m2 ? fmtKm2(s.m2) : "none recorded"}
                  </li>
                ))}
              </ul>
            </Field>
            <Field label="Hazard types">
              {devices2024 ? (
                <>
                  <span className="text-xs text-ink-3">Found during 2024 clearance in this district:</span>
                  <ul className="mt-1 flex flex-wrap gap-1">
                    {Object.entries(devices2024)
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 8)
                      .map(([id, n]) => (
                        <li key={id}>
                          {bundle.hazardNames[id] ? (
                            <Link href={`/hazards/${id}`} className="inline-block rounded border border-rule px-1.5 py-px text-xs hover:border-rule-strong">
                              {bundle.hazardNames[id]} <span className="text-ink-3 tabular">{fmtInt(n)}</span>
                            </Link>
                          ) : (
                            <span className="inline-block rounded border border-rule px-1.5 py-px text-xs text-ink-2">{id} <span className="text-ink-3 tabular">{fmtInt(n)}</span></span>
                          )}
                        </li>
                      ))}
                  </ul>
                </>
              ) : (
                <NotPublished>No district-level device data published</NotPublished>
              )}
            </Field>
            {ied && (
              <Field label="Improvised mines">
                {fmtInt(ied.hazard_areas)} areas · {fmtArea(ied.area_m2)} (end 2025)
              </Field>
            )}
            <Field label="Historical period">
              {conflicts.length ? (
                <ul className="space-y-0.5">
                  {conflicts.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              ) : (
                <NotPublished>Not attributed in the sources reviewed</NotPublished>
              )}
            </Field>
            <Field label="IKMAA districts">
              {c ? (
                <ul className="space-y-0.5">
                  {c.ikmaa_districts.map((d) => (
                    <li key={d.district}>
                      {d.district} <span className="text-ink-3">({d.directorate})</span> · <span className="tabular">{fmtArea(d.total_area_m2)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <NotPublished>—</NotPublished>
              )}
            </Field>
            <Field label="Last verification">
              {contamination ? `${fmtDate(contamination.as_of)} (reporting date)` : "—"}
            </Field>
            <Field label="Data confidence">
              <Badge level="HIGH" />
            </Field>
          </dl>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {contamination && <SourceLink bundle={bundle} id={contamination.source_id} locator="Table 4" />}
            {ied && <SourceLink bundle={bundle} id={bundle.contamination.improvised.source_id} locator="Table 6" />}
          </div>
        </section>

        <section>
          <h3 className="text-sm font-semibold text-ink">Clearance</h3>
          <dl className="mt-2">
            <Field label="Clearance status">
              <NotPublished>Per-area clearance status is not published</NotPublished>
            </Field>
            <Field label="Organisation">
              {directorates.length ? directorates.map((d) => `IKMAA ${d} directorate`).join(", ") : <NotPublished />}
              {handovers.some((h) => h.implementer === "MAG") ? ", MAG" : ""}
            </Field>
            <Field label="Directorate total">
              {directorates.length ? (
                <ul className="space-y-0.5">
                  {directorates
                    .filter((d) => clearanceByDir[d])
                    .map((d) => (
                      <li key={d}>
                        {d}: {fmtArea(clearanceByDir[d].area_cleared_m2)} cleared in {clearanceYear}
                      </li>
                    ))}
                </ul>
              ) : (
                <NotPublished />
              )}
            </Field>
            <Field label="Announced handovers">
              {handovers.length ? (
                <ul className="space-y-1.5">
                  {handovers.map((h) => (
                    <li key={h.id}>
                      {fmtDate(h.date)} — {fmtArea(h.area_m2)} {h.status === "in-progress" ? "cleared so far" : "handed over"} ({h.implementer})
                      <span className="mt-0.5 block">
                        <SourceLink bundle={bundle} id={h.source_id} />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <NotPublished>None announced in the releases reviewed</NotPublished>
              )}
            </Field>
            <Field label="Mines / UXO destroyed">
              <NotPublished>Published per directorate only — see Clearance</NotPublished>
            </Field>
          </dl>
        </section>

        <section>
          <h3 className="text-sm font-semibold text-ink">People killed or injured</h3>
          {casualtyTotal ? (
            <table className="mt-2 w-full text-[0.82rem]">
              <thead>
                <tr className="text-left text-ink-3">
                  <th className="py-1 font-medium">Year</th>
                  <th className="py-1 text-right font-medium">Killed</th>
                  <th className="py-1 text-right font-medium">Injured</th>
                </tr>
              </thead>
              <tbody className="tabular">
                {casualtyRows.map((r) => (
                  <tr key={r.year} className="border-t border-rule">
                    <td className="py-1">{r.year}</td>
                    <td className="py-1 text-right">{r.killed}</td>
                    <td className="py-1 text-right">{r.injured}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mt-1 text-[0.82rem] text-ink-2">No victims recorded here by IKMAA in 2023–2025.</p>
          )}
          <p className="mt-1 text-xs text-ink-3">Counted by district only; no incident locations or personal details are published.</p>
        </section>

        <section className="border-t border-rule pt-4">
          <h3 className="text-sm font-semibold text-ink">Not available for this district</h3>
          <p className="mt-1 text-xs leading-relaxed text-ink-2">
            Individual hazardous-area polygons, minefield boundaries, clearance dates per area and mine counts per area are held by IKMAA
            but not published.{" "}
            <Link href="/about#ikmaa-request" className="link">
              Data to request from IKMAA
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}

function unitAreaFromSearch(bundle: MapBundle, id: string) {
  return bundle.unitAreas[id] ?? null;
}

/** Ranks the official subdistricts of a district by recorded area, from the hazardous-area lists. */
function WhereInDistrict({ bundle, unitId, year, onSelectSub }: { bundle: MapBundle; unitId: string; year: number; onSelectSub: (pcode: string) => void }) {
  const y = String(bundle.subdistricts.years.includes(year) ? year : bundle.subdistricts.years[bundle.subdistricts.years.length - 1]);
  const subs = Object.values(bundle.subdistricts.by_pcode)
    .filter((s) => s.map_unit_id === unitId)
    .map((s) => ({ s, t: s.by_year[y] }))
    .sort((a, b) => (b.t?.total_area_m2 ?? 0) - (a.t?.total_area_m2 ?? 0));
  const unplaced = bundle.subdistricts.unplaced[unitId]?.[y];
  const max = Math.max(1, ...subs.map((x) => x.t?.total_area_m2 ?? 0), unplaced?.total_area_m2 ?? 0);
  if (!subs.some((x) => x.t) && !unplaced) return null;
  return (
    <section>
      <h3 className="text-sm font-semibold text-ink">Where in this district ({y})</h3>
      <p className="mt-1 text-xs text-ink-3">Official subdistricts ranked by recorded area. Select one for its localities and named hazardous areas.</p>
      <ol className="mt-2 space-y-1.5">
        {subs.map(({ s, t }) => (
          <li key={s.pcode}>
            <button type="button" onClick={() => onSelectSub(s.pcode)} className="group block w-full text-left">
              <span className="flex justify-between gap-3 text-[0.82rem]">
                <span className="text-link underline decoration-1 underline-offset-2 group-hover:decoration-2">{s.name}</span>
                <span className="tabular text-ink-2">{t ? `${fmtKm2(t.total_area_m2)} · ${t.cha_count + t.sha_count}` : "none listed"}</span>
              </span>
              {t ? <span aria-hidden className="mt-1 block h-1.5 rounded-r bg-[#b9281f] opacity-80" style={{ width: `${Math.max(2, (t.total_area_m2 / max) * 100)}%` }} /> : null}
            </button>
          </li>
        ))}
        {unplaced ? (
          <li className="text-[0.82rem] text-ink-2">
            <span className="flex justify-between gap-3">
              <span>Not placed in a subdistrict: {unplaced.ikmaa_subdistricts.map((n) => n.replace(/ \(.*\)$/, "")).join(", ")}</span>
              <span className="tabular">{fmtKm2(unplaced.total_area_m2)}</span>
            </span>
          </li>
        ) : null}
      </ol>
    </section>
  );
}
