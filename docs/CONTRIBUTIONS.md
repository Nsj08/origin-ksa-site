# Contributions

Nawaf Aljasser owns Origin KSA and decides what it publishes. He supplied the brief for these changes, set the rules for evidence review and chose the project contact address. The owner approves maker and Mandatory List entries in the review ledgers.

| Change | Owner input | AI-assisted work |
| --- | --- | --- |
| Housekeeping, December 2026 | Changelog and correction-route requirements, project email address, review and merge decisions | Reviewed dependency updates, updated the workflow and lockfiles, drafted and implemented bilingual changelog and contact copy, and added verification checks. |
| Package 1 (evaluation) | Supplied the 67 starter phrases. On 8 December, reviewed the desired buyer responses for “actuator” and “mechanical seal”. The other 65 await review. | Built the shared ranking evaluation, reference results, timing harness and regression check. |
| Package 2 (search) | Supplied buyer phrasing and the benchmark goals. | Implemented search matching, type filters, provenance and measured the new ranking. |
| Package 3 (research) | Reserved vocabulary, TF-IDF, classifier training and prediction for his own implementation. | Built the experiment loader, leakage checks, comparison report and owner exercises. |
| Package 4 (directory) | Previously approved the exact AVK claim; supplied leads for investigation. | Built the directory and export, researched company sources and prepared private evidence. |
| Package 5 (procurement) | Supplied a circular lead and retained approval of each exact match. | Checked issuing sources, recorded research limits and implemented item-specific evidence display. |
| Package 6 (buyer-tools) | Specified buyer tasks and the SAR conversion; must supply the form. | Built bilingual buyer tools, explicit sharing and conversion checks. |
| Package 7 (measurement) | Will configure analytics, conduct consented tests and enter observed results. | Built aggregate-only event instrumentation, source-linked metrics and the user-test protocol. |
| Package 8 (presentation) | Owns the About narrative and attribution of personal work. | Implemented search previews, structured data, accessible mobile navigation and copy layout. |
| Package 9 (documentation) | Sets priorities, reviews outputs and decides whether each package is merged. | Documented architecture, decision history, contributions and remaining owner tasks. |

For each change, record what the owner supplied or approved and what the tools produced. A pending owner decision belongs in `OWNER-TODO.md`.

## Decisions with a public record

| Question | What Nawaf decided | What another reader can check |
| --- | --- | --- |
| What evidence earns a Saudi maker entry? | Require a public source specific to a facility and its product. Approve the wording before publication. For AVK, he approved the Jeddah gate-valve and butterfly-valve claim. | The [approved entry](../review/approved/makers.csv) includes the exact claim, the manufacturer's source and the recorded check date. |
| Should every starter phrase lead to a customs group? | On 8 December he chose a clarifying question for “actuator” and a coverage explanation for a separately supplied mechanical seal. | The [judgments](../eval/queries.csv) identify the two reviewed rows. The [evaluation](../eval/results/2026-12-08-03-owner-review.json) records the expected and actual response for each. |
| What did the change in search accomplish? | Nawaf supplied the starter phrases. Codex implemented and tested the revised ranking. | The [baseline](../eval/results/2026-12-07-01-baseline.json) placed the expected group first for 39 of 67 provisional labels. The [revised ranking](../eval/results/2026-12-07-02-ranking.json) did so for 65 of the same 67. The tuning set also served as the test set. |

The [buyer protocol](user-test-script.md) defines how Nawaf can measure unassisted completion with consenting buyers. A new contribution entry should identify the actual task, the part Nawaf did, the assistance he used and the file or dated observation that supports the result. The [classifier exercises](../ml/core.py) remain his to implement.

## Small-business pilot

Nawaf asked for a way to demonstrate practical buyer outcomes and document his own decisions. Codex built the bilingual supplier enquiry sheets, moderator recorder, and summary calculation. Technical authorship of those implementations belongs to Codex. Running sessions, documenting observations, choosing the next change, and testing it with buyers are work for Nawaf to record when it happens.
