create schema if not exists extensions;

alter extension citext set schema extensions;

alter function public.set_updated_at()
  set search_path = public, pg_temp;
