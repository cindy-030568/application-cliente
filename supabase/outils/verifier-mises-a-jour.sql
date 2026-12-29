-- Vérifier quelles mises à jour sont déjà faites dans Supabase.
-- À coller dans SQL Editor, puis « Run ». Ne modifie rien : ça ne fait que regarder.
-- Reprends à la PREMIÈRE ligne « ❌ à faire », puis fais toutes les suivantes dans l'ordre.
with reperes(fichier, sorte, tbl, col) as (values
  ('0001_socle',                    'table',    'clientes',             null),
  ('0002_plans_ressources',         'table',    'plans',                null),
  ('0003_bilans',                   'colonne',  'reglages',             'fenetre_bilan_jours'),
  ('0004_videos',                   'table',    'videos',               null),
  ('0005_trame_bilan',              'colonne',  'champs_mesure',        'section'),
  ('0006_aliments_recettes',        'table',    'aliments',             null),
  ('0007_liste_courses',            'table',    'courses',              null),
  ('0008_rappels',                  'colonne',  'reglages',             'rappels_actifs'),
  ('0009_communaute',               'table',    'membres_communaute',   null),
  ('0010_formule_paiement_sport',   'table',    'paiements_clientes',   null),
  ('0011_paiement_cote_cliente',    'colonne',  'paiements_clientes',   'premier_montant'),
  ('0012_notifications_coach',      'colonne',  'reglages',             'notif_coach_email'),
  ('0013_journal_quotidien',        'table',    'journal_quotidien',    null),
  ('0014_annonces_rappel_journal',  'table',    'annonces',             null),
  ('0015_plan_alimentaire',         'table',    'besoins_clientes',     null),
  ('0016_programme_sportif',        'table',    'programmes_sportifs',  null),
  ('0017_revenus',                  'table',    'revenus_divers',       null),
  ('0018_renouvellement_programme', 'colonne',  'programmes_sportifs',  'renouveler_le'),
  ('0019_seances_faites',           'table',    'seances_faites',       null),
  ('0020_programmes_planifies',     'colonne',  'programmes_sportifs',  'debut_le'),
  ('0021_charges_series',           'table',    'charges_series',       null),
  ('0022_besoins_objectif',         'colonne',  'besoins_clientes',     'kcal_actuelles'),
  ('0023_messages_cliente',         'table',    'messages_cliente',     null),
  ('0024_notifications_coach_tout', 'colonne',  'reglages',             'notif_coach_journal'),
  ('0025_tache_du_matin',           'table',    'taches_du_matin',      null),
  ('0026_demandes_inscription',     'table',    'demandes_inscription', null),
  ('0027_contrat',                  'table',    'acceptations_contrat', null),
  ('0028_brouillon_claude',         'colonne',  'reglages',             'brouillon_claude'),
  ('0029_contrat_variables',        'colonne',  'acceptations_contrat', 'adresse'),
  ('0030_seances_hors_connexion',   'colonne',  'seances_faites',       'ref_locale'),
  ('0031_questionnaire_arrivee',    'table',    'questions_arrivee',    null),
  ('0032_questionnaire_precoaching','colonne',  'questions_arrivee',    'cible'),
  ('0033_recap_semaine',            'colonne',  'clientes',             'recap_notif'),
  ('0034_cycle',                    'colonne',  'clientes',             'suivi_cycle'),
  ('0035_complements',              'table',    'complements',          null),
  ('0036_planning_repas',           'table',    'planning_repas',       null),
  ('0037_ressources_fiches',        'colonne',  'ressources',           'contenu'),
  ('0038_bilan_fin',                'table',    'demandes_suite',       null),
  ('0039_avis_parrainage',          'table',    'avis',                 null),
  ('0040_seances_express',          'table',    'seances_express',      null),
  ('0041_seances_express_depart',   'table',    'seances_express',      null),
  ('0042_defis',                    'table',    'defis',                null),
  ('0043_ressources_audio_favoris', 'table',    'ressources_favoris',   null),
  ('0044_acces_a_vie_coachees',     'fonction', 'defi_pour_moi',        null),
  ('0045_abonnees',                 'colonne',  'clientes',             'formule'),
  ('0046_espace_abonnees',          'fonction', 'acces_appli',          null),
  ('0047_menus_semaine',            'table',    'menus_semaine',        null),
  ('0048_bilan_rouvert',            'colonne',  'bilans',               'rouvert_le'),
  ('0049_connecteur_claude',        'table',    'oauth_clients',        null),
  ('0050_lien_coach',               'table',    'themes_mois',          null),
  ('0051_themes_automatiques',      'colonne',  'themes_mois',          'auto'),
  ('0052_fidelite',                 'table',    'bilans_mois',          null),
  ('0053_tour_de_hanches',          'fesses',   null,                   null),
  ('0054_reponse_avis',             'colonne',  'avis',                 'reponse'),
  ('0055_annonces_abonnees',        'colonne',  'annonces',             'audience'),
  ('0056_journal_fige_fin_suivi',   'fonction', 'journal_ecriture_ouverte', null),
  ('0057_questionnaire_fin',        'table',    'questions_fin',        null),
  ('0058_reponses_journal',         'table',    'reponses_journal',     null)
)
select fichier,
  case when (case sorte
    when 'table'    then exists (select 1 from information_schema.tables  where table_schema = 'public' and table_name = tbl)
    when 'colonne'  then exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = tbl and column_name = col)
    when 'fesses'   then exists (select 1 from public.champs_mesure where libelle = 'Tour de fesses')
    else                 exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = tbl)
  end) then '✅ faite' else '❌ à faire' end as etat
from reperes
order by fichier;
