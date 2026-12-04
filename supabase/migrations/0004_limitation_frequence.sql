-- DSBS — Correctif P2-1. Limitation de frequence sur la soumission.
-- STATUT : ECRITE, NON APPLIQUEE. Idempotente.
-- Limite partielle et assumee : sans Edge Function, l'adresse IP n'est pas
-- disponible cote base. On limite donc par numero et globalement.

create table if not exists public.submission_throttle (
  phone_hash text primary key,
  window_start timestamptz not null default now(),
  attempts int not null default 0
);

alter table public.submission_throttle enable row level security;
revoke all on public.submission_throttle from anon, authenticated;

create or replace function public.check_throttle(p_phone text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text := md5(regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g'));
  v_attempts int;
  v_start timestamptz;
  v_global int;
begin
  select attempts, window_start into v_attempts, v_start
  from public.submission_throttle where phone_hash = v_hash;

  if found and v_start > now() - interval '1 hour' and v_attempts >= 3 then
    raise exception 'trop de demandes pour ce numero, reessayez dans une heure'
      using errcode = 'P0002';
  end if;

  select count(*) into v_global
  from public.submission_throttle where window_start > now() - interval '1 hour';
  if v_global >= 60 then
    raise exception 'trop de demandes en cours, reessayez plus tard'
      using errcode = 'P0002';
  end if;

  insert into public.submission_throttle (phone_hash, window_start, attempts)
  values (v_hash, now(), 1)
  on conflict (phone_hash) do update
    set attempts = case when public.submission_throttle.window_start > now() - interval '1 hour'
                        then public.submission_throttle.attempts + 1 else 1 end,
        window_start = case when public.submission_throttle.window_start > now() - interval '1 hour'
                        then public.submission_throttle.window_start else now() end;

  delete from public.submission_throttle where window_start < now() - interval '2 days';
end $$;

revoke all on function public.check_throttle(text) from anon, authenticated;

-- Branchement sans reecrire submit_diagnostic : un trigger avant insertion.
create or replace function public.trg_throttle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.check_throttle(new.whatsapp);
  return new;
end $$;

drop trigger if exists throttle_before_insert on public.diagnostic_submissions;
create trigger throttle_before_insert
  before insert on public.diagnostic_submissions
  for each row execute function public.trg_throttle();
