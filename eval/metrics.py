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


if __name__ == "__main__":
    rows = json.load(sys.stdin)
    print(json.dumps({
        "overall": summarize(rows),
        "by_language": split_by(rows, "lang"),
        "by_source": split_by(rows, "source"),
        "reviewed": summarize([row for row in rows if row["label_status"] == "reviewed"]),
    }))
