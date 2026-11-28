# AI integration

This build has **one dummy provider** (`MockAIProvider`). It makes no network calls and needs no key.

## Where AI is used

| Call | Service | May change | May not change |
| --- | --- | --- | --- |
| `analyzeProfile` | `StudentProfileAnalysisService` | Summary and labelled interpretations | Evidence-derived profile, aptitude |
| `explainCareers` | `CareerExplanationService` | Wording of reasons | Which careers appear, any score |
| `generateRoadmap` | `RoadmapGenerationService` | Phase text, choice among approved resource ids | Phase order, titles, links |

With a simulated provider the UI says so, rule-written reasons are kept and roadmaps are labelled `template`.

## Safeguards (apply to any provider)

`guardedCall` enforces a time limit, bounded retries, a strict schema and a filter for guarantees,
success probabilities, salaries and URLs. Cited evidence must match a real answer. Aptitude items are never
sent. Requests carry class, board, stream and subjects, never the demo name or ids.
`AI_FAILURE_MODE=fallback` finishes with rule-based output; `error` returns a retryable 503.

## Versioned prompt

`ai/prompts/career-explorer.v1.ts`. Change the prompt by adding a new version file and updating
`PROMPT_VERSION`.

## Adding a live provider (for example OpenAI)

1. `pnpm add openai`. Create `ai/providers/openai-provider.ts` implementing `AIProvider`, with
   `simulated = false`. Create the client only inside this class.
2. Use structured outputs built from the schemas in `ai/schemas/index.ts`, pass `options.signal`, and set the
   SDK's own `maxRetries` to 0. Use a low temperature for analysis and make it configurable.
3. In `lib/server/env.ts` accept `AI_PROVIDER=openai`, `OPENAI_API_KEY`, `OPENAI_MODEL` (the original used
   `gpt-4.1`). Select the provider in `lib/server/container.ts`.
4. Widen `aiInterpretation.source` in `contracts/profile.ts`, pass the provider name through
   `profile-analysis.service.ts`, and update the demo-mode wording on the results and privacy pages.
5. Review data protection and consent before sending any real student's answers.

Keep keys in `.env.local`; never expose them with a `NEXT_PUBLIC_` prefix.

## Adaptive questions (deferred)

When wanted: add a question-generation method to `AIProvider`, a service that validates count, ids,
allowed dimensions, duplicates and answer-option signals, append new batches through the session
operations, and enforce limits (planned: 12 initial, 4 per batch, 5 iterations, 32 total). AI-written
aptitude questions must not be scored.
