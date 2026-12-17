/** Daily suite pass rate for the dashboard chart (REQ-DASH-001). Days are UTC. */

export type DayPassRate = { date: string; passRate: number | null; total: number };

const DAY_MS = 24 * 60 * 60 * 1000;
export const CHART_DAYS = 30;

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

export function dailyPassRate(
  results: { startedAt: Date; status: "passed" | "failed" | "skipped" }[],
  now: Date,
): DayPassRate[] {
  const days = new Map<string, { passed: number; total: number }>();
  for (let i = CHART_DAYS - 1; i >= 0; i--) days.set(isoDay(new Date(now.getTime() - i * DAY_MS)), { passed: 0, total: 0 });

  for (const result of results) {
    if (result.status === "skipped") continue;
    const day = days.get(isoDay(result.startedAt));
    if (!day) continue;
    day.total++;
    if (result.status === "passed") day.passed++;
  }

  return [...days.entries()].map(([date, { passed, total }]) => ({
    date,
    passRate: total === 0 ? null : passed / total,
    total,
  }));
}
