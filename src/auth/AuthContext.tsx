import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setUnauthorizedHandler, ApiError } from "../api/client";
import { fetchCurrentUser, logout as apiLogout, type User } from "../api/auth";

type Status = "loading" | "anonymous" | "authenticated";

interface AuthState {
  status: Status;
  user: User | null;
  /** Set when the session ended without the user logging out (expired, revoked). */
  notice: string | null;
  signedIn: (user: User) => void;
  signOut: () => Promise<void>;
  clearNotice: () => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

/**
 * Who is logged in. The source of truth is the server session (HttpOnly cookie); this only
 * mirrors it in memory. Nothing is stored in localStorage or sessionStorage.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentUser()
      .then((u) => {
        if (cancelled) return;
        setUser(u);
        setStatus("authenticated");
      })
      .catch(() => {
        if (cancelled) return;
        setUser(null);
        setStatus("anonymous");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setStatus("anonymous");
      setNotice("Your session has ended. Log in again to continue.");
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const signedIn = useCallback((u: User) => {
    setUser(u);
    setNotice(null);
    setStatus("authenticated");
  }, []);

  const signOut = useCallback(async () => {
    try {
      await apiLogout();
    } catch (e) {
      // Already logged out on the server (401) is fine; anything else: still clear the app state.
      if (!(e instanceof ApiError)) throw e;
    } finally {
      setUser(null);
      setStatus("anonymous");
    }
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const value = useMemo(
    () => ({ status, user, notice, signedIn, signOut, clearNotice }),
    [status, user, notice, signedIn, signOut, clearNotice],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
