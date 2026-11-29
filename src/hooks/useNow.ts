import { useEffect, useState } from 'react';

export function useNow(intervalMs: number = 15000): number {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [intervalMs]);

  return nowMs;
}
