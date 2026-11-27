import type { ReactNode } from "react";
import { FaCircleCheck, FaCircleExclamation, FaCircleInfo } from "react-icons/fa6";

/* Shared building blocks, so every screen looks the same (NCRE-style primitives in MIS colours). */

/** Width of the header, page content and footer: wide, with small side margins. */
export const PAGE_WIDTH = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";

export const btn = {
  base: "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold leading-none whitespace-nowrap transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700/30 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50",
  primary: "bg-brand-700 text-white hover:bg-brand-800 active:bg-brand-900",
  secondary: "border border-ink-300 bg-white text-ink-700 hover:border-ink-400 hover:bg-ink-50",
  ghost: "text-brand-700 hover:bg-brand-50",
  sm: "px-3 py-2 text-xs",
};

/** Light colour accents for cards: a strip along the top, a soft tint behind the header, a coloured icon. */
export type Accent = "brand" | "indigo" | "sky" | "emerald" | "amber" | "violet" | "rose";

export const ACCENTS: Record<Accent, { bar: string; tint: string; icon: string; text: string }> = {
  brand: { bar: "border-t-brand-600", tint: "bg-gradient-to-r from-brand-50 to-white", icon: "bg-brand-100 text-brand-700", text: "text-brand-700" },
  indigo: { bar: "border-t-indigo-400", tint: "bg-gradient-to-r from-indigo-50 to-white", icon: "bg-indigo-100 text-indigo-600", text: "text-indigo-700" },
  sky: { bar: "border-t-sky-400", tint: "bg-gradient-to-r from-sky-50 to-white", icon: "bg-sky-100 text-sky-600", text: "text-sky-700" },
  emerald: { bar: "border-t-emerald-400", tint: "bg-gradient-to-r from-emerald-50 to-white", icon: "bg-emerald-100 text-emerald-600", text: "text-emerald-700" },
  amber: { bar: "border-t-amber-400", tint: "bg-gradient-to-r from-amber-50 to-white", icon: "bg-amber-100 text-amber-700", text: "text-amber-700" },
  violet: { bar: "border-t-violet-400", tint: "bg-gradient-to-r from-violet-50 to-white", icon: "bg-violet-100 text-violet-600", text: "text-violet-700" },
  rose: { bar: "border-t-rose-400", tint: "bg-gradient-to-r from-rose-50 to-white", icon: "bg-rose-100 text-rose-600", text: "text-rose-700" },
};

export function Card({ children, className = "", label, accent }: { children: ReactNode; className?: string; label?: string; accent?: Accent }) {
  return (
    <section
      aria-label={label}
      className={`overflow-hidden rounded-xl border border-ink-200 bg-white shadow-card ${accent ? `border-t-[3px] ${ACCENTS[accent].bar}` : ""} ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({ title, subtitle, actions, icon, accent }: { title: string; subtitle?: ReactNode; actions?: ReactNode; icon?: ReactNode; accent?: Accent }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 px-5 py-4 ${accent ? ACCENTS[accent].tint : ""}`}>
      <div className="flex min-w-0 items-center gap-3">
        {icon && (
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${accent ? ACCENTS[accent].icon : "bg-ink-100 text-ink-600"}`}>{icon}</span>
        )}
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink-800">{title}</h2>
          {subtitle && <p className="text-xs text-ink-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 print:hidden">{actions}</div>}
    </div>
  );
}

type AlertTone = "error" | "warning" | "info" | "success";

const tones: Record<AlertTone, { box: string; icon: ReactNode }> = {
  error: { box: "border-red-200 bg-red-50 text-red-800", icon: <FaCircleExclamation className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden /> },
  warning: { box: "border-amber-200 bg-amber-50 text-amber-900", icon: <FaCircleExclamation className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden /> },
  info: { box: "border-ink-200 bg-ink-50 text-ink-700", icon: <FaCircleInfo className="mt-0.5 h-4 w-4 shrink-0 text-ink-500" aria-hidden /> },
  success: { box: "border-emerald-200 bg-emerald-50 text-emerald-800", icon: <FaCircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden /> },
};

export function Alert({ tone, children, action }: { tone: AlertTone; children: ReactNode; action?: ReactNode }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${tones[tone].box}`}>
      {tones[tone].icon}
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} aria-hidden />;
}

/** Round EDL emblem (for dark backgrounds and small spaces). */
export function Logo({ className = "h-9 w-9" }: { className?: string }) {
  return <img src="/edl-emblem.png" alt="" width={36} height={36} className={`${className} rounded-full`} />;
}

/** Full Electricity Distribution Lanka logo (for light backgrounds). */
export function EdlLogo({ className = "h-14" }: { className?: string }) {
  return <img src="/edl-logo.png" alt="Electricity Distribution Lanka (Pvt) Ltd" width={728} height={343} className={`${className} w-auto`} />;
}
