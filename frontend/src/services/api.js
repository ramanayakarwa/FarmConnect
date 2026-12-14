import {expireSession} from './sessionEvents';
import {tokenStore} from './tokenStore';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.trim();

if(!API_URL)throw new Error('Set EXPO_PUBLIC_API_URL in frontend/.env or the EAS build environment.');
const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// =============================
// REQUEST INTERCEPTOR
// =============================
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await tokenStore.read();

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    } catch (err) {
      console.log('API Request Error:', err.message);
      return config;
    }
  },
  (error) => Promise.reject(error)
);

// =============================
// RESPONSE INTERCEPTOR
// =============================
api.interceptors.response.use(
  (response) => {
    return response.data;
  },

  async (error) => {
    // Do not log personal API response bodies.

    if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/')) {
      await tokenStore.clear();
      await AsyncStorage.removeItem('user');
      expireSession();
    }

    return Promise.reject(error);
  }
);

export default api;