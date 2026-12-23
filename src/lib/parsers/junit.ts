import { XMLParser, XMLValidator } from "fast-xml-parser";
import { ReportParseError, requireResults, trimMessage, type ParsedResult, type ResultStatus } from "./types";

type XmlNode = Record<string, unknown>;

const ARRAY_TAGS = new Set(["testsuite", "testcase", "failure", "error", "skipped"]);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseAttributeValue: false,
  parseTagValue: false,
  htmlEntities: true, // also turns on numeric references such as &#39; (REQ-INGEST-016)
  isArray: (tagName) => ARRAY_TAGS.has(tagName),
});

function asNodes(value: unknown): XmlNode[] {
  return Array.isArray(value) ? (value as XmlNode[]) : [];
}

function attr(node: XmlNode, name: string): string | undefined {
  const value = node[`@_${name}`];
  return typeof value === "string" && value !== "" ? value : undefined;
}

/** Text of a <failure> or <error>: its message attribute, else its body. */
function messageOf(element: unknown): string | null {
  if (typeof element === "string") return trimMessage(element);
  if (element && typeof element === "object") {
    const node = element as XmlNode;
    const text = node["#text"];
    return trimMessage(attr(node, "message") ?? (typeof text === "string" ? text : null));
  }
  return null;
}

/** Thousands commas before a decimal point. "1,234" alone is left out: it could also mean 1.234. */
const GROUPED_SECONDS = /^\d{1,3}(,\d{3})+\.\d+$/;

/** Seconds as written in the report, to whole milliseconds (REQ-INGEST-017). */
function parseDuration(time: string | undefined): number | null {
  if (time === undefined) return null;
  const seconds = Number(GROUPED_SECONDS.test(time) ? time.replaceAll(",", "") : time);
  return Number.isFinite(seconds) && seconds >= 0 ? Math.round(seconds * 1000) : null;
}

function collect(suite: XmlNode, out: ParsedResult[]): void {
  const suiteName = attr(suite, "name") ?? "";
  for (const testcase of asNodes(suite.testcase)) {
    const failures = [...asNodes(testcase.failure), ...asNodes(testcase.error)];
    let status: ResultStatus = "passed";
    if (failures.length > 0) status = "failed";
    else if (Array.isArray(testcase.skipped)) status = "skipped";

    out.push({
      suite: attr(testcase, "classname") ?? suiteName,
      name: attr(testcase, "name") ?? "",
      status,
      durationMs: parseDuration(attr(testcase, "time")),
      failureMessage: failures.length > 0 ? messageOf(failures[0]) : null,
    });
  }
  for (const child of asNodes(suite.testsuite)) collect(child, out);
}

/** Parses a JUnit XML report into one result per testcase. See specs/01-ingest.md. */
export function parseJUnit(xml: string): ParsedResult[] {
  const valid = XMLValidator.validate(xml);
  if (valid !== true) {
    throw new ReportParseError(`Invalid XML at line ${valid.err.line}: ${valid.err.msg}`);
  }

  const doc = parser.parse(xml) as XmlNode;
  let suites: XmlNode[];
  if (doc.testsuites && typeof doc.testsuites === "object") {
    suites = asNodes((doc.testsuites as XmlNode).testsuite);
  } else if (Array.isArray(doc.testsuite)) {
    suites = asNodes(doc.testsuite);
  } else {
    throw new ReportParseError("Not a JUnit report: expected a root element of testsuites or testsuite.");
  }

  const results: ParsedResult[] = [];
  for (const suite of suites) collect(suite, results);
  return requireResults(results);
}
