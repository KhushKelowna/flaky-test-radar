import type { ParsedResult } from "@/lib/parsers/types";
import type { Db } from "./db";
import { hashToken } from "./tokens";
import type { RunMetadata } from "./upload-request";

export type SavedRun = { runId: string; passed: number; failed: number; skipped: number; replaced: boolean };

/** PostgreSQL takes at most 65,535 values in one query (REQ-INGEST-005). */
const SUITES_PER_QUERY = 10_000;
/** A 10 MB report can take longer than Prisma's default of 5 seconds. */
const SAVE_TIMEOUT_MS = 30_000;

export async function findProjectByToken(db: Db, token: string) {
  return db.project.findUnique({ where: { tokenHash: hashToken(token) }, select: { id: true, slug: true } });
}

/**
 * Stores a run and its results in one transaction. An earlier upload with the same run URL is
 * deleted first, so re-uploads replace instead of duplicating (REQ-INGEST-006).
 */
export async function saveRun(
  db: Db,
  projectId: string,
  metadata: RunMetadata,
  results: ParsedResult[],
): Promise<SavedRun> {
  return db.$transaction(async (tx) => {
    // Two uploads of one run at the same time take turns, so the second replaces the first.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${projectId} ${metadata.runUrl}`}, 0))`;
    const deleted = await tx.run.deleteMany({ where: { projectId, runUrl: metadata.runUrl } });

    const keys = new Map<string, { suite: string; name: string }>();
    for (const r of results) keys.set(`${r.suite}\u0000${r.name}`, { suite: r.suite, name: r.name });

    await tx.test.createMany({
      data: [...keys.values()].map((k) => ({ projectId, ...k })),
      skipDuplicates: true,
    });
    const testIds = new Map<string, string>();
    const suites = [...new Set(results.map((r) => r.suite))];
    for (let i = 0; i < suites.length; i += SUITES_PER_QUERY) {
      const tests = await tx.test.findMany({
        where: { projectId, suite: { in: suites.slice(i, i + SUITES_PER_QUERY) } },
        select: { id: true, suite: true, name: true },
      });
      for (const t of tests) testIds.set(`${t.suite}\u0000${t.name}`, t.id);
    }

    const run = await tx.run.create({ data: { projectId, ...metadata }, select: { id: true } });

    await tx.result.createMany({
      data: results.map((r) => ({
        runId: run.id,
        testId: testIds.get(`${r.suite}\u0000${r.name}`)!,
        status: r.status,
        durationMs: r.durationMs,
        failureMessage: r.failureMessage,
      })),
    });

    const count = (status: ParsedResult["status"]) => results.filter((r) => r.status === status).length;
    return {
      runId: run.id,
      passed: count("passed"),
      failed: count("failed"),
      skipped: count("skipped"),
      replaced: deleted.count > 0,
    };
  }, { timeout: SAVE_TIMEOUT_MS });
}
