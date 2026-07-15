/**
 * @vitest-environment node
 *
 * The narrowest possible test of the gate's lock: seed the day to units_used = 9
 * (one slot left), then fire TWO place_bet() calls from two independent clients at
 * the same instant. Exactly one must win the slot; the other must get CAP_REACHED.
 *
 * Repeated 20 times. A read-then-write gate in application code passes this
 * intermittently — both clients read "9", both think they hold the 10th slot, and
 * the day ends on 11. It must pass 20/20 or the lock is not doing its job.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const ANON_KEY = process.env.SUPABASE_ANON_KEY!;

const TEST_EMAIL = 'place-bet-race-test@bridle.local';
const TEST_PASSWORD = 'place-bet-race-test-password';
const ROUNDS = 20;

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

let userId: string;
let betDay: string;
let clientA: SupabaseClient;
let clientB: SupabaseClient;

async function signedInClient() {
  const c = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await c.auth.signInWithPassword({ email: TEST_EMAIL, password: TEST_PASSWORD });
  if (error) throw error;
  return c;
}

/** Reset the day to units_used = 9: one slot below the 10-unit cap. */
async function seedNineUsed() {
  await admin.from('bets').delete().eq('user_id', userId);
  await admin.from('daily_ledger').upsert({
    user_id: userId,
    bet_day: betDay,
    units_used: 9,
    staked_cents: 90000,
    pnl_cents: 0,
    stop_loss_hit_at: null,
  });
}

beforeAll(async () => {
  const { data: existing } = await admin.auth.admin.listUsers();
  const stale = existing.users.find((u) => u.email === TEST_EMAIL);
  if (stale) await admin.auth.admin.deleteUser(stale.id);

  const { data: created, error } = await admin.auth.admin.createUser({
    email: TEST_EMAIL,
    password: TEST_PASSWORD,
    email_confirm: true,
  });
  if (error) throw error;
  userId = created.user.id;

  betDay = (await admin.rpc('melbourne_today')).data as string;

  // Two independent clients, two separate sessions — genuinely two callers.
  clientA = await signedInClient();
  clientB = await signedInClient();
});

afterAll(async () => {
  if (userId) await admin.auth.admin.deleteUser(userId);
});

describe('place_bet — two clients race for the last unit', () => {
  it(`gives the slot to exactly one client, ${ROUNDS} rounds, zero flakes`, async () => {
    const summary: Array<{ round: number; ok: number; capped: number; units: number }> = [];

    for (let round = 1; round <= ROUNDS; round++) {
      await seedNineUsed();

      // Both fire at the same instant.
      const [a, b] = await Promise.all([
        clientA.rpc('place_bet', {
          p_selection: `A r${round}`,
          p_odds: 3.0,
          p_est_prob: 0.4,
          p_race_ref: `R${round}`,
        }),
        clientB.rpc('place_bet', {
          p_selection: `B r${round}`,
          p_odds: 3.0,
          p_est_prob: 0.4,
          p_race_ref: `R${round}`,
        }),
      ]);

      const results = [a, b];
      const ok = results.filter((r) => r.error === null).length;
      const capped = results.filter((r) => r.error?.message.includes('CAP_REACHED')).length;

      const { data: ledger } = await admin
        .from('daily_ledger')
        .select('units_used')
        .eq('user_id', userId)
        .single();
      const units = Number(ledger!.units_used);

      const { count } = await admin
        .from('bets')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      summary.push({ round, ok, capped, units });

      // The four invariants, checked every single round.
      expect(ok, `round ${round}: exactly one success`).toBe(1);
      expect(capped, `round ${round}: exactly one CAP_REACHED`).toBe(1);
      expect(units, `round ${round}: ledger lands on the cap, never over`).toBe(10);
      expect(count, `round ${round}: exactly one bet was written`).toBe(1);
    }

    // One line so the pasted output shows every round did the same thing.
    console.log(
      `\n  round-by-round (ok/capped/units):\n  ` +
        summary.map((s) => `r${s.round}:${s.ok}/${s.capped}/${s.units}`).join('  '),
    );
  });
});
