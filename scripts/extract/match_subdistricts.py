#!/usr/bin/env python3
"""Assign every IKMAA hazardous-area record to an official COD-AB subdistrict (admin 3).

IKMAA reports KRG subdistricts and village names; the official boundary dataset (COD-AB)
uses federal subdistricts. Records are placed using the OCHA populated-places gazetteer
(2021, P-coded to COD-AB), always restricted to the COD-AB district(s) of the record's
map unit, in this order:

  1. village   — the record's locality name matches a gazetteer place (fuzzy, within district)
  2. majority  — other villages of the same IKMAA subdistrict matched; the most common
                 COD-AB subdistrict among them is used (share recorded)
  3. name      — the IKMAA subdistrict name matches a gazetteer place or a COD-AB subdistrict
  4. override  — a reviewed manual assignment (data/curated/crosswalk/subdistrict_overrides.csv)
     (or the map unit has only one COD-AB subdistrict)
  5. unplaced  — kept at district level only

Village points are used only to choose a subdistrict; they are never published.

Inputs:  data/extracted/ikmaa_hazard_areas.csv, data/raw/iraq-populated-places-2021.xlsx,
         data/raw/irq_admin_boundaries.geojson.zip, data/curated/crosswalk/*.csv
Outputs: data/extracted/ikmaa_hazard_areas_placed.csv, data/extracted/ikmaa_subdistrict_assignments.csv
"""

from __future__ import annotations

import csv
import difflib
import io
import json
import re
import sys
import unicodedata
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "lib"))
from xlsx import read_xlsx  # noqa: E402

THRESHOLD = 0.86


def key(name: str) -> str:
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z ]", " ", s)
    s = re.sub(r"\b(upper|lower|gawra|bchuk|center|centre|sarw|khwarw|village|qarya)\b", " ", s)
    s = s.replace(" ", "")
    for a, b in (("kh", "x"), ("gh", "g"), ("ou", "u"), ("oo", "u"), ("ee", "i"), ("aa", "a"), ("w", "u"), ("y", "i"), ("e", "a"), ("q", "k")):
        s = s.replace(a, b)
    return re.sub(r"(.)\1+", r"\1", s)


def variants(name: str) -> list[str]:
    out = {name}
    m = re.match(r"(.*?)\((.*?)\)", name)
    if m:
        out |= {m.group(1).strip(), m.group(2).strip()}
    out |= {p.strip() for p in re.split(r"[-–/]", name) if len(p.strip()) > 2}
    return [v for v in out if v]


def best_match(name: str, candidates: list[tuple[str, str]]):
    """candidates: (key, admin3). Returns (admin3, score) if a clear best match exists."""
    best = (None, 0.0, None)
    for v in variants(name):
        k = key(v)
        if len(k) < 3:
            continue
        for ck, a3 in candidates:
            r = 1.0 if ck == k else difflib.SequenceMatcher(None, k, ck).ratio()
            if r > best[1]:
                best = (a3, r, ck)
    return (best[0], round(best[1], 3)) if best[1] >= THRESHOLD else (None, round(best[1], 3))


def main() -> int:
    rows = list(csv.DictReader(open(ROOT / "data/extracted/ikmaa_hazard_areas.csv")))
    units = {r["map_unit_id"]: r["cod_ab_admin2_pcodes"].split("|") for r in csv.DictReader(open(ROOT / "data/curated/crosswalk/map_units.csv"))}
    ru_rows = list(csv.DictReader(open(ROOT / "data/curated/crosswalk/ikmaa_reporting_units.csv")))
    ru = {(r["ikmaa_directorate"], r["ikmaa_district"]): r["map_unit_id"] for r in ru_rows}
    # directorate labels change between reports (e.g. "Halabja", "Garmyan"); fall back to the district
    # name when it maps to a single map unit
    by_name = defaultdict(set)
    for r in ru_rows:
        by_name[r["ikmaa_district"]].add(r["map_unit_id"])
    def unit_for(directorate, district):
        if (directorate, district) in ru:
            return ru[(directorate, district)]
        units_ = by_name.get(district, set())
        return next(iter(units_)) if len(units_) == 1 else None
    aliases = {"Sulaymaniya": "Slemani", "Darbandihk an": "Darbandihkan"}

    gaz = read_xlsx(str(ROOT / "data/raw/iraq-populated-places-2021.xlsx"))["IRQ populated places master.shp"][1:]
    places_by_a2 = defaultdict(list)
    for p in gaz:
        for n in {p["PLACE_EN"], p["PLACE_ALT"]}:
            if n and re.search(r"[A-Za-z]", n):
                places_by_a2[p["ADM2_PCODE"]].append((key(n), p["ADM3_PCODE"]))

    z = zipfile.ZipFile(ROOT / "data/raw/irq_admin_boundaries.geojson.zip")
    a3 = json.load(io.TextIOWrapper(z.open("irq_admin3.geojson"), encoding="utf-8"))["features"]
    a3_by_a2 = defaultdict(list)
    a3_names = {}
    for f in a3:
        p = f["properties"]
        a3_by_a2[p["adm2_pcode"]].append((key(re.sub(r"^Markaz ", "", p["adm3_name"])), p["adm3_pcode"]))
        a3_names[p["adm3_pcode"]] = p["adm3_name"]

    overrides = {}
    ov_path = ROOT / "data/curated/crosswalk/subdistrict_overrides.csv"
    if ov_path.exists():
        for r in csv.DictReader(open(ov_path)):
            overrides[(r["ikmaa_district"], r["ikmaa_subdistrict"])] = (r["cod_ab_admin3_pcode"], r["reason"])

    # pass 1: villages
    for r in rows:
        r["district_canonical"] = aliases.get(r["district"], r["district"])
        unit = unit_for(r["directorate"], r["district_canonical"]) or unit_for(r["directorate"], r["district"])
        r["map_unit_id"] = unit or ""
        cands = [c for a2 in units.get(unit, []) for c in places_by_a2[a2]]
        a3pc, score = best_match(r["locality"], cands) if r["locality"] else (None, 0)
        r["admin3_pcode"], r["placement"], r["match_score"] = (a3pc, "village", score) if a3pc else ("", "", score)

    # pass 2: subdistrict majority / name / override
    by_sub = defaultdict(list)
    for r in rows:
        by_sub[(r["map_unit_id"], r["district_canonical"], r["subdistrict"])].append(r)
    assignments = []
    for (unit, district, sub), group in sorted(by_sub.items()):
        votes = Counter(r["admin3_pcode"] for r in group if r["placement"] == "village")
        n_matched = sum(votes.values())
        majority, share = (votes.most_common(1)[0][0], votes.most_common(1)[0][1] / n_matched) if n_matched else (None, 0)
        method, chosen, note = None, None, ""
        only = [a3pc for a2 in units.get(unit, []) for _, a3pc in a3_by_a2[a2]]
        if (district, sub) in overrides:
            chosen, note = overrides[(district, sub)]
            method = "override"
        elif len(only) == 1:
            chosen, method = only[0], "only-subdistrict"
        elif majority and n_matched >= 2 and share >= 0.6:
            chosen, method = majority, "majority"
        else:
            cands = [c for a2 in units.get(unit, []) for c in places_by_a2[a2] + a3_by_a2[a2]]
            nm, _ = best_match(sub, cands)
            if nm:
                chosen, method = nm, "name"
            elif majority:
                chosen, method, note = majority, "majority-weak", f"only {n_matched} village(s) matched"
        for r in group:
            if not r["placement"] and chosen:
                r["admin3_pcode"], r["placement"] = chosen, method
            elif not r["placement"]:
                r["placement"] = "unplaced"
        years = sorted({r["year"] for r in group})
        assignments.append({
            "map_unit_id": unit, "ikmaa_district": district, "ikmaa_subdistrict": sub,
            "records": len(group), "villages_matched": n_matched, "majority_share": round(share, 2),
            "cod_ab_admin3_pcode": chosen or "", "cod_ab_admin3_name": a3_names.get(chosen, ""), "method": method or "unplaced",
            "village_votes": "; ".join(f"{a3_names.get(k, k)}:{v}" for k, v in votes.most_common()), "years": "|".join(years), "note": note,
        })

    out = ROOT / "data/extracted"
    with open(out / "ikmaa_hazard_areas_placed.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()), lineterminator="\n")
        w.writeheader()
        w.writerows(rows)
    with open(out / "ikmaa_subdistrict_assignments.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(assignments[0].keys()), lineterminator="\n")
        w.writeheader()
        w.writerows(assignments)

    for year in ("2023", "2024", "2025"):
        yr = [r for r in rows if r["year"] == year]
        area = lambda rs: sum(int(r["area_m2"] or 0) for r in rs)
        c = Counter(r["placement"] for r in yr)
        print(f"{year}: {len(yr)} records — " + ", ".join(f"{k} {v}" for k, v in c.most_common())
              + f" · area placed {area([r for r in yr if r['placement'] != 'unplaced']) / max(area(yr), 1):.1%}")
    print(f"  → {len(assignments)} IKMAA subdistricts; methods: " + ", ".join(f"{k} {v}" for k, v in Counter(a['method'] for a in assignments).most_common()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
