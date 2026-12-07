import pytest

from eval.metrics import check_reviewed_reference, search_metrics, split_by, summarize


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


def test_reviewed_guidance_has_its_own_denominator_and_requires_the_right_answer():
    base = dict(lang="en", source="seed", label_status="reviewed", expected_hs6="", ranked=[])
    rows = [
        dict(base, query="actuator", expected_outcome="clarify", actual_outcome="clarify"),
        dict(base, query="seal", expected_outcome="out_of_scope", actual_outcome="no_match"),
        dict(base, query="other", expected_outcome="clarify", actual_outcome="clarify", label_status="unreviewed"),
        dict(base, query="valve", expected_hs6="848180", expected_outcome="ranked",
             actual_outcome="ranked", ranked=["848180"]),
    ]
    scores = search_metrics(rows)
    assert scores["total_queries"] == 4 and scores["reviewed_labels"] == 3
    assert scores["overall"]["queries"] == 1 and scores["reviewed"]["top1_correct"] == 1
    assert scores["guidance"] == {"queries": 2, "correct": 1, "accuracy": .5}
    previous = dict(rows=rows, metrics=scores)
    check_reviewed_reference(previous, rows)
    for change in (dict(actual_outcome="no_match"), dict(ranked=["848190"])):
        with pytest.raises(ValueError, match="guidance regressed"):
            check_reviewed_reference(previous, [dict(rows[0], **change), *rows[1:]])
    with pytest.raises(ValueError, match="removed"):
        check_reviewed_reference(previous, rows[1:])
    with pytest.raises(ValueError, match="top-1 fell"):
        check_reviewed_reference(previous, [*rows[:3], dict(rows[3], ranked=[])])


def test_legacy_reviewed_group_remains_guarded():
    row = dict(query="valve", lang="en", source="seed", label_status="reviewed",
               expected_hs6="848180", ranked=["848180"])
    previous = dict(rows=[row], metrics={"reviewed": summarize([row])})
    check_reviewed_reference(previous, [dict(row, expected_outcome="ranked", actual_outcome="ranked")])
