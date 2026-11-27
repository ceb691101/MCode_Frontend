import { useEffect, useRef } from "react";

const EVENTS = ["mousedown", "keydown", "touchstart", "scroll"] as const;

/**
 * Logs out after a period without keyboard, mouse or touch activity, so a report is not left
 * open on a shared computer. The server has the same idle limit and enforces it regardless.
 */
export function useIdleLogout(enabled: boolean, idleMs: number, onIdle: () => void) {
  const timer = useRef<number | undefined>(undefined);
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;

  useEffect(() => {
    if (!enabled) return;
    const reset = () => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => onIdleRef.current(), idleMs);
    };
    reset();
    EVENTS.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => {
      window.clearTimeout(timer.current);
      EVENTS.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [enabled, idleMs]);
}
