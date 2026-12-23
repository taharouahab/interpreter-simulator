-- Run once in Supabase: SQL Editor > New query > paste > Run.
create table if not exists histories (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
-- Lock the table: only the server's secret key can read or write it.
alter table histories enable row level security;
-- Needed when "Grant API access to new tables automatically" is off:
grant all on table public.histories to service_role;

-- Access requests from the "Request access" form (run this too):
create table if not exists access_requests (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  role text,
  message text,
  created_at timestamptz not null default now()
);
alter table access_requests enable row level security;
grant all on table public.access_requests to service_role;
grant usage, select on all sequences in schema public to service_role;
