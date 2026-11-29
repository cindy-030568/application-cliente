-- Tests : rouvrir un bilan. Seule la coach le rouvre ; la cliente le complète (repère posé tout seul).
\set ON_ERROR_STOP on

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000c480', 'coach48@test.fr', '{}'),
  ('00000000-0000-0000-0000-00000000a480', 'cliente48@test.fr', '{"prenom":"Lou"}');
select public.definir_coach('coach48@test.fr');
insert into public.clientes (id, statut) values ('00000000-0000-0000-0000-00000000a480', 'active');

-- La cliente envoie son bilan ; elle ne peut pas se le « rouvrir » elle-même.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a480"}', false);
insert into public.bilans (id, cliente_id, echeance, commentaire, rouvert_le, rouvert_mot)
values ('48000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-00000000a480', current_date, 'Trop vite', now(), 'triche');
select test.verifier((select rouvert_le is null and rouvert_mot is null from public.bilans where id = '48000000-0000-4000-8000-000000000001'), 'une cliente ne rouvre pas un bilan en le créant');
update public.bilans set rouvert_le = now(), rouvert_mot = 'triche' where id = '48000000-0000-4000-8000-000000000001';
select test.verifier((select rouvert_le is null and complete_le is null from public.bilans where id = '48000000-0000-4000-8000-000000000001'), 'une cliente ne rouvre pas son bilan elle-même');
reset role;

-- La coach le rouvre, avec un mot.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c480"}', false);
update public.bilans set rouvert_le = now(), rouvert_mot = 'Ajoute tes photos', complete_le = null where id = '48000000-0000-4000-8000-000000000001';
select test.verifier((select rouvert_mot = 'Ajoute tes photos' and complete_le is null from public.bilans where id = '48000000-0000-4000-8000-000000000001'), 'la coach rouvre le bilan');
reset role;

-- La cliente le complète : le repère « complété » se pose tout seul, le mot de la coach reste.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a480"}', false);
select test.verifier((select rouvert_mot from public.bilans where id = '48000000-0000-4000-8000-000000000001') = 'Ajoute tes photos', 'la cliente voit le mot de la coach');
update public.bilans set commentaire = 'Complété', rouvert_le = null, complete_le = null where id = '48000000-0000-4000-8000-000000000001';
select test.verifier((select complete_le is not null and rouvert_le is not null and commentaire = 'Complété' from public.bilans where id = '48000000-0000-4000-8000-000000000001'), 'en enregistrant, la cliente complète le bilan rouvert');
reset role;
select set_config('request.jwt.claims', '', false);
