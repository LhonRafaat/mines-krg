# Research deliverables

Research conducted 4 October 2026. All findings are traceable to [`data/sources/sources.json`](../../data/sources/sources.json).

| # | Deliverable | Document |
|---|---|---|
| 1 | List of authoritative data sources | [01-sources.md](01-sources.md) |
| 2 | Table of what each source provides | [01-sources.md](01-sources.md#what-each-source-provides-deliverable-2) |
| 3 | Available geographic datasets | [02-datasets.md](02-datasets.md#3-geographic-datasets) |
| 4 | Available historical datasets | [02-datasets.md](02-datasets.md#4-historical-datasets) |
| 5 | Recommended data schema | [03-data-model.md](03-data-model.md) · [`db/schema.sql`](../../db/schema.sql) |
| 6 | Recommended map layers | [04-map-design.md](04-map-design.md#6-recommended-map-layers) |
| 7 | Recommended hazard classification | [04-map-design.md](04-map-design.md#7-recommended-hazard-classification) |
| 8 | Recommended contamination visualisation | [04-map-design.md](04-map-design.md#8-contamination-visualisation) |
| 9 | Data-confidence methodology | [05-confidence-and-provenance.md](05-confidence-and-provenance.md) |
| 10 | Data-provenance strategy | [05-confidence-and-provenance.md](05-confidence-and-provenance.md#10-provenance-strategy) |
| 11 | Safety / privacy considerations | [06-safety-and-privacy.md](06-safety-and-privacy.md) |
| 12 | Recommended technology stack | [07-architecture.md](07-architecture.md) |
| 13 | Proposed information architecture | [08-information-architecture.md](08-information-architecture.md) |
| 14 | Proposed homepage wireframe | [08-information-architecture.md](08-information-architecture.md#14-homepage-wireframe) |
| 15 | Proposed page-by-page structure | [08-information-architecture.md](08-information-architecture.md#15-page-by-page-structure) |
| 16 | Risks and limitations of the data | [09-risks-and-limitations.md](09-risks-and-limitations.md) |
| 17 | Information to request from IKMAA | [10-ikmaa-data-request.md](10-ikmaa-data-request.md) |
| 18 | Phased implementation plan | [11-implementation-plan.md](11-implementation-plan.md) |

## Headline findings

1. **Best current public data:** Iraq's Mine Ban Treaty **Article 7 reports** contain IKMAA's district-level tables (contamination, clearance, devices, casualties). The report covering 2025 (submitted 20 April 2026) records **204,976,834 m² (≈205 km²)** in **3,197** areas known or suspected to contain anti-personnel mines (3,122 CHA, 75 SHA), plus **3.13 km²** of improvised-mine areas, at 31 December 2025.
2. **Concentration:** Penjwin (40.5 km²), Sharbazher (36.3), Soran (22.1) and Choman (21.1) hold 59% of the recorded area — all on the Iran border.
3. **Pace:** IKMAA and partners cleared 2.27 km² and released a further 0.45 km² by technical survey in 2025; 2,947 anti-personnel mines and ~28,000 UXO items were destroyed.
4. **Human cost:** 29 people killed or injured in 2025 (12 killed), 11 in 2024, 24 in 2023 — mostly shepherds and herb collectors. Cumulative totals since the early 1990s are reported between 12,841 and 13,993 and are acknowledged as incomplete.
5. **No public GIS** of hazardous areas exists; IKMAA's OSMA database (2024) is GIS-capable but internal. The same reports list every area by village name and size (no coordinates), so the map totals those lists per official COD-AB subdistrict (97% of the area placed by village name). The subdistricts with the most recorded area at the end of 2025 (COD-AB names) are Panjwin centre (23.6 km²), Bradost (17.4; IKMAA's Sidakan, Haji Omaran and Piran), Karmak (16.9; IKMAA's Garmk), Balak (15.5; around Choman) and Mawat (14.3). Site-level layers remain part of a data request.
6. **Historical baselines** (442 km² in 1992–2003 surveys; 776 km² in the 2006 Landmine Impact Survey; <320 km² in 2017) come from different methods and are not a trend.
7. **15 discrepancies** between or within sources are recorded and displayed rather than resolved silently (e.g. cluster-munition contamination at end-2025: 1.31 vs 3.71 km²).
8. **Official reporting channel:** IKMAA's free hotline **182** (confirmed in IKMAA releases of 25 Aug and 26 Sep 2025).
