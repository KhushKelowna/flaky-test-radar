import { describe, expect, it } from "vitest";
import { dailyPassRate } from "./pass-rate";

const NOW = new Date("2026-12-17T12:00:00Z");

describe("dailyPassRate", () => {
  it("REQ-DASH-001: returns one entry per UTC day for the last 30 days, oldest first", () => {
    const days = dailyPassRate([], NOW);
    expect(days).toHaveLength(30);
    expect(days[0].date).toBe("2026-11-18");
    expect(days[29].date).toBe("2026-12-17");
  });

  it("REQ-DASH-001: computes passed / (passed + failed) per day and ignores skipped", () => {
    const at = (iso: string, status: "passed" | "failed" | "skipped") => ({ startedAt: new Date(iso), status });
    const days = dailyPassRate(
      [
        at("2026-12-17T01:00:00Z", "passed"),
        at("2026-12-17T23:59:00Z", "passed"),
        at("2026-12-17T05:00:00Z", "failed"),
        at("2026-12-17T05:00:00Z", "skipped"),
        at("2026-12-16T10:00:00Z", "passed"),
      ],
      NOW,
    );
    expect(days[29]).toEqual({ date: "2026-12-17", passRate: 2 / 3, total: 3 });
    expect(days[28]).toEqual({ date: "2026-12-16", passRate: 1, total: 1 });
  });

  it("REQ-DASH-001: marks days with no results as null, not 0%", () => {
    expect(dailyPassRate([], NOW)[10]).toMatchObject({ passRate: null, total: 0 });
  });

  it("drops results outside the 30-day window", () => {
    const days = dailyPassRate([{ startedAt: new Date("2026-10-01T00:00:00Z"), status: "failed" }], NOW);
    expect(days.every((d) => d.total === 0)).toBe(true);
  });
});
