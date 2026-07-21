import * as SecureStore from 'expo-secure-store';
import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { apiRequest } from '@/services/api/api-client';
import { setAccessToken, setRefreshHandler } from '@/services/auth/auth-runtime';
import type { AuthResponse, AuthUser } from '@/types/admin';

const STORAGE_KEY = 'fitia_admin_session_v1';
type SavedSession = { refreshToken: string; user: AuthUser };

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [remembered, setRemembered] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(async () => {
    setAccessToken(null);
    setUser(null);
    setRefreshToken(null);
    setRemembered(false);
    await removeSavedSession();
  }, []);

  const applyResponse = useCallback(async (response: AuthResponse, persist: boolean) => {
    setAccessToken(response.accessToken);
    setUser(response.user);
    setRefreshToken(response.refreshToken);
    setRemembered(persist);
    if (persist) {
      await saveSession({ refreshToken: response.refreshToken, user: response.user });
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!refreshToken) return false;
    try {
      const response = await apiRequest<AuthResponse>(
        '/api/auth/refresh',
        { method: 'POST', body: JSON.stringify({ refreshToken }) },
        { authenticated: false },
      );
      await applyResponse(response, remembered);
      return true;
    } catch {
      await clearSession();
      return false;
    }
  }, [applyResponse, clearSession, refreshToken, remembered]);

  useEffect(() => {
    setRefreshHandler(refresh);
    return () => setRefreshHandler(null);
  }, [refresh]);

  useEffect(() => {
    void (async () => {
      const saved = await loadSavedSession();
      if (saved) {
        setUser(saved.user);
        setRefreshToken(saved.refreshToken);
        setRemembered(true);
        try {
          const response = await apiRequest<AuthResponse>(
            '/api/auth/refresh',
            { method: 'POST', body: JSON.stringify({ refreshToken: saved.refreshToken }) },
            { authenticated: false },
          );
          await applyResponse(response, true);
        } catch {
          await clearSession();
        }
      }
      setIsLoading(false);
    })();
  }, [applyResponse, clearSession]);

  const login = useCallback(async (email: string, password: string, rememberMe: boolean) => {
    const response = await apiRequest<AuthResponse>(
      '/api/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password, rememberMe }) },
      { authenticated: false },
    );
    await applyResponse(response, rememberMe);
  }, [applyResponse]);

  const logout = useCallback(async () => {
    const token = refreshToken;
    await clearSession();
    if (token) {
      try {
        await apiRequest<void>('/api/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken: token }) },
          { authenticated: false });
      } catch {
        // Local logout remains effective even when the API is unavailable.
      }
    }
  }, [clearSession, refreshToken]);

  const value = useMemo(() => ({ user, isLoading, isAuthenticated: Boolean(user), login, logout }),
    [isLoading, login, logout, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth doit être utilisé dans AuthProvider.');
  return value;
}

async function saveSession(session: SavedSession) {
  const value = JSON.stringify(session);
  if (Platform.OS === 'web') localStorage.setItem(STORAGE_KEY, value);
  else await SecureStore.setItemAsync(STORAGE_KEY, value);
}

async function loadSavedSession(): Promise<SavedSession | null> {
  try {
    const value = Platform.OS === 'web' ? localStorage.getItem(STORAGE_KEY) : await SecureStore.getItemAsync(STORAGE_KEY);
    return value ? JSON.parse(value) as SavedSession : null;
  } catch { return null; }
}

async function removeSavedSession() {
  if (Platform.OS === 'web') localStorage.removeItem(STORAGE_KEY);
  else await SecureStore.deleteItemAsync(STORAGE_KEY);
}
