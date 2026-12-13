// Types for the published data release (data/release/). The release is produced by
// scripts/build-release.mjs; these types mirror its JSON output.

export type Confidence = "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";

export interface SourceRef {
  id: string;
  locator?: string | null;
}

export interface Source {
  id: string;
  short: string;
  title: string;
  publisher: string;
  published: string | null;
  published_precision?: string;
  published_note?: string;
  accessed: string;
  url: string;
  type: string;
  tier: string;
  confidence: Confidence;
  license?: string;
  coverage: { from: string | null; to: string | null; as_of: string | null } | null;
  geographic_precision: string;
  provides: string[];
  public_display: string;
  limitations: string | null;
  citation: string;
  retrieved: { sha256: string; bytes: number; retrieved_at: string; url: string } | null;
  cited_by: number;
}

export interface Observation {
  id: string;
  metric: string;
  value: number;
  value_max: number | null;
  qualifier: string | null;
  unit: string;
  scope: { type: string; id: string; label: string };
  period: { start: string | null; end: string | null; as_of: string | null };
  hazard: string | null;
  status: string | null;
  source_id: string;
  locator: string;
  confidence: Confidence;
  discrepancy_id: string | null;
  note: string | null;
}

export interface Discrepancy {
  id: string;
  title: string;
  status: "unresolved" | "partly-explained" | "explained";
  summary: string;
  explanation: string;
  display_rule: string;
  observation_ids: string[];
  references: Record<string, string>[];
}

export interface DistrictBreakdown {
  directorate: string;
  district: string;
  cha_count: number;
  sha_count: number;
  cha_area_m2: number;
  sha_area_m2: number;
  total_area_m2: number;
  pdf_page: number;
}

export interface UnitContamination {
  map_unit_id: string;
  cha_count: number;
  sha_count: number;
  cha_area_m2: number;
  sha_area_m2: number;
  total_area_m2: number;
  ikmaa_districts: DistrictBreakdown[];
}

export interface Contamination {
  years: number[];
  by_year: Record<
    string,
    {
      as_of: string;
      source_id: string;
      locator: string;
      totals: { cha_area_m2: number; sha_area_m2: number; total_area_m2: number; cha_count: number; sha_count: number };
      by_directorate: Record<string, { cha_area_m2: number; sha_area_m2: number; total_area_m2: number; cha_count: number; sha_count: number }>;
      by_map_unit: Record<string, UnitContamination>;
    }
  >;
  improvised: {
    year: number;
    as_of: string;
    source_id: string;
    locator: string;
    by_map_unit: Record<string, { map_unit_id: string; hazard_areas: number; area_m2: number; ikmaa_districts: { directorate: string; district: string; hazard_areas: number; area_m2: number }[] }>;
  };
}

export interface CasualtyYear {
  source_id: string;
  locator: string;
  killed: number;
  injured: number;
  total: number;
  by_map_unit: Record<string, { map_unit_id: string; killed: number; injured: number; total: number; ikmaa_districts: Record<string, number> }>;
  by_directorate: Record<string, { killed: number; injured: number; total: number }>;
  by_device_category: Record<string, number>;
  device_rows: { category: string; subcategory: string; model: string; victims: number; directorate: string; district: string | null; note: string | null }[];
}

export interface Casualties {
  years: number[];
  by_year: Record<string, CasualtyYear>;
}

export interface DirectorateClearance {
  source_id: string;
  year: number;
  directorate: string;
  checked_visually_m2: number;
  cleared_electronically_m2: number;
  cleared_full_excavation_m2: number;
  cleared_mechanical_m2: number;
  cleared_mdd_m2: number;
  area_prepared_m2: number;
  area_reduced_m2: number;
  area_cleared_m2: number;
  devices_in_progress_reports: number;
  pdf_page: number;
}

export interface ImplementerDevices {
  source_id: string;
  year: number;
  directorate: string;
  implementer: string;
  devices_total: number;
  ap: number;
  at: number;
  ill: number;
  ied: number;
  uxo: number;
  pdf_page: number;
}

export interface Handover {
  id: string;
  date: string;
  ikmaa_directorate: string;
  ikmaa_district: string;
  map_unit_id: string;
  subdistrict: string;
  site_label: string;
  status: "handed-over" | "in-progress";
  area_m2: number;
  implementer: string;
  devices_note: string;
  source_id: string;
  discrepancy_id: string;
  note: string;
}

export interface Clearance {
  years: number[];
  implementers: Record<string, string>;
  by_year: Record<
    string,
    {
      source_id: string;
      locator: string;
      area_cleared_m2: number;
      area_reduced_m2: number;
      area_prepared_m2: number;
      by_directorate: Record<string, DirectorateClearance>;
      devices_by_implementer: ImplementerDevices[];
    }
  >;
  handovers: Handover[];
}

export interface DeviceModelRow {
  year: number;
  directorate: string | null;
  district: string | null;
  implementer: string;
  category: string;
  subcategory: string;
  model: string;
  count: number;
  hazard_type_id: string | null;
  source_id: string;
  locator: string;
}

export interface HazardEvidence {
  source_id: string;
  locator: string;
  text: string;
  year?: number;
  count?: number;
}

export interface HazardImage {
  id: string;
  src: string;
  width: number;
  height: number;
  caption: string;
  alt: string;
  context: "in-ground" | "as-found" | "recovered" | "found-in-iraq" | "display" | "reference" | "historical";
  location_note: string;
  credit: string;
  license: string;
  license_url: string | null;
  source_page: string;
  modifications: string;
}

export interface Hazard {
  id: string;
  name: string;
  alt_names: string[];
  category: string;
  type_label: string;
  origin: { country: string | null; designation: string; source: SourceRef } | null;
  manufacturer: { text: string; source: SourceRef } | null;
  period_documented: string;
  summary: string;
  historical_context: string | null;
  evidence: HazardEvidence[];
  confidence: Confidence;
  documented_in_kri: boolean;
  destroyed_by_year: Record<string, number>;
  victim_records: { year: number; directorate: string; district: string | null; model: string; victims: number; source_id: string; locator: string; joint: boolean }[];
  images: HazardImage[];
}

export interface HazardCategory {
  id: string;
  label: string;
  description: string;
}

export interface Period {
  id: string;
  label: string;
  range: string;
  start: number;
  end: number;
  summary: string;
  map: {
    kind: "zone" | "governorate-observations" | "district-contamination" | "none";
    zone_ids?: string[];
    metric?: string;
    period_label?: string;
    years?: number[];
    caption: string;
  };
}

export interface HistoricalEvent {
  id: string;
  period_id: string;
  date: string;
  title: string;
  description: string;
  affected_areas: string;
  conflict: string | null;
  contamination_types: string[];
  confidence: Confidence;
  uncertainty: string | null;
  discrepancy_id?: string;
  sources: SourceRef[];
}

export interface Zone {
  id: string;
  period_id: string;
  label: string;
  confidence: Confidence;
  source_ids: string[];
  rationale: string;
}

export interface Timeline {
  periods: Period[];
  events: HistoricalEvent[];
  zones: Zone[];
}

export interface MapUnitRow {
  map_unit_id: string;
  name: string;
  cod_ab_admin2_pcodes: string;
  cod_ab_governorate: string;
  role: string;
  note: string;
}

export interface MapLayer {
  id: string;
  group: string;
  title: string;
  status: "available" | "aggregate-only" | "not-public" | "not-applicable" | "not-yet-available";
  geometry: string | null;
  precision: string;
  source_ids: string[];
  years?: number[];
  requested?: boolean;
  description: string;
}

export interface Safety {
  key_messages: { id: string; title: string; text: string }[];
  contacts: { id: string; label: string; value: string; href: string; description: string; sources: { id: string; quote: string | null }[]; last_verified: string }[];
  pending_verification: string[];
  signs: { title: string; items: string[]; context: string; context_source: SourceRef };
  never: string[];
}

export interface Release {
  release_id: string;
  content_hash: string;
  built_at: string;
  counts: Record<string, number>;
}

export interface SearchEntry {
  map_unit_id: string;
  names: string[];
  subdistricts: { pcode: string; name: string; name_ar: string }[];
}

export interface SubdistrictYear {
  cha_count: number;
  sha_count: number;
  cha_area_m2: number;
  sha_area_m2: number;
  total_area_m2: number;
  unmeasured: number;
}

export interface SubdistrictSummary {
  pcode: string;
  name: string;
  cod_ab_name: string;
  name_ar: string;
  map_unit_id: string;
  area_km2: number;
  by_year: Record<string, SubdistrictYear>;
  ikmaa_subdistricts: string[];
}

export interface Subdistricts {
  years: number[];
  by_pcode: Record<string, SubdistrictSummary>;
  unplaced: Record<string, Record<string, SubdistrictYear & { ikmaa_subdistricts: string[] }>>;
  reconciliation: Record<string, { year: number; cha_rows: number; sha_rows: number; reconciles_with_table4: boolean; mismatched_districts: { district: string }[] }>;
  /** year → placement method → records and area (village, majority, majority-weak, only-subdistrict, name, override, unplaced) */
  placement_summary: Record<string, Record<string, { records: number; area_m2: number }>>;
}

export interface SubdistrictDetail extends SubdistrictSummary {
  latest_year: number;
  localities: { locality: string; ikmaa_subdistrict: string; district: string; cha_count: number; sha_count: number; area_m2: number; unmeasured: number; placement: string }[];
  named_hazards: { name: string; locality: string; ikmaa_subdistrict: string; status: "CHA" | "SHA"; area_m2: number | null; year: number; still_listed: boolean | null; pdf_page: number; source_id: string }[];
  placement: { ikmaa_subdistrict: string; district: string; method: string; villages_matched: number; records: number; note: string }[];
  sources: string[];
}
