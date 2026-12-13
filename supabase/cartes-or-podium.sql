-- Cartes joueurs (13/12/2026) : nouvelle règle de l'Or, validée par Dorian.
-- Or = 1er d'une catégorie (filles, garçons ou un niveau) au moins une fois, OU 2e ou 3e du classement général.
-- Diamant (1er du général), Argent (2e à 5e) et Bronze (6e à 10e) ne changent pas.
-- Un joueur 2e ou 3e du général affiche cet exploit (« 2e du général ») sauf s'il a aussi été 1er d'une catégorie.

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
           when h.rang_niveau = 1 or h.rang_sexe = 1 or h.rang_general between 2 and 3 then 'or'
           when least(h.rang_general, h.rang_niveau, h.rang_sexe) between 2 and 5 then 'argent'
           when least(h.rang_general, h.rang_niveau, h.rang_sexe) between 6 and 10 then 'bronze' end as palier,
      case when h.rang_general = 1 then 'general'
           when h.rang_niveau = 1 then 'niveau'
           when h.rang_sexe = 1 then 'sexe'
           when h.rang_general between 2 and 3 then 'general'
           when h.rang_niveau = least(h.rang_general, h.rang_niveau, h.rang_sexe) then 'niveau'
           when h.rang_sexe = least(h.rang_general, h.rang_niveau, h.rang_sexe) then 'sexe'
           else 'general' end as classement,
      case when h.rang_general = 1 then 1
           when h.rang_niveau = 1 or h.rang_sexe = 1 then 1
           when h.rang_general between 2 and 3 then h.rang_general
           else least(h.rang_general, h.rang_niveau, h.rang_sexe) end as rang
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
