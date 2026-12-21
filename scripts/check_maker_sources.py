"""Scheduled review reminder. Only read approved sources and maintain one GitHub issue."""
import argparse
import csv
import json
import os
from datetime import date
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from maker_directory import project_directory

ROOT = Path(__file__).resolve().parents[1]
TITLE = "Review approved maker sources"


def accessible(url):
    for method in ("HEAD", "GET"):
        try:
            with urlopen(Request(url, method=method, headers={"User-Agent": "OriginKSA-source-review"}), timeout=15) as response:
                return response.status < 400
        except (HTTPError, URLError, OSError):
            continue
    return False


def findings(records, today, check):
    messages = []
    for maker in records:
        reasons = []
        if date.fromisoformat(maker["recheck"]) <= today:
            reasons.append("scheduled review due")
        if not check(maker["source"]):
            reasons.append("source did not respond successfully")
        if reasons:
            messages.append(f"- {maker['id']}: {', '.join(reasons)}. {maker['source']}")
    return messages


def maintain_issue(messages):
    if not messages:
        return
    root = "https://api.github.com/repos/" + os.environ["GITHUB_REPOSITORY"]
    headers = {"Authorization": "Bearer " + os.environ["GITHUB_TOKEN"], "Accept": "application/vnd.github+json"}
    def request(path, data=None, method=None):
        body = json.dumps(data).encode() if data is not None else None
        with urlopen(Request(root + path, data=body, headers=headers, method=method), timeout=20) as response:
            return json.load(response)
    first = 1
    while True:
        issues = request(f"/issues?state=open&creator=github-actions%5Bbot%5D&per_page=100&page={first}")
        existing = next((issue for issue in issues if issue["title"] == TITLE and "pull_request" not in issue), None)
        if existing or len(issues) < 100:
            break
        first += 1
    body = "Please recheck the following published records. A failed request may be temporary.\n\n" + "\n".join(messages)
    if existing:
        if existing.get("body") != body:
            request("/issues/" + str(existing["number"]), {"body": body}, "PATCH")
    else:
        request("/issues", {"title": TITLE, "body": body}, "POST")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--notify", action="store_true")
    args = parser.parse_args()
    with (ROOT / "review/approved/makers.csv").open(encoding="utf-8-sig", newline="") as file:
        rows = list(csv.DictReader(file))
    makers = project_directory(rows, json.loads((ROOT / "review/maker-profiles.json").read_text()))
    messages = findings(makers, date.today(), accessible)
    print("\n".join(messages) or "No outstanding source checks.")
    if args.notify:
        maintain_issue(messages)
