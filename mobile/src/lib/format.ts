import type { ScoreLabel } from "./types";

// Mirrors src/lib/score-label.ts in the web app, so both show the same numbers (REQ-SCORE-007, 008).
export function toPercent(score: number): number {
  return Math.min(100, Math.max(0, Math.round(score * 100)));
}

export function formatScore(score: number | null): string {
  return score === null ? "Not enough data" : `${toPercent(score)}%`;
}

export function scoreLabel(score: number | null): ScoreLabel | null {
  if (score === null) return null;
  const percent = toPercent(score);
  if (percent >= 10) return "Flaky";
  if (percent >= 1) return "Watch";
  return "Stable";
}

/** "Last updated" text for cached data (REQ-MOB-003). */
export function formatUpdated(iso: string, now = new Date()): string {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "Updated just now";
  if (minutes < 60) return `Updated ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Updated ${hours} h ago`;
  const days = Math.floor(hours / 24);
  return `Updated ${days} ${days === 1 ? "day" : "days"} ago`;
}
