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

export function trimMessage(message: string | null | undefined): string | null {
  if (message === null || message === undefined) return null;
  const trimmed = message.trim();
  if (trimmed === "") return null;
  return trimmed.slice(0, MAX_FAILURE_MESSAGE_LENGTH);
}

export function requireResults(results: ParsedResult[]): ParsedResult[] {
  if (results.length === 0) throw new ReportParseError("The report contains no test results.");
  return results;
}
