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


def test_valve_maker_approvals_are_independent():
    profiles = json.loads((ROOT / "review/maker-profiles.json").read_text())
    with (ROOT / "review/approved/makers.csv").open() as file:
        rows = list(csv.DictReader(file))
    directory = {maker["id"]: maker for maker in project_directory(rows, profiles)}
    avk = directory["avk-saudi"]
    oms = directory["oms-saleri-saudia"]
    assert avk["groups"] == oms["groups"] == ["848180"]
    assert avk["city"] == {"en": "Jeddah", "ar": "جدة"}
    assert {kind["en"] for kind in avk["productTypes"]} == {"Gate valves", "Butterfly valves"}
    assert oms["city"] == {"en": "Dammam", "ar": "الدمام"}
    assert oms["productTypes"] == [{"en": "Industrial ball valves", "ar": "صمامات كروية صناعية"}]
    for maker in (avk, oms):
        expected = {key: value for key, value in directory.items() if key != maker["id"]}
        for change in ({"approved": ""}, {"approved": "Yes"}, {"claim_ar": "نطاق مختلف"},
                       {"source": "https://example.org/other-facility"}):
            edited = [dict(row, **change) if row["name"] == maker["name"]["en"] else row for row in rows]
            assert {record["id"]: record for record in project_directory(edited, profiles)} == expected


def test_source_checker_only_reports():
    rec = {"id": "example", "source": "https://example.org", "recheck": "2026-11-01"}
    assert not findings([rec], date(2026, 1, 1), lambda _: True)
    assert len(findings([rec], date(2026, 11, 1), lambda _: False)) == 1


def test_pending_structured_rows_produce_no_public_metadata():
    from prepare_maker_profiles import proposed_profiles
    assert proposed_profiles([{"approved": "", "notes": "private"}], []) == []
