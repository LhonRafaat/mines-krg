#!/usr/bin/env python3
"""Extract IKMAA tables from Iraq's APMBC Article 7 reports.

Reads the PDFs downloaded by scripts/fetch-sources.mjs (data/raw/) via the
`pdftotext -layout` CLI (poppler-utils) and writes CSVs to data/extracted/.

Every extracted table is checked against the total row printed in the report
itself. A mismatch aborts the run: extracted tables are only copied into
data/curated/ after the checks pass and a human has reviewed the diff.

Usage: python3 scripts/extract/art7_ikmaa_tables.py
"""

from __future__ import annotations

import csv
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "extracted"

# report file -> (source id, reporting year, as-of date)
REPORTS = {
    "iraq-art7-2024.pdf": ("iraq-art7-2024", 2023, "2023-12-31"),
    "iraq-art7-2025.pdf": ("iraq-art7-2025", 2024, "2024-12-31"),
    "iraq-art7-2026.pdf": ("iraq-art7-2026", 2025, "2025-12-31"),
}

DIRECTORATES = ("Duhok", "Erbil", "Slemani", "Garmyan", "Halabja")


class CheckFailed(Exception):
    pass


def pdf_pages(pdf: Path) -> list[str]:
    text = subprocess.run(
        ["pdftotext", "-layout", str(pdf), "-"], check=True, capture_output=True, text=True
    ).stdout
    return text.split("\f")


def num(token: str) -> int:
    return int(token.replace(",", "").strip())


def find_table(pages: list[str], title_regex: str, start_after: str | None = None) -> tuple[int, int]:
    """Return (page_index, line_index) of the table title, skipping the table of contents."""
    pattern = re.compile(title_regex)
    for pi, page in enumerate(pages):
        if "Table of Contents" in page or "Tables and Figures" in page or re.search(r"\.{10,}", page):
            # skip contents pages (dot leaders)
            if sum(1 for line in page.splitlines() if re.search(r"\.{10,}", line)) > 5:
                continue
        for li, line in enumerate(page.splitlines()):
            if pattern.search(line) and not re.search(r"\.{10,}", line):
                return pi, li
    raise CheckFailed(f"table not found: {title_regex}")


def lines_from(pages: list[str], pi: int, li: int, max_pages: int = 3):
    for p in range(pi, min(pi + max_pages, len(pages))):
        page_lines = pages[p].splitlines()
        start = li if p == pi else 0
        for line in page_lines[start:]:
            yield p + 1, line  # 1-based PDF page


def extract_district_contamination(pages, source_id, year, as_of):
    """Table 4 — (IKMAA) Summary of areas known or suspected to contain AP mines."""
    pi, li = find_table(pages, r"Table 4- \(IKMAA\) Summery of Areas known or Suspected")
    rows, total_row, page_refs = [], None, set()
    row_re = re.compile(
        r"^\s*(\d+)?\s*(Duhok|Erbil|Slemani)\s{2,}([A-Za-z][A-Za-z ']*?)\s{2,}([\d,\s]+)$"
    )
    for page_no, line in lines_from(pages, pi, li):
        m = row_re.match(line)
        if m:
            nums = [num(t) for t in re.split(r"\s{2,}", m.group(4).strip())]
            directorate, district = m.group(2), m.group(3).strip()
            if len(nums) == 4:  # no SHA columns: CHA count, total count, CHA area, total area
                cha_n, total_n, cha_a, total_a = nums
                sha_n, sha_a = 0, 0
            elif len(nums) == 6:
                cha_n, sha_n, total_n, cha_a, sha_a, total_a = nums
            else:
                raise CheckFailed(f"{source_id}: unexpected column count in row: {line!r}")
            if cha_n + sha_n != total_n or cha_a + sha_a != total_a:
                raise CheckFailed(f"{source_id}: row does not add up: {line!r}")
            rows.append(
                dict(
                    source_id=source_id, year=year, as_of=as_of, directorate=directorate,
                    district=district, cha_count=cha_n, sha_count=sha_n, cha_area_m2=cha_a,
                    sha_area_m2=sha_a, total_area_m2=total_a, pdf_page=page_no,
                )
            )
            page_refs.add(page_no)
            continue
        t = re.match(r"^\s*(Grand )?Total\s{2,}([\d,\s]+)$", line)
        if t and rows:
            total_row = [num(x) for x in re.split(r"\s{2,}", t.group(2).strip())]
            break
    if not total_row or len(total_row) != 6:
        raise CheckFailed(f"{source_id}: total row not found for Table 4")
    sums = [
        sum(r["cha_count"] for r in rows), sum(r["sha_count"] for r in rows),
        sum(r["cha_count"] + r["sha_count"] for r in rows), sum(r["cha_area_m2"] for r in rows),
        sum(r["sha_area_m2"] for r in rows), sum(r["total_area_m2"] for r in rows),
    ]
    if sums != total_row:
        raise CheckFailed(f"{source_id}: Table 4 sums {sums} != printed totals {total_row}")
    print(f"  Table 4 ({year}): {len(rows)} districts, total {sums[5]:,} m² — matches printed total")
    return rows


def extract_victims_by_district(pages, source_id, year):
    """IKMAA No. of Victims per District (killed/injured)."""
    pi, li = find_table(pages, r"Table \d+- \(IKMAA\) No\. of Victims per District")
    rows, printed_total, directorate = [], None, None
    row_re = re.compile(
        r"^\s*\d+\s+(?:(Duhok|Erbil|Slemani|Garmyan)\s{2,})?([A-Za-z][A-Za-z ']*?)\s{2,}(Killed|Injured)\s{2,}(\d+)\s*$"
    )
    for page_no, line in lines_from(pages, pi, li, max_pages=2):
        m = row_re.match(line)
        if m:
            directorate = m.group(1) or directorate
            rows.append(
                dict(source_id=source_id, year=year, directorate=directorate,
                     district=m.group(2).strip(), outcome=m.group(3).lower(),
                     victims=int(m.group(4)), pdf_page=page_no)
            )
            continue
        t = re.match(r"^\s*Total\s+(\d+)\s*$", line)
        if t and rows:
            printed_total = int(t.group(1))
            break
    total = sum(r["victims"] for r in rows)
    if printed_total is None or total != printed_total:
        raise CheckFailed(f"{source_id}: victims per district sum {total} != printed {printed_total}")
    killed = sum(r["victims"] for r in rows if r["outcome"] == "killed")
    print(f"  Victims ({year}): {total} ({killed} killed, {total - killed} injured) — matches printed total")
    return rows


def extract_clearance_by_province(pages, source_id, year):
    """Table 10 — IKMAA cleared area per organisation (progress reports), by province."""
    pi, li = find_table(pages, r"Table 10- IKMAA Cleared Area per Organization")
    cols = ["checked_visually_m2", "cleared_electronically_m2", "cleared_full_excavation_m2",
            "cleared_mechanical_m2", "cleared_mdd_m2", "area_prepared_m2", "area_reduced_m2",
            "area_cleared_m2", "devices_in_progress_reports"]
    rows, printed = [], None
    for page_no, line in lines_from(pages, pi, li, max_pages=2):
        m = re.match(r"^\s*\d+\s+(Duhok|Erbil|Slemani)\s+([\d,\s]+)$", line)
        if m:
            vals = [num(x) for x in re.split(r"\s+", m.group(2).strip())]
            if len(vals) == len(cols) + 1:  # the 2024 report adds a leading "Hours spent" column
                vals = vals[1:]
            if len(vals) != len(cols):
                raise CheckFailed(f"{source_id}: Table 10 unexpected columns: {line!r}")
            rows.append(dict(source_id=source_id, year=year, directorate=m.group(1),
                             **dict(zip(cols, vals)), pdf_page=page_no))
            continue
        t = re.match(r"^\s*Total\s+([\d,\s]+)$", line)
        if t and rows:
            printed = [num(x) for x in re.split(r"\s+", t.group(1).strip())]
            if len(printed) == len(cols) + 1:
                printed = printed[1:]
            break
    sums = [sum(r[c] for r in rows) for c in cols]
    if sums != printed:
        raise CheckFailed(f"{source_id}: Table 10 sums {sums} != printed {printed}")
    print(f"  Clearance by province ({year}): cleared {sums[7]:,} m², reduced {sums[6]:,} m² — matches printed total")
    return rows


def extract_devices_by_implementer(pages, source_id, year):
    """Table 11 — devices found in clearance progress reports, by province and implementer."""
    pi, li = find_table(pages, r"Table 11- IKMAA Cleared Area in Clearance process")
    cols = ["devices_total", "ap", "at", "ill", "ied", "uxo"]
    rows, printed = [], None
    for page_no, line in lines_from(pages, pi, li, max_pages=2):
        m = re.match(r"^\s*\d+\s+(Duhok|Erbil|Slemani)\s+([A-Z]{3,4})\s+([\d,\s]+)$", line)
        if m:
            vals = [num(x) for x in re.split(r"\s+", m.group(3).strip())]
            if len(vals) != len(cols):
                raise CheckFailed(f"{source_id}: Table 11 unexpected columns: {line!r}")
            rows.append(dict(source_id=source_id, year=year, directorate=m.group(1),
                             implementer=m.group(2), **dict(zip(cols, vals)), pdf_page=page_no))
            continue
        t = re.match(r"^\s*Total\s+([\d,\s]+)$", line)
        if t and rows:
            printed = [num(x) for x in re.split(r"\s+", t.group(1).strip())]
            break
    sums = [sum(r[c] for r in rows) for c in cols]
    if sums != printed:
        raise CheckFailed(f"{source_id}: Table 11 sums {sums} != printed {printed}")
    print(f"  Devices by implementer ({year}): {sums[0]:,} devices ({sums[1]:,} AP) — matches printed total")
    return rows


CATEGORY_PREFIXES = {
    "Landmines": "Landmines", "Misc": "Misc Explosive Devices", "Clusters": "Clusters and Dispensers",
    "Projectiles": "Projectiles", "Rockets": "Rockets", "Grenades": "Grenades", "Small": "Small Arms",
    "Bombs": "Bombs", "IED": "IED",
}


def extract_device_models(pages, source_id, year):
    """Table 12 — devices found in clearance, by implementer (and district in the 2024 report) and model.

    Long category names wrap onto a second line in the PDF ("Misc Explosive" / "Devices"),
    so categories are normalised by prefix. The model and count are the last two columns.
    """
    pi, li = find_table(pages, r"Table 12- IKMAA Cleared Area in Clearance process")
    rows, printed = [], None
    for page_no, line in lines_from(pages, pi, li, max_pages=5):
        if re.match(r"^\s*Table 13", line):
            break
        t = re.match(r"^\s*Total\s+([\d,]+)\s*$", line)
        if t and rows:
            printed = num(t.group(1))
            break
        m = re.match(r"^\s*\d+\s+(.*\S)\s{2,}([\d,]+)\s*$", line)
        if not m:
            continue
        cols = [c.strip() for c in re.split(r"\s{2,}", m.group(1)) if c.strip()]
        cat_idx = next((i for i, c in enumerate(cols) if c.split()[0] in CATEGORY_PREFIXES), None)
        if cat_idx is None or len(cols) < cat_idx + 3:
            raise CheckFailed(f"{source_id}: Table 12 row not understood: {line!r}")
        prefix_cols = cols[:cat_idx]
        directorate = prefix_cols[0] if prefix_cols and prefix_cols[0] in DIRECTORATES else None
        district = prefix_cols[1] if directorate and len(prefix_cols) >= 3 else None
        implementer = prefix_cols[-1]
        rows.append(dict(
            source_id=source_id, year=year, directorate=directorate, district=district,
            implementer=implementer, category=CATEGORY_PREFIXES[cols[cat_idx].split()[0]],
            subcategory=cols[cat_idx + 1], model=" ".join(cols[cat_idx + 2:]),
            count=num(m.group(2)), pdf_page=page_no,
        ))
    total = sum(r["count"] for r in rows)
    if printed is None or total != printed:
        raise CheckFailed(f"{source_id}: Table 12 sum {total} != printed {printed}")
    print(f"  Device models ({year}): {len(rows)} rows, {total:,} devices — matches printed total")
    return rows


def extract_ied_by_district(pages, source_id, year, as_of):
    """Table 6 — IKMAA areas known to contain IEDs (2025 layout: one row per hazard).

    Rows carry village names and official hazard IDs. Those are aggregated away here:
    only (directorate, district) totals leave this function.
    """
    pi, li = find_table(pages, r"Table 6- \(IKMAA\) Summery of areas known to contain IED$")
    agg: dict[tuple[str, str], dict] = {}
    printed = None
    row_re = re.compile(r"^\s*\d+\s+(Duhok|Erbil|Slemani)\s{2,}(\S[^\n]*?)\s{2,}.*\s{2,}([\d,]+)\s*$")
    for page_no, line in lines_from(pages, pi, li, max_pages=2):
        t = re.match(r"^\s*Total\s+([\d,]+)\s*$", line)
        if t and agg:
            printed = num(t.group(1))
            break
        m = row_re.match(line)
        if not m:
            continue
        key = (m.group(1), m.group(2).strip())
        entry = agg.setdefault(key, dict(source_id=source_id, year=year, as_of=as_of, directorate=key[0],
                                         district=key[1], hazard_areas=0, area_m2=0, pdf_page=page_no))
        entry["hazard_areas"] += 1
        entry["area_m2"] += num(m.group(3))
    rows = list(agg.values())
    total = sum(r["area_m2"] for r in rows)
    if printed is None or total != printed:
        raise CheckFailed(f"{source_id}: Table 6 sum {total} != printed {printed}")
    print(f"  IED areas ({year}): {sum(r['hazard_areas'] for r in rows)} areas in {len(rows)} districts, "
          f"{total:,} m² — matches printed total")
    return rows


def write_csv(name: str, rows: list[dict]):
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / name
    with path.open("w", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)
    print(f"  → {path.relative_to(ROOT)} ({len(rows)} rows)")


def main() -> int:
    contamination, victims, clearance, devices, models, ied = [], [], [], [], [], []
    for file, (source_id, year, as_of) in REPORTS.items():
        pdf = RAW / file
        if not pdf.exists():
            print(f"missing {pdf} — run `node scripts/fetch-sources.mjs` first", file=sys.stderr)
            return 1
        print(f"{file} ({source_id}, reporting year {year})")
        pages = pdf_pages(pdf)
        try:
            contamination += extract_district_contamination(pages, source_id, year, as_of)
            victims += extract_victims_by_district(pages, source_id, year)
            if year >= 2024:
                clearance += extract_clearance_by_province(pages, source_id, year)
                devices += extract_devices_by_implementer(pages, source_id, year)
                models += extract_device_models(pages, source_id, year)
            if year == 2025:
                ied += extract_ied_by_district(pages, source_id, year, as_of)
        except CheckFailed as err:
            print(f"CHECK FAILED: {err}", file=sys.stderr)
            return 2
    write_csv("ikmaa_ap_contamination_by_district.csv", contamination)
    write_csv("ikmaa_victims_by_district.csv", victims)
    write_csv("ikmaa_clearance_by_directorate.csv", clearance)
    write_csv("ikmaa_devices_by_implementer.csv", devices)
    write_csv("ikmaa_device_models.csv", models)
    write_csv("ikmaa_ied_by_district.csv", ied)
    return 0


if __name__ == "__main__":
    sys.exit(main())
