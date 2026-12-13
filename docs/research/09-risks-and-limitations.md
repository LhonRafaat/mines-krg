# 16. Risks and limitations of the available data

## Data limitations

| # | Limitation | Effect | Mitigation in the platform |
|---|---|---|---|
| 1 | **No public GIS of hazardous areas.** IKMAA's polygons are internal; the treaty reports list each area by village name and size only. | The map can show totals per subdistrict or district, not where an area lies inside it. | Subdistrict choropleth from the annex lists; village and hazard names as text only; explicit "not public" layers; data request. |
| 2 | **Border areas are not surveyed** (insecurity near the Iran and Türkiye borders; ~25 km² on the Iran border excluded in 2016; Türkiye-border CMR areas unexamined in 2025). | Official totals understate contamination exactly where it is likely highest. | Stated on the homepage tiles, map captions and district panels; "none recorded ≠ safe". |
| 3 | **Directorate ≠ governorate.** IKMAA's "Slemani" includes Khanaqin, Kifri, Kirkuk, Dibis; "Duhok" includes Akre, Shekhan. | Naively summing by governorate misattributes area. | Crosswalk with explicit relations; areas outside the three KRI governorates are flagged. |
| 4 | **KRG districts ≠ COD-AB districts** (Soran, Choman, Mergasur, Said Sadiq, Sharazur). | Some IKMAA districts cannot be drawn separately. | Two composite map units, itemised in the panel; Said Sadiq marked approximate. |
| 5 | **Possible double-recording across authorities** at administrative boundaries (IKMAA notes boundary-area records will move to the DMA; Khanaqin appears in both databases). | Region/national totals may overlap. | Note on affected units; no cross-authority sums. |
| 6 | **Internal inconsistencies in official reports** (e.g. 2025 sex of victims; duplicated accident row; IED area 950 vs 790 m²). | Single values can be wrong. | Discrepancy register; extraction checks against printed totals. |
| 7 | **Survey-method changes** (LIS 2006 → PTS → IMAS land release). | Historical totals are not a trend. | Unconnected dot chart with method labels; no trend lines across methods. |
| 8 | **Areas, not mines.** No source gives mine counts per area; estimates of mines laid range 3–10 million. | Colour must not imply mine density. | Legend and captions say "recorded area, not mine count"; mine estimates shown only as a disputed range. |
| 9 | **Casualty under-recording.** Official statements say IKMAA data are incomplete; definitions and start years differ (1990/1991/1992). | No reliable cumulative total. | Cumulative totals shown as a range with sources; annual official counts used for trends. |
| 10 | **Gap 2018–2022** (Article 7 reports exist but are not yet extracted). | Timeline jumps from 2017 to 2023. | Labelled as a gap; phase 2 extraction. |
| 11 | **Media figures** are rounded, partial-year or in different units ("minefields" vs "hazard areas"). | Can conflict with official data. | LOW confidence; used only to show disagreements or fill gaps, never on the map. |
| 12 | **Device identification** in IKMAA tables uses informal designations ("VST", "MK2", "TYPE 63"). | Catalogue identity uncertain. | Kept as "as recorded", confidence UNKNOWN. |
| 13 | **COD-AB is a federal frame** (no Halabja governorate; reviewed Dec 2024). | Boundaries may be contested or outdated. | Disclaimer; Halabja status noted; boundaries "for reference only". |
| 14 | **No district breakdown for clearance** (only directorate/implementer), and handovers are announced selectively. | Cannot map cleared land. | Directorate totals in panel; handovers labelled "not a complete list". |
| 15 | **Village names placed by name matching.** IKMAA's KRG subdistricts are not COD-AB's, and village spellings vary. | Some areas may be counted in a neighbouring subdistrict; 3% of area cannot be placed. A hazardous area may also extend beyond its village's subdistrict. | Placement method shown per subdistrict; unplaced area listed in district panels and `/about#subdistricts`; written overrides with reasons; IKMAA validation requested. |
| 16 | **Annex lists vs district tables** do not match in the reports covering 2023 and 2024 (by 2.5 km² and 2.2 km²). | Subdistrict trends from 2023/2024 are less reliable. | Asterisk on those years; discrepancy `ikmaa-annex-vs-table4`; district totals use Table 4. |

## Project risks

| Risk | Mitigation |
|---|---|
| **Misuse as a safety tool** ("the map shows my land is clear") | Repeated warnings; no "safe" category; zoom cap; hotline everywhere |
| **Harm from precision** (people visiting hazards, or targeting) | No positions or outlines of any hazardous area; village and hazard names only as text from the public treaty report, with a "never go to look — call 182" message; hazard IDs and historical coordinates withheld; DB constraint on site geometry |
| **Being mistaken for an official IKMAA site** | "Independent, not official" in footer and methodology; neutral branding |
| **Political sensitivity** (disputed territories, attribution of mines to armies) | Federal reference boundaries with disclaimer; attribution only as sources state it, with confidence |
| **Stale data** (annual reporting cycle) | `as_of` on every value; release ids; scripted refresh when the next Article 7 report appears (April each year) |
| **Source link rot** | Document hashes; local archive of retrieved documents (`data/raw/`, not committed) |
| **Licensing of images and source documents** | Images only with a licence read from Wikimedia Commons; documents cited, not republished |
| **Dependence on third-party basemap** | Self-host PMTiles in production |
| **Transcription errors** | Script extraction with total checks; release validation; DB integrity checks; discrepancy register |
