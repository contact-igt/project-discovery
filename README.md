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
| Local file persistence | PostgreSQL / production hosting |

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
