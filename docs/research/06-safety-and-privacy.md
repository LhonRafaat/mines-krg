# 11. Safety and privacy considerations

## Principles

1. **Publishing must not increase anyone's risk.** That includes people living near hazards, deminers, and survivors.
2. **Absence of data is never presented as safety.** Districts without records are labelled "none recorded — not a safety guarantee"; the footer, map and safety page repeat "never use this site to decide that land is safe".
3. **The official channel comes first.** Every page carries the IKMAA hotline (182, confirmed in two official IKMAA releases, Aug and Sep 2025).

## Geographic precision rules

| Data | Shown at | Why |
|---|---|---|
| Recorded contamination | Subdistrict (COD-AB admin 3, default) and district (COD-AB district or composite) | Totals per area unit; no shape or position of any hazardous area |
| Locality lists in Art. 7 annexes (village names + area; 2023 also the hazard's own name) | **Shown as text** in the subdistrict panel and search; never as points, outlines or positions | See "Decision: village and hazard names" below |
| Gazetteer coordinates of matched villages | **Not displayed** — used only to choose a subdistrict | A village point next to a hazard list would read as a hazard location |
| Official hazard IDs (Art. 7 annex lists and IED table) | **Dropped before curation** — not in the release, API or site | No public use; could help someone target a specific site |
| Historical minefield coordinates (HRW 1992) | **Not plotted** | Current status unknown; may still be live minefields |
| Individual mine positions | **Never** | By design — not supported in the schema |
| Hazard polygons from IKMAA (future) | Only with IKMAA's written approval and at the precision it sets (`display_approval` required by a DB constraint) | Authority decides; public views enforce |
| Cleared land handovers | District + site name as published by IKMAA | Land is released and announced publicly; still not mapped as points |
| Active sites named in press releases (e.g. a partly cleared minefield) | District only | Still hazardous |
| Casualties | District × year counts | No incident locations |
| Map zoom | Capped at z12; hazard data drawn no finer than subdistrict | Extra zoom is for reading terrain and village names on the basemap only |

### Decision: village and hazard names

The first version of the map aggregated the annex lists to district level, pending discussion with IKMAA. The project owner then asked for the map to say *where* within a district the contamination is ("which mountain"). The names are now shown, because:

- they are already published by the Government of Iraq in its public treaty report, with each area's size;
- they are shown only as text, ranked by recorded area, in a panel for one subdistrict at a time, and never as a position, outline or point;
- the subdistrict colour, not the village list, is what the map draws.

Safeguards in place:

- every list carries "Never go to these places to look. If you live or work nearby and need to know whether land is safe, call IKMAA on 182.";
- a 2023 hazard name missing from the 2025 list is labelled "not found in 2025 list", never "cleared";
- subdistricts with nothing listed say "not a safety guarantee";
- hazard IDs are never shown.

This should still be reviewed with IKMAA (see `10-ikmaa-data-request.md`). If IKMAA asks for the names to be removed, delete the `localities` and `named_hazards` fields in `scripts/build-release.mjs`. The subdistrict totals do not depend on them.

## Content rules

- **No instructions** for handling, defusing, moving, modifying, manufacturing, deploying or weaponising any device. The catalogue is identification-level awareness (category, origin, history, impact) only.
- **Recognition, not inspection.** Photographs help people recognise danger *from a distance*; every image and entry repeats that nobody should go closer to check, and that real devices are often buried, rusted or broken and may look different.
- **Images** (17 photographs for 15 catalogue entries; see `data/curated/hazards/images.json`):
  - licence, author and source are read from the Wikimedia Commons API by `scripts/fetch-images.mjs`; only public domain, CC0, CC BY and CC BY-SA are accepted, and files whose authorship Commons marks as "assumed" are rejected (one Type 72 photo was dropped for this reason);
  - every photograph was checked visually against its label; uncertain identifications were left out (a museum photo labelled "Type 72", an M16 photo);
  - no photographs of people holding, handling or disarming devices; no cutaway diagrams;
  - field photographs (in the ground, weathered, as found) are preferred and lead the safety page, because that is how people meet these objects;
  - each photo states where and when it was taken — most are not from the Kurdistan Region, and those from Iraq are labelled;
  - attribution (author, licence link, source page, "resized") is shown under every image and in a credits table on `/about#images`.
- **Safety messages** follow the brief's key points (do not touch, do not approach, move away safely, warn others, report). Wording is flagged for review by IKMAA's Directorate of Explosive Ordnance Risk Education before launch.
- **Unverified contacts are not published.** General emergency numbers for the KRI were found only on aggregator sites and are listed as "pending verification" instead.

## Privacy

- No names, ages in years, exact dates or locations of accidents. The schema (`casualty_counts`) has no columns for them.
- Sex and age-group counts are shown only as published in aggregate by IKMAA (and their inconsistencies are disclosed).
- Small-number caution: district × year cells can be as small as 1. These are published by Iraq in its public treaty report; we show them without adding detail (no month, no device per district for 2025 where the source mixes accident references). If a future source provides finer detail, cells below 3 should be suppressed or merged.
- No tracking or analytics are included in the codebase. If analytics are added, they should be privacy-preserving and never record searched place names alongside identifiers.

## Political and legal sensitivity

- **Disputed territories**: boundaries are from the federal COD-AB frame and labelled "for reference only; no position on disputed territories". Areas IKMAA reports outside the three KRI governorates are marked as such rather than silently absorbed.
- **Halabja's 2025 governorate status** is noted where COD-AB still shows it as a district.
- **Attribution of contamination** to specific armies is stated only where a source does (e.g. HRW's inference that a minefield was Iranian), with that source's confidence.
- **Not an official site**: the footer and methodology state the archive is independent and not IKMAA, KRG or Government of Iraq — avoiding any impression of impersonation.
- **Licences**: COD-AB CC BY-IGO (attributed on the map and footer); OSM/OpenFreeMap attribution on the map; treaty reports and press releases are quoted with citation. The licence for the compiled dataset is a decision for the project owner (proposed: CC BY 4.0).
