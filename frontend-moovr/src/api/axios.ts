import axios from 'axios';
import createAuthStore from '../store/useAuth';

// Prefer an explicit backend URL via Vite env var. Falling back to localhost backend.
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api/v1';

const auth = createAuthStore.getState();

const instance = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

let isRefreshing = false;
let refreshQueue: Array<(token?: string) => void> = [];

function processQueue(error: any, token: string | null) {
  refreshQueue.forEach((cb) => cb(token || undefined));
  refreshQueue = [];
}

instance.interceptors.request.use((config) => {
  const state = createAuthStore.getState();
  const token = state.accessToken;
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

instance.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      const state = createAuthStore.getState();
      const refreshToken = state.refreshToken;

      if (!refreshToken) {
        // no refresh token — force logout
        createAuthStore.getState().setUser(null);
        createAuthStore.getState().setTokens(null, null);
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve) => {
          refreshQueue.push((token?: string) => {
            if (!token) return resolve(Promise.reject(error));
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(instance(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const resp = await axios.post(`${API_BASE}/auth/refresh`, { refresh_token: refreshToken });
        const { access_token, refresh_token } = resp.data;
        createAuthStore.getState().setTokens(access_token, refresh_token);
        processQueue(null, access_token);
        originalRequest.headers.Authorization = `Bearer ${access_token}`;
        return instance(originalRequest);
      } catch (e) {
        processQueue(e, null);
        createAuthStore.getState().logout();
        return Promise.reject(e);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default instance;
