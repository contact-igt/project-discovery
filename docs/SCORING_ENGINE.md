# Scoring engine

Deterministic and provisional (`SCORING_VERSION` in `content/scoring/config.ts`). **None of these numbers is
a validated measure, a norm-referenced score or a probability.**

## Profile measures

| Measure | Rule |
| --- | --- |
| Interest (forced choice) | `min(1, chosen / (chances + 1) × 1.5) × 100`; 1 of 1 → 75, 2 of 2 → 100 |
| Interest (direct rating) | Option rating, weighted double (supported; the first set has none) |
| Dominant interest | Strength ≥ 50 with at least one supporting answer, up to six |
| Aptitude | Difficulty-weighted share correct (1, 1.25, 1.5). Needs 2 answers per area, else `null`. Skips are not wrong |
| Willingness | Mean response index: direct 95 / 75 / 48 / 15; "pick one to learn" 90 for the pick only |
| Values | Like forced-choice interest, without the extra chance |
| Skill level | Demonstrated (2+ checks) else self-reported; never tried → none |
| Coverage | Answered evidence against targets, per domain |

## Compatibility index

| Component | Weight | How it is scored |
| --- | --- | --- |
| Interest | 30% | Career importance² × reliability, over explored interests |
| Aptitude | 20% | Importance-weighted smoothed score `(correct share × n + 0.5) / (n + 1)` |
| Willingness | 20% | Career learning areas; enjoyment or refusal of key skills adjusts it |
| Personality | 15% | Per dimension `0.35 + 0.65 × share matching preferred traits` |
| Existing skills | 5% | Known levels only; never tried is excluded |
| Academics | 5% | Favourite-subject overlap, minus challenging subjects; ×0.6 if stream differs |
| Values | 5% | Mean strength of values the career offers |

For each component the engine computes a score and a **coverage** (share of the career's needs with
evidence). Coverage under 0.15 → unknown. Otherwise
`adjusted = 0.5 + (score − 0.5) × min(1, coverage / 0.6)`, and the index is the weight-averaged adjusted
score over usable components.

**Evidence coverage** = Σ weight × coverage over all components. No index is shown below 0.40 overall or 0.30
interest coverage. Confidence: good ≥ 0.72, moderate ≥ 0.55, else limited.

## Selection

Top five by index, then coverage, requiring at least one matching dominant interest; at most three from one
industry. Suitability: strong ≥ 72, promising ≥ 60.

**Current readiness** is separate: existing technical skill levels (never tried counts as not started),
shown only when at least 30% of them are known.

## Limits of the 16-question set

Two aptitude areas can be scored, one skill is asked directly, and two situations cover working
preferences. Readiness is often "not enough evidence". One answer can move an index noticeably.
