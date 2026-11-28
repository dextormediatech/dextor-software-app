import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = '@dm_cache_';
const memoryCache = new Map();

export async function getCached(key) {
  if (memoryCache.has(key)) {
    return memoryCache.get(key);
  }
  try {
    const raw = await AsyncStorage.getItem(`${PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function getMemoryCached(key) {
  return memoryCache.has(key) ? memoryCache.get(key) : null;
}

export async function setCached(key, data) {
  memoryCache.set(key, data);
  try {
    await AsyncStorage.setItem(`${PREFIX}${key}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export async function invalidateCache(keyPrefix) {
  for (const k of Array.from(memoryCache.keys())) {
    if (k.startsWith(keyPrefix)) {
      memoryCache.delete(k);
    }
  }
  try {
    const keys = await AsyncStorage.getAllKeys();
    const toRemove = keys.filter((k) => k.startsWith(`${PREFIX}${keyPrefix}`));
    if (toRemove.length > 0) {
      await AsyncStorage.multiRemove(toRemove);
    }
  } catch {
    // Ignore
  }
}
