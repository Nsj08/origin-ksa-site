"""Prepare the public metadata for an owner-approved entry in the private directory."""
import argparse
import csv
from datetime import date
import json
from pathlib import Path
from urllib.parse import urlsplit

from maker_directory import claim_key

ACTIVITIES = {"manufactures": "manufactures", "machines and assembles": "machines-assembles",
              "assembles and tests": "assembles-tests", "service only": "service"}


def types(text):
    return [word.strip() for word in text.split("|") if word.strip()]


def proposed_profiles(leads, decisions):
    result = []
    for lead in leads:
        if lead["approved"] != "yes":
            continue
        groups = set(types(lead["proposed_hs6"]))
        matching = [r for r in decisions if r["approved"] == "yes" and r["name"] == lead["name_en"]
                    and r["source"] == lead["source_url"] and r["hs6"] in groups]
        if not groups or {r["hs6"] for r in matching} != groups or len({claim_key(r) for r in matching}) != 1:
            raise ValueError("Each proposed group needs the owner's matching bilingual claim: " + lead["id"])
        if (not 0 < len(lead["source_quote"].split()) <= 14 or urlsplit(lead["source_url"]).scheme != "https"
                or date.fromisoformat(lead["recheck"]) <= date.fromisoformat(lead["checked"])):
            raise ValueError("Check source quotation, URL and review date: " + lead["id"])
        en, ar = types(lead["product_types"]), types(lead.get("product_types_ar", ""))
        if not en or len(en) != len(ar) or lead["activity"] not in ACTIVITIES or not (lead["city"] and lead.get("city_ar")):
            raise ValueError("Check facility activity and bilingual city and type labels: " + lead["id"])
        if bool(lead["zone"]) != bool(lead.get("zone_ar")):
            raise ValueError("Enter both zone labels or leave both empty: " + lead["id"])
        result.append({"id":lead["id"], "claimKey":claim_key(matching[0]),
                       "city":{"en":lead["city"],"ar":lead["city_ar"]},
                       "zone":{"en":lead["zone"],"ar":lead["zone_ar"]} if lead["zone"] else None,
                       "activity":ACTIVITIES[lead["activity"]],"productTypes":[{"en":e,"ar":a} for e,a in zip(en,ar)],
                       "recheck":lead["recheck"]})
    return result


def read(path):
    with path.open(encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lead_sheet", type=Path)
    parser.add_argument("owner_decisions", type=Path)
    args = parser.parse_args()
    print(json.dumps(proposed_profiles(read(args.lead_sheet), read(args.owner_decisions)), ensure_ascii=False, indent=2))
