import { 
  useMutation, 
  useQuery, 
  type UseMutationOptions, 
  type UseQueryOptions,
  type UseQueryResult,
  type UseMutationResult
} from '@tanstack/react-query';
import apiClient, { getApiError, getErrorMessage } from '../api/client';
import type { ApiError } from '../types/api.types';
import type { AxiosRequestConfig } from 'axios';

// Generic hook for API mutations (POST, PUT, PATCH, DELETE)
export function useApiMutation<TData = unknown, TVariables = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: Omit<UseMutationOptions<TData, ApiError, TVariables, unknown>, 'mutationFn'>
): UseMutationResult<TData, ApiError, TVariables> {
  return useMutation<TData, ApiError, TVariables>({
    mutationFn,
    ...options,
    onError: (error, variables, context, mutation) => {
      // Global error handling
      console.error('API Mutation Error:', getErrorMessage(error));
      // Call the user-provided onError if it exists
      options?.onError?.(error, variables, context, mutation);
    },
  });
}

// Generic hook for API queries (GET)
export function useApiQuery<TData = unknown>(
  queryKey: unknown[],
  queryFn: () => Promise<TData>,
  options?: Omit<UseQueryOptions<TData, ApiError>, 'queryKey' | 'queryFn'>
): UseQueryResult<TData, ApiError> {
  return useQuery<TData, ApiError>({
    queryKey,
    queryFn,
    ...options,
  });
}

// Specific hooks for different HTTP methods with generic types

// POST hook
export function usePost<TResponse = unknown, TRequest = unknown>(
  url: string,
  options?: Omit<UseMutationOptions<TResponse, ApiError, TRequest>, 'mutationFn'>
) {
  return useApiMutation<TResponse, TRequest>(
    (data: TRequest) => apiClient.post<TResponse, TRequest>(url, data),
    options
  );
}

// PUT hook
export function usePut<TResponse = unknown, TRequest = unknown>(
  url: string,
  options?: Omit<UseMutationOptions<TResponse, ApiError, TRequest>, 'mutationFn'>
) {
  return useApiMutation<TResponse, TRequest>(
    (data: TRequest) => apiClient.put<TResponse, TRequest>(url, data),
    options
  );
}

// PATCH hook
export function usePatch<TResponse = unknown, TRequest = unknown>(
  url: string,
  options?: Omit<UseMutationOptions<TResponse, ApiError, TRequest>, 'mutationFn'>
) {
  return useApiMutation<TResponse, TRequest>(
    (data: TRequest) => apiClient.patch<TResponse, TRequest>(url, data),
    options
  );
}

// DELETE hook
export function useDelete<TResponse = unknown>(
  url: string,
  options?: Omit<UseMutationOptions<TResponse, ApiError, void>, 'mutationFn'>
) {
  return useApiMutation<TResponse, void>(
    () => apiClient.delete<TResponse>(url),
    options
  );
}

// GET hook
export function useGet<TData = unknown>(
  queryKey: unknown[],
  url: string,
  config?: AxiosRequestConfig,
  options?: Omit<UseQueryOptions<TData, ApiError>, 'queryKey' | 'queryFn'>
) {
  return useApiQuery<TData>(
    queryKey,
    () => apiClient.get<TData>(url, config),
    options
  );
}

// Export error helpers
export { getApiError, getErrorMessage };
