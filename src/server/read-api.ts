/** Read-only JSON for the mobile app (REQ-MOB-005..008). Route handlers in src/app/api delegate here. */
import { getTestDetail, listProjects } from "./dashboard";
import type { Db } from "./db";
import { getProjectScores } from "./scores";

const MAX_TESTS = 100;

function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "access-control-allow-origin": "*", "cache-control": "no-store" },
  });
}

export async function projectsResponse(db: Db, now: Date): Promise<Response> {
  const projects = await listProjects(db);
  return json({ generatedAt: now.toISOString(), projects: projects.map(({ slug, name }) => ({ slug, name })) });
}

export async function projectTestsResponse(
  db: Db,
  slug: string,
  options: { branch?: string },
  now: Date,
): Promise<Response> {
  const project = await db.project.findUnique({ where: { slug }, select: { id: true, slug: true, name: true } });
  if (!project) return json({ error: `Unknown project "${slug}".` }, 404);
  const scores = await getProjectScores(db, project.id, now, { branch: options.branch || undefined });
  return json({
    generatedAt: now.toISOString(),
    project: { slug: project.slug, name: project.name },
    tests: scores.slice(0, MAX_TESTS),
  });
}

export async function testDetailResponse(db: Db, testId: string, now: Date): Promise<Response> {
  const test = await getTestDetail(db, testId, now);
  if (!test) return json({ error: "Unknown test." }, 404);
  return json({ generatedAt: now.toISOString(), test });
}
