-- dashboard_today(): everything the "today" screen needs, in one query.
--
-- Units used/remaining, the day's P&L, whether the caller is cleared to bet, and a
-- preview of where the current P&L would fall in the waterfall. cleared_to_bet uses
-- the SAME precedence as place_bet(): stop-loss is checked before the unit cap, so a
-- stopped-out day reads 'no_stop_loss' even if units remain.

create function public.dashboard_today()
  returns jsonb
  language sql
  stable
  security definer
  set search_path = public
as $$
  with s as (
    select * from public.settings where id = 1
  ),
  l as (
    select dl.*
    from public.daily_ledger dl, s
    where dl.user_id = (select auth.uid())
      and dl.bet_day = (now() at time zone s.timezone)::date
  )
  select jsonb_build_object(
    'bet_day', (now() at time zone s.timezone)::date,
    'units_used', coalesce(l.units_used, 0),
    'units_remaining', greatest(s.max_units_per_day - coalesce(l.units_used, 0), 0),
    'max_units_per_day', s.max_units_per_day,
    'day_pnl_cents', coalesce(l.pnl_cents, 0),
    'cleared_to_bet',
      case
        when l.stop_loss_hit_at is not null
             or coalesce(l.pnl_cents, 0) <= -s.stop_loss_cents then 'no_stop_loss'
        when coalesce(l.units_used, 0) >= s.max_units_per_day then 'no_cap'
        else 'yes'
      end,
    'waterfall_preview', jsonb_build_object(
      'spend_cents', least(greatest(coalesce(l.pnl_cents, 0), 0), s.tier1_cents),
      'repay_cents', least(greatest(coalesce(l.pnl_cents, 0) - s.tier1_cents, 0), s.tier2_cents),
      'save_cents',  greatest(coalesce(l.pnl_cents, 0) - s.tier1_cents - s.tier2_cents, 0)
    )
  )
  from s left join l on true;
$$;

comment on function public.dashboard_today() is
  'One-query snapshot of today: units, P&L, cleared_to_bet, waterfall preview.';

revoke execute on function public.dashboard_today() from public;
revoke execute on function public.dashboard_today() from anon;
grant execute on function public.dashboard_today() to authenticated;
