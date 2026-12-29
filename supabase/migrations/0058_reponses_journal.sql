-- =====================================================================
-- Réponse de la coach à une observation du journal quotidien.
-- Une réponse par journée (modifiable ou retirée par la coach). La cliente la
-- lit sous sa journée et note qu'elle l'a vue (fonction marquer_reponses_journal_vues).
-- Elle ne peut ni l'écrire ni la modifier. Peut être relancée sans erreur.
-- =====================================================================

create table if not exists public.reponses_journal (
  cliente_id  uuid not null references public.clientes (id) on delete cascade,
  jour        date not null,
  texte       text not null check (length(btrim(texte)) between 1 and 2000),
  repondu_le  timestamptz not null default now(),
  vue_le      timestamptz,
  primary key (cliente_id, jour)
);

alter table public.reponses_journal enable row level security;
revoke all on public.reponses_journal from anon;
drop policy if exists reponses_journal_lecture on public.reponses_journal;
create policy reponses_journal_lecture on public.reponses_journal for select to authenticated
  using ((select public.est_coach()) or cliente_id = (select auth.uid()));
drop policy if exists reponses_journal_coach on public.reponses_journal;
create policy reponses_journal_coach on public.reponses_journal for all to authenticated
  using ((select public.est_coach())) with check ((select public.est_coach()));

-- La cliente a lu les réponses de sa coach (ne touche qu'à ses propres réponses).
create or replace function public.marquer_reponses_journal_vues()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.reponses_journal set vue_le = now()
   where cliente_id = (select auth.uid()) and vue_le is null;
$$;
revoke execute on function public.marquer_reponses_journal_vues() from public, anon;
grant execute on function public.marquer_reponses_journal_vues() to authenticated;
