import { computeFlakyScore, WINDOW_DAYS, type FlakyScore } from "@/lib/flaky-score";
import { scoreLabel, type ScoreLabel } from "@/lib/score-label";
import type { Db } from "./db";

export type TestScore = FlakyScore & {
  testId: string;
  suite: string;
  name: string;
  label: ScoreLabel | null;
  lastFailureAt: Date | null;
};

/**
 * Scores every test in a project that ran in the scoring window, flakiest first.
 * Tests without a score ("Not enough data") come last. `branch` narrows to one branch (REQ-DASH-005).
 * See specs/02-flaky-score.md.
 */
export async function getProjectScores(
  db: Db,
  projectId: string,
  now: Date,
  options: { branch?: string } = {},
): Promise<TestScore[]> {
  const windowStart = new Date(now.getTime() - WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const rows = await db.result.findMany({
    where: { run: { projectId, branch: options.branch, startedAt: { gte: windowStart, lte: now } } },
    select: {
      status: true,
      testId: true,
      test: { select: { suite: true, name: true } },
      run: { select: { commitSha: true, startedAt: true } },
    },
  });

  const byTest = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = byTest.get(row.testId) ?? [];
    list.push(row);
    byTest.set(row.testId, list);
  }

  const scores: TestScore[] = [...byTest.entries()].map(([testId, testRows]) => {
    const score = computeFlakyScore(
      testRows.map((row) => ({ commitSha: row.run.commitSha, status: row.status, startedAt: row.run.startedAt })),
      now,
    );
    const failures = testRows.filter((row) => row.status === "failed").map((row) => row.run.startedAt.getTime());
    return {
      testId,
      suite: testRows[0].test.suite,
      name: testRows[0].test.name,
      ...score,
      label: scoreLabel(score.score),
      lastFailureAt: failures.length > 0 ? new Date(Math.max(...failures)) : null,
    };
  });

  return scores.sort((a, b) => {
    if (a.score === null && b.score === null) return a.name.localeCompare(b.name);
    if (a.score === null) return 1;
    if (b.score === null) return -1;
    return b.score - a.score || a.name.localeCompare(b.name);
  });
}
