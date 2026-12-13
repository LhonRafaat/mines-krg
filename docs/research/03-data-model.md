# 5. Recommended data schema

Implemented in [`db/schema.sql`](../../db/schema.sql) (PostgreSQL 16 + PostGIS 3.4) and loaded/validated by [`scripts/load-postgis.mjs`](../../scripts/load-postgis.mjs).

## Principles

1. **The unit of record is an area, never a mine.** `hazard_areas` holds hazardous areas as the authority records them (CHA/SHA, area, status, dates). There is no table for individual mine positions.
2. **Provenance is mandatory.** Every substantive table has `source_id NOT NULL` → `sources`, a `source_locator` (table/page) and a `confidence` level. `data_imports` records which run created a row and from which document hash.
3. **Disagreement is data.** Conflicting values are separate rows linked by `discrepancy_id` → `discrepancy_groups` (status: unresolved / partly-explained / explained). Nothing is overwritten.
4. **Precision and publication are explicit.** `geom_precision` (site → region) says what the geometry is; `public_display` (full / generalised-district / generalised-governorate / aggregate-only / withheld) says what may leave the database. A CHECK constraint forbids showing site- or locality-precise geometry without a recorded `display_approval`.
5. **The public reads views, not tables.** `public_hazard_areas` and `public_district_contamination` enforce the display rules, so an API bug cannot leak site geometry.
6. **Casualties are aggregates.** `casualty_counts` has no columns for names, exact dates, ages in years or coordinates.

## Entities

```mermaid
erDiagram
  sources ||--o{ observations : cites
  sources ||--o{ hazard_areas : cites
  sources ||--o{ clearance_operations : cites
  sources ||--o{ casualty_counts : cites
  sources ||--o{ data_imports : "imported via"
  discrepancy_groups ||--o{ observations : groups
  admin_units ||--o{ map_unit_admin_units : "composes"
  map_units ||--o{ map_unit_admin_units : ""
  map_units ||--o{ reporting_units : "IKMAA districts map to"
  reporting_units ||--o{ hazard_areas : "reported in"
  hazard_areas ||--o{ clearance_operations : "cleared by"
  operators ||--o{ clearance_operations : performs
  hazard_types ||--o{ hazard_type_evidence : "documented by"
  hazard_types ||--o{ devices_destroyed : "identified as"
  historical_periods ||--o{ historical_events : contains
  historical_periods ||--o{ historical_zones : "generalised as"
  historical_events ||--o{ historical_event_sources : cites
```

| Table | Purpose | Key fields |
|---|---|---|
| `sources` | Registry | tier, default_confidence, coverage, geographic_precision, licence, citation, limitations, sha256 |
| `data_imports` | One row per import run | source_id, method, input_sha256, release_id |
| `discrepancy_groups` | Conflicts between records | status, summary, explanation, display_rule |
| `admin_units` | COD-AB levels 0–3 | pcode, level, names (en/ar/ku), parent, `geom MultiPolygon 4326` + GiST index |
| `map_units` | District-level reporting geography | composed from admin units by `ST_Union` |
| `reporting_units` | IKMAA district/directorate names → map unit | relation: equivalent / part-of / approximate |
| `hazard_types` (+ `_evidence`, `_images`) | Catalogue | category, origin + source, summary (awareness only), documented_in_kri |
| `hazard_areas` | **Core** — one row per hazardous area | geom (nullable), geom_precision, public_display, display_approval, hazard_category, status (SHA/CHA/…), area_m2, historical_period, discovered_at, last_verified_at, confidence, source_id, superseded_by |
| `clearance_operations` | Clearance/survey results (per area when known, else aggregate) | operator, period, completion/handover dates, area cancelled/reduced/cleared, AP/AT/IED/UXO destroyed |
| `devices_destroyed` | Device model counts | category/model as recorded + resolved `hazard_type_id` |
| `casualty_counts` | Aggregated casualties | period, reporting/map unit, outcome, sex, age group, device, count |
| `observations` | Any scalar statistic | metric, value (+ value_max for ranges), qualifier, unit, scope, period/as_of, confidence, source + locator, discrepancy |
| `historical_periods`, `historical_events`, `historical_event_sources`, `historical_zones` | Timeline | confidence + uncertainty per event; zones are generalised admin-unit dissolves |

### Mapping to the fields requested in the brief

`hazard_areas`: id, name, geometry, governorate/district (via `reporting_unit_id`/`admin_pcode`), hazard_type (`hazard_category` + `hazard_type_ids`), status, contamination_level (only if the authority classifies it), area_m2, historical_period, discovered_at, last_verified_at, confidence, source_id — all present.
`clearance_operations`: hazard_area_id, operator, start_date, completion_date, area_released (cancelled + reduced + cleared), mines_destroyed (AP/AT), uxo_destroyed, source_id — all present, plus handover date and IED counts.

## Metric vocabulary (`observations.metric`)

`hazard_area_remaining`, `hazard_area_count_remaining`, `hazard_area_baseline`, `contaminated_area_estimate`, `contaminated_area_remaining`, `area_cleared`, `area_reduced`, `area_prepared`, `area_released_cumulative`, `area_cleared_cumulative`, `devices_destroyed`, `casualties`, `casualties_cumulative`, `deminer_casualties_cumulative`, `mines_laid_estimate`, `minefields_identified`, `minefields_remaining`, `minefields_handed_over`, `villages_affected`, `communities_affected`, `people_affected`, `capacity_manual_teams`.

Units are stored **as the source reports them** (m² or km²) to preserve precision and make transcription checkable; the UI converts for display.

## Curated file layer (before the database)

Curation happens in version-controlled plain files so each change is a reviewable diff:

```
data/sources/sources.json             source registry
data/curated/observations.csv         scalar statistics (one row per claim)
data/curated/discrepancies.json       discrepancy register
data/curated/contamination/*.csv      Art. 7 district tables (script-extracted, total-checked)
data/curated/casualties/*.csv         victims by district / by device
data/curated/clearance/*.csv          clearance by directorate, devices, handovers
data/curated/crosswalk/*.csv          IKMAA districts → COD-AB map units
data/curated/history/*.json           periods, events, generalised zones
data/curated/hazards/hazards.json     catalogue + matching rules to device tables
data/curated/safety.json              verified contacts and messages
data/curated/map-layers.json          every designed layer, incl. unavailable ones
```

`scripts/build-release.mjs` validates these and emits `data/release/` — the immutable snapshot the website, API and PostGIS loader all consume.
