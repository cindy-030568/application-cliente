-- =====================================================================
-- 0057 : questionnaire de fin de coaching.
-- Facultatif, proposé aux clientes coachées 10 jours avant leur date de fin
-- (ou dès que le suivi est « terminé »), jusqu'à la fermeture de l'accès.
-- Questions modifiables par la coach (Réglages), toutes facultatives par défaut.
-- Réponses signées (la coach sait qui a répondu), une seule fois par cliente,
-- visibles par la cliente et la coach seulement. Relançable sans erreur.
-- =====================================================================

alter table public.reglages
  add column if not exists questionnaire_fin_actif boolean not null default true,
  add column if not exists questionnaire_fin_intro text check (length(questionnaire_fin_intro) <= 5000);

create table if not exists public.questions_fin (
  id          uuid primary key default gen_random_uuid(),
  ordre       integer not null default 0,
  section     text not null default '' check (length(section) <= 80),
  libelle     text not null check (length(libelle) between 1 and 300),
  aide        text check (length(aide) <= 500),
  type        text not null check (type in ('texte', 'texte_long', 'choix', 'choix_multiple')),
  options     text[] not null default '{}' check (cardinality(options) <= 40),
  obligatoire boolean not null default false,
  actif       boolean not null default true,
  -- « sport » : posée seulement aux clientes avec suivi sportif.
  condition   text check (condition in ('sport')),
  created_at  timestamptz not null default now()
);
alter table public.questions_fin enable row level security;
revoke all on public.questions_fin from anon;
drop policy if exists questions_fin_lecture on public.questions_fin;
create policy questions_fin_lecture on public.questions_fin for select to authenticated
  using ((select public.est_coach()) or (actif and (select public.acces_ouvert())));
drop policy if exists questions_fin_coach on public.questions_fin;
create policy questions_fin_coach on public.questions_fin for all to authenticated
  using ((select public.est_coach())) with check ((select public.est_coach()));

create table if not exists public.reponses_fin (
  cliente_id uuid primary key references public.clientes (id) on delete cascade,
  -- [{ "question": "…", "reponse": "…" ou [ "…", "…" ] }] : la question est recopiée telle qu'elle a été posée.
  reponses   jsonb not null check (jsonb_typeof(reponses) = 'array' and length(reponses::text) <= 60000),
  envoye_le  timestamptz not null default now(),
  -- Lu par la coach (la ligne « Questionnaire de fin reçu » quitte alors son tableau de bord).
  lu_le      timestamptz
);
alter table public.reponses_fin enable row level security;
revoke all on public.reponses_fin from anon;
drop policy if exists reponses_fin_lecture on public.reponses_fin;
create policy reponses_fin_lecture on public.reponses_fin for select to authenticated
  using ((select public.est_coach()) or (cliente_id = (select auth.uid()) and (select public.acces_ouvert())));
drop policy if exists reponses_fin_coach_lu on public.reponses_fin;
create policy reponses_fin_coach_lu on public.reponses_fin for update to authenticated
  using ((select public.est_coach())) with check ((select public.est_coach()));
drop policy if exists reponses_fin_coach_suppr on public.reponses_fin;
create policy reponses_fin_coach_suppr on public.reponses_fin for delete to authenticated
  using ((select public.est_coach()));
-- Pas d'écriture directe par la cliente : uniquement par envoyer_questionnaire_fin.

-- Le questionnaire de fin est-il proposé à la cliente connectée (qu'elle l'ait rempli ou non) ?
create or replace function public.questionnaire_fin_ouvert()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select r.questionnaire_fin_actif from public.reglages r limit 1), true)
     and exists (select 1 from public.questions_fin q where q.actif)
     and exists (
       select 1 from public.clientes c
       where c.id = (select auth.uid())
         and c.formule = 'coaching'
         and (c.statut = 'terminee'
              or (c.statut = 'active' and c.date_fin is not null and c.date_fin <= (now() at time zone 'Europe/Paris')::date + 10))
     );
$$;

-- Envoi (une seule fois) : renvoie vrai si les réponses sont enregistrées, faux si elle avait déjà répondu.
create or replace function public.envoyer_questionnaire_fin(p_reponses jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not public.questionnaire_fin_ouvert() then
    raise exception 'questionnaire de fin pas encore proposé' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(p_reponses) is distinct from 'array' or jsonb_array_length(p_reponses) > 100 then
    raise exception 'réponses invalides' using errcode = 'check_violation';
  end if;
  insert into public.reponses_fin (cliente_id, reponses) values ((select auth.uid()), p_reponses)
  on conflict (cliente_id) do nothing;
  return found;
end;
$$;

revoke execute on function public.questionnaire_fin_ouvert(), public.envoyer_questionnaire_fin(jsonb) from public, anon;
grant execute on function public.questionnaire_fin_ouvert(), public.envoyer_questionnaire_fin(jsonb) to authenticated;

-- Questions de départ (seulement si la liste est vide : la coach les modifie ensuite dans Réglages).
insert into public.questions_fin (ordre, section, libelle, type, options, condition)
select v.ordre, v.section, v.libelle, v.type, v.options, v.condition
from (values
  (10,  'Tes résultats',           'Es-tu contente de tes résultats ?',                           'choix',          array['Très contente', 'Plutôt contente', 'Mitigée', 'Pas vraiment'], null::text),
  (20,  'Tes résultats',           'Qu’est-ce qui a le plus changé pour toi ?',                   'texte_long',     '{}'::text[], null),
  (30,  'Comment tu t’es sentie',  'Pendant l’accompagnement, tu t’es sentie…',                   'choix_multiple', array['Motivée', 'Soutenue', 'Écoutée', 'En confiance', 'Parfois perdue', 'Parfois sous pression', 'Débordée'], null),
  (40,  'Comment tu t’es sentie',  'Raconte-moi avec tes mots',                                    'texte_long',     '{}'::text[], null),
  (50,  'Ma présence',             'Tu m’as trouvée…',                                             'choix',          array['Trop présente', 'Juste comme il faut', 'Pas assez présente'], null),
  (60,  'Ma présence',             'Le rythme des bilans, c’était…',                               'choix',          array['Trop souvent', 'Bien comme ça', 'Pas assez souvent'], null),
  (70,  'L’accompagnement',        'Ce que tu as le plus aimé',                                    'choix_multiple', array['Le plan alimentaire', 'Les recettes', 'Le programme sport', 'Les séances express', 'Le journal', 'Les bilans', 'La communauté', 'Les ressources'], null),
  (80,  'L’accompagnement',        'Qu’est-ce qui a été le plus difficile pour toi ?',             'texte_long',     '{}'::text[], null),
  (90,  'Pour m’améliorer',        'Si tu pouvais changer une chose, ce serait…',                  'texte_long',     '{}'::text[], null),
  (100, 'Pour m’améliorer',        'Me recommanderais-tu à une amie ?',                            'choix',          array['Oui, sans hésiter', 'Probablement', 'Je ne sais pas', 'Non'], null),
  (110, 'Pour m’améliorer',        'Un dernier mot pour moi ?',                                    'texte_long',     '{}'::text[], null)
) as v(ordre, section, libelle, type, options, condition)
where not exists (select 1 from public.questions_fin);
