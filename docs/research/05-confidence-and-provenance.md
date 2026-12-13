# 9–10. Data-confidence methodology and provenance strategy

## 9. Confidence levels

| Level | Definition | Typical sources |
|---|---|---|
| **HIGH** | Official data from IKMAA/KRG or the Government of Iraq, for the period it describes | Art. 7 tables; IKMAA presentation (for 2017); IKMAA press releases |
| **MEDIUM** | UN, treaty-body or reputable mine-action research data; official *historical* survey results whose methods are superseded | Mine Action Review, Landmine Monitor, UNMAS, APMBC observations, UN OIP; 1992–2016 survey tables |
| **LOW** | Historical field reports, estimates, secondary or media sources; current status cannot be confirmed | HRW 1992, MERIP 1995, media quotes of officials, mine-count estimates |
| **UNKNOWN** | Unverified, or the identity/meaning of a record is unclear | Unrecognised device designations ("TYPE 63", "MK2") |

Rules:

1. **Confidence is about reliability for the stated period, not currency.** Every record also carries `as_of` / `period`, shown beside the value ("as of 31 Dec 2025"). A 2006 figure can be reliable *about 2006*; the date tells the reader it is not current.
2. **Second-hand official figures take the reporting source's level.** An IKMAA figure quoted by Mine Action Review is MEDIUM; the same figure read directly from Art. 7 is HIGH.
3. **Media quotes of officials are LOW** and are used only when no official figure exists, or to document a disagreement.
4. **Historical events** are rated on how well the *contamination claim* is documented (e.g. that Iran–Iraq War minefields line the border: MEDIUM; that ~7 million mines were laid: LOW). Each event also states its `uncertainty` in words.
5. **Derived values** (sums of two tables from the same report) keep the source level and cite both tables.
6. Confidence is displayed as `●●● High` / `●●○ Medium` / `●○○ Low` / `○○○ Unknown` with a tooltip definition — never colour alone.

## Discrepancies are preserved

When sources disagree, each value is kept as its own record and linked to a discrepancy group with a status (*unresolved / partly explained / explained*) and a display rule. 14 groups are recorded in this release, including:

| Discrepancy | Values |
|---|---|
| KRI mined area, end-2024 | 208.39 (Art. 7, AP only) · 214.28 (MAR Table 5, AP + improvised) · 215.8 km² (MAR Table 1, unexplained) |
| KRI cluster munition remnants, end-2025 | 1.31 km² (Art. 7) · 3.71 km² (IKMAA email to MAR) |
| Cumulative land cleared | ~470 km² (Feb 2017) · 559 km² (Jun 2025) · 576 km² (Oct 2025) |
| Cumulative casualties | 12,841 (2017, "incomplete") · 13,993 (LM; components sum to 13,593) · ~13,500 · 13,600 |
| Mines laid | 3–5 million (US State Dept 1993) · up to 10 million · 7 million (IKMAA 2017) |
| 2025 victims | 28 (statement, 22 Dec) · 29 (Art. 7, full year) — explained by timing |
| Sex of 2025 victims | narrative "all male" vs Table 41 one female vs statement two female |
| Duhok clearance 2024 | MAG alone 347,748 m² vs official all-implementer total 174,497 m² |

The full register is at `/sources#discrepancies` and `/api/v1/discrepancies`.

## 10. Provenance strategy

```
source registry ─► retrieval (SHA-256) ─► scripted extraction (+ total checks) ─► curated CSV/JSON (git)
      ─► validated build ─► immutable data release (release_id) ─► website · API · PostGIS
```

1. **Registry first.** No record can reference a source that is not registered with publisher, date, coverage, precision, public-display status, limitations and citation.
2. **Hash every document.** `scripts/fetch-sources.mjs` downloads each retrievable source and records size, content type, SHA-256 and time in `manifest.json`; if a re-download changes, the script flags it so extractions can be re-checked.
3. **Extract by script, verify against the document.** `scripts/extract/art7_ikmaa_tables.py` extracts IKMAA tables and **fails unless each table sums to the total row printed in the report**. Results in this release: Table 4 (2023: 208,499,906 m²; 2024: 208,391,051; 2025: 204,976,834), victims (24 / 11 / 29), clearance (Tables 10–11), device models (Table 12), IED areas (Table 6) — all reconcile.
4. **Locators on everything.** Each record carries `source_id` + `locator` (table and PDF page).
5. **Curate in plain files under version control.** Hand-entered rows (statistics, events, discrepancies) are reviewable diffs; extracted tables are copied into `data/curated/` only after the checks pass.
6. **Validate the whole release.** `scripts/build-release.mjs` refuses to build if any record cites an unknown source or discrepancy, an IKMAA district is missing from the crosswalk, a catalogue entry lacks evidence, or totals do not reconcile with the transcribed total rows. It reports registered sources that nothing cites.
7. **Immutable, citable releases.** The release (`data/release/release.json`) records a content hash of every curated input; the id appears in the site footer, on `/sources`, and in every API response, so a citation can name the exact data version.
8. **Database as a second check.** Loading into PostGIS re-derives map units with `ST_Union`, checks geometry validity, that every observation has a source, that district rows sum to the reported total, and that map-unit areas agree with COD-AB within 1%.
