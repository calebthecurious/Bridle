'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dollars, GATE_REASON_TEXT } from '@/lib/dashboard';

type ApiResponse = { reason?: string; error?: string };

export function BetEntrySheet({ unitCents }: { unitCents: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [gateReason, setGateReason] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setGateReason(null);
    setError(null);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    reset();
    setSubmitting(true);

    const form = event.currentTarget;
    const data = new FormData(form);
    const body = {
      selection: String(data.get('selection') ?? '').trim(),
      race_ref: String(data.get('race_ref') ?? '').trim(),
      odds: Number(data.get('odds')),
      // The field collects a percentage; place_bet wants a probability in [0,1].
      est_prob: Number(data.get('est_prob')) / 100,
    };

    try {
      const res = await fetch('/api/bets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.status === 201) {
        form.reset();
        setOpen(false);
        router.refresh();
        return;
      }

      const payload = (await res.json().catch(() => ({}))) as ApiResponse;
      if (res.status === 409) {
        setGateReason(payload.reason ?? 'BLOCKED');
      } else {
        setError(payload.error ?? payload.reason ?? `Could not place bet (${res.status}).`);
      }
    } catch {
      setError('Network error — the bet was not placed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        className="w-full"
        onClick={() => {
          reset();
          setOpen(true);
        }}
      >
        Place bet
      </Button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="bg-card relative w-full rounded-t-2xl border p-5 sm:max-w-md sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Manual bet</h2>
              <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
                Close
              </Button>
            </div>

            {gateReason ? (
              <div className="border-destructive/40 bg-destructive/10 mb-4 rounded-xl border p-4">
                <p className="text-destructive text-sm font-semibold tracking-wide uppercase">
                  Blocked
                </p>
                <p className="text-destructive mt-1 text-base font-medium">
                  {GATE_REASON_TEXT[gateReason] ?? gateReason}
                </p>
              </div>
            ) : null}

            <form onSubmit={onSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="selection">Selection</Label>
                <Input id="selection" name="selection" required placeholder="Runner name" />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="race_ref">Race</Label>
                <Input id="race_ref" name="race_ref" placeholder="e.g. FLEM-R7" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="odds">Decimal odds</Label>
                  <Input
                    id="odds"
                    name="odds"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="1.01"
                    required
                    placeholder="4.00"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="est_prob">Est. win prob (%)</Label>
                  <Input
                    id="est_prob"
                    name="est_prob"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="0.1"
                    max="100"
                    required
                    placeholder="30"
                  />
                </div>
              </div>

              <div className="bg-muted/40 flex items-center justify-between rounded-xl border px-4 py-3">
                <span className="text-muted-foreground text-sm">Stake (fixed)</span>
                <span className="text-primary text-lg font-semibold tabular-nums">
                  {dollars(unitCents)}
                </span>
              </div>

              {error ? <p className="text-destructive text-sm">{error}</p> : null}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? 'Placing…' : `Place ${dollars(unitCents)} bet`}
              </Button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
