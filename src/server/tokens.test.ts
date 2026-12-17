import { describe, expect, it } from "vitest";
import { checkChosenToken, generateToken, hashToken } from "./tokens";

describe("tokens", () => {
  it("REQ-INGEST-001: stores tokens only as SHA-256 hashes", () => {
    expect(hashToken("ftr_x")).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken("ftr_x")).not.toContain("ftr_x");
  });

  it("REQ-INGEST-015: accepts generated tokens as chosen tokens", () => {
    expect(checkChosenToken(generateToken())).toBeNull();
  });

  it("REQ-INGEST-015: rejects missing, short or whitespace tokens", () => {
    expect(checkChosenToken(undefined)).toMatch(/not set/);
    expect(checkChosenToken("")).toMatch(/not set/);
    expect(checkChosenToken("a".repeat(31))).toMatch(/at least 32/);
    expect(checkChosenToken(`${"a".repeat(32)} b`)).toMatch(/whitespace/);
    expect(checkChosenToken("a".repeat(32))).toBeNull();
  });

  it("REQ-INGEST-015: rejects non-ASCII characters, which HTTP headers can mangle", () => {
    expect(checkChosenToken(`${"a".repeat(32)}£`)).toMatch(/ASCII/);
    expect(checkChosenToken(`${"a".repeat(32)}é`)).toMatch(/ASCII/);
    expect(checkChosenToken(`${"a".repeat(32)}!#%&*+-=?@^_~`)).toBeNull();
  });
});
