/**
 * Replaces the "demo-shop" project's data with fresh synthetic runs for the last 30 days.
 * Safe to run repeatedly; it never touches other projects. Usage: npm run db:seed-demo
 */
import "dotenv/config";
import { DEMO_PROJECT_SLUG } from "../src/lib/default-project";
import { generateDemoRuns } from "../src/lib/demo-data";
import { createDb } from "../src/server/db";
import { saveRun } from "../src/server/runs";
import { generateToken, hashToken } from "../src/server/tokens";

const SLUG = DEMO_PROJECT_SLUG;

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  const db = createDb(url);

  // The demo project accepts no uploads: its token is random and thrown away.
  const project = await db.project.upsert({
    where: { slug: SLUG },
    update: {},
    create: { name: "Demo shop", slug: SLUG, tokenHash: hashToken(generateToken()) },
  });
  await db.run.deleteMany({ where: { projectId: project.id } });
  await db.test.deleteMany({ where: { projectId: project.id } });

  const runs = generateDemoRuns(new Date());
  for (const run of runs) await saveRun(db, project.id, run.metadata, run.results);

  await db.$disconnect();
  console.log(`Seeded ${runs.length} synthetic runs into "${SLUG}".`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
