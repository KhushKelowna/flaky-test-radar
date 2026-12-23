import { z } from "zod";
import { parseJUnit } from "@/lib/parsers/junit";
import { parsePlaywright } from "@/lib/parsers/playwright";
import { ReportParseError, type ParsedResult } from "@/lib/parsers/types";

/** REQ-INGEST-005 */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export type UploadRequestInput = {
  authorization: string | null;
  contentType: string | null;
  body: string;
  searchParams: URLSearchParams;
  now: Date;
};

export type RunMetadata = {
  commitSha: string;
  branch: string;
  runUrl: string;
  startedAt: Date;
};

export type UploadRequest =
  | { ok: true; token: string; metadata: RunMetadata; results: ParsedResult[] }
  | { ok: false; status: 400 | 401 | 413 | 415; error: string };

const PARSERS: Record<string, (body: string) => ParsedResult[]> = {
  "application/xml": parseJUnit,
  "text/xml": parseJUnit,
  "application/json": parsePlaywright,
};

const NUL_MESSAGE = "must not contain a NUL character";
const hasNoNul = (value: string) => !value.includes("\u0000");

const metadataSchema = z.object({
  commit: z.string().trim().min(1, "is required").max(100).refine(hasNoNul, NUL_MESSAGE),
  branch: z.string().trim().min(1, "is required").max(255).refine(hasNoNul, NUL_MESSAGE),
  // Public pages link to it, so schemes such as javascript: are refused (REQ-INGEST-003).
  runUrl: z.url({ protocol: /^https?$/, error: "must be an http or https URL" }).max(2000).refine(hasNoNul, NUL_MESSAGE),
  startedAt: z.iso.datetime({ offset: true, message: "must be an ISO 8601 date-time" }).optional(),
});

function bearerToken(header: string | null): string | null {
  const match = header?.match(/^Bearer\s+(\S+)$/i);
  return match ? match[1] : null;
}

/**
 * Validates an upload without touching the database. Checks run cheapest first, so an
 * unauthenticated or oversized request never reaches the parser. See specs/01-ingest.md.
 */
export function parseUploadRequest(input: UploadRequestInput): UploadRequest {
  const token = bearerToken(input.authorization);
  if (!token) return { ok: false, status: 401, error: "Missing API token. Send Authorization: Bearer <token>." };

  if (Buffer.byteLength(input.body, "utf8") > MAX_UPLOAD_BYTES) {
    return { ok: false, status: 413, error: "Report is larger than 10 MB." };
  }

  const mediaType = input.contentType?.split(";")[0].trim().toLowerCase() ?? "";
  const parse = PARSERS[mediaType];
  if (!parse) {
    return {
      ok: false,
      status: 415,
      error: "Unsupported Content-Type. Use application/xml for JUnit or application/json for Playwright.",
    };
  }

  const params = metadataSchema.safeParse({
    commit: input.searchParams.get("commit") ?? "",
    branch: input.searchParams.get("branch") ?? "",
    runUrl: input.searchParams.get("runUrl") ?? "",
    startedAt: input.searchParams.get("startedAt") ?? undefined,
  });
  if (!params.success) {
    const problems = params.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`);
    return { ok: false, status: 400, error: `Invalid query parameters: ${problems.join("; ")}.` };
  }

  let results: ParsedResult[];
  try {
    results = parse(input.body);
  } catch (error) {
    if (error instanceof ReportParseError) return { ok: false, status: 400, error: error.message };
    throw error;
  }

  return {
    ok: true,
    token,
    metadata: {
      commitSha: params.data.commit,
      branch: params.data.branch,
      runUrl: params.data.runUrl,
      startedAt: params.data.startedAt ? new Date(params.data.startedAt) : input.now,
    },
    results,
  };
}
