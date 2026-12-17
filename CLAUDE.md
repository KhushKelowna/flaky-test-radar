@AGENTS.md

# Flaky Test Radar

A dashboard that collects CI test-run reports (JUnit XML, Playwright JSON) and flags flaky tests:
tests that both pass and fail on the same commit. It is also the system under test for the
author's AI-first QA portfolio, so testability matters as much as features.

## Source of truth

- Requirements live in `specs/`. Every requirement has an ID such as `REQ-INGEST-001`.
- Before building a feature, read its spec. If the spec is unclear or missing, update the spec
  first in the same PR and say so in the PR description. Never invent behaviour silently.
- Reference requirement IDs in test names, e.g. `it("REQ-SCORE-002: ignores tests with one run")`.

## Stack

- Next.js (App Router) + TypeScript, strict mode. Tailwind for styling.
- Postgres via Prisma 7 (`prisma/schema.prisma`, client generated to `src/generated/prisma`, not committed).
- Vitest for unit tests (`src/**/*.test.ts`) and integration tests (`src/**/*.integration.test.ts`,
  real Postgres, `TEST_DATABASE_URL`). Playwright end-to-end tests live in a separate repo.
- Node 22+.

## Commands

- `npm run dev` start the app
- `npm run lint` / `npm run typecheck` / `npm test` / `npm run test:integration` / `npm run build`
- `npm run db:migrate` after changing the schema; commit the generated migration.
- `npm run project:create -- "Name" slug` creates a project and prints its API token once.
- Run lint, typecheck and tests before every commit. CI runs all of them.
- Never merge with CI red or still running.

## Code rules

- Pure logic (parsing, scoring, formatting) goes in `src/lib/` with no framework imports, and
  every exported function there gets unit tests. Write the tests first for scoring logic.
- No `any`. Validate all external input (uploaded reports, query params) at the boundary.
- Every interactive element gets a stable `data-testid` in kebab-case, e.g. `data-testid="flaky-table"`.
  Automation depends on these, so never rename one without updating `specs/`.
- Server-only code (database, tokens) goes in `src/server/`. Keep request validation pure and
  unit-tested; keep database code thin and covered by integration tests.
- No hard-coded secrets. Configuration comes from environment variables listed in `.env.example`.

## Git workflow

- One milestone or feature per branch and PR. Small commits with Conventional Commit messages
  (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `ci:`).
- Keep the `Co-Authored-By: Claude` trailer on commits Claude wrote.
- PR descriptions list the requirement IDs covered and how the change was verified.

## Where Claude should ask instead of guessing

- Anything that changes the flaky-score formula in `specs/02-flaky-score.md`.
- New dependencies beyond the stack above.
- Anything that would make the repo expose real company data. Demo data must be synthetic.
