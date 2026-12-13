"""Promote reviewed annex extractions from data/extracted/ to data/curated/.

Run after art7_ikmaa_annexes.py and match_subdistricts.py, once the outputs have been reviewed.
IKMAA hazard IDs are dropped here: they have no public use and could help someone target a
specific site, so they never reach the curated data, the release, the API or the site.
"""

import csv
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EXTRACTED = ROOT / "data/extracted"
CURATED = ROOT / "data/curated"

COLUMNS = [
    "source_id", "year", "status", "row_no", "directorate", "district", "district_canonical", "subdistrict",
    "locality", "hazard_name", "area_m2", "pdf_page", "map_unit_id", "admin3_pcode", "placement", "match_score",
]


def main() -> int:
    rows = list(csv.DictReader(open(EXTRACTED / "ikmaa_hazard_areas_placed.csv", newline="")))
    if not rows:
        print("no placed rows — run match_subdistricts.py first", file=sys.stderr)
        return 1
    with open(CURATED / "contamination/ikmaa_hazard_areas.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=COLUMNS, extrasaction="ignore", lineterminator="\n")
        w.writeheader()
        w.writerows(rows)
    shutil.copyfile(EXTRACTED / "ikmaa_subdistrict_assignments.csv", CURATED / "crosswalk/ikmaa_subdistrict_assignments.csv")
    shutil.copyfile(EXTRACTED / "ikmaa_annex_reconciliation.json", CURATED / "contamination/ikmaa_annex_reconciliation.json")
    print(f"curated {len(rows)} hazard-area records (hazard IDs dropped)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
