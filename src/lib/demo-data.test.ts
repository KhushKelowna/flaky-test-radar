import { describe, expect, it } from "vitest";
import { computeFlakyScore } from "./flaky-score";
import { DEMO_TESTS, generateDemoRuns } from "./demo-data";

const NOW = new Date("2026-12-17T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

describe("generateDemoRuns", () => {
  const runs = generateDemoRuns(NOW);

  it("is deterministic for the same date", () => {
    expect(generateDemoRuns(NOW)).toEqual(runs);
  });

  it("REQ-GEN-002: only uses the synthetic test catalogue", () => {
    const names = new Set(DEMO_TESTS.map((t) => `${t.suite}/${t.name}`));
    for (const run of runs) for (const r of run.results) expect(names.has(`${r.suite}/${r.name}`)).toBe(true);
  });

  it("spreads runs over the last 30 days with unique run URLs", () => {
    const times = runs.map((r) => r.metadata.startedAt.getTime());
    expect(Math.min(...times)).toBeGreaterThanOrEqual(NOW.getTime() - 30 * DAY);
    expect(Math.max(...times)).toBeLessThanOrEqual(NOW.getTime());
    expect(new Set(runs.map((r) => r.metadata.runUrl)).size).toBe(runs.length);
    expect(new Set(times.map((t) => new Date(t).toISOString().slice(0, 10))).size).toBe(30);
  });

  it("re-runs some commits so flakiness can be scored (REQ-SCORE-010)", () => {
    const perCommit = new Map<string, number>();
    for (const run of runs) perCommit.set(run.metadata.commitSha, (perCommit.get(run.metadata.commitSha) ?? 0) + 1);
    expect([...perCommit.values()].some((count) => count >= 2)).toBe(true);
  });

  it("produces a spread of Flaky, Watch and Stable tests", () => {
    const scores = DEMO_TESTS.map((test) =>
      computeFlakyScore(
        runs.flatMap((run) =>
          run.results
            .filter((r) => r.suite === test.suite && r.name === test.name)
            .map((r) => ({ status: r.status, commitSha: run.metadata.commitSha, startedAt: run.metadata.startedAt })),
        ),
        NOW,
      ).score,
    );
    expect(scores.some((s) => s !== null && s >= 0.1)).toBe(true);
    expect(scores.some((s) => s === 0)).toBe(true);
  });

  it("only attaches failure messages to failed results", () => {
    for (const run of runs) {
      for (const r of run.results) expect(r.failureMessage === null).toBe(r.status !== "failed");
    }
  });
});
