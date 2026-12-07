-- Cartes joueurs : commandes (décisions de Dorian du 07/12/2026)
-- La famille envoie sa carte personnalisée au club sous forme de commande. Le club l'imprime (planches A4),
-- puis la valide : la photo et la personnalisation sont alors supprimées (photos éphémères).
-- Sans commande, une personnalisation est effacée au bout de 24 h.

create table if not exists public.arena_cartes_commandes (
  id uuid primary key default gen_random_uuid(),
  personne_id uuid not null references public.personnes(id) on delete cascade,
  -- cartes commandées, avec leurs réglages figés : [{carte, titre, photo_path, zoom, dx, dy, fond, cases}]
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 20),
  affiche text check (affiche in ('A4', 'A3')),
  note text check (length(note) <= 300),
  statut text not null default 'nouvelle' check (statut in ('nouvelle', 'imprimee', 'remise', 'annulee')),
  cree_par uuid default auth.uid(),
  created_at timestamptz not null default now(),
  traitee_le timestamptz,
  traitee_par uuid
);
create index if not exists arena_cartes_commandes_statut on public.arena_cartes_commandes (statut, created_at);
alter table public.arena_cartes_commandes enable row level security;
drop policy if exists cmd_lire on public.arena_cartes_commandes;
create policy cmd_lire on public.arena_cartes_commandes for select to authenticated
  using (prive.est_staff() or personne_id in (select prive.mes_personnes()));
drop policy if exists cmd_creer on public.arena_cartes_commandes;
create policy cmd_creer on public.arena_cartes_commandes for insert to authenticated
  with check (statut = 'nouvelle' and (prive.est_staff() or personne_id in (select prive.mes_personnes())));
drop policy if exists cmd_gerer on public.arena_cartes_commandes;
create policy cmd_gerer on public.arena_cartes_commandes for update to authenticated
  using (prive.est_staff()) with check (prive.est_staff());
drop policy if exists cmd_effacer on public.arena_cartes_commandes;
create policy cmd_effacer on public.arena_cartes_commandes for delete to authenticated using (prive.est_staff());
grant select, insert, update, delete on public.arena_cartes_commandes to authenticated;

-- personnalisations à effacer : plus de 24 h sans commande en cours qui les utilise
create or replace function public.arena_cartes_perimees()
 returns table (personne_id uuid, carte text, photo_path text)
 language sql
 stable security definer
 set search_path to ''
as $function$
  select p.personne_id, p.carte, p.photo_path from public.arena_cartes_perso p
  where p.maj_le < now() - interval '24 hours'
    and (prive.est_staff() or p.personne_id in (select prive.mes_personnes()))
    and not exists (select 1 from public.arena_cartes_commandes c, jsonb_array_elements(c.items) i
                    where c.personne_id = p.personne_id and c.statut = 'nouvelle' and i->>'carte' = p.carte);
$function$;
revoke all on function public.arena_cartes_perimees() from public, anon;
grant execute on function public.arena_cartes_perimees() to authenticated;
