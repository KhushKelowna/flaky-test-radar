import { connection } from "next/server";
import { getDb } from "@/server/db";
import { testDetailResponse } from "@/server/read-api";

/** GET /api/tests/<id> (REQ-MOB-007). */
export async function GET(_request: Request, { params }: RouteContext<"/api/tests/[id]">) {
  await connection();
  const { id } = await params;
  return testDetailResponse(getDb(), id, new Date());
}
