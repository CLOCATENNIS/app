-- CLOC'ARENA Tweener : à égalité de points, les participations d'abord (décision de Dorian du 29/12/2026).
-- Ordre : points, participations, victoires, matchs joués, niveau (le plus petit passe devant), prénom.
-- Avant : points, victoires, matchs joués, niveau, prénom.
-- Aucun point ne change : seule bouge la place des joueurs à égalité. À lancer avant de clôturer l'édition en cours.
-- Le CLOC'ARENA Masters n'est pas concerné. À lancer après arena-editions.sql. Peut être relancé sans risque.
create or replace function pg_temp.remplacer(f text, bouts text[]) returns void language plpgsql as $remplacer$
declare d text := pg_get_functiondef(f::regprocedure); i integer; n integer;
begin
  for i in 1 .. array_length(bouts, 1) loop
    n := (length(d) - length(replace(d, bouts[i][1], ''))) / length(bouts[i][1]);
    if n <> bouts[i][3]::integer then raise exception 'Fonction % : « % » trouvé % fois', f, bouts[i][1], n; end if;
    d := replace(d, bouts[i][1], bouts[i][2]);
  end loop;
  execute d;
end $remplacer$;

do $egalites$
begin
  -- Déjà fait (script relancé) : on ne touche à rien
  if pg_get_functiondef('public.arena_tweener_rangs(date)'::regprocedure) like '%b.np desc%' then return; end if;
  perform pg_temp.remplacer('public.arena_classement_v2()', array[
    ['coalesce(mat.v, 0) desc, coalesce(mat.n, 0) desc', 'coalesce(par.n, 0) desc, coalesce(mat.v, 0) desc, coalesce(mat.n, 0) desc', '1']]);
  perform pg_temp.remplacer('public.arena_classement_circuit(text)', array[
    ['coalesce(mat.v, 0) desc, coalesce(mat.n, 0) desc', 'case when p_circuit = ''tweener'' then coalesce(par.n, 0) else 0 end desc, coalesce(mat.v, 0) desc, coalesce(mat.n, 0) desc', '1']]);
  perform pg_temp.remplacer('public.arena_tweener_rangs(date)', array[
    ['coalesce(par.n, 0) as total', 'coalesce(par.n, 0) as total, coalesce(par.n, 0) as np', '1'],
    ['b.total desc, b.v desc', 'b.total desc, b.np desc, b.v desc', '3']]);
  -- Rangs de chaque journée : recalculés avec la même règle
  perform public.arena_tweener_hist_maj(true);
end $egalites$;
