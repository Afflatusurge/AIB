-- AIandBusiness 3.0 Community & Retention Layer
-- Strictly non-commercial: free weekly digest subscribers, community workflow submissions, and lightweight upvotes.

create extension if not exists pgcrypto;

create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source_page text not null default '/',
  status text not null default 'active' check (status in ('active', 'unsubscribed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  department text not null,
  tools text[] not null default '{}',
  summary text not null,
  source_url text,
  submitter_email text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.use_case_upvotes (
  slug text primary key,
  count integer not null default 0 check (count >= 0),
  updated_at timestamptz not null default now()
);

create index if not exists subscribers_status_idx on public.subscribers (status, created_at desc);
create index if not exists submissions_status_idx on public.submissions (status, created_at desc);

alter table public.subscribers enable row level security;
alter table public.submissions enable row level security;
alter table public.use_case_upvotes enable row level security;

revoke all on table public.subscribers from anon, authenticated;
revoke all on table public.submissions from anon, authenticated;
revoke all on table public.use_case_upvotes from anon, authenticated;

grant select, insert, update on table public.subscribers to service_role;
grant select, insert, update on table public.submissions to service_role;
grant select, insert, update on table public.use_case_upvotes to service_role;
