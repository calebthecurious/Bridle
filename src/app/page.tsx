import { redirect } from 'next/navigation';
import { signOut } from '@/app/auth/actions';
import { Button } from '@/components/ui/button';
import { BetEntrySheet } from '@/components/today/bet-entry-sheet';
import { ClearedBanner } from '@/components/today/cleared-banner';
import { DayPnl } from '@/components/today/day-pnl';
import { SettleList } from '@/components/today/settle-list';
import { UnitDots } from '@/components/today/unit-dots';
import { WaterfallBar } from '@/components/today/waterfall-bar';
import { createClient } from '@/lib/supabase/server';
import { APP_NAME } from '@/lib/app';
import type { DashboardToday, PendingBet } from '@/lib/dashboard';

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Middleware already gates this route; this is defence in depth, not a substitute.
  if (!user) redirect('/login');

  const { data, error } = await supabase.rpc('dashboard_today');
  const dash = data as DashboardToday | null;

  const { data: settingsRow } = await supabase.from('settings').select('unit_cents').single();
  const unitCents = settingsRow?.unit_cents ?? 0;

  const { data: pendingRows } = await supabase
    .from('bets')
    .select('id, selection_name, race_ref, bet_type, odds, stake_cents, created_at')
    .is('result', null)
    .order('created_at', { ascending: true });
  const pending = (pendingRows ?? []) as PendingBet[];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col gap-6 p-5">
      <header className="flex items-center justify-between">
        <span className="text-primary text-lg font-semibold tracking-tight">{APP_NAME}</span>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">
            Sign out
          </Button>
        </form>
      </header>

      {error || !dash ? (
        <p className="text-destructive rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm">
          Could not load today. {error?.message ?? 'No data.'}
        </p>
      ) : (
        <>
          <ClearedBanner status={dash.cleared_to_bet} />
          <BetEntrySheet unitCents={unitCents} />
          <UnitDots used={dash.units_used} max={dash.max_units_per_day} />
          <DayPnl cents={dash.day_pnl_cents} />
          <WaterfallBar
            spend={dash.waterfall_preview.spend_cents}
            repay={dash.waterfall_preview.repay_cents}
            save={dash.waterfall_preview.save_cents}
          />
          <SettleList bets={pending} />
        </>
      )}
    </main>
  );
}
