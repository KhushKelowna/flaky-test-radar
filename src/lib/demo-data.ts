/**
 * Synthetic demo data for the public dashboard (REQ-GEN-001, 002). Every name here is made up.
 * Deterministic: the same `now` always produces the same runs.
 */
import type { ParsedResult } from "./parsers/types";

export type DemoRun = {
  metadata: { commitSha: string; branch: string; runUrl: string; startedAt: Date };
  results: ParsedResult[];
};

type DemoTest = { suite: string; name: string; flakeRate: number; failure: string };

export const DEMO_TESTS: DemoTest[] = [
  { suite: "web/checkout", name: "applies discount code", flakeRate: 0.3, failure: 'Timeout 5000ms exceeded waiting for [data-testid="discount-total"]' },
  { suite: "web/checkout", name: "rejects expired code", flakeRate: 0, failure: "Expected 'Code expired' but got 'Invalid code'" },
  { suite: "web/dashboard", name: "loads chart after login", flakeRate: 0.15, failure: "Element is not attached to the DOM: svg[data-testid=chart]" },
  { suite: "web/search", name: "shows empty state", flakeRate: 0.05, failure: "Expected 0 results, received 1 (stale cache)" },
  { suite: "web/search", name: "filters by date range", flakeRate: 0, failure: "Date picker did not open" },
  { suite: "mobile/profile", name: "avatar updates on save", flakeRate: 0.2, failure: "Appium: element 'avatar-image' still loading after 10s" },
  { suite: "mobile/onboarding", name: "skips intro on second launch", flakeRate: 0.02, failure: "Intro screen visible on second launch" },
  { suite: "api/ingest", name: "rejects files over 10 MB", flakeRate: 0, failure: "Expected HTTP 413, received 500" },
  { suite: "api/ingest", name: "replaces a re-uploaded run", flakeRate: 0, failure: "Expected 1 run, found 2" },
  { suite: "api/auth", name: "refreshes an expired token", flakeRate: 0.1, failure: "ECONNRESET while calling /oauth/token" },
];

const DAY = 24 * 60 * 60 * 1000;
const DAYS = 30;

/** Small seeded PRNG (mulberry32), so demo data is reproducible. */
function prng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hex(random: () => number, length: number) {
  let out = "";
  for (let i = 0; i < length; i++) out += Math.floor(random() * 16).toString(16);
  return out;
}

export function generateDemoRuns(now: Date): DemoRun[] {
  const random = prng(Math.floor(now.getTime() / DAY));
  const runs: DemoRun[] = [];
  let runNumber = 1000;

  for (let day = DAYS - 1; day >= 0; day--) {
    const commitsToday = 1 + Math.floor(random() * 3);
    for (let c = 0; c < commitsToday; c++) {
      const commitSha = hex(random, 40);
      const branch = random() < 0.7 ? "main" : "feature/new-checkout";
      // Most commits run twice (a retry or re-run), which is what makes flakiness visible.
      const attempts = random() < 0.75 ? 2 : 1;
      for (let attempt = 0; attempt < attempts; attempt++) {
        runNumber++;
        // Keep every run inside the window: day 0 runs fall in the hours before `now`.
        const startedAt = new Date(now.getTime() - day * DAY - (c * 3 + attempt + 1) * 60 * 60 * 1000 * (day === 0 ? 0.5 : 1));
        runs.push({
          metadata: {
            commitSha,
            branch,
            runUrl: `https://github.com/example/demo-shop/actions/runs/${runNumber}`,
            startedAt,
          },
          results: DEMO_TESTS.map((test) => {
            const failed = random() < test.flakeRate;
            return {
              suite: test.suite,
              name: test.name,
              status: failed ? "failed" : "passed",
              durationMs: 200 + Math.floor(random() * 4000),
              failureMessage: failed ? test.failure : null,
            };
          }),
        });
      }
    }
  }
  return runs;
}
