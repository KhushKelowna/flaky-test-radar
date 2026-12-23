import { DEMO_PROJECT_SLUG } from "@/lib/default-project";
import { generateDemoRuns } from "@/lib/demo-data";
import type { Db } from "./db";
import { saveRun } from "./runs";
import { generateToken, hashToken } from "./tokens";

/**
 * Replaces the demo project's runs with fresh synthetic ones for the last 30 days. Tests keep their
 * IDs, so links to them keep working (REQ-GEN-001). Never touches other projects.
 */
export async function seedDemo(db: Db, now: Date): Promise<number> {
  // The demo project accepts no uploads: its token is random and thrown away.
  const project = await db.project.upsert({
    where: { slug: DEMO_PROJECT_SLUG },
    update: {},
    create: { name: "Demo shop", slug: DEMO_PROJECT_SLUG, tokenHash: hashToken(generateToken()) },
  });
  await db.run.deleteMany({ where: { projectId: project.id } });

  const runs = generateDemoRuns(now);
  for (const run of runs) await saveRun(db, project.id, run.metadata, run.results);

  // Tests that are no longer part of the demo.
  await db.test.deleteMany({ where: { projectId: project.id, results: { none: {} } } });
  return runs.length;
}
