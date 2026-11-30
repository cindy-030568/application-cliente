-- Tests : connecteur Claude. Les connexions de Claude ne sont accessibles à personne depuis l'appli ;
-- chaque cliente a un code anonyme.
\set ON_ERROR_STOP on

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000c490', 'coach49@test.fr', '{}'),
  ('00000000-0000-0000-0000-00000000a490', 'cliente49@test.fr', '{"prenom":"Zoé"}');
select public.definir_coach('coach49@test.fr');
insert into public.clientes (id, statut) values ('00000000-0000-0000-0000-00000000a490', 'active');
select test.verifier((select code_anonyme ~ '^C[0-9A-F]{6}$' from public.clientes where id = '00000000-0000-0000-0000-00000000a490'), 'chaque cliente a un code anonyme');

-- Le serveur (clé secrète) enregistre une connexion.
insert into public.oauth_clients (id, redirect_uris) values ('client49', array['https://claude.ai/api/mcp/auth_callback']);
insert into public.oauth_jetons (client_id, coach_id, acces_hash, acces_expire_le) values ('client49', '00000000-0000-0000-0000-00000000c490', 'empreinte49', now() + interval '1 hour');

-- Ni la coach ni une cliente ne peuvent lire ou écrire ces tables depuis l'appli.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c490"}', false);
do $$ begin
  perform 1 from public.oauth_jetons;
  raise exception 'ÉCHEC : la coach lit les jetons depuis l''appli';
exception when insufficient_privilege then perform test.verifier(true, 'les jetons de Claude ne sont pas lisibles depuis l''appli (coach)'); end $$;
do $$ begin
  insert into public.oauth_clients (id, redirect_uris) values ('pirate', array['https://pirate.example/cb']);
  raise exception 'ÉCHEC : un client OAuth créé depuis l''appli';
exception when insufficient_privilege then perform test.verifier(true, 'aucun client OAuth ne se crée depuis l''appli'); end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a490"}', false);
do $$ begin
  perform 1 from public.oauth_codes;
  raise exception 'ÉCHEC : une cliente lit les codes OAuth';
exception when insufficient_privilege then perform test.verifier(true, 'les codes d''autorisation ne sont pas lisibles depuis l''appli (cliente)'); end $$;
reset role;
select set_config('request.jwt.claims', '', false);
