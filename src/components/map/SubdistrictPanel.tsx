"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { classify, CLASS_LEVEL_WORDS, type Metric } from "@/lib/classes";
import { fmtArea, fmtInt, fmtKm2, pct } from "@/lib/format";
import { shortLabel } from "@/lib/labels";
import type { MapBundle } from "@/lib/data";
import type { SubdistrictDetail } from "@/lib/types";

const METHOD_TEXT: Record<string, string> = {
  majority: "most of its villages were found in this official subdistrict",
  "majority-weak": "a few of its villages were found in this official subdistrict",
  name: "its name matches this official subdistrict or its centre town",
  override: "a reviewed manual assignment",
  "only-subdistrict": "its district has only one official subdistrict",
};

function Bar({ value, max }: { value: number; max: number }) {
  return (
    <span aria-hidden className="mt-1 block h-1.5 rounded-r bg-[#b9281f]" style={{ width: `${Math.max(2, (value / max) * 100)}%`, opacity: 0.8 }} />
  );
}

export function SubdistrictPanel({
  bundle,
  pcode,
  year,
  metric,
  onClose,
  onSelectUnit,
}: {
  bundle: MapBundle;
  pcode: string;
  year: number;
  metric: Metric;
  onClose: () => void;
  onSelectUnit: (id: string) => void;
}) {
  const summary = bundle.subdistricts.by_pcode[pcode];
  const [detail, setDetail] = useState<SubdistrictDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [showAllLoc, setShowAllLoc] = useState(false);
  const [showAllNamed, setShowAllNamed] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`/api/v1/subdistricts/${pcode}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => live && setDetail(j.data))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [pcode]); // the parent keys this panel by pcode, so state starts fresh for each subdistrict

  if (!summary) return null;
  const y = bundle.subdistricts.years.includes(year) ? year : bundle.subdistricts.years[bundle.subdistricts.years.length - 1];
  const t = summary.by_year[String(y)];
  const share = t ? (t.total_area_m2 / 1e6 / summary.area_km2) * 100 : 0;
  const cls = t ? classify(metric === "area" ? t.total_area_m2 / 1e6 : share, metric, "subdistrict") : null;
  const rec = Object.values(bundle.subdistricts.reconciliation);
  const inconsistentYears = rec.filter((r) => !r.reconciles_with_table4).map((r) => r.year);
  const localities = detail?.localities ?? [];
  const locMax = Math.max(1, ...localities.map((l) => l.area_m2));
  const named = detail?.named_hazards ?? [];
  const namedMax = Math.max(1, ...named.map((n) => n.area_m2 ?? 0));

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start gap-3 border-b border-rule px-5 pb-4 pt-5">
        <div className="min-w-0">
          <p className="eyebrow">Subdistrict</p>
          <h2 className="mt-1 font-serif text-2xl font-semibold leading-tight text-ink">{summary.name}</h2>
          <p className="mt-1 text-xs text-ink-3">
            in{" "}
            <button type="button" className="underline underline-offset-2 hover:text-ink" onClick={() => onSelectUnit(summary.map_unit_id)}>
              {shortLabel(summary.map_unit_id)} district
            </button>{" "}
            · COD-AB {summary.cod_ab_name}
            {summary.name_ar ? <span lang="ar"> · {summary.name_ar}</span> : null}
          </p>
        </div>
        <button type="button" onClick={onClose} className="ml-auto rounded border border-rule px-2 py-1 text-xs text-ink-2 hover:bg-surface-2" aria-label="Close subdistrict details">
          Close
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-[0.84rem]">
        <section>
          <h3 className="text-sm font-semibold text-ink">Recorded anti-personnel mine contamination, end of {y}</h3>
          {t ? (
            <dl className="mt-2 space-y-1.5">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">Recorded area</dt>
                <dd className="text-right">
                  <strong className="font-semibold">{fmtKm2(t.total_area_m2)}</strong>{" "}
                  <span className="text-ink-3">({pct(t.total_area_m2 / 1e6, summary.area_km2, 2)} of the subdistrict)</span>
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">Hazardous areas</dt>
                <dd className="text-right">
                  {fmtInt(t.cha_count)} confirmed{t.sha_count ? `, ${fmtInt(t.sha_count)} suspected (${fmtArea(t.sha_area_m2)})` : ""}
                  {t.unmeasured ? <span className="block text-xs text-ink-3">{t.unmeasured} without a recorded size</span> : null}
                </dd>
              </div>
              {cls ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-3">Map class</dt>
                  <dd className="text-right">{CLASS_LEVEL_WORDS[cls.id]} — recorded area, not a mine count</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">Trend</dt>
                <dd className="text-right tabular">
                  {bundle.subdistricts.years.map((yy) => (
                    <span key={yy} className={`block ${yy === y ? "font-semibold" : ""}`}>
                      {yy}: {summary.by_year[String(yy)] ? fmtKm2(summary.by_year[String(yy)].total_area_m2) : "none listed"}
                      {inconsistentYears.includes(yy) ? " *" : ""}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-1 text-ink-2">No hazardous area listed here in {y}. This is not a safety guarantee — border areas in particular may be unsurveyed.</p>
          )}
          {inconsistentYears.length ? (
            <p className="mt-2 text-xs text-ink-3">
              * The {inconsistentYears.join(" and ")} lists do not fully match the same reports&apos; district tables, so these years are less
              reliable at subdistrict level.{" "}
              <Link href="/sources#discrepancy-ikmaa-annex-vs-table4" className="link">
                Details
              </Link>
            </p>
          ) : null}
        </section>

        <section>
          <h3 className="text-sm font-semibold text-ink">Where in {summary.name}: localities with the most recorded area</h3>
          <p className="mt-1 text-xs text-ink-3">
            Village or locality names as printed in Iraq&apos;s official report ({detail?.latest_year ?? y}). Each can contain several hazardous
            areas; these are names, not exact positions.
          </p>
          {!detail && !failed && <p className="mt-2 text-ink-3">Loading…</p>}
          {failed && <p className="mt-2 text-ink-3">Could not load locality details.</p>}
          {detail && (
            <>
              <ol className="mt-2 space-y-2">
                {(showAllLoc ? localities : localities.slice(0, 12)).map((l) => (
                  <li key={`${l.locality}|${l.ikmaa_subdistrict}`}>
                    <div className="flex justify-between gap-3">
                      <span className="text-ink">
                        {l.locality}
                        {detail.placement.length > 1 ? <span className="text-ink-3"> · {l.ikmaa_subdistrict}</span> : null}
                      </span>
                      <span className="shrink-0 tabular text-ink-2">
                        {fmtArea(l.area_m2)} · {l.cha_count + l.sha_count} {l.cha_count + l.sha_count === 1 ? "area" : "areas"}
                        {l.sha_count ? <span className="text-ink-3"> ({l.sha_count} suspected)</span> : null}
                      </span>
                    </div>
                    <Bar value={l.area_m2} max={locMax} />
                  </li>
                ))}
              </ol>
              {localities.length > 12 && (
                <button type="button" className="link mt-2 text-xs" onClick={() => setShowAllLoc((v) => !v)}>
                  {showAllLoc ? "Show fewer" : `Show all ${localities.length} localities`}
                </button>
              )}
              {!localities.length && <p className="mt-2 text-ink-3">None listed in the latest report.</p>}
            </>
          )}
        </section>

        {detail && named.length > 0 && (
          <section>
            <h3 className="text-sm font-semibold text-ink">Named hazardous areas (2023 list)</h3>
            <p className="mt-1 text-xs text-ink-3">
              Iraq&apos;s 2023 report gives each hazardous area a local name — often a hill (<em>gre</em>), peak (<em>qope</em>), mountain
              (<em>chiya</em>), valley (<em>dara</em>) or spring (<em>kani</em>). &ldquo;Still listed&rdquo; means the 2025 list has an area of the
              same size in the same village; there are no shared IDs to confirm it.
            </p>
            <ol className="mt-2 space-y-2">
              {(showAllNamed ? named : named.slice(0, 10)).map((n, i) => (
                <li key={`${n.name}-${i}`}>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink">
                      {n.name}
                      <span className="block text-xs text-ink-3">
                        {n.locality} · {n.status === "SHA" ? "suspected" : "confirmed"}
                      </span>
                    </span>
                    <span className="shrink-0 text-right tabular text-ink-2">
                      {n.area_m2 != null ? fmtArea(n.area_m2) : "size not recorded"}
                      <span className="block text-xs text-ink-3">{n.still_listed === true ? "still listed 2025" : n.still_listed === false ? "not found in 2025 list" : ""}</span>
                    </span>
                  </div>
                  <Bar value={n.area_m2 ?? 0} max={namedMax} />
                </li>
              ))}
            </ol>
            {named.length > 10 && (
              <button type="button" className="link mt-2 text-xs" onClick={() => setShowAllNamed((v) => !v)}>
                {showAllNamed ? "Show fewer" : `Show all ${named.length} named areas`}
              </button>
            )}
          </section>
        )}

        {detail && (
          <section className="border-t border-rule pt-4 text-xs leading-relaxed text-ink-2">
            <h3 className="text-sm font-semibold text-ink">How these records were placed here</h3>
            <ul className="mt-1 space-y-1">
              {detail.placement.map((p) => (
                <li key={`${p.district}-${p.ikmaa_subdistrict}`}>
                  IKMAA&apos;s <strong className="font-semibold text-ink">{p.ikmaa_subdistrict}</strong> ({p.district}): {METHOD_TEXT[p.method] ?? p.method}
                  {p.villages_matched ? ` (${p.villages_matched} village matches)` : ""}.{p.note ? ` ${p.note}` : ""}
                </li>
              ))}
            </ul>
            <p className="mt-2">
              Village names are matched to the OCHA gazetteer only to choose a subdistrict; no village positions are shown.{" "}
              <Link href="/about#subdistricts" className="link">
                Method
              </Link>
            </p>
            <p className="mt-2 flex flex-wrap gap-1.5">
              {detail.sources.map((id) => (
                <Link key={id} href={`/sources#${id}`} className="inline-flex rounded border border-rule bg-surface px-1.5 py-px text-[0.7rem] text-ink-2 hover:border-rule-strong">
                  ↗ {bundle.sources[id]?.short ?? id} · Annexes 4–5
                </Link>
              ))}
              <Link href="/sources#ocha-populated-places" className="inline-flex rounded border border-rule bg-surface px-1.5 py-px text-[0.7rem] text-ink-2 hover:border-rule-strong">
                ↗ OCHA populated places (placement)
              </Link>
            </p>
          </section>
        )}

        <p className="rounded border-l-4 border-[var(--safety-accent)] bg-surface-2/60 p-3 text-xs text-ink">
          These names show where IKMAA has recorded danger. Never go to these places to look. To report anything suspicious, call{" "}
          <a href="tel:182" className="font-semibold underline">
            182
          </a>
          .
        </p>
      </div>
    </div>
  );
}
