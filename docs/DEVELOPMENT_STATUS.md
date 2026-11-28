# Development status — 2026-11-28

## Agreed scope change
Requested during development: **a single AI provider with dummy calls**, and **only the first set of
questions**. The first set was set at 16 items (top of the 12–16 range) so that results have enough evidence.

## Done
- Unified assessment, six explorer modules, unified profile with traceable evidence
- Drafts, resume, skip, reset, idempotent and retry-safe submission, expiry, signed ownership
- 25 provisional careers, deterministic recommendations, six-phase roadmaps with saved milestones
- Landing, onboarding, assessment, results, catalogue, career, roadmap, report and privacy pages
- Mock AI provider with validation and fallback
- PostgreSQL storage for serverless hosting (added after the first Vercel deployment returned 500)

## Deferred
- Adaptive follow-up batches, iteration limits and generated question ids
- Live OpenAI provider (SDK not installed)
- Objective skill checks (supported by the engine; none in the first set)
- Tamil and other languages (contract allows only `en`)

## Known limitations
- Questions, scoring and career data are unreviewed. Not a psychometric instrument.
- Short set: only logical and numerical aptitude can be scored.
- "Pick one to learn" questions give no evidence for options not chosen.
- File storage is single machine only. Expired sessions are not purged from files or the database.
- No database migrations yet; tables are created on first use.
- Cookie identity: clearing cookies loses access; no accounts.
- No rate limiting. No Content-Security-Policy header yet.
- Learning links were checked for reachability on 2026-11-28 (one, Blender, refused the automated check).
  Content is not reviewed. Career source links are suggestions for review only.

## Required before production or real students
Guardian consent and age-appropriate notice; data protection review; retention and deletion; database
backups and migrations; real authentication; rate limiting and security headers; expert and pilot validation of
questions and scoring; verified career, eligibility and pathway data; accessibility audit.
