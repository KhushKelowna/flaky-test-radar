import type { ScoreLabel } from "../lib/types";

export const colors = {
  text: "#18181b",
  muted: "#52525b",
  border: "#e4e4e7",
  surface: "#ffffff",
  background: "#fafafa",
  accent: "#2563eb",
};

/** Same palette as the web badges. The label is always written out, so colour is never the only signal. */
export const labelColors: Record<ScoreLabel, { bg: string; fg: string }> = {
  Flaky: { bg: "#fee2e2", fg: "#991b1b" },
  Watch: { bg: "#fef3c7", fg: "#78350f" },
  Stable: { bg: "#d1fae5", fg: "#065f46" },
};

export const statusStyle = {
  passed: { bg: "#047857", symbol: "✓", label: "Passed" },
  failed: { bg: "#b91c1c", symbol: "✕", label: "Failed" },
  skipped: { bg: "#71717a", symbol: "–", label: "Skipped" },
} as const;
