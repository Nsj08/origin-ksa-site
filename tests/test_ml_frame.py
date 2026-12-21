import json

from ml.experiment import load_data, partitions, query_key
from eval.metrics import summarize


def row(text, source):
    return {"query": text, "expected_hs6": "841370", "lang": "ar", "source": source}


def test_held_out_queries_and_aliases_stay_outside_training():
    aliases = [row("مِضخة", "synonym"), row("valve", "synonym")]
    labels = [row("مضخة", "buyer"), row("VALVE", "seed"), row("other term", "seed")]
    folds, (training, reserved) = partitions(aliases, labels)
    assert reserved == [labels[0]]
    assert all(query_key(r["query"]) != query_key("مضخة") for r in training)
    for train, test in folds:
        assert {query_key(r["query"]) for r in train}.isdisjoint(query_key(r["query"]) for r in test)
    assert sum(len(test) for _, test in folds) == 2


def test_empty_evaluation_is_unknown():
    assert summarize([])["top1_accuracy"] is None


def test_classifier_uses_only_reviewed_six_digit_targets(tmp_path):
    (tmp_path / "src/data").mkdir(parents=True)
    (tmp_path / "src/data/synonyms.json").write_text(json.dumps([]))
    (tmp_path / "eval").mkdir()
    (tmp_path / "eval/queries.csv").write_text(
        "query,lang,expected_hs6,source,label_status,notes,expected_outcome\n"
        "actuator,en,,seed,reviewed,,clarify\n"
        "mechanical seal,en,,buyer,reviewed,,out_of_scope\n"
        "gate valve,en,848180,seed,reviewed,,ranked\n"
        "ball valve,en,848180,seed,unreviewed,,ranked\n"
    )
    _, reviewed = load_data(tmp_path)
    assert [row["query"] for row in reviewed] == ["gate valve"]
