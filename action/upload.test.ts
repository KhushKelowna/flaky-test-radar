import { describe, expect, it } from "vitest";
import { buildUploadUrl, contentTypeFor, runUrlFromEnv } from "./upload.mjs";

describe("contentTypeFor", () => {
  it("REQ-INGEST-002: detects the format from the file extension", () => {
    expect(contentTypeFor("results/junit.xml", "auto")).toBe("application/xml");
    expect(contentTypeFor("results/report.JSON", "auto")).toBe("application/json");
  });

  it("uses an explicit format over the extension", () => {
    expect(contentTypeFor("report.txt", "junit")).toBe("application/xml");
    expect(contentTypeFor("report.txt", "playwright")).toBe("application/json");
  });

  it("fails clearly when the format cannot be detected", () => {
    expect(() => contentTypeFor("report.txt", "auto")).toThrow(/format: junit or format: playwright/);
    expect(() => contentTypeFor("a.xml", "cucumber")).toThrow(/Unknown format/);
  });
});

describe("runUrlFromEnv", () => {
  it("REQ-INGEST-006: includes the attempt, so a re-run is stored as a separate run", () => {
    expect(
      runUrlFromEnv({
        GITHUB_SERVER_URL: "https://github.com",
        GITHUB_REPOSITORY: "acme/app",
        GITHUB_RUN_ID: "123",
        GITHUB_RUN_ATTEMPT: "2",
      }),
    ).toBe("https://github.com/acme/app/actions/runs/123/attempts/2");
  });

  it("defaults the attempt to 1", () => {
    expect(runUrlFromEnv({ GITHUB_SERVER_URL: "https://github.com", GITHUB_REPOSITORY: "a/b", GITHUB_RUN_ID: "9" })).toMatch(
      /attempts\/1$/,
    );
  });
});

describe("buildUploadUrl", () => {
  it("REQ-INGEST-003: puts run metadata in the query string and trims a trailing slash", () => {
    const url = new URL(
      buildUploadUrl("https://radar.example/", {
        commit: "abc",
        branch: "feature/x y",
        runUrl: "https://github.com/a/b/actions/runs/1/attempts/1",
      }),
    );
    expect(url.origin + url.pathname).toBe("https://radar.example/api/runs");
    expect(url.searchParams.get("branch")).toBe("feature/x y");
    expect(url.searchParams.get("commit")).toBe("abc");
    expect(url.searchParams.has("startedAt")).toBe(false);
  });

  it("adds startedAt when given", () => {
    const url = new URL(buildUploadUrl("https://r.example", { commit: "a", branch: "b", runUrl: "https://x.example", startedAt: "2026-12-17T10:00:00Z" }));
    expect(url.searchParams.get("startedAt")).toBe("2026-12-17T10:00:00Z");
  });
});
