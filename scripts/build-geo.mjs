#!/usr/bin/env node
// Builds the web geography from OCHA COD-AB (Iraq) boundaries.
//
// Inputs:  data/raw/irq_admin_boundaries.geojson.zip   (scripts/fetch-sources.mjs)
//          data/curated/crosswalk/map_units.csv
//          data/curated/history/zones.json              (localities named by sources)
// Outputs: data/release/geo/*.geojson
//
// Nothing here invents a boundary: every output polygon is a COD-AB polygon or a
// dissolve of COD-AB polygons. Generalised historical zones are flagged as such.

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { area, pointOnFeature } from "@turf/turf";
import mapshaper from "mapshaper";
import { readCsv } from "./lib/csv.mjs";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "data/release/geo");
mkdirSync(outDir, { recursive: true });

// --- load COD-AB -----------------------------------------------------------------
const work = mkdtempSync(path.join(tmpdir(), "codab-"));
execFileSync("unzip", ["-o", "-q", path.join(root, "data/raw/irq_admin_boundaries.geojson.zip"), "-d", work]);
const load = (level) => JSON.parse(readFileSync(path.join(work, `irq_admin${level}.geojson`), "utf8"));
const admin0 = load(0);
const admin1 = load(1);
const admin2 = load(2);
const admin3 = load(3);
rmSync(work, { recursive: true, force: true });

const KRI_GOVERNORATES = new Set(["IQG09", "IQG11", "IQG06"]); // Duhok, Erbil, Al-Sulaymaniyah
const PRECISION = 0.0001; // ~11 m — ample for district-level generalisation

// --- helpers -----------------------------------------------------------------------
async function ms(command, features) {
  const input = { "in.json": JSON.stringify({ type: "FeatureCollection", features }) };
  const out = await mapshaper.applyCommands(`-i in.json ${command} -o out.json format=geojson precision=${PRECISION}`, input);
  const json = JSON.parse(out["out.json"]);
  // mapshaper writes a GeometryCollection when the layer has no attribute fields
  return json.features ?? json.geometries.map((geometry) => ({ type: "Feature", geometry, properties: {} }));
}

const key = ([x, y]) => `${x.toFixed(6)},${y.toFixed(6)}`;
const rings = (geom) => (geom.type === "Polygon" ? geom.coordinates : geom.coordinates.flat());

// Vertices on Iraq's international boundary. COD-AB is topologically consistent,
// so districts on the border share these exact vertices.
const borderVertices = new Set();
for (const f of admin0.features) for (const ring of rings(f.geometry)) for (const c of ring) borderVertices.add(key(c));

// Classify a shared border vertex by neighbouring country. Within the area covered
// here, the Iraq–Türkiye boundary lies north of 37.0°N and west of the
// Iraq–Iran–Türkiye tripoint (~44.79°E); the Iraq–Syria boundary lies west of 42.4°E;
// everything else east of 44.3°E is the Iraq–Iran boundary.
function neighbourOf([lon, lat]) {
  if (lon < 42.4) return "syria";
  if (lat >= 37.0 && lon <= 44.79) return "turkiye";
  if (lon >= 44.3) return "iran";
  return null;
}

function borderNeighbours(features) {
  const found = new Set();
  for (const f of features) for (const ring of rings(f.geometry)) for (const c of ring) {
    if (borderVertices.has(key(c))) {
      const n = neighbourOf(c);
      if (n) found.add(n);
    }
  }
  return [...found].sort();
}

const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const write = (name, features, meta = {}) => {
  const fc = { type: "FeatureCollection", metadata: { source: "ocha-cod-ab-irq", license: "CC BY-IGO", ...meta }, features };
  writeFileSync(path.join(outDir, name), JSON.stringify(fc));
  console.log(`  → data/release/geo/${name} (${features.length} features, ${(JSON.stringify(fc).length / 1024).toFixed(0)} KB)`);
};

// --- governorates (context + KRI highlight) ---------------------------------------------
const govFeatures = admin1.features.map((f) => ({
  type: "Feature",
  geometry: f.geometry,
  properties: {
    pcode: f.properties.adm1_pcode,
    name: f.properties.adm1_name,
    name_ar: f.properties.adm1_name1,
    kri: KRI_GOVERNORATES.has(f.properties.adm1_pcode),
    area_km2: round(f.properties.area_sqkm, 0),
  },
}));
write("governorates.geojson", await ms("-simplify 8% keep-shapes", govFeatures), {
  note: "COD-AB shows 18 governorates; Halabja (19th governorate since 2025) is shown as Halabcha district of Al-Sulaymaniyah.",
});

const kriOutline = await ms("-dissolve -simplify 15% keep-shapes", govFeatures.filter((f) => f.properties.kri));
kriOutline[0].properties = {
  name: "Kurdistan Region of Iraq — Duhok, Erbil and Al-Sulaymaniyah governorates as represented in COD-AB",
};
write("kri-outline.geojson", kriOutline, {
  note: "Outline of the three KRI governorates in the federal COD-AB frame (Halabja included within Al-Sulaymaniyah). Areas administered by the KRG outside these governorates are not included; the outline takes no position on disputed territories.",
});

// --- map units (district-level reporting geography) ---------------------------------------
const unitRows = readCsv(path.join(root, "data/curated/crosswalk/map_units.csv"));
const pcodeToUnit = new Map();
for (const row of unitRows) for (const p of row.cod_ab_admin2_pcodes.split("|")) pcodeToUnit.set(p, row);

const tagged = admin2.features
  .filter((f) => pcodeToUnit.has(f.properties.adm2_pcode))
  .map((f) => ({ type: "Feature", geometry: f.geometry, properties: { map_unit_id: pcodeToUnit.get(f.properties.adm2_pcode).map_unit_id } }));

const missing = unitRows.flatMap((r) => r.cod_ab_admin2_pcodes.split("|")).filter((p) => !admin2.features.some((f) => f.properties.adm2_pcode === p));
if (missing.length) throw new Error(`crosswalk references unknown COD-AB pcodes: ${missing.join(", ")}`);

const unitBorders = new Map();
for (const row of unitRows) {
  unitBorders.set(row.map_unit_id, borderNeighbours(tagged.filter((f) => f.properties.map_unit_id === row.map_unit_id)));
}

// Dissolve at full resolution (for accurate areas), then simplify for the web.
const dissolved = await ms("-dissolve map_unit_id", tagged);
const areaById = new Map(dissolved.map((f) => [f.properties.map_unit_id, area(f) / 1e6]));
const simplified = await ms("-simplify 15% keep-shapes", dissolved);

const units = simplified.map((f) => {
  const row = unitRows.find((r) => r.map_unit_id === f.properties.map_unit_id);
  return {
    type: "Feature",
    id: row.map_unit_id,
    geometry: f.geometry,
    properties: {
      map_unit_id: row.map_unit_id,
      name: row.name,
      cod_ab_pcodes: row.cod_ab_admin2_pcodes,
      cod_ab_governorate: row.cod_ab_governorate,
      role: row.role,
      area_km2: round(areaById.get(row.map_unit_id), 0),
      borders: unitBorders.get(row.map_unit_id).join("|"),
      note: row.note || null,
    },
  };
});
write("map-units.geojson", units, {
  note: "District-level map units: COD-AB admin-2 districts, with two composite units where IKMAA reports KRG districts that COD-AB does not represent.",
});

const labels = units.map((f) => {
  const p = pointOnFeature(f);
  p.properties = { map_unit_id: f.properties.map_unit_id, name: f.properties.name };
  p.geometry.coordinates = p.geometry.coordinates.map((c) => Math.round(c / PRECISION) * PRECISION);
  return p;
});
write("map-unit-points.geojson", labels, {
  note: "One representative point inside each map unit, used to place district-level symbols. These are NOT incident or hazard locations.",
});

// --- subdistricts (COD-AB admin 3) inside the map units -----------------------------------------------
const pcodeToUnitId = new Map(unitRows.flatMap((r) => r.cod_ab_admin2_pcodes.split("|").map((p) => [p, r.map_unit_id])));
const subFeatures = admin3.features
  .filter((f) => pcodeToUnitId.has(f.properties.adm2_pcode))
  .map((f) => ({
    type: "Feature",
    geometry: f.geometry,
    properties: {
      pcode: f.properties.adm3_pcode,
      name: f.properties.adm3_name.replace(/^Markaz /, "") + (f.properties.adm3_name.startsWith("Markaz ") ? " (centre)" : ""),
      cod_ab_name: f.properties.adm3_name,
      name_ar: f.properties.adm3_name1,
      map_unit_id: pcodeToUnitId.get(f.properties.adm2_pcode),
      area_km2: round(area(f) / 1e6, 1),
    },
  }));
const subSimplified = await ms("-simplify 15% keep-shapes", subFeatures);
const subs = subSimplified.map((f) => ({ ...f, id: f.properties.pcode }));
write("subdistricts.geojson", subs, { note: "COD-AB admin-3 subdistricts within the map units. IKMAA records are placed in them via the OCHA gazetteer (see scripts/extract/match_subdistricts.py)." });
const subPoints = subs.map((f) => {
  const p = pointOnFeature(f);
  p.properties = { pcode: f.properties.pcode, name: f.properties.name, map_unit_id: f.properties.map_unit_id };
  p.geometry.coordinates = p.geometry.coordinates.map((c) => Math.round(c / PRECISION) * PRECISION);
  return p;
});
write("subdistrict-points.geojson", subPoints, { note: "Label points inside each subdistrict. Not hazard locations." });

// search index: names a visitor might type, per map unit (COD-AB district + subdistrict names)
const search = unitRows.map((row) => {
  const pcodes = row.cod_ab_admin2_pcodes.split("|");
  const a2 = admin2.features.filter((f) => pcodes.includes(f.properties.adm2_pcode));
  const a3 = admin3.features.filter((f) => pcodes.some((p) => f.properties.adm3_pcode.startsWith(p)));
  return {
    map_unit_id: row.map_unit_id,
    names: [...new Set([...a2.map((f) => f.properties.adm2_name), ...a2.map((f) => f.properties.adm2_name1)])].filter(Boolean),
    subdistricts: a3.map((f) => ({ pcode: f.properties.adm3_pcode, name: f.properties.adm3_name, name_ar: f.properties.adm3_name1 })),
  };
});
writeFileSync(path.join(outDir, "../map-unit-search.json"), JSON.stringify(search, null, 1));
console.log(`  → data/release/map-unit-search.json (${search.length} units)`);

// zone membership per map unit (which generalised historical zones include it)
const zones = JSON.parse(readFileSync(path.join(root, "data/curated/history/zones.json"), "utf8"));
const membership = Object.fromEntries(unitRows.map((r) => [r.map_unit_id, []]));
for (const zone of zones.zones) {
  for (const row of unitRows) {
    const pcodes = row.cod_ab_admin2_pcodes.split("|");
    const inZone =
      zone.method === "border-districts" ? unitBorders.get(row.map_unit_id).includes(zone.neighbour)
      : zone.method === "admin2-districts" ? pcodes.some((p) => zone.admin2_pcodes.includes(p))
      : zone.admin3_pcodes.some((a3) => pcodes.some((p) => a3.startsWith(p)));
    if (inZone) membership[row.map_unit_id].push(zone.id);
  }
}
writeFileSync(path.join(outDir, "../map-unit-zones.json"), JSON.stringify(membership, null, 1));
console.log("  → data/release/map-unit-zones.json");

// --- generalised historical zones ------------------------------------------------------------
const zoneFeatures = [];

for (const zone of zones.zones) {
  let features = [];
  if (zone.method === "border-districts") {
    features = units.filter((u) => u.properties.borders.split("|").includes(zone.neighbour) && u.properties.role !== "context");
  } else if (zone.method === "admin3-localities") {
    const set = new Set(zone.admin3_pcodes);
    features = admin3.features.filter((f) => set.has(f.properties.adm3_pcode));
    if (features.length !== set.size) throw new Error(`zone ${zone.id}: some admin3 pcodes not found`);
  } else if (zone.method === "admin2-districts") {
    const set = new Set(zone.admin2_pcodes);
    features = admin2.features.filter((f) => set.has(f.properties.adm2_pcode));
    if (features.length !== set.size) throw new Error(`zone ${zone.id}: some admin2 pcodes not found`);
  } else {
    throw new Error(`unknown zone method ${zone.method}`);
  }
  const merged = await ms("-dissolve -simplify 12% keep-shapes", features.map((f) => ({ type: "Feature", geometry: f.geometry, properties: {} })));
  for (const m of merged) {
    m.properties = {
      zone_id: zone.id,
      period_id: zone.period_id,
      label: zone.label,
      generalised: true,
      confidence: zone.confidence,
      source_ids: zone.source_ids.join("|"),
    };
    zoneFeatures.push(m);
  }
  console.log(`  zone ${zone.id}: ${features.length} polygons`);
}
write("historical-zones.geojson", zoneFeatures, {
  note: "Generalised context zones built from administrative polygons that contain localities or borders named in the sources. They are NOT minefield or contamination boundaries.",
});
