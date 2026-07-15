import { dollars } from '@/lib/dashboard';

type Props = { spend: number; repay: number; save: number };

/** Stacked bar showing where today's profit falls: spend -> repay -> save. */
export function WaterfallBar({ spend, repay, save }: Props) {
  const total = spend + repay + save;
  const pct = (v: number) => (total > 0 ? (v / total) * 100 : 0);

  const segments = [
    { label: 'Spend', cents: spend, bar: 'bg-chart-1' },
    { label: 'Repay', cents: repay, bar: 'bg-chart-2' },
    { label: 'Save', cents: save, bar: 'bg-chart-3' },
  ];

  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground text-sm">Profit waterfall</p>

      <div className="bg-secondary flex h-4 w-full overflow-hidden rounded-full">
        {total > 0
          ? segments.map((s) =>
              s.cents > 0 ? (
                <div key={s.label} className={s.bar} style={{ width: `${pct(s.cents)}%` }} />
              ) : null,
            )
          : null}
      </div>

      {total === 0 ? (
        <p className="text-muted-foreground text-xs">No profit to allocate yet.</p>
      ) : null}

      <ul className="grid grid-cols-3 gap-2 text-xs">
        {segments.map((s) => (
          <li key={s.label} className="flex flex-col gap-1">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${s.bar}`} aria-hidden />
              {s.label}
            </span>
            <span className="text-foreground tabular-nums">{dollars(s.cents)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
