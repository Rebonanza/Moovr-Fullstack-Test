import { useApiMutation } from './useApi';
import { authApi } from '../api/auth.api';
import useAuth from '../store/useAuth';
import { useNavigate } from 'react-router-dom';
import type { LoginRequest, LoginResponse, User } from '../types/api.types';

// Login mutation hook
export function useLogin() {
  const setTokens = useAuth((s) => s.setTokens);
  const setUser = useAuth((s) => s.setUser);
  const navigate = useNavigate();

  return useApiMutation<LoginResponse, LoginRequest>(
    (credentials) => authApi.login(credentials),
    {
      onSuccess: async (data) => {
        // Set tokens
        setTokens(data.access_token, data.refresh_token);
        
        // Fetch user data
        try {
          const user = await authApi.getMe();
          setUser(user);
          navigate('/products');
        } catch (error) {
          console.error('Failed to fetch user data:', error);
        }
      },
      onError: (error) => {
        // Error is already handled by useApiMutation
        // You can add additional error handling here if needed
        console.error('Login failed:', error.message);
      },
    }
  );
}

// Logout mutation hook
export function useLogout() {
  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();

  return useApiMutation<void, void>(
    () => authApi.logout(),
    {
      onSuccess: () => {
        logout();
        navigate('/login');
      },
      onError: () => {
        // Even if API call fails, clear local state
        logout();
        navigate('/login');
      },
    }
  );
}

// Get current user mutation hook (can be used for refreshing user data)
export function useGetMe() {
  const setUser = useAuth((s) => s.setUser);

  return useApiMutation<User, void>(
    () => authApi.getMe(),
    {
      onSuccess: (data) => {
        setUser(data);
      },
    }
  );
}
