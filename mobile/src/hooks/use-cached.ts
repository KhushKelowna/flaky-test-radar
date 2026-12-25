import { useCallback, useEffect, useRef, useState } from "react";
import { loadWithCache, type Loaded } from "../lib/cache";

type State<T> = { loaded: Loaded<T> | null; error: string | null; loading: boolean; refreshing: boolean };

/** Loads `key` with the offline cache, and exposes `refresh` for pull to refresh (REQ-MOB-003). */
export function useCached<T>(key: string | null, load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ loaded: null, error: null, loading: true, refreshing: false });
  const loadRef = useRef(load);
  loadRef.current = load;
  // Answers can arrive out of order, so only the newest request may change the state (REQ-MOB-012).
  const newest = useRef(0);

  const run = useCallback(
    async (refreshing: boolean) => {
      const request = ++newest.current;
      if (!key) return;
      setState((s) => ({ ...s, loading: !refreshing && !s.loaded, refreshing }));
      try {
        const loaded = await loadWithCache(key, () => loadRef.current());
        if (request !== newest.current) return;
        setState({ loaded, error: null, loading: false, refreshing: false });
      } catch (error) {
        if (request !== newest.current) return;
        setState((s) => ({ ...s, error: error instanceof Error ? error.message : String(error), loading: false, refreshing: false }));
      }
    },
    [key],
  );

  useEffect(() => {
    setState({ loaded: null, error: null, loading: true, refreshing: false });
    run(false);
  }, [run]);

  return { ...state, refresh: () => run(true) };
}
