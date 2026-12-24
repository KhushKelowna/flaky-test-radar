import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LabelBadge } from "@/components/label-badge";
import { ResultStrip } from "@/components/result-strip";
import { formatScore } from "@/lib/score-label";
import { getTestDetail, HISTORY_LENGTH } from "@/server/dashboard";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "Test · Flaky Test Radar" };

type Params = Promise<{ id: string }>;

export default function TestPage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={<main className="mx-auto w-full max-w-5xl px-6 py-10 text-zinc-500 dark:text-zinc-400" aria-busy="true">Loading test…</main>}
    >
      <TestDetail params={params} />
    </Suspense>
  );
}

async function TestDetail({ params }: { params: Params }) {
  const { id } = await params;
  const test = await getTestDetail(getDb(), id, new Date());
  if (!test) notFound();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
      <nav>
        <Link
          href={`/dashboard?project=${encodeURIComponent(test.project.slug)}`}
          data-testid="back-to-dashboard"
          className="text-sm text-zinc-600 underline-offset-4 hover:underline dark:text-zinc-400"
        >
          ← {test.project.name} dashboard
        </Link>
      </nav>

      <header className="flex flex-col gap-2">
        <p className="font-mono text-sm text-zinc-500 dark:text-zinc-400">{test.suite}</p>
        <h1 data-testid="test-name" className="text-3xl font-semibold tracking-tight">{test.name}</h1>
        <div className="flex items-center gap-3 text-sm">
          <span data-testid="test-score" className="text-2xl font-semibold tabular-nums">{formatScore(test.score.score)}</span>
          <LabelBadge label={test.score.label} />
          <span className="text-zinc-500 dark:text-zinc-400">
            {test.score.flippedCommits} of {test.score.repeatedCommits} repeated commits flipped in the last 30 days
          </span>
        </div>
      </header>

      <section aria-labelledby="history-heading" className="flex flex-col gap-3">
        <h2 id="history-heading" className="text-xl font-semibold">
          Last {Math.min(HISTORY_LENGTH, test.history.length)} results
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Oldest on the left, newest on the right. Each result links to its CI run.</p>
        {test.history.length === 0 ? <p>No results yet.</p> : <ResultStrip history={test.history} />}
      </section>

      <section aria-labelledby="failure-heading" className="flex flex-col gap-3" data-testid="latest-failure">
        <h2 id="failure-heading" className="text-xl font-semibold">Latest failure</h2>
        {test.latestFailure ? (
          <>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {test.latestFailure.startedAt.toISOString().slice(0, 16).replace("T", " ")} UTC on commit{" "}
              <code>{test.latestFailure.commitSha.slice(0, 7)}</code> ·{" "}
              <a href={test.latestFailure.runUrl} data-testid="latest-failure-run" className="underline underline-offset-4">
                Open CI run
              </a>
            </p>
            {/* Focusable, so a keyboard user can scroll a long unbroken message in every browser (REQ-DASH-010). */}
            <pre tabIndex={0} className="overflow-x-auto whitespace-pre-wrap rounded-md bg-zinc-100 p-4 text-sm dark:bg-zinc-900">
              {test.latestFailure.message ?? "No failure message was reported."}
            </pre>
          </>
        ) : (
          <p className="text-zinc-600 dark:text-zinc-400">This test has never failed.</p>
        )}
      </section>
    </main>
  );
}
