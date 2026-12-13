# 17. Information to request directly from IKMAA

**Status: draft — not yet sent.** IKMAA lists among its services "providing maps and information on dangerous areas to regional institutions, the private sector, and NGOs" (gov.krd/maa-en, Services). Its OSMA database (launched June 2024) has GIS capability and holds 25 years of migrated records (Mine Action Review 2025). The request below should go to IKMAA's Planning / Information Management directorate, ideally with a letter explaining the project's safety policy (see [06](06-safety-and-privacy.md)) and offering IKMAA review of everything published.

## A. Data requested

| # | Dataset | Fields | Format | Intended public use |
|---|---|---|---|---|
| A1 | **Hazardous areas (open)** — CHA and SHA | hazard ID, status, hazard category (AP / AT / IED / CMR / ERW), area m², directorate, district, subdistrict, date recorded, last survey/verification date, survey method, polygon | GeoPackage / Shapefile / GeoJSON (EPSG:4326 or 32638) | Aggregated to district or subdistrict unless IKMAA approves a finer generalisation (e.g. hexagon grid, buffered/simplified polygons) |
| A2 | **Minefield boundaries** (where distinct from A1) | as A1 + minefield name | GIS | Not displayed at site level without written approval |
| A3 | **Released land** — cancelled, reduced, cleared, handed over | ID, method, dates (start, completion, handover), area, implementer, devices found by type | GIS + table | Released polygons (safe land) at a precision IKMAA approves; aggregates otherwise |
| A4 | **Clearance operations** per year 2004–present | implementer, directorate, district, area by method, AP/AT/IED/UXO destroyed, device models | Table | District/year statistics |
| A5 | **Historical contamination snapshots** — LIS 2006 hazards, PTS 2009–2016 results, year-end totals 2008–2022 | as recorded | GIS / table | Historical layers at district or governorate level |
| A6 | **Hazard categories and device vocabulary** | IKMAA's category list; meaning of designations such as "VST", "MK2", "TYPE 63" | Document | Correct the catalogue |
| A7 | **Casualties** 1991–present | year, district, killed/injured, sex, age group (child/adult), device category, activity at time of accident | Aggregated table only | District × year statistics with small-cell suppression |
| A8 | **Deminer casualties** | year, killed/injured | Aggregated | Statistic |
| A9 | **Risk education reach** | year, district, sessions, people reached | Aggregated | Statistic |
| A10 | **Official public reporting channels** | hotline(s), hours, languages, directorate phone numbers, emergency numbers | Text | Safety page |
| A11 | **Review of safety messages** | IKMAA EORE directorate's approved wording (English, Sorani, Badini, Arabic) | Text | Safety page |
| A12 | **Official KRG administrative boundaries** for districts IKMAA uses (Soran, Choman, Mergasur, Said Sadiq, Sharazur, Garmiyan…) | polygons | GIS | Replace composite map units |
| A13 | **Inaccessible areas** — extent not surveyed for security reasons | generalised area/region only | Statistic / coarse polygon | Explain gaps (never as precise areas) |
| A15 | **Marking standard and risk-education images** | photographs of the warning signs, painted stones and markers IKMAA uses; IKMAA's own mine-identification images and posters, with permission to republish | Images + licence | Safety page and catalogue (no Kurdistan-specific sign photos with a usable licence were found) |
| A14 | **Clarifications** of recorded discrepancies | see `/sources#discrepancies` (CMR 1.31 vs 3.71 km²; cumulative cleared 559 vs 576 km²; 2025 victim sex; IED area 950 vs 790 m²) | Text | Resolve or annotate |

## B. Data we would NOT publish even if provided

- Exact coordinates of individual mines or devices.
- Site-level polygons of **active** hazardous areas, unless IKMAA explicitly approves the specific precision in writing (recorded in `hazard_areas.display_approval`).
- Official hazard IDs, task IDs and team designations linked to locations.
- Names, contact details, exact accident dates/locations or any identifying details of victims, survivors, landowners or deminers.
- Locations of explosive storage, demolition sites or stockpiles.
- Security assessments of border or conflict areas.

## C. Terms we would offer

- IKMAA review before first publication and after each data update.
- Attribution on every record (`source_id` = IKMAA dataset + date).
- Version-controlled releases; ability to withdraw a release.
- No redistribution of site-level data through the API (public views only).
