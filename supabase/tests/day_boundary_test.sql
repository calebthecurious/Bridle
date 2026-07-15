-- Day-boundary tests for bet_day.
--
-- place_bet() derives bet_day as (now() at time zone settings.timezone)::date and
-- melbourne_today() uses the same expression. now() is not injectable, so these tests
-- assert on that exact expression at fixed UTC instants — the arithmetic the gate
-- relies on to file a bet on the correct Melbourne day.

begin;
select plan(14);

-- WINTER: Melbourne is AEST (UTC+10), so local midnight falls at 14:00Z.

select is(
  '2026-07-14T13:59:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1),
  '2026-07-14 23:59:00'::timestamp,
  '13:59Z on 2026-07-14 is 11:59pm Melbourne'
);
select is(
  ('2026-07-14T13:59:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  '2026-07-14'::date,
  '11:59pm Melbourne -> bet_day 2026-07-14'
);
select is(
  '2026-07-14T14:01:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1),
  '2026-07-15 00:01:00'::timestamp,
  '14:01Z on 2026-07-14 is 12:01am Melbourne (next day)'
);
select is(
  ('2026-07-14T14:01:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  '2026-07-15'::date,
  '12:01am Melbourne -> bet_day 2026-07-15'
);
select isnt(
  ('2026-07-14T13:59:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  ('2026-07-14T14:01:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  'bets two minutes apart across midnight land on different bet_days'
);

-- DST EXIT: the first Sunday of April 2026 is the 5th. Clocks go 03:00 AEDT ->
-- 02:00 AEST, so before the switch Melbourne is UTC+11 (midnight at 13:00Z) and
-- after it is UTC+10 (midnight at 14:00Z).

-- Start of the 5th: still AEDT, boundary at 13:00Z on the 4th.
select is(
  ('2026-04-04T12:59:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  '2026-04-04'::date,
  'DST: 12:59Z on the 4th is 11:59pm Melbourne on the 4th'
);
select is(
  ('2026-04-04T13:01:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  '2026-04-05'::date,
  'DST: 13:01Z on the 4th is 12:01am Melbourne on the 5th'
);
select isnt(
  ('2026-04-04T12:59:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  ('2026-04-04T13:01:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  'DST entry-of-day boundary still splits two bets a minute apart'
);

-- End of the 5th: now AEST, boundary at 14:00Z on the 5th.
select is(
  ('2026-04-05T13:59:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  '2026-04-05'::date,
  'DST: 13:59Z on the 5th is 11:59pm Melbourne on the 5th'
);
select is(
  ('2026-04-05T14:01:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  '2026-04-06'::date,
  'DST: 14:01Z on the 5th is 12:01am Melbourne on the 6th'
);
select isnt(
  ('2026-04-05T13:59:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  ('2026-04-05T14:01:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  'DST exit-of-day boundary splits two bets a minute apart'
);

-- The boundary itself moved: 13:00Z is a different day before vs after the exit.
select is(
  ('2026-04-04T13:00:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  '2026-04-05'::date,
  'during DST (UTC+11): 13:00Z is already the next Melbourne day'
);
select is(
  ('2026-07-14T13:00:00Z'::timestamptz at time zone (select timezone from public.settings where id = 1))::date,
  '2026-07-14'::date,
  'after DST (UTC+10): the same 13:00Z is still the same Melbourne day'
);

-- The deployed function the gate actually calls agrees with the expression at now().
select is(
  public.melbourne_today(),
  (now() at time zone (select timezone from public.settings where id = 1))::date,
  'melbourne_today() equals the bet_day expression at now()'
);

select * from finish();
rollback;
