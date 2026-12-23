import type { ScoreLabel } from "@/lib/score-label";

const styles: Record<ScoreLabel, string> = {
  Flaky: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  Watch: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  Stable: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
};

/** The label is always written out, so colour is never the only signal (REQ-DASH-007). */
export function LabelBadge({ label }: { label: ScoreLabel | null }) {
  if (!label) return <span className="text-zinc-500 dark:text-zinc-400">Not enough data</span>;
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${styles[label]}`}>{label}</span>;
}
