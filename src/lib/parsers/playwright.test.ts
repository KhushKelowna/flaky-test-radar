import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parsePlaywright } from "./playwright";
import { ReportParseError } from "./types";

const fixture = readFileSync(join(__dirname, "fixtures/playwright-basic.json"), "utf8");

describe("parsePlaywright", () => {
  const results = parsePlaywright(fixture);

  it("REQ-INGEST-012: stores each retry attempt as its own result", () => {
    const submit = results.filter((r) => r.name === "submits card");
    expect(submit.map((r) => r.status)).toEqual(["failed", "passed"]);
    expect(results).toHaveLength(5);
  });

  it("REQ-INGEST-010: builds the suite from file path and describe titles", () => {
    expect(results[0]).toMatchObject({ suite: "tests/checkout.spec.ts", name: "applies discount code" });
    expect(results[1].suite).toBe("tests/checkout.spec.ts › payment");
  });

  it("REQ-INGEST-012: maps timedOut to failed and skipped to skipped", () => {
    expect(results.find((r) => r.name === "handles decline")?.status).toBe("failed");
    expect(results.find((r) => r.name === "shows wallet option")?.status).toBe("skipped");
  });

  it("REQ-INGEST-013: reads the failure message from error or errors", () => {
    expect(results[1].failureMessage).toBe("Timeout waiting for #pay");
    expect(results.find((r) => r.name === "handles decline")?.failureMessage).toBe("Test timeout of 30000ms exceeded.");
    expect(results[0].failureMessage).toBeNull();
  });

  it("keeps durations in milliseconds", () => {
    expect(results[0].durationMs).toBe(1200);
  });

  it("REQ-INGEST-004: rejects invalid JSON", () => {
    expect(() => parsePlaywright("{not json")).toThrow(ReportParseError);
  });

  it("REQ-INGEST-004: rejects JSON that is not a Playwright report", () => {
    expect(() => parsePlaywright(JSON.stringify({ hello: "world" }))).toThrow(/Playwright/);
  });

  it("REQ-INGEST-014: rejects a report with no test results", () => {
    expect(() => parsePlaywright(JSON.stringify({ suites: [] }))).toThrow(/no test results/);
  });
});
