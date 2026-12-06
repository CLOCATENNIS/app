-- Cartes joueurs, étape 2 (06/12/2026) : collection visible dans la fiche joueur par tous les adhérents connectés (choix A de Dorian).
-- Le calcul du palier passe dans une fonction privée, utilisée par la gestion (direction) et par l'appli (adhérents).

create or replace function prive.arena_tweener_palier_calc(p uuid)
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
revoke all on function prive.arena_tweener_palier_calc(uuid) from public, anon, authenticated;

-- gestion (direction, bureau, accueil) : inchangé pour l'écran
create or replace function public.arena_tweener_palier(p uuid)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
begin
  if not prive.est_staff() then raise exception 'acces refuse'; end if;
  return prive.arena_tweener_palier_calc(p);
end;
$function$;

-- appli : cartes d'un joueur, pour tout adhérent connecté (comme la fiche joueur)
create or replace function public.arena_cartes_joueur(p uuid)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare pe public.personnes;
begin
  if auth.uid() is null or not prive.est_adherent() then raise exception 'acces refuse'; end if;
  select * into pe from public.personnes where id = p and actif and not demo and arena_id is not null;
  if pe.id is null then return null; end if;
  if not exists (select 1 from public.arena_tweener_hist h where h.personne_id = p) then return null; end if;
  return prive.arena_tweener_palier_calc(p) || jsonb_build_object(
    -- nom complet pour la famille seulement ; les autres adhérents voient l'initiale (même règle que la fiche joueur)
    'prenom', pe.prenom, 'nom', case when p in (select prive.mes_personnes()) then pe.nom else left(coalesce(pe.nom, ''), 1) || '.' end,
    'famille', p in (select prive.mes_personnes()), 'niveau', pe.niveau_arena, 'sexe', pe.sexe,
    'meilleur_niveau', (select jsonb_build_object('rang', h.rang_niveau, 'jour', h.jour) from public.arena_tweener_hist h
                          where h.personne_id = p and h.rang_niveau is not null and h.matchs >= 1 order by h.rang_niveau, h.jour desc limit 1));
end;
$function$;
revoke all on function public.arena_cartes_joueur(uuid) from public, anon;
grant execute on function public.arena_cartes_joueur(uuid) to authenticated;
