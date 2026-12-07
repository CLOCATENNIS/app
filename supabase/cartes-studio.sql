-- Cartes joueurs, étape 3 (07/12/2026) : studio des familles.
-- La famille personnalise la photo (photo entière ou déjà détourée par ses soins, importée en PNG), le cadrage,
-- le fond et les cases de stats de chaque carte. Palier, chiffres, rangs et titres restent calculés par l'appli.

-- photos des cartes : dossier par joueur, JPEG ou PNG (détourage fait par la famille), 4 Mo max
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cartes', 'cartes', false, 4194304, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;
drop policy if exists cartes_lire on storage.objects;
create policy cartes_lire on storage.objects for select to authenticated
  using (bucket_id = 'cartes' and prive.est_adherent());
drop policy if exists cartes_deposer on storage.objects;
create policy cartes_deposer on storage.objects for insert to authenticated
  with check (bucket_id = 'cartes' and (prive.est_staff() or (storage.foldername(name))[1] in (select x::text from prive.mes_personnes() x)));
drop policy if exists cartes_effacer on storage.objects;
create policy cartes_effacer on storage.objects for delete to authenticated
  using (bucket_id = 'cartes' and (prive.est_staff() or (storage.foldername(name))[1] in (select x::text from prive.mes_personnes() x)));

-- réglages d'une carte : carte = 'palier' ou l'identifiant d'une carte Événement
create table if not exists public.arena_cartes_perso (
  personne_id uuid not null references public.personnes(id) on delete cascade,
  carte text not null check (carte = 'palier' or carte ~ '^[0-9a-f-]{36}$'),
  photo_path text,
  zoom numeric not null default 1 check (zoom between 0.2 and 4),
  dx numeric not null default 0 check (abs(dx) <= 3000),
  dy numeric not null default 0 check (abs(dy) <= 3000),
  fond text not null default '' check (length(fond) <= 30),
  cases text[] not null default array['matchs','victoires','points','pct'] check (cardinality(cases) between 1 and 4),
  accord boolean not null default false,
  maj_le timestamptz not null default now(),
  maj_par uuid default auth.uid(),
  primary key (personne_id, carte)
);
alter table public.arena_cartes_perso enable row level security;
drop policy if exists arena_cartes_perso_lire on public.arena_cartes_perso;
create policy arena_cartes_perso_lire on public.arena_cartes_perso for select to authenticated using (prive.est_adherent() or prive.est_staff());
drop policy if exists arena_cartes_perso_ecrire on public.arena_cartes_perso;
create policy arena_cartes_perso_ecrire on public.arena_cartes_perso for all to authenticated
  using (prive.est_staff() or personne_id in (select prive.mes_personnes()))
  with check (prive.est_staff() or (personne_id in (select prive.mes_personnes()) and (photo_path is null or accord)));
grant select, insert, update, delete on public.arena_cartes_perso to authenticated;
