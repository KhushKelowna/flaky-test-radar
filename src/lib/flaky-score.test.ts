import { describe, expect, it } from "vitest";
import { computeFlakyScore, type ScoreResult } from "./flaky-score";

const NOW = new Date("2026-12-17T12:00:00Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);

function r(commitSha: string, status: ScoreResult["status"], age = 1): ScoreResult {
  return { commitSha, status, startedAt: daysAgo(age) };
}

describe("computeFlakyScore", () => {
  it("REQ-SCORE-004, 005: scores the share of repeated commits that flipped", () => {
    const results = [
      r("a", "passed"), r("a", "failed"), // flipped
      r("b", "passed"), r("b", "passed"), // stable
      r("c", "failed"), r("c", "failed"), // consistently failing, not a flip
      r("d", "passed"), r("d", "passed"), // stable
    ];
    expect(computeFlakyScore(results, NOW)).toMatchObject({
      score: 0.25,
      countedResults: 8,
      repeatedCommits: 4,
      flippedCommits: 1,
    });
  });

  it("REQ-SCORE-001: ignores skipped results", () => {
    const results = [r("a", "passed"), r("a", "skipped"), r("b", "passed"), r("b", "skipped"), r("c", "passed")];
    expect(computeFlakyScore(results, NOW)).toMatchObject({ score: null, countedResults: 3 });
  });

  it("REQ-SCORE-002: returns null below 5 counted results", () => {
    const results = [r("a", "passed"), r("a", "failed"), r("b", "passed"), r("b", "failed")];
    expect(computeFlakyScore(results, NOW).score).toBeNull();
  });

  it("REQ-SCORE-002: scores at exactly 5 counted results", () => {
    const results = [r("a", "passed"), r("a", "failed"), r("b", "passed"), r("b", "passed"), r("c", "passed")];
    expect(computeFlakyScore(results, NOW).score).toBe(0.5);
  });

  it("REQ-SCORE-003: ignores results older than 30 days", () => {
    const old = [r("x", "passed", 31), r("x", "failed", 31), r("y", "passed", 40), r("y", "failed", 40)];
    const recent = [r("a", "passed"), r("a", "passed"), r("b", "passed"), r("b", "passed"), r("c", "passed")];
    expect(computeFlakyScore([...old, ...recent], NOW)).toMatchObject({ score: 0, countedResults: 5 });
  });

  it("REQ-SCORE-003: keeps a result exactly 30 days old", () => {
    const results = [r("a", "passed", 30), r("a", "failed", 30), r("b", "passed"), r("b", "passed"), r("c", "passed")];
    expect(computeFlakyScore(results, NOW).flippedCommits).toBe(1);
  });

  it("REQ-SCORE-006, 009: weighs commits from the last 7 days twice", () => {
    const results = [
      r("recent-flip", "passed", 2), r("recent-flip", "failed", 2), // weight 2, flipped
      r("old-ok-1", "passed", 20), r("old-ok-1", "passed", 20), // weight 1
      r("old-ok-2", "passed", 20), r("old-ok-2", "passed", 20), // weight 1
    ];
    // Unweighted 1/3; weighted 2 / (2 + 1 + 1) = 0.5
    expect(computeFlakyScore(results, NOW).score).toBe(0.5);
  });

  it("REQ-SCORE-009: uses the commit's most recent run to decide its weight", () => {
    const results = [
      r("a", "passed", 10), r("a", "failed", 3), // re-run 3 days ago, so weight 2
      r("b", "passed", 20), r("b", "passed", 20),
      r("c", "passed", 20), r("c", "passed", 20),
    ];
    expect(computeFlakyScore(results, NOW).score).toBe(0.5);
  });

  it("REQ-SCORE-010: returns null when no commit ran more than once", () => {
    const results = ["a", "b", "c", "d", "e", "f"].map((sha, i) => r(sha, i % 2 ? "failed" : "passed"));
    expect(computeFlakyScore(results, NOW)).toMatchObject({ score: null, countedResults: 6, repeatedCommits: 0 });
  });

  it("REQ-SCORE-011: ignores runs that started in the future", () => {
    const future = { commitSha: "z", status: "failed" as const, startedAt: new Date(NOW.getTime() + 60_000) };
    const results = [r("a", "passed"), r("a", "passed"), r("b", "passed"), r("b", "passed"), r("c", "passed"), future, { ...future, status: "passed" as const }];
    expect(computeFlakyScore(results, NOW)).toMatchObject({ score: 0, countedResults: 5 });
  });

  it("REQ-SCORE-012: a regression followed by a fix is not flaky", () => {
    const results = [r("broken", "failed"), r("broken", "failed"), r("broken", "failed"), r("fixed", "passed"), r("fixed", "passed")];
    expect(computeFlakyScore(results, NOW).score).toBe(0);
  });

  it("returns null for no results", () => {
    expect(computeFlakyScore([], NOW).score).toBeNull();
  });
});
