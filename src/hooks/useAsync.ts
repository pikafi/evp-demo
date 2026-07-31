import { useCallback, useEffect, useState } from 'react';

export type AsyncStatus = 'loading' | 'ready' | 'error';

export interface AsyncState<T> {
  data: T | null;
  status: AsyncStatus;
  error: Error | null;
  reload: () => void;
}

/**
 * Runs an adapter call and exposes the loading/ready/error triple that every
 * data surface needs (02_FEATURES.md §Global). Later tasks build their screens
 * on this rather than hand-rolling effects per component.
 *
 * `deps` follows the usual effect-dependency contract: the call re-runs when it
 * changes. Results from a superseded call are discarded.
 */
export function useAsync<T>(run: () => Promise<T>, deps: unknown[]): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<AsyncStatus>('loading');
  const [error, setError] = useState<Error | null>(null);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setError(null);

    // Wrapped in Promise.resolve so a synchronous throw (the live adapter's
    // NotImplementedError) surfaces as an error state, not an uncaught crash.
    Promise.resolve()
      .then(run)
      .then((next) => {
        if (cancelled) return;
        setData(next);
        setStatus('ready');
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause : new Error(String(cause)));
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  return { data, status, error, reload };
}
