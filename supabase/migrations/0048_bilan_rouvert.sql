-- =====================================================================
-- Rouvrir un bilan envoyé : la coach le rouvre (avec un mot facultatif),
-- la cliente le complète et le renvoie ; il revient alors « à traiter ».
--
-- - rouvert_le / rouvert_mot : posés par la coach seulement.
-- - complete_le : posé automatiquement quand la cliente enregistre son bilan rouvert.
-- =====================================================================

alter table public.bilans
  add column if not exists rouvert_le  timestamptz,
  add column if not exists rouvert_mot text check (rouvert_mot is null or length(rouvert_mot) <= 500),
  add column if not exists complete_le timestamptz;

create or replace function public.bilan_modifie()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.modifie_le = now();
  new.envoye_le = old.envoye_le;
  new.cliente_id = old.cliente_id;
  new.saisi_par = old.saisi_par;
  -- Seule la coach rouvre un bilan ; quand la cliente l'enregistre ensuite, il est « complété ».
  if not public.est_coach() then
    new.rouvert_le = old.rouvert_le;
    new.rouvert_mot = old.rouvert_mot;
    new.complete_le = case when old.rouvert_le is not null and old.complete_le is null then now() else old.complete_le end;
  end if;
  return new;
end;
$$;

-- À la création, une cliente ne peut pas poser ces repères elle-même.
create or replace function public.bilan_cree()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.est_coach() then
    new.rouvert_le = null;
    new.rouvert_mot = null;
    new.complete_le = null;
  end if;
  return new;
end;
$$;
drop trigger if exists bilans_cree on public.bilans;
create trigger bilans_cree before insert on public.bilans
  for each row execute function public.bilan_cree();
