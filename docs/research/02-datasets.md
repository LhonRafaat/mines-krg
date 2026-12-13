# 3–4. Available geographic and historical datasets

## 3. Geographic datasets

| Dataset | Format | Precision | Licence / status | Used | Notes |
|---|---|---|---|---|---|
| OCHA COD-AB Iraq admin 0–3 | GeoJSON / SHP / GDB (EPSG:4326) | Subdistrict | CC BY-IGO, public | **Yes — geographic frame** | Federal boundaries; reviewed Dec 2024 |
| Iraq Art. 7 IKMAA district tables (2023, 2024, 2025) | PDF tables | IKMAA reporting district | Public treaty reports | **Yes — joined to COD-AB via crosswalk** | 28 IKMAA districts → 23 map units |
| Iraq Art. 7 IKMAA annex lists of open SHAs/CHAs (Annexes 4–5; 2023, 2024, 2025) | PDF tables (3,175 / 3,256 / 3,197 rows) | IKMAA subdistrict + village name, area (2023 also hazard name); **no coordinates** | Public | **Yes — subdistrict view and panel text** | Extracted from word positions (`art7_ikmaa_annexes.py`), row numbers checked; 2025 matches Table 4 in every district, 2023/2024 do not (discrepancy `ikmaa-annex-vs-table4`). Hazard IDs dropped before curation |
| OCHA populated places (gazetteer) | XLSX, P-coded points | Village | CC BY-IGO, public | **Placement only** — positions never shown | Used to match annex village names to COD-AB subdistricts (`match_subdistricts.py`) |
| AWS / Mapzen Terrain Tiles | Terrarium PNG tiles | ~30 m DEM | Public (attribution) | Hillshade only | Context layer; not a source for hazard data |
| Iraq Art. 7 IKMAA improvised-mine table (2025) | PDF table, 43 rows | Village + official hazard ID | Public | Aggregated to district | Hazard IDs and villages stripped at extraction |
| Iraq Art. 7 "Map 3" | Raster image in PDF | Overview | Public | No | Illustrative only; cannot be georeferenced reliably |
| IKMAA OSMA database | PostgreSQL/GIS | Hazard polygon | **Not public** | No | Request target |
| HRW 1992 minefield coordinates | Text (lat/long) | Point | Public (historical) | **Deliberately not used** | Status unknown; potential danger |
| IKMAA press releases | Text | District / named site | Public | Yes (handovers, district level) | 5 events in 2025 |
| OpenFreeMap / OpenStreetMap | Vector tiles | Basemap | ODbL | Basemap only | Not a source for hazard data |

### Crosswalk: IKMAA districts → official polygons

IKMAA reports in **KRG administrative districts** (e.g. Soran, Choman, Mergasur, Said Sadiq, Sharazur, Penjwin) and by **directorate** (Duhok, Erbil, Slemani, Garmyan), not by federal governorate. COD-AB uses the **federal** frame. The crosswalk ([`data/curated/crosswalk/`](../../data/curated/crosswalk/)) maps each IKMAA district to a COD-AB district, with a stated relation (`equivalent`, `part-of`, `approximate`):

- **Composite units** where KRG districts cannot be separated without official KRG boundaries: *Rawanduz + Al-Zibar* (IKMAA: Soran, Choman, Mergasur); *Halabcha* (IKMAA: Halabja, Sharazur, Said Sadiq — Said Sadiq marked approximate).
- **Outside the three KRI governorates in COD-AB** but reported by IKMAA: Akre, Shekhan (Ninewa); Kifri, Khanaqin (Diyala); Dibis, Kirkuk (Kirkuk); and, for improvised mines only, Al-Hamdaniya, Mosul (Bashiqa), Tilkaif.
- Validation: every district name in every extracted table must resolve through the crosswalk or the build fails; PostGIS recomputes each map unit by `ST_Union` and checks its area against COD-AB (±1%).

## 4. Historical datasets

| Period | Dataset | Geography | Values | Confidence | Used on map |
|---|---|---|---|---|---|
| 1961–1988 | Narrative (Art. 5 request 2017; IKMAA 2017; HRW 1992) | Border areas | — | LOW | Generalised zone: districts on the Iran / Türkiye border (derived from COD-AB topology) |
| 1990 | HRW interviews (Zakho minefields) | Zakho district | Tens of thousands of mines (interviews) | LOW | Zone: Zakho district |
| 1991–2003 | "Green Line" localities (Art. 5 request 2017) | 9 named localities | — | LOW–MEDIUM | Zone: COD-AB subdistricts containing those localities |
| 1991–92 | HRW hospital and field data | Hospitals / named minefields | 1,652 patients (Sulaymaniyah, Mar–Sep 1991) | LOW | Statistics only |
| 1992–2003 | NGO general survey | Governorate | Erbil 111, Duhok 36, Sulaimaniah 217, outside 78 km² | LOW | Governorate choropleth |
| 1997–2002 | UNOPS mapping and clearance | Three governorates | 3,444 minefields; 1,096 villages; 76,500 mines cleared | MEDIUM | Statistics only |
| 2004–2006 | Landmine Impact Survey | Region | 776 km²; 1,126 communities; 748,651 people | MEDIUM | Statistics only (no governorate split published) |
| 2009–2016 | Preliminary Technical Survey | Governorate | Erbil 71, Duhok 26 km² remaining (2011); Sulaimaniah 86.7 km² (2016) | MEDIUM | Governorate choropleth |
| 2014–2017 | IKMAA "Gray Area" tables | District | Hazards / clearance by district | MEDIUM | Zone: districts |
| Feb 2017 | IKMAA presentation | Region | <320 km² remaining; ~470 km² released | HIGH | Statistics |
| 2018–2022 | Art. 7 reports (not yet extracted) | District (format to confirm) | — | — | Gap — phase 2 |
| 2023–2025 | Art. 7 IKMAA tables | District | 208.50 → 208.39 → 204.98 km² | HIGH | **District choropleth with year selector** |

**Historical figures are not comparable.** Community-based surveys (1990s, 2006) recorded large suspected areas that technical survey later cancelled; the drop from 776 km² to ~205 km² is mostly survey, not clearance. The site plots these as unconnected dots with method labels and never as a trend line.
