-- Pochettes CLOC'ARENA : chaque nouvelle carte attend, fermée, que le joueur l'ouvre dans l'appli (validé par Dorian le 08/12/2026).
-- Suivi par joueur (pas par compte) : ouverte une seule fois pour toute la famille, « Revoir l'ouverture » reste possible à volonté.
-- Les règles d'obtention des cartes ne changent pas : tout vient de prive.arena_tweener_palier_calc.
create table if not exists public.arena_cartes_ouvertes (
  personne_id uuid not null references public.personnes(id) on delete cascade,
  cle text not null check (length(cle) between 3 and 60),   -- 'palier:or' ou l'identifiant d'une carte Événement
  ouverte_le timestamptz not null default now(),
  ouverte_par uuid references auth.users(id) on delete set null,
  primary key (personne_id, cle)
);
create index if not exists arena_cartes_ouvertes_par on public.arena_cartes_ouvertes (ouverte_par);
alter table public.arena_cartes_ouvertes enable row level security;
revoke all on public.arena_cartes_ouvertes from anon, authenticated; -- lecture et écriture uniquement par les fonctions ci-dessous

-- cartes pas encore ouvertes d'un joueur : [{cle, carte, palier, titre}] (carte = 'palier' ou id de l'événement, comme dans l'appli)
create or replace function prive.arena_pochettes_de(p uuid) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare c jsonb; pal text; ordre text[] := array['commune','bronze','argent','or','diamant','legendaire']; r jsonb := '[]'::jsonb;
begin
  if not exists (select 1 from public.personnes where id = p and actif and not demo and arena_id is not null)
     or not exists (select 1 from public.arena_tweener_hist where personne_id = p) then return r; end if;
  c := prive.arena_tweener_palier_calc(p); pal := c->>'palier';
  -- un palier déjà ouvert, ou un meilleur, ne redonne pas de pochette
  if not exists (select 1 from public.arena_cartes_ouvertes o where o.personne_id = p and o.cle like 'palier:%'
                   and array_position(ordre, substr(o.cle, 8)) >= array_position(ordre, pal)) then
    r := r || jsonb_build_object('cle', 'palier:' || pal, 'carte', 'palier', 'palier', pal);
  end if;
  return r || coalesce((select jsonb_agg(jsonb_build_object('cle', e.value->>'id', 'carte', e.value->>'id', 'palier', 'evenement', 'titre', e.value->>'titre'))
    from jsonb_array_elements(c->'evenements') e
    where not exists (select 1 from public.arena_cartes_ouvertes o where o.personne_id = p and o.cle = e.value->>'id')), '[]'::jsonb);
end $$;
revoke all on function prive.arena_pochettes_de(uuid) from public, anon, authenticated;

-- pochettes des joueurs du compte ; la direction peut les voir pour l'aperçu « voir comme une famille »
create or replace function public.arena_pochettes(p_ids uuid[]) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
begin
  if auth.uid() is null then raise exception 'acces refuse'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('personne_id', x.id, 'prenom', x.prenom, 'cartes', x.l) order by x.prenom)
    from (select pe.id, pe.prenom, prive.arena_pochettes_de(pe.id) l from public.personnes pe
          where pe.id in (select unnest(p_ids[1:12])) and (prive.est_direction() or pe.id in (select prive.mes_personnes()))) x
    where jsonb_array_length(x.l) > 0), '[]'::jsonb);
end $$;

create or replace function public.arena_pochette_ouvrir(p uuid, p_cle text) returns boolean
language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null or p is null or not exists (select 1 from prive.mes_personnes() m where m = p) then raise exception 'acces refuse'; end if;
  if not exists (select 1 from jsonb_array_elements(prive.arena_pochettes_de(p)) e where e.value->>'cle' = p_cle) then return false; end if; -- déjà ouverte, ou carte que le joueur n'a pas
  insert into public.arena_cartes_ouvertes (personne_id, cle, ouverte_par) values (p, p_cle, auth.uid()) on conflict do nothing;
  return true;
end $$;
revoke all on function public.arena_pochettes(uuid[]) from public, anon;
revoke all on function public.arena_pochette_ouvrir(uuid, text) from public, anon;
grant execute on function public.arena_pochettes(uuid[]) to authenticated;
grant execute on function public.arena_pochette_ouvrir(uuid, text) to authenticated;
