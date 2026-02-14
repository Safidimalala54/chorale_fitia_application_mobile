import React, { createContext, useContext, useMemo, useState } from 'react';
import { login, setAuthToken } from '@/api/client';
import { UserRole } from '@/types/models';

interface AuthContextValue {
  token: string | null;
  role: UserRole | null;
  isGuestMember: boolean;
  isAuthenticating: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  continueAsMember: () => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isGuestMember, setIsGuestMember] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const signIn = async (email: string, password: string) => {
    setIsAuthenticating(true);
    try {
      const response = await login({ email, password });
      setToken(response.token);
      setRole(response.role);
      setIsGuestMember(false);
      setAuthToken(response.token);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const continueAsMember = () => {
    setToken(null);
    setRole('MEMBRE');
    setIsGuestMember(true);
    setAuthToken(null);
  };

  const signOut = () => {
    setToken(null);
    setRole(null);
    setIsGuestMember(false);
    setAuthToken(null);
  };

  const value = useMemo(
    () => ({
      token,
      role,
      isGuestMember,
      isAuthenticating,
      signIn,
      continueAsMember,
      signOut,
    }),
    [token, role, isGuestMember, isAuthenticating]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
};
