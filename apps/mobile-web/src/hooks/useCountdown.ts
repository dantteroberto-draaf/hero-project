import { useEffect, useState } from 'react';

export interface CountdownState {
  remainingSeconds: number;
  formatted: string;
  isFinished: boolean;
}

function computeRemaining(endsAt: string | null | undefined): number {
  if (!endsAt) return 0;
  const diffMs = new Date(endsAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / 1000));
}

export function formatSecondsMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function useCountdown(endsAt: string | null | undefined): CountdownState {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    computeRemaining(endsAt),
  );

  useEffect(() => {
    setRemainingSeconds(computeRemaining(endsAt));
    if (!endsAt) return;

    const timer = window.setInterval(() => {
      const next = computeRemaining(endsAt);
      setRemainingSeconds(next);
      if (next <= 0) {
        window.clearInterval(timer);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [endsAt]);

  return {
    remainingSeconds,
    formatted: formatSecondsMmSs(remainingSeconds),
    isFinished: remainingSeconds <= 0,
  };
}
