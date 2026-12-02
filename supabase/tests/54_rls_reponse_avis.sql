-- Tests : la coach répond à un témoignage ; seule la cliente concernée lit la réponse.
\set ON_ERROR_STOP on

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000c540', 'coach54@test.fr', '{}'),
  ('00000000-0000-0000-0000-00000000a540', 'a54@test.fr', '{"prenom":"Lou"}'),
  ('00000000-0000-0000-0000-00000000b540', 'b54@test.fr', '{"prenom":"Maé"}');
select public.definir_coach('coach54@test.fr');
insert into public.clientes (id, statut) values
  ('00000000-0000-0000-0000-00000000a540', 'active'),
  ('00000000-0000-0000-0000-00000000b540', 'active');
insert into public.avis (id, cliente_id, texte) values
  ('54000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-00000000a540', 'Merci pour tout, je me sens tellement mieux.');

-- La cliente ne peut pas écrire de réponse elle-même.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a540"}', false);
do $$ begin
  update public.avis set reponse = 'Fausse réponse de la coach' where id = '54000000-0000-4000-8000-00000000000a';
  raise exception 'ÉCHEC : réponse écrite par la cliente';
exception when insufficient_privilege then perform test.verifier(true, 'la cliente n''écrit pas la réponse de la coach'); end $$;
do $$ begin
  perform public.repondre_avis('54000000-0000-4000-8000-00000000000a', 'Je me réponds');
  raise exception 'ÉCHEC : repondre_avis par la cliente';
exception when insufficient_privilege then perform test.verifier(true, 'la cliente ne peut pas utiliser la fonction de réponse'); end $$;
reset role;

-- La coach répond.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c540"}', false);
select public.repondre_avis('54000000-0000-4000-8000-00000000000a', '  Merci Lou, ton message me touche beaucoup 💛  ');
reset role;
select test.verifier((select reponse = 'Merci Lou, ton message me touche beaucoup 💛' and repondu_le is not null and reponse_vue_le is null from public.avis where id = '54000000-0000-4000-8000-00000000000a'),
  'la coach répond (espaces retirés), la réponse est datée');

-- La cliente lit la réponse, note qu'elle l'a vue, et change sa publication sans toucher à la réponse.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a540"}', false);
select test.verifier((select reponse from public.avis where id = '54000000-0000-4000-8000-00000000000a') like 'Merci Lou%', 'la cliente lit la réponse');
update public.avis set reponse_vue_le = now() where id = '54000000-0000-4000-8000-00000000000a';
update public.avis set publiable = true, nom_affiche = 'prenom' where id = '54000000-0000-4000-8000-00000000000a';
do $$ begin
  update public.avis set repondu_le = now() - interval '1 year' where id = '54000000-0000-4000-8000-00000000000a';
  raise exception 'ÉCHEC : date de réponse changée';
exception when insufficient_privilege then perform test.verifier(true, 'la cliente ne change pas la date de la réponse'); end $$;
reset role;
select test.verifier((select reponse_vue_le is not null and publiable and reponse like 'Merci Lou%' from public.avis where id = '54000000-0000-4000-8000-00000000000a'),
  'réponse vue, publication changée, réponse intacte');

-- Une autre cliente ne voit rien.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000b540"}', false);
select test.verifier((select count(*) from public.avis) = 0, 'une autre cliente ne voit ni le témoignage ni la réponse');
reset role;

-- La coach modifie sa réponse (« pas encore vue » à nouveau), puis la retire.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c540"}', false);
select public.repondre_avis('54000000-0000-4000-8000-00000000000a', 'Merci Lou 💛');
select test.verifier((select reponse = 'Merci Lou 💛' and reponse_vue_le is null from public.avis where id = '54000000-0000-4000-8000-00000000000a'), 'réponse modifiée : à relire');
select public.repondre_avis('54000000-0000-4000-8000-00000000000a', '   ');
select test.verifier((select reponse is null and repondu_le is null from public.avis where id = '54000000-0000-4000-8000-00000000000a'), 'réponse retirée');
do $$ begin
  perform public.repondre_avis('54000000-0000-4000-8000-0000000000ff', 'Rien');
  raise exception 'ÉCHEC : témoignage inexistant';
exception when no_data_found then perform test.verifier(true, 'témoignage introuvable : erreur claire'); end $$;
reset role;
select set_config('request.jwt.claims', '', false);
