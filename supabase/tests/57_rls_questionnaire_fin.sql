-- Tests : questionnaire de fin de coaching (fichier relançable).
\set ON_ERROR_STOP on
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000c570', 'coach57@test.fr', '{}'),
  ('00000000-0000-0000-0000-00000000a571', 'a57@test.fr', '{"prenom":"Bientot"}'),
  ('00000000-0000-0000-0000-00000000a572', 'b57@test.fr', '{"prenom":"Trop tot"}'),
  ('00000000-0000-0000-0000-00000000a573', 'c57@test.fr', '{"prenom":"Terminee"}'),
  ('00000000-0000-0000-0000-00000000a574', 'd57@test.fr', '{"prenom":"Fermee"}'),
  ('00000000-0000-0000-0000-00000000a575', 'e57@test.fr', '{"prenom":"Abonnee"}')
on conflict (id) do nothing;
select public.definir_coach('coach57@test.fr');
insert into public.clientes (id, statut, formule, date_fin) values
  ('00000000-0000-0000-0000-00000000a571', 'active', 'coaching', (now() at time zone 'Europe/Paris')::date + 10),
  ('00000000-0000-0000-0000-00000000a572', 'active', 'coaching', (now() at time zone 'Europe/Paris')::date + 11),
  ('00000000-0000-0000-0000-00000000a573', 'terminee', 'coaching', null),
  ('00000000-0000-0000-0000-00000000a574', 'fermee', 'coaching', (now() at time zone 'Europe/Paris')::date - 3),
  ('00000000-0000-0000-0000-00000000a575', 'active', 'abonnement', (now() at time zone 'Europe/Paris')::date + 2)
on conflict (id) do update set statut = excluded.statut, formule = excluded.formule, date_fin = excluded.date_fin;
delete from public.reponses_fin where cliente_id::text like '00000000-0000-0000-0000-00000000a57%';

select test.verifier((select count(*) from public.questions_fin) >= 11, 'les questions de départ sont là');
select test.verifier((select count(*) from public.questions_fin where libelle = 'Tu m’as trouvée…') = 1, 'les questions de départ ne sont ajoutées qu’une fois, même si la mise à jour est relancée');
select test.verifier((select bool_and(not obligatoire) from public.questions_fin), 'toutes les questions de départ sont facultatives');

set role authenticated;
-- 10 jours avant la fin : proposé, elle répond une fois, et relit ses réponses.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a571"}', false);
select test.verifier(public.questionnaire_fin_ouvert(), '10 jours avant la fin : le questionnaire est proposé');
select test.verifier((select count(*) from public.questions_fin) >= 11, 'elle lit les questions');
select test.verifier(public.envoyer_questionnaire_fin('[{"question":"Tu m’as trouvée…","reponse":"Juste comme il faut"}]'::jsonb), 'elle envoie ses réponses');
select test.verifier(not public.envoyer_questionnaire_fin('[{"question":"Tu m’as trouvée…","reponse":"Trop présente"}]'::jsonb), 'une seule fois : le second envoi ne remplace rien');
select test.verifier((select reponses->0->>'reponse' from public.reponses_fin) = 'Juste comme il faut', 'elle relit ses réponses, inchangées');
do $$ begin
  update public.reponses_fin set reponses = '[]'::jsonb;
  if (select jsonb_array_length(reponses) from public.reponses_fin where cliente_id = '00000000-0000-0000-0000-00000000a571') = 0 then raise exception 'ÉCHEC : elle modifie ses réponses'; end if;
  perform test.verifier(true, 'elle ne modifie pas ses réponses après l’envoi');
end $$;
do $$ begin
  insert into public.reponses_fin (cliente_id, reponses) values ('00000000-0000-0000-0000-00000000a571', '[]'::jsonb);
  raise exception 'ÉCHEC : écriture directe';
exception when insufficient_privilege or unique_violation then perform test.verifier(true, 'pas d’écriture directe dans les réponses');
end $$;
do $$ begin
  insert into public.questions_fin (libelle, type) values ('pirate', 'texte');
  raise exception 'ÉCHEC : une cliente ajoute une question';
exception when insufficient_privilege then perform test.verifier(true, 'une cliente ne modifie pas les questions');
end $$;

-- 11 jours avant la fin : pas encore.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a572"}', false);
select test.verifier(not public.questionnaire_fin_ouvert(), '11 jours avant la fin : pas encore proposé');
select test.verifier((select count(*) from public.reponses_fin) = 0, 'elle ne voit pas les réponses des autres');
do $$ begin
  perform public.envoyer_questionnaire_fin('[]'::jsonb);
  raise exception 'ÉCHEC : envoi trop tôt';
exception when insufficient_privilege then perform test.verifier(true, 'pas d’envoi avant les 10 derniers jours');
end $$;

-- Suivi terminé : proposé. Accès fermé ou abonnée : jamais.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a573"}', false);
select test.verifier(public.questionnaire_fin_ouvert(), 'suivi terminé : le questionnaire est proposé');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a574"}', false);
select test.verifier(not public.questionnaire_fin_ouvert(), 'accès fermé : plus de questionnaire');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a575"}', false);
select test.verifier(not public.questionnaire_fin_ouvert(), 'abonnée : pas de questionnaire de fin de coaching');
reset role;

-- La coach lit les réponses, les marque comme lues, et modifie les questions.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c570"}', false);
select test.verifier((select count(*) from public.reponses_fin where cliente_id = '00000000-0000-0000-0000-00000000a571') = 1, 'la coach lit les réponses');
update public.reponses_fin set lu_le = now() where cliente_id = '00000000-0000-0000-0000-00000000a571';
select test.verifier((select lu_le is not null from public.reponses_fin where cliente_id = '00000000-0000-0000-0000-00000000a571'), 'la coach marque les réponses comme lues');
update public.questions_fin set aide = 'Sois honnête, ça m’aide 💛' where libelle = 'Tu m’as trouvée…';
select test.verifier((select aide from public.questions_fin where libelle = 'Tu m’as trouvée…') = 'Sois honnête, ça m’aide 💛', 'la coach modifie une question');
update public.questions_fin set aide = null where libelle = 'Tu m’as trouvée…';
reset role;

-- Questionnaire coupé par la coach : plus proposé.
update public.reglages set questionnaire_fin_actif = false;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a573"}', false);
select test.verifier(not public.questionnaire_fin_ouvert(), 'questionnaire coupé dans Réglages : plus proposé');
reset role;
update public.reglages set questionnaire_fin_actif = true;
select set_config('request.jwt.claims', '', false);
