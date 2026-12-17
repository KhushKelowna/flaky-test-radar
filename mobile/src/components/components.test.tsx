import { fireEvent, render, screen } from "@testing-library/react-native";
import type { TestDetail, TestScore } from "../lib/types";
import { FlakyList } from "./flaky-list";
import { ProjectPicker } from "./project-picker";
import { TestDetailView } from "./test-detail-view";
import { UpdatedBanner } from "./updated-banner";

const score = (overrides: Partial<TestScore> = {}): TestScore => ({
  testId: "t1",
  suite: "checkout",
  name: "applies discount",
  score: 0.42,
  label: "Flaky",
  countedResults: 12,
  repeatedCommits: 4,
  flippedCommits: 2,
  lastFailureAt: "2026-12-16T10:00:00.000Z",
  ...overrides,
});

const detail: TestDetail = {
  id: "t1",
  suite: "checkout",
  name: "applies discount",
  project: { slug: "demo-shop", name: "Demo shop" },
  score: { score: 0.42, label: "Flaky", countedResults: 12 },
  history: [
    { resultId: "r1", status: "passed", commitSha: "aaaaaaa1", branch: "main", runUrl: "https://ci/1", startedAt: "2026-12-15T10:00:00.000Z", durationMs: 5 },
    { resultId: "r2", status: "failed", commitSha: "aaaaaaa1", branch: "main", runUrl: "https://ci/2", startedAt: "2026-12-16T10:00:00.000Z", durationMs: 5 },
  ],
  latestFailure: { message: "Expected 90 but got 100", runUrl: "https://ci/2", startedAt: "2026-12-16T10:00:00.000Z", commitSha: "aaaaaaa1" },
};

describe("FlakyList", () => {
  it("REQ-MOB-001, 004: lists tests with web-matching test IDs and opens one on tap", async () => {
    const onOpen = jest.fn();
    await render(<FlakyList tests={[score(), score({ testId: "t2", name: "steady", score: null, label: null })]} onOpen={onOpen} refreshing={false} onRefresh={jest.fn()} />);
    expect(screen.getByTestId("flaky-table")).toBeTruthy();
    expect(screen.getByTestId("flaky-row-t1")).toBeTruthy();
    expect(screen.getByText("42%")).toBeTruthy();
    expect(screen.getAllByText("Not enough data").length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByTestId("flaky-row-t1"));
    expect(onOpen).toHaveBeenCalledWith("t1");
  });

  it("REQ-MOB-001: shows an empty state", async () => {
    await render(<FlakyList tests={[]} onOpen={jest.fn()} refreshing={false} onRefresh={jest.fn()} />);
    expect(screen.getByTestId("empty-flaky")).toBeTruthy();
  });
});

describe("ProjectPicker", () => {
  it("REQ-MOB-001, 004: picks a project", async () => {
    const onSelect = jest.fn();
    await render(<ProjectPicker projects={[{ slug: "a", name: "A" }, { slug: "b", name: "B" }]} selected="a" onSelect={onSelect} />);
    expect(screen.getByTestId("filter-project")).toBeTruthy();
    expect(screen.getByTestId("filter-project-a").props.accessibilityState).toMatchObject({ selected: true });
    await fireEvent.press(screen.getByTestId("filter-project-b"));
    expect(onSelect).toHaveBeenCalledWith("b");
  });
});

describe("TestDetailView", () => {
  it("REQ-MOB-002, 004: shows score, label, result strip and latest failure", async () => {
    const onOpenRun = jest.fn();
    await render(<TestDetailView test={detail} onOpenRun={onOpenRun} />);
    expect(screen.getByTestId("test-name").props.children).toBe("applies discount");
    expect(screen.getByTestId("test-score")).toHaveTextContent(/42%/);
    expect(screen.getByText("Flaky")).toBeTruthy();
    expect(screen.getByTestId("result-strip")).toBeTruthy();
    expect(screen.getAllByTestId(/^result-(passed|failed)$/).map((n) => n.props.testID)).toEqual(["result-passed", "result-failed"]);
    expect(screen.getByTestId("latest-failure")).toHaveTextContent(/Expected 90 but got 100/);
    await fireEvent.press(screen.getByTestId("latest-failure-run"));
    expect(onOpenRun).toHaveBeenCalledWith("https://ci/2");
  });

  it("REQ-MOB-002: says when a test never failed", async () => {
    await render(<TestDetailView test={{ ...detail, latestFailure: null }} onOpenRun={jest.fn()} />);
    expect(screen.getByTestId("latest-failure")).toHaveTextContent(/No failures/);
  });
});

describe("UpdatedBanner", () => {
  it("REQ-MOB-003: shows the last updated time and an offline notice", async () => {
    const now = new Date("2026-12-17T12:00:00Z");
    await render(<UpdatedBanner updatedAt="2026-12-17T11:35:00Z" offline now={now} />);
    expect(screen.getByTestId("last-updated")).toHaveTextContent("Offline. Updated 25 min ago");
  });
});
