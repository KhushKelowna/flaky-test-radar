import { describe, expect, it } from "vitest";
import { chooseProject } from "./default-project";

const grid = { slug: "cloud-test-grid" };
const demo = { slug: "demo-shop" };
const radar = { slug: "flaky-test-radar" };

describe("chooseProject", () => {
  it("REQ-DASH-012: opens the demo project when the URL names none, wherever it sorts", () => {
    expect(chooseProject([grid, demo, radar], undefined)).toBe(demo);
  });

  it("REQ-DASH-012: opens the first project when there is no demo project", () => {
    expect(chooseProject([grid, radar], undefined)).toBe(grid);
  });

  it("REQ-DASH-012: treats an unknown project in the URL as none", () => {
    expect(chooseProject([grid, demo], "gone")).toBe(demo);
  });

  it("REQ-DASH-005: keeps the project named in the URL", () => {
    expect(chooseProject([grid, demo, radar], "flaky-test-radar")).toBe(radar);
  });

  it("REQ-DASH-006: returns nothing when there are no projects", () => {
    expect(chooseProject([], "demo-shop")).toBeUndefined();
  });
});
