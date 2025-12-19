import apiClient from './client';
import type { LoginRequest, LoginResponse, User } from '../types/api.types';

// Auth API functions
export const authApi = {
  login: (credentials: LoginRequest) => 
    apiClient.post<LoginResponse, LoginRequest>('/auth/login', credentials),
  
  getMe: () => 
    apiClient.get<User>('/me'),
  
  logout: () => 
    apiClient.post<void>('/auth/logout'),
};
