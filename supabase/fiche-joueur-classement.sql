-- Fiche joueur : le même rang et les mêmes points que le classement (demande de Dorian du 29/12/2026).
-- Avant, la fiche refaisait son propre calcul : elle oubliait les points de participation et départageait les ex aequo au hasard.
-- Elle lit maintenant le classement lui-même, avec 1 point par participation comme partout dans cette appli.
-- Aucun score, aucun point enregistré et aucun classement n'est modifié : seule la lecture de la fiche change.
-- À lancer après arena-editions.sql. Remplace la fonction arena_stats de profil-joueur.sql. Peut être relancé sans risque.

create or replace function prive.arena_stats(p uuid, c text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with deb as (select prive.arena_edition_debut(c) as j),
  -- Le classement que tout le monde voit : mêmes joueurs, mêmes points, même départage
  cl as (
    select x.personne_id, x.niveau, x.rang
      from public.arena_classement_v2() with ordinality as x(personne_id, joueur, sexe, niveau, points, participations, matchs, victoires, rang) where c = 'tweener'
    union all
    select x.personne_id, x.niveau, x.rang
      from public.arena_classement_circuit(c) with ordinality as x(personne_id, joueur, sexe, niveau, points, participations, matchs, rang) where c <> 'tweener'),
  -- Points du joueur dans l'édition en cours, jour par jour
  pts as (
    select (a.date_points at time zone 'Europe/Paris')::date as jour, a.points from public.arena_points a
     where a.personne_id = p and a.circuit = c and (a.date_points at time zone 'Europe/Paris')::date >= (select j from deb)
    union all
    select b.date_participation, 1 from public.arena_participations b
     where c = 'tweener' and b.personne_id = p and b.circuit = c and b.date_participation >= (select j from deb))
  select jsonb_build_object(
    'points', coalesce((select sum(points) from pts), 0),
    'participations', (select count(*) from public.arena_participations where personne_id = p and circuit = c and date_participation >= (select j from deb)),
    'rang', (select cl.rang from cl where cl.personne_id = p),
    'rang_niveau', case when c = 'tweener' then (select x.rang from (select cl.personne_id, row_number() over (order by cl.rang) as rang from cl
                      where cl.niveau = (select niveau_arena from public.personnes where id = p)) x where x.personne_id = p) end,
    'matchs', coalesce((select jsonb_agg(m order by m->>'date' desc) from (
        select jsonb_build_object(
          'date', am.date_match, 'format', am.format, 'score', am.score,
          'gagne', (am.vainqueur = mj.equipe), 'equipe', mj.equipe, 'invite', mj.invite,
          'partenaires', (select string_agg(o.prenom || ' ' || left(o.nom,1) || '.', ' / ') from public.arena_match_joueurs j2 join public.personnes o on o.id = j2.personne_id where j2.match_id = am.id and j2.equipe = mj.equipe and j2.personne_id <> p),
          'adversaires', (select string_agg(o.prenom || ' ' || left(o.nom,1) || '.', ' / ') from public.arena_match_joueurs j2 join public.personnes o on o.id = j2.personne_id where j2.match_id = am.id and j2.equipe <> mj.equipe)
        ) as m
        from public.arena_match_joueurs mj join public.arena_matchs am on am.id = mj.match_id
        where mj.personne_id = p and am.statut = 'valide' and am.circuit = c and am.date_match >= (select j from deb)) s), '[]'::jsonb),
    'progression', coalesce((select jsonb_agg(jsonb_build_object('date', u.jour, 'cumul', u.cumul) order by u.jour) from (
        select t.jour, sum(t.total) over (order by t.jour) as cumul from (select jour, sum(points) as total from pts group by jour) t) u), '[]'::jsonb),
    'editions', prive.arena_editions_de(p, c)
  );
$$;
