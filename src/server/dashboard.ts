import { computeFlakyScore, WINDOW_DAYS, type FlakyScore } from "@/lib/flaky-score";
import { CHART_DAYS, dailyPassRate, type DayPassRate } from "@/lib/pass-rate";
import { trimMessage } from "@/lib/parsers/types";
import { sortByName } from "@/lib/ranking";
import { scoreLabel, type ScoreLabel } from "@/lib/score-label";
import type { Db } from "./db";

const DAY_MS = 24 * 60 * 60 * 1000;
export const HISTORY_LENGTH = 50; // REQ-DASH-003

/** Projects by name, ignoring case (REQ-MOB-009). Sorted in code so the database collation does not matter. */
export async function listProjects(db: Db) {
  return sortByName(await db.project.findMany({ select: { id: true, slug: true, name: true } }));
}

export async function listBranches(db: Db, projectId: string): Promise<string[]> {
  const rows = await db.run.findMany({
    where: { projectId },
    distinct: ["branch"],
    select: { branch: true },
    orderBy: { branch: "asc" },
  });
  return rows.map((row) => row.branch);
}

/** Suite pass rate per day for the last 30 days (REQ-DASH-001). */
export async function getPassRateSeries(
  db: Db,
  projectId: string,
  now: Date,
  options: { branch?: string } = {},
): Promise<DayPassRate[]> {
  const rows = await db.result.findMany({
    where: {
      status: { not: "skipped" },
      run: { projectId, branch: options.branch, startedAt: { gte: new Date(now.getTime() - CHART_DAYS * DAY_MS), lte: now } },
    },
    select: { status: true, run: { select: { startedAt: true } } },
  });
  return dailyPassRate(rows.map((row) => ({ status: row.status, startedAt: row.run.startedAt })), now);
}

export type HistoryEntry = {
  resultId: string;
  status: "passed" | "failed" | "skipped";
  commitSha: string;
  branch: string;
  runUrl: string;
  startedAt: Date;
  durationMs: number | null;
};

export type TestDetail = {
  id: string;
  suite: string;
  name: string;
  project: { slug: string; name: string };
  score: FlakyScore & { label: ScoreLabel | null };
  /** Up to 50 results, oldest first so the newest sits on the right (REQ-DASH-003). */
  history: HistoryEntry[];
  latestFailure: { message: string | null; runUrl: string; startedAt: Date; commitSha: string } | null;
};

export async function getTestDetail(db: Db, testId: string, now: Date): Promise<TestDetail | null> {
  const test = await db.test.findUnique({
    where: { id: testId },
    select: { id: true, suite: true, name: true, project: { select: { slug: true, name: true } } },
  });
  if (!test) return null;

  const runSelect = { commitSha: true, branch: true, runUrl: true, startedAt: true } as const;

  const [recent, windowResults, latestFailure] = await Promise.all([
    db.result.findMany({
      where: { testId },
      orderBy: [{ run: { startedAt: "desc" } }, { id: "desc" }],
      take: HISTORY_LENGTH,
      select: { id: true, status: true, durationMs: true, run: { select: runSelect } },
    }),
    db.result.findMany({
      where: { testId, run: { startedAt: { gte: new Date(now.getTime() - WINDOW_DAYS * DAY_MS), lte: now } } },
      select: { status: true, run: { select: { commitSha: true, startedAt: true } } },
    }),
    db.result.findFirst({
      where: { testId, status: "failed" },
      orderBy: [{ run: { startedAt: "desc" } }, { id: "desc" }],
      select: { failureMessage: true, run: { select: runSelect } },
    }),
  ]);

  const score = computeFlakyScore(
    windowResults.map((r) => ({ status: r.status, commitSha: r.run.commitSha, startedAt: r.run.startedAt })),
    now,
  );

  return {
    ...test,
    score: { ...score, label: scoreLabel(score.score) },
    history: recent.reverse().map((r) => ({
      resultId: r.id,
      status: r.status,
      durationMs: r.durationMs,
      ...r.run,
    })),
    latestFailure: latestFailure
      ? {
          message: trimMessage(latestFailure.failureMessage),
          runUrl: latestFailure.run.runUrl,
          startedAt: latestFailure.run.startedAt,
          commitSha: latestFailure.run.commitSha,
        }
      : null,
  };
}
