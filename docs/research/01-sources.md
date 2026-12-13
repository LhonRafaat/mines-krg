# 1–2. Authoritative sources and what each provides

*Research date: 4 October 2026. Machine-readable registry: [`data/sources/sources.json`](../../data/sources/sources.json) (30 entries, each with coverage, precision, public-display status, limitations and citation). Retrieved documents are hashed in [`data/sources/manifest.json`](../../data/sources/manifest.json).*

## Key finding

**The most authoritative public dataset is not on IKMAA's website — it is inside Iraq's annual Article 7 transparency reports to the Anti-Personnel Mine Ban Convention.** Since at least the report covering 2023, these contain IKMAA tables at **district level**: number and area of confirmed (CHA) and suspected (SHA) hazardous areas, improvised-mine areas, clearance and devices destroyed by directorate and implementer, device models, and casualties by district. Annexes list every open hazardous area by subdistrict and village (without coordinates).

IKMAA's own website (`gov.krd/maa-en`) publishes news and press releases but **no statistics, datasets or maps**; its Publications page was empty when checked. IKMAA operates a GIS-capable database (OSMA, launched June 2024) that is not public.

## Source list (deliverable 1)

Ranked by authority for the questions this platform answers. "Tier" drives the default confidence level (see [05](05-confidence-and-provenance.md)).

| # | Source | Publisher | Tier | Default confidence |
|---|---|---|---|---|
| 1 | Iraq APMBC Article 7 report covering **2025** (submitted 20 Apr 2026) | Iraq DMA, with IKMAA data | Official | HIGH |
| 2 | Iraq Article 7 report covering 2024 (submitted 20 Apr 2025) | Iraq DMA / IKMAA | Official | HIGH |
| 3 | Iraq Article 7 report covering 2023 (submitted 17 Apr 2024) | Iraq DMA / IKMAA | Official | HIGH |
| 4 | Iraq Article 5 extension request (2017) | Government of Iraq | Official (historical) | HIGH for its period |
| 5 | IKMAA presentation (Feb 2017) | IKMAA | Official (historical) | HIGH for its period |
| 6 | IKMAA website and press releases (2025) | IKMAA / KRG | Official | HIGH |
| 7 | APMBC Committee observations on Iraq (2025) | Treaty committee | Treaty body | MEDIUM |
| 8 | Mine Action Review — *Clearing the Mines 2025: Iraq* | Norwegian People's Aid | Mine action research | MEDIUM |
| 9 | Mine Action Review — *Clearing CMR 2025* and *2026: Iraq* | Norwegian People's Aid | Mine action research | MEDIUM |
| 10 | Landmine and Cluster Munition Monitor — Iraq country profile | ICBL-CMC | Mine action research | MEDIUM |
| 11 | UNMAS Iraq factsheet (Q1 2026) | UNMAS | UN | MEDIUM |
| 12 | UN Office of the Iraq Programme — Oil-for-Food mine action page | UN | UN (historical) | MEDIUM |
| 13 | MAG — Iraq programme | Mines Advisory Group | Operator | MEDIUM |
| 14 | OCHA COD-AB Iraq administrative boundaries | OCHA / Iraq CSO | Reference (CC BY-IGO) | HIGH (as boundary frame) |
| 15 | Iraq Ordnance Identification Guide (2004) | US NAVEODTECHDIV via JMU CISR | Reference | MEDIUM |
| 16 | *Hidden Death* (1992) | Middle East Watch / HRW | Historical | LOW |
| 17 | *Hidden Death* (MERIP, 1995) — cites 1993 US State Department estimate | MERIP | Historical | LOW |
| 18 | Media reports quoting IKMAA officials (Rudaw, Shafaq, The New Region, PUKmedia) | Media | Media | LOW |

## What each source provides (deliverable 2)

| Source | Provides | GIS / geographic data | Current or historical | Precision | Suitable for public display | Limitations |
|---|---|---|---|---|---|---|
| **Art. 7 (2025 data)** | AP-mined area by IKMAA district (CHA/SHA, counts, m²); IED areas; clearance by directorate; devices by implementer & model; casualties by district, sex, device; EORE | No GIS. District tables; village-level annex lists (no coordinates); one raster overview map | **Current** (as of 31 Dec 2025) | District (tables), locality (annexes) | Yes. Locality lists aggregated to district before display | "Province" column = IKMAA directorate, not governorate (Khanaqin, Kifri, Kirkuk, Dibis listed under "Slemani"; Akre, Shekhan under "Duhok"). Internal inconsistencies (see discrepancy register) |
| **Art. 7 (2024, 2023 data)** | Same tables for earlier years — gives a 3-year district time series | As above | Recent | District | Yes | Same caveats |
| **Art. 5 extension request 2017** | Official history from 1961; 1992–2003 general survey by governorate; Landmine Impact Survey 2004–06 (KRI: 776 km², 1,126 communities, 3,024 hazards); PTS 2009–16; IKMAA institutional history (2005 agency, Law No. 10 of 2007); historical victim totals | Governorate tables; narrative zones (Iran border, "Green Line") | Historical | Governorate / narrative | Yes (as history) | Superseded figures; victim data "incomplete" (per the report) |
| **IKMAA presentation 2017** | Structure; origin of contamination; 7 million mine estimate; 776 → <320 km²; Gray Area MoU (14 Sep 2015) and district tables for retaken areas | District tables (Gray Area) | Historical | District | Yes | Slides; estimates unsourced |
| **IKMAA website & press releases** | Services (incl. "Providing maps and information on dangerous areas to regional institutions, the private sector, and NGOs"); **hotline 182**; named handovers and operations | None | Current | District / named site | Yes (cleared sites); active sites shown at district level only | No statistics or datasets published |
| **APMBC observations 2025** | Summary of Iraq's 2024 reporting incl. IKMAA land release; IKMAA covers Erbil, Duhok, Slemani, Halabja | None | Recent | Authority | Yes | Restates Article 7; one transcription slip |
| **Mine Action Review 2025 (mines)** | KRI totals by governorate incl. improvised mines; programme assessment; operators, capacity, funding; IKMAA's new database; KRI ERW ~42 km² (end-2023) | None | Recent (2024) | Governorate | Yes | Internal table mismatch (215.8 vs 214.3 km²); notes KRI estimate excludes insecure border areas |
| **Mine Action Review CMR 2025/2026** | KRI cluster-munition contamination 2023–2025 by directorate; CCM deadline (1 Nov 2028) | None | Current | Directorate | Yes | Two conflicting end-2025 figures (1.31 vs 3.71 km²) |
| **Landmine Monitor** | Cumulative casualties reported by DMA and IKMAA; data-quality caveats | None | Recent | National / authority | Yes | IKMAA total (13,993) ≠ its components (13,593) |
| **UNMAS factsheet** | National recorded contamination (~2,583 km²); UNMAS support to IKMAA | None | Current | National | Yes | No KRI breakdown. The UNMAS 2025 annual report PDF retrieved was image-based and could not be text-extracted |
| **UN OIP (Oil-for-Food)** | 1997–2000 mapping: 3,444 minefields, 1,096 villages; LIS 2001–02: 24 of 25 districts, ~740,000 people; 76,500 mines cleared 1998–2002 | None public | Historical | Three governorates | Yes | Archived, undated page |
| **OCHA COD-AB** | Admin 0–3 polygons (18 governorates, 101 districts, 294 subdistricts) | **Yes — GeoJSON/SHP/GDB** | Reviewed Dec 2024 | Subdistrict | Yes, CC BY-IGO | Federal frame: no Halabja governorate, no KRG districts (Soran, Choman, Garmiyan…) |
| **Iraq Ordnance ID Guide 2004** | Country designations for mine/ordnance models | None | Reference | n/a | Designations only; images not reproduced | Technical reference; we use only names/origins |
| **HRW 1992** | Mine types and origins found 1991–92; minefield descriptions; 1991 hospital casualty records | **1992 GPS coordinates of minefields** | Historical | Named minefield | Narrative yes; **coordinates no** | Current status of sites unknown |
| **MERIP 1995** | 1993 State Department estimate (3–5 million mines); "up to 10 million" | None | Historical | Region | Yes, as an estimate | Secondary citation |
| **Media** | Officials' statements: 2025 casualties (28, Dec 2025), cumulative clearance (559 / 576 km²), Erbil 2025 results, 13,500–13,600 cumulative victims | None | Recent | Region / directorate | Yes, labelled LOW | Rounded, partial-year, unit mismatches |

## Sources considered but not used (yet)

| Source | Status |
|---|---|
| IKMAA OSMA database (GIS) | Not public. Primary target of the [data request](10-ikmaa-data-request.md). |
| Iraq Landmine Impact Survey datasets (iMMAP/VVAF, 2004–06) | Results summarised in official reports; underlying polygons not public. |
| Iraq Article 7 reports 2008–2022 | Available on the APMBC site; not yet extracted — [phase 2](11-implementation-plan.md). Formats vary by year. |
| Landmine Monitor annual reports 1999–2025 | Iraq chapters useful for a casualty time series; not yet systematically extracted. |
| KRG Open Data portal (`gov.krd/english/information-and-services/open-data`) | Linked from IKMAA's site; not yet reviewed for mine-action data. |
| HDX | No KRI hazard dataset found; only boundaries used. |
| OpenStreetMap `hazard=minefield` tags | Crowd-sourced, unverifiable and potentially unsafe to republish; deliberately not used. |
| UNMAS Iraq annual report 2025 | Retrieved; image-only PDF (text extraction yielded ~200 words). Needs OCR or a text version. |
| General emergency numbers for the KRI (police, ambulance, civil defence) | Only non-authoritative aggregator sites found; not published until confirmed officially. |

## Image sources

Identification photographs come from **Wikimedia Commons**, with licence and attribution read from its API per file and recorded with a SHA-256 hash in [`data/sources/image-manifest.json`](../../data/sources/image-manifest.json). Of 17 images: 9 public domain (US government, incl. the ORDATA ordnance database, and one 1982 Iranian newspaper photograph) and 8 CC BY-SA. Three were taken in Iraq (2004–2009). No photographs of Kurdistan's minefield warning signs with a usable licence were found; they are part of the IKMAA request (A15).

## How to cite (pattern)

Every source entry carries a `citation` string. In the UI, citations appear as chips (`Iraq Art. 7 report (2025 data) · Table 4`) linking to `/sources#<id>`; the API returns `source_id` and `locator` with every record.
