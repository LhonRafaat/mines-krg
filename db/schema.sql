-- mines-krg — PostgreSQL 16 + PostGIS 3 schema
--
-- Design principles (see docs/research/03-data-model.md):
--   * The unit of record is an AREA (hazardous area, administrative unit), never an individual mine.
--   * Every substantive row carries source_id (NOT NULL) and a confidence level.
--   * Conflicting values are stored side by side and linked through discrepancy_groups —
--     never merged or overwritten.
--   * Geometry precision is explicit, and public display is controlled per row.
--   * All geometry is stored in EPSG:4326 (WGS 84); areas are computed on the geography type
--     or in UTM 38N (EPSG:32638), which covers the Kurdistan Region.

CREATE EXTENSION IF NOT EXISTS postgis;

-- ---------------------------------------------------------------- enumerations
CREATE TYPE confidence_level AS ENUM ('HIGH', 'MEDIUM', 'LOW', 'UNKNOWN');
CREATE TYPE source_tier AS ENUM (
  'official-kri', 'official-federal', 'un', 'un-treaty', 'mine-action-research',
  'mine-action-ngo', 'reference', 'historical', 'media'
);
CREATE TYPE hazard_category AS ENUM (
  'ap-mine', 'at-mine', 'illumination-mine', 'improvised-mine', 'cmr', 'uxo', 'erw', 'other', 'unknown', 'mixed'
);
-- IMAS land-release vocabulary
CREATE TYPE hazard_status AS ENUM ('SHA', 'CHA', 'CANCELLED', 'REDUCED', 'CLEARED', 'RELEASED', 'UNKNOWN');
CREATE TYPE geometry_precision AS ENUM (
  'site',          -- surveyed polygon of a hazardous area
  'locality',      -- village / named place
  'subdistrict',   -- admin 3
  'district',      -- admin 2 or composite map unit
  'governorate',   -- admin 1 / directorate
  'region',        -- whole KRI
  'none'
);
-- what the public site may show for a row (the row itself may be more precise)
CREATE TYPE public_display AS ENUM ('full', 'generalised-district', 'generalised-governorate', 'aggregate-only', 'withheld');
CREATE TYPE discrepancy_status AS ENUM ('unresolved', 'partly-explained', 'explained');

-- ---------------------------------------------------------------- provenance
CREATE TABLE sources (
  id                  text PRIMARY KEY,                -- e.g. 'iraq-art7-2026'
  short_title         text NOT NULL,
  title               text NOT NULL,
  publisher           text NOT NULL,
  published           text,                            -- ISO date or partial (YYYY / YYYY-MM)
  published_precision text,
  accessed            date NOT NULL,
  url                 text NOT NULL,
  document_type       text NOT NULL,
  tier                source_tier NOT NULL,
  default_confidence  confidence_level NOT NULL,
  coverage_from       date,
  coverage_to         date,
  as_of               date,
  geographic_precision text,
  license             text,
  citation            text NOT NULL,
  limitations         text,
  public_display_note text,
  sha256              text,                            -- of the retrieved document
  retrieved_at        timestamptz
);

-- one row per scripted or manual import, so every record can be traced to the run that created it
CREATE TABLE data_imports (
  id            bigserial PRIMARY KEY,
  source_id     text NOT NULL REFERENCES sources(id),
  method        text NOT NULL,                         -- 'script:scripts/extract/art7_ikmaa_tables.py' | 'manual'
  input_sha256  text,
  release_id    text,                                  -- data release that carried it
  imported_at   timestamptz NOT NULL DEFAULT now(),
  imported_by   text,
  notes         text
);

CREATE TABLE discrepancy_groups (
  id          text PRIMARY KEY,
  title       text NOT NULL,
  status      discrepancy_status NOT NULL,
  summary     text NOT NULL,
  explanation text,
  display_rule text
);

-- ---------------------------------------------------------------- geography
CREATE TABLE admin_units (
  pcode       text PRIMARY KEY,                        -- COD-AB p-code, e.g. IQG06Q07
  level       smallint NOT NULL CHECK (level BETWEEN 0 AND 3),
  name_en     text NOT NULL,
  name_ar     text,
  name_ku     text,
  parent_pcode text REFERENCES admin_units(pcode),
  is_kri      boolean NOT NULL DEFAULT false,
  valid_on    date,
  geom        geometry(MultiPolygon, 4326) NOT NULL,
  source_id   text NOT NULL REFERENCES sources(id)
);
CREATE INDEX admin_units_geom_gix ON admin_units USING gist (geom);

-- District-level reporting geography: a COD-AB district or a documented dissolve of several
CREATE TABLE map_units (
  id          text PRIMARY KEY,                        -- e.g. 'panjwin', 'rawanduz-zibar'
  name        text NOT NULL,
  role        text NOT NULL,                           -- kri | ikmaa-outside-kri-governorates | context
  note        text,
  area_km2    numeric,
  geom        geometry(MultiPolygon, 4326) NOT NULL
);
CREATE INDEX map_units_geom_gix ON map_units USING gist (geom);
CREATE TABLE map_unit_admin_units (
  map_unit_id text REFERENCES map_units(id),
  pcode       text REFERENCES admin_units(pcode),
  PRIMARY KEY (map_unit_id, pcode)
);

-- Names IKMAA uses in its tables (KRG districts and directorate labels), mapped to map units
CREATE TABLE reporting_units (
  id            bigserial PRIMARY KEY,
  authority     text NOT NULL DEFAULT 'IKMAA',
  directorate   text NOT NULL,                         -- as written in the source: Duhok, Erbil, Slemani, Garmyan …
  district      text NOT NULL,
  map_unit_id   text NOT NULL REFERENCES map_units(id),
  relation      text NOT NULL CHECK (relation IN ('equivalent', 'part-of', 'approximate')),
  note          text,
  UNIQUE (authority, directorate, district)
);

-- ---------------------------------------------------------------- reference: hazards and operators
CREATE TABLE hazard_types (
  id                text PRIMARY KEY,                  -- 'valmara-69'
  name              text NOT NULL,
  alt_names         text[] NOT NULL DEFAULT '{}',
  category          hazard_category NOT NULL,
  type_label        text,
  origin_country    text,
  origin_designation text,
  origin_source_id  text REFERENCES sources(id),
  manufacturer_note text,
  summary           text NOT NULL,                     -- awareness level only
  historical_context text,
  documented_in_kri boolean NOT NULL,
  confidence        confidence_level NOT NULL
);
CREATE TABLE hazard_type_evidence (
  id            bigserial PRIMARY KEY,
  hazard_type_id text NOT NULL REFERENCES hazard_types(id),
  source_id     text NOT NULL REFERENCES sources(id),
  locator       text,
  text          text NOT NULL,
  year          smallint,
  count         integer
);
-- licensed images only (licence verified before insert)
CREATE TABLE hazard_type_images (
  id            bigserial PRIMARY KEY,
  hazard_type_id text NOT NULL REFERENCES hazard_types(id),
  url           text NOT NULL,
  license       text NOT NULL,
  attribution   text NOT NULL,
  source_id     text REFERENCES sources(id),
  verified_by   text NOT NULL,
  verified_at   date NOT NULL
);

CREATE TABLE operators (
  id     text PRIMARY KEY,                             -- 'SMAC', 'MAG'
  name   text NOT NULL,
  kind   text NOT NULL                                 -- authority-directorate | ngo | commercial | military
);

-- ---------------------------------------------------------------- history
CREATE TABLE historical_periods (
  id          text PRIMARY KEY,
  label       text NOT NULL,
  start_year  smallint NOT NULL,
  end_year    smallint NOT NULL,
  summary     text NOT NULL
);
CREATE TABLE historical_events (
  id            text PRIMARY KEY,
  period_id     text NOT NULL REFERENCES historical_periods(id),
  date_text     text NOT NULL,                         -- '1980–1988', '2015-09-14'
  title         text NOT NULL,
  description   text NOT NULL,
  affected_areas text,
  conflict      text,
  contamination_types hazard_category[] NOT NULL DEFAULT '{}',
  confidence    confidence_level NOT NULL,
  uncertainty   text,
  discrepancy_id text REFERENCES discrepancy_groups(id)
);
CREATE TABLE historical_event_sources (
  event_id  text REFERENCES historical_events(id),
  source_id text REFERENCES sources(id),
  locator   text,
  PRIMARY KEY (event_id, source_id)
);
-- generalised zones built from admin units named in sources; never minefield boundaries
CREATE TABLE historical_zones (
  id          text PRIMARY KEY,
  period_id   text NOT NULL REFERENCES historical_periods(id),
  label       text NOT NULL,
  rationale   text NOT NULL,
  confidence  confidence_level NOT NULL,
  geom        geometry(MultiPolygon, 4326) NOT NULL,
  source_ids  text[] NOT NULL
);
CREATE INDEX historical_zones_geom_gix ON historical_zones USING gist (geom);

-- ---------------------------------------------------------------- hazardous areas (core)
-- A row per hazardous area as recorded by the authority. Geometry is nullable: today only
-- aggregate and locality-level lists are public. When IKMAA supplies polygons they go in
-- geom with precision 'site' and a public_display decided with IKMAA.
CREATE TABLE hazard_areas (
  id                 bigserial PRIMARY KEY,
  authority          text NOT NULL DEFAULT 'IKMAA',
  authority_ref      text,                             -- official hazard ID (withheld from public API)
  name               text,
  geom               geometry(MultiPolygon, 4326),
  geom_precision     geometry_precision NOT NULL,
  public_display     public_display NOT NULL DEFAULT 'generalised-district',
  display_approval   text,                             -- reference to IKMAA's written approval for 'full' display
  reporting_unit_id  bigint REFERENCES reporting_units(id),
  admin_pcode        text REFERENCES admin_units(pcode),  -- most precise admin unit known
  hazard_category    hazard_category NOT NULL,
  hazard_type_ids    text[] NOT NULL DEFAULT '{}',
  status             hazard_status NOT NULL,
  contamination_level text,                            -- only if the authority classifies it
  area_m2            numeric CHECK (area_m2 >= 0),
  historical_period_id text REFERENCES historical_periods(id),
  conflict           text,
  discovered_at      date,
  last_verified_at   date,                             -- as-of date of the record
  confidence         confidence_level NOT NULL,
  source_id          text NOT NULL REFERENCES sources(id),
  source_locator     text,
  import_id          bigint REFERENCES data_imports(id),
  discrepancy_id     text REFERENCES discrepancy_groups(id),
  superseded_by      bigint REFERENCES hazard_areas(id), -- later record of the same area
  CHECK (geom IS NULL OR geom_precision IN ('site', 'locality')),
  -- site- or locality-precise records can only be shown in full with a recorded approval
  CHECK (public_display <> 'full' OR geom_precision NOT IN ('site', 'locality') OR display_approval IS NOT NULL)
);
CREATE INDEX hazard_areas_geom_gix ON hazard_areas USING gist (geom);
CREATE INDEX hazard_areas_status_idx ON hazard_areas (status, hazard_category);
CREATE INDEX hazard_areas_unit_idx ON hazard_areas (reporting_unit_id);

-- ---------------------------------------------------------------- clearance
CREATE TABLE clearance_operations (
  id                 bigserial PRIMARY KEY,
  hazard_area_id     bigint REFERENCES hazard_areas(id), -- null when only aggregates are known
  reporting_unit_id  bigint REFERENCES reporting_units(id),
  directorate        text,
  operator_id        text REFERENCES operators(id),
  period_start       date NOT NULL,
  period_end         date NOT NULL,
  start_date         date,
  completion_date    date,
  handed_over_date   date,
  area_cancelled_m2  numeric,
  area_reduced_m2    numeric,
  area_cleared_m2    numeric,
  ap_destroyed       integer,
  at_destroyed       integer,
  ied_destroyed      integer,
  uxo_destroyed      integer,
  other_destroyed    integer,
  confidence         confidence_level NOT NULL,
  source_id          text NOT NULL REFERENCES sources(id),
  source_locator     text,
  import_id          bigint REFERENCES data_imports(id),
  discrepancy_id     text REFERENCES discrepancy_groups(id),
  note               text,
  CHECK (period_end >= period_start)
);

CREATE TABLE devices_destroyed (
  id              bigserial PRIMARY KEY,
  clearance_operation_id bigint REFERENCES clearance_operations(id),
  year            smallint NOT NULL,
  directorate     text,
  district        text,
  operator_id     text REFERENCES operators(id),
  category        text NOT NULL,                       -- as recorded by the authority
  subcategory     text,
  model           text,
  hazard_type_id  text REFERENCES hazard_types(id),    -- resolved link to the catalogue
  quantity        integer NOT NULL CHECK (quantity >= 0),
  source_id       text NOT NULL REFERENCES sources(id),
  source_locator  text
);

-- ---------------------------------------------------------------- casualties (aggregated; no personal data)
-- Deliberately has no name, age-in-years, exact date or coordinates columns.
CREATE TABLE casualty_counts (
  id               bigserial PRIMARY KEY,
  period_start     date NOT NULL,
  period_end       date NOT NULL,
  reporting_unit_id bigint REFERENCES reporting_units(id),
  map_unit_id      text REFERENCES map_units(id),
  directorate      text,
  outcome          text CHECK (outcome IN ('killed', 'injured', 'total')),
  sex              text CHECK (sex IN ('male', 'female', 'unknown')),
  age_group        text CHECK (age_group IN ('child', 'adult', 'unknown')),
  device_category  text,
  device_model     text,
  hazard_type_id   text REFERENCES hazard_types(id),
  count            integer NOT NULL CHECK (count >= 0),
  confidence       confidence_level NOT NULL,
  source_id        text NOT NULL REFERENCES sources(id),
  source_locator   text,
  discrepancy_id   text REFERENCES discrepancy_groups(id)
);

-- ---------------------------------------------------------------- statistics (any scalar claim)
CREATE TABLE observations (
  id              text PRIMARY KEY,
  metric          text NOT NULL,                       -- vocabulary in docs/research/03-data-model.md
  value           numeric NOT NULL,
  value_max       numeric,                             -- ranges, e.g. 3–5 million
  qualifier       text,                                -- approx | less-than | more-than | up-to | range
  unit            text NOT NULL,
  scope_type      text NOT NULL,                       -- region | directorate | governorate | map_unit | operator
  scope_id        text NOT NULL,
  scope_label     text NOT NULL,
  period_start    date,
  period_end      date,
  as_of           date,
  hazard          text,
  status          text,
  confidence      confidence_level NOT NULL,
  source_id       text NOT NULL REFERENCES sources(id),
  source_locator  text NOT NULL,
  discrepancy_id  text REFERENCES discrepancy_groups(id),
  note            text,
  CHECK (as_of IS NOT NULL OR period_end IS NOT NULL)
);
CREATE INDEX observations_metric_idx ON observations (metric, scope_type, scope_id);

-- ---------------------------------------------------------------- public views
-- The website and public API read only from these views. They enforce public_display:
-- site-level geometry never leaves the database unless explicitly approved ('full').
CREATE VIEW public_hazard_areas AS
SELECT
  h.id,
  h.hazard_category,
  h.status,
  h.area_m2,
  h.last_verified_at,
  h.confidence,
  h.source_id,
  ru.map_unit_id,
  CASE h.public_display
    WHEN 'full' THEN h.geom
    WHEN 'generalised-district' THEN mu.geom
    ELSE NULL
  END AS geom
FROM hazard_areas h
LEFT JOIN reporting_units ru ON ru.id = h.reporting_unit_id
LEFT JOIN map_units mu ON mu.id = ru.map_unit_id
WHERE h.public_display <> 'withheld' AND h.superseded_by IS NULL;

-- District aggregates computed from individual hazard areas (available once IKMAA supplies
-- per-area records); suitable as a vector-tile source, e.g. served by Martin.
CREATE VIEW public_district_contamination AS
SELECT
  mu.id AS map_unit_id,
  mu.name,
  h.hazard_category,
  date_part('year', h.last_verified_at)::int AS year,
  sum(h.area_m2) FILTER (WHERE h.status = 'CHA') AS cha_area_m2,
  sum(h.area_m2) FILTER (WHERE h.status = 'SHA') AS sha_area_m2,
  count(*) AS hazard_areas,
  min(h.confidence::text) AS confidence,
  array_agg(DISTINCT h.source_id) AS source_ids,
  mu.geom
FROM hazard_areas h
JOIN reporting_units ru ON ru.id = h.reporting_unit_id
JOIN map_units mu ON mu.id = ru.map_unit_id
WHERE h.public_display <> 'withheld' AND h.status IN ('CHA', 'SHA')
GROUP BY mu.id, mu.name, h.hazard_category, date_part('year', h.last_verified_at), mu.geom;

-- District aggregates as REPORTED by the authority (Article 7 district tables). This is what
-- the site shows today; it lives in observations with scope_type = 'ikmaa_district'.
CREATE VIEW public_reported_district_contamination AS
SELECT
  ru.map_unit_id,
  o.as_of,
  o.hazard,
  o.status,
  sum(o.value) AS area_m2,
  array_agg(DISTINCT o.source_id) AS source_ids,
  min(o.confidence::text) AS confidence,
  mu.geom
FROM observations o
JOIN reporting_units ru ON ru.directorate || '|' || ru.district = o.scope_id
JOIN map_units mu ON mu.id = ru.map_unit_id
WHERE o.scope_type = 'ikmaa_district' AND o.metric = 'hazard_area_remaining' AND o.unit = 'm2'
GROUP BY ru.map_unit_id, o.as_of, o.hazard, o.status, mu.geom;
