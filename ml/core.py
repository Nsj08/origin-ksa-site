"""Nawaf implements these four functions before reporting any classifier results."""


def build_vocabulary(texts):
    """Assign columns to character 2–4 grams in the training texts only.

    Example: 'pump' contains 'pu', 'um', 'mp', 'pum', 'ump' and 'pump'.
    Return a mapping from gram to integer column, using a repeatable ordering.
    """
    raise NotImplementedError("Owner task: build the character vocabulary")


def tfidf_vectors(texts, vocabulary, *, idf=None):
    """Return (vectors, fitted_idf). Fit IDF on training texts only when idf is None.

    Example: fit on ['ball valve', 'gate valve']; transform ['valve'] with the
    returned IDF. The second call must preserve the first call's column weights.
    """
    raise NotImplementedError("Owner task: fit and transform TF-IDF vectors")


def train_classifier(vectors, labels):
    """Fit a linear classifier and return the fitted model.

    Example: [[1, 0], [0, 1]] with labels ['848180', '841370'] trains one
    decision for valves and another for centrifugal pumps. Use a fixed seed.
    """
    raise NotImplementedError("Owner task: train the linear classifier")


def predict_ranked(model, vectors):
    """Return one list of distinct six-digit groups per input, best score first.

    Example: the result for a single valve query could be [['848180', '848130']].
    Use a repeatable rule for tied scores.
    """
    raise NotImplementedError("Owner task: predict ranked groups")
