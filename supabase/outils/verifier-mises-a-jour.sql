-- Vérifier quelles mises à jour sont déjà faites dans Supabase.
-- À coller dans SQL Editor, puis « Run ». Ne modifie rien : ça ne fait que regarder.
-- La première ligne « ❌ à faire » indique par quel fichier reprendre.
select fichier, case when fait then '✅ faite' else '❌ à faire' end as etat
from (values
  ('0036_planning_repas',          to_regclass('public.planning_repas') is not null),
  ('0037_ressources_fiches',       exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ressources' and column_name = 'contenu')),
  ('0038_bilan_fin',               to_regclass('public.demandes_suite') is not null),
  ('0039_avis_parrainage',         to_regclass('public.avis') is not null),
  ('0040_seances_express',         to_regclass('public.seances_express') is not null),
  ('0041_seances_express_depart',  to_regclass('public.seances_express') is not null),
  ('0042_defis',                   to_regclass('public.defis') is not null),
  ('0043_ressources_audio_favoris',to_regclass('public.ressources_favoris') is not null),
  ('0044_acces_a_vie_coachees',    exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'defi_pour_moi')),
  ('0045_abonnees',                exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'clientes' and column_name = 'formule')),
  ('0046_espace_abonnees',         exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'acces_appli')),
  ('0047_menus_semaine',           to_regclass('public.menus_semaine') is not null),
  ('0048_bilan_rouvert',           exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'bilans' and column_name = 'rouvert_le')),
  ('0049_connecteur_claude',       to_regclass('public.oauth_clients') is not null),
  ('0050_lien_coach',              to_regclass('public.themes_mois') is not null),
  ('0051_themes_automatiques',     exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'themes_mois' and column_name = 'auto'))
) as t(fichier, fait)
order by fichier;
