create schema if not exists extensions;
create extension if not exists citext with schema extensions;

-- Supabase defines these roles automatically. Create no-login equivalents in
-- the local PostgreSQL container so the same RLS/grant migration is portable.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
end
$$;

create table if not exists organizations (
  id bigint generated always as identity primary key,
  name text not null,
  slug extensions.citext not null unique,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  name text not null,
  email extensions.citext not null,
  password_hash text not null,
  role text not null check (role in ('super_admin', 'admin', 'manager', 'user')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, email)
);
create index if not exists users_organization_id_idx on users (organization_id);
alter table users drop constraint if exists users_role_check;
alter table users add constraint users_role_check check (role in ('super_admin','admin','manager','team_leader','user'));
alter table users add column if not exists manager_name text;
alter table users add column if not exists team_leader text;

create table if not exists role_permissions (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  role text not null check (role in ('admin','manager','team_leader','user')),
  permissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, role)
);
create index if not exists role_permissions_organization_idx on role_permissions (organization_id);

create table if not exists accounts (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  name text not null,
  industry text,
  location text,
  employees integer check (employees is null or employees >= 0),
  annual_revenue numeric(14,2) check (annual_revenue is null or annual_revenue >= 0),
  status text not null default 'Prospect' check (status in ('Prospect','Customer','Inactive')),
  owner_id bigint references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists accounts_organization_status_idx on accounts (organization_id, status);
create index if not exists accounts_owner_id_idx on accounts (owner_id);

create table if not exists contacts (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  account_id bigint references accounts(id) on delete set null,
  owner_id bigint references users(id) on delete set null,
  name text not null,
  email extensions.citext,
  phone text,
  status text not null default 'Active' check (status in ('Active','Customer','Inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists contacts_organization_status_idx on contacts (organization_id, status);
create index if not exists contacts_account_id_idx on contacts (account_id);
create index if not exists contacts_owner_id_idx on contacts (owner_id);

create table if not exists leads (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  owner_id bigint references users(id) on delete set null,
  name text not null,
  company text,
  email extensions.citext,
  phone text,
  source text,
  status text not null default 'New',
  interest_status text not null default 'Interested' check (interest_status in ('Interested','Not Interested','Undecided')),
  location text,
  enquiry_type text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists leads_organization_status_created_idx on leads (organization_id, status, created_at desc);
create index if not exists leads_owner_id_idx on leads (owner_id);

create table if not exists deals (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  account_id bigint references accounts(id) on delete set null,
  owner_id bigint references users(id) on delete set null,
  name text not null,
  value numeric(14,2) not null default 0 check (value >= 0),
  stage text not null default 'Qualification' check (stage in ('Qualification','Proposal','Negotiation','Closed Won','Closed Lost')),
  probability smallint not null default 10 check (probability between 0 and 100),
  close_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists deals_organization_stage_created_idx on deals (organization_id, stage, created_at desc);
create index if not exists deals_account_id_idx on deals (account_id);
create index if not exists deals_owner_id_idx on deals (owner_id);

create table if not exists tasks (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  owner_id bigint references users(id) on delete set null,
  title text not null,
  activity_type text not null default 'Task' check (activity_type in ('Task','Call','Email','Meeting')),
  priority text not null default 'Medium' check (priority in ('Low','Medium','High')),
  due_at timestamptz,
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tasks_organization_completed_due_idx on tasks (organization_id, completed, due_at);
create index if not exists tasks_owner_id_idx on tasks (owner_id);

create table if not exists campaigns (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  name text not null,
  campaign_type text,
  status text not null default 'Planning' check (status in ('Planning','Active','Completed')),
  recipients integer not null default 0 check (recipients >= 0),
  responses integer not null default 0 check (responses >= 0),
  budget numeric(12,2) not null default 0 check (budget >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists campaigns_organization_status_idx on campaigns (organization_id, status);

alter table leads add column if not exists interest_status text not null default 'Interested';
alter table leads add column if not exists location text;
alter table leads add column if not exists enquiry_type text;
alter table leads add column if not exists project_name text;
alter table leads add column if not exists property_type text;
alter table leads add column if not exists price numeric(14,2) default 0;
alter table leads add column if not exists added_by text;
alter table leads add column if not exists manager_name text;
alter table leads add column if not exists team_leader text;
alter table leads add column if not exists telecaller text;
alter table leads add column if not exists remark text;
alter table leads add column if not exists followup_date date;
alter table leads add column if not exists executive_remarks text;
alter table leads add column if not exists alt_phone text;
alter table leads add column if not exists alt_email text;
alter table leads add column if not exists budget numeric(14,2) check (budget is null or budget >= 0);
alter table leads add column if not exists manual_property_details text;
alter table leads add column if not exists site_visit_date date;
alter table leads add column if not exists site_visit_time time without time zone;
alter table leads add column if not exists amenities text;
alter table leads alter column amenities type text[]
  using case
    when amenities is null or btrim(amenities::text) = '' then '{}'::text[]
    when pg_typeof(amenities)::text = 'text[]' then amenities::text[]
    else regexp_split_to_array(amenities::text, '\\s*\\|\\s*')
  end;
alter table leads alter column amenities set default '{}'::text[];
alter table leads add column if not exists facing text;
alter table leads add column if not exists zone text;
alter table leads add column if not exists preferred_locations text[] not null default '{}'::text[];
update leads set preferred_locations=array[location] where cardinality(preferred_locations)=0 and nullif(btrim(location),'') is not null;
alter table leads drop constraint if exists leads_status_check;
create index if not exists leads_organization_site_visit_idx on leads (organization_id,site_visit_date,site_visit_time) where status in ('Site Visit','Customer Not Come','Site Visit Done');
create index if not exists leads_organization_primary_mobile_idx
  on leads (organization_id, regexp_replace(phone,'\D','','g'));
create or replace function enforce_lead_primary_mobile_unique() returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if nullif(regexp_replace(new.phone,'\D','','g'),'') is null then
    raise exception 'Primary mobile number is required' using errcode='23502';
  end if;
  if tg_op='INSERT' or regexp_replace(new.phone,'\D','','g') is distinct from regexp_replace(old.phone,'\D','','g') then
    if exists (select 1 from leads where organization_id=new.organization_id and id<>new.id and regexp_replace(phone,'\D','','g')=regexp_replace(new.phone,'\D','','g')) then
      raise exception 'Primary mobile number already exists' using errcode='23505';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists enforce_lead_primary_mobile on leads;
create trigger enforce_lead_primary_mobile before insert or update of phone on leads for each row execute function enforce_lead_primary_mobile_unique();
revoke all on function enforce_lead_primary_mobile_unique() from public;

create table if not exists properties (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  owner_id bigint references users(id) on delete set null,
  property_code text not null,
  title text not null,
  builder text,
  location text,
  property_type text,
  bhk text,
  price numeric(14,2) not null default 0 check (price >= 0),
  image_url text not null,
  video_url text,
  status text not null default 'Available' check (status in ('Available','Reserved','Sold','Inactive')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (organization_id, property_code)
);
alter table properties add column if not exists image_url text;
alter table properties add column if not exists video_url text;
alter table properties add column if not exists listing_type text;
alter table properties add column if not exists available_units integer not null default 0 check (available_units >= 0);
alter table properties add column if not exists project_type text;
alter table properties add column if not exists owner_name text;
alter table properties add column if not exists owner_contact text;
alter table properties add column if not exists visit_date date;
alter table properties add column if not exists facing text;
alter table properties add column if not exists area_length numeric(12,2) check (area_length is null or area_length > 0);
alter table properties add column if not exists area_breadth numeric(12,2) check (area_breadth is null or area_breadth > 0);
alter table properties add column if not exists area_sqft numeric(14,2)
  generated always as (
    case
      when area_length is not null and area_breadth is not null then area_length * area_breadth
      else null
    end
  ) stored;
update properties set image_url='https://example.com/property-image.jpg' where image_url is null or btrim(image_url)='';
alter table properties alter column image_url set not null;
alter table properties alter column video_url drop not null;
create index if not exists properties_organization_status_idx on properties (organization_id,status);
create index if not exists properties_owner_id_idx on properties (owner_id);
create index if not exists properties_organization_builder_created_idx on properties (organization_id,builder,created_at desc);

create table if not exists inspections (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  owner_id bigint references users(id) on delete set null,
  property_name text not null, inspector text, inspection_date date,
  condition text, status text not null default 'Scheduled', notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists inspections_organization_status_date_idx on inspections (organization_id,status,inspection_date);
create index if not exists inspections_owner_id_idx on inspections (owner_id);

create table if not exists visits (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  owner_id bigint references users(id) on delete set null,
  customer_name text not null, property_name text not null, executive text,
  visit_date date, status text not null default 'Scheduled', feedback text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists visits_organization_status_date_idx on visits (organization_id,status,visit_date);
create index if not exists visits_owner_id_idx on visits (owner_id);
alter table visits add column if not exists property_type text;
alter table visits add column if not exists price numeric(14,2) default 0;
alter table visits add column if not exists added_by text;
alter table visits add column if not exists manager_name text;
alter table visits add column if not exists team_leader text;
alter table visits add column if not exists telecaller text;
alter table visits add column if not exists phone text;
alter table visits add column if not exists followup_date date;
alter table visits add column if not exists executive_remarks text;

create table if not exists bookings (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  owner_id bigint references users(id) on delete set null,
  booking_code text not null, customer_name text not null, property_name text not null,
  amount numeric(14,2) not null default 0 check (amount >= 0), booking_date date,
  status text not null default 'Pending' check (status in ('Pending','Booked','Registered','Cancelled')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (organization_id, booking_code)
);
create index if not exists bookings_organization_status_date_idx on bookings (organization_id,status,booking_date);
create index if not exists bookings_owner_id_idx on bookings (owner_id);
alter table bookings add column if not exists property_type text;
alter table bookings add column if not exists price numeric(14,2) default 0;
alter table bookings add column if not exists added_by text;
alter table bookings add column if not exists manager_name text;
alter table bookings add column if not exists team_leader text;
alter table bookings add column if not exists telecaller text;
alter table bookings add column if not exists phone text;
alter table bookings add column if not exists feedback text;
alter table bookings add column if not exists followup_date date;
alter table bookings add column if not exists executive_remarks text;

create table if not exists media (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  title text not null, media_type text, property_name text, channel text,
  status text not null default 'Draft', url text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists media_organization_status_idx on media (organization_id,status);
alter table media add column if not exists media_code text;
alter table media add column if not exists shoot_date date;
alter table media add column if not exists upload_date date;
alter table media add column if not exists ig_reels text;
alter table media add column if not exists fb_reels text;
alter table media add column if not exists yt_shorts text;
alter table media add column if not exists yt_full text;
alter table media add column if not exists fb_full text;
alter table media add column if not exists remarks text;

create table if not exists followups (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  owner_id bigint references users(id) on delete set null,
  customer_name text not null, subject text not null, followup_date date,
  priority text not null default 'Medium' check (priority in ('Low','Medium','High')),
  status text not null default 'Pending' check (status in ('Pending','Completed','Cancelled')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists followups_organization_status_date_idx on followups (organization_id,status,followup_date);
create index if not exists followups_owner_id_idx on followups (owner_id);
alter table followups add column if not exists property_name text;
alter table followups add column if not exists property_type text;
alter table followups add column if not exists price numeric(14,2) default 0;
alter table followups add column if not exists added_by text;
alter table followups add column if not exists manager_name text;
alter table followups add column if not exists team_leader text;
alter table followups add column if not exists telecaller text;
alter table followups add column if not exists phone text;
alter table followups add column if not exists feedback text;
alter table followups add column if not exists executive_remarks text;
alter table followups add column if not exists lead_id bigint references leads(id) on delete cascade;
alter table followups add column if not exists property_id bigint references properties(id) on delete cascade;
alter table followups add column if not exists match_reason text;
alter table followups add column if not exists dnd boolean not null default false;
alter table followups add column if not exists followup_status text not null default 'Pending';
create unique index if not exists followups_property_match_uidx on followups (organization_id,lead_id,property_id) where match_reason is not null;

create table if not exists lead_history (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  lead_id bigint not null references leads(id) on delete cascade,
  user_id bigint references users(id) on delete set null,
  sequence_no integer not null,
  event_type text not null default 'Status Update',
  status text,
  remarks text,
  followup_date date,
  telecaller text,
  created_at timestamptz not null default now(),
  unique (organization_id,lead_id,sequence_no)
);
create index if not exists lead_history_lead_created_idx on lead_history (organization_id,lead_id,created_at desc);

create table if not exists master_items (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  category text not null,
  name text not null,
  code text,
  percentage numeric(7,3) check (percentage is null or percentage >= 0),
  amount numeric(14,2) check (amount is null or amount >= 0),
  status text not null default 'Active' check (status in ('Active','Inactive')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, category, name)
);
create index if not exists master_items_organization_category_status_idx on master_items (organization_id,category,status);

create table if not exists builders (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  builder_id text not null,
  name text not null,
  email text,
  phone text,
  company_name text not null,
  property_count integer not null default 0 check (property_count >= 0),
  followup_date date,
  remarks text,
  status text not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, builder_id)
);
create index if not exists builders_organization_followup_idx on builders (organization_id, followup_date);
create index if not exists builders_organization_company_idx on builders (organization_id, company_name);

create table if not exists brokers (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  broker_id text not null,
  name text not null,
  email text,
  phone text,
  company_name text,
  property_count integer not null default 0 check (property_count >= 0),
  followup_date date,
  remarks text,
  status text not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, broker_id)
);
alter table brokers add column if not exists property_count integer not null default 0 check (property_count >= 0);
alter table brokers add column if not exists followup_date date;
alter table brokers add column if not exists remarks text;
create index if not exists brokers_organization_company_idx on brokers (organization_id, company_name);
create index if not exists brokers_organization_followup_idx on brokers (organization_id, followup_date);

create table if not exists nearby_locations (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  name text not null,
  district text not null,
  place_type text not null,
  pincode text,
  status text not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name, district, pincode)
);
alter table nearby_locations add column if not exists full_address text;
alter table nearby_locations alter column place_type set default 'Location';
update nearby_locations set full_address=concat_ws(', ',name,district,nullif(pincode,'')) where full_address is null or btrim(full_address)='';
create index if not exists nearby_locations_organization_district_idx on nearby_locations (organization_id, district, place_type);

create table if not exists telecaller_statuses (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  status_id text not null,
  name text not null,
  status text not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, status_id),
  unique (organization_id, name)
);
create index if not exists telecaller_statuses_organization_status_idx on telecaller_statuses (organization_id, status);

create table if not exists notification_logs (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  customer_name text not null,
  phone text not null,
  channel text not null check (channel in ('SMS','WhatsApp')),
  property_type text,
  project_name text not null,
  project_type text,
  project_location text,
  sent_at timestamptz not null default now(),
  status text not null default 'Sent',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notification_logs_organization_sent_idx on notification_logs (organization_id, sent_at desc);

create table if not exists crm_notifications (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  user_id bigint not null references users(id) on delete cascade,
  lead_id bigint references leads(id) on delete cascade,
  type text not null default 'lead_assignment',
  title text not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists crm_notifications_user_unread_idx on crm_notifications (organization_id,user_id,created_at desc) where read_at is null;
create index if not exists crm_notifications_lead_idx on crm_notifications (organization_id,lead_id);

create table if not exists public.property_uploads (
  filename text primary key,
  organization_id bigint not null references public.organizations(id) on delete cascade,
  content_type text not null,
  content bytea not null,
  created_at timestamptz not null default now()
);
alter table public.property_uploads enable row level security;
revoke all on table public.property_uploads from anon, authenticated;

alter table role_permissions drop constraint if exists role_permissions_role_check;
alter table role_permissions add constraint role_permissions_role_check check (role in ('admin','manager','team_leader','user'));

create table if not exists audit_logs (
  id bigint generated always as identity primary key,
  organization_id bigint not null references organizations(id) on delete cascade,
  user_id bigint references users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id bigint,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_organization_created_idx on audit_logs (organization_id, created_at desc);
create index if not exists audit_logs_user_id_idx on audit_logs (user_id);

create or replace function set_updated_at() returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin new.updated_at = now(); return new; end $$;

do $$
declare table_name text;
begin
  foreach table_name in array array['users','role_permissions','accounts','contacts','leads','deals','tasks','properties','inspections','visits','bookings','media','followups','master_items','builders','brokers','nearby_locations','telecaller_statuses','notification_logs'] loop
    execute format('drop trigger if exists set_%I_updated_at on %I', table_name, table_name);
    execute format('create trigger set_%I_updated_at before update on %I for each row execute function set_updated_at()', table_name, table_name);
  end loop;
end $$;

-- The application server uses a private Postgres connection. Public Data API
-- roles receive no table access; RLS remains enabled as defense in depth.
do $$
declare table_name text;
begin
  foreach table_name in array array['organizations','users','role_permissions','accounts','contacts','leads','deals','tasks','campaigns','properties','inspections','visits','bookings','media','followups','lead_history','master_items','builders','brokers','nearby_locations','telecaller_statuses','notification_logs','crm_notifications','audit_logs'] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from anon, authenticated', table_name);
  end loop;
end $$;

revoke all on all sequences in schema public from anon, authenticated;
