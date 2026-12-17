/**
 * Flaky score: how often a test gives different results on the same commit.
 * Rules and their IDs are in specs/02-flaky-score.md.
 */

export type ScoreResult = {
  commitSha: string;
  status: "passed" | "failed" | "skipped";
  startedAt: Date;
};

export type FlakyScore = {
  /** 0 to 1, or null when there is not enough data (REQ-SCORE-002, 010). */
  score: number | null;
  countedResults: number;
  repeatedCommits: number;
  flippedCommits: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;
export const WINDOW_DAYS = 30; // REQ-SCORE-003
export const RECENT_DAYS = 7; // REQ-SCORE-006
export const MIN_RESULTS = 5; // REQ-SCORE-002
const RECENT_WEIGHT = 2;

type CommitSummary = { results: number; passed: boolean; failed: boolean; latest: number };

export function computeFlakyScore(results: ScoreResult[], now: Date): FlakyScore {
  const nowMs = now.getTime();
  const windowStart = nowMs - WINDOW_DAYS * DAY_MS;
  const recentStart = nowMs - RECENT_DAYS * DAY_MS;

  const commits = new Map<string, CommitSummary>();
  let countedResults = 0;

  for (const result of results) {
    const startedMs = result.startedAt.getTime();
    if (result.status === "skipped") continue; // REQ-SCORE-001
    if (startedMs < windowStart || startedMs > nowMs) continue; // REQ-SCORE-003, 011
    countedResults++;

    const commit = commits.get(result.commitSha) ?? { results: 0, passed: false, failed: false, latest: 0 };
    commit.results++;
    if (result.status === "passed") commit.passed = true;
    else commit.failed = true;
    commit.latest = Math.max(commit.latest, startedMs);
    commits.set(result.commitSha, commit);
  }

  let repeatedCommits = 0;
  let flippedCommits = 0;
  let totalWeight = 0;
  let flippedWeight = 0;

  for (const commit of commits.values()) {
    if (commit.results < 2) continue; // REQ-SCORE-004
    const weight = commit.latest >= recentStart ? RECENT_WEIGHT : 1; // REQ-SCORE-009
    repeatedCommits++;
    totalWeight += weight;
    if (commit.passed && commit.failed) {
      flippedCommits++;
      flippedWeight += weight;
    }
  }

  const enoughData = countedResults >= MIN_RESULTS && repeatedCommits > 0;
  return {
    score: enoughData ? flippedWeight / totalWeight : null,
    countedResults,
    repeatedCommits,
    flippedCommits,
  };
}
