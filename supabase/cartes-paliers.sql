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
  ex record; st record; dep record; j record;
  palier text := 'commune';
  stats_ex jsonb := null;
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

  -- point de départ de la progression : première journée jouée
  select h.jour, h.rang_niveau into dep from public.arena_tweener_hist h
   where h.personne_id = p and h.matchs >= 1 order by h.jour limit 1;

  if ex.palier is not null then
    palier := ex.palier;
    select h.* into st from public.arena_tweener_hist h where h.personne_id = p and h.jour = ex.jour;
    stats_ex := jsonb_build_object(
      'jour', ex.jour, 'points', st.points, 'matchs', st.matchs, 'victoires', st.victoires,
      'rang_general', st.rang_general, 'rang_niveau', st.rang_niveau, 'rang_sexe', st.rang_sexe,
      'participations', (select count(*) from public.arena_participations a where a.personne_id = p and a.circuit = 'tweener' and a.date_participation <= ex.jour),
      'progression', case when dep.rang_niveau is not null and st.rang_niveau is not null then dep.rang_niveau - st.rang_niveau end);
  end if;

  select * into j from public.arena_tweener_rangs(aujourdhui) x where x.personne_id = p;

  return jsonb_build_object(
    'palier', palier,
    'exploit', case when ex.palier is null then null else jsonb_build_object('classement', ex.classement, 'rang', ex.rang, 'jour', ex.jour, 'niveau', ex.niveau) end,
    'stats_exploit', stats_ex,
    'stats_jour', jsonb_build_object(
      'jour', aujourdhui, 'points', coalesce(j.points, 0), 'matchs', coalesce(j.matchs, 0), 'victoires', coalesce(j.victoires, 0),
      'rang_general', j.rang_general, 'rang_niveau', j.rang_niveau, 'rang_sexe', j.rang_sexe,
      'participations', (select count(*) from public.arena_participations a where a.personne_id = p and a.circuit = 'tweener' and a.date_participation <= aujourdhui),
      'progression', case when dep.rang_niveau is not null and j.rang_niveau is not null then dep.rang_niveau - j.rang_niveau end),
    'evenements', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'type', e.type, 'titre', e.titre, 'jour', e.jour) order by e.jour desc)
                   from public.arena_cartes_evenements e where e.personne_id = p), '[]'::jsonb)
  );
end;
$function$;
revoke all on function public.arena_tweener_palier(uuid) from public, anon;
grant execute on function public.arena_tweener_palier(uuid) to authenticated;
