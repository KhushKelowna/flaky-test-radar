// Uploads a JUnit XML or Playwright JSON report to Flaky Test Radar (REQ-INGEST-007).
// No dependencies: runs on the Node.js that GitHub-hosted runners already have.
import { appendFileSync, readFileSync, statSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** @param {string} path @param {string} format */
export function contentTypeFor(path, format) {
  if (format === "junit") return "application/xml";
  if (format === "playwright") return "application/json";
  if (format !== "auto") throw new Error(`Unknown format "${format}". Use auto, junit or playwright.`);
  const lower = path.toLowerCase();
  if (lower.endsWith(".xml")) return "application/xml";
  if (lower.endsWith(".json")) return "application/json";
  throw new Error(`Cannot detect the report format of "${path}". Set format: junit or format: playwright.`);
}

/** @param {Record<string, string | undefined>} env */
export function runUrlFromEnv(env) {
  const attempt = env.GITHUB_RUN_ATTEMPT || "1";
  return `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}/attempts/${attempt}`;
}

/**
 * @param {string} radarUrl
 * @param {{ commit: string, branch: string, runUrl: string, startedAt?: string }} meta
 */
export function buildUploadUrl(radarUrl, meta) {
  const params = new URLSearchParams({ commit: meta.commit, branch: meta.branch, runUrl: meta.runUrl });
  if (meta.startedAt) params.set("startedAt", meta.startedAt);
  return `${radarUrl.replace(/\/+$/, "")}/api/runs?${params}`;
}

async function main() {
  const env = process.env;
  const input = (name) => (env[`INPUT_${name}`] ?? "").trim();
  const failOnError = input("FAIL_ON_ERROR") === "true";

  const fail = (message) => {
    if (failOnError) {
      console.log(`::error::${message}`);
      process.exitCode = 1;
    } else {
      console.log(`::warning::${message} (set fail-on-error: true to fail the job)`);
    }
  };

  try {
    const token = input("TOKEN");
    if (!token) return fail("No API token. Pass token: ${{ secrets.FLAKY_RADAR_TOKEN }}.");
    console.log(`::add-mask::${token}`);

    const path = input("REPORT");
    statSync(path); // throws a clear ENOENT if the report is missing
    const url = buildUploadUrl(input("RADAR_URL"), {
      commit: input("COMMIT"),
      branch: input("BRANCH"),
      runUrl: input("RUN_URL") || runUrlFromEnv(env),
      startedAt: input("STARTED_AT") || undefined,
    });

    const response = await fetch(url, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": contentTypeFor(path, input("FORMAT") || "auto") },
      body: readFileSync(path),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return fail(`Upload failed with HTTP ${response.status}: ${body.error ?? "no details"}`);

    const line = `Flaky Test Radar: ${body.passed} passed, ${body.failed} failed, ${body.skipped} skipped${body.replaced ? " (replaced an earlier upload)" : ""}.`;
    console.log(line);
    if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${line}\n`);
  } catch (error) {
    fail(`Upload failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
