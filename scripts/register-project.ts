/**
 * Creates or updates a project whose API token you chose yourself, e.g. a CI secret,
 * so the token is never printed (REQ-INGEST-015). Re-running rotates the stored hash.
 * Usage: FLAKY_RADAR_TOKEN=... npm run project:register -- "Project name" project-slug
 */
import "dotenv/config";
import { createDb } from "../src/server/db";
import { checkChosenToken, hashToken } from "../src/server/tokens";

async function main() {
  const [name, slug] = process.argv.slice(2);
  if (!name || !slug || !/^[a-z0-9-]+$/.test(slug)) {
    console.error('Usage: npm run project:register -- "Project name" project-slug  (slug: a-z, 0-9, -)');
    process.exit(1);
  }
  const token = process.env.FLAKY_RADAR_TOKEN;
  const problem = checkChosenToken(token);
  if (problem) throw new Error(`FLAKY_RADAR_TOKEN: ${problem}`);
  if (slug === "demo-shop") throw new Error("demo-shop is reserved for synthetic demo data.");
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");

  const db = createDb(url);
  const tokenHash = hashToken(token!);
  await db.project.upsert({
    where: { slug },
    update: { name, tokenHash },
    create: { name, slug, tokenHash },
  });
  await db.$disconnect();
  console.log(`Registered project "${name}" (${slug}) with the token from FLAKY_RADAR_TOKEN.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
