import Link from "next/link";
import { LabelBadge } from "@/components/label-badge";
import { formatScore, scoreLabel } from "@/lib/score-label";
import { sampleTests } from "@/lib/sample-data";

const roadmap = [
  { step: "Scaffold, CLAUDE.md, specs and CI", done: true },
  { step: "Ingest API for JUnit XML and Playwright JSON", done: true },
  { step: "Flaky score algorithm, test-first", done: true },
  { step: "Dashboard: trends, top flaky tests, test history", done: true },
  { step: "Demo data and live deploy", done: true },
  { step: "GitHub Action to upload results", done: true },
  { step: "Expo mobile companion app", done: true },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-6 py-16">
      <header className="flex flex-col gap-4">
        <p className="text-sm font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Flaky Test Radar</p>
        <h1 data-testid="hero-title" className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Find the tests that lie to you.
        </h1>
        <p className="max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">
          Collect results from every CI run, score each test for flakiness, and fix the worst
          offenders first. Built in the open with Claude Code.
        </p>
        <Link
          href="/dashboard"
          data-testid="open-dashboard"
          className="w-fit rounded-md bg-zinc-900 px-4 py-2 font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          Open the dashboard
        </Link>
      </header>

      <section aria-labelledby="preview-heading" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between">
          <h2 id="preview-heading" className="text-xl font-semibold">Top flaky tests</h2>
          <span className="text-sm text-zinc-500 dark:text-zinc-400">Preview with synthetic data</span>
        </div>
        {/* Focusable, so a keyboard user can scroll the table sideways on a small screen (REQ-DASH-010). */}
        <div role="region" aria-labelledby="preview-heading" tabIndex={0} data-testid="flaky-table-scroll" className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
          <table data-testid="flaky-table" className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Test</th>
                <th scope="col" className="px-4 py-3 font-medium">Score</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Last failure</th>
              </tr>
            </thead>
            <tbody>
              {sampleTests.map((test) => {
                const label = scoreLabel(test.score);
                return (
                  <tr key={test.id} data-testid={`flaky-row-${test.id}`} className="border-t border-zinc-200 dark:border-zinc-800">
                    <td className="px-4 py-3">
                      <div className="font-medium">{test.name}</div>
                      <div className="font-mono text-xs text-zinc-500 dark:text-zinc-400">{test.suite}</div>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{formatScore(test.score)}</td>
                    <td className="px-4 py-3">
                      <LabelBadge label={label} />
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{test.lastFailure ?? "None"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="roadmap-heading" className="flex flex-col gap-4">
        <h2 id="roadmap-heading" className="text-xl font-semibold">Roadmap</h2>
        <ol data-testid="roadmap-list" className="flex flex-col gap-2">
          {roadmap.map((item, index) => (
            <li key={item.step} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                  item.done ? "bg-emerald-600 text-white" : "border border-zinc-300 text-zinc-500 dark:text-zinc-400 dark:border-zinc-700"
                }`}
              >
                {item.done ? "✓" : index + 1}
              </span>
              <span className={item.done ? "" : "text-zinc-600 dark:text-zinc-400"}>
                {item.step}
                <span className="sr-only">{item.done ? " (done)" : " (planned)"}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <footer className="mt-auto border-t border-zinc-200 pt-6 text-sm text-zinc-500 dark:text-zinc-400 dark:border-zinc-800">
        <a className="underline underline-offset-4" href="https://github.com/KhushKelowna/flaky-test-radar">
          Source on GitHub
        </a>
      </footer>
    </main>
  );
}
