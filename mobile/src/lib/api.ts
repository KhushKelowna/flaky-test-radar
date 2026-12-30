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

/** React Native never gives up on a request by itself, so the app does (REQ-MOB-011). */
export const REQUEST_TIMEOUT_MS = 10_000;

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** Client for the radar's read-only JSON API (REQ-MOB-005..007). */
export function createApi(baseUrl: string, fetchImpl: Fetch = fetch) {
  const base = baseUrl.replace(/\/+$/, "");

  async function get<T>(path: string): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetchImpl(`${base}${path}`, { headers: { accept: "application/json" }, signal: controller.signal });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new ApiError(response.status, body?.error ?? `HTTP ${response.status}`);
      // Hotel and airport Wi-Fi answers 200 with its own sign-in page (REQ-MOB-010).
      if (body === null) throw new ApiError(response.status, "The answer did not come from the radar. Check your connection.");
      return body as T;
    } catch (error) {
      if (controller.signal.aborted) throw new Error("The radar took too long to answer.");
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    projects: () => get<ProjectsResponse>("/api/projects"),
    projectTests: (slug: string) => get<ProjectTestsResponse>(`/api/projects/${encodeURIComponent(slug)}/tests`),
    test: (id: string) => get<TestResponse>(`/api/tests/${encodeURIComponent(id)}`),
  };
}

export type Api = ReturnType<typeof createApi>;
