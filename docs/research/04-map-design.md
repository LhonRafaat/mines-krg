# 6–8. Map layers, hazard classification and contamination visualisation

## 6. Recommended map layers

The full registry, including layers that cannot be shown yet, is [`data/curated/map-layers.json`](../../data/curated/map-layers.json); unavailable layers appear in the map's layer panel greyed out with the reason, so users can see what is missing.

| Layer | Status | Geometry / precision | Source |
|---|---|---|---|
| Shaded relief and peak names | Available | Raster hillshade + OSM peak labels (z ≥ 8.5) | AWS/Mapzen Terrain Tiles, OpenStreetMap |
| Kurdistan Region outline (COD-AB governorates) | Available | Polygon / governorate | OCHA COD-AB |
| Governorates (context) | Available | Polygon / governorate | OCHA COD-AB |
| Districts (map units) | Available | Polygon / district | OCHA COD-AB + crosswalk |
| Recorded AP-mine hazard area by **subdistrict**, 2023 / 2024 / 2025 (default view) | Available | COD-AB admin-3 choropleth; 97% of area placed via village names | Art. 7 Annexes 4–5 + OCHA populated places |
| Recorded AP-mine hazard area by district, 2023 / 2024 / 2025 | Available | District choropleth | Art. 7 Table 4 |
| Districts with suspected (SHA) areas | Available | Hatch overlay / district | Art. 7 Table 4 |
| Improvised-mine (IED) areas, 2025 | Available | Violet hatch / district | Art. 7 Table 6 |
| Casualties by district, 2023–2025 | Available | Proportional symbol at a point *inside* the district | Art. 7 victims tables |
| Announced land handovers, 2025 | Available | Ring symbol / district | IKMAA press releases |
| Historical context zones (1961–2017) | Available | Generalised admin-unit dissolves | Art. 5 request, IKMAA 2017, HRW 1992 |
| Historical survey estimates by governorate (1992–2003, 2009–16) | Available | Governorate choropleth | Art. 5 request 2017 |
| Cluster munition remnants | Totals only | Directorate | Mine Action Review CMR |
| Other ERW / battle areas | Totals only | Region | Mine Action Review |
| Individual CHA/SHA polygons | **Not public** | Site | IKMAA (request) |
| Minefield boundaries | **Not public** | Site | IKMAA (request) |
| Cleared / released area polygons | **Not public** | Site | IKMAA (request) |
| Individual mine locations | **Not shown by design** | Point | — |

Basemap: OpenFreeMap "Positron" (OpenStreetMap data, no key). Region/state labels are hidden so district labels dominate; town labels remain above the data for orientation. Max zoom is capped at 12: hazard data is drawn no finer than subdistrict, and the extra zoom is only for reading terrain, peak names and villages on the basemap. Hillshading (AWS Terrain Tiles) and OpenStreetMap peak names show the mountains where most hazardous areas lie; the subdistrict panel then names the villages and (from the 2023 list) the hills, peaks and valleys, as text.

### Subdistrict view

The default view colours COD-AB subdistricts by the area listed in the Art. 7 annex lists (one row per hazardous area: IKMAA subdistrict, village/locality, area). IKMAA's KRG subdistricts are assigned to COD-AB subdistricts by `scripts/extract/match_subdistricts.py` (village names matched to the OCHA gazetteer; majority vote; eight written overrides in `data/curated/crosswalk/subdistrict_overrides.csv`). Area that cannot be placed (6.2 km² in 2025) stays in the district view only and is listed in each district panel. Subdistricts use their own class breaks (≥ 10, 3–10, 0.5–3, < 0.5 km²). Selecting a subdistrict opens a panel with: recorded area by year, localities ranked by area (latest list), the 2023 named hazardous areas and whether each is still listed, and how the subdistrict was matched. The full method is on `/about#subdistricts`.

## 7. Recommended hazard classification

Two vocabularies, kept separate:

**a) Hazard category** (what) — aligned with IMAS terminology and IKMAA's device categories:

| Category id | Label | IKMAA device categories mapped |
|---|---|---|
| `ap-mine` | Anti-personnel mines | Landmines / Anti-Personnel |
| `at-mine` | Anti-tank mines | Landmines / Anti-Tank |
| `illumination-mine` | Illumination (flare) mines | Landmines / Illumination |
| `improvised-mine` | Improvised mines (victim-activated IEDs) | IED |
| `cmr` | Cluster munition remnants | Clusters and Dispensers |
| `uxo` | Unexploded ordnance | Projectiles, Rockets, Grenades, Bombs |
| `other` | Fuzes, detonators, ammunition | Misc Explosive Devices (fuzes), Small Arms |
| `unknown` | Unknown / unclassified | "Unknown Anti-Personnel Mine", "Unknown UXO" |

**b) Land-release status** (state) — IMAS vocabulary as used by IKMAA: `SHA` (suspected), `CHA` (confirmed), `CANCELLED` (by non-technical survey), `REDUCED` (by technical survey), `CLEARED`, `RELEASED`.

The **catalogue** ([`hazards.json`](../../data/curated/hazards/hazards.json)) has 31 entries. Each is included only with evidence of documentation in the Kurdistan Region; matching rules link each entry to IKMAA's device and casualty tables so yearly counts are attached automatically (e.g. Valmara 69: 849 recorded in 2024 clearance, 1,583 in 2025). Country of origin is stated only where a cited reference states it ("Italian landmines, APERS, Valmara 69"); designations IKMAA records that we could not verify ("TYPE 63", "MK2", "VST") are kept with confidence UNKNOWN rather than guessed. 15 entries carry licensed identification photographs (see [06](06-safety-and-privacy.md)); the rest show "no photograph with a verifiable licence yet" rather than a substitute image.

## 8. Contamination visualisation

### What the colour means

Colour encodes **recorded hazardous area per district** (km²), or optionally **share of district land** (%). It never encodes a number of mines — areas and mine densities vary independently.

| Class | Area metric | Share metric | Colour |
|---|---|---|---|
| Very high | ≥ 20 km² | ≥ 2% | `#5e0a14` |
| High | 5 – 20 km² | 0.5 – 2% | `#b9281f` |
| Moderate | 1 – 5 km² | 0.1 – 0.5% | `#dc6a26` |
| Lower | < 1 km² | < 0.1% | `#e5a62f` |
| None recorded | 0 | 0 | outline only, labelled "not a safety guarantee" |
| Suspected (SHA) present | — | — | dark 45° hatch overlay |
| Improvised mines present | — | — | violet `#4a3aa7` 135° hatch + outline |
| Historical generalised zone | — | — | blue `#256abf` hatch, dashed outline |
| Casualties | — | — | neutral ink circles, area ∝ count (deliberately not "danger red") |
| Handover | — | — | green `#1f7a3a` ring |

Breaks were chosen on the 2025 distribution so each class is populated (very high: Soran/Choman/Mergasur 46.5, Penjwin 40.5, Sharbazher 36.3 km²; lowest non-zero: Chamchamal 0.03 km²) and are fixed across years so changes are visible.

### Validation (colour is computed, not eyeballed)

- Ramp lightness is monotone and every adjacent step differs by ΔL ≥ 0.06 (OKLCH). It is a multi-hue "semantic heat" ramp because the brief specifies yellow → dark red; that is the one permitted exception to single-hue sequential scales, and it ships with a scale legend.
- The lightest step (`#e5a62f`) is 1.89:1 against the page — below the 2:1 floor for marks — so the **relief channel is mandatory and implemented**: every district has an outline and a label, and a full table view of every mapped value sits under the map.
- Chart series colours (`#2a78d6`, `#eb6834`) pass all categorical checks (CVD ΔE 24.7, normal-vision ΔE 33.6, contrast ≥ 3:1).
- Text colours: violet 7.6:1, green 4.8:1, secondary ink 7.0:1 on the page background.

### Accessibility

Confidence is shown as a dot scale plus a word, never by colour alone; every chart has a table toggle; the map has a keyboard-operable district table and search; reduced-motion is respected; the map is never the only way to reach a value.
