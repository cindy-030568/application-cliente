-- =====================================================================
-- Fidélité des abonnées (étape 6).
--
-- - PAUSE d'un mois (abonnement au mois) : elle commence à la fin de la
--   période déjà payée. Pendant la pause, l'espace est fermé mais tout est
--   gardé (journal, favoris, courses…) ; l'abonnement reprend tout seul.
--   Une pause par an au plus. Tenu à jour par le serveur (Stripe), jamais
--   par l'abonnée elle-même.
-- - ARRÊT en 3 clics dans l'appli : ce qu'elle a choisi (arrêt, pause,
--   passage à l'année) et sa raison facultative sont gardés pour la coach.
-- - MON BILAN DU MOIS (abonnées seulement) : préparé le 1er du mois par le
--   serveur. Privé : la coach n'y a pas accès. L'abonnée choisit seulement
--   son objectif du mois suivant (et le bilan est marqué « vu »).
--
-- Ce fichier peut être relancé sans risque.
-- =====================================================================

alter table public.clientes
  add column if not exists abonnement_pause_des date,
  add column if not exists abonnement_pause_jusqu_au date,
  add column if not exists derniere_pause_le date;

-- Une abonnée en pause n'a plus accès à son espace (tout ce qui passe par acces_appli()).
create or replace function public.est_abonnee_active()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.clientes
     where id = (select auth.uid()) and formule = 'abonnement' and statut = 'active'
       and not (
         abonnement_pause_jusqu_au is not null
         and (now() at time zone 'Europe/Paris')::date < abonnement_pause_jusqu_au
         and (now() at time zone 'Europe/Paris')::date >= coalesce(abonnement_pause_des, '-infinity'::date)
       )
  );
$$;
revoke execute on function public.est_abonnee_active() from public, anon;
grant execute on function public.est_abonnee_active() to authenticated;

-- ---------- Arrêts, pauses, passages à l'année (pour la coach) ----------
create table if not exists public.arrets_abonnement (
  id          uuid primary key default gen_random_uuid(),
  cliente_id  uuid not null references public.clientes (id) on delete cascade,
  -- ce qu'elle a choisi sur l'écran « Arrêter mon abonnement »
  issue       text not null check (issue in ('arret', 'pause', 'annuel')),
  raison      text check (raison in ('prix', 'temps', 'peu_utilise', 'contenu', 'coaching', 'pause_vie', 'autre')),
  commentaire text check (length(commentaire) <= 500),
  cree_le     timestamptz not null default now(),
  -- elle est revenue sur sa décision (« Je reste finalement »)
  annule_le   timestamptz
);
create index if not exists arrets_abonnement_cliente_idx on public.arrets_abonnement (cliente_id, cree_le desc);
alter table public.arrets_abonnement enable row level security;
revoke all on public.arrets_abonnement from anon;
-- Écrit par le serveur seulement ; la coach le lit.
drop policy if exists arrets_lecture_coach on public.arrets_abonnement;
create policy arrets_lecture_coach on public.arrets_abonnement for select to authenticated using ((select public.est_coach()));

-- ---------- Mon bilan du mois (abonnées) ----------
create table if not exists public.bilans_mois (
  cliente_id  uuid not null references public.clientes (id) on delete cascade,
  mois        date not null check (extract(day from mois) = 1),
  -- moyennes et totaux du mois et du mois d'avant (jamais le poids)
  donnees     jsonb not null default '{}'::jsonb,
  mot         text check (length(mot) <= 600),
  objectif    text check (length(objectif) <= 160),
  objectif_le timestamptz,
  vu_le       timestamptz,
  notifie_le  timestamptz,
  cree_le     timestamptz not null default now(),
  primary key (cliente_id, mois)
);
alter table public.bilans_mois enable row level security;
revoke all on public.bilans_mois from anon;
revoke insert, update, delete on public.bilans_mois from authenticated;
grant select on public.bilans_mois to authenticated;
-- Seules colonnes qu'elle peut changer : son objectif et « vu ».
grant update (objectif, objectif_le, vu_le) on public.bilans_mois to authenticated;
drop policy if exists bilans_mois_lecture on public.bilans_mois;
create policy bilans_mois_lecture on public.bilans_mois for select to authenticated
  using (cliente_id = (select auth.uid()) and (select public.est_abonnee_active()));
drop policy if exists bilans_mois_objectif on public.bilans_mois;
create policy bilans_mois_objectif on public.bilans_mois for update to authenticated
  using (cliente_id = (select auth.uid()) and (select public.est_abonnee_active()))
  with check (cliente_id = (select auth.uid()) and (select public.est_abonnee_active()));

-- ---------- Liste des abonnées pour la coach : pause et arrêt en plus ----------
drop function if exists public.liste_abonnees();
create function public.liste_abonnees()
returns table (
  id uuid, prenom text, nom text, email text, statut text, depuis date, ferme_le date,
  abonnement_statut text, abonnement_formule text, abonnement_fin_periode date, abonnement_resilie boolean,
  pause_des date, pause_jusqu_au date, arret_raison text, arret_commentaire text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, p.prenom, p.nom, p.email, c.statut::text, c.date_debut, c.ferme_le,
         c.abonnement_statut, c.abonnement_formule, c.abonnement_fin_periode, c.abonnement_resilie,
         c.abonnement_pause_des, c.abonnement_pause_jusqu_au,
         a.raison, a.commentaire
  from public.clientes c
  join public.profils p on p.id = c.id
  left join lateral (
    select raison, commentaire from public.arrets_abonnement x
     where x.cliente_id = c.id and x.issue = 'arret' and x.annule_le is null
     order by x.cree_le desc limit 1
  ) a on c.abonnement_resilie or c.statut = 'fermee'
  where c.formule = 'abonnement' and public.est_coach()
  order by c.statut::text = 'fermee', p.prenom, p.nom;
$$;
revoke execute on function public.liste_abonnees() from public, anon;
grant execute on function public.liste_abonnees() to authenticated;
