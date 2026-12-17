/** Synthetic preview data for the landing page (REQ-GEN-002). Not real test results. */
export type SampleTest = {
  id: string;
  name: string;
  suite: string;
  score: number | null;
  lastFailure: string | null;
};

export const sampleTests: SampleTest[] = [
  { id: "t1", name: "checkout applies discount code", suite: "web/checkout", score: 0.42, lastFailure: "2026-12-16" },
  { id: "t2", name: "dashboard loads chart after login", suite: "web/dashboard", score: 0.18, lastFailure: "2026-12-15" },
  { id: "t3", name: "upload rejects files over 10 MB", suite: "api/ingest", score: 0.06, lastFailure: "2026-12-09" },
  { id: "t4", name: "profile avatar updates on save", suite: "mobile/profile", score: 0.0, lastFailure: null },
  { id: "t5", name: "search shows empty state", suite: "web/search", score: null, lastFailure: null },
];
