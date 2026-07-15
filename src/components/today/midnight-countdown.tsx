'use client';

import { useEffect, useState } from 'react';

/**
 * Milliseconds until the next Melbourne midnight — the moment the day resets and
 * the gate reopens. Offset is read at "now", so it stays correct across the DST
 * shift to within the countdown's own resolution.
 */
function msToMelbourneMidnight(): number {
  const now = new Date();
  const melbourneNow = new Date(now.toLocaleString('en-US', { timeZone: 'Australia/Melbourne' }));
  const offset = now.getTime() - melbourneNow.getTime();

  const nextMidnight = new Date(melbourneNow);
  nextMidnight.setHours(24, 0, 0, 0);

  return nextMidnight.getTime() + offset - now.getTime();
}

function format(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function MidnightCountdown() {
  // Null on the server and first paint, so SSR and hydration agree; the clock
  // starts once mounted.
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setLabel(format(msToMelbourneMidnight()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="tabular-nums" suppressHydrationWarning>
      {label ?? '--:--:--'}
    </span>
  );
}
