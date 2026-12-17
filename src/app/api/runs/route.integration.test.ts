import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/server/db";
import { hashToken } from "@/server/tokens";
import { POST } from "./route";

const db = getDb();
const TOKEN = "ftr_integration_test_token";
const RUN_URL = "https://github.com/acme/app/actions/runs/42";

const junit = (failing: boolean) => `<testsuites>
  <testsuite name="checkout">
    <testcase classname="checkout" name="applies discount"/>
    <testcase classname="checkout" name="rejects expired code">${failing ? '<failure message="boom"/>' : ""}</testcase>
    <testcase classname="checkout" name="shows wallet"><skipped/></testcase>
  </testsuite>
</testsuites>`;

function upload(body: string, options: { token?: string | null; contentType?: string; runUrl?: string } = {}) {
  const params = new URLSearchParams({ commit: "abc1234", branch: "main", runUrl: options.runUrl ?? RUN_URL });
  const headers = new Headers({ "content-type": options.contentType ?? "application/xml" });
  const token = options.token === undefined ? TOKEN : options.token;
  if (token) headers.set("authorization", `Bearer ${token}`);
  return POST(new Request(`http://localhost/api/runs?${params}`, { method: "POST", headers, body }));
}

beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE "Project", "Test", "Run", "Result" CASCADE');
  await db.project.create({ data: { name: "Acme", slug: "acme", tokenHash: hashToken(TOKEN) } });
});

afterAll(async () => {
  await db.$disconnect();
});

describe("POST /api/runs", () => {
  it("REQ-INGEST-001, 008: stores a JUnit report and returns counts", async () => {
    const response = await upload(junit(true));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ project: "acme", passed: 1, failed: 1, skipped: 1, replaced: false });

    const results = await db.result.findMany({ include: { test: true, run: true } });
    expect(results).toHaveLength(3);
    expect(results.find((r) => r.status === "failed")).toMatchObject({
      failureMessage: "boom",
      test: { suite: "checkout", name: "rejects expired code" },
      run: { commitSha: "abc1234", branch: "main", runUrl: RUN_URL },
    });
  });

  it("REQ-INGEST-001: rejects an unknown token with 401 and stores nothing", async () => {
    const response = await upload(junit(true), { token: "ftr_wrong" });
    expect(response.status).toBe(401);
    expect(await db.run.count()).toBe(0);
  });

  it("REQ-INGEST-004: rejects a broken report with 400 and stores nothing", async () => {
    const response = await upload("<testsuites>");
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/Invalid XML/);
    expect(await db.run.count()).toBe(0);
  });

  it("REQ-INGEST-006: replaces results when the same run is uploaded again", async () => {
    await upload(junit(true));
    const second = await upload(junit(false));
    expect(await second.json()).toMatchObject({ failed: 0, replaced: true });
    expect(await db.run.count()).toBe(1);
    expect(await db.result.count()).toBe(3);
    expect(await db.result.count({ where: { status: "failed" } })).toBe(0);
  });

  it("REQ-INGEST-010: reuses the same test across runs", async () => {
    await upload(junit(true));
    await upload(junit(false), { runUrl: `${RUN_URL}-retry` });
    expect(await db.run.count()).toBe(2);
    expect(await db.test.count()).toBe(3);
    expect(await db.result.count()).toBe(6);
  });

  it("REQ-INGEST-002: stores every Playwright retry attempt", async () => {
    const report = JSON.stringify({
      suites: [
        {
          title: "pay.spec.ts",
          file: "tests/pay.spec.ts",
          specs: [{ title: "submits card", tests: [{ results: [{ status: "failed" }, { status: "passed" }] }] }],
        },
      ],
    });
    const response = await upload(report, { contentType: "application/json" });
    expect(await response.json()).toMatchObject({ passed: 1, failed: 1 });
    expect(await db.test.count()).toBe(1);
  });
});
