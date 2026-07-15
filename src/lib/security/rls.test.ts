/**
 * @vitest-environment node
 *
 * Cross-user isolation. Two real users over PostgREST (their own JWTs, not the
 * service role): user B must never see user A's bets, ledger, or dashboard, and
 * must not be able to settle A's bet.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const ANON_KEY = process.env.SUPABASE_ANON_KEY!;

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const USER_A = 'rls-a@bridle.local';
const USER_B = 'rls-b@bridle.local';
const PASSWORD = 'rls-test-password';

let idA: string;
let idB: string;
let clientA: SupabaseClient;
let clientB: SupabaseClient;
let betAId: string;

async function freshUser(email: string) {
  const { data: list } = await admin.auth.admin.listUsers();
  const stale = list.users.find((u) => u.email === email);
  if (stale) await admin.auth.admin.deleteUser(stale.id);
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (error) throw error;
  return data.user.id;
}

beforeAll(async () => {
  idA = await freshUser(USER_A);
  idB = await freshUser(USER_B);

  clientA = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  await clientA.auth.signInWithPassword({ email: USER_A, password: PASSWORD });

  clientB = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  await clientB.auth.signInWithPassword({ email: USER_B, password: PASSWORD });

  // A places a bet through the gate.
  const { data, error } = await clientA.rpc('place_bet', {
    p_selection: 'A private runner',
    p_odds: 3.0,
    p_est_prob: 0.4,
    p_race_ref: 'A-R1',
  });
  if (error) throw error;
  betAId = data.id;
});

afterAll(async () => {
  if (idA) await admin.auth.admin.deleteUser(idA);
  if (idB) await admin.auth.admin.deleteUser(idB);
});

describe('RLS: user B cannot reach user A', () => {
  it('A sees their own bet (control)', async () => {
    const { data } = await clientA.from('bets').select('id');
    expect(data).toHaveLength(1);
    expect(data![0].id).toBe(betAId);
  });

  it("B reads zero rows from A's bets", async () => {
    const { data, error } = await clientB.from('bets').select('*');
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("B reads zero rows from A's daily_ledger", async () => {
    const { data } = await clientB.from('daily_ledger').select('*');
    expect(data).toEqual([]);
  });

  it("B cannot fetch A's bet even by its exact id", async () => {
    const { data } = await clientB.from('bets').select('*').eq('id', betAId);
    expect(data).toEqual([]);
  });

  it("B's dashboard shows B's own empty day, not A's units", async () => {
    const { data } = await clientB.rpc('dashboard_today');
    expect(data.units_used).toBe(0);
    expect(data.day_pnl_cents).toBe(0);
  });

  it("B cannot settle A's bet (settle_bet scopes to auth.uid())", async () => {
    const { data, error } = await clientB.rpc('settle_bet', {
      p_bet_id: betAId,
      p_result: 'win',
      p_review_tag: 'good_process_good_outcome',
    });
    expect(data).toBeNull();
    expect(error?.message).toContain('BET_NOT_FOUND');
  });

  it("A's bet is still unsettled after B's attempt", async () => {
    const { data } = await clientA.from('bets').select('result').eq('id', betAId).single();
    expect(data!.result).toBeNull();
  });
});
