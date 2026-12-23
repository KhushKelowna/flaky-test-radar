# Flaky Test Radar

[![CI](https://github.com/KhushKelowna/flaky-test-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/KhushKelowna/flaky-test-radar/actions/workflows/ci.yml)

Find the tests that lie to you. Flaky Test Radar collects test results from every CI run, scores
each test for flakiness, and shows the worst offenders first on a web dashboard and a mobile app.

It is part of a public **AI-first QA lab**: this app is the system under test, and companion
projects design its test cases, automate them and triage its failures with Claude Code.

**Live demo:** [flaky-test-radar.vercel.app/dashboard](https://flaky-test-radar.vercel.app/dashboard) (synthetic data, refreshed daily)

> Status: all 7 milestones done: web dashboard, CI upload action (the radar tracks its own CI), and an Expo mobile app.

![Dashboard with pass-rate trend and top flaky tests](docs/screenshots/dashboard.png) See the [roadmap](#roadmap).

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests (Vitest)
npm run lint && npm run typecheck && npm run build
```

Requires Node 22+ and Postgres 16. Copy `.env.example` to `.env`, then:

```bash
npm run db:migrate                                  # create tables
npm run project:create -- "My app" my-app           # prints an API token once
npm run test:integration                            # API tests against TEST_DATABASE_URL
```

## Deploying

The live demo runs on Vercel with a Neon Postgres database.

1. Create a Postgres database (Neon free tier works) and copy its connection string.
2. Import this repo in Vercel and set the `DATABASE_URL` environment variable. The `vercel-build`
   script runs `prisma migrate deploy` before `next build`, so the schema stays in sync.
3. Add the same value as a `DATABASE_URL` repository secret in GitHub, then run the
   **Refresh demo data** workflow. It re-seeds the synthetic `demo-shop` project daily.

## Uploading results from CI

### With the GitHub Action

Add a step after your tests. It runs even when tests failed, and a failed upload only warns
unless you set `fail-on-error: true`.

```yaml
- name: Run tests
  run: npx playwright test --reporter=json > results.json
- name: Upload to Flaky Test Radar
  if: always()
  uses: KhushKelowna/flaky-test-radar@main
  with:
    token: ${{ secrets.FLAKY_RADAR_TOKEN }}
    report: results.json # JUnit .xml or Playwright .json
    radar-url: https://<host> # defaults to the live demo
```

Commit, branch and run URL default to the PR head (or pushed commit), the source branch, and
the workflow run plus attempt, so a re-run counts as a separate run. See [action.yml](action.yml).

This repo dogfoods it: [CI](.github/workflows/ci.yml) uploads its own Vitest results to the
`flaky-test-radar` project on the live dashboard.

To register a project with a token you choose (for example a CI secret, so it is never printed):

```bash
FLAKY_RADAR_TOKEN=<32+ random characters> npm run project:register -- "My app" my-app
```

### With curl

```bash
curl -X POST "https://<host>/api/runs?commit=$GITHUB_SHA&branch=$GITHUB_REF_NAME&runUrl=$RUN_URL" \
  -H "Authorization: Bearer $FLAKY_RADAR_TOKEN" \
  -H "Content-Type: application/xml" \
  --data-binary @results/junit.xml
```

Use `Content-Type: application/json` for Playwright's JSON reporter. Uploading the same `runUrl`
again replaces the earlier results. Full contract: [specs/01-ingest.md](specs/01-ingest.md).

## Mobile app

[`mobile/`](mobile) is an Expo (SDK 58, Expo Router) app for iOS, Android and web. It lists the
flakiest tests per project, shows a test's score, result strip and latest failure, supports pull
to refresh, and shows the last loaded data with its time when offline. Interactive elements carry
the same IDs as the web's `data-testid`, ready for Appium.

<p>
  <img src="docs/screenshots/mobile-list.png" width="260" alt="Mobile app: flakiest tests for the demo shop">
  <img src="docs/screenshots/mobile-detail.png" width="260" alt="Mobile app: one test's score, result strip and latest failure">
</p>

```bash
cd mobile && npm install
npx expo start            # scan the QR code with Expo Go, or press w for web
npm test                  # Jest + React Native Testing Library
```

It reads the live demo by default. Point it at another radar with
`EXPO_PUBLIC_RADAR_URL=https://your-radar npx expo start`. The read API it uses:
`GET /api/projects`, `GET /api/projects/<slug>/tests`, `GET /api/tests/<id>`
([specs/04-mobile.md](specs/04-mobile.md)).

## Accessibility and speed

Every pull request is built next to its base, and both are measured: WCAG 2.2 A and AA rules in light
and dark mode, keyboard use, narrow screens, and Lighthouse timings. A change that adds a problem the
checks can detect, or slows a page down, fails the
[gate](https://github.com/KhushKelowna/a11y-perf-gates). Automated checks find only some
accessibility problems, so they do not replace testing with a keyboard and a screen reader.

## Pages

- **`/dashboard`**: pass rate per day for 30 days and the 10 flakiest tests. Project and branch
  filters live in the URL, so a filtered view can be shared as a link.
- **`/tests/<id>`**: the last 50 results (newest on the right, each linking to its CI run), the
  score breakdown and the latest failure message.

![Test detail with result history](docs/screenshots/test-detail.png)

Screenshots use synthetic data.

## How flakiness is scored

A test is flaky when it both passes and fails on the same commit. Only commits that ran the test
at least twice (retries or re-runs) can show this, so the score is:

```
score = weighted flipped commits / weighted commits with 2+ results   (last 30 days)
```

Commits whose latest run is in the last 7 days weigh double, so a fixed test drops off quickly. A
test needs 5 pass/fail results and at least one repeated commit to get a score. A test that fails
on one commit and passes on the next is a regression and fix, not flakiness. Scores of 10% or
more are labelled **Flaky**, 1 to 9% **Watch**, and 0% **Stable**. Implementation:
[`src/lib/flaky-score.ts`](src/lib/flaky-score.ts). Full rules:
[specs/02-flaky-score.md](specs/02-flaky-score.md).

## Roadmap

| # | Milestone | Requirements |
| --- | --- | --- |
| 1 | Scaffold, CLAUDE.md, specs and CI | REQ-GEN-003, REQ-SCORE-002/007/008 |
| 2 | Ingest API for JUnit XML and Playwright JSON | REQ-INGEST-001 to 006 |
| 3 | Flaky score algorithm, test-first | REQ-SCORE-001 to 006 |
| 4 | Dashboard: trends, top flaky tests, test history | REQ-DASH |
| 5 | Synthetic demo data and live deploy | REQ-GEN-001/002 |
| 6 | GitHub Action to upload results, dogfooded in this repo's CI | REQ-INGEST-007, 015 |
| 7 | Expo mobile companion app and read-only JSON API | REQ-MOB-001 to 008 |

## How this was built with Claude Code

**My role:** product idea, requirements, the flaky-score rules, review of every PR, and the
final say on what merges. **Claude's role:** drafting code, tests, specs and docs from those
requirements, working through [Claude Code](https://code.claude.com).

### Setup

- [`CLAUDE.md`](CLAUDE.md) holds the project rules Claude follows. The three that matter most:
  - **Specs are the source of truth.** Claude reads [`specs/`](specs) before building and updates
    the spec first when something is unclear, so behaviour is never invented silently.
  - **Requirement IDs in test names** (`REQ-SCORE-008: labels 10% and above as Flaky`), which
    gives traceability from requirement to test.
  - **A stable `data-testid` on every interactive element**, so the separate automation suite
    does not break on styling changes.
- Commits Claude wrote carry a `Co-Authored-By: Claude` trailer.

### Workflow

1. Write or update the spec for the milestone.
2. Plan the change in Claude Code's plan mode and review the plan.
3. Tests first for logic: `src/lib/score-label.test.ts` was committed before its implementation.
4. One PR per milestone with small Conventional Commits. CI must be green before merge.

### Where Claude got it wrong

A running log, filled in from PR reviews as the project grows.

| Milestone | What Claude got wrong | How it was caught |
| --- | --- | --- |
| 1 | The type check passed locally only because Next.js had already generated route types in `.next/`. On a clean CI runner it failed with `Cannot find name 'LayoutProps'`, and the PR was merged before CI finished. | CI on the PR and on `main`. Fixed by running `next typegen` before `tsc`. |
| 2 | The first JUnit parser tests assumed results come back in document order. The XML parser groups a suite's testcases before its nested suites, so two tests failed. | The tests written first. Tests now look results up by name, since order is not part of the spec. |
| 2 | `prisma init` silently added third-party agent skill files (`.agents/`, `.claude/skills/`, `.windsurf/`) and a vulnerable transitive dependency. | Reviewing `git status` and `npm audit` before committing. Removed the files and pinned a patched `effect` with an npm override. |
| 6 | The first local end-to-end run of the action failed with an empty token and `fetch failed`. The local Postgres cluster was down, and the error was hidden because the token was captured through a pipe. | Running the action against a local server before committing. Started Postgres and re-ran: upload, re-upload (replace), 401 warning and `fail-on-error` all behave as specified. |
| 7 | `create-expo-app` added a `.claude/settings.json` that switched on a Claude plugin, plus a LICENSE naming Expo as copyright holder. | Reviewing the scaffold before the first commit. Both removed; the repo's MIT licence applies. |
| 7 | The first component tests called `render()` synchronously. React Native Testing Library 14 made `render` and `fireEvent` async, so every query failed with "render has not been called". | The tests, run before the components were finished. Tests now `await` both. |

## License

[MIT](LICENSE)
