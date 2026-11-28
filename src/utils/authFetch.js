import { ENDPOINTS } from '../constants/api';
import { getAccessToken, getRefreshToken, storeTokens, clearSession } from './storage';

let refreshInFlight = null;

/**
 * Deduplicated token refresh so parallel API requests (e.g. Promise.all on screen load)
 * share a single refresh call instead of racing on single-use rotated refresh tokens.
 */
const refreshAccessToken = async (onSessionExpired = null) => {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        await clearSession();
        if (onSessionExpired) onSessionExpired();
        return null;
      }

      const refreshRes = await fetch(ENDPOINTS.REFRESH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!refreshRes.ok) {
        if (refreshRes.status === 401 || refreshRes.status === 403) {
          await clearSession();
          if (onSessionExpired) onSessionExpired();
        }
        return null;
      }

      const refreshData = await refreshRes.json();
      if (!refreshData?.accessToken || !refreshData?.refreshToken) {
        return null;
      }

      await storeTokens(refreshData.accessToken, refreshData.refreshToken);
      return refreshData.accessToken;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
};

/**
 * Core fetch wrapper with automatic deduplicated token refresh (token rotation).
 * On 401 (or missing access token with a valid refresh token), refreshes once and retries.
 */
export const authFetch = async (url, options = {}, onSessionExpired = null) => {
  let accessToken = await getAccessToken();

  if (!accessToken) {
    accessToken = await refreshAccessToken(onSessionExpired);
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(url, { ...options, headers });

  if (response.status !== 401) return response;

  const newAccessToken = await refreshAccessToken(onSessionExpired);
  if (!newAccessToken) return response;

  return fetch(url, {
    ...options,
    headers: {
      ...headers,
      Authorization: `Bearer ${newAccessToken}`,
    },
  });
};
