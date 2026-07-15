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

export type PendingBet = {
  id: string;
  selection_name: string | null;
  race_ref: string | null;
  bet_type: string;
  odds: number;
  stake_cents: number;
  created_at: string;
};

export const REVIEW_TAGS = [
  { value: 'good_process_good_outcome', label: 'Good process · good outcome' },
  { value: 'good_process_bad_outcome', label: 'Good process · bad outcome' },
  { value: 'bad_process_good_outcome', label: 'Bad process · good outcome' },
  { value: 'bad_process_bad_outcome', label: 'Bad process · bad outcome' },
] as const;

export const BET_RESULTS = ['win', 'place', 'loss', 'void'] as const;

/** The gate's 409 reasons, in words a person can act on. */
export const GATE_REASON_TEXT: Record<string, string> = {
  CAP_REACHED: 'Daily unit cap reached — no more bets today.',
  STOP_LOSS: 'Stop-loss hit — the day is closed.',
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
