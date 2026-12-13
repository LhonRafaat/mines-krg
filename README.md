# Landmine Atlas — Kurdistan Region of Iraq

A public research archive of landmine and explosive-ordnance contamination, history, clearance and humanitarian impact in the Kurdistan Region of Iraq. Map-first, source-attributed, and designed around **areas, not mines**.

> Independent project — not an official site of IKMAA, the KRG or the Government of Iraq. Never use it to decide that land is safe. To report a suspicious object in the Kurdistan Region: **do not touch it, move away, call IKMAA's free hotline 182.**

## What's here

| Path | Contents |
|---|---|
| [`docs/research/`](docs/research/README.md) | The 18 research deliverables: sources, datasets, schema, map design, confidence & provenance, safety, architecture, IA & wireframes, risks, IKMAA data request, implementation plan |
| `data/sources/` | Source registry (30 sources) and the hash manifest of retrieved documents |
| `data/curated/` | Reviewed data in plain CSV/JSON (version-controlled) |
| `data/release/` | Generated, validated data release read by the site, API and database loader |
| `scripts/` | Pipeline: fetch → extract → build geography → build release → load PostGIS |
| `db/schema.sql` | PostgreSQL 16 + PostGIS 3.4 schema with public views enforcing display rules |
| `src/` | Next.js 16 site (App Router) and `/api/v1` open-data API |

## Data at a glance (release built from sources accessed 4 Oct 2026)

- **204.98 km²** recorded as known or suspected to contain anti-personnel mines at 31 Dec 2025, in 3,197 areas, plus 3.13 km² of improvised-mine areas — IKMAA tables in Iraq's Article 7 report covering 2025.
- Every listed hazardous area (2023–2025, about 3,200 a year) placed in one of 100 official subdistricts (97% of the area), with village names and, for 2023, the hill, peak or valley each area is named after.
- District time series for 2023–2025; historical baselines from 1992–2003, 2006 and 2017 (different methods, shown unjoined).
- Casualties 2023–2025 by district (24 / 11 / 29); clearance and devices destroyed 2024–2025 by directorate, implementer and model.
- 31 hazard-catalogue entries (15 with licensed identification photographs), 24 historical events, 15 recorded discrepancies.

## Run it

Requirements: Node 20+ and pnpm; for the data pipeline also Python 3, `pdftotext` (poppler-utils) and `unzip`; Docker for PostGIS.

```bash
pnpm install
pnpm dev                     # http://localhost:3000 — uses the committed data release
```

Rebuild the data from source documents:

```bash
pnpm data:fetch              # download sources into data/raw/ (+ SHA-256 manifest)
pnpm data:extract            # extract IKMAA district tables (fail unless totals match the reports),
                             # the per-area annex lists (fail on any missing row number), and place
                             # each area in a COD-AB subdistrict via the OCHA village gazetteer
                             # → review data/extracted/ (incl. ikmaa_annex_reconciliation.json)
pnpm data:curate             # promote the reviewed annex lists to data/curated/ (drops hazard IDs);
                             # district tables are copied into data/curated/ by hand after review
pnpm data:geo                # COD-AB → map units, search index, historical zones
pnpm data:images             # catalogue photos from Wikimedia Commons (licence read from the API, allow-list enforced)
pnpm data:release            # validate everything → data/release/
```

Load into PostGIS (optional; the website does not need it yet):

```bash
pnpm db:up                   # postgis/postgis:16-3.4 on localhost:54329
pnpm db:load                 # schema + release, then integrity checks
docker compose --profile tiles up -d tiles   # Martin vector tiles on :3001 (for future polygon layers)
```

Checks: `pnpm typecheck`, `pnpm lint`, `pnpm build`.

## Design rules the code enforces

- Every record has a registered `source_id` and a `locator`; the release build fails otherwise.
- Conflicting values are stored side by side in a discrepancy register — never merged.
- Hazard data is drawn no finer than subdistrict (COD-AB admin 3). Village and hazard names from Iraq's public treaty report appear only as text; positions, outlines and IKMAA hazard IDs are never published. There is no table or layer for individual mines; site-level geometry needs a recorded IKMAA approval (database constraint) and is only exposed through public views.
- Every chart has a table view; confidence is shown as text + dot scale, never colour alone.

## Before public launch

See [the implementation plan](docs/research/11-implementation-plan.md#phase-1--public-mvp--built-verified-locally): safety wording review by IKMAA's risk-education directorate, confirmation of emergency numbers, a licence for the compiled data, a corrections contact, self-hosted basemap tiles, and an accessibility audit.

## Attribution

Boundaries: OCHA / Iraq Central Statistics Office COD-AB, CC BY-IGO. Basemap: © OpenStreetMap contributors, OpenFreeMap. Data: see `/sources` — each record cites its original source.
