-- Pochettes : chaque compte relié au joueur a sa propre ouverture (demande de Dorian, 08/12/2026, 12h10).
-- Avant : une seule ouverture par joueur pour toute la famille. À passer après cartes-pochettes.sql.
-- Et les coachs ont aussi leur pochette, avec leur carte de référence (demande de Dorian, 12h12).
delete from public.arena_cartes_ouvertes where ouverte_par is null;
alter table public.arena_cartes_ouvertes alter column ouverte_par set not null;
alter table public.arena_cartes_ouvertes drop constraint if exists arena_cartes_ouvertes_ouverte_par_fkey;
alter table public.arena_cartes_ouvertes add constraint arena_cartes_ouvertes_ouverte_par_fkey foreign key (ouverte_par) references auth.users(id) on delete cascade;
alter table public.arena_cartes_ouvertes drop constraint if exists arena_cartes_ouvertes_pkey;
alter table public.arena_cartes_ouvertes add constraint arena_cartes_ouvertes_pkey primary key (personne_id, ouverte_par, cle);

-- fiche du titulaire d'un compte : celle du compte, sinon (compte du club sans fiche) celle du membre de l'équipe qui porte son nom de coach
create or replace function prive.arena_pochette_soi(uid uuid) returns uuid
language sql stable security definer set search_path to '' as $$
  select coalesce(c.personne_id, (select case when count(*) = 1 then min(e.personne_id::text)::uuid end from public.equipe e
    where e.actif and e.personne_id is not null and nullif(trim(c.nom_coach), '') is not null and lower(trim(e.nom_coach)) = lower(trim(c.nom_coach))))
  from public.comptes c where c.user_id = uid;
$$;
revoke all on function prive.arena_pochette_soi(uuid) from public, anon, authenticated;

-- cartes d'un joueur (ou d'un coach) que CE compte n'a pas encore ouvertes
create or replace function prive.arena_pochettes_de(p uuid, uid uuid) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare c jsonb; pal text; ordre text[] := array['commune','bronze','argent','or','diamant','legendaire']; r jsonb := '[]'::jsonb;
begin
  -- carte coach de référence : seulement quand elle est terminée (avec sa photo), comme pour la vente
  r := coalesce((select jsonb_build_array(jsonb_build_object('cle', 'coach:' || coalesce(k.palier, 'or'), 'carte', 'coach', 'palier', coalesce(k.palier, 'or'), 'titre', 'Carte coach'))
    from public.arena_cartes_coachs k where k.personne_id = p and k.photo_path is not null
      and not exists (select 1 from public.arena_cartes_ouvertes o where o.personne_id = p and o.ouverte_par = uid and o.cle = 'coach:' || coalesce(k.palier, 'or'))), r);
  if not exists (select 1 from public.personnes where id = p and actif and not demo and arena_id is not null)
     or not exists (select 1 from public.arena_tweener_hist where personne_id = p) then return r; end if;
  c := prive.arena_tweener_palier_calc(p); pal := c->>'palier';
  -- un palier déjà ouvert par ce compte, ou un meilleur, ne redonne pas de pochette
  if not exists (select 1 from public.arena_cartes_ouvertes o where o.personne_id = p and o.ouverte_par = uid and o.cle like 'palier:%'
                   and array_position(ordre, substr(o.cle, 8)) >= array_position(ordre, pal)) then
    r := r || jsonb_build_object('cle', 'palier:' || pal, 'carte', 'palier', 'palier', pal);
  end if;
  return r || coalesce((select jsonb_agg(jsonb_build_object('cle', e.value->>'id', 'carte', e.value->>'id', 'palier', 'evenement', 'titre', e.value->>'titre'))
    from jsonb_array_elements(c->'evenements') e
    where not exists (select 1 from public.arena_cartes_ouvertes o where o.personne_id = p and o.ouverte_par = uid and o.cle = e.value->>'id')), '[]'::jsonb);
end $$;
revoke all on function prive.arena_pochettes_de(uuid, uuid) from public, anon, authenticated;

create or replace function public.arena_pochettes(p_ids uuid[]) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare soi uuid;
begin
  if auth.uid() is null then raise exception 'acces refuse'; end if;
  soi := prive.arena_pochette_soi(auth.uid());
  return coalesce((select jsonb_agg(jsonb_build_object('personne_id', x.id, 'prenom', x.prenom, 'moi', x.id = soi, 'cartes', x.l) order by (x.id = soi) desc nulls last, x.prenom)
    from (select pe.id, pe.prenom, prive.arena_pochettes_de(pe.id, auth.uid()) l from public.personnes pe
          where (pe.id in (select unnest(p_ids[1:12])) and (prive.est_direction() or pe.id in (select prive.mes_personnes())))
             or (coalesce(cardinality(p_ids), 0) = 0 and pe.id = soi)) x
    where jsonb_array_length(x.l) > 0), '[]'::jsonb);
end $$;

create or replace function public.arena_pochette_ouvrir(p uuid, p_cle text) returns boolean
language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null or p is null or not (exists (select 1 from prive.mes_personnes() m where m = p) or p is not distinct from prive.arena_pochette_soi(auth.uid())) then raise exception 'acces refuse'; end if;
  if not exists (select 1 from jsonb_array_elements(prive.arena_pochettes_de(p, auth.uid())) e where e.value->>'cle' = p_cle) then return false; end if; -- déjà ouverte par ce compte, ou carte que le joueur n'a pas
  insert into public.arena_cartes_ouvertes (personne_id, cle, ouverte_par) values (p, p_cle, auth.uid()) on conflict do nothing;
  return true;
end $$;
revoke all on function public.arena_pochettes(uuid[]) from public, anon;
revoke all on function public.arena_pochette_ouvrir(uuid, text) from public, anon;
grant execute on function public.arena_pochettes(uuid[]) to authenticated;
grant execute on function public.arena_pochette_ouvrir(uuid, text) to authenticated;
drop function if exists prive.arena_pochettes_de(uuid);
