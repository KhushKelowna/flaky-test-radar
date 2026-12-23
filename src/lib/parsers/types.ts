export type ResultStatus = "passed" | "failed" | "skipped";

export type ParsedResult = {
  suite: string;
  name: string;
  status: ResultStatus;
  durationMs: number | null;
  failureMessage: string | null;
};

/** Thrown when an uploaded report cannot be read. The message is safe to show to the uploader. */
export class ReportParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReportParseError";
  }
}

export const MAX_FAILURE_MESSAGE_LENGTH = 2000;

// CSI sequences such as "\u001b[31m", which Playwright and Jest put in failure messages.
const ANSI_CODES = /\u001b\[[0-?]*[ -/]*[@-~]/g;

/** Text the database can store: PostgreSQL rejects NUL characters (REQ-INGEST-016). */
export function withoutNul(text: string): string {
  return text.replaceAll("\u0000", "");
}

/** Removes terminal colour codes (REQ-INGEST-013). */
export function stripAnsi(text: string): string {
  return text.replace(ANSI_CODES, "");
}

export function trimMessage(message: string | null | undefined): string | null {
  if (message === null || message === undefined) return null;
  const trimmed = stripAnsi(withoutNul(message)).trim();
  if (trimmed === "") return null;
  return trimmed.slice(0, MAX_FAILURE_MESSAGE_LENGTH);
}

export function requireResults(results: ParsedResult[]): ParsedResult[] {
  if (results.length === 0) throw new ReportParseError("The report contains no test results.");
  return results.map((r) => ({ ...r, suite: withoutNul(r.suite), name: withoutNul(r.name) }));
}
