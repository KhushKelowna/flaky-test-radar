import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LabelBadge } from "@/components/label-badge";
import { PassRateChart } from "@/components/pass-rate-chart";
import { chooseProject } from "@/lib/default-project";
import { topFlaky } from "@/lib/ranking";
import { formatScore } from "@/lib/score-label";
import { getPassRateSeries, listBranches, listProjects } from "@/server/dashboard";
import { getDb } from "@/server/db";
import { getProjectScores } from "@/server/scores";

export const metadata: Metadata = { title: "Dashboard · Flaky Test Radar" };

const TOP_N = 10; // REQ-DASH-002

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<Loading />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

function Loading() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10 text-zinc-500 dark:text-zinc-400" data-testid="dashboard-loading" aria-busy="true">
      Loading dashboard…
    </main>
  );
}

/** Reads the database on every request, so it renders inside Suspense (cacheComponents). */
async function Dashboard({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const db = getDb();
  const now = new Date();

  const projects = await listProjects(db);
  const project = chooseProject(projects, one(params.project)); // REQ-DASH-012
  if (!project) return <NoProjects />;

  const branches = await listBranches(db, project.id);
  const requestedBranch = one(params.branch);
  const branch = requestedBranch && branches.includes(requestedBranch) ? requestedBranch : undefined;

  const [series, scores] = await Promise.all([
    getPassRateSeries(db, project.id, now, { branch }),
    getProjectScores(db, project.id, now, { branch }),
  ]);
  const top = topFlaky(scores, TOP_N); // REQ-DASH-009: tests without a score are left out

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-6 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/" data-testid="home-link" className="text-sm font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Flaky Test Radar
          </Link>
          <h1 data-testid="dashboard-title" className="text-3xl font-semibold tracking-tight">
            {project.name}
          </h1>
        </div>

        {/* A plain GET form keeps filters in the URL, so links can be shared (REQ-DASH-005). */}
        <form data-testid="filters" method="get" className="flex flex-wrap items-end gap-3 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-zinc-600 dark:text-zinc-400">Project</span>
            <select
              name="project"
              data-testid="filter-project"
              defaultValue={project.slug}
              className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-900"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-zinc-600 dark:text-zinc-400">Branch</span>
            <select
              name="branch"
              data-testid="filter-branch"
              defaultValue={branch ?? ""}
              className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-900"
            >
              <option value="">All branches</option>
              {branches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            data-testid="filters-submit"
            className="rounded-md bg-zinc-900 px-3 py-1.5 font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            Apply
          </button>
        </form>
      </header>

      {branches.length === 0 ? (
        <NoRuns slug={project.slug} />
      ) : (
        <>
          <section aria-labelledby="trend-heading" className="flex flex-col gap-3">
            <h2 id="trend-heading" className="text-xl font-semibold">Pass rate, last 30 days</h2>
            <PassRateChart days={series} />
          </section>

          <section aria-labelledby="flaky-heading" className="flex flex-col gap-3">
            <h2 id="flaky-heading" className="text-xl font-semibold">Top {TOP_N} flaky tests</h2>
            {top.length === 0 ? (
              <p data-testid="empty-flaky" className="text-zinc-600 dark:text-zinc-400">
                {scores.length === 0
                  ? `No tests ran in the last 30 days${branch ? ` on ${branch}` : ""}.`
                  : "No test has a flaky score yet. A test needs at least 5 results, including a commit that ran more than once."}
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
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
                    {top.map((test) => (
                      <tr key={test.testId} data-testid="flaky-row" className="border-t border-zinc-200 dark:border-zinc-800">
                        <td className="px-4 py-3">
                          <Link
                            href={`/tests/${test.testId}`}
                            data-testid="flaky-row-link"
                            className="font-medium underline-offset-4 hover:underline"
                          >
                            {test.name}
                          </Link>
                          <div className="font-mono text-xs text-zinc-500 dark:text-zinc-400">{test.suite}</div>
                        </td>
                        <td className="px-4 py-3 tabular-nums">{formatScore(test.score)}</td>
                        <td className="px-4 py-3"><LabelBadge label={test.label} /></td>
                        <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                          {test.lastFailureAt ? test.lastFailureAt.toISOString().slice(0, 10) : "None"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

function NoProjects() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-6 py-16" data-testid="empty-projects">
      <h1 className="text-2xl font-semibold">No projects yet</h1>
      <p className="text-zinc-600 dark:text-zinc-400">Create a project to get an API token for your CI:</p>
      <pre tabIndex={0} className="overflow-x-auto rounded-md bg-zinc-100 p-4 text-sm dark:bg-zinc-900">
        npm run project:create -- &quot;My app&quot; my-app
      </pre>
    </main>
  );
}

function NoRuns({ slug }: { slug: string }) {
  return (
    <section data-testid="empty-runs" className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">No test runs yet</h2>
      <p className="text-zinc-600 dark:text-zinc-400">
        Upload your first report from CI. See <code>specs/01-ingest.md</code> for all options.
      </p>
      <pre tabIndex={0} className="overflow-x-auto rounded-md bg-zinc-100 p-4 text-sm dark:bg-zinc-900">{`curl -X POST "$RADAR_URL/api/runs?commit=$GITHUB_SHA&branch=$GITHUB_REF_NAME&runUrl=$RUN_URL" \\
  -H "Authorization: Bearer $FLAKY_RADAR_TOKEN" \\
  -H "Content-Type: application/xml" \\
  --data-binary @junit.xml   # project: ${slug}`}</pre>
    </section>
  );
}
