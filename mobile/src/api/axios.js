import axios from "axios";
import * as SecureStore from "expo-secure-store";

// Live Render backend URL
export const API_URL = "https://kazeon.onrender.com/api";

const api = axios.create({
  baseURL: API_URL,
  timeout: 60000, // 60s timeout (Render free tier wake-up ke liye!)
});

// Har API call ke saath SecureStore se token auto-attach karo
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await SecureStore.getItemAsync("kazeon_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Ignore secure store read errors
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;