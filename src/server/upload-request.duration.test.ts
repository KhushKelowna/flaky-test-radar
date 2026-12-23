// Written by Claude from a bug report: https://github.com/KhushKelowna/bug-to-test/issues/3
import { describe, expect, it } from "vitest";
import { parseUploadRequest } from "./upload-request";

describe("uploading a JUnit report with a slow test", () => {
  it("REQ-INGEST-017: keeps the duration when the time has a thousands comma", () => {
    const upload = parseUploadRequest({
      authorization: "Bearer test-token",
      contentType: "application/xml",
      body: `<testsuite name="s"><testcase name="slow test" time="1,234.567"/></testsuite>`,
      searchParams: new URLSearchParams({
        commit: "abc123",
        branch: "main",
        runUrl: "https://ci.example.com/runs/1",
      }),
      now: new Date("2026-01-01T00:00:00Z"),
    });

    expect(upload).toMatchObject({ ok: true, results: [{ name: "slow test", durationMs: 1234567 }] });
  });
});
