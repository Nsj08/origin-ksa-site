"""Run explicitly with make owner-tests. These tests fail until Nawaf writes the model."""
from ml import core


def test_character_features():
    vocab = core.build_vocabulary(["pump"])
    assert all(gram in vocab for gram in ("pu", "um", "mp", "pum", "ump", "pump"))
    assert len(set(vocab.values())) == len(vocab)


def test_reuse_training_idf():
    vocab = {"pu": 0, "mp": 1}
    _, idf = core.tfidf_vectors(["pump", "pull"], vocab)
    vectors, second_idf = core.tfidf_vectors(["mp"], vocab, idf=idf)
    assert list(idf) == list(second_idf)
    assert len(vectors) == 1


def test_train_linear_model():
    assert core.train_classifier([[1, 0], [0, 1]], ["841370", "848180"]) is not None


def test_prediction_order():
    matrix = [[2, 0], [1, 0], [0, 2], [0, 1]]
    labels = ["841370", "841370", "848180", "848180"]
    model = core.train_classifier(matrix, labels)
    ranked = core.predict_ranked(model, matrix)
    assert [result[0] for result in ranked] == labels
