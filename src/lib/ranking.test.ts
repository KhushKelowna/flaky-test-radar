import { describe, expect, it } from "vitest";
import { sortByName, topFlaky } from "./ranking";

describe("sortByName", () => {
  it("REQ-MOB-009: sorts names ignoring upper and lower case", () => {
    const projects = [{ name: "Zeta" }, { name: "alpha" }, { name: "Beta" }];
    expect(sortByName(projects).map((p) => p.name)).toEqual(["alpha", "Beta", "Zeta"]);
  });

  it("REQ-MOB-009: keeps a stable order for names that differ only in case", () => {
    expect(sortByName([{ name: "demo", id: 1 }, { name: "Demo", id: 2 }]).map((p) => p.id)).toEqual([2, 1]);
  });

  it("REQ-MOB-009: does not change the input", () => {
    const projects = [{ name: "b" }, { name: "a" }];
    sortByName(projects);
    expect(projects.map((p) => p.name)).toEqual(["b", "a"]);
  });
});

describe("topFlaky", () => {
  const scored = (score: number | null, id: string) => ({ score, id });

  it("REQ-DASH-009: leaves out tests without a score", () => {
    expect(topFlaky([scored(0.5, "a"), scored(null, "b"), scored(0.1, "c")], 10).map((t) => t.id)).toEqual(["a", "c"]);
  });

  it("REQ-DASH-002: keeps at most n tests, in the given (flakiest first) order", () => {
    const tests = Array.from({ length: 12 }, (_, i) => scored(1 - i / 20, `t${i}`));
    expect(topFlaky(tests, 10).map((t) => t.id)).toEqual(tests.slice(0, 10).map((t) => t.id));
  });

  it("REQ-DASH-009: fills the list from scored tests even when unscored ones come first", () => {
    expect(topFlaky([scored(null, "x"), scored(null, "y"), scored(0.2, "z")], 2).map((t) => t.id)).toEqual(["z"]);
  });
});
