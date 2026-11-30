-- Tests : thème du mois, visios, « Ma question à Cindy ».
\set ON_ERROR_STOP on

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000c500', 'coach50@test.fr', '{}'),
  ('00000000-0000-0000-0000-00000000a500', 'coachee50@test.fr', '{"prenom":"Clara"}'),
  ('00000000-0000-0000-0000-00000000e500', 'abonnee50@test.fr', '{"prenom":"Eva"}'),
  ('00000000-0000-0000-0000-00000000f500', 'ancienne50@test.fr', '{"prenom":"Flore"}');
select public.definir_coach('coach50@test.fr');
insert into public.clientes (id, statut) values ('00000000-0000-0000-0000-00000000a500', 'active');
insert into public.clientes (id, statut, formule) values
  ('00000000-0000-0000-0000-00000000e500', 'active', 'abonnement'),
  ('00000000-0000-0000-0000-00000000f500', 'fermee', 'abonnement');

-- La coach prépare un thème publié et un brouillon, une visio publiée.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c500"}', false);
insert into public.themes_mois (id, mois, titre, intro, actions, publie) values
  ('50000000-0000-4000-8000-000000000001', date '2031-01-01', 'Mieux dormir', 'Ce mois-ci…', array['Coucher 22h30', 'Pas d’écran'], true),
  ('50000000-0000-4000-8000-000000000002', date '2031-02-01', 'Brouillon', '', '{}', false);
insert into public.visios (id, debut, titre, lien, publie) values ('50000000-0000-4000-8000-000000000003', now() + interval '3 days', 'Visio de janvier', 'https://meet.google.com/abc', true);
do $$ begin
  insert into public.themes_mois (mois, titre) values (date '2031-03-15', 'Mauvaise date');
  raise exception 'ÉCHEC : thème hors du 1er du mois';
exception when check_violation then perform test.verifier(true, 'un thème commence le 1er du mois'); end $$;
reset role;

-- L'abonnée active : le thème publié, la visio ; elle coche une action ; une question par mois.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000e500"}', false);
select test.verifier((select array_agg(titre) from public.themes_mois where mois >= '2031-01-01') = array['Mieux dormir'], 'l''abonnée voit le thème publié, pas le brouillon');
select test.verifier((select count(*) from public.visios where id = '50000000-0000-4000-8000-000000000003') = 1, 'l''abonnée voit la visio publiée');
insert into public.themes_actions_faites (theme_id, action) values ('50000000-0000-4000-8000-000000000001', 0);
select test.verifier((select count(*) from public.themes_actions_faites) = 1, 'l''abonnée coche une action du thème');
do $$ begin
  insert into public.themes_actions_faites (theme_id, action) values ('50000000-0000-4000-8000-000000000002', 0);
  raise exception 'ÉCHEC : action cochée sur un brouillon';
exception when insufficient_privilege then perform test.verifier(true, 'pas d''action sur un thème non publié'); end $$;
insert into public.questions_cindy (id, question) values ('50000000-0000-4000-8000-000000000010', 'Comment gérer les fringales du soir ?');
do $$ begin
  insert into public.questions_cindy (question) values ('Une deuxième question ce mois-ci ?');
  raise exception 'ÉCHEC : deux questions le même mois';
exception when unique_violation then perform test.verifier(true, 'une seule question par mois'); end $$;
do $$ begin
  insert into public.questions_cindy (question, mois) values ('Question pour un autre mois', date '2031-05-01');
  raise exception 'ÉCHEC : question pour un autre mois';
exception when insufficient_privilege then perform test.verifier(true, 'une question est toujours pour le mois en cours'); end $$;
update public.visios set lien = 'https://pirate.example' where id = '50000000-0000-4000-8000-000000000003';
update public.questions_cindy set reponse = 'Je me réponds', statut = 'publiee' where id = '50000000-0000-4000-8000-000000000010';
reset role;
select test.verifier((select lien from public.visios where id = '50000000-0000-4000-8000-000000000003') = 'https://meet.google.com/abc', 'une membre ne modifie pas la visio');
select test.verifier((select reponse is null from public.questions_cindy where id = '50000000-0000-4000-8000-000000000010'), 'une membre ne répond pas à sa propre question');

-- La coachée : ne voit pas la question de l'abonnée, ni ses actions ; pas encore de réponse publiée.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a500"}', false);
select test.verifier((select count(*) from public.questions_cindy) = 0, 'la question d''une autre n''est pas visible');
select test.verifier((select count(*) from public.themes_actions_faites) = 0, 'les actions cochées des autres ne sont pas visibles');
select test.verifier((select count(*) from public.questions_publiees()) = 0, 'rien de publié tant que la coach n''a pas répondu');
reset role;

-- La coach répond et publie ; elle ne voit pas les actions cochées.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c500"}', false);
select test.verifier((select count(*) from public.themes_actions_faites) = 0, 'la coach ne voit pas les actions cochées (privées)');
update public.questions_cindy set reponse = 'Une collation protéinée vers 17h 💛', statut = 'publiee', repondu_le = now() where id = '50000000-0000-4000-8000-000000000010';
reset role;

-- La coachée voit la question et la réponse, sans savoir qui l'a posée.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a500"}', false);
select test.verifier((select count(*) from public.questions_publiees() where reponse like 'Une collation%') = 1, 'la réponse publiée est visible par toutes');
select test.verifier(not exists (select 1 from information_schema.routines r join information_schema.parameters p on p.specific_name = r.specific_name
  where r.routine_name = 'questions_publiees' and p.parameter_name = 'cliente_id'), 'les questions publiées ne disent jamais qui les a posées');
reset role;

-- Une abonnée dont l'abonnement est terminé : plus rien.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f500"}', false);
select test.verifier((select count(*) from public.themes_mois) + (select count(*) from public.visios) + (select count(*) from public.questions_publiees()) = 0, 'abonnement terminé : ni thème, ni visio, ni questions');
do $$ begin
  insert into public.questions_cindy (question) values ('Encore une question ?');
  raise exception 'ÉCHEC : question d''une abonnée terminée';
exception when insufficient_privilege then perform test.verifier(true, 'abonnement terminé : plus de question'); end $$;
reset role;
select set_config('request.jwt.claims', '', false);
