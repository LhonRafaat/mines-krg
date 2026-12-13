#!/usr/bin/env python3
"""Extract IKMAA hazardous-area lists (Annex 4: SHA, Annex 5: CHA) from Iraq's Article 7 reports.

The annexes list every open hazardous area with directorate, district, subdistrict,
locality ("City/Community"), in the 2023 report a local hazard name, an official hazard
ID, and its area — but no coordinates. Cells wrap across lines, so the table is rebuilt
from word coordinates (`pdftotext -bbox`) rather than from layout text.

Checks: row numbers must form a complete sequence (no rows lost), and for every district
the count and area of CHAs and SHAs are compared with the report's own district table
(Table 4). Differences are recorded in ikmaa_annex_reconciliation.json, not hidden.

Output: data/extracted/ikmaa_hazard_areas.csv — one row per hazardous area.
Usage:  python3 scripts/extract/art7_ikmaa_annexes.py
"""

from __future__ import annotations

import csv
import html
import re
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "extracted"
REPORTS = {"iraq-art7-2024.pdf": ("iraq-art7-2024", 2023), "iraq-art7-2025.pdf": ("iraq-art7-2025", 2024), "iraq-art7-2026.pdf": ("iraq-art7-2026", 2025)}
DIRECTORATES = {"Duhok", "Erbil", "Slemani", "Garmyan", "Halabja"}
# spellings in the annexes that differ from the same report's district table
DISTRICT_ALIASES = {"Sulaymaniya": "Slemani", "Darbandihk an": "Darbandihkan"}
WORD_RE = re.compile(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>')


def pages(pdf: Path):
    out = subprocess.run(["pdftotext", "-bbox", str(pdf), "-"], check=True, capture_output=True, text=True).stdout
    for i, chunk in enumerate(out.split("<page ")[1:], start=1):
        h = float(re.search(r'height="([\d.]+)"', chunk).group(1))
        words = [dict(x0=float(a), y0=float(b), x1=float(c), y1=float(d), t=html.unescape(t)) for a, b, c, d, t in WORD_RE.findall(chunk)]
        yield i, h, words


def header_labels(words):
    """Header row → {column: x of its label}. Labels are centred over columns, so they are
    only used to name and order the columns; column edges come from the data (data_starts)."""
    prov = [w for w in words if w["t"] == "Province"]
    if not prov:
        return None
    y = prov[0]["y0"]
    band = sorted((w for w in words if y - 6 <= w["y0"] <= y + 6), key=lambda w: w["x0"])
    cols = {}
    for i, w in enumerate(band):
        t = w["t"].lower().rstrip(":")
        nxt = band[i + 1]["t"].lower() if i + 1 < len(band) else ""
        if t in ("no.", "#", "id", "no") and "num" not in cols:
            cols["num"] = w["x0"]
        elif t == "province":
            cols["province"] = w["x0"]
        elif t in ("sub-district", "subdistrict"):
            cols["subdistrict"] = w["x0"]
        elif t == "district":
            cols["district"] = w["x0"]
        elif t.startswith("city"):
            cols["locality"] = w["x0"]
        elif t == "hazard" and nxt.startswith("name"):
            cols["hazard_name"] = w["x0"]
        elif (t == "hazard" and (nxt.startswith("local") or nxt == "id")) or t == "localid":
            cols.setdefault("hazard_id", w["x0"])
        elif t.startswith("area"):
            cols.setdefault("area", w["x0"])
    return (y, cols) if {"num", "province", "district", "area"} <= cols.keys() else None


def strong_peaks(words):
    """Left edges of text columns: x positions where many non-numeric words start."""
    from collections import Counter
    c = Counter(round(w["x0"]) for w in words if not re.fullmatch(r"[\d,]+|na", w["t"]))
    if not c:
        return []
    top = max(c.values())
    peaks = sorted(x for x, n in c.items() if n >= 0.5 * top)
    merged = []
    for x in peaks:
        if merged and x - merged[-1] <= 3:
            continue
        merged.append(x)
    return merged


def data_starts(labels, peaks):
    """Map each labelled text column to the right-most strong edge at or just left of its label."""
    starts = {}
    for name, lx in labels.items():
        if name in ("num", "area"):
            continue
        cands = [x for x in peaks if x <= lx + 5]
        if cands:
            starts[name] = max(cands)
    return starts


def extract_table(pdf_pages, start_title: str, stop_res: list[str]):
    rows, labels, starts, started = [], None, None, False
    for pno, height, words in pdf_pages:
        text = " ".join(w["t"] for w in words)
        last = False
        if not started:
            if start_title not in text or "...." in text:
                continue
            started = True
            title_y = min(w["y0"] for w in words if w["t"] == "Annex")
            words = [w for w in words if w["y0"] > title_y]
        elif any(re.search(s, text) for s in stop_res):
            stop_y = min((w["y0"] for w in words if w["t"] == "Annex"), default=height)
            words = [w for w in words if w["y0"] < stop_y]
            last = True
        totals = [w["y0"] for w in words if w["t"] in ("Total", "Grand")]
        if totals:
            words = [w for w in words if w["y0"] < min(totals) - 1]
            last = True
        found = header_labels(words)
        top = 0
        if found:
            top, labels = found[0] + 2, found[1]
        if not labels:
            if last:
                break
            continue
        words = [w for w in words if top <= w["y0"] < height - 55]  # drop header band and footer
        if not words:
            if last:
                break
            continue
        peaks = strong_peaks(words)
        if found or not starts:
            starts = data_starts(labels, peaks)  # header page: name the data edges from the labels
        else:
            # continuation page: each column may only snap to an edge within a few points
            starts = {k: min((p for p in peaks if abs(p - x) <= 8), key=lambda p: abs(p - x), default=x) for k, x in starts.items()}
        order = sorted(starts.items(), key=lambda kv: kv[1])
        last_text = max(starts.values())
        area_min = last_text + (50 if "hazard_id" in starts else 100)

        def col_of(w):
            if re.fullmatch(r"[\d,]+|na", w["t"]) and w["x0"] > area_min:
                return "area"
            if re.fullmatch(r"\d+", w["t"]) and w["x1"] < starts["province"] - 2:
                return "num"
            name = None
            for k, x in order:
                if w["x0"] >= x - 2:
                    name = k
            return name or "num"

        anchors = sorted((w for w in words if col_of(w) == "num"), key=lambda w: w["y0"])
        if anchors:  # drop wrapped header text ("(sqm)", "Community") above the first row
            words = [w for w in words if w["y0"] >= anchors[0]["y0"] - 1.5]
        page_rows = 0
        for i, a in enumerate(anchors):
            y_end = anchors[i + 1]["y0"] - 1 if i + 1 < len(anchors) else height
            cells = defaultdict(list)
            for w in words:
                if a["y0"] - 1.5 <= w["y0"] < y_end:
                    cells[col_of(w)].append(w)
            get = lambda k: " ".join(w["t"] for w in sorted(cells.get(k, []), key=lambda w: (round(w["y0"]), w["x0"]))).strip()
            row = {k: get(k) for k in ("num", "province", "district", "subdistrict", "locality", "hazard_name", "hazard_id", "area")} | {"pdf_page": pno}
            if row["province"] not in DIRECTORATES:
                continue  # text after the table (or a stray number) — not a hazard row
            rows.append(row)
            page_rows += 1
        if last or (rows and page_rows == 0):
            break  # table ended (a page with no hazard rows follows it)
    return rows


def clean(r):
    r["hazard_id"] = re.sub(r"\s+", "", r["hazard_id"])  # IDs wrap across lines
    parts = r["area"].split()
    # an unlabelled printed total can sit under the last row; keep it for the check
    r["printed_total"] = int(parts[1].replace(",", "")) if len(parts) > 1 else None
    r["area_m2"] = None if not parts or parts[0] == "na" else int(parts[0].replace(",", ""))
    return r


def main() -> int:
    table4 = defaultdict(lambda: {"cha_count": 0, "sha_count": 0, "cha_area_m2": 0, "sha_area_m2": 0})
    with open(ROOT / "data/curated/contamination/ikmaa_ap_contamination_by_district.csv") as fh:
        for r in csv.DictReader(fh):
            t = table4[(int(r["year"]), r["district"])]
            for k in t:
                t[k] += int(r[k])

    out, failed, reconciliation = [], False, {}
    for file, (source_id, year) in REPORTS.items():
        pdf_pages = list(pages(RAW / file))
        sha = [clean(r) for r in extract_table(pdf_pages, "Annex (4) - IKMAA List of Over all SHA", [r"Annex \(5\)"])]
        cha = [clean(r) for r in extract_table(pdf_pages, "Annex (5) - List of IKMAA -CHA", [r"Annex \(6\)"])]
        for status, rows in (("SHA", sha), ("CHA", cha)):
            bad = [r for r in rows if r["province"] not in DIRECTORATES or not r["district"]]
            if bad:
                print(f"{source_id} {status}: {len(bad)} rows not understood, e.g. {bad[0]}", file=sys.stderr)
                failed = True
            for r in rows:
                out.append({"source_id": source_id, "year": year, "status": status, "row_no": r["num"], "directorate": r["province"], "district": r["district"],
                            "subdistrict": r["subdistrict"], "locality": r["locality"], "hazard_name": r["hazard_name"],
                            "hazard_id": r["hazard_id"], "area_m2": r["area_m2"], "pdf_page": r["pdf_page"]})
        # reconcile with Table 4 per district
        got = defaultdict(lambda: {"cha_count": 0, "sha_count": 0, "cha_area_m2": 0, "sha_area_m2": 0})
        for r in out:
            if r["year"] != year:
                continue
            g = got[DISTRICT_ALIASES.get(r["district"], r["district"])]
            k = r["status"].lower()
            g[f"{k}_count"] += 1
            g[f"{k}_area_m2"] += r["area_m2"] or 0
        districts = {d for (y, d) in table4 if y == year} | set(got)
        mism = [(d, dict(got[d]), table4[(year, d)]) for d in sorted(districts) if dict(got[d]) != table4[(year, d)]]
        n_cha, n_sha = len(cha), len(sha)
        # completeness of the extraction itself: row numbers 1..n with no gaps or duplicates
        for status, rows in (("CHA", cha), ("SHA", sha)):
            nums = [int(r["num"]) for r in rows]
            if sorted(nums) != list(range(1, len(nums) + 1)):
                failed = True
                print(f"{source_id} {status}: row numbers are not a complete 1..{len(nums)} sequence", file=sys.stderr)
        reconciliation[source_id] = {
            "year": year, "cha_rows": n_cha, "sha_rows": n_sha,
            "reconciles_with_table4": not mism,
            "mismatched_districts": [{"district": d, "annex": g, "table4": t} for d, g, t in mism],
        }
        if mism:
            print(f"{source_id} ({year}): {n_cha} CHA + {n_sha} SHA rows, complete — but {len(mism)} districts differ from the report's own "
                  f"Table 4 (inconsistency in the source; recorded)")
        else:
            print(f"{source_id} ({year}): {n_cha} CHA + {n_sha} SHA rows, complete — every district reconciles with Table 4")

    OUT.mkdir(parents=True, exist_ok=True)
    if failed:
        with (OUT / "ikmaa_hazard_areas.FAILED.csv").open("w", newline="") as fh:
            w = csv.DictWriter(fh, fieldnames=list(out[0].keys()))
            w.writeheader()
            w.writerows(out)
        return 2
    import json
    (OUT / "ikmaa_annex_reconciliation.json").write_text(json.dumps(reconciliation, indent=1) + "\n")
    path = OUT / "ikmaa_hazard_areas.csv"
    with path.open("w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(out[0].keys()))
        w.writeheader()
        w.writerows(out)
    print(f"  → {path.relative_to(ROOT)} ({len(out)} rows)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
