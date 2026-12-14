/**
 * Short-lived, per-tab memo for the lookups every page's access check repeats (own profile,
 * usable membership, invitation claim). Browser only: on the server a module-level cache
 * would be shared between users, so there every call goes straight through.
 */
const cache = new Map<string, { at: number; value: Promise<unknown> }>();

export function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  if (typeof window === "undefined") return load();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as Promise<T>;
  const value = load();
  cache.set(key, { at: Date.now(), value });
  // Never keep a failure: the next caller retries.
  value.catch(() => {
    if (cache.get(key)?.value === value) cache.delete(key);
  });
  return value;
}

/** Drop cached entries (all, or those whose key starts with `prefix`). */
export function clearSessionCache(prefix?: string) {
  if (!prefix) {
    cache.clear();
    return;
  }
  for (const key of cache.keys()) if (key.startsWith(prefix)) cache.delete(key);
}
