/**
 * @vitest-environment node
 *
 * Integration test against the local Supabase stack. Requires `npm run db:start`.
 * It drives place_bet() as a real signed-in user over PostgREST — the same path the
 * app takes — rather than calling the SQL directly as a superuser, because the grants
 * and RLS are part of what makes the gate a gate.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const ANON_KEY = process.env.SUPABASE_ANON_KEY!;

const TEST_EMAIL = 'place-bet-test@bridle.local';
const TEST_PASSWORD = 'place-bet-test-password';

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

let userId: string;
let user: SupabaseClient;

beforeAll(async () => {
  // A clean user each run, so a previous run's ledger cannot make this pass or fail.
  const { data: existing } = await admin.auth.admin.listUsers();
  const stale = existing.users.find((u) => u.email === TEST_EMAIL);
  if (stale) await admin.auth.admin.deleteUser(stale.id);

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: TEST_EMAIL,
    password: TEST_PASSWORD,
    email_confirm: true,
  });
  if (createError) throw createError;
  userId = created.user.id;

  user = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error: signInError } = await user.auth.signInWithPassword({
    email: TEST_EMAIL,
    password: TEST_PASSWORD,
  });
  if (signInError) throw signInError;
});

afterAll(async () => {
  if (userId) await admin.auth.admin.deleteUser(userId);
});

describe('place_bet — the discipline gate', () => {
  it('stakes exactly settings.unit_cents, and the caller cannot choose otherwise', async () => {
    const { data, error } = await user.rpc('place_bet', {
      p_selection: 'Vow And Declare',
      p_odds: 4.0,
      p_est_prob: 0.3,
      p_race_ref: 'FLEM-R7',
    });

    expect(error).toBeNull();
    expect(data).toMatchObject({
      stake_cents: 10000,
      bet_type: 'win',
      selection_name: 'Vow And Declare',
      race_ref: 'FLEM-R7',
      manual_entry: true,
    });
    // Generated columns: 1/4.0 = 0.25, edge = (0.30 - 0.25) * 100 = 5pp.
    expect(Number(data.implied_prob)).toBeCloseTo(0.25, 10);
    expect(Number(data.edge_pp)).toBeCloseTo(5, 10);
  });

  it('allows exactly max_units_per_day bets, then raises CAP_REACHED on the next one', async () => {
    // One bet is already on the ledger from the test above; take it to the cap.
    const { data: settings } = await admin.from('settings').select('max_units_per_day').single();
    const cap = settings!.max_units_per_day;

    const { data: before } = await admin
      .from('daily_ledger')
      .select('units_used')
      .eq('user_id', userId)
      .single();
    const alreadyUsed = Number(before!.units_used);

    for (let i = alreadyUsed; i < cap; i++) {
      const { error } = await user.rpc('place_bet', {
        p_selection: `Runner ${i + 1}`,
        p_odds: 3.5,
        p_est_prob: 0.35,
        p_race_ref: `FLEM-R${i + 1}`,
      });
      expect(error, `bet ${i + 1} of ${cap} should be allowed`).toBeNull();
    }

    // The ledger is now exactly at the cap.
    const { data: atCap } = await admin
      .from('daily_ledger')
      .select('units_used, staked_cents')
      .eq('user_id', userId)
      .single();
    expect(Number(atCap!.units_used)).toBe(cap);
    expect(Number(atCap!.staked_cents)).toBe(cap * 10000);

    // The bet after the cap is refused.
    const { data: overCap, error: capError } = await user.rpc('place_bet', {
      p_selection: 'One Too Many',
      p_odds: 5.0,
      p_est_prob: 0.25,
      p_race_ref: 'FLEM-R11',
    });

    expect(overCap).toBeNull();
    expect(capError?.message).toContain('CAP_REACHED');

    // And it left nothing behind: still exactly cap bets, still exactly cap units.
    const { count } = await admin
      .from('bets')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);
    expect(count).toBe(cap);

    const { data: after } = await admin
      .from('daily_ledger')
      .select('units_used')
      .eq('user_id', userId)
      .single();
    expect(Number(after!.units_used)).toBe(cap);
  });

  it('raises STOP_LOSS once the day is closed, even with units left', async () => {
    // Fresh day for this user so the cap is not what blocks us.
    await admin.from('bets').delete().eq('user_id', userId);
    await admin.from('daily_ledger').delete().eq('user_id', userId);

    const { data: day } = await admin.rpc('melbourne_today');
    await admin.from('daily_ledger').insert({
      user_id: userId,
      bet_day: day,
      units_used: 0,
      stop_loss_hit_at: new Date().toISOString(),
    });

    const { data, error } = await user.rpc('place_bet', {
      p_selection: 'After The Stop',
      p_odds: 2.5,
      p_est_prob: 0.45,
      p_race_ref: 'FLEM-R1',
    });

    expect(data).toBeNull();
    expect(error?.message).toContain('STOP_LOSS');
  });

  it('holds the cap under concurrency — the reason the gate is in Postgres', async () => {
    await admin.from('bets').delete().eq('user_id', userId);
    await admin.from('daily_ledger').delete().eq('user_id', userId);

    const { data: settings } = await admin.from('settings').select('max_units_per_day').single();
    const cap = settings!.max_units_per_day;

    // Fire twice the cap at once. A read-then-write gate in application code would
    // let several of these through: they would all read the same units_used.
    const attempts = await Promise.all(
      Array.from({ length: cap * 2 }, (_, i) =>
        user.rpc('place_bet', {
          p_selection: `Concurrent ${i + 1}`,
          p_odds: 3.0,
          p_est_prob: 0.4,
          p_race_ref: `RACE-${i + 1}`,
        }),
      ),
    );

    const accepted = attempts.filter((a) => a.error === null).length;
    const refused = attempts.filter((a) => a.error?.message.includes('CAP_REACHED')).length;

    expect(accepted).toBe(cap);
    expect(refused).toBe(cap);

    const { count } = await admin
      .from('bets')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);
    expect(count).toBe(cap);

    const { data: ledger } = await admin
      .from('daily_ledger')
      .select('units_used')
      .eq('user_id', userId)
      .single();
    expect(Number(ledger!.units_used)).toBe(cap);
  });

  it('is closed to anonymous callers', async () => {
    const anon = createClient(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error } = await anon.rpc('place_bet', {
      p_selection: 'Nobody',
      p_odds: 2.0,
      p_est_prob: 0.5,
      p_race_ref: 'X',
    });
    expect(error).not.toBeNull();
  });
});
