# 13–15. Information architecture, homepage wireframe, page structure

## 13. Information architecture

```
/                     Home — hero, map, key statistics, why, history, hazards, clearance, safety
/map                  Map explorer (central experience)            ?view=2025|<period>&unit=&metric=&status=&gov=&casualties=1&ied=1&handovers=1
/hazards              Hazard catalogue by category
/hazards/[id]         Hazard entry (31 static pages)
/history              Timeline: 9 periods, 24 events, each linked to the map
/clearance            Clearance & recovery statistics (filterable)
/casualties           Human impact
/sources              Source registry + discrepancy register     #<source-id>, #discrepancy-<id>
/safety               What to do; hotline; places that may be dangerous
/about                Methodology: confidence, provenance, withheld data, boundaries, images, IKMAA request, API
/api/v1/...           Open data (JSON / GeoJSON), tagged with release id
```

Primary navigation (as requested): **MAP · HAZARDS · HISTORY · CLEARANCE · CASUALTIES · SOURCES · SAFETY**. Safety is styled distinctly and is also reachable from a persistent strip at the top of every page ("Found something suspicious? … call 182"). Methodology and API are in the footer.

Cross-linking: every number → its source entry; every district in tables → `/map?unit=`; every period → `/map?view=`; every device type in the map panel and clearance tables → `/hazards/[id]`.

## 14. Homepage wireframe

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ● Found something suspicious? Do not touch it… call IKMAA's free 182     │  safety strip (every page)
├──────────────────────────────────────────────────────────────────────────┤
│ Landmine Atlas  Kurdistan Region of Iraq     MAP HAZARDS HISTORY … SAFETY │
├──────────────────────────────────────────────────────────────────────────┤
│ A PUBLIC RESEARCH ARCHIVE                                                 │
│ Explosive contamination in the                                            │  serif headline
│ Kurdistan Region of Iraq                                                  │
│ Four decades of war left…                                                 │
│ [Explore the map]  [What to do if you find a mine]                        │
├──────────────────────────────────────────────────────────────────────────┤
│ [2023][2024][2025][☐ Casualties]                              [+][−]     │
│                                                                           │
│        district choropleth (heat ramp, SHA hatch, labels)                 │  embedded map ~72vh
│ ┌ legend ┐                                         ┌ district panel ┐    │
│ └────────┘                                         └────────────────┘    │
│ Recorded by IKMAA at 31 Dec 2025…                       [Open full map →] │
├──────────────────────────────────────────────────────────────────────────┤
│ Recorded contamination at the end of 2025                                 │
│ [205.0 km² mined] [3,197 areas] [2.73 km² released] [2,947 AP destroyed] │  stat tiles: value, period,
│   ●●● High · source chip on each                                         │  confidence, source
├──────────────────────────────────────────────────────────────────────────┤
│ Why are there mines in Kurdistan?           │ ≠ Sources disagree:        │
│ 3 short paragraphs with inline citations     │   how many mines were laid │
├──────────────────────────────────────────────────────────────────────────┤
│ Explore the history  [1961–79][1980–88][1988–91][1991–92][1992–2003]…    │  9 period cards → Read / Map
├──────────────────────────────────────────────────────────────────────────┤
│ Know the hazards  [Valmara 69][VS-50][TS-50][Type 72][POMZ][Improvised]  │
├──────────────────────────────────────────────────────────────────────────┤
│ From contamination to clearance                                           │
│ [dot chart: 442 · 776 · <320 · 208.5 · 208.4 · 205 km², not joined]      │
│ [2.27 km² cleared in 2025 → ~90 years at this pace (illustration)]       │
│ [≠ cumulative cleared: 470 / 559 / 576 km²]                               │
├──────────────────────────────────────────────────────────────────────────┤
│ ███ See something suspicious?   [IKMAA hotline 182]   1 Do not touch …   │  dark safety block
├──────────────────────────────────────────────────────────────────────────┤
│ footer: independent, not IKMAA · release id · licences                    │
└──────────────────────────────────────────────────────────────────────────┘
```

## 15. Page-by-page structure

**Map (`/map`)** — left panel: search (district, subdistrict, IKMAA and Arabic names); filters (area: governorate / IKMAA-outside; hazard status: all / confirmed / suspected; colour by area or % of land); legend; layer panel grouped Boundaries / Contamination / Clearance / Human impact / History, with unavailable layers shown and explained. Top bar: *Recorded* 2025 · 2024 · 2023 and *History* period selector. Map: choropleth, hatches, symbols, labels; hover tooltip. Right panel (bottom sheet on mobile): name, COD-AB governorate, hazard status (CHA/SHA counts and areas), contaminated area and share, trend, hazard types found in 2024 clearance (linked), improvised mines, historical period/conflict, IKMAA districts, last verification, confidence, sources; clearance (status *not published per area*, organisation, directorate totals, handovers); casualties by year; fields not available and why. Below: sortable table view of every mapped value. URL state is shareable.

**Hazards (`/hazards`, `/hazards/[id]`)** — safety note; category navigation; cards with type, origin, counts, casualty records, confidence. Entry: name, alternative names, category, origin (+ designation and citation), manufacturer, period documented, historical context, identification photographs (policy), evidence of documentation, humanitarian impact table.

**History (`/history`)** — sticky period index; per period: summary, map caption with "View on the map", zone rationale with confidence; events with date, description, affected areas, conflict, contamination types, confidence, uncertainty, discrepancy note, sources.

**Clearance (`/clearance`)** — one sticky filter row (year, directorate, organisation, hazard type) scoping: tiles (cleared, reduced, AP found, other items); chart of area cleared by directorate (table toggle); items by organisation; items by type (linked to catalogue); land handed back. Then dangerous-area tasks, discrepancies, and historical/capacity context.

**Casualties (`/casualties`)** — yearly tiles; killed/injured chart; device categories; district table linking to the map; who is affected (occupations, survivors' access to rehabilitation, sex/age with discrepancies); the long view (cumulative ranges, 1991 hospital data, under-recording).

**Sources (`/sources`)** — grouped registry with every metadata field, hash and citation count; discrepancy register with all values side by side.

**Safety (`/safety`)** — five key messages; hotline card with the official quotes and last-checked date; places that may be dangerous; "never" list; items pending verification.

**About (`/about`)** — confidence; provenance pipeline; what is withheld and why; colour classes; boundaries; images policy; IKMAA data request; API.
