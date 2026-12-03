-- DSBS — Diagnostic client. Migration 0001.
-- STATUT : ecrite et relue, JAMAIS APPLIQUEE faute de projet Supabase.
-- Principe : aucune table lisible par anon. Seule la fonction submit_diagnostic est exposee.

create extension if not exists "pgcrypto";

-- ---------- Tables ----------

create table if not exists public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sector text not null,
  city text not null,
  district text,
  founded_year int check (founded_year between 1900 and 2100),
  size text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.diagnostic_submissions (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  business_id uuid not null references public.business_profiles(id) on delete cascade,
  manager_name text not null,
  contact_name text not null,
  whatsapp text not null,
  email text,
  preferred_channel text not null default 'whatsapp',
  website text,
  socials jsonb not null default '{}'::jsonb,
  whatsapp_business boolean not null default false,
  problem text not null,
  goal text,
  difficulties text,
  features text,
  deadline text,
  budget text,
  free_note text,
  needs text[] not null default '{}',
  status text not null default 'nouveau'
    check (status in ('nouveau','a_examiner','contact_a_effectuer','en_discussion','proposition_preparee','client_converti','non_retenu','archive')),
  source text not null default 'site',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_submissions_created on public.diagnostic_submissions (created_at desc);
create index if not exists idx_submissions_status on public.diagnostic_submissions (status);
create index if not exists idx_submissions_business on public.diagnostic_submissions (business_id);

create table if not exists public.diagnostic_answers (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.diagnostic_submissions(id) on delete cascade,
  field text not null,
  value text,
  created_at timestamptz not null default now()
);
create index if not exists idx_answers_submission on public.diagnostic_answers (submission_id);

create table if not exists public.diagnostic_results (
  submission_id uuid primary key references public.diagnostic_submissions(id) on delete cascade,
  score int not null check (score between 0 and 100),
  breakdown jsonb not null default '{}'::jsonb,
  priorities text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.diagnostic_submissions(id) on delete cascade,
  consent_processing boolean not null,
  consent_accuracy boolean not null,
  policy_version text not null default 'v1',
  created_at timestamptz not null default now()
);

create table if not exists public.prospects (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_profiles(id) on delete cascade,
  submission_id uuid references public.diagnostic_submissions(id) on delete set null,
  owner_note text,
  created_at timestamptz not null default now()
);

create table if not exists public.lead_activities (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.prospects(id) on delete cascade,
  kind text not null,
  body text,
  author text,
  created_at timestamptz not null default now()
);
create index if not exists idx_activities_prospect on public.lead_activities (prospect_id, created_at desc);

create table if not exists public.service_recommendations (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.diagnostic_submissions(id) on delete cascade,
  service_key text not null,
  rank int not null default 1,
  reason text,
  created_at timestamptz not null default now()
);

-- ---------- RLS ----------

alter table public.business_profiles enable row level security;
alter table public.diagnostic_submissions enable row level security;
alter table public.diagnostic_answers enable row level security;
alter table public.diagnostic_results enable row level security;
alter table public.consent_records enable row level security;
alter table public.prospects enable row level security;
alter table public.lead_activities enable row level security;
alter table public.service_recommendations enable row level security;

-- Aucune politique pour anon : lecture et ecriture directes refusees.
-- Espace interne : utilisateurs authentifies disposent de tous les droits.
do $$
declare t text;
begin
  foreach t in array array['business_profiles','diagnostic_submissions','diagnostic_answers',
                            'diagnostic_results','consent_records','prospects',
                            'lead_activities','service_recommendations'] loop
    execute format('drop policy if exists admin_all on public.%I', t);
    execute format('create policy admin_all on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- ---------- Soumission atomique ----------

create or replace function public.submit_diagnostic(payload jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_business uuid;
  v_submission uuid;
  v_ref text;
  v_score int;
begin
  if coalesce((payload->>'consent_processing')::boolean, false) is not true then
    raise exception 'consentement requis';
  end if;

  insert into business_profiles (name, sector, city, district, founded_year, size)
  values (
    left(trim(payload->>'business_name'), 160),
    left(trim(payload->>'sector'), 80),
    left(trim(payload->>'city'), 80),
    nullif(left(trim(coalesce(payload->>'district','')), 120), ''),
    nullif(payload->>'founded_year','')::int,
    nullif(left(trim(coalesce(payload->>'size','')), 40), '')
  ) returning id into v_business;

  v_ref := 'DSBS-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,4));

  insert into diagnostic_submissions (
    reference, business_id, manager_name, contact_name, whatsapp, email,
    preferred_channel, website, socials, whatsapp_business, problem, goal,
    difficulties, features, deadline, budget, free_note, needs
  ) values (
    v_ref, v_business,
    left(trim(payload->>'manager_name'),120),
    left(trim(payload->>'contact_name'),120),
    left(trim(payload->>'whatsapp'),24),
    nullif(left(trim(coalesce(payload->>'email','')),160),''),
    coalesce(nullif(payload->>'preferred_channel',''),'whatsapp'),
    nullif(left(trim(coalesce(payload->>'website','')),200),''),
    coalesce(payload->'socials','{}'::jsonb),
    coalesce((payload->>'whatsapp_business')::boolean,false),
    left(trim(payload->>'problem'),2000),
    nullif(left(trim(coalesce(payload->>'goal','')),2000),''),
    nullif(left(trim(coalesce(payload->>'difficulties','')),1000),''),
    nullif(left(trim(coalesce(payload->>'features','')),1000),''),
    nullif(left(trim(coalesce(payload->>'deadline','')),40),''),
    nullif(left(trim(coalesce(payload->>'budget','')),40),''),
    nullif(left(trim(coalesce(payload->>'free_note','')),2000),''),
    coalesce(array(select jsonb_array_elements_text(payload->'needs')), '{}')
  ) returning id into v_submission;

  insert into consent_records (submission_id, consent_processing, consent_accuracy)
  values (v_submission, true, coalesce((payload->>'consent_accuracy')::boolean,false));

  v_score := greatest(0, least(100, coalesce((payload->>'score')::int, 0)));
  insert into diagnostic_results (submission_id, score, breakdown, priorities)
  values (v_submission, v_score, coalesce(payload->'breakdown','{}'::jsonb),
          coalesce(array(select jsonb_array_elements_text(payload->'priorities')), '{}'));

  return v_ref;
end;
$$;

revoke all on function public.submit_diagnostic(jsonb) from public;
grant execute on function public.submit_diagnostic(jsonb) to anon, authenticated;
