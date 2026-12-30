import { act, renderHook, waitFor } from "@testing-library/react-native";
import { useCached } from "./use-cached";

describe("useCached", () => {
  it("REQ-MOB-012: a late answer for the previous key does not replace the current key's data", async () => {
    const answer: Record<string, (value: string) => void> = {};
    const load = (key: string) => () => new Promise<string>((resolve) => (answer[key] = resolve));
    const { result, rerender } = await renderHook(({ id }: { id: string }) => useCached(id, load(id)), { initialProps: { id: "museum" } });

    await rerender({ id: "library" });
    await act(async () => answer.library("library's tests"));
    await waitFor(() => expect(result.current.loaded?.data).toBe("library's tests"));
    await act(async () => answer.museum("museum's tests"));

    expect(result.current.loaded?.data).toBe("library's tests");
  });

  it("REQ-MOB-012: a late failure for the previous key does not show an error", async () => {
    let fail: (error: Error) => void = () => undefined;
    const loads: Record<string, () => Promise<string>> = {
      museum: () => new Promise<string>((_resolve, reject) => (fail = reject)),
      library: async () => "library's tests",
    };
    const { result, rerender } = await renderHook(({ id }: { id: string }) => useCached(`failing-${id}`, loads[id]), { initialProps: { id: "museum" } });

    await rerender({ id: "library" });
    await waitFor(() => expect(result.current.loaded?.data).toBe("library's tests"));
    await act(async () => fail(new Error("too late")));

    expect(result.current.error).toBeNull();
  });
});
