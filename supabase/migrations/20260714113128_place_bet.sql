-- place_bet(): the discipline gate.
--
-- Lives in Postgres, not the app, because the check and the write must happen under
-- one lock. PostgREST cannot hold a lock across two HTTP calls, so a read-then-write
-- gate in application code loses to two bets submitted at the same instant: both read
-- "9 units used", both pass a 10-unit cap, and the day ends on 11. SELECT ... FOR
-- UPDATE on the ledger row serialises them.

-- The function takes a selection NAME and a race REF, but bets has neither: it has a
-- selection_id whose FK is deferred until the selections table exists. Rather than
-- discard two of the four arguments, park them here. When selections/races land,
-- these become denormalised copies or get dropped.
alter table public.bets
  add column selection_name text,
  add column race_ref text;

comment on column public.bets.selection_name is
  'Free text from manual entry. Superseded by selection_id once selections exists.';
comment on column public.bets.race_ref is
  'Free text race reference from manual entry. Superseded by a races FK.';

create function public.place_bet(
  p_selection text,
  p_odds numeric,
  p_est_prob numeric,
  p_race_ref text
)
  returns public.bets
  language plpgsql
  security definer
  set search_path = public
as $$
declare
  v_user_id  uuid := (select auth.uid());
  v_settings public.settings;
  v_ledger   public.daily_ledger;
  v_bet      public.bets;
  v_day      date;
begin
  -- SECURITY DEFINER runs as the owner, so RLS does not protect us here. The
  -- function must establish who is calling before it writes anything.
  if v_user_id is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select * into v_settings from public.settings where id = 1;

  -- The Melbourne day, never the server's.
  v_day := (now() at time zone v_settings.timezone)::date;

  -- Make sure today's ledger row exists, then take the lock. Any concurrent
  -- place_bet() for this user and day now blocks here until we commit.
  insert into public.daily_ledger (user_id, bet_day)
  values (v_user_id, v_day)
  on conflict (user_id, bet_day) do nothing;

  select * into v_ledger
  from public.daily_ledger
  where user_id = v_user_id and bet_day = v_day
  for update;

  -- Stop-loss beats everything: once the day is closed, it stays closed.
  if v_ledger.stop_loss_hit_at is not null then
    raise exception 'STOP_LOSS';
  end if;

  if v_ledger.pnl_cents <= -v_settings.stop_loss_cents then
    raise exception 'STOP_LOSS';
  end if;

  -- Every bet is exactly one unit, so the unit cap is a bet count.
  if v_ledger.units_used + 1 > v_settings.max_units_per_day then
    raise exception 'CAP_REACHED';
  end if;

  -- The stake is settings.unit_cents. There is deliberately no stake parameter:
  -- a fixed unit is not a fixed unit if the caller can choose it.
  insert into public.bets (
    user_id, bet_type, stake_cents, odds, model_prob,
    bet_day, selection_name, race_ref, manual_entry
  )
  values (
    v_user_id, 'win', v_settings.unit_cents, p_odds, p_est_prob,
    v_day, p_selection, p_race_ref, true
  )
  returning * into v_bet;

  update public.daily_ledger
  set units_used   = units_used + 1,
      staked_cents = staked_cents + v_settings.unit_cents,
      updated_at   = now()
  where user_id = v_user_id and bet_day = v_day;

  return v_bet;
end;
$$;

comment on function public.place_bet(text, numeric, numeric, text) is
  'The gate. Stakes exactly settings.unit_cents. Raises STOP_LOSS or CAP_REACHED.';

-- SECURITY DEFINER functions are granted to PUBLIC by default, which would let an
-- unauthenticated caller in. Close that, then open it only to signed-in users.
revoke execute on function public.place_bet(text, numeric, numeric, text) from public;
revoke execute on function public.place_bet(text, numeric, numeric, text) from anon;
grant execute on function public.place_bet(text, numeric, numeric, text) to authenticated;
