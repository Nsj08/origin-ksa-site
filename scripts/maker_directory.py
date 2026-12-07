"""Build the shareable directory from verified group claims and public descriptive fields."""
from datetime import date
import hashlib
import json
import re


def claim_key(row):
    return hashlib.sha256("\n".join(row[field] for field in ("name", "claim", "claim_ar", "source")).encode()).hexdigest()


def project_directory(rows, profiles):
    records = []
    ids = set()
    for profile in profiles:
        slug = profile["id"]
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug) or slug in ids:
            raise ValueError("Maker profiles require unique stable URL identifiers")
        ids.add(slug)
        published = [row for row in rows if row["approved"] == "yes" and claim_key(row) == profile["claimKey"]]
        if not published:
            continue
        row = published[0]
        date.fromisoformat(profile["recheck"])
        kinds = profile["productTypes"]
        if not all(item.get("en") and item.get("ar") for item in kinds):
            raise ValueError("A product type needs both language labels")
        records.append({
            "id": slug, "groups": sorted({item["hs6"] for item in published}),
            "name": {"en": row["name"], "ar": row["name_ar"] or row["name"]},
            "claim": {"en": row["claim"], "ar": row["claim_ar"]},
            "city": profile["city"], "zone": profile.get("zone"), "activity": profile["activity"],
            "productTypes": kinds, "source": row["source"], "checked": min(item["checked"] for item in published),
            "recheck": profile["recheck"],
        })
    return records


def write_directory(root, rows):
    profiles = json.loads((root / "review/maker-profiles.json").read_text())
    records = project_directory(rows, profiles)
    target = root / "src/data/makers.json"
    target.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n")
