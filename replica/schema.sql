-- lektor EDU - schema v1 (2026-12-12)
-- Postgres 16. One database, no microservices. UUID keys everywhere.
-- Access rules are enforced in the API's repository layer (one authorisation
-- check per query), not in RLS: the API owns the only connection string.

create extension if not exists pgcrypto;
create extension if not exists citext;

create type user_role       as enum ('user', 'admin');
create type item_status     as enum ('draft', 'review', 'published', 'retired');
create type attempt_status  as enum ('in_progress', 'submitted', 'scoring', 'scored', 'failed');
create type score_source    as enum ('answer_key', 'llm', 'manual', 'pending');
create type job_status      as enum ('queued', 'running', 'done', 'failed');

create type item_type as enum (
  'read_and_select', 'fill_in_the_blanks', 'read_and_complete', 'listen_and_type',
  'ir_complete_sentences', 'ir_complete_passage', 'ir_highlight_answer',
  'ir_identify_idea', 'ir_title_passage',
  'il_listen_complete', 'il_listen_respond', 'il_summarize',
  'write_about_photo', 'interactive_writing', 'writing_sample',
  'speak_about_photo', 'read_then_speak', 'interactive_speaking', 'speaking_sample'
);

create or replace function touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- people -------------------------------------------------------------

create table users (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  password_hash text,                          -- null for OAuth-only accounts
  full_name text not null default '',
  country text,                                -- ISO 3166-1 alpha-2, optional
  locale text not null default 'en' check (locale in ('en', 'ru')),
  role user_role not null default 'user',
  email_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on users (role);
create index on users (created_at desc);

create table oauth_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  provider text not null,                      -- 'google'
  provider_account_id text not null,
  created_at timestamptz not null default now(),
  unique (provider, provider_account_id)
);
create index on oauth_accounts (user_id);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  session_token text not null unique,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index on sessions (user_id);
create index on sessions (expires_at);

create table verification_tokens (
  id uuid primary key default gen_random_uuid(),
  identifier citext not null,                  -- the email address
  token_hash text not null unique,             -- sha256 of the token, never the token
  purpose text not null check (purpose in ('verify_email', 'reset_password')),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on verification_tokens (identifier, purpose);

-- the item bank ------------------------------------------------------

create table items (
  id uuid primary key default gen_random_uuid(),
  item_key uuid not null default gen_random_uuid(),   -- stable across versions
  version int not null default 1 check (version >= 1),
  type item_type not null,
  status item_status not null default 'draft',
  cefr text not null check (cefr in ('A2', 'B1', 'B2', 'C1')),
  difficulty smallint not null check (difficulty between 1 and 5),
  payload jsonb not null,        -- prompt, passage, options, media ref
  answer_key jsonb not null default '{}'::jsonb,
  rubric jsonb,                  -- for the LLM-graded types
  media_key text,                -- R2 object key for the audio or image
  created_by uuid references users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (item_key, version),
  constraint published_has_a_time check (status <> 'published' or published_at is not null)
);
create index on items (type, status, difficulty);
create index on items (item_key);
create index on items (status);

-- attempts ----------------------------------------------------------

create table attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  status attempt_status not null default 'in_progress',
  item_target int not null default 25 check (item_target between 5 and 60),
  items_served int not null default 0 check (items_served >= 0),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  scored_at timestamptz,
  duration_ms int check (duration_ms >= 0),
  supervision_ack_at timestamptz,              -- camera consent before item 1
  video_key text,                              -- R2 key of the session recording
  engine_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint submitted_after_start check (submitted_at is null or submitted_at >= started_at),
  constraint scored_needs_submit   check (scored_at   is null or submitted_at is not null)
);
create index on attempts (user_id, started_at desc);
create index on attempts (status) where status in ('submitted', 'scoring', 'failed');

create table attempt_items (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references attempts(id) on delete cascade,
  item_id uuid not null references items(id) on delete restrict,  -- history survives, items are retired not deleted
  position int not null check (position between 1 and 60),
  difficulty_served smallint not null check (difficulty_served between 1 and 5),
  response jsonb not null default '{}'::jsonb,   -- text, choices, transcript metrics
  media_key text,                                -- the recorded answer, R2
  time_ms int check (time_ms >= 0),
  points numeric(5,2) check (points between 0 and 10),
  scored_by score_source not null default 'pending',
  scored_at timestamptz,
  created_at timestamptz not null default now(),
  constraint one_item_per_position unique (attempt_id, position)
);
create index on attempt_items (attempt_id, position);
create index on attempt_items (item_id);

create table scores (
  attempt_id uuid primary key references attempts(id) on delete cascade,
  overall smallint not null check (overall between 10 and 160),
  reading smallint not null check (reading between 10 and 160),
  writing smallint not null check (writing between 10 and 160),
  speaking smallint not null check (speaking between 10 and 160),
  listening smallint not null check (listening between 10 and 160),
  literacy smallint not null check (literacy between 10 and 160),
  comprehension smallint not null check (comprehension between 10 and 160),
  conversation smallint not null check (conversation between 10 and 160),
  production smallint not null check (production between 10 and 160),
  model text not null,
  prompt_version text not null,
  computed_at timestamptz not null default now(),
  -- D26: the overall is the mean of the four individual subscores, rounded to 5.
  -- The API must round the same way or this constraint rejects the row.
  constraint overall_is_the_rounded_mean check (
    overall = (round((((reading + writing + speaking + listening)::numeric) / 4) / 5) * 5)::smallint
  ),
  -- integrated subscores are the means of their pairs (D26)
  constraint literacy_is_read_plus_write     check (literacy     = round((reading   + writing)::numeric / 2)::smallint),
  constraint comprehension_is_read_plus_listen check (comprehension = round((reading + listening)::numeric / 2)::smallint),
  constraint conversation_is_speak_plus_listen check (conversation = round((speaking + listening)::numeric / 2)::smallint),
  constraint production_is_write_plus_speak   check (production   = round((writing  + speaking)::numeric / 2)::smallint)
);

create table scoring_jobs (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references attempts(id) on delete cascade,
  status job_status not null default 'queued',
  tries int not null default 0 check (tries >= 0),
  last_error text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create unique index scoring_jobs_one_open on scoring_jobs (attempt_id)
  where status in ('queued', 'running');
create index on scoring_jobs (status, created_at);

-- sharing -----------------------------------------------------------

create table shares (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null unique references attempts(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]{12,32}$'),
  is_public boolean not null default true,
  revoked_at timestamptz,
  view_count int not null default 0 check (view_count >= 0),
  created_at timestamptz not null default now()
);
create index on shares (slug);

create trigger users_touch    before update on users    for each row execute function touch_updated_at();
create trigger items_touch    before update on items    for each row execute function touch_updated_at();
create trigger attempts_touch before update on attempts for each row execute function touch_updated_at();
-- cache for model-graded answers --------------------------------------
-- one row per (item, prompt version, answer). A retake with the same words
-- costs nothing and returns the same number.

create table scoring_cache (
  cache_key text primary key,
  item_id uuid not null references items(id) on delete cascade,
  prompt_version text not null,
  points numeric(5,2) not null check (points between 0 and 10),
  detail jsonb not null default '{}'::jsonb,
  model text not null,
  created_at timestamptz not null default now()
);
create index on scoring_cache (item_id);

-- support -------------------------------------------------------------

create table support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  email citext not null,
  subject text not null check (char_length(subject) between 3 and 160),
  body text not null check (char_length(body) between 10 and 5000),
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  created_at timestamptz not null default now()
);
create index on support_tickets (created_at desc);
create index on support_tickets (status);

-- one active run per candidate, enforced by the database
create unique index if not exists attempts_one_in_progress_per_user on attempts (user_id) where status = 'in_progress';
-- media stored in Postgres when STORAGE=db (free hosting without object storage)
create table if not exists media_objects (
  key text primary key,
  content_type text not null default 'application/octet-stream',
  body bytea not null,
  created_at timestamptz not null default now()
);
create index if not exists media_objects_created_at on media_objects (created_at);
