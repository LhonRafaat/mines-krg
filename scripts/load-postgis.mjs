#!/usr/bin/env node
// Loads db/schema.sql and the current data release into PostGIS, then runs integrity checks.
//
//   DATABASE_URL=postgres://mines_krg:mines_krg_local_only@localhost:54329/mines_krg \
//     node scripts/load-postgis.mjs --reset
//
// --reset drops and recreates the public schema (local development databases only).

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import pg from "pg";
import { readCsv } from "./lib/csv.mjs";

const root = path.resolve(import.meta.dirname, "..");
const release = (p) => JSON.parse(readFileSync(path.join(root, "data/release", p), "utf8"));
const url = process.env.DATABASE_URL ?? "postgres://mines_krg:mines_krg_local_only@localhost:54329/mines_krg";
const client = new pg.Client({ connectionString: url });
await client.connect();
const q = (sql, params) => client.query(sql, params);

if (process.argv.includes("--reset")) {
  if (!/localhost|127\.0\.0\.1/.test(url)) throw new Error("--reset is only allowed against a local database");
  await q("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;");
}
await q(readFileSync(path.join(root, "db/schema.sql"), "utf8"));

const meta = release("release.json");
await q("BEGIN");
try {
  // sources + imports
  for (const s of release("sources.json")) {
    await q(
      `INSERT INTO sources (id, short_title, title, publisher, published, published_precision, accessed, url, document_type, tier,
         default_confidence, coverage_from, coverage_to, as_of, geographic_precision, license, citation, limitations,
         public_display_note, sha256, retrieved_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
      [s.id, s.short, s.title, s.publisher, s.published, s.published_precision ?? null, s.accessed, s.url, s.type, s.tier, s.confidence,
        s.coverage?.from ?? null, s.coverage?.to ?? null, s.coverage?.as_of ?? null, s.geographic_precision, s.license ?? null, s.citation,
        s.limitations, s.public_display, s.retrieved?.sha256 ?? null, s.retrieved?.retrieved_at ?? null],
    );
  }
  const importIds = new Map();
  for (const s of release("sources.json")) {
    const { rows } = await q(
      `INSERT INTO data_imports (source_id, method, input_sha256, release_id, imported_by, notes) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [s.id, "release-loader:scripts/load-postgis.mjs", s.retrieved?.sha256 ?? null, meta.release_id, process.env.USER ?? null, null],
    );
    importIds.set(s.id, rows[0].id);
  }

  for (const d of release("discrepancies.json")) {
    await q(`INSERT INTO discrepancy_groups VALUES ($1,$2,$3,$4,$5,$6)`, [d.id, d.title, d.status, d.summary, d.explanation, d.display_rule]);
  }

  // administrative units at full resolution, straight from COD-AB
  const work = mkdtempSync(path.join(tmpdir(), "codab-"));
  execFileSync("unzip", ["-o", "-q", path.join(root, "data/raw/irq_admin_boundaries.geojson.zip"), "-d", work]);
  const KRI = new Set(["IQG09", "IQG11", "IQG06"]);
  for (const level of [0, 1, 2, 3]) {
    const fc = JSON.parse(readFileSync(path.join(work, `irq_admin${level}.geojson`), "utf8"));
    for (const f of fc.features) {
      const p = f.properties;
      const pcode = p[`adm${level}_pcode`];
      const parent = level === 0 ? null : p[`adm${level - 1}_pcode`];
      await q(
        `INSERT INTO admin_units (pcode, level, name_en, name_ar, parent_pcode, is_kri, valid_on, geom, source_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7, ST_Multi(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON($8), 4326))), 'ocha-cod-ab-irq')`,
        [pcode, level, p[`adm${level}_name`], p[`adm${level}_name1`] ?? null, parent, KRI.has(pcode.slice(0, 5)) && level > 0, p.valid_on, JSON.stringify(f.geometry)],
      );
    }
  }
  rmSync(work, { recursive: true, force: true });

  // map units are dissolved inside PostGIS from the crosswalk — the database is the reference implementation
  const units = release("map-units.json");
  const unitGeo = new Map(release("geo/map-units.geojson").features.map((f) => [f.properties.map_unit_id, f.properties]));
  for (const u of units) {
    const pcodes = u.cod_ab_admin2_pcodes.split("|");
    await q(
      `INSERT INTO map_units (id, name, role, note, area_km2, geom)
       SELECT $1, $2, $3, $4, round((ST_Area(ST_Union(geom)::geography) / 1e6)::numeric, 1), ST_Multi(ST_Union(geom))
       FROM admin_units WHERE pcode = ANY($5)`,
      [u.map_unit_id, u.name, u.role, u.note || null, pcodes],
    );
    for (const p of pcodes) await q(`INSERT INTO map_unit_admin_units VALUES ($1,$2)`, [u.map_unit_id, p]);
    if (!unitGeo.has(u.map_unit_id)) throw new Error(`map unit ${u.map_unit_id} missing from release geometry`);
  }
  const ruIds = new Map();
  for (const r of release("reporting-units.json")) {
    const { rows } = await q(`INSERT INTO reporting_units (directorate, district, map_unit_id, relation, note) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [r.ikmaa_directorate, r.ikmaa_district, r.map_unit_id, r.relation, r.note || null]);
    ruIds.set(`${r.ikmaa_directorate}|${r.ikmaa_district}`, rows[0].id);
  }

  // operators
  const clearance = release("clearance.json");
  for (const [id, name] of Object.entries(clearance.implementers)) {
    await q(`INSERT INTO operators VALUES ($1,$2,$3)`, [id, name, id === "MAG" ? "ngo" : "authority-directorate"]);
  }

  // hazard catalogue
  const { hazards } = release("hazards.json");
  for (const h of hazards) {
    await q(
      `INSERT INTO hazard_types (id, name, alt_names, category, type_label, origin_country, origin_designation, origin_source_id,
         manufacturer_note, summary, historical_context, documented_in_kri, confidence)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [h.id, h.name, h.alt_names, h.category, h.type_label, h.origin?.country ?? null, h.origin?.designation ?? null, h.origin?.source?.id ?? null,
        h.manufacturer?.text ?? null, h.summary, h.historical_context, h.documented_in_kri, h.confidence],
    );
    for (const img of h.images) {
      await q(
        `INSERT INTO hazard_type_images (hazard_type_id, url, license, attribution, source_id, verified_by, verified_at) VALUES ($1,$2,$3,$4,NULL,$5,$6)`,
        [h.id, img.source_page, img.license, img.credit, "licence read from Wikimedia Commons API; identity checked visually", meta.built_at.slice(0, 10)],
      );
    }
    for (const e of h.evidence) {
      await q(`INSERT INTO hazard_type_evidence (hazard_type_id, source_id, locator, text, year, count) VALUES ($1,$2,$3,$4,$5,$6)`,
        [h.id, e.source_id, e.locator, e.text, e.year ?? null, e.count ?? null]);
    }
  }

  // history
  const timeline = release("timeline.json");
  for (const p of timeline.periods) await q(`INSERT INTO historical_periods VALUES ($1,$2,$3,$4,$5)`, [p.id, p.label, p.start, p.end, p.summary]);
  for (const e of timeline.events) {
    await q(`INSERT INTO historical_events VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [e.id, e.period_id, e.date, e.title, e.description, e.affected_areas, e.conflict, e.contamination_types, e.confidence, e.uncertainty, e.discrepancy_id ?? null]);
    for (const s of e.sources) await q(`INSERT INTO historical_event_sources VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`, [e.id, s.id, s.locator]);
  }
  const zoneGeo = release("geo/historical-zones.geojson");
  for (const z of timeline.zones) {
    const geoms = zoneGeo.features.filter((f) => f.properties.zone_id === z.id).map((f) => f.geometry);
    await q(
      `INSERT INTO historical_zones
       SELECT $1,$2,$3,$4,$5, ST_Multi(ST_Union(ST_SetSRID(ST_GeomFromGeoJSON(g), 4326))), $7 FROM unnest($6::text[]) g`,
      [z.id, z.period_id, z.label, z.rationale, z.confidence, geoms.map((g) => JSON.stringify(g)), z.source_ids],
    );
  }

  // observations (+ the per-district Article 7 table as district-scoped observations)
  const insertObs = (o) =>
    q(`INSERT INTO observations VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
      [o.id, o.metric, o.value, o.value_max, o.qualifier, o.unit, o.scope.type, o.scope.id, o.scope.label, o.period.start, o.period.end, o.period.as_of,
        o.hazard, o.status, o.confidence, o.source_id, o.locator, o.discrepancy_id, o.note]);
  for (const o of release("observations.json")) await insertObs(o);
  const contamination = release("contamination.json");
  for (const y of contamination.years) {
    const yr = contamination.by_year[y];
    for (const u of Object.values(yr.by_map_unit)) {
      for (const d of u.ikmaa_districts) {
        for (const [status, value] of [["cha", d.cha_area_m2], ["sha", d.sha_area_m2]]) {
          if (!value) continue;
          await insertObs({
            id: `ikmaa-district-${y}-${d.directorate}-${d.district}-${status}`.toLowerCase().replace(/\s+/g, "-"),
            metric: "hazard_area_remaining", value, value_max: null, qualifier: null, unit: "m2",
            scope: { type: "ikmaa_district", id: `${d.directorate}|${d.district}`, label: d.district },
            period: { start: null, end: null, as_of: yr.as_of }, hazard: "ap-mine", status, confidence: "HIGH",
            source_id: yr.source_id, locator: `Table 4, PDF p. ${d.pdf_page}`, discrepancy_id: null, note: null,
          });
        }
      }
    }
  }

  // casualties (aggregated counts only)
  for (const r of readCsv(path.join(root, "data/curated/casualties/ikmaa_victims_by_district.csv"))) {
    await q(
      `INSERT INTO casualty_counts (period_start, period_end, reporting_unit_id, map_unit_id, directorate, outcome, count, confidence, source_id, source_locator)
       SELECT make_date($1,1,1), make_date($1,12,31), $2, ru.map_unit_id, $3, $4, $5, 'HIGH', $6, $7 FROM reporting_units ru WHERE ru.id = $2`,
      [Number(r.year), ruIds.get(`${r.directorate}|${r.district}`), r.directorate, r.outcome, Number(r.victims), r.source_id, `Victims per district, PDF p. ${r.pdf_page}`],
    );
  }
  for (const r of readCsv(path.join(root, "data/curated/casualties/ikmaa_victims_by_device.csv"))) {
    const hazard = hazards.find((h) => h.victim_records.some((v) => v.year === Number(r.year) && v.model === r.model));
    await q(
      `INSERT INTO casualty_counts (period_start, period_end, directorate, outcome, device_category, device_model, hazard_type_id, count, confidence, source_id, source_locator, discrepancy_id)
       VALUES (make_date($1,1,1), make_date($1,12,31), $2, 'total', $3, $4, $5, $6, 'HIGH', $7, $8, $9)`,
      [Number(r.year), r.directorate, r.category, r.model, hazard?.id ?? null, Number(r.victims), r.source_id, r.locator,
        Number(r.year) === 2025 ? "kri-victims-2025-device-table" : null],
    );
  }

  // clearance
  for (const y of clearance.years) {
    const yr = clearance.by_year[y];
    for (const [directorate, d] of Object.entries(yr.by_directorate)) {
      const dev = yr.devices_by_implementer.filter((r) => r.directorate === directorate);
      await q(
        `INSERT INTO clearance_operations (directorate, period_start, period_end, area_reduced_m2, area_cleared_m2, ap_destroyed, at_destroyed,
           ied_destroyed, uxo_destroyed, other_destroyed, confidence, source_id, source_locator, import_id)
         VALUES ($1, make_date($2,1,1), make_date($2,12,31), $3,$4,$5,$6,$7,$8,$9,'HIGH',$10,$11,$12)`,
        [directorate, y, d.area_reduced_m2, d.area_cleared_m2, dev.reduce((s, r) => s + r.ap, 0), dev.reduce((s, r) => s + r.at, 0),
          dev.reduce((s, r) => s + r.ied, 0), dev.reduce((s, r) => s + r.uxo, 0), dev.reduce((s, r) => s + r.ill, 0), yr.source_id,
          `Tables 10–11, PDF p. ${d.pdf_page}`, importIds.get(yr.source_id)],
      );
    }
  }
  for (const h of clearance.handovers) {
    await q(
      `INSERT INTO clearance_operations (reporting_unit_id, directorate, operator_id, period_start, period_end, handed_over_date, area_cleared_m2,
         confidence, source_id, source_locator, discrepancy_id, note)
       VALUES ($1,$2,$3,$4,$4,$5,$6,'HIGH',$7,'press release',$8,$9)`,
      [ruIds.get(`${h.ikmaa_directorate}|${h.ikmaa_district}`) ?? null, h.ikmaa_directorate, h.implementer === "MAG" ? "MAG" : null, h.date,
        h.status === "handed-over" ? h.date : null, h.area_m2, h.source_id, h.discrepancy_id || null, h.site_label],
    );
  }
  for (const d of release("device-models.json")) {
    await q(
      `INSERT INTO devices_destroyed (year, directorate, district, operator_id, category, subcategory, model, hazard_type_id, quantity, source_id, source_locator)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [d.year, d.directorate, d.district, d.implementer, d.category, d.subcategory, d.model, d.hazard_type_id, d.count, d.source_id, d.locator],
    );
  }
  await q("COMMIT");
} catch (err) {
  await q("ROLLBACK");
  throw err;
}

// --- integrity checks -------------------------------------------------------------------------------------
const checks = [
  ["invalid geometries", `SELECT count(*)::int AS n FROM admin_units WHERE NOT ST_IsValid(geom)`, (n) => n === 0],
  ["map units without geometry", `SELECT count(*)::int AS n FROM map_units WHERE geom IS NULL OR ST_IsEmpty(geom)`, (n) => n === 0],
  ["observations without a source", `SELECT count(*)::int AS n FROM observations o LEFT JOIN sources s ON s.id = o.source_id WHERE s.id IS NULL`, (n) => n === 0],
  [
    "district rows sum to the reported 2025 total",
    `SELECT (SELECT sum(area_m2) FROM public_reported_district_contamination WHERE as_of = '2025-12-31')::bigint
          - (SELECT value FROM observations WHERE id = 'kri-ap-remaining-2025')::bigint AS n`,
    (n) => Number(n) === 0,
  ],
  [
    "map-unit areas agree with COD-AB (±1%)",
    `SELECT count(*)::int AS n FROM map_units mu
       JOIN LATERAL (SELECT sum(ST_Area(a.geom::geography)) / 1e6 AS km2 FROM admin_units a JOIN map_unit_admin_units m ON m.pcode = a.pcode WHERE m.map_unit_id = mu.id) c ON true
      WHERE abs(c.km2 - mu.area_km2) / c.km2 > 0.01`,
    (n) => n === 0,
  ],
];
let ok = true;
for (const [label, sql, pass] of checks) {
  const { rows } = await q(sql);
  const good = pass(rows[0].n);
  ok &&= good;
  console.log(`${good ? "✓" : "✗"} ${label} (${rows[0].n})`);
}
const { rows: counts } = await q(`SELECT
  (SELECT count(*) FROM sources) AS sources, (SELECT count(*) FROM admin_units) AS admin_units, (SELECT count(*) FROM map_units) AS map_units,
  (SELECT count(*) FROM observations) AS observations, (SELECT count(*) FROM casualty_counts) AS casualty_rows,
  (SELECT count(*) FROM devices_destroyed) AS device_rows, (SELECT count(*) FROM historical_events) AS events`);
console.log(`loaded release ${meta.release_id}:`, counts[0]);
await client.end();
process.exit(ok ? 0 : 1);
