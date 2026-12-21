"""Synthetic rows exercise the pilot calculator. No fixture is published as a finding."""
import csv
from datetime import date
import json
from pathlib import Path

import pytest

from scripts import buyer_pilot as pilot

DAY = date(2026, 12, 8)


def session(session_id="T01", business_id="B01", **changes):
    record = {
        "session_id": session_id, "business_id": business_id, "date": "2026-12-02", "version": "pilot-1",
        "locale": "ar", "device": "phone", "consent": "yes", "share_aggregate": "yes",
        "task1": "success", "task1_seconds": "60", "task2": "assisted", "task2_seconds": "100",
        "task3": "skipped", "task3_seconds": "", "notes": "SYNTHETIC PRIVATE OBSERVATION",
    }
    return {**record, **changes}


def reply(session_id, **changes):
    return dict(dict(session_id=session_id, date="2026-12-07", consent="yes", share_aggregate="yes", used_in_enquiry="no"), **changes)


def write(path, records, fields=pilot.SESSION_FIELDS):
    with path.open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=fields)
        writer.writeheader()
        writer.writerows(records)
    return path


def test_separate_consent_cohorts_businesses_timing_and_reported_use(tmp_path):
    sessions = tmp_path / "sessions"
    sessions.mkdir()
    write(sessions / "1.csv", [session(), session("T02", "B02", date="2026-12-04", task1_seconds="81", task2="blocked")])
    write(sessions / "2.csv", [
        session("T03", task1_seconds="", task2="skipped", task2_seconds=""),
        session("T04", "B03", share_aggregate="no"), session("T05", "B04", version="pilot-2"),
    ])
    follow = write(tmp_path / "follow.csv", [
        reply("T01", used_in_enquiry="yes"), reply("T02", share_aggregate="no"),
        reply("T04", used_in_enquiry="yes"), reply("T05", used_in_enquiry="yes"),
    ], pilot.FOLLOW_UP_FIELDS)
    result = pilot.summarize(sessions, "pilot-1", DAY, follow)
    pilot.validate_public(result, DAY)
    assert (result["sessions"], result["businesses"]) == (3, 2)
    assert result["period"] == {"start": "2026-12-02", "end": "2026-12-04"}
    assert result["tasks"]["find_group"] == dict(success=3, assisted=0, blocked=0, skipped=0,
                                                 attempted=3, timed_successes=2, median_seconds=70.5)
    assert result["tasks"]["check_evidence"] == dict(success=0, assisted=1, blocked=1, skipped=1,
                                                     attempted=2, timed_successes=0, median_seconds=None)
    assert result["tasks"]["prepare_enquiry"]["attempted"] == 0
    assert result["follow_up"] == {"responses": 1, "used": 1, "through": "2026-12-07"}
    for private in ("T01", "B04", "OBSERVATION", "phone", '"ar"'):
        assert private not in json.dumps(result)
    assert pilot.summarize(sessions, "pilot-3", DAY, follow) is None
    assert pilot.summarize(sessions, "pilot-1", DAY)["follow_up"] is None


def test_no_sessions_vs_real_zero_workplace_use(tmp_path):
    path = write(tmp_path / "s.csv", [])
    assert pilot.summarize(path, "pilot-1", DAY) is None
    write(path, [session()])
    follow = write(tmp_path / "f.csv", [reply("T01")], pilot.FOLLOW_UP_FIELDS)
    assert pilot.summarize(path, "pilot-1", DAY, follow)["follow_up"]["used"] == 0


@pytest.mark.parametrize("changes", [
    {"consent":"no"}, {"share_aggregate":""}, {"date":"2026-12-09"}, {"date":"2026-02-30"},
    {"session_id":"Name"}, {"business_id":"Acme"}, {"version":"buyer@example.com"},
    {"locale":"english"}, {"device":"name"}, {"task2":"kinda"}, {"task1_seconds":"-1"},
    {"task1_seconds":"60.9"}, {"task2_seconds":"86401"}, {"task3_seconds":"19"},
])
def test_invalid_session_fails_before_export(tmp_path, changes):
    path = write(tmp_path / "s.csv", [session(**changes)])
    with pytest.raises(ValueError, match="row 2"):
        pilot.summarize(path, "pilot-1", DAY)


def test_duplicate_files_and_legacy_inputs_fail_closed(tmp_path):
    write(tmp_path / "a.csv", [session()])
    write(tmp_path / "b.csv", [session()])
    with pytest.raises(ValueError, match="Duplicate session"):
        pilot.summarize(tmp_path, "pilot-1", DAY)
    path = tmp_path / "legacy.csv"
    path.write_text("session_id,date,locale,device,task1,task1_seconds,task2,task2_seconds,task3,task3_seconds,notes\n")
    with pytest.raises(ValueError, match="legacy"):
        pilot.summarize(path, "pilot-1", DAY)


@pytest.mark.parametrize("replies", [
    [reply("T01"), reply("T02")], [reply("T03")], [reply("T01", date="2026-12-01")],
    [reply("T01", date="2026-12-09")], [reply("T01", consent="no")], [reply("T01", used_in_enquiry="unsure")],
])
def test_invalid_follow_ups_block_export(tmp_path, replies):
    sessions = write(tmp_path / "s.csv", [session(), session("T02")])
    follow = write(tmp_path / "f.csv", replies, pilot.FOLLOW_UP_FIELDS)
    with pytest.raises(ValueError):
        pilot.summarize(sessions, "pilot-1", DAY, follow)


def test_summary_allowlist_blocks_private_columns_and_inconsistent_denominators(tmp_path):
    result = pilot.summarize(write(tmp_path / "s.csv", [session()]), "pilot-1", DAY)
    for changes in ({"notes":"raw text"}, {"businesses":2}, {"sessions":True},
                    {"follow_up":{"responses":0,"used":0,"through":"2026-12-03"}}):
        with pytest.raises(ValueError):
            pilot.validate_public(dict(result, **changes), DAY)
    for changes in ({"attempted":2}, {"success":0}, {"timed_successes":0}, {"median_seconds":1.5}):
        tasks = result["tasks"].copy()
        tasks["find_group"] = dict(tasks["find_group"], **changes)
        with pytest.raises(ValueError):
            pilot.validate_public(dict(result, tasks=tasks), DAY)


def test_private_storage_and_public_template_boundaries(tmp_path):
    private = tmp_path / "private"
    private.mkdir()
    (private / ".git").mkdir()
    with pytest.raises(ValueError, match="outside Git"):
        pilot.summarize(write(private / "s.csv", [session()]), "pilot-1", DAY)
    with pytest.raises(ValueError, match="outside Git"):
        pilot.save_candidate(private / "candidate.json", "null\n")
    root = tmp_path / "checkout"
    (root / "impact").mkdir(parents=True)
    root.joinpath("impact/pilot-summary.json").write_text("null\n")
    write(root / "impact/user-test-followups.csv", [], pilot.FOLLOW_UP_FIELDS)
    write(root / "impact/user-tests.csv", [])
    pilot.check_public_inputs(root, DAY)
    write(root / "impact/user-tests.csv", [session()])
    with pytest.raises(ValueError, match="header-only"):
        pilot.check_public_inputs(root, DAY)
