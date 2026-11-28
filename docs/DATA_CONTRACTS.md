# Data contracts

All contracts are Zod schemas in `src/contracts/`, versioned by `CONTRACT_VERSION` (`1.0.0`).
Stored records are validated on read and write. When a stored shape changes, bump the version and either
migrate files in `DATA_DIR` or delete them (they hold only demo data).

| File | Main types |
| --- | --- |
| `question.ts` | `Question` (public), `QuestionDefinition` (server), `Signal`, `SubmittedAnswer`, `AnswerRecord` |
| `student.ts` | `StudentContext` |
| `profile.ts` | `UnifiedStudentProfile`, `Evidence` |
| `career.ts` | `CareerProfile`, `LearningResource` |
| `recommendation.ts` | `Recommendation`, `RecommendationSet` |
| `roadmap.ts` | `Roadmap`, `RoadmapPhase` |
| `session.ts` | `Session`, `Batch`, `SessionView`, submit request |

## Question

Public: `id, domain, dimension, type, question, options[A–D], source, required, version`.
Server only: `signals` (per option), `answerKey` (objective items), `grades`.

Signal kinds: `interest`, `riasec`, `trait`, `exposure`, `proficiency`, `enjoyment`, `willingness`,
`skill_willingness`, `learning_method`, `practice`, `study_time`, `constraint`, `academic_style`, `subject`,
`value`.

Skipping is a separate control: `{ selectedOptionId: null, skipped: true }`. Exposure questions also offer
"never tried". `source: "adaptive_ai"` is reserved and unused.

## Evidence and basis

Every derived item lists `{ questionId, optionId, domain, dimension, question, answer, basis }`, where
basis is `observed` (objective), `self_reported` or `ai_interpretation`.

## How to change content

No component changes are needed for any of these. Run `pnpm test` afterwards.

| Task | Edit |
| --- | --- |
| Update or add a question | `content/questionnaires/first-set.ts`, then add its id to `FIRST_SET_ORDER`. Update `tests/unit/content.test.ts` counts and the answer lists in `tests/fixtures` / `tests/e2e` |
| Add an aptitude question | `content/aptitude/first-set.ts` (second-person check of the key), then `FIRST_SET_ORDER` |
| Add an interest | `INTEREST_IDS` and `INTEREST_META` in `content/competencies/vocabulary.ts`, a link in `links.ts`, then reference it from questions and careers |
| Add a skill | Skill id lists and `SKILL_META` in `vocabulary.ts` |
| Change skill logic | `modules/skills/explorer.ts` |
| Add a personality trait | `TRAITS` in `vocabulary.ts` and `personality-guidance.ts` |
| Change the profile | `contracts/profile.ts`, the module that builds the section, `profile-builder.ts` (this one may need UI work) |
| Update careers | `content/careers/*.ts`; links in `resources.ts` |
| Change roadmap wording | `content/roadmaps/template.ts`; per-career steps in each career's `roadmapTemplate` |
| Change weights or thresholds | `content/scoring/config.ts`, and bump `SCORING_VERSION` |

Existing sessions keep a snapshot of the questions they were asked.
