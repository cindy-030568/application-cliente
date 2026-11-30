-- =====================================================================
-- Thème du mois automatique : le 1er du mois, si la coach n'a rien prévu,
-- l'appli met en place le thème du mois (banque de 12 thèmes, un objectif
-- par semaine). « auto » le distingue d'un thème écrit par la coach ; dès
-- qu'elle le modifie, il devient le sien.
-- Relançable sans erreur.
-- =====================================================================

alter table public.themes_mois add column if not exists auto boolean not null default false;
