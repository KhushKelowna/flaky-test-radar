import { ApiError, createApi, REQUEST_TIMEOUT_MS } from "./api";

function fakeFetch(status: number, body: unknown) {
  return jest.fn(async (_url: string) => ({ ok: status < 400, status, json: async () => body }) as Response);
}

describe("createApi", () => {
  it("REQ-MOB-005: fetches projects from the radar, trimming a trailing slash", async () => {
    const fetch = fakeFetch(200, { generatedAt: "2026-12-17T12:00:00.000Z", projects: [{ slug: "a", name: "A" }] });
    const api = createApi("https://radar.example/", fetch);
    await expect(api.projects()).resolves.toMatchObject({ projects: [{ slug: "a", name: "A" }] });
    expect(fetch).toHaveBeenCalledWith("https://radar.example/api/projects", expect.anything());
  });

  it("REQ-MOB-001: fetches a project's tests, encoding the slug", async () => {
    const fetch = fakeFetch(200, { tests: [] });
    await createApi("https://radar.example", fetch).projectTests("demo shop");
    expect(fetch).toHaveBeenCalledWith("https://radar.example/api/projects/demo%20shop/tests", expect.anything());
  });

  it("REQ-MOB-002: fetches one test", async () => {
    const fetch = fakeFetch(200, { test: {} });
    await createApi("https://radar.example", fetch).test("t1");
    expect(fetch).toHaveBeenCalledWith("https://radar.example/api/tests/t1", expect.anything());
  });

  it("raises ApiError with the server's message on HTTP errors", async () => {
    const api = createApi("https://radar.example", fakeFetch(404, { error: "Unknown test." }));
    await expect(api.test("x")).rejects.toEqual(new ApiError(404, "Unknown test."));
  });

  it("REQ-MOB-010: a Wi-Fi sign-in page with status 200 is an error, not empty data", async () => {
    const signInPage = async () =>
      ({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError("Unexpected token '<'");
        },
      }) as unknown as Response;
    await expect(createApi("https://radar.example", signInPage).projects()).rejects.toThrow("The answer did not come from the radar");
  });

  it("REQ-MOB-011: gives up on a server that never answers", async () => {
    jest.useFakeTimers();
    try {
      const silent = (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("Aborted")));
        });
      const result = expect(createApi("https://radar.example", silent).projects()).rejects.toThrow("The radar took too long to answer");
      await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
      await result;
    } finally {
      jest.useRealTimers();
    }
  });
});
