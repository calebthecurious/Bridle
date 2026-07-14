-- daily_ledger: one row per user per Melbourne day. This is the row the gate locks.
--
-- place_bet() will SELECT ... FOR UPDATE this row, so two bets submitted at the same
-- instant cannot both read "9 units used" and both pass a 10-unit cap. That lock is
-- the whole reason the gate lives in Postgres and not in the app: PostgREST cannot
-- hold a lock across two HTTP calls.

create table public.daily_ledger (
  user_id uuid not null references auth.users (id) on delete cascade,

  -- A Melbourne calendar day (see melbourne_today()), never a server-local one.
  bet_day date not null,

  -- Consumed against settings.max_units_per_day.
  units_used numeric not null default 0 check (units_used >= 0),

  staked_cents integer not null default 0 check (staked_cents >= 0),

  -- Signed: negative on a losing day. Consumed against settings.stop_loss_cents.
  pnl_cents integer not null default 0,

  -- Cents already committed to each tier today, against settings.tier1_cents and
  -- settings.tier2_cents.
  alloc_tier1_cents integer not null default 0 check (alloc_tier1_cents >= 0),
  alloc_tier2_cents integer not null default 0 check (alloc_tier2_cents >= 0),

  -- Set the moment the day's loss crosses settings.stop_loss_cents. Once set, the
  -- gate refuses everything for the rest of the day. It is never cleared by the app:
  -- a stop-loss you can un-hit is not a stop-loss.
  stop_loss_hit_at timestamptz,

  -- Set when a cap (units or tier allocation) was breached. Kept for review.
  cap_breached boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  primary key (user_id, bet_day)
);

comment on table public.daily_ledger is
  'One row per user per Melbourne day. Locked FOR UPDATE by place_bet(); this is the gate.';
comment on column public.daily_ledger.stop_loss_hit_at is
  'Once set, the day is closed. Never cleared by the application.';

alter table public.daily_ledger enable row level security;

-- Owner-only, and read-only — same reasoning as bets. The ledger is the gate's
-- accounting; if the client could UPDATE it, it could zero out units_used and stake
-- forever. Writes happen only inside place_bet()/settle_bet() (SECURITY DEFINER).
create policy "daily ledger is readable by its owner"
  on public.daily_ledger
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- The current calendar day in the configured timezone.
--
-- Reads settings.timezone rather than hard-coding a zone, so the day boundary has a
-- single source of truth. SECURITY DEFINER so it works regardless of who calls it
-- (settings is RLS-protected); it returns a date, never any of the settings values.
-- STABLE, not IMMUTABLE: the answer changes as the clock moves, which is also why
-- bet_day cannot be a generated column and must be stamped at insert time.
create function public.melbourne_today()
  returns date
  language sql
  stable
  security definer
  set search_path = public
as $$
  select (now() at time zone (select timezone from public.settings where id = 1))::date;
$$;

comment on function public.melbourne_today() is
  'Current calendar day in settings.timezone (Australia/Melbourne). The day boundary.';

grant execute on function public.melbourne_today() to authenticated;
