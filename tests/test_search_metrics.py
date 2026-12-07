from eval.metrics import split_by, summarize


def test_rank_metrics_include_misses_empty_rows_and_source_splits():
    rows = [
        dict(expected_hs6="848180", ranked=["848180"], source="seed"),
        dict(expected_hs6="841370", ranked=["841320", "841370"], source="buyer"),
        dict(expected_hs6="841320", ranked=[], source="buyer"),
        dict(expected_hs6="848140", ranked=["848180"], source="buyer"),
    ]
    overall = summarize(rows)
    assert overall["top1_accuracy"] == .25
    assert overall["top3_accuracy"] == .5
    assert overall["mrr"] == .375
    assert overall["no_result_rate"] == .25
    assert split_by(rows, "source")["buyer"]["queries"] == 3
    assert summarize([])["top1_accuracy"] is None
