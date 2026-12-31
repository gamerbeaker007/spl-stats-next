"use client";

import { getAuthStatus, loginAction, logoutAction } from "@/lib/backend/actions/auth-actions";
import { keychainSignBuffer } from "@/lib/frontend/keychain";
import { clearSplSession, splSessionChanged } from "@/lib/frontend/spl-session";
import { clearAllFilterStorage } from "@/lib/shared/card-filter-utils";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";

interface AuthUser {
  username: string;
  isAuthenticated: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  /** Resolves to false when logged in here but SPL gave no token (`useSplSession` stays null). */
  login: (username: string) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
  isAuthenticated: boolean;
  refreshAuth: () => Promise<void>;
  /** Incremented each time a monitored-account re-auth succeeds. Consumers
   *  can include this in useEffect deps to react to token status changes. */
  reAuthVersion: number;
  notifyReAuth: () => void;
  /** Incremented each time token verification completes. Consumers can include
   *  this in useEffect deps to refresh the token alert state. */
  tokenStatusVersion: number;
  notifyTokenVerified: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reAuthVersion, setReAuthVersion] = useState(0);
  const [tokenStatusVersion, setTokenStatusVersion] = useState(0);

  // Check if user is logged in (from server). State is only set once the
  // request settles, so this is safe to start from an effect.
  const loadAuthStatus = (): Promise<void> =>
    getAuthStatus()
      .then(
        (data) => {
          if (data.authenticated && data.username) {
            setUser({
              username: data.username,
              isAuthenticated: true,
            });
          } else {
            setUser(null);
          }
        },
        (error: unknown) => {
          console.error("Auth check error:", error);
          setError("Auth check error");
          setUser(null);
        }
      )
      .finally(() => {
        setLoading(false);
      });

  const checkAuthStatus = async () => {
    setError(null);
    await loadAuthStatus();
  };

  // Login function - throws errors for caller to handle
  const login = async (username: string) => {
    try {
      setError(null);

      const finalTimestamp = Date.now();
      const message = `${username.toLowerCase()}${finalTimestamp}`;

      // Get signature if not provided
      const finalSignature = await keychainSignBuffer(username, message);

      // Use server action instead of API route
      const result = await loginAction(username.toLowerCase(), finalTimestamp, finalSignature);

      if (!result.success) {
        const errorMsg = result.error || "Login failed";
        setError(errorMsg);
        throw new Error(errorMsg);
      }

      // Refresh auth status after successful login
      splSessionChanged();
      await checkAuthStatus();
      return result.splSession ?? false;
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
        throw err; // Re-throw API errors
      } else {
        const errorMsg = "Network error during login";
        setError(errorMsg);
        throw new Error(errorMsg);
      }
    }
  };

  // Logout function - logs errors but doesn't throw
  const logout = async () => {
    try {
      setError(null);
      clearAllFilterStorage();
      await logoutAction();
    } catch (error) {
      console.error("Logout network error:", error);
      setError("Logout network error");
    } finally {
      clearSplSession();
      setUser(null);
    }
  };

  // Clear error function
  const clearError = () => {
    setError(null);
  };

  // Check auth status on mount (`error` already starts out `null`)
  useEffect(() => {
    loadAuthStatus();
  }, []);

  const contextValue: AuthContextType = {
    user,
    loading,
    error,
    login,
    logout,
    clearError,
    isAuthenticated: !!user,
    refreshAuth: checkAuthStatus,
    reAuthVersion,
    notifyReAuth: () => setReAuthVersion((v) => v + 1),
    tokenStatusVersion,
    notifyTokenVerified: () => setTokenStatusVersion((v) => v + 1),
  };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
