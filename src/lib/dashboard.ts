export type ClearedStatus = 'yes' | 'no_cap' | 'no_stop_loss';

export type DashboardToday = {
  bet_day: string;
  units_used: number;
  units_remaining: number;
  max_units_per_day: number;
  day_pnl_cents: number;
  cleared_to_bet: ClearedStatus;
  waterfall_preview: {
    spend_cents: number;
    repay_cents: number;
    save_cents: number;
  };
};

/** Human reason the gate is shut, or null when cleared. */
export function clearedReason(status: ClearedStatus): string | null {
  switch (status) {
    case 'yes':
      return null;
    case 'no_cap':
      return 'Daily unit cap reached';
    case 'no_stop_loss':
      return 'Stop-loss hit for today';
  }
}

/** Cents to an unsigned AUD string, e.g. 15000 -> "$150.00". */
export function dollars(cents: number): string {
  return (Math.abs(cents) / 100).toLocaleString('en-AU', {
    style: 'currency',
    currency: 'AUD',
  });
}
