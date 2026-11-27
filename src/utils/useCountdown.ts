import { useCallback, useEffect, useRef, useState } from "react";

/** Seconds counting down to zero, based on the wall clock so it stays right if the tab sleeps. */
export function useCountdown() {
  const [remaining, setRemaining] = useState(0);
  const endsAt = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  const stop = useCallback(() => {
    window.clearInterval(timer.current);
    timer.current = undefined;
    setRemaining(0);
  }, []);

  const start = useCallback((seconds: number) => {
    window.clearInterval(timer.current);
    endsAt.current = Date.now() + seconds * 1000;
    setRemaining(seconds);
    timer.current = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) window.clearInterval(timer.current);
    }, 500);
  }, []);

  useEffect(() => () => window.clearInterval(timer.current), []);

  return { remaining, start, stop };
}

export function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
