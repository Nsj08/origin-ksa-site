import csv
import json
from pathlib import Path
import sys
from datetime import date

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from maker_directory import project_directory
from check_maker_sources import findings


def test_public_fields_scope_and_revocation():
    profiles = json.loads((ROOT / "review/maker-profiles.json").read_text())
    with (ROOT / "review/approved/makers.csv").open() as file:
        published = list(csv.DictReader(file))
    directory = project_directory(published, profiles)
    for maker in directory:
        assert "evidence" not in maker and "notes" not in maker and "approved" not in maker
    assert project_directory([dict(row, approved="") for row in published], profiles) == []
    assert project_directory([dict(row, claim="different scope") for row in published], profiles) == []


def test_source_checker_only_reports():
    rec = {"id": "example", "source": "https://example.org", "recheck": "2026-11-01"}
    assert not findings([rec], date(2026, 1, 1), lambda _: True)
    assert len(findings([rec], date(2026, 11, 1), lambda _: False)) == 1


def test_pending_structured_rows_produce_no_public_metadata():
    from prepare_maker_profiles import proposed_profiles
    assert proposed_profiles([{"approved": "", "notes": "private"}], []) == []
