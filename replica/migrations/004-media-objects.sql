create table if not exists media_objects (
  key text primary key,
  content_type text not null default 'application/octet-stream',
  body bytea not null,
  created_at timestamptz not null default now()
);
create index if not exists media_objects_created_at on media_objects (created_at);
