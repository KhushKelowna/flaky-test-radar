import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { ParsedResult } from "@/lib/parsers/types";
import { getDb } from "./db";
import { projectsResponse, projectTestsResponse, testDetailResponse } from "./read-api";
import { saveRun } from "./runs";

const db = getDb();
const NOW = new Date("2026-12-17T12:00:00Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);
let projectId: string;
let n = 0;

const result = (name: string, status: ParsedResult["status"]): ParsedResult => ({
  suite: "checkout",
  name,
  status,
  durationMs: 5,
  failureMessage: status === "failed" ? "boom" : null,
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

describe("read API", () => {
  it("REQ-MOB-005, 008: lists projects as JSON with CORS and generatedAt", async () => {
    const response = await projectsResponse(db, NOW);
    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(await response.json()).toEqual({
      generatedAt: NOW.toISOString(),
      projects: [
        { slug: "acme", name: "Acme" },
        { slug: "beta", name: "Beta" },
      ],
    });
  });

  it("REQ-MOB-006: lists a project's tests flakiest first, with ISO dates", async () => {
    // "flip" passes and fails on the same commits; "steady" always passes.
    for (let i = 0; i < 6; i++) {
      await run(`c${i % 3}`, i, [result("flip", i % 2 ? "failed" : "passed"), result("steady", "passed")]);
    }
    const body = await (await projectTestsResponse(db, "acme", {}, NOW)).json();
    expect(body.project).toEqual({ slug: "acme", name: "Acme" });
    expect(body.tests.map((t: { name: string }) => t.name)).toEqual(["flip", "steady"]);
    expect(body.tests[0]).toMatchObject({ suite: "checkout", label: "Flaky" });
    expect(body.tests[0].lastFailureAt).toMatch(/^2026-12-\d\dT/);
    expect(typeof body.tests[0].testId).toBe("string");
  });

  it("REQ-MOB-006: returns every test of a project with more than 100", async () => {
    await run("a", 1, Array.from({ length: 120 }, (_, i) => result(`t${i}`, "passed")));
    const body = await (await projectTestsResponse(db, "acme", {}, NOW)).json();
    expect(body.tests).toHaveLength(120);
  });

  it("REQ-MOB-006: narrows to a branch and 404s an unknown project", async () => {
    await run("a", 1, [result("main-only", "passed")], "main");
    await run("b", 1, [result("feature-only", "passed")], "feature/x");
    const body = await (await projectTestsResponse(db, "acme", { branch: "feature/x" }, NOW)).json();
    expect(body.tests.map((t: { name: string }) => t.name)).toEqual(["feature-only"]);
    const missing = await projectTestsResponse(db, "nope", {}, NOW);
    expect(missing.status).toBe(404);
    expect(missing.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("REQ-MOB-007: returns a test's detail and 404s an unknown id", async () => {
    await run("a", 2, [result("t", "failed")]);
    await run("a", 1, [result("t", "passed")]);
    const testId = (await db.test.findFirstOrThrow({ where: { name: "t" } })).id;
    const body = await (await testDetailResponse(db, testId, NOW)).json();
    expect(body.generatedAt).toBe(NOW.toISOString());
    expect(body.test.name).toBe("t");
    expect(body.test.history.map((h: { status: string }) => h.status)).toEqual(["failed", "passed"]);
    expect(body.test.latestFailure).toMatchObject({ message: "boom", commitSha: "a" });
    expect((await testDetailResponse(db, "missing", NOW)).status).toBe(404);
  });

  it("REQ-INGEST-013: shows a message stored with colour codes without them", async () => {
    await run("a", 1, [{ ...result("t", "failed"), failureMessage: "\u001b[31mboom\u001b[39m" }]);
    const testId = (await db.test.findFirstOrThrow({ where: { name: "t" } })).id;
    const body = await (await testDetailResponse(db, testId, NOW)).json();
    expect(body.test.latestFailure.message).toBe("boom");
  });
});
