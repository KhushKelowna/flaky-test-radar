import { describe, expect, it } from "vitest";
import { formatScore, scoreLabel } from "./score-label";

describe("formatScore", () => {
  it("REQ-SCORE-007: shows a fraction as a whole percentage", () => {
    expect(formatScore(0.123)).toBe("12%");
    expect(formatScore(0.125)).toBe("13%");
  });

  it("REQ-SCORE-007: clamps to the 0 to 100 range", () => {
    expect(formatScore(-0.2)).toBe("0%");
    expect(formatScore(1.4)).toBe("100%");
  });

  it("REQ-SCORE-002: shows 'Not enough data' when there is no score", () => {
    expect(formatScore(null)).toBe("Not enough data");
  });
});

describe("scoreLabel", () => {
  it("REQ-SCORE-008: labels 10% and above as Flaky", () => {
    expect(scoreLabel(0.1)).toBe("Flaky");
    expect(scoreLabel(0.87)).toBe("Flaky");
  });

  it("REQ-SCORE-008: labels 1% to 9% as Watch", () => {
    expect(scoreLabel(0.01)).toBe("Watch");
    expect(scoreLabel(0.094)).toBe("Watch");
  });

  it("REQ-SCORE-008: labels values that round to 0% as Stable", () => {
    expect(scoreLabel(0)).toBe("Stable");
    expect(scoreLabel(0.004)).toBe("Stable");
  });

  it("REQ-SCORE-008: uses the rounded percentage at the boundary", () => {
    // 9.6% displays as 10%, so the label must agree with what the user sees.
    expect(scoreLabel(0.096)).toBe("Flaky");
  });

  it("REQ-SCORE-002: returns null when there is no score", () => {
    expect(scoreLabel(null)).toBeNull();
  });
});
