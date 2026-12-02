import {expireSession} from './sessionEvents';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://farmconnect-backend-gamma.vercel.app/api';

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
      const token = await AsyncStorage.getItem('token');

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
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      expireSession();
    }

    return Promise.reject(error);
  }
);

export default api;