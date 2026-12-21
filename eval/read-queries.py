"""Read and validate judgment rows without changing the owner's labels."""
import csv
import json
import re
import sys
from pathlib import Path

path = Path(__file__).with_name("queries.csv")
with path.open(encoding="utf-8", newline="") as stream:
    reader = csv.DictReader(stream)
    fields = ["query", "lang", "expected_hs6", "source", "label_status", "notes"]
    if reader.fieldnames not in (fields, fields + ["expected_outcome"]):
        sys.exit("Invalid query judgment columns")
    rows = list(reader)
seen = set()
for row in rows:
    outcome = row.setdefault("expected_outcome", "ranked")
    valid_target = (
        outcome == "ranked" and re.fullmatch("[0-9]{6}", row["expected_hs6"] or "")
        or outcome in ("clarify", "out_of_scope") and row["expected_hs6"] == ""
    )
    if (
        None in row or any(value is None for value in row.values()) or not row["query"].strip()
        or row["lang"] not in ("en", "ar") or not valid_target
        or row["source"] not in ("seed", "buyer") or row["label_status"] not in ("reviewed", "unreviewed")
    ):
        sys.exit("Invalid query judgment")
    key = row["query"], row["lang"], row["source"]
    if key in seen:
        sys.exit("Duplicate query judgment")
    seen.add(key)
print(json.dumps(rows, ensure_ascii=False))
