from ml.experiment import partitions, query_key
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
