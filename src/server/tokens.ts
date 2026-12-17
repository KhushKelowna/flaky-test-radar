import { createHash, randomBytes } from "node:crypto";

/** API tokens are stored only as SHA-256 hashes (REQ-INGEST-001). */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateToken(): string {
  return `ftr_${randomBytes(24).toString("base64url")}`;
}

export const MIN_CHOSEN_TOKEN_LENGTH = 32;

/** Validates a token chosen outside the app, e.g. a CI secret (REQ-INGEST-015). Returns an error or null. */
export function checkChosenToken(token: string | undefined): string | null {
  if (!token) return "The token is not set.";
  if (/\s/.test(token)) return "The token must not contain whitespace.";
  if (!/^[\x21-\x7e]+$/.test(token))
    return "The token must use printable ASCII only (letters, digits and symbols like -_!#), since HTTP headers can change other characters.";
  if (token.length < MIN_CHOSEN_TOKEN_LENGTH)
    return `The token must be at least ${MIN_CHOSEN_TOKEN_LENGTH} characters.`;
  return null;
}
