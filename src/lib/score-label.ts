/**
 * Display helpers for flaky scores. See specs/02-flaky-score.md.
 * A score is a fraction from 0 to 1, or null when there is not enough data (REQ-SCORE-002).
 */

export type ScoreLabel = "Flaky" | "Watch" | "Stable";

/** Rounds a score to a whole percentage between 0 and 100 (REQ-SCORE-007). */
export function toPercent(score: number): number {
  const percent = Math.round(score * 100);
  return Math.min(100, Math.max(0, percent));
}

export function formatScore(score: number | null): string {
  if (score === null) return "Not enough data";
  return `${toPercent(score)}%`;
}

/** Labels use the rounded percentage so they always match the displayed number (REQ-SCORE-008). */
export function scoreLabel(score: number | null): ScoreLabel | null {
  if (score === null) return null;
  const percent = toPercent(score);
  if (percent >= 10) return "Flaky";
  if (percent >= 1) return "Watch";
  return "Stable";
}
