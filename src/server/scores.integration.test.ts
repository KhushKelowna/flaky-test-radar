import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { ParsedResult } from "@/lib/parsers/types";
import { getDb } from "./db";
import { saveRun } from "./runs";
import { getProjectScores } from "./scores";

const db = getDb();
const NOW = new Date("2026-12-17T12:00:00Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);
let projectId: string;
let runCounter = 0;

function result(name: string, status: ParsedResult["status"]): ParsedResult {
  return { suite: "checkout", name, status, durationMs: 10, failureMessage: status === "failed" ? "boom" : null };
}

async function run(commitSha: string, age: number, results: ParsedResult[]) {
  runCounter++;
  await saveRun(db, projectId, {
    commitSha,
    branch: "main",
    runUrl: `https://ci.example/runs/${runCounter}`,
    startedAt: daysAgo(age),
  }, results);
}

beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE "Project", "Test", "Run", "Result" CASCADE');
  const project = await db.project.create({ data: { name: "Acme", slug: "acme", tokenHash: "hash" } });
  projectId = project.id;
});

afterAll(async () => {
  await db.$disconnect();
});

describe("getProjectScores", () => {
  it("REQ-SCORE-005, 008: scores each test and sorts flakiest first", async () => {
    // Two runs per commit, three commits. "flaky" flips on commit a; "stable" never fails.
    await run("a", 1, [result("flaky", "passed"), result("stable", "passed")]);
    await run("a", 1, [result("flaky", "failed"), result("stable", "passed")]);
    await run("b", 2, [result("flaky", "passed"), result("stable", "passed")]);
    await run("b", 2, [result("flaky", "passed"), result("stable", "passed")]);
    await run("c", 3, [result("flaky", "passed"), result("stable", "passed")]);

    const scores = await getProjectScores(db, projectId, NOW);
    expect(scores.map((s) => [s.name, s.score, s.label])).toEqual([
      ["flaky", 0.5, "Flaky"],
      ["stable", 0, "Stable"],
    ]);
    expect(scores[0].lastFailureAt).toEqual(daysAgo(1));
    expect(scores[1].lastFailureAt).toBeNull();
  });

  it("REQ-SCORE-002: lists tests without enough data last, with a null score", async () => {
    await run("a", 1, [result("new test", "passed"), result("old test", "passed")]);
    for (const [sha, age] of [["a", 1], ["b", 2], ["b", 2], ["c", 3]] as const) {
      await run(sha, age, [result("old test", "passed")]);
    }
    const scores = await getProjectScores(db, projectId, NOW);
    expect(scores.map((s) => [s.name, s.score])).toEqual([
      ["old test", 0],
      ["new test", null],
    ]);
  });

  it("REQ-SCORE-003: leaves out tests that only ran before the window", async () => {
    await run("a", 45, [result("retired", "failed")]);
    expect(await getProjectScores(db, projectId, NOW)).toEqual([]);
  });
});
