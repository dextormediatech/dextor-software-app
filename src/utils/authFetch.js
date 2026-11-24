import { ENDPOINTS } from '../constants/api';
import { getAccessToken, getRefreshToken, storeTokens, clearSession } from './storage';

/**
 * Core fetch wrapper with automatic token refresh (token rotation).
 * On 401, tries once to refresh; if that also fails, clears session.
 */
export const authFetch = async (url, options = {}, onSessionExpired = null) => {
  const accessToken = await getAccessToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(url, { ...options, headers });

  // Token still valid
  if (response.status !== 401) return response;

  // Try token refresh
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    await clearSession();
    if (onSessionExpired) onSessionExpired();
    return response;
  }

  const refreshRes = await fetch(ENDPOINTS.REFRESH, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!refreshRes.ok) {
    await clearSession();
    if (onSessionExpired) onSessionExpired();
    return response;
  }

  const refreshData = await refreshRes.json();
  await storeTokens(refreshData.accessToken, refreshData.refreshToken);

  // Retry original request with new access token
  return fetch(url, {
    ...options,
    headers: {
      ...headers,
      Authorization: `Bearer ${refreshData.accessToken}`,
    },
  });
};
