-- DSBS — Durcissement des privileges. Migration 0002.
-- Constat : Supabase accorde par defaut tous les privileges au role anon.
-- La seule protection etait la RLS. On retire ces privileges pour que la RPC
-- soit le seul point d'entree possible.

revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on all functions in schema public from anon;

-- Seule autorisation conservee : la fonction atomique de soumission.
grant execute on function public.submit_diagnostic(jsonb) to anon, authenticated;

-- Lecture reservee aux comptes authentifies (espace interne).
grant select on all tables in schema public to authenticated;
