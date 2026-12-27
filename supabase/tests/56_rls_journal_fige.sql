-- Tests : coaching terminé ou date de fin passée → journal en lecture seule (fichier relançable).
\set ON_ERROR_STOP on
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000c560', 'coach56@test.fr', '{}'),
  ('00000000-0000-0000-0000-00000000a561', 'a56@test.fr', '{"prenom":"Active"}'),
  ('00000000-0000-0000-0000-00000000a562', 'b56@test.fr', '{"prenom":"Terminee"}'),
  ('00000000-0000-0000-0000-00000000a563', 'c56@test.fr', '{"prenom":"DatePassee"}'),
  ('00000000-0000-0000-0000-00000000a564', 'd56@test.fr', '{"prenom":"DernierJour"}'),
  ('00000000-0000-0000-0000-00000000a565', 'e56@test.fr', '{"prenom":"Abonnee"}')
on conflict (id) do nothing;
select public.definir_coach('coach56@test.fr');
insert into public.clientes (id, statut, formule, date_fin) values
  ('00000000-0000-0000-0000-00000000a561', 'active', 'coaching', null),
  ('00000000-0000-0000-0000-00000000a562', 'terminee', 'coaching', null),
  ('00000000-0000-0000-0000-00000000a563', 'active', 'coaching', (now() at time zone 'Europe/Paris')::date - 1),
  ('00000000-0000-0000-0000-00000000a564', 'active', 'coaching', (now() at time zone 'Europe/Paris')::date),
  ('00000000-0000-0000-0000-00000000a565', 'active', 'abonnement', (now() at time zone 'Europe/Paris')::date - 30)
on conflict (id) do update set statut = excluded.statut, formule = excluded.formule, date_fin = excluded.date_fin;
-- Une journée déjà remplie pendant le suivi, pour chacune.
insert into public.journal_quotidien (cliente_id, jour, sommeil)
  select id, (now() at time zone 'Europe/Paris')::date - 3, 7 from public.clientes
  where id in ('00000000-0000-0000-0000-00000000a561', '00000000-0000-0000-0000-00000000a562', '00000000-0000-0000-0000-00000000a563',
               '00000000-0000-0000-0000-00000000a564', '00000000-0000-0000-0000-00000000a565')
on conflict (cliente_id, jour) do update set sommeil = 7;

-- Suivi en cours, et dernier jour du suivi : elle remplit encore.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a561"}', false);
insert into public.journal_quotidien (cliente_id, jour, pas) values ('00000000-0000-0000-0000-00000000a561', (now() at time zone 'Europe/Paris')::date, 5000)
  on conflict (cliente_id, jour) do update set pas = 5000;
select test.verifier((select pas from public.journal_quotidien where jour = (now() at time zone 'Europe/Paris')::date) = 5000, 'suivi en cours : elle remplit sa journée');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a564"}', false);
insert into public.journal_quotidien (cliente_id, jour, pas) values ('00000000-0000-0000-0000-00000000a564', (now() at time zone 'Europe/Paris')::date, 4000)
  on conflict (cliente_id, jour) do update set pas = 4000;
select test.verifier((select pas from public.journal_quotidien where jour = (now() at time zone 'Europe/Paris')::date) = 4000, 'dernier jour du suivi (date de fin = aujourd’hui) : elle remplit encore');
reset role;

-- Suivi « terminé » et date de fin passée : plus d'ajout, de correction ni d'effacement ; la lecture reste.
do $$
declare
  c uuid;
  nom text;
begin
  foreach c in array array['00000000-0000-0000-0000-00000000a562', '00000000-0000-0000-0000-00000000a563']::uuid[] loop
    nom := case c when '00000000-0000-0000-0000-00000000a562' then 'suivi terminé' else 'date de fin passée' end;
    perform set_config('request.jwt.claims', json_build_object('sub', c)::text, true);
    set local role authenticated;
    begin
      insert into public.journal_quotidien (cliente_id, jour, pas) values (c, (now() at time zone 'Europe/Paris')::date, 1);
      raise exception 'ÉCHEC : % : elle ajoute une journée', nom;
    exception when insufficient_privilege then perform test.verifier(true, nom || ' : plus d’ajout de journée');
    end;
    update public.journal_quotidien set sommeil = 2 where cliente_id = c;
    delete from public.journal_quotidien where cliente_id = c;
    perform test.verifier((select count(*) from public.journal_quotidien where cliente_id = c) = 1, nom || ' : elle relit toujours son historique');
    perform test.verifier((select sommeil from public.journal_quotidien where cliente_id = c) = 7, nom || ' : ni correction ni effacement');
    reset role;
  end loop;
end $$;

-- Abonnée : son journal à elle, sans date de fin de coaching.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a565"}', false);
insert into public.journal_quotidien (cliente_id, jour, pas) values ('00000000-0000-0000-0000-00000000a565', (now() at time zone 'Europe/Paris')::date, 3000)
  on conflict (cliente_id, jour) do update set pas = 3000;
select test.verifier((select pas from public.journal_quotidien where jour = (now() at time zone 'Europe/Paris')::date) = 3000, 'abonnée : son journal reste ouvert');
reset role;

-- La coach corrige toujours le journal d'une coachée terminée.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c560"}', false);
update public.journal_quotidien set sommeil = 8 where cliente_id = '00000000-0000-0000-0000-00000000a562';
select test.verifier((select sommeil from public.journal_quotidien where cliente_id = '00000000-0000-0000-0000-00000000a562') = 8, 'la coach corrige encore le journal d’une cliente terminée');
reset role;
select set_config('request.jwt.claims', '', false);
