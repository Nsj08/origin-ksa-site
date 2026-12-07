"""Evaluate the owner-written classifier on reviewed judgments in a local checkout."""
import argparse
import csv
import hashlib
import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

from eval.metrics import summarize
from ml import core

ROOT = Path(__file__).resolve().parents[1]


def query_key(text):
    text = unicodedata.normalize("NFKC", text).casefold()
    text = re.sub(r"[\u064b-\u065f\u0670\u0640]", "", text).translate(str.maketrans("أإآٱىة", "اااايه"))
    return " ".join(re.findall(r"[^\W_]+", text, re.UNICODE))


def load_data(root):
    aliases = json.loads((root / "src/data/synonyms.json").read_text())
    terms = [{"query": term, "expected_hs6": row["hs6"], "lang": lang, "source": "synonym"}
             for row in aliases for lang in ("en", "ar") for term in row[lang]]
    with (root / "eval/queries.csv").open(newline="", encoding="utf-8-sig") as stream:
        reviewed = [row for row in csv.DictReader(stream)
                    if row["label_status"] == "reviewed" and row.get("expected_outcome", "ranked") == "ranked"]
    return terms, reviewed


def partitions(terms, reviewed, nfolds=5):
    """Keep buyer queries and normalized duplicates out of every fit."""
    buyers = [row for row in reviewed if row["source"] == "buyer"]
    held = {query_key(row["query"]) for row in buyers}
    seed = [row for row in reviewed if row["source"] != "buyer" and query_key(row["query"]) not in held]
    pool = [row for row in terms + seed if query_key(row["query"]) not in held]
    grouped = defaultdict(list)
    for row in seed:
        grouped[query_key(row["query"])].append(row)
    keys = sorted(grouped, key=lambda k: hashlib.sha256(k.encode()).digest())
    folds = []
    for idx in range(min(nfolds, len(keys))):
        test_keys = set(keys[idx::nfolds])
        folds.append(([row for row in pool if query_key(row["query"]) not in test_keys],
                      [row for k in sorted(test_keys) for row in grouped[k]]))
    return folds, (pool, buyers)


def rank(train, test):
    train_words = [query_key(row["query"]) for row in train]
    vocab = core.build_vocabulary(train_words)
    matrix, idf = core.tfidf_vectors(train_words, vocab)
    model = core.train_classifier(matrix, [row["expected_hs6"] for row in train])
    test_matrix, _ = core.tfidf_vectors([query_key(row["query"]) for row in test], vocab, idf=idf)
    ranks = core.predict_ranked(model, test_matrix)
    if len(ranks) != len(test):
        raise ValueError("The classifier must return one ranking per query.")
    for entry in ranks:
        if len(set(entry)) != len(entry) or any(not re.fullmatch(r"\d{6}", code) for code in entry):
            raise ValueError("Rankings must contain distinct HS6 codes.")
    return [dict(row, ranked=entry) for row, entry in zip(test, ranks)]


def compare(folds, baseline):
    model_rows, reference = [], []
    for train, test in folds:
        if not test:
            continue
        if not train:
            return None
        model_rows.extend(rank(train, test))
        for row in test:
            key = (row["query"], row["lang"], row["source"], row["expected_hs6"])
            if key not in baseline:
                raise ValueError("Re-run npm run eval:search against the current reviewed CSV first.")
            reference.append(dict(row, ranked=baseline[key]))
    return [summarize(reference), summarize(model_rows)] if model_rows else None


def report(root, reference):
    folds, held = partitions(*load_data(root))
    measured = json.loads(reference.read_text())["rows"]
    base = {(r["query"], r["lang"], r["source"], r["expected_hs6"]): r["ranked"] for r in measured}
    lines = ["# Query classification experiment", "", "| Evaluation | Method | Queries | Top 1 | Top 3 | MRR | No results |",
             "| --- | --- | ---: | ---: | ---: | ---: | ---: |"]
    for label, samples in [("Cross-validation", folds), ("Held-out buyers", [held])]:
        count = sum(len(test) for _, test in samples)
        reason = "No eligible reviewed queries" if not count else "Insufficient training data"
        try:
            scores = compare(samples, base)
        except NotImplementedError:
            reason, scores = "Owner implementation pending", None
        if scores is None:
            lines.append(f"| {label} | {reason} | {count} | — | — | — | — |")
        else:
            for name, score in zip(("Browser search", "Classifier"), scores):
                lines.append(f"| {label} | {name} | {count} | {score['top1_accuracy']:.3f} | "
                             f"{score['top3_accuracy']:.3f} | {score['mrr']:.3f} | {score['no_result_rate']:.3f} |")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--reference", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "ml/results.md")
    args = parser.parse_args()
    args.output.write_text(report(ROOT, args.reference))
