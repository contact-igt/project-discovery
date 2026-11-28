# CareerExplorer

An exploratory career discovery and roadmap prototype for school students in Classes 9–12.
**It is not a validated psychometric assessment.** Use synthetic student profiles only.

Journey: landing → onboarding → assessment → results → careers → roadmap → printable report.

## Scope of this build

| Included | Not included yet |
| --- | --- |
| One question set of 16 items across all seven domains | Adaptive follow-up question batches |
| One **dummy (mock) AI provider**: no key, network or cost | A live OpenAI provider |
| Deterministic scoring, 25 provisional careers, template roadmaps | Expert-reviewed questions and career data |
| Local files, or PostgreSQL when `DATABASE_URL` is set | Production hardening |

## Set up

Requires Node.js 22.12+ and pnpm 9.

```bash
pnpm install
```

```bash
pnpm dev
```

Open http://localhost:3000. No configuration is needed. To change defaults, copy `.env.example` to `.env.local`.

### Mock mode and live AI

`AI_PROVIDER=mock` is the default and the only accepted value. The mock provider builds its responses from the
student's actual answers. To add a live model later, see [docs/AI_INTEGRATION.md](docs/AI_INTEGRATION.md).

### Production-style run

```bash
pnpm build
```

```bash
pnpm start
```

Local file storage (`DATA_DIR`) is **not** suitable for serverless or multi-machine deployments.

## Deploy to Vercel

Vercel's disk is read-only, so a PostgreSQL database is required.

1. In the Vercel project, open **Storage** and add a Postgres database (for example Neon). Connecting it to the
   project sets `DATABASE_URL` (or `POSTGRES_URL`). Use the pooled connection string if you set it by hand.
2. In **Settings → Environment Variables**, add `SESSION_SECRET` with a random value of 32 or more characters.
   Generate one with `openssl rand -hex 32`.
3. Redeploy. Environment changes apply only to new deployments.

The tables (`career_explorer_sessions`, `career_explorer_roadmaps`) are created on first use.
If setup is incomplete, the API answers `503 NOT_CONFIGURED` and names the missing setting.

A public deployment is still a prototype: use synthetic students only.

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm test` | Unit and integration tests (Vitest) |
| `pnpm lint` / `pnpm typecheck` | ESLint, strict TypeScript |
| `pnpm check` | Lint, types, tests and production build |
| `pnpm test:e2e` | Playwright, desktop and mobile. First run needs `pnpm exec playwright install chromium` |

## Routes

`/` · `/onboarding` · `/assessment/[sessionId]` · `/results/[sessionId]` · `/careers` · `/careers/[slug]` ·
`/roadmap/[sessionId]/[careerId]` · `/report/[sessionId]` · `/privacy`

## API

| Method and path | Purpose | Owner cookie |
| --- | --- | --- |
| `POST /api/assessment/start` | Create a session, set the cookie | – |
| `GET /api/assessment/[sessionId]` | Resume | yes |
| `POST /api/assessment/[sessionId]/answers` | `mode: "draft"` or `"submit"` | yes |
| `POST /api/assessment/[sessionId]/reset` | Start over | yes |
| `GET /api/assessment/[sessionId]/profile` | Unified profile (completed only) | yes |
| `GET /api/assessment/[sessionId]/recommendations` | Recommendations (completed only) | yes |
| `GET /api/careers`, `GET /api/careers/[careerId]` | Catalogue | – |
| `POST /api/roadmaps/generate` | Create or return a roadmap | yes |
| `GET /api/roadmaps/[roadmapId]` | Read a roadmap | yes |
| `PATCH /api/roadmaps/[roadmapId]/progress` | Tick a milestone | yes |

Errors are `{ "error": { "code", "message", "retryable" } }`.

## Documentation

[Architecture](docs/ARCHITECTURE.md) · [Data contracts](docs/DATA_CONTRACTS.md) ·
[AI integration](docs/AI_INTEGRATION.md) · [Scoring](docs/SCORING_ENGINE.md) ·
[Status](docs/DEVELOPMENT_STATUS.md) · [Contributor notes](CLAUDE.md)
