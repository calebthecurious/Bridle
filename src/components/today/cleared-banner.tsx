import { clearedReason, type ClearedStatus } from '@/lib/dashboard';
import { MidnightCountdown } from './midnight-countdown';

/**
 * The screen's headline: one giant word answering "can I bet right now?".
 * Green YES, red NO with the reason, and a live countdown to the reset.
 */
export function ClearedBanner({ status }: { status: ClearedStatus }) {
  const cleared = status === 'yes';
  const reason = clearedReason(status);

  return (
    <section
      className={`flex flex-col items-center gap-3 rounded-2xl border p-8 text-center ${
        cleared ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-red-500/30 bg-red-500/5'
      }`}
    >
      <p className="text-muted-foreground text-xs font-medium tracking-[0.25em] uppercase">
        Cleared to bet?
      </p>

      <p
        className={`text-7xl leading-none font-black tracking-tight sm:text-8xl ${
          cleared ? 'text-emerald-400' : 'text-red-500'
        }`}
      >
        {cleared ? 'YES' : 'NO'}
      </p>

      {reason ? <p className="text-red-300">{reason}</p> : null}

      <p className="text-muted-foreground text-sm">
        Resets in <MidnightCountdown /> · Melbourne midnight
      </p>
    </section>
  );
}
