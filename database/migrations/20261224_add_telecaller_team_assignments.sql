alter table public.users
  add column if not exists manager_name text,
  add column if not exists team_leader text;
