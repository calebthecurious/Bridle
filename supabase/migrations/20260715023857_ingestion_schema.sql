-- Ingestion canonical schema: documents -> meetings -> races -> runners -> {form, stats}.
--
-- Built from the columns and keys specified in-session. The brief (Module 1) is not
-- in the repo, so tables the instruction did not spell out (documents, races,
-- runner_form, runner_condition_stats) carry a MINIMAL placeholder column set,
-- flagged in the commit, not the full canonical schema.
--
-- Ownership: documents.user_id is the root. Every child is reachable up the FK chain
-- to a document; RLS on each table walks that chain to auth.uid(). No write policies:
-- ingestion writes go through the pipeline (service role / SECURITY DEFINER) in a
-- later step, same posture as bets / daily_ledger.
--
-- Single-tenant caveat: the natural keys (venue+meet_date+code, meeting+number,
-- race+number) are GLOBAL, not per-user. Fine for one punter; multi-user would need
-- the keys scoped per owner or a shared-catalog design — a brief decision.

-- documents: one raw ingested artifact (a SkyForm file in the storage bucket).
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (source in ('tab_skyform', 'harness')),
  storage_path text not null,
  content_sha256 text,
  created_at timestamptz not null default now()
);

comment on table public.documents is
  'Raw ingested artifact (bucket object). Ownership root of the ingestion chain.';

-- meetings: a race meeting. Idempotency key: (venue, meet_date, code).
create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  venue text not null,
  meet_date date not null,
  code text not null,
  venue_type text check (venue_type in ('metro', 'regional', 'country')),
  track_rating text,
  rail_position_m numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (venue, meet_date, code)
);

comment on column public.meetings.venue_type is
  'metro | regional | country. Nullable: classification may be absent in a raw feed.';
comment on column public.meetings.rail_position_m is
  'Rail position in metres out from true; 0 = true.';

-- races: idempotency key (meeting_id, number).
create table public.races (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  number integer not null check (number > 0),
  name text,
  distance_m integer check (distance_m is null or distance_m > 0),
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (meeting_id, number)
);

-- runners: idempotency key (race_id, number).
create table public.runners (
  id uuid primary key default gen_random_uuid(),
  race_id uuid not null references public.races (id) on delete cascade,
  number integer not null check (number > 0),
  name text,
  barrier integer check (barrier is null or barrier > 0),
  scratched boolean not null default false,
  class_edge_fs numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (race_id, number)
);

comment on column public.runners.class_edge_fs is
  'Feed-supplied class edge (furlong-seconds). Raw ingest, not a Bridle-computed score.';

-- runner_form: past-start history. No natural key in the raw feed; the pipeline
-- replaces a runner's form rows on re-ingest (idempotency handled there, later step).
create table public.runner_form (
  id uuid primary key default gen_random_uuid(),
  runner_id uuid not null references public.runners (id) on delete cascade,
  start_date date,
  finish_position integer,
  field_size integer,
  margin_lengths numeric,
  distance_m integer,
  track text,
  track_condition text,
  created_at timestamptz not null default now()
);

-- runner_condition_stats: performance tallies by condition. Key (runner_id, condition).
create table public.runner_condition_stats (
  id uuid primary key default gen_random_uuid(),
  runner_id uuid not null references public.runners (id) on delete cascade,
  condition text not null,
  starts integer check (starts is null or starts >= 0),
  wins integer check (wins is null or wins >= 0),
  places integer check (places is null or places >= 0),
  created_at timestamptz not null default now(),
  unique (runner_id, condition)
);

-- FK indexes. The composite unique constraints already index the parent side of
-- races/runners, so only these three need explicit indexes.
create index meetings_document_id_idx on public.meetings (document_id);
create index runner_form_runner_id_idx on public.runner_form (runner_id);
create index runner_condition_stats_runner_id_idx on public.runner_condition_stats (runner_id);

-- RLS: owner-only SELECT via the ownership chain to documents.user_id.
alter table public.documents enable row level security;
alter table public.meetings enable row level security;
alter table public.races enable row level security;
alter table public.runners enable row level security;
alter table public.runner_form enable row level security;
alter table public.runner_condition_stats enable row level security;

create policy "documents readable by owner"
  on public.documents for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "meetings readable by owner"
  on public.meetings for select to authenticated
  using (
    exists (
      select 1
      from public.documents d
      where d.id = meetings.document_id and d.user_id = (select auth.uid())
    )
  );

create policy "races readable by owner"
  on public.races for select to authenticated
  using (
    exists (
      select 1
      from public.meetings m
      join public.documents d on d.id = m.document_id
      where m.id = races.meeting_id and d.user_id = (select auth.uid())
    )
  );

create policy "runners readable by owner"
  on public.runners for select to authenticated
  using (
    exists (
      select 1
      from public.races rc
      join public.meetings m on m.id = rc.meeting_id
      join public.documents d on d.id = m.document_id
      where rc.id = runners.race_id and d.user_id = (select auth.uid())
    )
  );

create policy "runner_form readable by owner"
  on public.runner_form for select to authenticated
  using (
    exists (
      select 1
      from public.runners r
      join public.races rc on rc.id = r.race_id
      join public.meetings m on m.id = rc.meeting_id
      join public.documents d on d.id = m.document_id
      where r.id = runner_form.runner_id and d.user_id = (select auth.uid())
    )
  );

create policy "runner_condition_stats readable by owner"
  on public.runner_condition_stats for select to authenticated
  using (
    exists (
      select 1
      from public.runners r
      join public.races rc on rc.id = r.race_id
      join public.meetings m on m.id = rc.meeting_id
      join public.documents d on d.id = m.document_id
      where r.id = runner_condition_stats.runner_id and d.user_id = (select auth.uid())
    )
  );
