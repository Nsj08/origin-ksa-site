# Can a classifier improve product search?

Nawaf will write the four functions in `core.py`. Each function has a worked example. Run `make owner-tests` from the repository root to see which contracts still fail. The deliberately incomplete owner exercises run separately from the delivery checks.

The input is a buyer’s product phrase. The target is a six-digit customs group. Character sequences can capture spelling variants in either language. The experiment compares a linear classifier with the browser ranker on exactly the same queries. Both use the metric functions in `eval/metrics.py`.

Review the seed labels first. Add consenting buyers’ actual queries without contact or company details and mark their reviewed rows with source `buyer`. The loader reserves those rows for one final test. It removes normalized copies from synonyms and training judgments. In cross-validation each held-out spelling and its duplicates are also removed from that fold’s training set. Fit the vocabulary, IDF weights and classifier on the training fold only. Rare groups and terms absent from training can be missed.

After installing the project dependencies and restoring its pinned data, run `make report`. It writes `ml/results.md`. A missing score means that the required labels, inputs or owner code are still outstanding. Decide what improvement would matter to a buyer before looking at the held-out results. Record the threshold, sample sizes, per-language errors and baseline, including how often search already finds an answer. No model is active on the site. Only consider a small local fallback for empty results after a meaningful improvement on held-out buyer phrases.
