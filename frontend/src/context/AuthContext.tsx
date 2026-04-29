import { createContext, useEffect, useMemo, useState } from "react";
import type { PropsWithChildren } from "react";
import { clearAccessToken, clearCurrentTeamId, getAccessToken, setAccessToken } from "../services/storage";
import * as authService from "../services/auth.service";
import type { AuthUser } from "../types/auth";

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
  refreshMe: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(getAccessToken());
  const [loading, setLoading] = useState(true);

  const logout = () => {
    clearAccessToken();
    clearCurrentTeamId();
    setToken(null);
    setUser(null);
  };

  const login = (nextToken: string, nextUser: AuthUser) => {
    setAccessToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  };

  const refreshMe = async () => {
    if (!getAccessToken()) {
      setUser(null);
      return;
    }
    try {
      const me = await authService.getMe();
      setUser(me);
    } catch {
      logout();
    }
  };

  useEffect(() => {
    const boot = async () => {
      try {
        if (!token) return;
        const me = await authService.getMe();
        setUser(me);
      } catch {
        logout();
      } finally {
        setLoading(false);
      }
    };

    void boot();
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
      refreshMe,
    }),
    [loading, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
