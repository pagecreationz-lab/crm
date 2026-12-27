create table if not exists public.property_uploads (
  filename text primary key,
  organization_id bigint not null references public.organizations(id) on delete cascade,
  content_type text not null,
  content bytea not null,
  created_at timestamptz not null default now()
);
alter table public.property_uploads enable row level security;
revoke all on table public.property_uploads from anon, authenticated;
