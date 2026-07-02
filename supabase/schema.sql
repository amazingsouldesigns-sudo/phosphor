-- PHOSPHOR schema. Run in the Supabase SQL editor (or `supabase db push`).

create table if not exists watchlist (
  ticker   text primary key,
  added_at timestamptz not null default now()
);

-- One row per (ticker, kind). `kind` distinguishes the 1-minute quote cache
-- from the 24-hour fundamentals cache; the payload lives in `indicator` jsonb.
create table if not exists snapshots (
  ticker     text not null,
  kind       text not null check (kind in ('quote', 'fundamentals')),
  indicator  jsonb not null,
  fetched_at timestamptz not null default now(),
  primary key (ticker, kind)
);

create table if not exists catalysts (
  id     bigint generated always as identity primary key,
  date   date not null,
  label  text not null,
  ticker text not null
);

create index if not exists catalysts_date_idx on catalysts (date);
create index if not exists catalysts_ticker_idx on catalysts (ticker);

-- The app talks to these tables server-side (service-role key), so RLS stays
-- enabled with no public policies: anon traffic can't touch them.
alter table watchlist enable row level security;
alter table snapshots enable row level security;
alter table catalysts enable row level security;
