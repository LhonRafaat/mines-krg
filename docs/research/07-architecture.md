# 12. Recommended technology stack

## Architecture

```mermaid
flowchart LR
  subgraph Pipeline["Data pipeline (scripts/)"]
    R[Source registry] --> F[fetch-sources.mjs<br/>download + SHA-256]
    F --> X[extract/art7_ikmaa_tables.py<br/>total-checked extraction]
    X --> C[(data/curated<br/>CSV / JSON in git)]
    G[build-geo.mjs<br/>COD-AB → map units, zones] --> REL
    C --> B[build-release.mjs<br/>validation]
    B --> REL[(data/release<br/>immutable, versioned)]
  end
  REL --> WEB[Next.js 16 site<br/>static pages]
  REL --> API[Route handlers<br/>/api/v1/*]
  REL --> L[load-postgis.mjs] --> PG[(PostgreSQL 16 + PostGIS 3.4)]
  PG -. future .-> MT[Martin vector tiles] -.-> MAP
  API --> MAP[MapLibre GL 6 client]
  BASE[OpenFreeMap / PMTiles basemap] --> MAP
```

## Choices

| Layer | Choice | Why |
|---|---|---|
| Web framework | **Next.js 16 (App Router), React 19, TypeScript** | Requested. Static generation of every content page from the release → fast, cacheable, resilient; route handlers provide the open-data API in the same deployment |
| Styling | Tailwind CSS 4 with design tokens in CSS variables | Small, consistent visual system; tokens shared with map styles |
| Map | **MapLibre GL JS 6** (WebGL, open source) | Data-driven styling, feature-state hover, fill patterns, vector-tile ready; no proprietary key. v6 loads its worker as an ES module — served from `public/vendor/` |
| Basemap | OpenFreeMap "Positron" (OSM) today; **self-hosted PMTiles** for production | No key, no cost; PMTiles removes a third-party runtime dependency and gives control over labels/languages |
| Spatial database | **PostgreSQL 16 + PostGIS 3.4** | Spatial types and GiST indexes, `ST_Union`/`ST_Area` on geography, validity checks; public views enforce display rules |
| Vector tiles | **Martin** (in `docker-compose.yml`, profile `tiles`) | Serves PostGIS tables/views as MVT; switch on when polygon counts make GeoJSON heavy (≳5,000 features or ≳2 MB) |
| Pipeline | Node.js (ESM, dependency-light) + Python 3 with `pdftotext` (poppler) | Reproducible; total-checking extraction; mapshaper + Turf for geometry |
| Geometry processing | mapshaper (dissolve/simplify), Turf (area, point-on-feature) | Deterministic, topology-preserving simplification |
| Coordinate systems | Storage EPSG:4326; areas on `geography` or EPSG:32638 (UTM 38N); display Web Mercator | Standard interchange; accurate areas for the region |

## Why a "release" layer between database and website

An archive must be **citable and reproducible**. The website reads an immutable release whose id appears in the footer, on the sources page and in every API response — a citation can name exactly which data version it used. PostGIS is the working database for imports, spatial validation, and (later) vector tiles; the release is what is published. The website's data access is isolated in one module (`src/lib/data.ts`), so moving pages to live PostGIS queries is a contained change (phase 3).

## Scaling for large polygon datasets

| Volume | Delivery |
|---|---|
| Today: 28 district units (~40 KB GeoJSON) | GeoJSON from static route handlers, cached at the edge |
| Up to ~5,000 polygons | GeoJSON per year/layer with simplification per zoom; still static |
| Thousands of hazard polygons (IKMAA supply) | PostGIS → `public_*` views → **Martin MVT**, or pre-built **PMTiles** per release; MapLibre filters/feature-state client-side; never DOM markers |
| Search | Build-time index (district, subdistrict, IKMAA names, Arabic names) today; PostgreSQL trigram index (`pg_trgm`) when the gazetteer grows |
| Statistics | Pre-aggregated in the release; materialised views in PostGIS later |

## Indexing

GiST indexes on every geometry column; B-tree on `observations(metric, scope_type, scope_id)`, `hazard_areas(status, hazard_category)`, `hazard_areas(reporting_unit_id)`.

## Internationalisation (planned)

English first; Kurdish (Sorani, RTL) and Arabic in phase 2 using Next.js locale routing, `dir="rtl"`, Noto Sans Arabic / Kurdish-capable fonts, and the COD-AB Arabic names already in the release. Place names should follow IKMAA's spellings with COD-AB names alongside.

## Hosting

Any Node host or static-capable platform (Vercel, Netlify, a VPS behind a CDN). The site has no secrets and no user data. PostGIS/Martin can run on a small VM or managed Postgres with PostGIS. `outputFileTracingIncludes` ships `data/release/` with the server bundle.
