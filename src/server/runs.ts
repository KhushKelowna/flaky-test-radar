import type { ParsedResult } from "@/lib/parsers/types";
import type { Db } from "./db";
import { hashToken } from "./tokens";
import type { RunMetadata } from "./upload-request";

export type SavedRun = { runId: string; passed: number; failed: number; skipped: number; replaced: boolean };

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
    const deleted = await tx.run.deleteMany({ where: { projectId, runUrl: metadata.runUrl } });

    const keys = new Map<string, { suite: string; name: string }>();
    for (const r of results) keys.set(`${r.suite}\u0000${r.name}`, { suite: r.suite, name: r.name });

    await tx.test.createMany({
      data: [...keys.values()].map((k) => ({ projectId, ...k })),
      skipDuplicates: true,
    });
    const tests = await tx.test.findMany({
      where: { projectId, OR: [...keys.values()] },
      select: { id: true, suite: true, name: true },
    });
    const testIds = new Map(tests.map((t) => [`${t.suite}\u0000${t.name}`, t.id]));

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
  });
}
