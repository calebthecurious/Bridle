-- Settings: a singleton row holding the discipline parameters.
--
-- Singleton by construction: the primary key is checked to equal 1, so a second
-- row cannot exist. The gate reads these values; nothing in the app writes them.

create table public.settings (
  id integer primary key check (id = 1),

  -- Staking
  unit_cents integer not null default 10000,
  max_units_per_day integer not null default 10,
  stop_loss_cents integer not null default 30000,

  -- Tiers
  tier1_cents integer not null default 10000,
  tier2_cents integer not null default 10000,

  -- All day-boundary logic resolves against this zone, never the server's.
  timezone text not null default 'Australia/Melbourne',

  -- Edge is in percentage points; steam and drift are fractions.
  min_edge_pp numeric not null default 5,
  steam_threshold numeric not null default 0.15,
  drift_threshold numeric not null default 0.15,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint settings_unit_cents_positive check (unit_cents > 0),
  constraint settings_max_units_per_day_positive check (max_units_per_day > 0),
  constraint settings_stop_loss_cents_positive check (stop_loss_cents > 0),
  constraint settings_tier1_cents_positive check (tier1_cents > 0),
  constraint settings_tier2_cents_positive check (tier2_cents > 0)
);

comment on table public.settings is
  'Singleton (id = 1). Discipline parameters read by the gate.';

alter table public.settings enable row level security;

-- Read-only to signed-in users. There is deliberately no INSERT, UPDATE or
-- DELETE policy: loosening a stop-loss or unit size from the app at 11pm is the
-- exact bypass this system exists to prevent. Changes go through a migration.
create policy "settings are readable by authenticated users"
  on public.settings
  for select
  to authenticated
  using (true);

-- Seed the singleton.
insert into public.settings (
  id,
  unit_cents,
  max_units_per_day,
  stop_loss_cents,
  tier1_cents,
  tier2_cents,
  timezone,
  min_edge_pp,
  steam_threshold,
  drift_threshold
) values (
  1,
  10000,
  10,
  30000,
  10000,
  10000,
  'Australia/Melbourne',
  5,
  0.15,
  0.15
);
