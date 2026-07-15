/**
 * @vitest-environment node
 *
 * Integration test against the local Supabase stack. Requires `npm run db:start`.
 * Drives place_bet()/settle_bet() over PostgREST as a real signed-in user.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const ANON_KEY = process.env.SUPABASE_ANON_KEY!;

const TEST_EMAIL = 'settle-bet-test@bridle.local';
const TEST_PASSWORD = 'settle-bet-test-password';
const TAG = 'good_process_good_outcome';

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

let userId: string;
let user: SupabaseClient;

async function resetDay() {
  await admin.from('bets').delete().eq('user_id', userId);
  await admin.from('daily_ledger').delete().eq('user_id', userId);
}

/** Place one 1-unit ($100) win bet at the given odds and return its id. */
async function placeBet(odds: number): Promise<string> {
  const { data, error } = await user.rpc('place_bet', {
    p_selection: 'Runner',
    p_odds: odds,
    p_est_prob: 0.4,
    p_race_ref: 'FLEM-R1',
  });
  if (error) throw new Error(`place_bet failed: ${error.message}`);
  return data.id;
}

async function ledger() {
  const { data } = await admin
    .from('daily_ledger')
    .select('pnl_cents, spend_cents, repay_cents, save_cents, stop_loss_hit_at')
    .eq('user_id', userId)
    .single();
  return data!;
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

beforeEach(resetDay);

describe('settle_bet — payout, P&L and the profit waterfall', () => {
  // settings: unit $100, tier1 $100, tier2 $100, stop-loss $300.
  // A win at odds O on a $100 stake yields pnl = 100*(O-1) dollars.
  it('pnl +$50 → spend 50, repay 0, save 0', async () => {
    const id = await placeBet(1.5); // payout $150, pnl +$50
    await user.rpc('settle_bet', { p_bet_id: id, p_result: 'win', p_review_tag: TAG });

    const l = await ledger();
    expect(l.pnl_cents).toBe(5000);
    expect(l.spend_cents).toBe(5000);
    expect(l.repay_cents).toBe(0);
    expect(l.save_cents).toBe(0);
  });

  it('pnl +$150 → spend 100, repay 50, save 0', async () => {
    const id = await placeBet(2.5); // payout $250, pnl +$150
    await user.rpc('settle_bet', { p_bet_id: id, p_result: 'win', p_review_tag: TAG });

    const l = await ledger();
    expect(l.pnl_cents).toBe(15000);
    expect(l.spend_cents).toBe(10000);
    expect(l.repay_cents).toBe(5000);
    expect(l.save_cents).toBe(0);
  });

  it('pnl +$250 → spend 100, repay 100, save 50', async () => {
    const id = await placeBet(3.5); // payout $350, pnl +$250
    await user.rpc('settle_bet', { p_bet_id: id, p_result: 'win', p_review_tag: TAG });

    const l = await ledger();
    expect(l.pnl_cents).toBe(25000);
    expect(l.spend_cents).toBe(10000);
    expect(l.repay_cents).toBe(10000);
    expect(l.save_cents).toBe(5000);
  });

  it('pnl −$200 → waterfall all zero, stop-loss NOT tripped (threshold is $300)', async () => {
    const id1 = await placeBet(2.0);
    const id2 = await placeBet(2.0);
    await user.rpc('settle_bet', { p_bet_id: id1, p_result: 'loss', p_review_tag: TAG });
    await user.rpc('settle_bet', { p_bet_id: id2, p_result: 'loss', p_review_tag: TAG });

    const l = await ledger();
    expect(l.pnl_cents).toBe(-20000);
    expect(l.spend_cents).toBe(0);
    expect(l.repay_cents).toBe(0);
    expect(l.save_cents).toBe(0);
    expect(l.stop_loss_hit_at).toBeNull();
  });

  it('trips the stop-loss when the day crosses −$300', async () => {
    // Three losing units = −$300, exactly the threshold.
    const ids = [await placeBet(2.0), await placeBet(2.0), await placeBet(2.0)];
    for (const id of ids) {
      await user.rpc('settle_bet', { p_bet_id: id, p_result: 'loss', p_review_tag: TAG });
    }
    const l = await ledger();
    expect(l.pnl_cents).toBe(-30000);
    expect(l.stop_loss_hit_at).not.toBeNull();
  });
});

describe('settle_bet — the discipline rules', () => {
  it('raises TAG_REQUIRED on a win with no review tag', async () => {
    const id = await placeBet(2.0);
    const { error } = await user.rpc('settle_bet', {
      p_bet_id: id,
      p_result: 'win',
      p_review_tag: null,
    });
    expect(error?.message).toContain('TAG_REQUIRED');
  });

  it('raises TAG_REQUIRED on a loss with no review tag', async () => {
    const id = await placeBet(2.0);
    const { error } = await user.rpc('settle_bet', {
      p_bet_id: id,
      p_result: 'loss',
      p_review_tag: null,
    });
    expect(error?.message).toContain('TAG_REQUIRED');
  });

  it('allows a void with no tag (nothing happened, nothing to grade)', async () => {
    const id = await placeBet(2.0);
    const { error } = await user.rpc('settle_bet', {
      p_bet_id: id,
      p_result: 'void',
      p_review_tag: null,
    });
    expect(error).toBeNull();
    const l = await ledger();
    expect(l.pnl_cents).toBe(0); // void returns the stake
  });

  it('allows settlement AFTER the stop-loss is already hit', async () => {
    const id = await placeBet(2.0);
    // Close the day out-of-band.
    await admin
      .from('daily_ledger')
      .update({ stop_loss_hit_at: new Date().toISOString() })
      .eq('user_id', userId);

    const { error } = await user.rpc('settle_bet', {
      p_bet_id: id,
      p_result: 'win',
      p_review_tag: TAG,
    });
    expect(error).toBeNull();

    const { data: bet } = await admin.from('bets').select('result').eq('id', id).single();
    expect(bet!.result).toBe('win');
  });

  it('raises TYPE_NOT_IMPLEMENTED for a non-win bet type', async () => {
    // place_bet only makes 'win' bets, so insert an each_way directly as admin.
    const { data: bet } = await admin
      .from('bets')
      .insert({
        user_id: userId,
        bet_type: 'each_way',
        stake_cents: 10000,
        odds: 4.0,
        place_odds: 2.0,
        bet_day: (await admin.rpc('melbourne_today')).data,
      })
      .select('id')
      .single();

    const { error } = await user.rpc('settle_bet', {
      p_bet_id: bet!.id,
      p_result: 'win',
      p_review_tag: TAG,
    });
    expect(error?.message).toContain('TYPE_NOT_IMPLEMENTED');
  });
});
