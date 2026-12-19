"""Read the owner's review ledgers. Only the literal 'yes' grants publication."""
import csv
import datetime
import json
import os
import re
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
FIELDS = "hs6 claim source evidence checked confidence approved name claim_ar name_ar document document_date page status".split()
ITEM_FIELDS = ("item_wording","item_lang")
NOTICE_FIELDS = ("effective_date","notice_wording")
NOTICE_CITATION = ("notice_source","notice_document","notice_page")
PUBLISHED_FIELDS = {
    "makers": ("name", "name_ar", "claim", "claim_ar", "source", "checked"),
    "lcgpa_matches": ("status", "claim", "claim_ar", "source", "document", "document_date", "page", "checked"),
}


def published_columns(name):
    return ("hs6", "approved", *PUBLISHED_FIELDS[name])


def ledger(name, folder=None):
    path = (folder or ROOT / "review") / (name + ".csv")
    published = False
    # A shortened CSV in the owner's review folder must never waive evidence validation.
    # Earlier release trees used the same full ledger format as the private project.
    if folder is None and not path.exists():
        pin = ROOT / "pipeline/release-pin.json"
        if pin.is_file() and json.loads(pin.read_text()).get("review_format") == "approved-v1":
            path = ROOT / "review/approved" / (name + ".csv")
            published = True
    columns = published_columns(name) if published else FIELDS
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        separate = name == "lcgpa_matches" and reader.fieldnames == [*columns, *ITEM_FIELDS, *NOTICE_FIELDS, *NOTICE_CITATION]
        notice_fields = separate or (name == "lcgpa_matches" and reader.fieldnames == [*columns, *ITEM_FIELDS, *NOTICE_FIELDS])
        extended = notice_fields or (name == "lcgpa_matches" and reader.fieldnames == [*columns, *ITEM_FIELDS])
        if not extended and reader.fieldnames != list(columns):
            raise ValueError(f"{path.name}: incorrect column names")
        rows = list(reader)
    for row in rows:
        if None in row or any(v is None for v in row.values()):
            raise ValueError(f"{path.name}: malformed row")
        if row["approved"] not in ("yes", "no", ""):
            raise ValueError(f"{path.name}: approval must be blank, no or yes")
        if published and row["approved"] != "yes":
            raise ValueError(f"{path.name}: public release rows must have owner approval")
        if not row["hs6"].isdigit() or len(row["hs6"]) != 6:
            raise ValueError(f"{path.name}: invalid product code")
        if not published and not 0 < len(row["evidence"].split()) < 15:
            raise ValueError(f"{path.name}: evidence must contain 1–14 words")
        if urlsplit(row["source"]).scheme != "https" or not urlsplit(row["source"]).hostname:
            raise ValueError(f"{path.name}: a secure source URL is required")
        datetime.date.fromisoformat(row["checked"])
        if name == "lcgpa_matches":
            host = urlsplit(row["source"]).hostname
            if not (host == "lcgpa.gov.sa" or host.endswith(".lcgpa.gov.sa")):
                raise ValueError("List evidence must come from LCGPA")
            if not row["document"] or not row["page"] or row["status"] not in ("listed", "not_found"):
                raise ValueError("List decisions require a document, page and result")
            edition = row["document_date"]
            # Some issuer workbooks specify only the edition’s year and month.
            datetime.date.fromisoformat(edition + "-01" if re.fullmatch(r"[0-9]{4}-[0-9]{2}", edition) else edition)
            if extended:
                if row["status"] == "listed" and (not row["item_wording"].strip() or row["item_lang"] not in ("ar","en")):
                    raise ValueError("Listed items require original item wording and its language")
                if row["status"] == "not_found" and any(row[k] for k in ITEM_FIELDS):
                    raise ValueError("An unmatched item cannot have an official quotation")
            if notice_fields and any(row[k] for k in NOTICE_FIELDS):
                if row["status"] != "listed" or not row["notice_wording"].strip():
                    raise ValueError("A dated notice requires an exact provision in the cited document")
                datetime.date.fromisoformat(row["effective_date"])
            if separate and any(row[k] for k in NOTICE_CITATION):
                notice_url = urlsplit(row["notice_source"])
                host = notice_url.hostname or ""
                if (notice_url.scheme != "https" or not (host == "lcgpa.gov.sa" or host.endswith(".lcgpa.gov.sa"))
                        or not row["notice_wording"] or not row["notice_document"] or not row["notice_page"]):
                    raise ValueError("A separate effective-date schedule needs an official source, document and page")
        elif not row["name"]:
            raise ValueError("Maker name missing")
        if not row["claim"] or not row["claim_ar"]:
            raise ValueError("Bilingual source description missing")
    if published:
        # Keep the same keys for build checks that consume both types of record.
        return [{key: row.get(key, "") for key in (*FIELDS, *(ITEM_FIELDS if extended else ()), *(NOTICE_FIELDS if notice_fields else ()), *(NOTICE_CITATION if separate else ()))} for row in rows]
    return rows


def project(products, makers, matches):
    indexed = {p["hs6"]: p for p in products}
    for p in products:
        p["makers"] = []
        p["lcgpa"] = {"approved": False, "status": "pending"}
    for row in makers + matches:
        if row["hs6"] not in indexed:
            raise ValueError("Review refers to an unknown product: " + row["hs6"])
    for row in makers:
        if row["approved"] == "yes":
            p = indexed[row["hs6"]]
            if any(m["name"] == row["name"] for m in p["makers"]):
                raise ValueError("Duplicate approved maker")
            p["makers"].append({k: row[k] for k in PUBLISHED_FIELDS["makers"]})
    for row in matches:
        if row["approved"] == "yes":
            p = indexed[row["hs6"]]
            item = {k: row[k] for k in PUBLISHED_FIELDS["lcgpa_matches"]}
            if row["status"] == "listed" and row.get("item_wording"):
                item.update({k: row[k] for k in ITEM_FIELDS})
                if row.get("notice_wording"):
                    item.update({k: row[k] for k in NOTICE_FIELDS})
                    if row.get("notice_source"):
                        item.update({k: row[k] for k in NOTICE_CITATION})
            decision = p["lcgpa"]
            if not decision["approved"]:
                p["lcgpa"] = {**item, "approved": True}
                if "item_wording" in item:
                    p["lcgpa"]["items"] = [item]
            elif "items" in decision and "item_wording" in item:
                key = lambda record: (record["source"], record["page"], record["item_wording"])
                if any(key(old) == key(item) for old in decision["items"]):
                    raise ValueError("Multiple copies of the same approved list item")
                decision["items"].append(item)
            else:
                raise ValueError("Multiple list decisions require distinct official items")
    return products


def main():
    makers, matches = ledger("makers"), ledger("lcgpa_matches")
    print(f"Awaiting owner: {sum(not r['approved'] for r in makers)} maker rows, "
          f"{sum(not r['approved'] for r in matches)} list rows.")
    if sys.argv[1:] == ["count"]:
        return
    if sys.argv[1:] != ["apply"]:
        raise SystemExit("Usage: review.py count | apply")
    path = ROOT / "src/data/products.json"
    original = json.loads(path.read_text())
    result = project(json.loads(path.read_text()), makers, matches)
    from maker_directory import write_directory
    write_directory(ROOT, makers)
    if original != result:
        with tempfile.NamedTemporaryFile("w", dir=path.parent, delete=False, encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
            f.write("\n")
        os.replace(f.name, path)


if __name__ == "__main__":
    main()
