-- =====================================================================
-- Étape 5 : le lien avec la coach (abonnées ET clientes coachées).
--
-- - Thème du mois : le mot de la coach, un audio facultatif (une de ses
--   ressources), une action par semaine à cocher, des liens vers des fiches
--   et des recettes. Les actions cochées sont privées (la coach ne les voit pas).
-- - Visio mensuelle : date, lien, puis le replay (vidéo YouTube non répertoriée).
-- - « Ma question à Cindy » : une question par mois et par personne. La coach
--   répond ; les réponses publiées sont visibles par toutes, SANS l'autrice
--   (lues par une fonction qui ne renvoie jamais qui a posé la question).
-- Lecture : coach, ou personne ayant accès à l'appli (acces_appli : coachée
-- non fermée ou abonnée active).
-- =====================================================================

-- ---------- Thème du mois ----------
create table if not exists public.themes_mois (
  id            uuid primary key default gen_random_uuid(),
  mois          date not null unique check (extract(day from mois) = 1),
  titre         text not null check (length(trim(titre)) between 1 and 100),
  intro         text not null default '' check (length(intro) <= 4000),
  actions       text[] not null default '{}' check (cardinality(actions) <= 5),
  audio_id      uuid references public.ressources (id) on delete set null,
  ressource_ids uuid[] not null default '{}' check (cardinality(ressource_ids) <= 8),
  recette_ids   uuid[] not null default '{}' check (cardinality(recette_ids) <= 8),
  publie        boolean not null default false,
  created_at    timestamptz not null default now(),
  maj_le        timestamptz not null default now()
);
alter table public.themes_mois enable row level security;
revoke all on public.themes_mois from anon;
drop policy if exists themes_lecture on public.themes_mois;
create policy themes_lecture on public.themes_mois for select to authenticated
  using ((select public.est_coach()) or (publie and (select public.acces_appli())));
drop policy if exists themes_coach on public.themes_mois;
create policy themes_coach on public.themes_mois for all to authenticated
  using ((select public.est_coach())) with check ((select public.est_coach()));

-- Actions du thème cochées par chacune (privées : ni la coach ni les autres ne les voient).
create table if not exists public.themes_actions_faites (
  cliente_id uuid not null default auth.uid() references public.clientes (id) on delete cascade,
  theme_id   uuid not null references public.themes_mois (id) on delete cascade,
  action     smallint not null check (action between 0 and 4),
  fait_le    timestamptz not null default now(),
  primary key (cliente_id, theme_id, action)
);
alter table public.themes_actions_faites enable row level security;
revoke all on public.themes_actions_faites from anon;
drop policy if exists themes_actions_lecture on public.themes_actions_faites;
create policy themes_actions_lecture on public.themes_actions_faites for select to authenticated
  using (cliente_id = (select auth.uid()));
drop policy if exists themes_actions_ajout on public.themes_actions_faites;
create policy themes_actions_ajout on public.themes_actions_faites for insert to authenticated
  with check (
    cliente_id = (select auth.uid()) and (select public.acces_appli()) and not (select public.est_coach())
    and exists (select 1 from public.themes_mois t where t.id = theme_id and t.publie)
  );
drop policy if exists themes_actions_suppr on public.themes_actions_faites;
create policy themes_actions_suppr on public.themes_actions_faites for delete to authenticated
  using (cliente_id = (select auth.uid()));

-- ---------- Visios ----------
create table if not exists public.visios (
  id               uuid primary key default gen_random_uuid(),
  debut            timestamptz not null,
  duree_minutes    smallint not null default 60 check (duree_minutes between 10 and 240),
  titre            text not null check (length(trim(titre)) between 1 and 120),
  description      text not null default '' check (length(description) <= 2000),
  lien             text check (lien is null or lien like 'https://%'),
  replay_youtube   text check (replay_youtube is null or replay_youtube ~ '^[A-Za-z0-9_-]{11}$'),
  publie           boolean not null default false,
  rappel_veille_le timestamptz,
  rappel_heure_le  timestamptz,
  created_at       timestamptz not null default now()
);
create index if not exists visios_debut_idx on public.visios (debut desc);
alter table public.visios enable row level security;
revoke all on public.visios from anon;
drop policy if exists visios_lecture on public.visios;
create policy visios_lecture on public.visios for select to authenticated
  using ((select public.est_coach()) or (publie and (select public.acces_appli())));
drop policy if exists visios_coach on public.visios;
create policy visios_coach on public.visios for all to authenticated
  using ((select public.est_coach())) with check ((select public.est_coach()));

-- ---------- Ma question à Cindy ----------
create table if not exists public.questions_cindy (
  id         uuid primary key default gen_random_uuid(),
  cliente_id uuid not null default auth.uid() references public.clientes (id) on delete cascade,
  mois       date not null default (date_trunc('month', (now() at time zone 'Europe/Paris'))::date),
  question   text not null check (length(trim(question)) between 5 and 1000),
  reponse    text check (reponse is null or length(reponse) <= 5000),
  statut     text not null default 'en_attente' check (statut in ('en_attente', 'publiee', 'visio', 'privee')),
  repondu_le timestamptz,
  vu_le      timestamptz,
  created_at timestamptz not null default now(),
  unique (cliente_id, mois)
);
alter table public.questions_cindy enable row level security;
revoke all on public.questions_cindy from anon;
-- Chacune voit ses propres questions ; la coach voit tout (pour répondre).
drop policy if exists questions_lecture on public.questions_cindy;
create policy questions_lecture on public.questions_cindy for select to authenticated
  using (cliente_id = (select auth.uid()) or (select public.est_coach()));
-- Une question par mois, pour le mois en cours seulement.
drop policy if exists questions_ajout on public.questions_cindy;
create policy questions_ajout on public.questions_cindy for insert to authenticated
  with check (
    cliente_id = (select auth.uid()) and (select public.acces_appli()) and not (select public.est_coach())
    and mois = date_trunc('month', (now() at time zone 'Europe/Paris'))::date
    and statut = 'en_attente' and reponse is null and repondu_le is null
  );
-- Elle peut retirer sa question tant que la coach n'y a pas répondu.
drop policy if exists questions_suppr on public.questions_cindy;
create policy questions_suppr on public.questions_cindy for delete to authenticated
  using ((cliente_id = (select auth.uid()) and statut = 'en_attente') or (select public.est_coach()));
drop policy if exists questions_coach on public.questions_cindy;
create policy questions_coach on public.questions_cindy for update to authenticated
  using ((select public.est_coach())) with check ((select public.est_coach()));

-- Elle signale qu'elle a lu la réponse à sa question.
create or replace function public.marquer_reponse_vue(p_question uuid)
returns void language sql security definer set search_path = '' as $$
  update public.questions_cindy set vu_le = now()
  where id = p_question and cliente_id = (select auth.uid()) and vu_le is null and reponse is not null;
$$;
revoke execute on function public.marquer_reponse_vue(uuid) from public, anon;
grant execute on function public.marquer_reponse_vue(uuid) to authenticated;

-- Les questions publiées (avec la réponse de la coach), SANS jamais dire qui les a posées.
create or replace function public.questions_publiees(p_limite integer default 30)
returns table (id uuid, mois date, question text, reponse text, repondu_le timestamptz)
language sql stable security definer set search_path = '' as $$
  select q.id, q.mois, q.question, q.reponse, q.repondu_le
  from public.questions_cindy q
  where q.statut = 'publiee' and q.reponse is not null
    and (public.est_coach() or public.acces_appli())
  order by q.repondu_le desc
  limit least(greatest(coalesce(p_limite, 30), 1), 100);
$$;
revoke execute on function public.questions_publiees(integer) from public, anon;
grant execute on function public.questions_publiees(integer) to authenticated;
