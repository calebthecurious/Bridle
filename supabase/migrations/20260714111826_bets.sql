-- bets: every bet ever proposed, staked and settled.
--
-- Writes go through place_bet() / settle_bet() (added in a later migration), which
-- are SECURITY DEFINER and hold the row locks the gate needs. RLS here is therefore
-- read-only: see the policy block at the bottom for why there is no INSERT policy.

create table public.bets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,

  bet_type text not null default 'win'
    check (bet_type in ('win', 'place', 'each_way', 'h2h')),

  -- FK to selections is added in a later migration, once that table exists.
  selection_id uuid,

  -- Only meaningful for a head-to-head bet: the runner being bet against.
  h2h_opponent_runner_id uuid,

  stake_cents integer not null check (stake_cents > 0),

  -- Decimal odds. > 1 because odds of 1.00 pay nothing above the stake.
  odds numeric not null check (odds > 1),

  -- The place leg of an each_way bet. Null for every other bet type.
  place_odds numeric check (place_odds > 1),

  -- A PROBABILITY, not a confidence. Addendum A: confidence is not probability and
  -- must never be fed into staking maths. Nothing may write a confidence here.
  model_prob numeric check (model_prob > 0 and model_prob <= 1),

  -- Generated: the market's implied probability, and our edge over it.
  -- edge is in PERCENTAGE POINTS, to match settings.min_edge_pp — hence the _pp
  -- suffix, so a fraction can never be silently compared against a pp threshold.
  implied_prob numeric generated always as (1 / odds) stored,
  edge_pp numeric generated always as ((model_prob - (1 / odds)) * 100) stored,

  manual_entry boolean not null default true,

  -- The Melbourne calendar day this bet belongs to. Not defaulted: place_bet()
  -- computes it from settings.timezone, so the day boundary is never the server's.
  bet_day date not null,

  -- Null until settled.
  result text check (result in ('win', 'place', 'loss', 'void')),
  payout_cents integer check (payout_cents >= 0),
  settled_at timestamptz,

  -- Post-hoc discipline grade: decision quality is judged separately from outcome.
  review_tag text check (
    review_tag in (
      'good_process_good_outcome',
      'good_process_bad_outcome',
      'bad_process_good_outcome',
      'bad_process_bad_outcome'
    )
  ),

  created_at timestamptz not null default now(),

  -- A h2h bet names its opponent; nothing else may.
  constraint bets_h2h_needs_opponent
    check (bet_type <> 'h2h' or h2h_opponent_runner_id is not null),
  constraint bets_only_h2h_has_opponent
    check (bet_type = 'h2h' or h2h_opponent_runner_id is null),

  -- An each_way bet has a place leg; nothing else does.
  constraint bets_each_way_needs_place_odds
    check (bet_type <> 'each_way' or place_odds is not null),
  constraint bets_only_each_way_has_place_odds
    check (bet_type = 'each_way' or place_odds is null),

  -- Settlement is all-or-nothing: a settled bet has a result, a payout and a time.
  constraint bets_settled_together
    check (
      (result is null and payout_cents is null and settled_at is null)
      or (result is not null and payout_cents is not null and settled_at is not null)
    )
);

comment on table public.bets is
  'Every bet. Written only by place_bet()/settle_bet(); read-only under RLS.';
comment on column public.bets.model_prob is
  'A probability. NEVER a confidence value (Addendum A: confidence is not probability).';
comment on column public.bets.edge_pp is
  'Edge in percentage points, comparable to settings.min_edge_pp.';

-- The daily ledger and the gate both ask "what has this user staked today".
create index bets_user_id_bet_day_idx on public.bets (user_id, bet_day);

alter table public.bets enable row level security;

-- Owner-only, and READ-only.
--
-- There is deliberately no INSERT/UPDATE/DELETE policy. An owner-only INSERT policy
-- would let the client POST straight to /rest/v1/bets and create a bet that never
-- passed the gate — precisely the bypass this system exists to prevent. place_bet()
-- and settle_bet() are SECURITY DEFINER, so they write past RLS while still
-- enforcing the limits. If the client ever needs a write path, it gets a function,
-- not a policy.
create policy "bets are readable by their owner"
  on public.bets
  for select
  to authenticated
  using ((select auth.uid()) = user_id);
