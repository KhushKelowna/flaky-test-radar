import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseJUnit } from "./junit";
import { ReportParseError } from "./types";

const fixture = readFileSync(join(__dirname, "fixtures/junit-basic.xml"), "utf8");

describe("parseJUnit", () => {
  const results = parseJUnit(fixture);

  it("REQ-INGEST-002: reads every testcase, including nested suites", () => {
    expect(results).toHaveLength(5);
  });

  it("REQ-INGEST-010: uses classname as suite, falling back to the parent testsuite name", () => {
    expect(results[0]).toMatchObject({ suite: "checkout.discount", name: "applies discount code" });
    expect(results.find((r) => r.name === "shows empty state")?.suite).toBe("search.nested");
  });

  const byName = (name: string) => results.find((r) => r.name === name);

  it("REQ-INGEST-011: maps failure and error to failed, skipped to skipped, otherwise passed", () => {
    expect(byName("applies discount code")?.status).toBe("passed");
    expect(byName("rejects expired code")?.status).toBe("failed");
    expect(byName("shows card form")?.status).toBe("skipped");
    expect(byName("shows empty state")?.status).toBe("passed");
    expect(byName("times out on slow backend")?.status).toBe("failed");
  });

  it("REQ-INGEST-017: converts time in seconds to whole milliseconds", () => {
    expect(results[0].durationMs).toBe(1250);
    expect(results.find((r) => r.name === "times out on slow backend")?.durationMs).toBeNull();
  });

  it.each([
    ["1234.567", 1234567],
    ["1,234.567", 1234567],
    ["1,234,567.5", 1234567500],
    ["0.1234", 123],
    ["0", 0],
  ])("REQ-INGEST-017: reads time %s as %i ms", (time, durationMs) => {
    const xml = `<testsuite name="s"><testcase name="t" time="${time}"/></testsuite>`;
    expect(parseJUnit(xml)[0].durationMs).toBe(durationMs);
  });

  it.each(["1,234", "1,25", "12,34.5", "1234,567.8", "1.234,567", "-1,234.5", "-0.001", "soon", "1.5s", ""])(
    "REQ-INGEST-017: stores no duration for time %s",
    (time) => {
      const xml = `<testsuite name="s"><testcase name="t" time="${time}"/></testsuite>`;
      expect(parseJUnit(xml)[0].durationMs).toBeNull();
    },
  );

  it("REQ-INGEST-017: stores no duration when the time is missing, and keeps the outcome", () => {
    const xml = `<testsuite name="s"><testcase name="t"/><testcase name="u" time="1,234"/></testsuite>`;
    expect(parseJUnit(xml)).toMatchObject([
      { name: "t", status: "passed", durationMs: null },
      { name: "u", status: "passed", durationMs: null },
    ]);
  });

  it("REQ-INGEST-013: keeps the failure message attribute, or the element text when there is none", () => {
    expect(byName("rejects expired code")?.failureMessage).toBe("Expected 'Code expired' but got 'Invalid code'");
    expect(byName("times out on slow backend")?.failureMessage).toBe("Connection reset");
    expect(results[0].failureMessage).toBeNull();
  });

  it("REQ-INGEST-013: trims long failure messages to 2,000 characters", () => {
    const xml = `<testsuite name="s"><testcase name="t"><failure message="${"x".repeat(5000)}"/></testcase></testsuite>`;
    expect(parseJUnit(xml)[0].failureMessage).toHaveLength(2000);
  });

  it("accepts a single testsuite as the root element", () => {
    const xml = `<testsuite name="solo"><testcase name="only one"/></testsuite>`;
    expect(parseJUnit(xml)).toEqual([
      { suite: "solo", name: "only one", status: "passed", durationMs: null, failureMessage: null },
    ]);
  });

  it("REQ-INGEST-004: rejects malformed XML", () => {
    expect(() => parseJUnit("<testsuite><testcase></testsuite>")).toThrow(ReportParseError);
  });

  it("REQ-INGEST-004: rejects XML that is not a JUnit report", () => {
    expect(() => parseJUnit("<html><body/></html>")).toThrow(/testsuites or testsuite/);
  });

  it("REQ-INGEST-014: rejects a report with no test cases", () => {
    expect(() => parseJUnit(`<testsuites><testsuite name="empty"/></testsuites>`)).toThrow(/no test results/);
  });
});
