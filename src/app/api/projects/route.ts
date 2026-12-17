import { connection } from "next/server";
import { getDb } from "@/server/db";
import { projectsResponse } from "@/server/read-api";

/** GET /api/projects (REQ-MOB-005). */
export async function GET() {
  await connection();
  return projectsResponse(getDb(), new Date());
}
