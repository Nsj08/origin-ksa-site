"""Search metrics shared by the site evaluation and the learning experiment."""
from collections import defaultdict
import json
import sys


def summarize(rows):
    """Summarize rows containing expected_hs6 and a ranked list of distinct HS6 codes."""
    count = len(rows)
    ranks = [
        row["ranked"].index(row["expected_hs6"]) + 1
        if row["expected_hs6"] in row["ranked"] else 0
        for row in rows
    ]
    top1 = ranks.count(1)
    top3 = sum(0 < rank <= 3 for rank in ranks)
    empty = sum(not row["ranked"] for row in rows)
    return {
        "queries": count,
        "top1_correct": top1,
        "top3_correct": top3,
        "no_results": empty,
        "top1_accuracy": round(top1 / count, 6) if count else None,
        "top3_accuracy": round(top3 / count, 6) if count else None,
        "mrr": round(sum(1 / rank for rank in ranks if rank) / count, 6) if count else None,
        "no_result_rate": round(empty / count, 6) if count else None,
    }


def split_by(rows, key):
    groups = defaultdict(list)
    for row in rows:
        groups[row[key]].append(row)
    return {value: summarize(groups[value]) for value in sorted(groups)}


def correct_guidance(row):
    return row["actual_outcome"] == row["expected_outcome"] and not row["ranked"]


def search_metrics(rows, historical=False):
    ranked = [row for row in rows if row.get("expected_outcome", "ranked") == "ranked"]
    scores = {
        "overall": summarize(ranked),
        "by_language": split_by(ranked, "lang"),
        "by_source": split_by(ranked, "source"),
        "reviewed": summarize([row for row in ranked if row["label_status"] == "reviewed"]),
    }
    if historical:
        return scores
    reviewed = [row for row in rows if row["label_status"] == "reviewed"]
    guidance = [row for row in reviewed if row["expected_outcome"] != "ranked"]
    correct = sum(correct_guidance(row) for row in guidance)
    scores.update(
        total_queries=len(rows),
        reviewed_labels=len(reviewed),
        guidance={
            "queries": len(guidance), "correct": correct,
            "accuracy": round(correct / len(guidance), 6) if guidance else None,
        },
    )
    return scores


def check_reviewed_reference(previous, rows):
    def identity(row):
        return row["query"], row["lang"], row["source"], row["expected_hs6"], row.get("expected_outcome", "ranked")

    current = {identity(row): row for row in rows if row["label_status"] == "reviewed"}
    reference = [row for row in previous["rows"] if row["label_status"] == "reviewed"]
    for row in reference:
        if identity(row) not in current:
            raise ValueError(f"Reviewed judgment changed or was removed: {row['query']}")
    products = [row for row in reference if row.get("expected_outcome", "ranked") == "ranked"]
    score = summarize([current[identity(row)] for row in products])["top1_correct"]
    if score < previous["metrics"]["reviewed"]["top1_correct"]:
        raise ValueError(f"Reviewed top-1 fell to {score}/{len(products)}.")
    guidance = [row for row in reference if row.get("expected_outcome", "ranked") != "ranked"]
    for row in guidance:
        if correct_guidance(row) and not correct_guidance(current[identity(row)]):
            raise ValueError(f"Reviewed guidance regressed for {row['query']} (expected {row['expected_outcome']}).")
    return f"Checked {len(products)} reviewed product labels and {len(guidance)} reviewed guidance labels."


if __name__ == "__main__":
    data = json.load(sys.stdin)
    if "--check" in sys.argv:
        print(check_reviewed_reference(data["previous"], data["rows"]))
    else:
        print(json.dumps(search_metrics(data, historical="--historical" in sys.argv)))
