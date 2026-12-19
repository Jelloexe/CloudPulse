import { useEffect, useRef, useCallback, useState } from 'react';

/**
 * Runs `callback` immediately and then every `intervalMs`.
 * - Pauses while the tab is hidden, refreshes when it becomes visible again.
 * - Skips a tick while the previous request is still in flight (no overlapping calls).
 * - Always clears its interval on unmount / dependency change.
 */
export function usePolling(callback, intervalMs, { enabled = true, deps = [] } = {}) {
  const saved = useRef(callback);
  const inFlight = useRef(false);
  const [refreshing, setRefreshing] = useState(false);
  saved.current = callback;

  const run = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRefreshing(true);
    try { await saved.current(); } finally { inFlight.current = false; setRefreshing(false); }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    run();
    let id = intervalMs > 0 ? setInterval(() => { if (!document.hidden) run(); }, intervalMs) : null;
    const onVisible = () => { if (!document.hidden) run(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { if (id) clearInterval(id); id = null; document.removeEventListener('visibilitychange', onVisible); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, intervalMs, run, ...deps]);

  return { refresh: run, refreshing };
}
export default usePolling;
