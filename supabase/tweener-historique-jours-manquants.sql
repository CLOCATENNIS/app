-- 05/12/2026 : une journée saisie après coup (date antérieure à la dernière journée de l'historique) n'était jamais créée
-- (cas du 27/11 et du 28/11). La mise à jour repart aussi de la plus ancienne journée absente de l'historique.
-- Appliqué le 05/12/2026 (migration arena_tweener_hist_jours_manquants).
CREATE OR REPLACE FUNCTION public.arena_tweener_hist_maj(p_tout boolean DEFAULT false)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  depuis date;
  manquant date;
  aujourdhui date := (now() at time zone 'Europe/Paris')::date;
  d date;
  nb int := 0;
begin
  if p_tout then
    delete from public.arena_tweener_hist where true;
    depuis := '-infinity'::date;
  else
    select max(jour) into depuis from public.arena_tweener_hist;
    select min(x.jour) into manquant from (
      select (date_points at time zone 'Europe/Paris')::date as jour from public.arena_points where circuit = 'tweener'
      union select date_participation from public.arena_participations where circuit = 'tweener'
      union select date_match from public.arena_matchs where circuit = 'tweener' and statut = 'valide'
    ) x
    where x.jour is not null and x.jour <= aujourdhui
      and not exists (select 1 from public.arena_tweener_hist h where h.jour = x.jour);
    depuis := coalesce(least(depuis, manquant), '-infinity'::date);
  end if;
  for d in
    select distinct x.jour from (
      select (date_points at time zone 'Europe/Paris')::date as jour from public.arena_points where circuit = 'tweener'
      union select date_participation from public.arena_participations where circuit = 'tweener'
      union select date_match from public.arena_matchs where circuit = 'tweener' and statut = 'valide'
    ) x
    where x.jour is not null and x.jour >= depuis and x.jour <= aujourdhui
    order by 1
  loop
    delete from public.arena_tweener_hist where jour = d;
    insert into public.arena_tweener_hist (jour, personne_id, niveau, sexe, points, matchs, victoires, rang_general, rang_niveau, rang_sexe)
      select d, r.personne_id, r.niveau, r.sexe, r.points, r.matchs, r.victoires, r.rang_general, r.rang_niveau, r.rang_sexe
      from public.arena_tweener_rangs(d) r;
    nb := nb + 1;
  end loop;
  return nb;
end;
$function$;
