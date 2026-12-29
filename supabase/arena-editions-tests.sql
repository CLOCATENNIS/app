-- Tests de la fin d'édition Tweener. À lancer sur une copie VIDE de la structure de la base, jamais sur la vraie :
--   psql -d copie -v ON_ERROR_STOP=1 -f arena-editions.sql -f arena-editions-tests.sql
-- Personnes et comptes fictifs. Direction d1 · parent d2 (Léo) · coach d3.
create or replace function pg_temp.ok(c boolean, m text) returns void language plpgsql as $$ begin if c is not true then raise exception 'ÉCHEC : %', m; end if; raise notice 'ok - %', m; end $$;
create or replace function pg_temp.refuse(r text, m text) returns void language plpgsql as $$ begin begin execute r; exception when others then raise notice 'ok - % (%)', m, sqlerrm; return; end; raise exception 'ÉCHEC, aurait dû être refusé : %', m; end $$;
create or replace function pg_temp.qui(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create or replace function pg_temp.j(n integer) returns date language sql as $$ select (now() at time zone 'Europe/Paris')::date + n $$;
create or replace function pg_temp.match(d date, g uuid, p uuid) returns uuid language plpgsql as $$
declare m uuid := gen_random_uuid(); begin
  insert into public.arena_matchs (id, date_match, format, score, vainqueur) values (m, d, 'MATCH LIBRE', '6-3 6-4', 1);
  insert into public.arena_match_joueurs (match_id, personne_id, equipe) values (m, g, 1), (m, p, 2);
  update public.arena_matchs set statut = 'valide' where id = m; return m; end $$;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d1', 'd1@x.test'), ('00000000-0000-0000-0000-0000000000d2', 'd2@x.test'), ('00000000-0000-0000-0000-0000000000d3', 'd3@x.test');
insert into public.personnes (id, prenom, nom, sexe, niveau_arena, arena_id, profil, actif) values
  ('40000000-0000-0000-0000-000000000001', 'Léo', 'Fictif', 'M', 'Rouge', 'T1', 'jeune', true), ('40000000-0000-0000-0000-000000000002', 'Inès', 'Inventée', 'F', 'Rouge', 'T2', 'jeune', true);
insert into public.comptes (user_id, email, personne_id) values ('00000000-0000-0000-0000-0000000000d1', 'd1@x.test', null), ('00000000-0000-0000-0000-0000000000d2', 'd2@x.test', '40000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-0000000000d3', 'd3@x.test', null);
insert into public.responsabilites (user_id, role) values ('00000000-0000-0000-0000-0000000000d1', 'direction'), ('00000000-0000-0000-0000-0000000000d3', 'enseignant');
insert into public.arena_formats (code, libelle, points_victoire, points_defaite) values ('MATCH LIBRE', 'Match libre', 10, 5);
select pg_temp.match(pg_temp.j(-10), '40000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002');
insert into public.arena_participations (date_participation, personne_id) values (pg_temp.j(-10), '40000000-0000-0000-0000-000000000001'), (pg_temp.j(-10), '40000000-0000-0000-0000-000000000002');
insert into public.arena_points (date_points, personne_id, type, motif, points) values (pg_temp.j(-10)::timestamptz, '40000000-0000-0000-0000-000000000002', 'BONUS', 'Arbitre', 2);

select pg_temp.ok(prive.arena_dernier_jour('2027-01-01 00:00 Europe/Paris') = '2026-12-31' and prive.arena_dernier_jour('2027-01-01 18:00 Europe/Paris') = '2027-01-01', 'une fin à minuit compte jusqu''à la veille, à 18 h le jour même');
-- Droits
select pg_temp.qui('00000000-0000-0000-0000-0000000000d2');
select pg_temp.refuse('select public.arena_edition_cloturer(null, true)', 'un parent ne clôture pas');
select pg_temp.refuse('select public.arena_edition_programmer(now() + interval ''3 days'')', 'un parent ne programme pas');
select pg_temp.qui('00000000-0000-0000-0000-0000000000d3');
select pg_temp.refuse('select public.arena_edition_cloturer(null, true)', 'un coach ne clôture pas');
select pg_temp.qui('');
select pg_temp.refuse('select public.arena_edition_cloturer(null, true)', 'sans compte, rien');
select pg_temp.ok(not has_function_privilege('anon', 'public.arena_edition_cloturer(date, boolean)', 'execute') and not has_function_privilege('authenticated', 'prive.arena_edition_clore(date, boolean)', 'execute')
  and not has_table_privilege('authenticated', 'public.arena_editions', 'insert, update, delete'), 'aucun accès direct, ni sans compte, ni à la table');
-- Aperçu
select pg_temp.qui('00000000-0000-0000-0000-0000000000d1');
select pg_temp.ok((public.arena_edition_etat()->>'numero')::int = 1 and (public.arena_edition_etat()->'gestion'->>'matchs')::int = 1, 'au départ : édition 1');
select pg_temp.ok((select (b->>'joueurs')::int = 2 and (b->>'matchs')::int = 1 and b->'premiers'->0->>'joueur' = 'Léo F.' from public.arena_edition_cloturer(pg_temp.j(-5)) b), 'l''aperçu donne le bilan');
select pg_temp.ok((select count(*) from public.arena_editions) = 0 and (select count(*) from public.arena_classement_v2()) = 2, 'l''aperçu ne change rien');
select pg_temp.refuse('select public.arena_edition_cloturer(pg_temp.j(1), true)', 'pas dans le futur');
select pg_temp.refuse('select public.arena_edition_cloturer(pg_temp.j(-15), true)', 'pas sans résultat');
-- Clôture, réouverture
select public.arena_edition_cloturer(pg_temp.j(-5), true);
select pg_temp.ok((select count(*) from public.arena_classement_v2()) = 0 and (select count(*) from public.arena_classement_circuit('tweener')) = 0, 'le classement repart de zéro');
select pg_temp.ok((select count(*) from public.arena_matchs) = 1 and (select count(*) from public.arena_points) = 3, 'rien n''est effacé');
select pg_temp.ok((select joueur = 'Léo F.' and points = 11 and participations = 1 from public.arena_edition_classement((select id from public.arena_editions)) limit 1), 'classement archivé');
select pg_temp.ok(prive.arena_tweener_palier_calc('40000000-0000-0000-0000-000000000001')->>'palier' = 'diamant', 'la carte garde son palier tant que rien n''est joué');
select public.arena_edition_rouvrir((select id from public.arena_editions));
select pg_temp.ok((select count(*) from public.arena_classement_v2()) = 2 and (select count(*) from public.arena_editions) = 0, 'rouvrir remet tout comme avant');
select public.arena_edition_cloturer(pg_temp.j(-5), true);
create temp table ed as select id from public.arena_editions;
-- Match oublié (compte dans l'ancienne) et premier match de la nouvelle
select pg_temp.match(pg_temp.j(-6), '40000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002');
select pg_temp.match(pg_temp.j(-1), '40000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000001');
select pg_temp.qui('00000000-0000-0000-0000-0000000000d2');
select pg_temp.ok((select points = 21 from public.arena_edition_classement((select id from ed)) limit 1), 'un match oublié compte dans l''édition terminée');
select pg_temp.ok((select joueur = 'Inès I.' and points = 10 from public.arena_classement_v2() limit 1), 'la nouvelle édition ne compte que ses résultats');
select pg_temp.ok((select e->'gestion' = 'null'::jsonb and jsonb_array_length(e->'passees') = 1 and not (e->'passees'->0) ? 'rouvrir_jusqu' from public.arena_edition_etat() e), 'une famille voit les archives, pas la gestion');
select pg_temp.ok((select (s->>'points')::numeric = 5 and (s->'editions'->0->>'points')::numeric = 21 from prive.arena_stats('40000000-0000-0000-0000-000000000001', 'tweener') s), 'fiche : édition en cours, et archives à part');
select pg_temp.qui('00000000-0000-0000-0000-0000000000d1');
select pg_temp.ok(public.arena_tweener_palier('40000000-0000-0000-0000-000000000001', pg_temp.j(-8))->>'palier' = 'diamant' and public.arena_tweener_palier('40000000-0000-0000-0000-000000000001')->>'palier' = 'or', 'une carte commandée avant la clôture garde son édition');
-- Fin programmée
select pg_temp.refuse('select public.arena_edition_programmer(now() - interval ''1 hour'')', 'toujours à venir');
select public.arena_edition_programmer(now() + interval '10 days');
select public.arena_edition_programmer(now() + interval '8 days');
select pg_temp.ok((select count(*) from public.arena_editions where etat = 'programmee') = 1, 'changer la date remplace');
select pg_temp.ok(prive.arena_editions_maj() = 0, 'plus de 7 jours avant : rien');
update public.arena_editions set fin_prevue = now() + interval '6 days' where etat = 'programmee';
select pg_temp.ok(prive.arena_editions_maj() = 1 and prive.arena_editions_maj() = 0, 'rappel des 7 jours, une seule fois');
update public.arena_editions set fin_prevue = pg_temp.j(0)::timestamp at time zone 'Europe/Paris' where etat = 'programmee';
select pg_temp.ok(prive.arena_editions_maj() = 1, 'clôture à l''heure dite');
select pg_temp.ok((select automatique and fin = pg_temp.j(-1) from public.arena_editions order by fin desc nulls last limit 1)
  and (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-0000000000d1' and cle like 'edition-%') = 2, 'arrêtée à la veille de minuit, direction prévenue');
insert into public.arena_editions (etat, libelle, fin_prevue) values ('programmee', 'x', now() - interval '1 minute');
select pg_temp.ok(prive.arena_editions_maj() = 1 and prive.arena_editions_maj() = 0, 'rien à clôturer : pas de réessai sans fin');
-- Gel après 7 jours
update public.arena_editions set definitive_le = now() - interval '1 minute' where id = (select id from ed);
select pg_temp.ok(prive.arena_editions_maj() = 1, 'figée après 7 jours');
select pg_temp.match(pg_temp.j(-6), '40000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002');
select pg_temp.ok((select points = 21 from public.arena_edition_classement((select id from ed)) limit 1), 'une fois figée, elle ne bouge plus');
select pg_temp.refuse('select public.arena_edition_rouvrir((select id from ed))', 'et ne se rouvre plus');
