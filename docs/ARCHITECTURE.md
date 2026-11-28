# Architecture

A single Next.js App Router application. Server components read data; small client components handle
onboarding, the assessment, charts and the roadmap checklist.

```
Browser ──> route handlers / server pages ──> CareerExplorer (orchestrator)
                                               ├─ exploration modules ─> UnifiedStudentProfile
                                               ├─ recommendation engine (deterministic)
                                               ├─ AI services ──> AIProvider (mock)
                                               └─ SessionRepository (files)
                                RoadmapService ─┴─ template generator, RoadmapRepository
```

## Layout

| Folder | Contents |
| --- | --- |
| `src/app` | Pages and API routes |
| `src/components` | UI (`ui/` holds shadcn-style primitives) |
| `src/contracts` | Zod schemas and types |
| `src/content` | Questions, vocabularies, careers, scoring config, roadmap wording |
| `src/modules` | Orchestrator, six explorers, recommendations, roadmaps, session operations |
| `src/ai` | Provider interface, mock provider, services, prompt, response schemas |
| `src/repositories` | Storage interfaces; file and memory implementations |
| `src/lib` | Server wiring, cookies, HTTP helpers, logging |

## Explorer modules

Personality, Interest, Skill, Aptitude, Learning, Academics and Career Values each implement
`ExplorerModule` (`build`, `coverage`, `contradictions`). They share one session, one answer list and one
question renderer; there are no separate questionnaires per module.

## Submission lifecycle

1. **Commit** (atomic): validate, append answers once, mark the batch `SUBMITTED`, take a lease.
2. **Analyse** (no lock held): profile, AI interpretation, recommendations, explanations.
3. **Complete** (atomic): store results only if the lease still matches.

- Same batch and answers again → stored result, no second AI call.
- Different answers for a committed batch → `409 ALREADY_SUBMITTED`.
- Concurrent duplicates → one processes; others wait (same process) or get a retryable `409 PROCESSING`.
- Failure → lease released; a retry reprocesses without appending answers.
- Draft saves require the current revision and do not change it.
- Reset creates a new batch id and increases the revision, which makes old roadmaps stale.

## Identity and security

- `ce_demo_owner`: random id plus HMAC, HttpOnly, SameSite=Lax (Secure on HTTPS). A session UUID alone
  grants nothing. This is a demo mechanism, not user authentication.
- `ce_latest_session`: convenience for career pages; ownership is still checked.
- Writes reject cross-origin requests; bodies are size-limited and validated with strict schemas.
- Logs carry event names, counts, codes and a hashed session id only.

## Persistence

`lib/server/storage.ts` chooses the store:

| Condition | Store | Secret |
| --- | --- | --- |
| `DATABASE_URL` or `POSTGRES_URL` set | `PostgresDocumentStore` (Drizzle, node-postgres) | `SESSION_SECRET` required |
| No database, own disk | `FileDocumentStore` | `SESSION_SECRET`, or generated in `DATA_DIR` |
| On Vercel with no database | None: `503 NOT_CONFIGURED` | – |

- **PostgreSQL:** one `jsonb` document per row, validated with the same Zod contracts. `update` runs in a
  transaction with `SELECT … FOR UPDATE`. Tables are created on first use under an advisory lock. There are no
  migrations yet: add them (for example with drizzle-kit) before changing columns.
- **Files:** temporary file, flush and rename; updates guarded by a mutex and a lock directory. For one machine.

Sessions expire after `SESSION_TTL_HOURS` (access is refused; rows and files are not purged automatically).

To test against a real server, set `TEST_DATABASE_URL`; otherwise tests use in-process PGlite.

## From the original PersonalityExplorer

| Original | Here |
| --- | --- |
| `Question`, `QuestionOption` | Extended with domain, type, source, version; Zod-validated |
| `SubmittedAnswer`, `AnswerRecord` | Kept (`iteration`, `question`, `selectedOption`), plus skip and batch id |
| `PersonalityObservation` | Kept fields; evidence is now structured and traceable |
| `PersonalityProfileData` | Extended into `UnifiedStudentProfile` |
| Session `Map` | `SessionRepository` with revisions and leases |
| `submitAnswers` (stores, then calls AI) | Commit / analyse / complete, idempotent |
| `validateAnswers` | Same checks, plus skips and committed-batch guards |
| `validateLLMResponse` | Strict Zod schemas, evidence verification, unsafe-claim filter |
| Direct OpenAI client | `AIProvider` interface (mock only) |
| System prompt | Rewritten as a versioned school-student prompt |
| 18 dimensions, adult questions | 12 school-relevant dimensions; relationships, worldview, emotions and identity removed |
| Adaptive iterations | Deferred (batches remain in the contract) |
