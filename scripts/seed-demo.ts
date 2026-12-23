/**
 * Replaces the "demo-shop" project's data with fresh synthetic runs for the last 30 days.
 * Safe to run repeatedly; it never touches other projects. Usage: npm run db:seed-demo
 */
import "dotenv/config";
import { DEMO_PROJECT_SLUG } from "../src/lib/default-project";
import { createDb } from "../src/server/db";
import { seedDemo } from "../src/server/demo";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  const db = createDb(url);
  const runs = await seedDemo(db, new Date());
  await db.$disconnect();
  console.log(`Seeded ${runs} synthetic runs into "${DEMO_PROJECT_SLUG}".`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
