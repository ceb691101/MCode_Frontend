import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { Logo, Spinner } from "../components/ui";
import { APP_NAME } from "../config/app";

/**
 * Hides pages from users who are not logged in. This is for user experience only:
 * the real protection is on the server, which refuses every report call without a valid session.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-sm text-ink-500" aria-busy="true">
        <Logo className="h-12 w-12" />
        <span className="inline-flex items-center gap-2">
          <Spinner className="h-4 w-4 text-brand-700" /> Loading {APP_NAME}…
        </span>
      </div>
    );
  }
  if (status !== "authenticated") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}
