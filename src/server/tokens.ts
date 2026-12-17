import { createHash, randomBytes } from "node:crypto";

/** API tokens are stored only as SHA-256 hashes (REQ-INGEST-001). */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateToken(): string {
  return `ftr_${randomBytes(24).toString("base64url")}`;
}
