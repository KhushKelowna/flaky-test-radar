import { z } from "zod";
import { ReportParseError, requireResults, trimMessage, type ParsedResult, type ResultStatus } from "./types";

const errorSchema = z.object({ message: z.string().optional() }).loose();

const resultSchema = z
  .object({
    status: z.string(),
    duration: z.number().optional(),
    error: errorSchema.optional(),
    errors: z.array(errorSchema).optional(),
  })
  .loose();

const specSchema = z
  .object({
    title: z.string(),
    tests: z.array(z.object({ projectName: z.string().optional(), results: z.array(resultSchema) }).loose()),
  })
  .loose();

type Suite = { title: string; file?: string; specs?: z.infer<typeof specSchema>[]; suites?: Suite[] };

const suiteSchema: z.ZodType<Suite> = z.lazy(() =>
  z
    .object({
      title: z.string(),
      file: z.string().optional(),
      specs: z.array(specSchema).optional(),
      suites: z.array(suiteSchema).optional(),
    })
    .loose(),
);

const reportSchema = z.object({ suites: z.array(suiteSchema) }).loose();

const STATUS_MAP: Record<string, ResultStatus> = {
  passed: "passed",
  failed: "failed",
  timedOut: "failed",
  interrupted: "failed",
  skipped: "skipped",
};

function collect(suite: Suite, path: string[], out: ParsedResult[]): void {
  // The top-level suite's title is the file name; use the full file path instead.
  const here = path.length === 0 ? [suite.file ?? suite.title] : [...path, suite.title];
  for (const spec of suite.specs ?? []) {
    // The same test in two browsers is two tests, or a browser bug would look like a flake (REQ-INGEST-010).
    const severalProjects = new Set(spec.tests.map((test) => test.projectName ?? "")).size > 1;
    for (const test of spec.tests) {
      const name = severalProjects && test.projectName ? `${spec.title} [${test.projectName}]` : spec.title;
      for (const result of test.results) {
        const status = STATUS_MAP[result.status];
        if (!status) throw new ReportParseError(`Unknown Playwright result status "${result.status}".`);
        const message = result.error?.message ?? result.errors?.find((e) => e.message)?.message;
        out.push({
          suite: here.join(" › "),
          name,
          status,
          durationMs: result.duration === undefined ? null : Math.round(result.duration),
          failureMessage: status === "failed" ? trimMessage(message) : null,
        });
      }
    }
  }
  for (const child of suite.suites ?? []) collect(child, here, out);
}

/** Parses Playwright JSON reporter output into one result per attempt. See specs/01-ingest.md. */
export function parsePlaywright(json: string): ParsedResult[] {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new ReportParseError("Invalid JSON.");
  }
  const parsed = reportSchema.safeParse(data);
  if (!parsed.success) {
    throw new ReportParseError("Not a Playwright JSON report: expected a top-level suites array.");
  }
  const results: ParsedResult[] = [];
  for (const suite of parsed.data.suites) collect(suite, [], results);
  return requireResults(results);
}
