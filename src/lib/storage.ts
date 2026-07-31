/**
 * localStorage helpers that never throw.
 *
 * Storage can be unavailable (private browsing, blocked cookies). Onboarding
 * must still be completable in that case — it simply will not resume after a
 * refresh — so every failure degrades to "no stored value" rather than an error.
 */

export function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignored: see module comment.
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignored: see module comment.
  }
}
