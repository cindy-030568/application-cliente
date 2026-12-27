-- 0056 : coaching terminé → journal en lecture seule.
-- Une cliente coachée ne peut plus ajouter, corriger ni effacer ses journées quand son suivi est
-- « terminé » OU que sa date de fin est passée (jour suivant la date de fin, heure de Paris).
-- Elle garde la lecture de son historique (journal_lecture inchangée). Abonnées : rien ne change.
-- Relançable sans erreur.

create or replace function public.journal_ecriture_ouverte()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.est_abonnee_active() or exists (
    select 1 from public.clientes
    where id = (select auth.uid())
      and formule = 'coaching'
      and statut = 'active'
      and (date_fin is null or date_fin >= (now() at time zone 'Europe/Paris')::date)
  );
$$;
revoke execute on function public.journal_ecriture_ouverte() from public, anon;
grant execute on function public.journal_ecriture_ouverte() to authenticated;

drop policy if exists journal_ajout on public.journal_quotidien;
create policy journal_ajout on public.journal_quotidien for insert to authenticated
  with check (
    ((select public.est_coach()) and public.est_coachee(cliente_id))
    or (cliente_id = (select auth.uid()) and (select public.acces_appli()) and (select public.journal_ecriture_ouverte())
        and jour <= (now() at time zone 'Europe/Paris')::date)
  );
drop policy if exists journal_modif on public.journal_quotidien;
create policy journal_modif on public.journal_quotidien for update to authenticated
  using (((select public.est_coach()) and public.est_coachee(cliente_id))
    or (cliente_id = (select auth.uid()) and (select public.acces_appli()) and (select public.journal_ecriture_ouverte())))
  with check (
    ((select public.est_coach()) and public.est_coachee(cliente_id))
    or (cliente_id = (select auth.uid()) and (select public.acces_appli()) and (select public.journal_ecriture_ouverte())
        and jour <= (now() at time zone 'Europe/Paris')::date)
  );
drop policy if exists journal_suppr on public.journal_quotidien;
create policy journal_suppr on public.journal_quotidien for delete to authenticated
  using (((select public.est_coach()) and public.est_coachee(cliente_id))
    or (cliente_id = (select auth.uid()) and (select public.acces_appli()) and (select public.journal_ecriture_ouverte())));
