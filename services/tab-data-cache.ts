export type TabCacheKey =
  | 'index'
  | 'wallet'
  | 'bills'
  | 'more'
  | 'accounts'
  | 'cards'
  | 'investments'
  | 'transactions';

const cache = new Map<TabCacheKey, unknown>();

export function getTabCache<T>(key: TabCacheKey): T | undefined {
  return cache.get(key) as T | undefined;
}

export function setTabCache<T>(key: TabCacheKey, value: T): void {
  cache.set(key, value);
}

export function hasTabCache(key: TabCacheKey): boolean {
  return cache.has(key);
}

export function clearTabCache(key?: TabCacheKey): void {
  if (key) cache.delete(key);
  else cache.clear();
}
