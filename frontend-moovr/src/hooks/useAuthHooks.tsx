import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import useAuth from '../store/useAuth';

export function useMe() {
  const setUser = useAuth((s) => s.setUser);
  const accessToken = useAuth((s) => s.accessToken);

  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await axios.get('/me');
      setUser(res.data);
      return res.data;
    },
    enabled: !!accessToken,
    retry: false,
  });
}

export function useEnsureMe() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useMe();

  useEffect(() => {
    if (data) queryClient.setQueryData(['me'], data);
  }, [data, queryClient]);

  return { data, isLoading };
}
