/** The synthetic demo project. It always has scored tests, so it makes a useful first view. */
export const DEMO_PROJECT_SLUG = "demo-shop";

/** REQ-DASH-005, REQ-DASH-012: the project in the URL, else the demo project, else the first one. */
export function chooseProject<T extends { slug: string }>(projects: T[], requestedSlug: string | undefined): T | undefined {
  const bySlug = (slug: string | undefined) => projects.find((p) => p.slug === slug);
  return bySlug(requestedSlug) ?? bySlug(DEMO_PROJECT_SLUG) ?? projects[0];
}
