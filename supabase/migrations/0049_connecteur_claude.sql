-- =====================================================================
-- Connecteur Claude (lecture seule, données pseudonymisées).
--
-- - Chaque cliente a un code (ex. « C7F3A2 ») : Claude ne voit que ce code,
--   jamais le nom, l'email, le téléphone ni les photos. La correspondance
--   code ↔ prénom n'est affichée que dans le dashboard de la coach.
-- - Connexion de Claude par OAuth (la coach se connecte et autorise) :
--   clients enregistrés, codes d'autorisation et jetons d'accès. Ces trois
--   tables ne sont lisibles par PERSONNE depuis l'appli (aucune règle RLS) :
--   seul le serveur, avec la clé secrète, y accède. Seules des empreintes
--   (SHA-256) des codes et des jetons sont gardées, jamais les jetons eux-mêmes.
-- =====================================================================

alter table public.clientes
  add column if not exists code_anonyme text unique default ('C' || upper(substr(md5(gen_random_uuid()::text), 1, 6)));
update public.clientes set code_anonyme = 'C' || upper(substr(md5(gen_random_uuid()::text), 1, 6)) where code_anonyme is null;

create table if not exists public.oauth_clients (
  id            text primary key,
  nom           text not null default 'Claude' check (length(nom) <= 100),
  redirect_uris text[] not null check (cardinality(redirect_uris) between 1 and 5),
  cree_le       timestamptz not null default now()
);

create table if not exists public.oauth_codes (
  code_hash      text primary key,
  client_id      text not null references public.oauth_clients (id) on delete cascade,
  coach_id       uuid not null references public.profils (id) on delete cascade,
  redirect_uri   text not null,
  code_challenge text not null,
  expire_le      timestamptz not null,
  utilise_le     timestamptz
);

create table if not exists public.oauth_jetons (
  id                  uuid primary key default gen_random_uuid(),
  client_id           text not null references public.oauth_clients (id) on delete cascade,
  coach_id            uuid not null references public.profils (id) on delete cascade,
  acces_hash          text not null unique,
  acces_expire_le     timestamptz not null,
  rafraichir_hash     text unique,
  rafraichir_expire_le timestamptz,
  cree_le             timestamptz not null default now(),
  dernier_usage       timestamptz,
  revoque_le          timestamptz
);
create index if not exists oauth_jetons_coach_idx on public.oauth_jetons (coach_id, cree_le desc);

alter table public.oauth_clients enable row level security;
alter table public.oauth_codes enable row level security;
alter table public.oauth_jetons enable row level security;
revoke all on public.oauth_clients, public.oauth_codes, public.oauth_jetons from anon, authenticated;
-- Aucune règle RLS : rien n'est lisible ni modifiable depuis l'appli, seulement par le serveur (clé secrète).
