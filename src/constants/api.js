import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEV_HOST = '192.168.1.45';
const PROD_API_URL = 'https://dextor-software-backend.vercel.app/api';

const getBaseUrl = () => {
  // return DEV_HOST;
  return PROD_API_URL;
};

export const API_BASE_URL = getBaseUrl();

export const ENDPOINTS = {
  LOGIN: `${API_BASE_URL}/auth/login`,
  REGISTER: `${API_BASE_URL}/auth/register`,
  GET_USERS: `${API_BASE_URL}/auth`,
  REFRESH: `${API_BASE_URL}/auth/refresh`,
  LOGOUT: `${API_BASE_URL}/auth/logout`,
  UPDATE_USER: (id) => `${API_BASE_URL}/auth/${id}`,
  DELETE_USER: (id) => `${API_BASE_URL}/auth/${id}`,
  GET_CLIENTS: `${API_BASE_URL}/clients`,
  GET_CLIENT: (id) => `${API_BASE_URL}/clients/${id}`,
  ONBOARD_CLIENT: `${API_BASE_URL}/clients`,
  UPDATE_CLIENT: (id) => `${API_BASE_URL}/clients/${id}`,
  DELETE_CLIENT: (id) => `${API_BASE_URL}/clients/${id}`,
};

