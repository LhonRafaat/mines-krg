#!/usr/bin/env node
// Validates the curated data and compiles the published data release in data/release/.
//
// Validation is strict: any record without a known source, any unknown discrepancy id,
// any IKMAA district missing from the crosswalk, or any per-year total that does not
// match the report's own total row stops the build. The release is what the website
// reads; it is also what scripts/load-postgis.mjs loads into PostGIS.
//
// Usage: node scripts/build-release.mjs   (run scripts/build-geo.mjs first)

import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { readCsv } from "./lib/csv.mjs";

const root = path.resolve(import.meta.dirname, "..");
const cur = (p) => path.join(root, "data/curated", p);
const rel = (p) => path.join(root, "data/release", p);
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);

const CONFIDENCE = new Set(["HIGH", "MEDIUM", "LOW", "UNKNOWN"]);

// --- sources ---------------------------------------------------------------------------
const { sources } = readJson(path.join(root, "data/sources/sources.json"));
const manifest = readJson(path.join(root, "data/sources/manifest.json"));
const sourceById = new Map(sources.map((s) => [s.id, s]));
for (const s of sources) {
  for (const k of ["id", "short", "title", "publisher", "url", "tier", "confidence", "citation"]) if (!s[k]) fail(`source ${s.id}: missing ${k}`);
  if (!CONFIDENCE.has(s.confidence)) fail(`source ${s.id}: bad confidence ${s.confidence}`);
}
const usage = new Map(sources.map((s) => [s.id, 0]));
const cite = (id, where) => {
  if (!sourceById.has(id)) fail(`${where}: unknown source "${id}"`);
  else usage.set(id, usage.get(id) + 1);
};

// --- discrepancies -------------------------------------------------------------------------
const { discrepancies } = readJson(cur("discrepancies.json"));
const discrepancyById = new Map(discrepancies.map((d) => [d.id, { ...d, observation_ids: [], references: [] }]));
const linkDiscrepancy = (id, where, ref) => {
  if (!id) return;
  const d = discrepancyById.get(id);
  if (!d) return fail(`${where}: unknown discrepancy "${id}"`);
  if (ref.observation_id) d.observation_ids.push(ref.observation_id);
  else d.references.push(ref);
};

// --- crosswalk + geography ------------------------------------------------------------------
const reportingUnits = readCsv(cur("crosswalk/ikmaa_reporting_units.csv"));
const ruKey = (directorate, district) => `${directorate}|${district}`;
const ruByKey = new Map(reportingUnits.map((r) => [ruKey(r.ikmaa_directorate, r.ikmaa_district), r]));
const mapUnitsGeo = readJson(rel("geo/map-units.geojson"));
const mapUnitIds = new Set(mapUnitsGeo.features.map((f) => f.properties.map_unit_id));
for (const r of reportingUnits) if (!mapUnitIds.has(r.map_unit_id)) fail(`crosswalk: unknown map unit ${r.map_unit_id}`);
const resolveUnit = (directorate, district, where) => {
  const r = ruByKey.get(ruKey(directorate, district));
  if (!r) fail(`${where}: IKMAA district "${district}" (${directorate}) not in crosswalk`);
  return r?.map_unit_id ?? null;
};

// --- observations ------------------------------------------------------------------------------
const num = (v) => (v === "" || v == null ? null : Number(v));
const observations = readCsv(cur("observations.csv")).map((o) => {
  const where = `observation ${o.id}`;
  const value = num(o.value);
  if (!Number.isFinite(value)) fail(`${where}: value not numeric`);
  if (!CONFIDENCE.has(o.confidence)) fail(`${where}: bad confidence`);
  if (!o.as_of && !o.period_end) fail(`${where}: needs as_of or period_end`);
  cite(o.source_id, where);
  linkDiscrepancy(o.discrepancy_id, where, { observation_id: o.id });
  return {
    id: o.id,
    metric: o.metric,
    value,
    value_max: num(o.value_max),
    qualifier: o.qualifier || null,
    unit: o.unit,
    scope: { type: o.scope_type, id: o.scope_id, label: o.scope_label },
    period: { start: o.period_start || null, end: o.period_end || null, as_of: o.as_of || null },
    hazard: o.hazard || null,
    status: o.status || null,
    source_id: o.source_id,
    locator: o.locator,
    confidence: o.confidence,
    discrepancy_id: o.discrepancy_id || null,
    note: o.note || null,
  };
});
const ids = new Set();
for (const o of observations) {
  if (ids.has(o.id)) fail(`duplicate observation id ${o.id}`);
  ids.add(o.id);
}
const obs = (id) => observations.find((o) => o.id === id);

// --- contamination (Article 7, Table 4 per year) -------------------------------------------------
const apRows = readCsv(cur("contamination/ikmaa_ap_contamination_by_district.csv")).map((r) => ({
  ...r,
  year: Number(r.year),
  cha_count: Number(r.cha_count),
  sha_count: Number(r.sha_count),
  cha_area_m2: Number(r.cha_area_m2),
  sha_area_m2: Number(r.sha_area_m2),
  total_area_m2: Number(r.total_area_m2),
  map_unit_id: resolveUnit(r.directorate, r.district, `contamination ${r.year} ${r.district}`),
}));
for (const r of apRows) cite(r.source_id, `contamination ${r.year}`);

const years = [...new Set(apRows.map((r) => r.year))].sort();
// cross-check per-year totals against the observation rows transcribed from each report's total row
for (const y of years) {
  const total = apRows.filter((r) => r.year === y).reduce((s, r) => s + r.total_area_m2, 0);
  const o = obs(`kri-ap-remaining-${y}`);
  if (!o) fail(`missing observation kri-ap-remaining-${y}`);
  else if (o.value !== total) fail(`contamination ${y}: district sum ${total} != observation ${o.value}`);
}

const iedRows = readCsv(cur("contamination/ikmaa_ied_by_district.csv")).map((r) => ({
  ...r,
  year: Number(r.year),
  hazard_areas: Number(r.hazard_areas),
  area_m2: Number(r.area_m2),
  map_unit_id: resolveUnit(r.directorate, r.district, `IED ${r.district}`),
}));
for (const r of iedRows) cite(r.source_id, "IED table");
{
  const total = iedRows.reduce((s, r) => s + r.area_m2, 0);
  if (total !== obs("kri-ied-remaining-2025")?.value) fail(`IED 2025: district sum ${total} != observation`);
}

const contamination = { years, by_year: {} };
for (const y of years) {
  const rows = apRows.filter((r) => r.year === y);
  const units = {};
  for (const r of rows) {
    const u = (units[r.map_unit_id] ??= { map_unit_id: r.map_unit_id, cha_count: 0, sha_count: 0, cha_area_m2: 0, sha_area_m2: 0, total_area_m2: 0, ikmaa_districts: [] });
    for (const k of ["cha_count", "sha_count", "cha_area_m2", "sha_area_m2", "total_area_m2"]) u[k] += r[k];
    u.ikmaa_districts.push({ directorate: r.directorate, district: r.district, cha_count: r.cha_count, sha_count: r.sha_count, cha_area_m2: r.cha_area_m2, sha_area_m2: r.sha_area_m2, total_area_m2: r.total_area_m2, pdf_page: Number(r.pdf_page) });
  }
  const byDirectorate = {};
  for (const r of rows) {
    const d = (byDirectorate[r.directorate] ??= { cha_area_m2: 0, sha_area_m2: 0, total_area_m2: 0, cha_count: 0, sha_count: 0 });
    for (const k of Object.keys(d)) d[k] += r[k];
  }
  contamination.by_year[y] = {
    as_of: rows[0].as_of,
    source_id: rows[0].source_id,
    locator: "Table 4 — (IKMAA) Summary of areas known or suspected to contain anti-personnel mines",
    totals: {
      cha_area_m2: rows.reduce((s, r) => s + r.cha_area_m2, 0),
      sha_area_m2: rows.reduce((s, r) => s + r.sha_area_m2, 0),
      total_area_m2: rows.reduce((s, r) => s + r.total_area_m2, 0),
      cha_count: rows.reduce((s, r) => s + r.cha_count, 0),
      sha_count: rows.reduce((s, r) => s + r.sha_count, 0),
    },
    by_directorate: byDirectorate,
    by_map_unit: units,
  };
}
contamination.improvised = {
  year: 2025,
  as_of: "2025-12-31",
  source_id: "iraq-art7-2026",
  locator: "Table 6 — (IKMAA) Summary of areas known to contain IED (aggregated to district)",
  by_map_unit: Object.fromEntries(
    Object.entries(
      iedRows.reduce((acc, r) => {
        const u = (acc[r.map_unit_id] ??= { map_unit_id: r.map_unit_id, hazard_areas: 0, area_m2: 0, ikmaa_districts: [] });
        u.hazard_areas += r.hazard_areas;
        u.area_m2 += r.area_m2;
        u.ikmaa_districts.push({ directorate: r.directorate, district: r.district, hazard_areas: r.hazard_areas, area_m2: r.area_m2 });
        return acc;
      }, {}),
    ),
  ),
};

// --- hazardous-area lists (Article 7 annexes) → subdistricts ------------------------------------------
// Records carry village and (2023) hazard names but no coordinates; they are aggregated to COD-AB
// subdistricts (admin 3) located via the OCHA gazetteer. Village names are published as text only.
const hazardAreas = readCsv(cur("contamination/ikmaa_hazard_areas.csv")).map((r) => ({
  ...r,
  year: Number(r.year),
  area_m2: r.area_m2 === "" ? null : Number(r.area_m2),
  pdf_page: Number(r.pdf_page),
}));
for (const r of hazardAreas) {
  cite(r.source_id, "hazard-area list");
  if (["village", "majority", "majority-weak"].includes(r.placement)) cite("ocha-populated-places", "subdistrict placement");
}
const reconciliation = readJson(cur("contamination/ikmaa_annex_reconciliation.json"));
const subGeo = readJson(rel("geo/subdistricts.geojson"));
const subMeta = new Map(subGeo.features.map((f) => [f.properties.pcode, f.properties]));
const assignments = readCsv(cur("crosswalk/ikmaa_subdistrict_assignments.csv"));
for (const r of hazardAreas) {
  if (r.admin3_pcode && !subMeta.has(r.admin3_pcode)) fail(`hazard area ${r.source_id}#${r.status}${r.row_no}: unknown subdistrict ${r.admin3_pcode}`);
  if (!mapUnitIds.has(r.map_unit_id)) fail(`hazard area ${r.source_id}#${r.status}${r.row_no}: unknown map unit ${r.map_unit_id}`);
}
const annexYears = [...new Set(hazardAreas.map((r) => r.year))].sort();
const blank = () => ({ cha_count: 0, sha_count: 0, cha_area_m2: 0, sha_area_m2: 0, total_area_m2: 0, unmeasured: 0 });
const addTo = (t, r) => {
  const k = r.status === "CHA" ? "cha" : "sha";
  t[`${k}_count`] += 1;
  t[`${k}_area_m2`] += r.area_m2 ?? 0;
  t.total_area_m2 += r.area_m2 ?? 0;
  if (r.area_m2 == null) t.unmeasured += 1;
};
const subdistricts = { years: annexYears, reconciliation, by_pcode: {}, unplaced: {}, placement_summary: {} };
for (const r of hazardAreas) {
  const m = ((subdistricts.placement_summary[r.year] ??= {})[r.placement] ??= { records: 0, area_m2: 0 });
  m.records += 1;
  m.area_m2 += r.area_m2 ?? 0;
}
for (const [pcode, m] of subMeta) {
  subdistricts.by_pcode[pcode] = { pcode, name: m.name, cod_ab_name: m.cod_ab_name, name_ar: m.name_ar, map_unit_id: m.map_unit_id, area_km2: m.area_km2, by_year: {}, ikmaa_subdistricts: [] };
}
for (const r of hazardAreas) {
  if (r.admin3_pcode) {
    const s = subdistricts.by_pcode[r.admin3_pcode];
    addTo((s.by_year[r.year] ??= blank()), r);
    const label = `${r.subdistrict} (${r.district_canonical})`;
    if (!s.ikmaa_subdistricts.includes(label)) s.ikmaa_subdistricts.push(label);
  } else {
    const u = ((subdistricts.unplaced[r.map_unit_id] ??= {})[r.year] ??= { ...blank(), ikmaa_subdistricts: [] });
    addTo(u, r);
    const label = `${r.subdistrict} (${r.district_canonical})`;
    if (!u.ikmaa_subdistricts.includes(label)) u.ikmaa_subdistricts.push(label);
  }
}
// every record is accounted for: placed + unplaced = all records, per year
for (const y of annexYears) {
  const all = hazardAreas.filter((r) => r.year === y).reduce((s, r) => s + (r.area_m2 ?? 0), 0);
  const placed = Object.values(subdistricts.by_pcode).reduce((s, x) => s + (x.by_year[y]?.total_area_m2 ?? 0), 0);
  const unplaced = Object.values(subdistricts.unplaced).reduce((s, x) => s + (x[y]?.total_area_m2 ?? 0), 0);
  if (placed + unplaced !== all) fail(`subdistricts ${y}: placed ${placed} + unplaced ${unplaced} != ${all}`);
  const t4 = contamination.by_year[y]?.totals.total_area_m2;
  const rec = Object.values(reconciliation).find((x) => x.year === y);
  if (rec?.reconciles_with_table4 && t4 !== all) fail(`subdistricts ${y}: annex total ${all} != Table 4 ${t4}`);
  if (rec && !rec.reconciles_with_table4) linkDiscrepancy("ikmaa-annex-vs-table4", `subdistricts ${y}`, { dataset: "subdistricts", year: String(y), annex_area_m2: String(all), table4_area_m2: String(t4) });
  console.log(`  subdistricts ${y}: ${((placed / all) * 100).toFixed(1)}% of recorded area placed in a subdistrict`);
}

// per-subdistrict detail (served per subdistrict by the API, not in the map bundle)
const latestAnnex = annexYears[annexYears.length - 1];
const nameKey = (s) => s.toLowerCase().replace(/[^a-z]/g, "");
const latestKeys = new Set(hazardAreas.filter((r) => r.year === latestAnnex).map((r) => `${r.district_canonical}|${nameKey(r.locality)}|${r.area_m2}`));
const subdistrictDetail = {};
for (const pcode of subMeta.keys()) {
  const recs = hazardAreas.filter((r) => r.admin3_pcode === pcode);
  const locality = new Map();
  for (const r of recs.filter((r) => r.year === latestAnnex)) {
    const k = `${r.locality}|${r.subdistrict}`;
    const e = locality.get(k) ?? { locality: r.locality, ikmaa_subdistrict: r.subdistrict, district: r.district_canonical, cha_count: 0, sha_count: 0, area_m2: 0, unmeasured: 0, placement: r.placement };
    e[r.status === "CHA" ? "cha_count" : "sha_count"] += 1;
    e.area_m2 += r.area_m2 ?? 0;
    if (r.area_m2 == null) e.unmeasured += 1;
    locality.set(k, e);
  }
  const named = recs
    .filter((r) => r.hazard_name)
    .map((r) => ({
      name: r.hazard_name,
      locality: r.locality,
      ikmaa_subdistrict: r.subdistrict,
      status: r.status,
      area_m2: r.area_m2,
      year: r.year,
      // no stable IDs across reports: a 2023 area counts as still listed if the latest list has the
      // same district, village and exact area
      still_listed: r.area_m2 ? latestKeys.has(`${r.district_canonical}|${nameKey(r.locality)}|${r.area_m2}`) : null,
      pdf_page: r.pdf_page,
      source_id: r.source_id,
    }))
    .sort((a, b) => (b.area_m2 ?? 0) - (a.area_m2 ?? 0));
  subdistrictDetail[pcode] = {
    ...subdistricts.by_pcode[pcode],
    latest_year: latestAnnex,
    localities: [...locality.values()].sort((a, b) => b.area_m2 - a.area_m2),
    named_hazards: named,
    placement: assignments.filter((a) => a.cod_ab_admin3_pcode === pcode).map((a) => ({ ikmaa_subdistrict: a.ikmaa_subdistrict, district: a.ikmaa_district, method: a.method, villages_matched: Number(a.villages_matched), records: Number(a.records), note: a.note })),
    sources: [...new Set(recs.map((r) => r.source_id))],
  };
}

// --- casualties ----------------------------------------------------------------------------------
const victims = readCsv(cur("casualties/ikmaa_victims_by_district.csv")).map((r) => ({
  ...r,
  year: Number(r.year),
  victims: Number(r.victims),
  map_unit_id: resolveUnit(r.directorate, r.district, `victims ${r.year} ${r.district}`),
}));
for (const r of victims) cite(r.source_id, "victims");
const victimsByDevice = readCsv(cur("casualties/ikmaa_victims_by_device.csv")).map((r) => ({ ...r, year: Number(r.year), victims: Number(r.victims) }));
for (const r of victimsByDevice) cite(r.source_id, "victims by device");
linkDiscrepancy("kri-victims-2025-device-table", "victims by device", { file: "casualties/ikmaa_victims_by_device.csv", note: "2025 rows" });

const casualties = { years: [...new Set(victims.map((r) => r.year))].sort(), by_year: {} };
for (const y of casualties.years) {
  const rows = victims.filter((r) => r.year === y);
  const dev = victimsByDevice.filter((r) => r.year === y);
  const total = rows.reduce((s, r) => s + r.victims, 0);
  const devTotal = dev.reduce((s, r) => s + r.victims, 0);
  if (total !== devTotal) fail(`casualties ${y}: by-district total ${total} != by-device total ${devTotal}`);
  const byUnit = {};
  for (const r of rows) {
    const u = (byUnit[r.map_unit_id] ??= { map_unit_id: r.map_unit_id, killed: 0, injured: 0, total: 0, ikmaa_districts: {} });
    u[r.outcome] += r.victims;
    u.total += r.victims;
    u.ikmaa_districts[r.district] = (u.ikmaa_districts[r.district] ?? 0) + r.victims;
  }
  const byDirectorate = {};
  for (const r of rows) {
    const d = (byDirectorate[r.directorate] ??= { killed: 0, injured: 0, total: 0 });
    d[r.outcome] += r.victims;
    d.total += r.victims;
  }
  casualties.by_year[y] = {
    source_id: rows[0].source_id,
    locator: "IKMAA victims per district / by device tables",
    killed: rows.filter((r) => r.outcome === "killed").reduce((s, r) => s + r.victims, 0),
    injured: rows.filter((r) => r.outcome === "injured").reduce((s, r) => s + r.victims, 0),
    total,
    by_map_unit: byUnit,
    by_directorate: byDirectorate,
    by_device_category: dev.reduce((acc, r) => ((acc[r.category] = (acc[r.category] ?? 0) + r.victims), acc), {}),
    device_rows: dev.map(({ category, subcategory, model, victims: v, directorate, district, note }) => ({ category, subcategory, model, victims: v, directorate, district: district || null, note: note || null })),
  };
}

// --- clearance --------------------------------------------------------------------------------------
const clearanceRows = readCsv(cur("clearance/ikmaa_clearance_by_directorate.csv")).map((r) =>
  Object.fromEntries(Object.entries(r).map(([k, v]) => [k, /^(source_id|directorate)$/.test(k) ? v : Number(v)])),
);
const implementerRows = readCsv(cur("clearance/ikmaa_devices_by_implementer.csv")).map((r) =>
  Object.fromEntries(Object.entries(r).map(([k, v]) => [k, /^(source_id|directorate|implementer)$/.test(k) ? v : Number(v)])),
);
const modelRows = readCsv(cur("clearance/ikmaa_device_models.csv")).map((r) => ({ ...r, year: Number(r.year), count: Number(r.count) }));
const handovers = readCsv(cur("clearance/handover_events.csv")).map((r) => {
  cite(r.source_id, `handover ${r.id}`);
  if (!mapUnitIds.has(r.map_unit_id)) fail(`handover ${r.id}: unknown map unit`);
  linkDiscrepancy(r.discrepancy_id, `handover ${r.id}`, { handover_id: r.id });
  return { ...r, area_m2: Number(r.area_m2) };
});
for (const r of [...clearanceRows, ...implementerRows, ...modelRows]) cite(r.source_id, "clearance tables");

const IMPLEMENTERS = {
  DMAC: "IKMAA Duhok directorate",
  EMAC: "IKMAA Erbil directorate",
  SMAC: "IKMAA Slemani directorate",
  GMAC: "IKMAA Garmian directorate",
  HMAC: "IKMAA Halabja directorate",
  MAG: "Mines Advisory Group (MAG)",
};
for (const r of implementerRows) if (!IMPLEMENTERS[r.implementer]) fail(`unknown implementer ${r.implementer}`);

const clearance = {
  years: [...new Set(clearanceRows.map((r) => r.year))].sort(),
  implementers: IMPLEMENTERS,
  by_year: {},
  handovers,
};
for (const y of clearance.years) {
  const rows = clearanceRows.filter((r) => r.year === y);
  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  for (const [metric, obsId] of [["area_cleared_m2", `kri-cleared-${y}`], ["area_reduced_m2", `kri-reduced-${y}`]]) {
    if (obs(obsId)?.value !== sum(metric)) fail(`clearance ${y}: ${metric} sum ${sum(metric)} != observation ${obsId}`);
  }
  clearance.by_year[y] = {
    source_id: rows[0].source_id,
    locator: "Table 10 (area by province) and Table 11 (devices by implementer)",
    area_cleared_m2: sum("area_cleared_m2"),
    area_reduced_m2: sum("area_reduced_m2"),
    area_prepared_m2: sum("area_prepared_m2"),
    by_directorate: Object.fromEntries(rows.map((r) => [r.directorate, r])),
    devices_by_implementer: implementerRows.filter((r) => r.year === y),
  };
}

// --- hazard catalogue with automatic evidence ------------------------------------------------------
const catalogue = readJson(cur("hazards/hazards.json"));
const compiled = catalogue.hazards.map((h) => ({
  ...h,
  rules: h.match.map((m) => ({
    category: m.category ?? null,
    subcategory: m.subcategory ? new RegExp(m.subcategory, "i") : null,
    model: m.model ? new RegExp(m.model, "i") : null,
    model_not: m.model_not ? new RegExp(m.model_not, "i") : null,
  })),
}));
const ruleMatches = (rule, row) =>
  (!rule.category || row.category === rule.category) &&
  (!rule.subcategory || rule.subcategory.test(row.subcategory)) &&
  (!rule.model || rule.model.test(row.model)) &&
  (!rule.model_not || !rule.model_not.test(row.model));
const matchesAny = (h, row) => h.rules.some((rule) => ruleMatches(rule, row));

const unmatchedModels = new Set();
for (const row of modelRows) if (!compiled.some((h) => matchesAny(h, row))) unmatchedModels.add(`${row.category} / ${row.subcategory} / ${row.model}`);
if (unmatchedModels.size) warnings.push(`device models not linked to any catalogue entry: ${[...unmatchedModels].join("; ")}`);

const categories = new Set(catalogue.categories.map((c) => c.id));
const hazards = compiled.map(({ rules, match: _match, ...h }) => {
  void _match; // match rules are compiled into `rules`; not part of the published record
  if (!categories.has(h.category)) fail(`hazard ${h.id}: unknown category ${h.category}`);
  if (!CONFIDENCE.has(h.confidence)) fail(`hazard ${h.id}: bad confidence`);
  if (h.origin?.source) cite(h.origin.source.id, `hazard ${h.id} origin`);
  if (h.manufacturer?.source) cite(h.manufacturer.source.id, `hazard ${h.id} manufacturer`);
  for (const e of h.evidence) cite(e.source_id, `hazard ${h.id} evidence`);
  const destroyed = {};
  for (const row of modelRows) if (matchesAny({ rules }, row)) destroyed[row.year] = (destroyed[row.year] ?? 0) + row.count;
  const victimRecords = victimsByDevice
    .filter((row) => row.model.split(/,\s*/).some((m) => matchesAny({ rules }, { ...row, model: m })))
    .map((row) => ({ year: row.year, directorate: row.directorate, district: row.district || null, model: row.model, victims: row.victims, source_id: row.source_id, locator: row.locator, joint: row.model.includes(",") }));
  const autoEvidence = [];
  for (const [year, count] of Object.entries(destroyed)) {
    const sourceId = { 2024: "iraq-art7-2025", 2025: "iraq-art7-2026" }[year];
    autoEvidence.push({ source_id: sourceId, locator: "Table 12 — devices found during clearance, by model", text: `${count.toLocaleString("en")} recorded during IKMAA clearance in ${year}.`, year: Number(year), count });
    cite(sourceId, `hazard ${h.id} auto-evidence`);
  }
  const documented = h.evidence.length + autoEvidence.length + victimRecords.length > 0;
  if (!documented) fail(`hazard ${h.id}: no evidence of documentation in the Kurdistan Region`);
  return { ...h, documented_in_kri: documented, destroyed_by_year: destroyed, victim_records: victimRecords, evidence: [...h.evidence, ...autoEvidence] };
});

// identification images: curated captions + machine-read licence data (scripts/fetch-images.mjs)
const imageList = readJson(cur("hazards/images.json")).images;
const imageManifest = readJson(path.join(root, "data/sources/image-manifest.json")).images;
const hazardIds = new Set(hazards.map((h) => h.id));
const IMAGE_CONTEXT = new Set(["in-ground", "as-found", "recovered", "found-in-iraq", "display", "reference", "historical"]);
const imagesByHazard = {};
for (const img of imageList) {
  const m = imageManifest[img.id];
  const where = `image ${img.id}`;
  if (!hazardIds.has(img.hazard_id)) fail(`${where}: unknown hazard ${img.hazard_id}`);
  if (!IMAGE_CONTEXT.has(img.context)) fail(`${where}: unknown context ${img.context}`);
  if (!img.caption || !img.alt) fail(`${where}: caption and alt text are required`);
  if (!m) {
    fail(`${where}: not in image manifest — run scripts/fetch-images.mjs`);
    continue;
  }
  if (!existsSync(path.join(root, "public", m.file))) fail(`${where}: file ${m.file} missing`);
  const credit = img.credit_display ?? (m.artist && !/unknown author/i.test(m.artist) ? m.artist : null);
  if (!credit) fail(`${where}: no display credit`);
  (imagesByHazard[img.hazard_id] ??= []).push({
    id: img.id,
    src: m.file,
    width: m.width,
    height: m.height,
    caption: img.caption,
    alt: img.alt,
    context: img.context,
    location_note: img.location_note,
    credit,
    license: m.license,
    license_url: m.license_url,
    source_page: m.source_page,
    modifications: m.modifications,
  });
}
for (const h of hazards) h.images = imagesByHazard[h.id] ?? [];

// device rows with their resolved catalogue entry (first matching rule wins)
const deviceModels = modelRows.map((row) => ({
  year: row.year,
  directorate: row.directorate || null,
  district: row.district || null,
  implementer: row.implementer,
  category: row.category,
  subcategory: row.subcategory,
  model: row.model,
  count: row.count,
  hazard_type_id: compiled.find((h) => matchesAny(h, row))?.id ?? null,
  source_id: row.source_id,
  locator: `Table 12, PDF p. ${row.pdf_page}`,
}));

// --- history -----------------------------------------------------------------------------------------
const timeline = readJson(cur("history/timeline.json"));
const zones = readJson(cur("history/zones.json"));
const zoneIds = new Set(zones.zones.map((z) => z.id));
const periodIds = new Set(timeline.periods.map((p) => p.id));
for (const z of zones.zones) for (const s of z.source_ids) cite(s, `zone ${z.id}`);
for (const p of timeline.periods) for (const z of p.map?.zone_ids ?? []) if (!zoneIds.has(z)) fail(`period ${p.id}: unknown zone ${z}`);
for (const e of timeline.events) {
  if (!periodIds.has(e.period_id)) fail(`event ${e.id}: unknown period`);
  if (!CONFIDENCE.has(e.confidence)) fail(`event ${e.id}: bad confidence`);
  if (!e.sources?.length) fail(`event ${e.id}: no sources`);
  for (const s of e.sources) cite(s.id, `event ${e.id}`);
  linkDiscrepancy(e.discrepancy_id, `event ${e.id}`, { event_id: e.id });
}

// --- safety + map layer registry ------------------------------------------------------------------------
const safety = readJson(cur("safety.json"));
for (const c of safety.contacts) for (const s of c.sources) cite(s.id, `safety contact ${c.id}`);
if (safety.signs?.context_source) cite(safety.signs.context_source.id, "safety context");
const mapLayers = readJson(cur("map-layers.json"));
const LAYER_STATUS = new Set(["available", "aggregate-only", "not-public", "not-applicable", "not-yet-available"]);
for (const l of mapLayers.layers) {
  if (!LAYER_STATUS.has(l.status)) fail(`map layer ${l.id}: bad status ${l.status}`);
  if (l.status === "available" && !l.source_ids.length) fail(`map layer ${l.id}: available layers need sources`);
  for (const s of l.source_ids) cite(s, `map layer ${l.id}`);
}

const unitZones = readJson(rel("map-unit-zones.json"));

// device types recorded during clearance per map unit (only the 2024 table carries districts)
const devicesByUnit = {};
for (const row of modelRows.filter((r) => r.district)) {
  const unit = resolveUnit(row.directorate, row.district, `device model ${row.district}`);
  const h = compiled.find((c) => matchesAny(c, row));
  const key = h?.id ?? `${row.category}: ${row.model}`;
  const bucket = ((devicesByUnit[unit] ??= {})[row.year] ??= {});
  bucket[key] = (bucket[key] ?? 0) + row.count;
}

// --- map-unit attributes for the choropleth -----------------------------------------------------------
const govObs = observations.filter((o) => o.scope.type === "governorate");
const unitFeatures = mapUnitsGeo.features.map((f) => {
  const id = f.properties.map_unit_id;
  const p = { ...f.properties };
  for (const y of years) {
    const u = contamination.by_year[y].by_map_unit[id];
    p[`ap_${y}_m2`] = u?.total_area_m2 ?? 0;
    p[`ap_sha_${y}_m2`] = u?.sha_area_m2 ?? 0;
    p[`ap_${y}_areas`] = u ? u.cha_count + u.sha_count : 0;
    p[`ap_cha_${y}_m2`] = u?.cha_area_m2 ?? 0;
  }
  p.ied_2025_m2 = contamination.improvised.by_map_unit[id]?.area_m2 ?? 0;
  p.ied_2025_areas = contamination.improvised.by_map_unit[id]?.hazard_areas ?? 0;
  for (const y of casualties.years) p[`victims_${y}`] = casualties.by_year[y].by_map_unit[id]?.total ?? 0;
  p.zones = (unitZones[id] ?? []).join("|");
  p.handovers = handovers.filter((h) => h.map_unit_id === id).length;
  p.victims_2023_2025 = casualties.years.reduce((s, y) => s + (casualties.by_year[y].by_map_unit[id]?.total ?? 0), 0);
  return { ...f, properties: p };
});
const SUB_PROPS = (pcode) => {
  const s = subdistricts.by_pcode[pcode];
  const p = {};
  for (const y of annexYears) {
    const t = s.by_year[y];
    p[`sd_${y}_m2`] = t?.total_area_m2 ?? 0;
    p[`sd_cha_${y}_m2`] = t?.cha_area_m2 ?? 0;
    p[`sd_sha_${y}_m2`] = t?.sha_area_m2 ?? 0;
    p[`sd_${y}_areas`] = t ? t.cha_count + t.sha_count : 0;
  }
  return p;
};
const unitInfo = new Map(readCsv(cur("crosswalk/map_units.csv")).map((u) => [u.map_unit_id, u]));
const subContext = (f) => ({ role: unitInfo.get(f.properties.map_unit_id)?.role, cod_ab_governorate: unitInfo.get(f.properties.map_unit_id)?.cod_ab_governorate });
const subFeaturesData = subGeo.features.map((f) => ({ ...f, properties: { ...f.properties, ...subContext(f), ...SUB_PROPS(f.properties.pcode) } }));
const subPointsGeo = readJson(rel("geo/subdistrict-points.geojson"));
const subPointsData = subPointsGeo.features.map((f) => ({ ...f, properties: { ...f.properties, ...SUB_PROPS(f.properties.pcode) } }));

const pointsGeo = readJson(rel("geo/map-unit-points.geojson"));
const unitProps = new Map(unitFeatures.map((f) => [f.properties.map_unit_id, f.properties]));
const pointFeatures = pointsGeo.features.map((f) => ({ ...f, properties: { ...unitProps.get(f.properties.map_unit_id) } }));

const govGeo = readJson(rel("geo/governorates.geojson"));
const govFeatures = govGeo.features.map((f) => {
  const p = { ...f.properties };
  for (const o of govObs.filter((o) => o.scope.id === p.pcode)) {
    const key = `${o.metric}_${o.period.as_of?.slice(0, 4) ?? o.period.end?.slice(0, 4)}`;
    p[key] = o.unit === "m2" ? o.value : o.value * 1e6;
  }
  return { ...f, properties: p };
});

// --- write release ---------------------------------------------------------------------------------------
if (errors.length) {
  console.error(`\n${errors.length} validation error(s):\n  - ${errors.join("\n  - ")}`);
  process.exit(1);
}
for (const w of warnings) console.warn(`warning: ${w}`);

const writeJson = (name, data) => {
  writeFileSync(rel(name), JSON.stringify(data, null, name.endsWith(".geojson") ? 0 : 1));
  console.log(`  → data/release/${name}`);
};
writeJson("geo/map-units-data.geojson", { ...mapUnitsGeo, features: unitFeatures });
writeJson("geo/map-unit-points-data.geojson", { ...pointsGeo, features: pointFeatures });
writeJson("geo/governorates-data.geojson", { ...govGeo, features: govFeatures });
writeJson("geo/subdistricts-data.geojson", { ...subGeo, features: subFeaturesData });
writeJson("geo/subdistrict-points-data.geojson", { ...subPointsGeo, features: subPointsData });
writeJson("subdistricts.json", subdistricts);
writeJson("subdistrict-detail.json", subdistrictDetail);

const sourcesOut = sources.map((s) => ({
  ...s,
  retrieved: s.retrieve ? manifest.files[s.retrieve.file] ?? null : null,
  cited_by: usage.get(s.id),
}));
writeJson("sources.json", sourcesOut);
writeJson("observations.json", observations);
writeJson("discrepancies.json", [...discrepancyById.values()]);
writeJson("contamination.json", contamination);
writeJson("casualties.json", casualties);
writeJson("clearance.json", clearance);
writeJson("device-models.json", deviceModels);
writeJson("devices-by-map-unit.json", devicesByUnit);
writeJson("hazards.json", { categories: catalogue.categories, hazards });
writeJson("timeline.json", { ...timeline, zones: zones.zones });
writeJson("map-units.json", readCsv(cur("crosswalk/map_units.csv")));
writeJson("safety.json", safety);
writeJson("map-layers.json", mapLayers);
writeJson("reporting-units.json", reportingUnits);

// release manifest: hashes of every curated input, so a release can be reproduced and audited
const inputs = {};
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else inputs[path.relative(root, p)] = createHash("sha256").update(readFileSync(p)).digest("hex");
  }
};
walk(path.join(root, "data/curated"));
for (const f of ["data/sources/sources.json", "data/sources/image-manifest.json"]) {
  inputs[f] = createHash("sha256").update(readFileSync(path.join(root, f))).digest("hex");
}
const contentHash = createHash("sha256").update(JSON.stringify(inputs)).digest("hex").slice(0, 12);
writeJson("release.json", {
  release_id: `${new Date().toISOString().slice(0, 10)}-${contentHash}`,
  content_hash: contentHash,
  built_at: new Date().toISOString(),
  counts: {
    sources: sources.length,
    observations: observations.length,
    discrepancies: discrepancies.length,
    hazards: hazards.length,
    events: timeline.events.length,
    map_units: mapUnitIds.size,
  },
  uncited_sources: [...usage].filter(([, n]) => n === 0).map(([id]) => id),
  inputs,
});
console.log(`release ${contentHash}: ${observations.length} observations, ${hazards.length} hazards, ${sources.length} sources`);
