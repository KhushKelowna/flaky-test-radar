import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DEMO_PROJECT_SLUG } from "@/lib/default-project";
import type { ParsedResult } from "@/lib/parsers/types";
import { getDb } from "./db";
import { seedDemo } from "./demo";
import { saveRun } from "./runs";

const db = getDb();
const NOW = new Date("2026-12-17T12:00:00Z");
const metadata = { commitSha: "abc1234", branch: "main", runUrl: "https://ci.example/runs/1", startedAt: NOW };
let projectId: string;

const passed = (suite: string, name: string): ParsedResult => ({ suite, name, status: "passed", durationMs: 1, failureMessage: null });

beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE "Project", "Test", "Run", "Result" CASCADE');
  projectId = (await db.project.create({ data: { name: "Acme", slug: "acme", tokenHash: "h" } })).id;
});

afterAll(async () => {
  await db.$disconnect();
});

describe("saveRun", () => {
  it("REQ-INGEST-005: stores a report with 40,000 tests", { timeout: 60_000 }, async () => {
    const results = Array.from({ length: 40_000 }, (_, i) => passed(`suite ${i % 20_000}`, `test ${i}`));
    expect((await saveRun(db, projectId, metadata, results)).passed).toBe(40_000);
    expect(await db.result.count()).toBe(40_000);
  });

  it("REQ-INGEST-006: keeps one copy when the same run is uploaded several times at once", async () => {
    const results = [passed("s", "a"), passed("s", "b")];
    await Promise.all(Array.from({ length: 5 }, () => saveRun(db, projectId, metadata, results)));
    expect(await db.run.count()).toBe(1);
    expect(await db.result.count()).toBe(2);
  });
});

describe("seedDemo", () => {
  it("REQ-GEN-001: keeps the demo tests' IDs when the data is refreshed, and drops tests that left the demo", async () => {
    await seedDemo(db, NOW);
    const project = await db.project.findUniqueOrThrow({ where: { slug: DEMO_PROJECT_SLUG } });
    await saveRun(db, project.id, metadata, [passed("old", "no longer in the demo")]);
    const ids = async () =>
      Object.fromEntries((await db.test.findMany({ where: { projectId: project.id } })).map((t) => [`${t.suite} ${t.name}`, t.id]));
    const { "old no longer in the demo": removed, ...before } = await ids();
    expect(removed).toBeDefined();

    await seedDemo(db, new Date("2026-12-18T12:00:00Z"));
    expect(await ids()).toEqual(before);
  });
});
