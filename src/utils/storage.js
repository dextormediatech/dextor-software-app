import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  ACCESS_TOKEN: '@dextor_access_token',
  REFRESH_TOKEN: '@dextor_refresh_token',
  USER: '@dextor_user',
  REMEMBER_ME: '@dextor_remember_me',
  SAVED_USERNAME: '@dextor_saved_username',
};

// In-memory store (used for fast reads and for non-persisted sessions when Remember Me is off)
const memoryStore = new Map();
let persistSession = true;

const safeSet = async (key, val, persist = true) => {
  memoryStore.set(key, val);
  try {
    if (persist && AsyncStorage?.setItem) {
      await AsyncStorage.setItem(key, val);
    } else if (!persist && AsyncStorage?.removeItem) {
      await AsyncStorage.removeItem(key);
    }
  } catch (e) {
    console.warn('[Storage] AsyncStorage.setItem failed, using in-memory store:', e?.message);
  }
};

const safeGet = async (key) => {
  if (memoryStore.has(key)) {
    const mem = memoryStore.get(key);
    if (mem !== null && mem !== undefined && mem !== '') return mem;
  }
  try {
    if (AsyncStorage?.getItem) {
      const val = await AsyncStorage.getItem(key);
      if (val !== null && val !== undefined) {
        memoryStore.set(key, val);
        return val;
      }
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

export const setSessionPersistence = async (remember) => {
  persistSession = Boolean(remember);
  await safeSet(KEYS.REMEMBER_ME, persistSession ? 'true' : 'false', true);
};

export const getRememberMe = async () => {
  const val = await safeGet(KEYS.REMEMBER_ME);
  return val === null ? true : val === 'true';
};

export const storeSavedUsername = async (username) => {
  if (username) {
    await safeSet(KEYS.SAVED_USERNAME, username, true);
  } else {
    await safeRemove(KEYS.SAVED_USERNAME);
  }
};

export const getSavedUsername = async () => {
  return (await safeGet(KEYS.SAVED_USERNAME)) || '';
};

export const storeTokens = async (accessToken, refreshToken, persistOverride = null) => {
  const shouldPersist =
    persistOverride !== null ? Boolean(persistOverride) : persistSession;
  if (persistOverride !== null) {
    persistSession = shouldPersist;
  }
  await Promise.all([
    safeSet(KEYS.ACCESS_TOKEN, accessToken || '', shouldPersist),
    safeSet(KEYS.REFRESH_TOKEN, refreshToken || '', shouldPersist),
  ]);
};

export const storeUser = async (user, persistOverride = null) => {
  const shouldPersist =
    persistOverride !== null ? Boolean(persistOverride) : persistSession;
  await safeSet(KEYS.USER, JSON.stringify(user), shouldPersist);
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
