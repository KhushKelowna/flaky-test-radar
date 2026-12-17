import type { HistoryEntry } from "@/server/dashboard";

const STYLE = {
  passed: { cell: "bg-emerald-700", symbol: "✓", label: "Passed" },
  failed: { cell: "bg-red-700", symbol: "✕", label: "Failed" },
  skipped: { cell: "bg-zinc-500", symbol: "–", label: "Skipped" },
} as const;

/** Last results, oldest left and newest right (REQ-DASH-003). Each cell carries a symbol, not just colour (REQ-DASH-007). */
export function ResultStrip({ history }: { history: HistoryEntry[] }) {
  return (
    <ol data-testid="result-strip" className="flex flex-wrap gap-1" aria-label="Results, oldest first">
      {history.map((entry) => {
        const style = STYLE[entry.status];
        const when = entry.startedAt.toISOString().slice(0, 16).replace("T", " ");
        return (
          <li key={entry.resultId}>
            <a
              href={entry.runUrl}
              data-testid={`result-${entry.status}`}
              title={`${style.label} · ${when} UTC · ${entry.branch} @ ${entry.commitSha.slice(0, 7)}`}
              className={`flex h-7 w-5 items-center justify-center rounded-sm text-xs font-bold text-white ${style.cell}`}
            >
              <span aria-hidden="true">{style.symbol}</span>
              <span className="sr-only">{`${style.label}, ${when} UTC, commit ${entry.commitSha.slice(0, 7)}`}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}
