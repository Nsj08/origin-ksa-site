# From source to buyer

Origin KSA builds static HTML in English and Arabic. Each product page is keyed by a six-digit customs group. A group can have reported imports, a manufacturer claim, a Mandatory List decision, or any combination of the three.

```mermaid
flowchart TD
    A[UN Comtrade and product definitions] --> B[Normalize trade figures and verify release fingerprints]
    C[Company pages and LCGPA documents] --> D[Private ledgers and owner review]
    D -->|Approved public fields| E[Group decisions and maker profiles]
    B --> F[Static bilingual build]
    E --> F
    E --> G[Search index and maker downloads]
    H[Synonyms and buyer terms] --> G
    G --> I[In-browser product search]
    H --> J[Shared ranking evaluation]
    K[Reviewed queries and held-out buyers] --> J
    K --> L[Offline classifier experiment]
    J --> F
    M[Dated owner metrics and corrections] --> F
    Q[Private session exports and follow-ups] --> R[Consent checks and aggregate calculation]
    R -->|Owner reviews figures| S[Aggregate pilot summary]
    S --> F
    F --> N[Pages, indicators CSV and supplier sheets]
    I --> N
    N -->|Explicit visitor action| O[Optional feedback form or share destination]
    N -->|With owner account configured| P[Aggregate counter]
```

**Trade.** `pipeline/` normalizes the source values. The release fingerprints reject unexpected revisions before rebuilding the public data. A USD amount, its SAR conversion and a modeled scenario have different meanings. Each page retains the observation year and original trade link.

**Claims.** Private reviewers retain the short quotation and notes. The public release contains an allowlist of fields. Only a literal owner approval publishes a decision. A scheduled source check can open an issue for rechecking. New public wording needs a new review.

**Search and measurement.** The site downloads a static search index and ranks locally. `eval/` runs the shared code. `ml/` uses the same metrics offline, with the owner’s four core functions reserved. The Impact page reads build evidence and dated owner-reported figures. Optional feedback and analytics have separate controls.

**Review.** Each pull request builds and checks a preview. The artifact contains compiled public files only. The existing main-branch deployment is outside this review workflow.

The model reference on a supplier sheet is held in the current page. The offline moderator recorder lives under `tools/buyer-pilot/`, outside the public build. The summary calculator reads private CSVs outside the repository. The build accepts only header-only session templates and an aggregate matching the pilot schema. Initially there is no published pilot summary.
