-- Carte coach de référence (décision de Dorian du 07/12/2026, 13h41) : une seule carte par coach, enregistrée et réutilisée
create table if not exists public.arena_cartes_coachs (
  personne_id uuid primary key references public.personnes(id) on delete cascade,
  fonction text check (length(fonction) <= 40),
  depuis integer check (depuis between 1950 and 2100),
  cases jsonb not null default '[]'::jsonb check (jsonb_typeof(cases) = 'array'),
  roles text check (length(roles) <= 140),
  niveau text,
  sexe text check (sexe in ('F', 'M')),
  palier text,
  photo_path text,
  zoom numeric, dx numeric, dy numeric,
  fond text,
  maj_le timestamptz not null default now(),
  maj_par uuid default auth.uid()
);
alter table public.arena_cartes_coachs enable row level security;
drop policy if exists acc_lire on public.arena_cartes_coachs;
create policy acc_lire on public.arena_cartes_coachs for select to authenticated using (prive.est_staff() or prive.est_adherent());
drop policy if exists acc_gerer on public.arena_cartes_coachs;
create policy acc_gerer on public.arena_cartes_coachs for all to authenticated using (prive.est_staff()) with check (prive.est_staff());
grant select, insert, update, delete on public.arena_cartes_coachs to authenticated;
