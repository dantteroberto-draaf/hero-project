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

export interface ServerCountdown {
  isRunning: boolean;
  isFinished: boolean;
  remainingSeconds: number;
  /** 0 a 1. */
  progress: number;
}

/**
 * Cronômetro de uma atividade usando o relógio do servidor: parte dos segundos restantes que a
 * API informou, então funciona mesmo com a hora do aparelho errada.
 */
export function useServerCountdown(
  activity: { startedAt: string; endsAt: string; remainingSeconds: number } | null | undefined,
  fetchedAt: number,
  tickMs = 1000,
): ServerCountdown {
  const [now, setNow] = useState(() => Date.now());
  const endsAtLocal = activity ? fetchedAt + activity.remainingSeconds * 1000 : 0;

  useEffect(() => {
    if (!endsAtLocal) return;
    setNow(Date.now());
    const timer = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= endsAtLocal) window.clearInterval(timer);
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [endsAtLocal, tickMs]);

  if (!activity) return { isRunning: false, isFinished: false, remainingSeconds: 0, progress: 0 };
  const totalMs = Math.max(1, Date.parse(activity.endsAt) - Date.parse(activity.startedAt));
  const leftMs = Math.max(0, endsAtLocal - now);
  return {
    isRunning: true,
    isFinished: leftMs <= 0,
    remainingSeconds: Math.ceil(leftMs / 1000),
    progress: Math.min(1, Math.max(0, 1 - leftMs / totalMs)),
  };
}
