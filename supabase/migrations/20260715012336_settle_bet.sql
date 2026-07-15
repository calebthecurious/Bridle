-- settle_bet(): grade a bet, recompute the day's P&L, run the profit waterfall.
--
-- Unlike place_bet(), settlement is NOT gated by the stop-loss: once a bet is struck
-- it must be gradeable regardless of how the day went. The stop-loss only stops NEW
-- bets. Settlement can, however, TRIP the stop-loss for the rest of the day.

-- p_finish_position has nowhere to go yet; give it a column. Nullable: a void or an
-- abandoned race has no finishing position.
alter table public.bets
  add column finish_position integer
    check (finish_position is null or finish_position > 0);

comment on column public.bets.finish_position is
  'Finishing position at settlement. Null for void/abandoned.';

-- The waterfall distributes a positive day into three buckets. These cannot be
-- generated columns (the tier sizes live in settings, another table), so settle_bet
-- writes them. They are a pure function of pnl_cents + settings and could be
-- recomputed if they ever drift.
alter table public.daily_ledger
  add column spend_cents integer not null default 0 check (spend_cents >= 0),
  add column repay_cents integer not null default 0 check (repay_cents >= 0),
  add column save_cents integer not null default 0 check (save_cents >= 0);

comment on column public.daily_ledger.spend_cents is
  'Waterfall tier 1: LEAST(GREATEST(pnl,0), settings.tier1_cents).';
comment on column public.daily_ledger.repay_cents is
  'Waterfall tier 2: LEAST(GREATEST(pnl - tier1, 0), settings.tier2_cents).';
comment on column public.daily_ledger.save_cents is
  'Waterfall overflow: GREATEST(pnl - tier1 - tier2, 0).';

create function public.settle_bet(
  p_bet_id uuid,
  p_result text,
  p_review_tag text,
  p_finish_position integer default null
)
  returns public.daily_ledger
  language plpgsql
  security definer
  set search_path = public
as $$
declare
  v_user_id  uuid := (select auth.uid());
  v_settings public.settings;
  v_bet      public.bets;
  v_ledger   public.daily_ledger;
  v_payout   integer;
  v_pnl      integer;
  v_spend    integer;
  v_repay    integer;
  v_save     integer;
  v_stop_at  timestamptz;
begin
  if v_user_id is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select * into v_settings from public.settings where id = 1;

  -- Ownership is enforced here, not by RLS: SECURITY DEFINER bypasses it.
  select * into v_bet
  from public.bets
  where id = p_bet_id and user_id = v_user_id;
  if not found then
    raise exception 'BET_NOT_FOUND';
  end if;

  -- A won or lost bet must carry a discipline grade. Void does not: nothing happened.
  if p_result in ('win', 'loss') and p_review_tag is null then
    raise exception 'TAG_REQUIRED';
  end if;

  -- Payout maths is bet_type-aware and that arrives in Phase 4. Only 'win' now.
  if v_bet.bet_type <> 'win' then
    raise exception 'TYPE_NOT_IMPLEMENTED';
  end if;

  v_payout := case p_result
    when 'win' then round(v_bet.stake_cents * v_bet.odds)::integer
    when 'loss' then 0
    when 'void' then v_bet.stake_cents
    else null
  end;
  if v_payout is null then
    raise exception 'BAD_RESULT';
  end if;

  update public.bets
  set result          = p_result,
      payout_cents    = v_payout,
      settled_at      = now(),
      review_tag      = p_review_tag,
      finish_position = p_finish_position
  where id = p_bet_id;

  -- Lock the day before recomputing, so a concurrent place_bet or settle_bet for the
  -- same day serialises against us.
  select * into v_ledger
  from public.daily_ledger
  where user_id = v_user_id and bet_day = v_bet.bet_day
  for update;

  -- Recompute from the settled bets rather than trusting an increment: settlement can
  -- correct or re-grade, and the day's P&L must always equal the sum of its parts.
  select coalesce(sum(payout_cents - stake_cents), 0)::integer
  into v_pnl
  from public.bets
  where user_id = v_user_id and bet_day = v_bet.bet_day and result is not null;

  -- Waterfall.
  v_spend := least(greatest(v_pnl, 0), v_settings.tier1_cents);
  v_repay := least(greatest(v_pnl - v_settings.tier1_cents, 0), v_settings.tier2_cents);
  v_save  := greatest(v_pnl - v_settings.tier1_cents - v_settings.tier2_cents, 0);

  -- Trip the stop-loss if the day has crossed it, but never move an existing trip:
  -- the day closed at the moment it first crossed, not the latest settlement.
  v_stop_at := v_ledger.stop_loss_hit_at;
  if v_stop_at is null and v_pnl <= -v_settings.stop_loss_cents then
    v_stop_at := now();
  end if;

  update public.daily_ledger
  set pnl_cents        = v_pnl,
      spend_cents      = v_spend,
      repay_cents      = v_repay,
      save_cents       = v_save,
      cap_breached     = cap_breached or v_stop_at is not null,
      stop_loss_hit_at = v_stop_at,
      updated_at       = now()
  where user_id = v_user_id and bet_day = v_bet.bet_day
  returning * into v_ledger;

  return v_ledger;
end;
$$;

comment on function public.settle_bet(uuid, text, text, integer) is
  'Grade a bet, recompute day P&L, run the profit waterfall. Not blocked by stop-loss.';

revoke execute on function public.settle_bet(uuid, text, text, integer) from public;
revoke execute on function public.settle_bet(uuid, text, text, integer) from anon;
grant execute on function public.settle_bet(uuid, text, text, integer) to authenticated;
