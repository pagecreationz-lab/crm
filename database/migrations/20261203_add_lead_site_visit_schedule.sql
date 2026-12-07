alter table public.leads
  add column if not exists site_visit_date date,
  add column if not exists site_visit_time time without time zone;

create index if not exists leads_organization_site_visit_idx
  on public.leads (organization_id, site_visit_date, site_visit_time)
  where status in ('Site Visit', 'Customer Not Come', 'Site Visit Done');
