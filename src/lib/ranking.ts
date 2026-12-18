/** Ordering rules shared by the dashboard and the read API. See specs/03-dashboard.md and 04-mobile.md. */

const byName = new Intl.Collator("en", { sensitivity: "base" });

/**
 * Sorts by name ignoring case (REQ-MOB-009), in code rather than SQL, so the order does not depend
 * on the database collation. Names equal apart from case keep a fixed order (upper case first).
 */
export function sortByName<T extends { name: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => byName.compare(a.name, b.name) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/** The first `n` tests that have a score, keeping their order (REQ-DASH-002, REQ-DASH-009). */
export function topFlaky<T extends { score: number | null }>(tests: readonly T[], n: number): T[] {
  return tests.filter((test) => test.score !== null).slice(0, n);
}
