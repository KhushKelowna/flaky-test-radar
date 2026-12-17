import type { ProjectsResponse, ProjectTestsResponse, TestResponse } from "./types";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** Client for the radar's read-only JSON API (REQ-MOB-005..007). */
export function createApi(baseUrl: string, fetchImpl: Fetch = fetch) {
  const base = baseUrl.replace(/\/+$/, "");

  async function get<T>(path: string): Promise<T> {
    const response = await fetchImpl(`${base}${path}`, { headers: { accept: "application/json" } });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new ApiError(response.status, body?.error ?? `HTTP ${response.status}`);
    return body as T;
  }

  return {
    projects: () => get<ProjectsResponse>("/api/projects"),
    projectTests: (slug: string) => get<ProjectTestsResponse>(`/api/projects/${encodeURIComponent(slug)}/tests`),
    test: (id: string) => get<TestResponse>(`/api/tests/${encodeURIComponent(id)}`),
  };
}

export type Api = ReturnType<typeof createApi>;
