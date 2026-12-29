-- DSBS — Correctif P0-1. RLS permissive + inscription ouverte.
-- STATUT : ECRITE, NON APPLIQUEE. Idempotente.
-- A executer apres accord explicite du proprietaire.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  note text,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

revoke all on function public.is_admin() from anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists admin_all on public.business_profiles;
drop policy if exists admin_all on public.diagnostic_submissions;
drop policy if exists admin_all on public.diagnostic_answers;
drop policy if exists admin_all on public.diagnostic_results;
drop policy if exists admin_all on public.consent_records;
drop policy if exists admin_all on public.prospects;
drop policy if exists admin_all on public.lead_activities;
drop policy if exists admin_all on public.service_recommendations;

-- Politique unique et restrictive : seuls les administrateurs listes.
do $$
declare t text;
begin
  foreach t in array array['business_profiles','diagnostic_submissions','diagnostic_answers',
                           'diagnostic_results','consent_records','prospects',
                           'lead_activities','service_recommendations']
  loop
    execute format('drop policy if exists admin_only on public.%I', t);
    execute format('create policy admin_only on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Un administrateur ne voit que sa propre ligne dans admin_users.
drop policy if exists self_read on public.admin_users;
create policy self_read on public.admin_users for select to authenticated using (user_id = auth.uid());

-- Verification avant/apres :
--   select tablename, policyname, qual from pg_policies where schemaname='public' order by 1;
--   attendu : admin_only avec qual = is_admin(), plus self_read sur admin_users.
