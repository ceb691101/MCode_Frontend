import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { FaArrowRightFromBracket, FaCubes } from "react-icons/fa6";
import { useAuth } from "../auth/AuthContext";
import { useIdleLogout } from "../auth/useIdleLogout";
import { Logo, PAGE_WIDTH, Spinner } from "../components/ui";
import { APP_NAME, APP_TAGLINE, APP_VERSION, COPYRIGHT } from "../config/app";

/** Same as the server's idle timeout (mcode.security.session.idle-timeout). */
const IDLE_LOGOUT_MS = 15 * 60 * 1000;

function initials(name: string | null | undefined, fallback: string) {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return fallback.slice(0, 2).toUpperCase();
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
}

export default function AppLayout() {
  const { user, signOut, status } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
      navigate("/login", { replace: true });
    }
  }

  useIdleLogout(status === "authenticated", IDLE_LOGOUT_MS, handleLogout);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? "bg-white/15 text-white shadow-[inset_0_-2px_0_rgb(255_255_255/0.85)]" : "text-white/75 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 text-white shadow-[0_2px_12px_rgb(46_0_0/0.25)] print:hidden">
        <div className={`${PAGE_WIDTH} flex h-16 items-center gap-4`}>
          <div className="flex items-center gap-3">
            <Logo className="h-9 w-9 ring-2 ring-white/20" />
            <div className="leading-tight">
              <div className="text-[15px] font-bold tracking-tight">{APP_NAME}</div>
              <div className="hidden text-[11px] text-white/60 sm:block">{APP_TAGLINE}</div>
            </div>
          </div>

          <nav aria-label="Reports" className="ml-2 hidden h-full items-center md:flex">
            <span className="mr-4 h-6 w-px bg-white/15" aria-hidden />
            <NavLink to="/material-details" className={navClass}>
              <FaCubes className="h-3.5 w-3.5" aria-hidden /> Material details
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2.5 rounded-full bg-white/10 py-1 pl-1 pr-3" title={user ? `Logged in as ${user.name ?? user.userId}` : undefined}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-xs font-bold text-brand-800" aria-hidden>
                {initials(user?.name, user?.userId ?? "?")}
              </span>
              <span className="hidden min-w-0 leading-tight sm:block">
                <span className="block max-w-[180px] truncate text-[13px] font-semibold">{user?.name || user?.userId}</span>
                <span className="block text-[11px] text-white/60 tabular">
                  {user?.name ? `${user.userId} · ` : ""}
                  {user?.maskedMobile}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              aria-label="Log out"
              title="Log out"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-60"
            >
              {signingOut ? <Spinner /> : <FaArrowRightFromBracket className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-ink-200 bg-white/60 print:hidden">
        <div className={`${PAGE_WIDTH} flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4 text-xs text-ink-500`}>
          <span>{COPYRIGHT}</span>
          <span className="flex items-center gap-3">
            <span>Logged out after 15 minutes without activity</span>
            <span className="rounded-md border border-ink-200 bg-white px-2 py-0.5 font-semibold text-ink-600 tabular">Version {APP_VERSION}</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
