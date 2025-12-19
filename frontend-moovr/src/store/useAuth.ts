import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;
  user: any | null;
  setTokens: (access: string | null, refresh: string | null) => void;
  setUser: (u: any | null) => void;
  logout: () => void;
};

const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setTokens: (access, refresh) => set(() => ({ accessToken: access, refreshToken: refresh })),
      setUser: (u) => set(() => ({ user: u })),
      logout: () => set(() => ({ accessToken: null, refreshToken: null, user: null })),
    }),
    { name: 'moovr-auth' },
  ),
);

export default useAuth;
