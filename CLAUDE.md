# Working on CareerExplorer

## Commands
`pnpm dev` · `pnpm check` (lint, types, tests, build) · `pnpm test:e2e`

## Rules that must stay true
- `reference/` and `references/` hold the original PersonalityExplorer. Never edit them.
- Question signals and answer keys stay server-side. Send only `toPublicQuestion()` output to the browser.
- Compatibility scores come only from `modules/recommendations/engine.ts`, never from a model.
- Unknown evidence is `null`, never 0. A never-tried skill has no proficiency.
- No names or direct identifiers go to an AI provider (`ai/services/student.ts`). No answers in logs.
- Every student-specific read or write goes through `CareerExplorer.getSession` or `RoadmapService.get`.
- Recognise errors with `isAppError()`, not `instanceof` (Next.js bundles pages and routes separately).
- Learning links come only from `content/careers/resources.ts`.
- Career data and sources stay `provisional` until a person reviews them.

## Current scope (agreed 2026-11-28)
One mock AI provider and the first question set only. Do not add a live provider or adaptive batches unless asked.

## Where things are
Content (questions, careers, weights, roadmap wording): `src/content/`.
Contracts: `src/contracts/`. Bump `CONTRACT_VERSION` when a stored shape changes.
Engine: `src/modules/`. AI boundary: `src/ai/`. Storage: `src/repositories/`.

## Changing content
Content edits must not need component changes. After editing, run `pnpm test`: it validates questions,
career references and weights.
