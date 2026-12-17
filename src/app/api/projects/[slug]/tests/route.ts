import { connection } from "next/server";
import { getDb } from "@/server/db";
import { projectTestsResponse } from "@/server/read-api";

/** GET /api/projects/<slug>/tests?branch= (REQ-MOB-006). */
export async function GET(request: Request, { params }: RouteContext<"/api/projects/[slug]/tests">) {
  await connection();
  const { slug } = await params;
  const branch = new URL(request.url).searchParams.get("branch") ?? undefined;
  return projectTestsResponse(getDb(), slug, { branch }, new Date());
}
