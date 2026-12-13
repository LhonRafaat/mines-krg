// Server-side access to the published data release (data/release/).
//
// The website never reads curated or raw files directly: it reads one immutable,
// validated release, so every page and API response can be tied to a release id.
// When the PostGIS backend replaces these files (implementation plan, phase 3) only
// this module changes.

import { readFileSync } from "node:fs";
import path from "node:path";
import type {
  Casualties,
  Clearance,
  Contamination,
  DeviceModelRow,
  Discrepancy,
  Hazard,
  HazardCategory,
  MapLayer,
  MapUnitRow,
  Observation,
  Release,
  Safety,
  SearchEntry,
  Source,
  Subdistricts,
  SubdistrictDetail,
  Timeline,
} from "./types";

const RELEASE_DIR = path.join(process.cwd(), "data", "release");
const cache = new Map<string, unknown>();

// In development the release is re-read on every call, so `pnpm data:release` shows up without a restart.
const CACHE = process.env.NODE_ENV === "production";

function load<T>(file: string): T {
  if (!CACHE) return JSON.parse(readFileSync(path.join(RELEASE_DIR, file), "utf8")) as T;
  if (!cache.has(file)) cache.set(file, JSON.parse(readFileSync(path.join(RELEASE_DIR, file), "utf8")));
  return cache.get(file) as T;
}

export const getRelease = () => load<Release>("release.json");
export const getSources = () => load<Source[]>("sources.json");
export const getSource = (id: string) => getSources().find((s) => s.id === id);
export const getObservations = () => load<Observation[]>("observations.json");
export const getObservation = (id: string) => {
  const o = getObservations().find((x) => x.id === id);
  if (!o) throw new Error(`observation ${id} not in release`);
  return o;
};
export const getDiscrepancies = () => load<Discrepancy[]>("discrepancies.json");
export const getDiscrepancy = (id: string) => getDiscrepancies().find((d) => d.id === id);
export const getContamination = () => load<Contamination>("contamination.json");
export const getCasualties = () => load<Casualties>("casualties.json");
export const getClearance = () => load<Clearance>("clearance.json");
export const getDeviceModels = () => load<DeviceModelRow[]>("device-models.json");
export const getDevicesByMapUnit = () => load<Record<string, Record<string, Record<string, number>>>>("devices-by-map-unit.json");
export const getHazardCatalogue = () => load<{ categories: HazardCategory[]; hazards: Hazard[] }>("hazards.json");
export const getHazard = (id: string) => getHazardCatalogue().hazards.find((h) => h.id === id);
export const getTimeline = () => load<Timeline>("timeline.json");
export const getMapUnits = () => load<MapUnitRow[]>("map-units.json");
export const getMapLayers = () => load<{ groups: { id: string; label: string }[]; layers: MapLayer[] }>("map-layers.json");
export const getSafety = () => load<Safety>("safety.json");
export const getSearchIndex = () => load<SearchEntry[]>("map-unit-search.json");
export const getMapUnitZones = () => load<Record<string, string[]>>("map-unit-zones.json");
export const getSubdistricts = () => load<Subdistricts>("subdistricts.json");
export const getSubdistrictDetails = () => load<Record<string, SubdistrictDetail>>("subdistrict-detail.json");
export const getSubdistrictDetail = (pcode: string) => getSubdistrictDetails()[pcode];

const GEO_FILES = {
  "map-units": "geo/map-units-data.geojson",
  "map-unit-points": "geo/map-unit-points-data.geojson",
  governorates: "geo/governorates-data.geojson",
  "kri-outline": "geo/kri-outline.geojson",
  "historical-zones": "geo/historical-zones.geojson",
  subdistricts: "geo/subdistricts-data.geojson",
  "subdistrict-points": "geo/subdistrict-points-data.geojson",
} as const;
export type GeoLayerId = keyof typeof GEO_FILES;
export const GEO_LAYER_IDS = Object.keys(GEO_FILES) as GeoLayerId[];
export const getGeo = (id: GeoLayerId) => load<GeoJSON.FeatureCollection>(GEO_FILES[id]);

/** Everything the interactive map needs besides geometry, kept small for the client. */
export function getMapBundle() {
  const { layers, groups } = getMapLayers();
  const timeline = getTimeline();
  const contamination = getContamination();
  const casualties = getCasualties();
  const clearance = getClearance();
  const units = getMapUnits();
  const usedSourceIds = new Set<string>([
    ...layers.flatMap((l) => l.source_ids),
    ...timeline.zones.flatMap((z) => z.source_ids),
    ...Object.values(contamination.by_year).map((y) => y.source_id),
    contamination.improvised.source_id,
    ...Object.values(casualties.by_year).map((y) => y.source_id),
    ...Object.values(clearance.by_year).map((y) => y.source_id),
    ...clearance.handovers.map((h) => h.source_id),
    "iraq-ext-request-2017",
    "ocha-populated-places",
  ]);
  const unitGeo = getGeo("map-units");
  const unitAreas: Record<string, number> = {};
  const unitBounds: Record<string, [[number, number], [number, number]]> = {};
  for (const f of unitGeo.features) {
    const id = f.properties!.map_unit_id as string;
    unitAreas[id] = f.properties!.area_km2 as number;
    unitBounds[id] = bbox(f.geometry);
  }
  const subGeo = getGeo("subdistricts");
  const subBounds: Record<string, [[number, number], [number, number]]> = {};
  for (const f of subGeo.features) subBounds[f.properties!.pcode as string] = bbox(f.geometry);
  const subs = getSubdistricts();
  return {
    release: getRelease(),
    unitAreas,
    unitBounds,
    subBounds,
    subdistricts: { years: subs.years, by_pcode: subs.by_pcode, unplaced: subs.unplaced, reconciliation: subs.reconciliation },
    layers,
    groups,
    periods: timeline.periods,
    zones: timeline.zones,
    units,
    zonesByUnit: getMapUnitZones(),
    search: getSearchIndex(),
    contamination,
    casualties: { years: casualties.years, by_year: Object.fromEntries(Object.entries(casualties.by_year).map(([y, v]) => [y, { total: v.total, killed: v.killed, injured: v.injured, source_id: v.source_id, by_map_unit: v.by_map_unit }])) },
    clearance: {
      years: clearance.years,
      handovers: clearance.handovers,
      by_year: Object.fromEntries(Object.entries(clearance.by_year).map(([y, v]) => [y, { source_id: v.source_id, by_directorate: v.by_directorate }])),
    },
    devicesByUnit: getDevicesByMapUnit(),
    hazardNames: Object.fromEntries(getHazardCatalogue().hazards.map((h) => [h.id, h.name])),
    governorateObservations: getObservations().filter((o) => o.scope.type === "governorate" && !o.id.startsWith("hospital") && !o.id.startsWith("hi-")),
    sources: Object.fromEntries(
      getSources()
        .filter((s) => usedSourceIds.has(s.id))
        .map((s) => [s.id, { id: s.id, short: s.short, url: s.url, confidence: s.confidence, published: s.published }]),
    ),
  };
}
export type MapBundle = ReturnType<typeof getMapBundle>;

function bbox(geometry: GeoJSON.Geometry): [[number, number], [number, number]] {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const visit = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === "number") {
      const [x, y] = c as number[];
      minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    } else if (Array.isArray(c)) c.forEach(visit);
  };
  if ("coordinates" in geometry) visit(geometry.coordinates);
  return [[minX, minY], [maxX, maxY]];
}
