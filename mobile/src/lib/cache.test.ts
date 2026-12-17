import AsyncStorage from "@react-native-async-storage/async-storage";
import { loadWithCache } from "./cache";

const NOW = new Date("2026-12-17T12:00:00Z");

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe("loadWithCache", () => {
  it("REQ-MOB-003: returns fresh data and stores it", async () => {
    const loaded = await loadWithCache("k", async () => ({ n: 1 }), NOW);
    expect(loaded).toEqual({ data: { n: 1 }, updatedAt: NOW.toISOString(), offline: false });
    expect(JSON.parse((await AsyncStorage.getItem("radar-cache:k"))!)).toEqual({ data: { n: 1 }, savedAt: NOW.toISOString() });
  });

  it("REQ-MOB-003: offline, returns the last loaded data with its time", async () => {
    await loadWithCache("k", async () => ({ n: 1 }), new Date("2026-12-16T08:00:00Z"));
    const loaded = await loadWithCache("k", () => Promise.reject(new TypeError("Network request failed")), NOW);
    expect(loaded).toEqual({ data: { n: 1 }, updatedAt: "2026-12-16T08:00:00.000Z", offline: true });
  });

  it("REQ-MOB-003: rethrows when there is nothing cached", async () => {
    await expect(loadWithCache("k", () => Promise.reject(new Error("down")), NOW)).rejects.toThrow("down");
  });

  it("ignores a corrupt cache entry", async () => {
    await AsyncStorage.setItem("radar-cache:k", "{not json");
    await expect(loadWithCache("k", () => Promise.reject(new Error("down")), NOW)).rejects.toThrow("down");
  });
});
