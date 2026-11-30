-- Tests : tour de hanches corrigé, tour de fesses ajouté juste après (fichier relançable).
\set ON_ERROR_STOP on
select test.verifier((select aide from public.champs_mesure where libelle = 'Tour de hanches') like 'Au niveau des os du bassin%', 'la consigne du tour de hanches ne parle plus des fesses');
select test.verifier((select count(*) from public.champs_mesure where libelle = 'Tour de fesses') = 1, 'le tour de fesses est ajouté une seule fois, même si la mise à jour est relancée');
select test.verifier(
  (select ordre from public.champs_mesure where libelle = 'Tour de fesses') = (select ordre from public.champs_mesure where libelle = 'Tour de hanches') + 1
  and (select ordre from public.champs_mesure where libelle = 'Tour de cuisse') > (select ordre from public.champs_mesure where libelle = 'Tour de fesses'),
  'le tour de fesses vient juste après le tour de hanches');
select test.verifier((select section from public.champs_mesure where libelle = 'Tour de fesses') = (select section from public.champs_mesure where libelle = 'Tour de hanches'), 'le tour de fesses est dans la même rubrique que le tour de hanches');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000e520"}', false);
do $$ begin
  update public.champs_mesure set aide = 'pirate' where libelle = 'Tour de fesses';
  if (select aide from public.champs_mesure where libelle = 'Tour de fesses') = 'pirate' then raise exception 'ÉCHEC : une cliente modifie une mesure'; end if;
  perform test.verifier(true, 'une cliente ne modifie pas les mesures du bilan');
exception when insufficient_privilege then perform test.verifier(true, 'une cliente ne modifie pas les mesures du bilan'); end $$;
reset role;
select set_config('request.jwt.claims', '', false);
