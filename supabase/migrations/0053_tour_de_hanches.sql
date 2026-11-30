-- =====================================================================
-- Mesures du bilan : le tour de hanches n'est PAS le tour de fesses.
--
-- - « Tour de hanches » : consigne corrigée (au niveau des os du bassin).
-- - Nouvelle mesure « Tour de fesses » (au plus large des fesses), placée
--   juste après le tour de hanches. Les anciens bilans ne sont pas modifiés.
--
-- Ce fichier peut être relancé sans risque.
-- =====================================================================

update public.champs_mesure
   set aide = 'Au niveau des os du bassin (le haut des hanches), pas au niveau des fesses.'
 where groupe = 'mesure' and libelle = 'Tour de hanches';

do $$
declare
  rang integer;
  rubrique text;
begin
  if not exists (select 1 from public.champs_mesure where groupe = 'mesure' and libelle = 'Tour de fesses') then
    select ordre, section into rang, rubrique from public.champs_mesure where groupe = 'mesure' and libelle = 'Tour de hanches' order by ordre limit 1;
    if rang is null then
      select coalesce(max(ordre), 0) into rang from public.champs_mesure where groupe = 'mesure';
    end if;
    -- On décale les mesures suivantes pour placer le tour de fesses juste après le tour de hanches.
    update public.champs_mesure set ordre = ordre + 1 where groupe = 'mesure' and ordre > rang;
    insert into public.champs_mesure (section, groupe, type, libelle, unite, aide, ordre, est_poids)
    values (coalesce(rubrique, 'Mes mesures'), 'mesure', 'nombre', 'Tour de fesses', 'cm', 'Au plus large des fesses, pieds joints.', rang + 1, false);
  end if;
end $$;
