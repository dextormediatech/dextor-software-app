import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  ACCESS_TOKEN: '@dextor_access_token',
  REFRESH_TOKEN: '@dextor_refresh_token',
  USER: '@dextor_user',
};

// In-memory fallback in case Expo Go / native module is reloading or unavailable
const memoryStore = new Map();

const safeSet = async (key, val) => {
  memoryStore.set(key, val);
  try {
    if (AsyncStorage?.setItem) {
      await AsyncStorage.setItem(key, val);
    }
  } catch (e) {
    console.warn('[Storage] AsyncStorage.setItem failed, using in-memory store:', e?.message);
  }
};

const safeGet = async (key) => {
  try {
    if (AsyncStorage?.getItem) {
      const val = await AsyncStorage.getItem(key);
      if (val !== null && val !== undefined) return val;
    }
  } catch (e) {
    console.warn('[Storage] AsyncStorage.getItem failed, using in-memory store:', e?.message);
  }
  return memoryStore.get(key) || null;
};

const safeRemove = async (key) => {
  memoryStore.delete(key);
  try {
    if (AsyncStorage?.removeItem) {
      await AsyncStorage.removeItem(key);
    }
  } catch (e) {
    console.warn('[Storage] AsyncStorage.removeItem failed, using in-memory store:', e?.message);
  }
};

export const storeTokens = async (accessToken, refreshToken) => {
  await Promise.all([
    safeSet(KEYS.ACCESS_TOKEN, accessToken || ''),
    safeSet(KEYS.REFRESH_TOKEN, refreshToken || ''),
  ]);
};

export const storeUser = async (user) => {
  await safeSet(KEYS.USER, JSON.stringify(user));
};

export const getAccessToken = async () => {
  return await safeGet(KEYS.ACCESS_TOKEN);
};

export const getRefreshToken = async () => {
  return await safeGet(KEYS.REFRESH_TOKEN);
};

export const getUser = async () => {
  const user = await safeGet(KEYS.USER);
  return user ? JSON.parse(user) : null;
};

export const clearSession = async () => {
  await Promise.all([
    safeRemove(KEYS.ACCESS_TOKEN),
    safeRemove(KEYS.REFRESH_TOKEN),
    safeRemove(KEYS.USER),
  ]);
};
