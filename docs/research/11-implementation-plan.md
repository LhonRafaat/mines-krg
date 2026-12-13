# 18. Phased implementation plan

## Phase 0 — Research and data audit ✅ (this repository)

- Source discovery and registry (30 sources), document retrieval with hashes.
- Total-checked extraction of IKMAA tables from three Article 7 reports.
- Crosswalk IKMAA districts → COD-AB; generalised historical zones.
- Deliverables 1–18 (this folder).

## Phase 1 — Public MVP ✅ (built, verified locally)

| Item | State |
|---|---|
| Data pipeline: fetch → extract → curate → validate → release | Done; `pnpm data:all` |
| PostGIS schema, loader and integrity checks | Done; `pnpm db:up && pnpm db:load` (5/5 checks pass) |
| Map explorer: district choropleth 2023–25, SHA hatch, IED, casualties, handovers, historical periods, search, filters, legend, layer registry, info panel, table view, shareable URLs | Done |
| Pages: home, hazards (31 entries), history (9 periods / 24 events), clearance (filterable), casualties, sources + discrepancy register, safety, methodology | Done |
| Open data API `/api/v1/*` | Done |
| Accessibility: table twins, keyboard selection, non-colour confidence, reduced motion | Done (manual audit pending) |
| Typecheck and lint clean | Done |

**Before public launch (blocking):**
1. Review of safety wording by IKMAA's EORE directorate; confirm emergency numbers.
2. Choose the licence for the compiled dataset.
3. Publish a contact/corrections channel.
4. Self-host basemap tiles (PMTiles) or accept the OpenFreeMap dependency.
5. Independent accessibility audit (WCAG 2.2 AA) and a review by someone with mine-action expertise.

## Phase 2 — Depth and languages (≈ 6–10 weeks)

- **Extract Article 7 reports 2008–2022** (formats differ; extend the extractor with per-year parsers and the same total checks) → district time series back to the earliest available year.
- Extract Landmine Monitor Iraq chapters for an annual casualty series 1999–2022 (MEDIUM).
- **Subdistrict view** (done, at the project owner's request): annex lists extracted (`art7_ikmaa_annexes.py`), placed in COD-AB subdistricts (`match_subdistricts.py`, 97% of area), shown as the default map view with village and 2023 hazard names in the panel. Still to do: validate the crosswalk and the display of names with IKMAA; resolve the 2023/2024 annex-vs-Table 4 discrepancy; load the annex records into PostGIS `hazard_areas` (geometry NULL, precision `locality`).
- **Kurdish (Sorani, RTL) and Arabic** interfaces; place names in all three scripts.
- Fill remaining photo gaps (SB-33, VAR/40, No. 4, BLU-63, Type 72, improvised mines, warning signs) from IKMAA/UNMAS/MAG with permission, or commissioned illustrations; add Kurdish and Arabic captions.
- OCR the UNMAS 2025 annual report; review the KRG open-data portal.
- Automated link checks and source re-hash alerts (CI).

## Phase 3 — IKMAA partnership and live GIS (dependent on the data request)

- Import IKMAA GIS (A1–A5) into `hazard_areas` / `clearance_operations` with `data_imports` provenance.
- Agree display precision per layer; record approvals in `display_approval`.
- Serve polygons via **Martin vector tiles** from PostGIS public views (or per-release PMTiles); switch `src/lib/data.ts` from release files to PostGIS for statistics.
- Released-land layer ("land returned to communities") — the most positive story the data can tell.
- Replace composite units with official KRG district boundaries (A12).
- Annual refresh workflow each April when Iraq submits its Article 7 report: fetch → extract → diff → review → release.

## Phase 4 — Archive and community features

- Document archive: searchable library of historical reports (where licences allow), oral histories with consent.
- Survivor-centred stories (with informed consent and ethical review), linked to districts not addresses.
- Exports: CSV/GeoPackage per release; DOI for releases (e.g. Zenodo) so researchers can cite exact versions.
- Embeddable map widget for news organisations, with the safety strip built in.

## Acceptance criteria carried through every phase

- No record without a registered source and locator; build fails otherwise.
- No silent merging of conflicting values; every conflict in the register.
- No site-level hazard geometry without recorded IKMAA approval.
- Every chart has a table view; no value reachable only by hover or colour.
- Every page shows the hotline and the "not a safety guarantee" principle.
