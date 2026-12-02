-- =====================================================================
-- Réponse de la coach aux témoignages (avis).
-- La coach écrit une réponse privée sous le témoignage ; la cliente la lit dans
-- « Mes témoignages » (et reçoit une notification). Elle note qu'elle l'a vue.
-- Seule la coach écrit la réponse (fonction repondre_avis) ; la cliente ne peut
-- ni l'écrire ni la changer. Le texte et le consentement restent à la cliente.
-- Peut être relancée sans erreur.
-- =====================================================================

alter table public.avis
  add column if not exists reponse text check (reponse is null or length(btrim(reponse)) between 1 and 2000),
  add column if not exists repondu_le timestamptz,
  add column if not exists reponse_vue_le timestamptz;

-- Garde-fou : par l'API, personne ne modifie la réponse directement (la cliente peut
-- modifier sa ligne pour la publication : elle ne touche pas à la réponse).
create or replace function public.proteger_reponse_avis()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon')
     and (new.reponse is distinct from old.reponse or new.repondu_le is distinct from old.repondu_le) then
    raise exception 'Seule la coach répond aux témoignages' using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;
drop trigger if exists avis_reponse_protegee on public.avis;
create trigger avis_reponse_protegee before update on public.avis
  for each row execute function public.proteger_reponse_avis();

-- La coach répond (ou modifie, ou retire sa réponse avec un texte vide).
create or replace function public.repondre_avis(p_avis uuid, p_reponse text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r text := nullif(btrim(coalesce(p_reponse, '')), '');
begin
  if not (select public.est_coach()) then
    raise exception 'Réservé à la coach' using errcode = 'insufficient_privilege';
  end if;
  if r is not null and length(r) > 2000 then
    raise exception 'Réponse trop longue' using errcode = 'check_violation';
  end if;
  update public.avis
     set reponse = r,
         repondu_le = case when r is null then null else now() end,
         reponse_vue_le = null
   where id = p_avis;
  if not found then
    raise exception 'Témoignage introuvable' using errcode = 'no_data_found';
  end if;
end;
$$;
revoke execute on function public.repondre_avis(uuid, text) from public, anon;
grant execute on function public.repondre_avis(uuid, text) to authenticated;
