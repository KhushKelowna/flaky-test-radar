/**
 * Creates a project and prints its API token once.
 * Usage: npm run project:create -- "Project name" project-slug
 */
import "dotenv/config";
import { createDb } from "../src/server/db";
import { generateToken, hashToken } from "../src/server/tokens";

async function main() {
  const [name, slug] = process.argv.slice(2);
  if (!name || !slug || !/^[a-z0-9-]+$/.test(slug)) {
    console.error('Usage: npm run project:create -- "Project name" project-slug  (slug: a-z, 0-9, -)');
    process.exit(1);
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  const db = createDb(url);
  const token = generateToken();
  await db.project.create({ data: { name, slug, tokenHash: hashToken(token) } });
  await db.$disconnect();
  console.log(`Created project "${name}" (${slug}).`);
  console.log(`API token (shown once, store it as a CI secret): ${token}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
