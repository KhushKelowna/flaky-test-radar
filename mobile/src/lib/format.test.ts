import { formatScore, formatUpdated, scoreLabel } from "./format";

describe("format", () => {
  it("REQ-MOB-002: formats scores and labels like the web (REQ-SCORE-007, 008)", () => {
    expect(formatScore(null)).toBe("Not enough data");
    expect(formatScore(0.123)).toBe("12%");
    expect(scoreLabel(0.095)).toBe("Flaky");
    expect(scoreLabel(0.094)).toBe("Watch");
    expect(scoreLabel(0.004)).toBe("Stable");
    expect(scoreLabel(null)).toBeNull();
  });

  it("REQ-MOB-003: describes when data was last updated", () => {
    const now = new Date("2026-12-17T12:00:00Z");
    expect(formatUpdated("2026-12-17T11:59:40Z", now)).toBe("Updated just now");
    expect(formatUpdated("2026-12-17T11:35:00Z", now)).toBe("Updated 25 min ago");
    expect(formatUpdated("2026-12-17T07:00:00Z", now)).toBe("Updated 5 h ago");
    expect(formatUpdated("2026-12-15T12:00:00Z", now)).toBe("Updated 2 days ago");
  });
});
