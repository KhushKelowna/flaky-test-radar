import { describe, expect, it } from "vitest";
import { MAX_UPLOAD_BYTES, parseUploadRequest, type UploadRequestInput } from "./upload-request";

const junit = `<testsuite name="s"><testcase name="a"/><testcase name="b"><failure message="boom"/></testcase></testsuite>`;
const NOW = new Date("2026-12-17T12:00:00Z");

function input(overrides: Partial<UploadRequestInput> = {}): UploadRequestInput {
  return {
    authorization: "Bearer ftr_secret",
    contentType: "application/xml",
    body: junit,
    searchParams: new URLSearchParams({
      commit: "abc1234",
      branch: "main",
      runUrl: "https://github.com/acme/app/actions/runs/1",
      startedAt: "2026-12-17T10:00:00Z",
    }),
    now: NOW,
    ...overrides,
  };
}

describe("parseUploadRequest", () => {
  it("REQ-INGEST-001: accepts a bearer token and returns it for lookup", () => {
    const result = parseUploadRequest(input());
    expect(result.ok && result.token).toBe("ftr_secret");
  });

  it("REQ-INGEST-001: returns 401 when the token is missing or not a bearer token", () => {
    expect(parseUploadRequest(input({ authorization: null }))).toMatchObject({ ok: false, status: 401 });
    expect(parseUploadRequest(input({ authorization: "Basic abc" }))).toMatchObject({ ok: false, status: 401 });
    expect(parseUploadRequest(input({ authorization: "Bearer " }))).toMatchObject({ ok: false, status: 401 });
  });

  it("REQ-INGEST-005: returns 413 when the body is over 10 MB", () => {
    const body = "x".repeat(MAX_UPLOAD_BYTES + 1);
    expect(parseUploadRequest(input({ body }))).toMatchObject({ ok: false, status: 413 });
  });

  it("REQ-INGEST-005: measures size in bytes, not characters", () => {
    const body = "é".repeat(MAX_UPLOAD_BYTES / 2 + 1); // 2 bytes each in UTF-8
    expect(parseUploadRequest(input({ body }))).toMatchObject({ ok: false, status: 413 });
  });

  it("REQ-INGEST-002: picks the parser from Content-Type, ignoring parameters such as charset", () => {
    expect(parseUploadRequest(input({ contentType: "text/xml; charset=utf-8" })).ok).toBe(true);
    const playwright = JSON.stringify({
      suites: [{ title: "a.spec.ts", file: "a.spec.ts", specs: [{ title: "t", tests: [{ results: [{ status: "passed" }] }] }] }],
    });
    const result = parseUploadRequest(input({ contentType: "application/json", body: playwright }));
    expect(result.ok && result.results).toHaveLength(1);
  });

  it("REQ-INGEST-002: returns 415 for any other Content-Type", () => {
    expect(parseUploadRequest(input({ contentType: "text/plain" }))).toMatchObject({ ok: false, status: 415 });
    expect(parseUploadRequest(input({ contentType: null }))).toMatchObject({ ok: false, status: 415 });
  });

  it("REQ-INGEST-003: reads run metadata from the query string", () => {
    const result = parseUploadRequest(input());
    expect(result.ok && result.metadata).toEqual({
      commitSha: "abc1234",
      branch: "main",
      runUrl: "https://github.com/acme/app/actions/runs/1",
      startedAt: new Date("2026-12-17T10:00:00Z"),
    });
  });

  it("REQ-INGEST-003: defaults startedAt to the upload time", () => {
    const params = input().searchParams;
    params.delete("startedAt");
    const result = parseUploadRequest(input({ searchParams: params }));
    expect(result.ok && result.metadata.startedAt).toEqual(NOW);
  });

  it("REQ-INGEST-003: returns 400 naming each missing or invalid parameter", () => {
    const result = parseUploadRequest(
      input({ searchParams: new URLSearchParams({ runUrl: "not a url", startedAt: "yesterday" }) }),
    );
    expect(result).toMatchObject({ ok: false, status: 400 });
    if (!result.ok) {
      for (const field of ["commit", "branch", "runUrl", "startedAt"]) expect(result.error).toContain(field);
    }
  });

  it("REQ-INGEST-004: returns 400 with the parser's message for an unreadable report", () => {
    const result = parseUploadRequest(input({ body: "<testsuite>" }));
    expect(result).toMatchObject({ ok: false, status: 400 });
    if (!result.ok) expect(result.error).toMatch(/Invalid XML/);
  });

  it("REQ-INGEST-014: returns 400 for a report with no results", () => {
    expect(parseUploadRequest(input({ body: `<testsuites/>` }))).toMatchObject({ ok: false, status: 400 });
  });
});
