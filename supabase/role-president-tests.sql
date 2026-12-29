-- Tests du rôle Président et du droit « interclubs_voir ». À lancer dans une transaction annulée à la fin (rien n'est gardé) :
--   begin; \i role-president.sql ; \i role-president-tests.sql ; rollback;
-- Personnes et comptes fictifs (« TESTPR »), créés puis effacés par l'annulation.
do $t$
declare
  u_pr uuid := gen_random_uuid(); u_bu uuid := gen_random_uuid(); u_j uuid := gen_random_uuid(); u_ext uuid := gen_random_uuid();
  p_pr uuid; p_bu uuid; p_j uuid; p_ext uuid; eq uuid; e uuid; r uuid; did uuid; n int; ok boolean; t text;
begin
  insert into auth.users (id, email) values (u_pr, 'pr.testpr@exemple.fr'), (u_bu, 'bu.testpr@exemple.fr'), (u_j, 'j.testpr@exemple.fr'), (u_ext, 'ext.testpr@exemple.fr');
  insert into public.personnes (prenom, nom, profil) values ('Pres', 'TESTPR', 'adulte') returning id into p_pr;
  insert into public.personnes (prenom, nom, profil) values ('Bureau', 'TESTPR', 'adulte') returning id into p_bu;
  insert into public.personnes (prenom, nom, profil) values ('Joueur', 'TESTPR', 'adulte') returning id into p_j;
  insert into public.personnes (prenom, nom, profil) values ('Ext', 'TESTPR', 'adulte') returning id into p_ext;
  insert into public.comptes (user_id, email, personne_id) values (u_pr, 'pr.testpr@exemple.fr', p_pr), (u_bu, 'bu.testpr@exemple.fr', p_bu), (u_j, 'j.testpr@exemple.fr', p_j), (u_ext, 'ext.testpr@exemple.fr', p_ext)
    on conflict (user_id) do update set personne_id = excluded.personne_id;

  -- 1. La fonction « président » donne les deux rôles, « trésorier » seulement « bureau »
  insert into public.equipe (personne_id, prenom, nom, fonctions, actif) values (p_pr, 'Pres', 'TESTPR', array['president'], true) returning id into eq;
  insert into public.equipe (personne_id, prenom, nom, fonctions, actif) values (p_bu, 'Bureau', 'TESTPR', array['tresorier'], true);
  select string_agg(role, ',' order by role) into t from public.responsabilites where user_id = u_pr; if t is distinct from 'bureau,president' then raise exception 'P1 rôles du président : %', t; end if;
  select string_agg(role, ',' order by role) into t from public.responsabilites where user_id = u_bu; if t is distinct from 'bureau' then raise exception 'P1 rôles du bureau : %', t; end if;

  insert into public.interclub_equipes (nom, nb_simples, nb_doubles) values ('TEST PR', 1, 0) returning id into e;
  insert into public.interclub_joueurs (equipe_id, personne_id) values (e, p_j);
  insert into public.interclub_rencontres (equipe_id, journee, jour, domicile, adversaire) values (e, 1, current_date + 5, true, 'TC TEST') returning id into r;
  insert into public.interclub_dispos (rencontre_id, personne_id, reponse) values (r, p_j, 'oui');
  insert into public.interclub_apports (rencontre_id, objet, personne_id) values (r, 'Pain', p_j);
  insert into public.interclub_covoit (rencontre_id, personne_id, type, places) values (r, p_j, 'conducteur', 3);
  insert into storage.objects (bucket_id, name) values ('interclubs', e || '/' || r || '/feuille.jpg');
  did := gen_random_uuid();
  insert into public.discussions (id, nom, type, source, interclub_equipe_id, ecriture, ouvert, archive) values (did, 'TEST PR', 'groupe', 'interclub', e, 'tous', true, false);

  -- 2. Président : voit tout de l'équipe, sans en être membre
  perform set_config('request.jwt.claims', json_build_object('sub', u_pr, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.interclub_dispos where rencontre_id = r; if n <> 1 then raise exception 'P2 dispos invisibles'; end if;
  select count(*) into n from public.interclub_apports where rencontre_id = r; if n <> 1 then raise exception 'P2 apports invisibles'; end if;
  select count(*) into n from public.interclub_covoit where rencontre_id = r; if n <> 1 then raise exception 'P2 covoiturage invisible'; end if;
  select count(*) into n from storage.objects where bucket_id = 'interclubs' and name like e || '/%'; if n <> 1 then raise exception 'P2 feuille de match invisible'; end if;
  select nom into t from public.ic_joueurs(e); if t <> 'TESTPR' then raise exception 'P2 nom coupé : %', t; end if;
  if not ('interclubs_voir' = any(public.mes_acces())) or 'interclubs' = any(public.mes_acces()) then raise exception 'P2 accès : %', public.mes_acces(); end if;

  -- 3. Président : ne modifie rien
  update public.interclub_equipes set nom = 'pirate' where id = e; get diagnostics n = row_count; if n <> 0 then raise exception 'P3 modifie l''équipe'; end if;
  update public.interclub_rencontres set statut = 'annulee' where id = r; get diagnostics n = row_count; if n <> 0 then raise exception 'P3 annule la rencontre'; end if;
  delete from public.interclub_joueurs where equipe_id = e; get diagnostics n = row_count; if n <> 0 then raise exception 'P3 retire un joueur'; end if;
  ok := false; begin insert into public.interclub_equipes (nom) values ('pirate'); exception when others then ok := true; end; if not ok then raise exception 'P3 crée une équipe'; end if;
  ok := false; begin perform public.ic_dispo(r, p_j, 'non'); exception when others then ok := true; end; if not ok then raise exception 'P3 répond pour un joueur'; end if;
  ok := false; begin perform public.ic_compo(r, '{"simples":[]}'::jsonb, false); exception when others then ok := true; end; if not ok then raise exception 'P3 fait la compo'; end if;
  ok := false; begin insert into storage.objects (bucket_id, name) values ('interclubs', e || '/' || r || '/pirate.jpg'); exception when others then ok := true; end; if not ok then raise exception 'P3 dépose une feuille'; end if;

  -- 4. Président : pas dans la discussion de l'équipe, et ne se donne pas d'accès
  if prive.disc_membre(did) then raise exception 'P4 lit la discussion'; end if;
  ok := false; begin insert into public.acces_roles (role, module) values ('president', 'interclubs'); exception when others then ok := true; end; if not ok then raise exception 'P4 se donne la gestion'; end if;
  reset role;

  -- 5. Bureau et adhérent hors équipe : comme avant
  foreach did in array array[u_bu, u_ext] loop
    perform set_config('request.jwt.claims', json_build_object('sub', did, 'role', 'authenticated')::text, true);
    set local role authenticated;
    select (select count(*) from public.interclub_dispos where rencontre_id = r) + (select count(*) from public.interclub_covoit where rencontre_id = r) + (select count(*) from storage.objects where bucket_id = 'interclubs' and name like e || '/%') into n;
    if n <> 0 then raise exception 'P5 vue complète sans le droit'; end if;
    select nom into t from public.ic_joueurs(e); if t <> 'T.' then raise exception 'P5 nom complet sans le droit : %', t; end if;
    reset role;
  end loop;

  -- 6. Fonction changée ou retirée : le rôle suit
  update public.equipe set fonctions = array['bureau'] where id = eq;
  select string_agg(role, ',' order by role) into t from public.responsabilites where user_id = u_pr; if t is distinct from 'bureau' then raise exception 'P6 ancien président : %', t; end if;
  update public.equipe set fonctions = array['president'], actif = false where id = eq;
  if exists (select 1 from public.responsabilites where user_id = u_pr) then raise exception 'P6 président inactif garde un rôle'; end if;

  raise notice 'Rôle Président : tous les tests passent';
end $t$;
