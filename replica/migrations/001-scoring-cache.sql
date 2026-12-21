create table if not exists scoring_cache (
  cache_key text primary key,
  item_id uuid not null references items(id) on delete cascade,
  prompt_version text not null,
  points numeric(5,2) not null check (points between 0 and 10),
  detail jsonb not null default '{}'::jsonb,
  model text not null,
  created_at timestamptz not null default now()
);
create index if not exists scoring_cache_item_id_idx on scoring_cache (item_id);
