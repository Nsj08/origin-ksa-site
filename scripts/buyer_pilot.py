"""Compute an owner-reviewable summary from private, consented buyer sessions."""
import argparse
import csv
from datetime import date, datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
from statistics import median
from tempfile import NamedTemporaryFile

ROOT = Path(__file__).resolve().parents[1]
TASKS = {"task1": "find_group", "task2": "check_evidence", "task3": "prepare_enquiry"}
OUTCOMES = ("success", "assisted", "blocked", "skipped")
SESSION_FIELDS = [
    "session_id", "business_id", "date", "version", "locale", "device", "consent", "share_aggregate",
    "task1", "task1_seconds", "task2", "task2_seconds", "task3", "task3_seconds", "notes",
]
FOLLOW_UP_FIELDS = ["session_id", "date", "consent", "share_aggregate", "used_in_enquiry"]


def check(condition, message):
    if not condition:
        raise ValueError(message)


def check_date(value, today):
    check(isinstance(value, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", value, re.ASCII), "Use a date in YYYY-MM-DD format.")
    check(date.fromisoformat(value) <= today, "A recorded date cannot be in the future.")


def check_version(value):
    check(isinstance(value, str) and re.fullmatch(r"[a-z0-9][a-z0-9-]{0,39}", value),
          "Use a short version label with lowercase letters, numbers or hyphens.")


def check_private_path(path):
    path = path.resolve()
    website_checkout = (ROOT / "astro.config.mjs").is_file() and (ROOT / "impact/pilot-summary.json").is_file()
    check(not any((parent / ".git").exists() or (website_checkout and parent == ROOT) for parent in (path, *path.parents)),
          "Keep private logs and candidate summaries outside Git working copies.")
    return path


def rows(path, fields):
    """Read one file or a folder of CSV exports. Row numbers identify fixable input errors."""
    path = check_private_path(path)
    files = sorted(path.glob("*.csv")) if path.is_dir() else [path]
    for number, file in enumerate(files, 1):
        check_private_path(file)
        with file.open(encoding="utf-8-sig", newline="") as stream:
            reader = csv.DictReader(stream, strict=True)
            check(reader.fieldnames == fields,
                  f"File {number}: unexpected CSV header. See the blank template and legacy migration instructions.")
            for row in reader:
                check(None not in row and None not in row.values(),
                      f"File {number}, row {reader.line_num}: wrong number of columns.")
                yield f"File {number}, row {reader.line_num}", row


def validate_common(row, today):
    check(re.fullmatch(r"T[0-9]{2,6}", row["session_id"]), "Use a session code such as T01.")
    check_date(row["date"], today)
    check(row["consent"] == "yes", "Exclude records without consent.")
    check(row["share_aggregate"] in ("yes", "no"), "Record permission for anonymous aggregate sharing as yes or no.")


def read_sessions(path, today):
    sessions = {}
    for location, row in rows(path, SESSION_FIELDS):
        try:
            validate_common(row, today)
            session_id = row["session_id"]
            check(session_id not in sessions, "Duplicate session ID. Check for repeated exports.")
            check(re.fullmatch(r"B[0-9]{2,6}", row["business_id"]), "Use a business code such as B01.")
            check_version(row["version"])
            check(row["locale"] in ("en", "ar"), "Locale must be en or ar.")
            check(row["device"] in ("phone", "tablet", "desktop"), "Device must be phone, tablet or desktop.")
            del row["notes"]
            for task in TASKS:
                check(row[task] in OUTCOMES, f"Unknown outcome for {task}.")
                seconds = row[f"{task}_seconds"]
                if seconds:
                    check(row[task] != "skipped", f"{task} was skipped and cannot have an elapsed time.")
                    check(re.fullmatch(r"[0-9]{1,5}", seconds) and 1 <= int(seconds) <= 86400,
                          f"{task} time must be 1 to 86400 whole seconds, or blank.")
            sessions[session_id] = row
        except ValueError as err:
            raise ValueError(f"{location}: {err}") from err
    return sessions


def read_follow_ups(path, sessions, today):
    replies = {}
    for location, row in rows(path, FOLLOW_UP_FIELDS):
        try:
            validate_common(row, today)
            check(row["used_in_enquiry"] in ("yes", "no"), "Record actual use as yes or no.")
            session = sessions.get(row["session_id"])
            check(session is not None, "Follow-up does not match a logged session.")
            check(row["date"] >= session["date"], "Follow-up date precedes the session.")
            key = session["business_id"], session["version"]
            check(key not in replies, "A business can contribute one follow-up per version.")
            replies[key] = row
        except ValueError as err:
            raise ValueError(f"{location}: {err}") from err
    return list(replies.values())


def summarize(session_path, version, today, follow_up_path=None):
    check_version(version)
    sessions = read_sessions(session_path, today)
    replies = read_follow_ups(follow_up_path, sessions, today) if follow_up_path else []
    eligible = {key: row for key, row in sessions.items()
                if row["version"] == version and row["share_aggregate"] == "yes"}
    if not eligible:
        return None
    sample = list(eligible.values())
    dates = [row["date"] for row in sample]
    tasks = {}
    for column, name in TASKS.items():
        counts = {outcome: sum(row[column] == outcome for row in sample) for outcome in OUTCOMES}
        times = [int(row[f"{column}_seconds"]) for row in sample
                 if row[column] == "success" and row[f"{column}_seconds"]]
        tasks[name] = {
            **counts, "attempted": len(sample) - counts["skipped"],
            "timed_successes": len(times), "median_seconds": median(times) if times else None,
        }
    shared_replies = [row for row in replies if row["session_id"] in eligible and row["share_aggregate"] == "yes"]
    return {
        "schema": 1, "version": version, "period": {"start": min(dates), "end": max(dates)},
        "sessions": len(sample), "businesses": len({row["business_id"] for row in sample}), "tasks": tasks,
        "follow_up": {
            "responses": len(shared_replies), "used": sum(row["used_in_enquiry"] == "yes" for row in shared_replies),
            "through": max(row["date"] for row in shared_replies),
        } if shared_replies else None,
    }


def fields_only(record, names):
    check(isinstance(record, dict) and set(record) == set(names), "Aggregate has missing or unexpected fields.")


def count(value):
    return type(value) is int and 0 <= value <= 2**53 - 1


def validate_public(summary, today):
    """Allow only the aggregate schema, and check its denominators before publication."""
    if summary is None:
        return
    fields_only(summary, ("schema", "version", "period", "sessions", "businesses", "tasks", "follow_up"))
    check(type(summary["schema"]) is int and summary["schema"] == 1, "Unknown aggregate schema.")
    check_version(summary["version"])
    sessions, businesses = summary["sessions"], summary["businesses"]
    check(count(sessions) and count(businesses) and 1 <= businesses <= sessions, "Inconsistent sample sizes.")
    period = summary["period"]
    fields_only(period, ("start", "end"))
    for day in period.values():
        check_date(day, today)
    check(period["start"] <= period["end"], "Reversed observation period.")
    fields_only(summary["tasks"], TASKS.values())
    for record in summary["tasks"].values():
        fields_only(record, (*OUTCOMES, "attempted", "timed_successes", "median_seconds"))
        check(all(count(record[field]) for field in (*OUTCOMES, "attempted", "timed_successes")),
              "Task counts must be non-negative whole numbers.")
        check(sum(record[field] for field in OUTCOMES) == sessions
              and record["attempted"] == sessions - record["skipped"], "Inconsistent task counts.")
        n, middle = record["timed_successes"], record["median_seconds"]
        check(n <= record["success"], "Timed successes exceed independent successes.")
        if n == 0:
            check(middle is None, "An empty timing cohort must have a null median.")
        else:
            check(type(middle) in (int, float) and 1 <= middle <= 86400 and float(middle * (1 if n % 2 else 2)).is_integer(),
                  "Invalid median of whole-second observations.")
    reply = summary["follow_up"]
    if reply is not None:
        fields_only(reply, ("responses", "used", "through"))
        check(count(reply["responses"]) and count(reply["used"]) and 1 <= reply["responses"] <= businesses
              and reply["used"] <= reply["responses"], "Inconsistent business follow-up totals.")
        check_date(reply["through"], today)
        check(reply["through"] >= period["start"], "Follow-ups cannot precede every session.")


def riyadh_today():
    return datetime.now(timezone(timedelta(hours=3))).date()


def check_public_inputs(root, today):
    for name, fields in (("user-tests.csv", SESSION_FIELDS), ("user-test-followups.csv", FOLLOW_UP_FIELDS)):
        with (root / "impact" / name).open(newline="", encoding="utf-8-sig") as stream:
            check(list(csv.reader(stream)) == [fields], "Keep public pilot CSV templates header-only.")
    validate_public(json.loads((root / "impact/pilot-summary.json").read_text()), today)


def save_candidate(path, content):
    path = check_private_path(path)
    check(path.suffix == ".json", "Use a .json filename for the private candidate.")
    temporary = None
    try:
        with NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as file:
            temporary = Path(file.name)
            file.write(content)
        os.replace(temporary, path)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sessions", type=Path, help="Private session CSV or directory of session CSVs")
    parser.add_argument("--version", required=True, help="Summarize one tested version, e.g. pilot-1")
    parser.add_argument("--follow-ups", type=Path, help="Optional private follow-up CSV or directory")
    parser.add_argument("--output", type=Path, help="Save the candidate JSON outside Git (default: print)")
    args = parser.parse_args()
    try:
        today = riyadh_today()
        result = summarize(args.sessions, args.version, today, args.follow_ups)
        validate_public(result, today)
        content = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
        if args.output:
            save_candidate(args.output, content)
        else:
            print(content, end="")
    except (ValueError, OSError, csv.Error) as err:
        parser.exit(2, f"Pilot data: {err}\n")


if __name__ == "__main__":
    main()
