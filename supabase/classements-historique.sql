-- Évolution des classements FFT (demande de Dorian du 17/12/2026) : chaque changement de classement est noté
-- (ancien → nouveau, montée / descente / premier classement, date, qui), quelle que soit son origine :
-- mise à jour ADOC, import des classements FFT ou correction à la main.
-- Visible dans Gestion › Adhérents › Niveaux des joueurs › Évolution des classements (accès « Niveaux des joueurs »).
-- Les familles ne voient rien. À appliquer APRÈS supabase/acces.sql et supabase/profil-joueur.sql.

create table if not exists public.classements_historique (
  id uuid primary key default gen_random_uuid(),
  personne_id uuid not null references public.personnes(id) on delete cascade,
  ancien text,
  nouveau text not null,
  sens text not null check (sens = any (array['montee', 'descente', 'premier'])),
  par text,
  le timestamptz not null default now()
);
create index if not exists classements_historique_le on public.classements_historique (le desc);
create index if not exists classements_historique_personne on public.classements_historique (personne_id, le desc);
alter table public.classements_historique enable row level security;
revoke all on public.classements_historique from anon, authenticated;

-- Rang d'un classement FFT (plus grand = meilleur), même échelle que l'écran (ECHELLE_FFT dans gestion/admin.js)
create or replace function prive.fft_rang(c text) returns numeric
language sql immutable set search_path = '' as $$
  select case
    when c is null or c = '' then null
    when c ~ '^(N°|T)' then 1000 - coalesce(nullif(regexp_replace(c, '\D', '', 'g'), '')::numeric, 999) / 1000
    else array_position(array['NC', '40', '30/5', '30/4', '30/3', '30/2', '30/1', '30', '15/5', '15/4', '15/3', '15/2', '15/1', '15',
                              '5/6', '4/6', '3/6', '2/6', '1/6', '0', '-2/6', '-4/6', '-15', '-30'], c) - 1 end;
$$;

-- Note automatique à chaque changement du classement d'une fiche
create or replace function prive.classement_noter() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a numeric := prive.fft_rang(old.classement_fft); n numeric := prive.fft_rang(new.classement_fft);
begin
  if new.classement_fft is null or new.classement_fft is not distinct from old.classement_fft then return new; end if;
  insert into public.classements_historique (personne_id, ancien, nouveau, sens, par)
  values (new.id, old.classement_fft, new.classement_fft,
          case when old.classement_fft is null then 'premier' when a is not null and n is not null and n < a then 'descente' else 'montee' end,
          case when auth.uid() is not null then prive.nom_compte(auth.uid()) end);
  return new;
end $$;
drop trigger if exists classement_noter on public.personnes;
create trigger classement_noter after update of classement_fft on public.personnes
  for each row execute function prive.classement_noter();

-- Lecture pour l'écran : changements depuis une date (accès « Niveaux des joueurs », direction toujours)
create or replace function public.classements_evolution(p_depuis timestamptz default null)
returns table (id uuid, personne_id uuid, prenom text, nom text, date_naissance date, ancien text, nouveau text, sens text, par text, le timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not prive.a_acces(auth.uid(), 'niveaux') then raise exception 'non autorisé'; end if;
  return query
    select h.id, p.id, p.prenom, p.nom, p.date_naissance, h.ancien, h.nouveau, h.sens, h.par, h.le
    from public.classements_historique h join public.personnes p on p.id = h.personne_id
    where p_depuis is null or h.le >= p_depuis
    order by h.le desc, p.nom, p.prenom
    limit 2000;
end $$;
revoke all on function public.classements_evolution(timestamptz) from public, anon;
grant execute on function public.classements_evolution(timestamptz) to authenticated;
revoke all on function prive.classement_noter() from public, anon, authenticated;
