/**
 * Form persistence — Task 7.
 *
 * `useState`, but the value survives navigation and reload. The calculators
 * (retirement projection, dynamic withdrawal, EVP retention) are the reason:
 * a user tunes four or five assumptions, clicks through to another page to
 * check a figure, comes back, and finds their inputs reset to the seed. The
 * work was not large, but losing it repeatedly is what makes a tool feel
 * disposable.
 *
 * Scoped per key, and stored under the same `evp.` prefix as everything else
 * the demo writes — so 重設示範資料 clears these too, and a presenter gets a
 * clean calculator back along with everything else.
 *
 * Reads are lazy and failure-tolerant: storage can be unavailable (private
 * browsing), and a stored value can be stale after a shape change. Either way
 * the fallback is the caller's initial value, never a crash.
 */

import { useEffect, useRef, useState } from 'react';

import { readJson, writeJson } from '@/lib/storage';

export function usePersistentState<T>(
  key: string,
  initial: T,
  /**
   * Guards against a stored value whose shape no longer matches — an old
   * string where a number is now expected, a removed enum member. Return false
   * and the initial value is used instead.
   */
  isValid?: (value: unknown) => boolean,
): [T, (next: T) => void] {
  const storageKey = `evp.form.${key}`;

  const [value, setValue] = useState<T>(() => {
    const stored = readJson<T>(storageKey);
    if (stored === null) return initial;
    if (isValid && !isValid(stored)) return initial;
    return stored;
  });

  // Skip the write on first render: it would rewrite the value just read, and
  // on a fresh form it would persist defaults the user never chose.
  const hydrated = useRef(false);
  useEffect(() => {
    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }
    writeJson(storageKey, value);
  }, [storageKey, value]);

  return [value, setValue];
}
