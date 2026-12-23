import { describe, expect, it } from "vitest";
import { parseJUnit } from "./junit";
import { parsePlaywright } from "./playwright";
import { stripAnsi, withoutNul } from "./types";

const playwright = (tests: object[], title = "pays by card") =>
  JSON.stringify({ suites: [{ title: "pay.spec.ts", file: "pay.spec.ts", specs: [{ title, tests }] }] });

describe("text in JUnit reports", () => {
  it("REQ-INGEST-016: decodes character references in names and messages", () => {
    const xml = `<testsuite name="s"><testcase name="it&#39;s &#x2014; ok"><failure message="line 1&#10;line 2"/></testcase></testsuite>`;
    expect(parseJUnit(xml)[0]).toMatchObject({ name: "it's — ok", failureMessage: "line 1\nline 2" });
  });

  it("REQ-INGEST-016: decodes only once, so an escaped reference stays as written", () => {
    const xml = `<testsuite name="s"><testcase name="shows &amp;#39; and &lt;b&gt;"/></testsuite>`;
    expect(parseJUnit(xml)[0].name).toBe("shows &#39; and <b>");
  });

  it("REQ-INGEST-016: reads a report with many references", () => {
    const cases = Array.from({ length: 20_000 }, (_, i) => `<testcase name="it&#39;s ${i}"/>`).join("");
    const results = parseJUnit(`<testsuite name="s">${cases}</testsuite>`);
    expect(results.at(-1)?.name).toBe("it's 19999");
  });
});

describe("text in Playwright reports", () => {
  it("REQ-INGEST-013: removes terminal colour codes from failure messages", () => {
    const message = "Error: \u001b[2mexpect(\u001b[22m\u001b[31mlocator\u001b[39m\u001b[2m)\u001b[22m failed";
    const json = playwright([{ results: [{ status: "failed", error: { message } }] }]);
    expect(parsePlaywright(json)[0].failureMessage).toBe("Error: expect(locator) failed");
  });

  it("REQ-INGEST-013: trims to 2,000 characters after removing colour codes", () => {
    const json = playwright([{ results: [{ status: "failed", error: { message: "\u001b[31mx\u001b[39m".repeat(2500) } }] }]);
    expect(parsePlaywright(json)[0].failureMessage).toBe("x".repeat(2000));
  });

  it("REQ-INGEST-016: removes NUL characters from names and messages", () => {
    const json = playwright([{ results: [{ status: "failed", error: { message: "a\u0000b" } }] }], "reads\u0000 bytes");
    expect(parsePlaywright(json)[0]).toMatchObject({ name: "reads bytes", failureMessage: "ab" });
  });

  it("REQ-INGEST-010: keeps the browsers of one test apart", () => {
    const json = playwright([
      { projectName: "chromium", results: [{ status: "passed" }] },
      { projectName: "firefox", results: [{ status: "failed" }, { status: "failed" }] },
    ]);
    expect(parsePlaywright(json).map((r) => [r.name, r.status])).toEqual([
      ["pays by card [chromium]", "passed"],
      ["pays by card [firefox]", "failed"],
      ["pays by card [firefox]", "failed"],
    ]);
  });

  it("REQ-INGEST-010: keeps the plain title when a test ran in one project, also when repeated", () => {
    const one = { projectName: "chromium", results: [{ status: "passed" }] };
    expect(parsePlaywright(playwright([one, one])).map((r) => r.name)).toEqual(["pays by card", "pays by card"]);
  });
});

describe("text helpers", () => {
  it("REQ-INGEST-013: leaves square brackets that are not colour codes", () => {
    expect(stripAnsi("[data-testid=x] \u001b[1;31mred\u001b[0m")).toBe("[data-testid=x] red");
  });

  it("REQ-INGEST-016: removes every NUL", () => {
    expect(withoutNul("\u0000a\u0000")).toBe("a");
  });
});
