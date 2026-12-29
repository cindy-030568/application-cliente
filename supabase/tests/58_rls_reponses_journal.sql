-- Tests : la coach répond à une observation du journal ; seule la cliente concernée la lit.
\set ON_ERROR_STOP on

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000c580', 'coach58@test.fr', '{}'),
  ('00000000-0000-0000-0000-00000000a580', 'a58@test.fr', '{"prenom":"Lou"}'),
  ('00000000-0000-0000-0000-00000000b580', 'b58@test.fr', '{"prenom":"Maé"}');
select public.definir_coach('coach58@test.fr');
insert into public.clientes (id, statut) values
  ('00000000-0000-0000-0000-00000000a580', 'active'),
  ('00000000-0000-0000-0000-00000000b580', 'active');
insert into public.journal_quotidien (cliente_id, jour, observations) values
  ('00000000-0000-0000-0000-00000000a580', '2026-12-01', 'Grosse fatigue aujourd''hui.');

-- La cliente ne peut pas écrire de réponse elle-même.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a580"}', false);
do $$ begin
  insert into public.reponses_journal (cliente_id, jour, texte) values ('00000000-0000-0000-0000-00000000a580', '2026-12-01', 'Fausse réponse');
  raise exception 'ÉCHEC : réponse écrite par la cliente';
exception when insufficient_privilege then perform test.verifier(true, 'la cliente n''écrit pas de réponse'); end $$;
reset role;

-- La coach répond.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c580"}', false);
insert into public.reponses_journal (cliente_id, jour, texte) values ('00000000-0000-0000-0000-00000000a580', '2026-12-01', 'Repose-toi bien ce soir 💛');
select test.verifier((select count(*) from public.reponses_journal) = 1, 'la coach répond et lit sa réponse');
reset role;

-- La cliente la lit, ne peut pas la modifier, puis la marque comme vue.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a580"}', false);
select test.verifier((select texte from public.reponses_journal where jour = '2026-12-01') = 'Repose-toi bien ce soir 💛', 'la cliente lit la réponse');
update public.reponses_journal set texte = 'Modifiée' where jour = '2026-12-01';
select test.verifier((select texte from public.reponses_journal where jour = '2026-12-01') = 'Repose-toi bien ce soir 💛', 'la cliente ne modifie pas la réponse');
delete from public.reponses_journal where jour = '2026-12-01';
select test.verifier((select count(*) from public.reponses_journal) = 1, 'la cliente ne supprime pas la réponse');
select public.marquer_reponses_journal_vues();
select test.verifier((select vue_le is not null from public.reponses_journal where jour = '2026-12-01'), 'la cliente note qu''elle a vu la réponse');
reset role;

-- Une autre cliente ne voit rien et ne marque rien.
update public.reponses_journal set vue_le = null;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000b580"}', false);
select test.verifier((select count(*) from public.reponses_journal) = 0, 'une autre cliente ne voit pas la réponse');
select public.marquer_reponses_journal_vues();
reset role;
select test.verifier((select vue_le is null from public.reponses_journal), 'une autre cliente ne marque pas la réponse comme vue');

-- La coach modifie puis retire sa réponse.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c580"}', false);
update public.reponses_journal set texte = 'Courage, ça va passer 💛' where cliente_id = '00000000-0000-0000-0000-00000000a580';
select test.verifier((select texte from public.reponses_journal) = 'Courage, ça va passer 💛', 'la coach modifie sa réponse');
delete from public.reponses_journal where cliente_id = '00000000-0000-0000-0000-00000000a580';
select test.verifier((select count(*) from public.reponses_journal) = 0, 'la coach retire sa réponse');
reset role;

-- Anonyme : rien.
set role anon;
do $$ begin
  perform count(*) from public.reponses_journal;
  raise exception 'ÉCHEC : lecture anonyme';
exception when insufficient_privilege then perform test.verifier(true, 'un visiteur anonyme ne lit rien'); end $$;
reset role;
