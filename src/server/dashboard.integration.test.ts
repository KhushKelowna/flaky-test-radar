import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { ParsedResult } from "@/lib/parsers/types";
import { getPassRateSeries, getTestDetail, HISTORY_LENGTH, listBranches, listProjects } from "./dashboard";
import { getDb } from "./db";
import { saveRun } from "./runs";
import { getProjectScores } from "./scores";

const db = getDb();
const NOW = new Date("2026-12-17T12:00:00Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);
let projectId: string;
let n = 0;

const result = (name: string, status: ParsedResult["status"], message: string | null = null): ParsedResult => ({
  suite: "checkout",
  name,
  status,
  durationMs: 5,
  failureMessage: status === "failed" ? (message ?? "boom") : null,
});

async function run(commitSha: string, age: number, results: ParsedResult[], branch = "main") {
  n++;
  await saveRun(db, projectId, { commitSha, branch, runUrl: `https://ci.example/runs/${n}`, startedAt: daysAgo(age) }, results);
}

beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE "Project", "Test", "Run", "Result" CASCADE');
  projectId = (await db.project.create({ data: { name: "Acme", slug: "acme", tokenHash: "h" } })).id;
  await db.project.create({ data: { name: "Beta", slug: "beta", tokenHash: "h2" } });
});

afterAll(async () => {
  await db.$disconnect();
});

describe("dashboard queries", () => {
  it("REQ-DASH-005: lists projects by name and distinct branches", async () => {
    await run("a", 1, [result("t", "passed")], "main");
    await run("b", 1, [result("t", "passed")], "feature/x");
    await run("c", 1, [result("t", "passed")], "main");
    expect((await listProjects(db)).map((p) => p.slug)).toEqual(["acme", "beta"]);
    expect(await listBranches(db, projectId)).toEqual(["feature/x", "main"]);
  });

  it("REQ-MOB-009: sorts projects by name ignoring case, whatever the collation", async () => {
    await db.project.create({ data: { name: "alpha", slug: "alpha", tokenHash: "h3" } });
    await db.project.create({ data: { name: "Zeta", slug: "zeta", tokenHash: "h4" } });
    expect((await listProjects(db)).map((p) => p.name)).toEqual(["Acme", "alpha", "Beta", "Zeta"]);
  });

  it("REQ-DASH-001: builds the 30-day pass-rate series", async () => {
    await run("a", 0, [result("t1", "passed"), result("t2", "failed"), result("t3", "skipped")]);
    await run("b", 2, [result("t1", "passed")]);
    const series = await getPassRateSeries(db, projectId, NOW);
    expect(series).toHaveLength(30);
    expect(series[29]).toMatchObject({ passRate: 0.5, total: 2 });
    expect(series[27]).toMatchObject({ passRate: 1, total: 1 });
  });

  it("REQ-DASH-005: filters scores and pass rate by branch", async () => {
    await run("a", 1, [result("t", "failed")], "feature/x");
    await run("b", 1, [result("t", "passed")], "main");
    const series = await getPassRateSeries(db, projectId, NOW, { branch: "main" });
    expect(series[28]).toMatchObject({ passRate: 1, total: 1 });
    const scores = await getProjectScores(db, projectId, NOW, { branch: "main" });
    expect(scores[0].lastFailureAt).toBeNull();
  });

  it("REQ-DASH-003, 004: returns the last 50 results oldest first and the latest failure", async () => {
    for (let i = 60; i >= 1; i--) {
      await run(`c${i}`, i / 3, [result("t", i % 7 === 0 ? "failed" : "passed", `fail #${i}`)]);
    }
    const testId = (await db.test.findFirstOrThrow()).id;
    const detail = await getTestDetail(db, testId, NOW);
    expect(detail?.history).toHaveLength(HISTORY_LENGTH);
    const times = detail!.history.map((h) => h.startedAt.getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(detail?.latestFailure).toMatchObject({ message: "fail #7", commitSha: "c7" });
    expect(detail?.project.slug).toBe("acme");
  });

  it("returns null for an unknown test", async () => {
    expect(await getTestDetail(db, "missing", NOW)).toBeNull();
  });
});
