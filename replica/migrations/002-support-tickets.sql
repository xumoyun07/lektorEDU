-- support tickets: the help centre's other half.
create table if not exists support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  email citext not null,
  subject text not null check (char_length(subject) between 3 and 160),
  body text not null check (char_length(body) between 10 and 5000),
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  created_at timestamptz not null default now()
);
create index if not exists support_tickets_created_idx on support_tickets (created_at desc);
create index if not exists support_tickets_status_idx on support_tickets (status);
