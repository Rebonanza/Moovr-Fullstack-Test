import axios, { AxiosError, type AxiosInstance, type AxiosRequestConfig } from 'axios';
import createAuthStore from '../store/useAuth';
import type { ApiError } from '../types/api.types';

// Prefer an explicit backend URL via Vite env var. Falling back to localhost backend.
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api/v1';

class ApiClient {
  private instance: AxiosInstance;
  private isRefreshing = false;
  private refreshQueue: Array<(token?: string) => void> = [];

  constructor() {
    this.instance = axios.create({
      baseURL: API_BASE,
      headers: { 'Content-Type': 'application/json' },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor - Add access token to headers
    this.instance.interceptors.request.use(
      (config) => {
        const state = createAuthStore.getState();
        const token = state.accessToken;
        if (token) {
          config.headers = config.headers || {};
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor - Handle token refresh
    this.instance.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
        
        if (error.response?.status === 401 && !originalRequest._retry) {
          const state = createAuthStore.getState();
          const refreshToken = state.refreshToken;

          if (!refreshToken) {
            // No refresh token — force logout
            createAuthStore.getState().logout();
            return Promise.reject(error);
          }

          if (this.isRefreshing) {
            return new Promise((resolve) => {
              this.refreshQueue.push((token?: string) => {
                if (!token) return resolve(Promise.reject(error));
                if (originalRequest.headers) {
                  originalRequest.headers.Authorization = `Bearer ${token}`;
                }
                resolve(this.instance(originalRequest));
              });
            });
          }

          originalRequest._retry = true;
          this.isRefreshing = true;

          try {
            const resp = await axios.post(`${API_BASE}/auth/refresh`, { 
              refresh_token: refreshToken 
            });
            const { access_token, refresh_token } = resp.data;
            createAuthStore.getState().setTokens(access_token, refresh_token);
            this.processQueue(null, access_token);
            
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${access_token}`;
            }
            return this.instance(originalRequest);
          } catch (e) {
            this.processQueue(e, null);
            createAuthStore.getState().logout();
            return Promise.reject(e);
          } finally {
            this.isRefreshing = false;
          }
        }

        return Promise.reject(error);
      }
    );
  }

  private processQueue(error: any, token: string | null) {
    this.refreshQueue.forEach((cb) => cb(token || undefined));
    this.refreshQueue = [];
  }

  // Generic GET method
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.instance.get<T>(url, config);
    return response.data;
  }

  // Generic POST method
  async post<T, D = any>(url: string, data?: D, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.instance.post<T>(url, data, config);
    return response.data;
  }

  // Generic PUT method
  async put<T, D = any>(url: string, data?: D, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.instance.put<T>(url, data, config);
    return response.data;
  }

  // Generic PATCH method
  async patch<T, D = any>(url: string, data?: D, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.instance.patch<T>(url, data, config);
    return response.data;
  }

  // Generic DELETE method
  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.instance.delete<T>(url, config);
    return response.data;
  }

  // Get the raw Axios instance for advanced usage
  getRawInstance(): AxiosInstance {
    return this.instance;
  }
}

// Create a singleton instance
const apiClient = new ApiClient();

// Export the client instance
export default apiClient;

// Helper function to extract error message from Axios error
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiError>;
    return axiosError.response?.data?.message || axiosError.message || 'An error occurred';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unknown error occurred';
}

// Helper to get detailed error info
export function getApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiError>;
    return {
      message: axiosError.response?.data?.message || axiosError.message || 'An error occurred',
      status: axiosError.response?.status,
      errors: axiosError.response?.data?.errors,
    };
  }
  if (error instanceof Error) {
    return {
      message: error.message,
    };
  }
  return {
    message: 'An unknown error occurred',
  };
}
