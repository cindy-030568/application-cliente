-- Tests : la coach choisit à qui partent ses annonces (clientes en suivi, abonnées, ou toutes).
\set ON_ERROR_STOP on

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000c550', 'coach55@test.fr', '{}'),
  ('00000000-0000-0000-0000-00000000a550', 'coachee55@test.fr', '{"prenom":"Léa"}'),
  ('00000000-0000-0000-0000-00000000e550', 'abonnee55@test.fr', '{"prenom":"Eva"}'),
  ('00000000-0000-0000-0000-00000000e551', 'pause55@test.fr', '{"prenom":"Inès"}');
select public.definir_coach('coach55@test.fr');
insert into public.clientes (id, statut, formule) values
  ('00000000-0000-0000-0000-00000000a550', 'active', 'coaching'),
  ('00000000-0000-0000-0000-00000000e550', 'active', 'abonnement'),
  ('00000000-0000-0000-0000-00000000e551', 'active', 'abonnement');
update public.clientes set abonnement_pause_des = (now() at time zone 'Europe/Paris')::date - 1, abonnement_pause_jusqu_au = (now() at time zone 'Europe/Paris')::date + 29
 where id = '00000000-0000-0000-0000-00000000e551';

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c550"}', false);
insert into public.annonces (texte) values ('Pour mes clientes en suivi (par défaut)');
insert into public.annonces (texte, audience) values ('Pour toutes', 'toutes');
insert into public.annonces (texte, audience) values ('Pour mes abonnées', 'abonnees');
insert into public.annonces (texte, audience, expire_le) values ('Abonnées, terminée', 'abonnees', now() - interval '1 hour');
select test.verifier((select count(*) from public.annonces where texte like 'Pour%' or texte like 'Abonnées%') = 4, 'la coach voit toutes ses annonces');
select test.verifier((select audience from public.annonces where texte = 'Pour mes clientes en suivi (par défaut)') = 'coachees', 'sans choix : clientes en suivi (comme avant)');
do $$ begin
  insert into public.annonces (texte, audience) values ('Mauvaise cible', 'tout_le_monde');
  raise exception 'ÉCHEC : audience inconnue acceptée';
exception when check_violation then perform test.verifier(true, 'une audience inconnue est refusée'); end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a550"}', false);
select test.verifier(
  (select array_agg(texte order by texte) from public.annonces where texte like 'Pour%' or texte like 'Abonnées%') = array['Pour mes clientes en suivi (par défaut)', 'Pour toutes'],
  'la cliente en suivi voit « en suivi » et « toutes », pas « abonnées »');
reset role;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000e550"}', false);
select test.verifier(
  (select array_agg(texte order by texte) from public.annonces where texte like 'Pour%' or texte like 'Abonnées%') = array['Pour mes abonnées', 'Pour toutes'],
  'l''abonnée voit « abonnées » et « toutes » (en cours), pas « en suivi »');
do $$ begin
  insert into public.annonces (texte, audience) values ('Fausse annonce', 'toutes');
  raise exception 'ÉCHEC : abonnée publie une annonce';
exception when insufficient_privilege then perform test.verifier(true, 'une abonnée ne peut pas publier d''annonce'); end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000e551"}', false);
select test.verifier((select count(*) from public.annonces) = 0, 'abonnée en pause : pas d''annonce');
reset role;
select set_config('request.jwt.claims', '', false);
