"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { toClock } from "@academyos/frontend-shared/lib/utils/format";

export function useRetryCountdown() {
  const [remaining, setRemaining] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  const start = useCallback(
    (seconds: number) => {
      stop();
      setRemaining(Math.max(0, Math.floor(seconds)));
      timer.current = setInterval(() => {
        setRemaining((value) => {
          if (value <= 1) {
            stop();
            return 0;
          }
          return value - 1;
        });
      }, 1000);
    },
    [stop],
  );

  useEffect(() => stop, [stop]);

  return {
    start,
    stop,
    remaining,
    isBlocked: remaining > 0,
    label: toClock(remaining),
  };
}
