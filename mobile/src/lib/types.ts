/** Shapes returned by the radar's read API (specs/04-mobile.md, REQ-MOB-005..008). Dates are ISO strings. */
export type ScoreLabel = "Flaky" | "Watch" | "Stable";

export type Project = { slug: string; name: string };

export type TestScore = {
  testId: string;
  suite: string;
  name: string;
  score: number | null;
  label: ScoreLabel | null;
  countedResults: number;
  repeatedCommits: number;
  flippedCommits: number;
  lastFailureAt: string | null;
};

export type HistoryEntry = {
  resultId: string;
  status: "passed" | "failed" | "skipped";
  commitSha: string;
  branch: string;
  runUrl: string;
  startedAt: string;
  durationMs: number | null;
};

export type TestDetail = {
  id: string;
  suite: string;
  name: string;
  project: Project;
  score: { score: number | null; label: ScoreLabel | null; countedResults: number };
  history: HistoryEntry[];
  latestFailure: { message: string | null; runUrl: string; startedAt: string; commitSha: string } | null;
};

export type ProjectsResponse = { generatedAt: string; projects: Project[] };
export type ProjectTestsResponse = { generatedAt: string; project: Project; tests: TestScore[] };
export type TestResponse = { generatedAt: string; test: TestDetail };
