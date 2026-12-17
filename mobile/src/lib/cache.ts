import AsyncStorage from "@react-native-async-storage/async-storage";

export type Loaded<T> = { data: T; updatedAt: string; offline: boolean };

const PREFIX = "radar-cache:";

/**
 * Loads fresh data and remembers it. If loading fails (e.g. offline), returns the last
 * data that loaded, flagged offline with its time (REQ-MOB-003). With nothing cached, rethrows.
 */
export async function loadWithCache<T>(key: string, load: () => Promise<T>, now = new Date()): Promise<Loaded<T>> {
  try {
    const data = await load();
    const savedAt = now.toISOString();
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify({ data, savedAt })).catch(() => undefined);
    return { data, updatedAt: savedAt, offline: false };
  } catch (error) {
    const cached = await readCache<T>(key);
    if (cached) return { data: cached.data, updatedAt: cached.savedAt, offline: true };
    throw error;
  }
}

async function readCache<T>(key: string): Promise<{ data: T; savedAt: string } | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
