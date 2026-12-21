-- =====================================================================
-- Annonces : la coach choisit à qui elles partent.
--   toutes   = clientes en suivi + abonnées actives
--   coachees = clientes en suivi seulement (le fonctionnement d'avant)
--   abonnees = abonnées actives seulement
-- Les annonces déjà publiées restent pour les clientes en suivi.
-- =====================================================================

alter table public.annonces
  add column if not exists audience text not null default 'coachees';

do $$ begin
  alter table public.annonces add constraint annonces_audience_valide
    check (audience in ('toutes', 'coachees', 'abonnees'));
exception when duplicate_object then null; end $$;

drop policy if exists annonces_lecture on public.annonces;
create policy annonces_lecture on public.annonces for select to authenticated
  using (
    (select public.est_coach())
    or (
      expire_le > now()
      and (
        (audience in ('toutes', 'coachees') and (select public.acces_ouvert()))
        or (audience in ('toutes', 'abonnees') and (select public.est_abonnee_active()))
      )
    )
  );
