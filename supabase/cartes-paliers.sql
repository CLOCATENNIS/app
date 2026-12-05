-- Cartes joueurs V2 (décisions de Dorian du 05/12/2026, voir Notion « Cahier des évolutions »)
-- 1) Cartes Événement saisies par la direction (passage de niveau, tournoi gagné, stage…)
-- 2) Palier automatique de la carte de chaque joueur + stats figées au jour de l'exploit
-- Module pensé pour être repris dans Second Service : aucune donnée propre au club ici.

create table if not exists public.arena_cartes_evenements (
  id uuid primary key default gen_random_uuid(),
  personne_id uuid not null references public.personnes(id) on delete cascade,
  type text not null check (type in ('passage_niveau','tournoi_gagne','finaliste','stage','equipe','animation','exploit')),
  titre text not null check (length(trim(titre)) between 1 and 60),
  jour date not null,
  cree_par uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists arena_cartes_evenements_personne on public.arena_cartes_evenements (personne_id, jour);
alter table public.arena_cartes_evenements enable row level security;
drop policy if exists arena_cartes_evenements_staff on public.arena_cartes_evenements;
create policy arena_cartes_evenements_staff on public.arena_cartes_evenements
  for all to authenticated using (prive.est_staff()) with check (prive.est_staff());
-- droits explicites (le projet ne donne rien par défaut) ; la règle ci-dessus limite à l'équipe du club
grant select, insert, update, delete on public.arena_cartes_evenements to authenticated;


-- Stats d'une carte arrêtées à une date (jour de l'exploit ou aujourd'hui).
-- progression = places regagnées dans son niveau depuis son plus mauvais classement de la saison (jamais négative)
-- mois = places gagnées dans son niveau depuis la dernière journée du mois précédent (ou la 1re du mois)
create or replace function prive.arena_tweener_stats_carte(p uuid, d date)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare
  h record; pire int; debut_mois int; serie int; rec numeric;
begin
  select x.* into h from public.arena_tweener_rangs(d) x where x.personne_id = p;
  select max(a.rang_niveau) into pire from public.arena_tweener_hist a where a.personne_id = p and a.jour <= d and a.matchs >= 1;
  select a.rang_niveau into debut_mois from public.arena_tweener_hist a
   where a.personne_id = p and a.jour < date_trunc('month', d)::date order by a.jour desc limit 1;
  if debut_mois is null then
    select a.rang_niveau into debut_mois from public.arena_tweener_hist a
     where a.personne_id = p and a.jour >= date_trunc('month', d)::date and a.jour <= d order by a.jour limit 1;
  end if;
  with m as (
    select mt.date_match, mt.created_at, (mt.vainqueur = j.equipe) as gagne
    from public.arena_match_joueurs j
    join public.arena_matchs mt on mt.id = j.match_id and mt.statut = 'valide' and mt.circuit = 'tweener' and mt.date_match <= d
    where j.personne_id = p and not j.invite),
  g as (select gagne, sum(case when gagne then 0 else 1 end) over (order by date_match, created_at) as grp from m)
  select coalesce(max(n), 0) into serie from (select grp, count(*) as n from g where gagne group by grp) x;
  select coalesce(max(pts), 0) into rec from (
    select jour, sum(pts) as pts from (
      select (a.date_points at time zone 'Europe/Paris')::date as jour, a.points as pts from public.arena_points a
       where a.personne_id = p and a.circuit = 'tweener' and (a.date_points at time zone 'Europe/Paris')::date <= d
      union all
      select a.date_participation, 1 from public.arena_participations a where a.personne_id = p and a.circuit = 'tweener' and a.date_participation <= d
    ) x group by jour) y;
  return jsonb_build_object(
    'jour', d, 'points', coalesce(h.points, 0), 'matchs', coalesce(h.matchs, 0), 'victoires', coalesce(h.victoires, 0),
    'rang_general', h.rang_general, 'rang_niveau', h.rang_niveau, 'rang_sexe', h.rang_sexe,
    'participations', (select count(*) from public.arena_participations a where a.personne_id = p and a.circuit = 'tweener' and a.date_participation <= d),
    'progression', greatest(0, coalesce(pire - h.rang_niveau, 0)),
    'mois', case when debut_mois is not null and h.rang_niveau is not null then debut_mois - h.rang_niveau end,
    'serie', serie, 'record', rec);
end;
$function$;
revoke all on function prive.arena_tweener_stats_carte(uuid, date) from public, anon, authenticated;

-- Palier : Diamant = 1er du général ; Or = 1er filles/garçons ou niveau ; Argent = 2e à 5e ; Bronze = 6e à 10e ;
-- Commune = les autres. Une place ne compte que si le joueur avait joué au moins 1 match ce jour-là.
-- La Légendaire (fin de saison) et l'Événement se choisissent à la main dans le générateur.
create or replace function public.arena_tweener_palier(p uuid)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare
  aujourdhui date := (now() at time zone 'Europe/Paris')::date;
  ex record;
  palier text := 'commune';
begin
  if not prive.est_staff() then raise exception 'acces refuse'; end if;

  -- meilleur exploit : palier le plus haut, puis meilleure place, puis date la plus récente
  select x.* into ex from (
    select h.jour, h.niveau, h.rang_general, h.rang_niveau, h.rang_sexe,
      case when h.rang_general = 1 then 'diamant'
           when h.rang_niveau = 1 or h.rang_sexe = 1 then 'or'
           when least(h.rang_general, h.rang_niveau, h.rang_sexe) between 2 and 5 then 'argent'
           when least(h.rang_general, h.rang_niveau, h.rang_sexe) between 6 and 10 then 'bronze' end as palier,
      case when h.rang_general = 1 then 'general'
           when h.rang_niveau = 1 then 'niveau'
           when h.rang_sexe = 1 then 'sexe'
           when h.rang_niveau = least(h.rang_general, h.rang_niveau, h.rang_sexe) then 'niveau'
           when h.rang_sexe = least(h.rang_general, h.rang_niveau, h.rang_sexe) then 'sexe'
           else 'general' end as classement,
      case when h.rang_general = 1 then 1 else least(h.rang_general, h.rang_niveau, h.rang_sexe) end as rang
    from public.arena_tweener_hist h
    where h.personne_id = p and h.matchs >= 1
  ) x
  where x.palier is not null
  order by array_position(array['diamant','or','argent','bronze'], x.palier), x.rang, x.jour desc
  limit 1;

  if ex.palier is not null then palier := ex.palier; end if;

  return jsonb_build_object(
    'palier', palier,
    'exploit', case when ex.palier is null then null else jsonb_build_object('classement', ex.classement, 'rang', ex.rang, 'jour', ex.jour, 'niveau', ex.niveau) end,
    'stats_exploit', case when ex.palier is null then null else prive.arena_tweener_stats_carte(p, ex.jour) end,
    'stats_jour', prive.arena_tweener_stats_carte(p, aujourdhui),
    'evenements', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'type', e.type, 'titre', e.titre, 'jour', e.jour) order by e.jour desc)
                   from public.arena_cartes_evenements e where e.personne_id = p), '[]'::jsonb)
  );
end;
$function$;
revoke all on function public.arena_tweener_palier(uuid) from public, anon;
grant execute on function public.arena_tweener_palier(uuid) to authenticated;

-- Appliqué le 05/12/2026 (migrations cartes_paliers_v2 et cartes_evenements_droits).
-- Rattrapage fait le même jour : « Passage niveau Orange » pour Luka Delenclos et Mila Slabicki (date approximative : 15/11/2026, la carte n'affiche que le mois).
