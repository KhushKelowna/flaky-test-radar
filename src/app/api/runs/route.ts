import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import { findProjectByToken, saveRun } from "@/server/runs";
import { MAX_UPLOAD_BYTES, parseUploadRequest } from "@/server/upload-request";

/** POST /api/runs: upload a test report from CI. See specs/01-ingest.md. */
export async function POST(request: Request) {
  // Reject early on the declared size, before reading the body (REQ-INGEST-005).
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "Report is larger than 10 MB." }, { status: 413 });
  }

  const parsed = parseUploadRequest({
    authorization: request.headers.get("authorization"),
    contentType: request.headers.get("content-type"),
    body: await request.text(),
    searchParams: new URL(request.url).searchParams,
    now: new Date(),
  });
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });

  const db = getDb();
  const project = await findProjectByToken(db, parsed.token);
  if (!project) return NextResponse.json({ error: "Invalid API token." }, { status: 401 });

  const saved = await saveRun(db, project.id, parsed.metadata, parsed.results);
  return NextResponse.json({ project: project.slug, ...saved }, { status: 201 });
}
