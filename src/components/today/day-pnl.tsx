import { dollars } from '@/lib/dashboard';

export function DayPnl({ cents }: { cents: number }) {
  const color = cents > 0 ? 'text-emerald-400' : cents < 0 ? 'text-red-500' : 'text-foreground';
  const sign = cents > 0 ? '+' : cents < 0 ? '−' : '';

  return (
    <div className="flex flex-col gap-1">
      <p className="text-muted-foreground text-sm">Day P&amp;L</p>
      <p className={`text-4xl font-bold tabular-nums ${color}`}>
        {sign}
        {dollars(cents)}
      </p>
    </div>
  );
}
