'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { BET_RESULTS, REVIEW_TAGS, dollars, type PendingBet } from '@/lib/dashboard';

type ApiResponse = { reason?: string; error?: string };

function PendingBetCard({ bet }: { bet: PendingBet }) {
  const router = useRouter();
  const [result, setResult] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The forced choice: settlement is impossible until a review tag is picked.
  const canSubmit = result !== null && tag !== null && !submitting;

  async function settle() {
    if (!canSubmit) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/bets/${bet.id}/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ result, review_tag: tag }),
      });
      if (res.ok) {
        router.refresh();
        return;
      }
      const payload = (await res.json().catch(() => ({}))) as ApiResponse;
      setError(payload.reason ?? payload.error ?? `Could not settle (${res.status}).`);
    } catch {
      setError('Network error — the bet was not settled.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <li className="border-border flex flex-col gap-3 rounded-xl border p-4">
      <div className="flex items-baseline justify-between">
        <span className="font-medium">{bet.selection_name ?? 'Unnamed selection'}</span>
        <span className="text-muted-foreground text-sm tabular-nums">
          @ {bet.odds} · {dollars(bet.stake_cents)}
        </span>
      </div>
      {bet.race_ref ? <span className="text-muted-foreground text-xs">{bet.race_ref}</span> : null}

      <div className="flex flex-col gap-1.5">
        <span className="text-muted-foreground text-xs">Result</span>
        <div className="grid grid-cols-4 gap-1.5">
          {BET_RESULTS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setResult(r)}
              className={`rounded-lg border py-1.5 text-sm capitalize ${
                result === r
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border text-muted-foreground'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-muted-foreground text-xs">
          Review tag <span className="text-destructive">(required)</span>
        </span>
        <div className="flex flex-col gap-1.5">
          {REVIEW_TAGS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTag(t.value)}
              className={`rounded-lg border px-3 py-2 text-left text-sm ${
                tag === t.value
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border text-muted-foreground'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error ? <p className="text-destructive text-sm">{error}</p> : null}

      <Button type="button" className="w-full" disabled={!canSubmit} onClick={settle}>
        {submitting ? 'Settling…' : tag === null ? 'Pick a review tag to settle' : 'Settle bet'}
      </Button>
    </li>
  );
}

export function SettleList({ bets }: { bets: PendingBet[] }) {
  if (bets.length === 0) {
    return (
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold">Pending bets</h2>
        <p className="text-muted-foreground text-sm">Nothing to settle.</p>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">Pending bets ({bets.length})</h2>
      <ul className="flex flex-col gap-3">
        {bets.map((bet) => (
          <PendingBetCard key={bet.id} bet={bet} />
        ))}
      </ul>
    </section>
  );
}
