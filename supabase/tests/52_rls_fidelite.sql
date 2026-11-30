-- Tests : pause (espace fermé), arrêts gardés pour la coach, « Mon bilan du mois » privé.
\set ON_ERROR_STOP on

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000c520', 'coach52@test.fr', '{}'),
  ('00000000-0000-0000-0000-00000000e520', 'abonnee52@test.fr', '{"prenom":"Eva"}'),
  ('00000000-0000-0000-0000-00000000e521', 'autre52@test.fr', '{"prenom":"Inès"}');
select public.definir_coach('coach52@test.fr');
insert into public.clientes (id, statut, formule) values
  ('00000000-0000-0000-0000-00000000e520', 'active', 'abonnement'),
  ('00000000-0000-0000-0000-00000000e521', 'active', 'abonnement');
insert into public.recettes (id, titre, publiee) values ('52000000-0000-4000-8000-000000000001', 'Recette 52', true);
-- Le serveur prépare les bilans du mois et garde un arrêt.
insert into public.bilans_mois (cliente_id, mois, donnees, mot) values
  ('00000000-0000-0000-0000-00000000e520', date '2031-01-01', '{"actuel":{"seances":4}}', 'Bravo !'),
  ('00000000-0000-0000-0000-00000000e521', date '2031-01-01', '{"actuel":{"seances":1}}', 'Courage');
insert into public.arrets_abonnement (cliente_id, issue, raison, commentaire) values ('00000000-0000-0000-0000-00000000e521', 'arret', 'temps', 'Trop de travail');
update public.clientes set abonnement_resilie = true where id = '00000000-0000-0000-0000-00000000e521';

-- L'abonnée : son bilan seulement ; elle choisit son objectif, rien d'autre.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000e520"}', false);
select test.verifier((select count(*) from public.bilans_mois) = 1, 'l''abonnée voit son bilan du mois, pas celui des autres');
update public.bilans_mois set objectif = 'Marcher 20 minutes 3 fois par semaine', objectif_le = now(), vu_le = now() where mois = '2031-01-01';
select test.verifier((select objectif from public.bilans_mois where mois = '2031-01-01') like 'Marcher%', 'elle choisit son objectif du mois');
do $$ begin
  update public.bilans_mois set mot = 'Je m''écris un mot', donnees = '{}' where mois = '2031-01-01';
  raise exception 'ÉCHEC : bilan modifié';
exception when insufficient_privilege then perform test.verifier(true, 'elle ne modifie pas les chiffres ni le mot de son bilan'); end $$;
do $$ begin
  insert into public.bilans_mois (cliente_id, mois) values ('00000000-0000-0000-0000-00000000e520', date '2031-02-01');
  raise exception 'ÉCHEC : bilan créé par l''abonnée';
exception when insufficient_privilege then perform test.verifier(true, 'elle ne crée pas de bilan elle-même'); end $$;
update public.bilans_mois set objectif = 'Pirate' where cliente_id = '00000000-0000-0000-0000-00000000e521';
select test.verifier((select count(*) from public.arrets_abonnement) = 0, 'elle ne voit pas les arrêts');
do $$ begin
  insert into public.arrets_abonnement (cliente_id, issue) values ('00000000-0000-0000-0000-00000000e520', 'pause');
  raise exception 'ÉCHEC : arrêt écrit par l''abonnée';
exception when insufficient_privilege then perform test.verifier(true, 'elle n''écrit pas les arrêts elle-même'); end $$;
update public.clientes set abonnement_pause_des = null, abonnement_pause_jusqu_au = '2000-01-01', derniere_pause_le = null where id = '00000000-0000-0000-0000-00000000e520';
reset role;
select test.verifier((select objectif is null from public.bilans_mois where cliente_id = '00000000-0000-0000-0000-00000000e521'), 'elle ne touche pas au bilan d''une autre');
select test.verifier((select abonnement_pause_jusqu_au is null from public.clientes where id = '00000000-0000-0000-0000-00000000e520'), 'elle ne modifie pas sa pause elle-même');

-- La coach : les arrêts et la raison dans sa liste, jamais les bilans du mois.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c520"}', false);
select test.verifier((select count(*) from public.bilans_mois) = 0, 'la coach ne voit pas les bilans du mois (privés)');
select test.verifier((select count(*) from public.arrets_abonnement) = 1, 'la coach voit les arrêts');
select test.verifier((select arret_raison from public.liste_abonnees() where id = '00000000-0000-0000-0000-00000000e521') = 'temps', 'la raison de l''arrêt est dans la liste des abonnées');
reset role;

-- Pause prévue (pas encore commencée) : l'espace reste ouvert.
update public.clientes set abonnement_pause_des = (now() at time zone 'Europe/Paris')::date + 5, abonnement_pause_jusqu_au = (now() at time zone 'Europe/Paris')::date + 35
 where id = '00000000-0000-0000-0000-00000000e520';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000e520"}', false);
select test.verifier(public.acces_appli() and (select count(*) from public.recettes where id = '52000000-0000-4000-8000-000000000001') = 1, 'pause prévue : l''espace reste ouvert jusqu''à la fin de la période payée');
reset role;

-- Pendant la pause : espace fermé (recettes, bilan…), mais rien n'est effacé.
update public.clientes set abonnement_pause_des = (now() at time zone 'Europe/Paris')::date - 1, abonnement_pause_jusqu_au = (now() at time zone 'Europe/Paris')::date + 29
 where id = '00000000-0000-0000-0000-00000000e520';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000e520"}', false);
select test.verifier(not public.acces_appli(), 'en pause : plus d''accès à l''espace');
select test.verifier((select count(*) from public.recettes where id = '52000000-0000-4000-8000-000000000001') + (select count(*) from public.bilans_mois) = 0, 'en pause : ni recettes ni bilan');
reset role;
select test.verifier((select count(*) from public.bilans_mois where cliente_id = '00000000-0000-0000-0000-00000000e520') = 1, 'en pause : ses données sont gardées');

-- La pause est finie : tout revient.
update public.clientes set abonnement_pause_des = (now() at time zone 'Europe/Paris')::date - 30, abonnement_pause_jusqu_au = (now() at time zone 'Europe/Paris')::date
 where id = '00000000-0000-0000-0000-00000000e520';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000e520"}', false);
select test.verifier(public.acces_appli() and (select count(*) from public.bilans_mois) = 1, 'fin de la pause : elle retrouve tout');
reset role;
select set_config('request.jwt.claims', '', false);
