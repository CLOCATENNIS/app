-- Tests de interclubs-membres.sql (joueurs et personnes ajoutés par les capitaines, entrée automatique dans la discussion).
-- À lancer dans une transaction annulée à la fin : begin; \i interclubs-membres-tests.sql ; rollback;
do $t$
declare
  dir uuid; u_cap uuid := gen_random_uuid(); u_j uuid := gen_random_uuid(); u_ami uuid := gen_random_uuid(); u_par uuid := gen_random_uuid(); u_neuf uuid := gen_random_uuid(); u_jeune uuid := gen_random_uuid();
  f uuid; p_cap uuid; p_j uuid; p_ami uuid; p_jeune uuid; p_neuf uuid; e uuid; e2 uuid; did uuid; r uuid; n int; ok boolean; s text;
begin
  select user_id into dir from public.responsabilites where role = 'direction' and groupe_id is null limit 1;
  insert into auth.users (id, email) select x, x || '@testic.fr' from unnest(array[u_cap, u_j, u_ami, u_par, u_neuf, u_jeune]) x;
  insert into public.foyers (nom) values ('TEST ICM') returning id into f;
  insert into public.personnes (prenom, nom, profil) values ('Cap', 'TESTICM', 'adulte') returning id into p_cap;
  insert into public.personnes (prenom, nom, profil) values ('Joueur', 'TESTICM', 'adulte') returning id into p_j;
  insert into public.personnes (prenom, nom, profil) values ('Ami', 'TESTICM', 'adulte') returning id into p_ami;
  insert into public.personnes (prenom, nom, profil) values ('Neuf', 'TESTICM', 'adulte') returning id into p_neuf;
  insert into public.personnes (prenom, nom, profil, foyer_id, annee_naissance) values ('Jeune', 'TESTICM', 'jeune', f, extract(year from now())::int - 12) returning id into p_jeune;
  insert into public.comptes (user_id, email, personne_id) values (u_cap, 'cap@testic.fr', p_cap), (u_j, 'j@testic.fr', p_j), (u_ami, 'ami@testic.fr', p_ami), (u_jeune, 'jeune@testic.fr', p_jeune) on conflict (user_id) do update set personne_id = excluded.personne_id;
  insert into public.comptes (user_id, email, foyer_id) values (u_par, 'par@testic.fr', f) on conflict (user_id) do update set foyer_id = excluded.foyer_id;

  perform set_config('request.jwt.claims', json_build_object('sub', dir, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.interclub_equipes (nom, nb_simples, nb_doubles) values ('TEST ICM', 2, 1) returning id into e;
  insert into public.interclub_equipes (nom, nb_simples, nb_doubles) values ('TEST ICM 2', 2, 1) returning id into e2;
  insert into public.interclub_joueurs (equipe_id, personne_id, capitaine) values (e, p_cap, 'capitaine'), (e, p_j, null);
  did := public.ic_fil(e, true); perform public.ic_fil(e2, true);
  reset role;

  -- 1. Joueur simple : aucun droit nouveau
  perform set_config('request.jwt.claims', json_build_object('sub', u_j, 'role', 'authenticated')::text, true);
  set local role authenticated;
  ok := false; begin perform public.ic_ajouter(e, p_ami, 'discussion'); exception when others then ok := true; end; if not ok then raise exception 'T1 joueur ajoute'; end if;
  ok := false; begin perform * from public.ic_chercher(e, 'testicm'); exception when others then ok := true; end; if not ok then raise exception 'T1 joueur cherche'; end if;
  select count(*) into n from public.ic_effectif(e); if n <> 0 then raise exception 'T1 joueur voit l''effectif'; end if;
  ok := false; begin perform 1 from public.interclub_invites; exception when others then ok := true; end; if not ok then raise exception 'T1 table invités lisible'; end if;
  reset role;

  -- 2. Capitaine : cherche, ajoute à la discussion, ajoute un joueur sans compte
  perform set_config('request.jwt.claims', json_build_object('sub', u_cap, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.ic_chercher(e, 'testicm'); if n <> 5 then raise exception 'T2 recherche : %', n; end if;
  select count(*) into n from public.ic_chercher(e, 't'); if n <> 0 then raise exception 'T2 recherche une lettre'; end if;
  s := public.ic_ajouter(e, p_ami, 'discussion'); if s <> 'dedans' then raise exception 'T2 ami : %', s; end if;
  s := public.ic_ajouter(e, p_neuf, 'equipe'); if s <> 'sans_compte' then raise exception 'T2 neuf : %', s; end if;
  s := public.ic_ajouter(e, p_jeune, 'discussion'); if s <> 'dedans' then raise exception 'T2 jeune : %', s; end if;
  ok := false; begin perform public.ic_ajouter(e, p_j, 'discussion'); exception when others then ok := true; end; if not ok then raise exception 'T2 joueur déjà dans l''équipe accepté'; end if;
  ok := false; begin perform public.ic_ajouter(e2, p_ami, 'equipe'); exception when others then ok := true; end; if not ok then raise exception 'T2 capitaine agit sur une autre équipe'; end if;
  ok := false; begin insert into public.interclub_joueurs (equipe_id, personne_id, capitaine) values (e2, p_cap, 'capitaine'); exception when others then ok := true; end; if not ok then raise exception 'T2 capitaine se nomme ailleurs'; end if;
  reset role;
  if not exists (select 1 from public.discussion_membres where discussion_id = did and user_id = u_ami and role = 'membre' and origine = 'auto') then raise exception 'T2 ami pas dans le fil'; end if;
  if not exists (select 1 from public.discussion_membres where discussion_id = did and user_id = u_par) then raise exception 'T2 parent du jeune pas dans le fil'; end if;
  if exists (select 1 from public.discussion_membres where discussion_id = did and user_id = u_jeune) then raise exception 'T2 compte du jeune dans un fil adulte'; end if;
  if exists (select 1 from public.interclub_joueurs where equipe_id = e and personne_id = p_ami) then raise exception 'T2 ami devenu joueur'; end if;

  -- 3. Le cas de décembre : le compte est créé après, il entre tout seul (création puis rattachement à la fiche)
  insert into public.comptes (user_id, email) values (u_neuf, 'neuf@testic.fr') on conflict (user_id) do nothing;
  if exists (select 1 from public.discussion_membres where discussion_id = did and user_id = u_neuf) then raise exception 'T3 entré trop tôt'; end if;
  update public.comptes set personne_id = p_neuf where user_id = u_neuf;
  if not exists (select 1 from public.discussion_membres where discussion_id = did and user_id = u_neuf and not exclu) then raise exception 'T3 nouveau compte pas entré dans le fil'; end if;

  -- 4. L'ami lit et écrit dans le fil, mais n'est pas joueur
  perform set_config('request.jwt.claims', json_build_object('sub', u_ami, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.discussion_messages (discussion_id, texte) values (did, 'bonjour');
  select count(*) into n from public.ic_mes_equipes(); if n <> 0 then raise exception 'T4 ami a une équipe'; end if;
  select count(*) into n from public.ic_effectif(e); if n <> 0 then raise exception 'T4 ami voit l''effectif'; end if;
  reset role;

  -- 5. Retirer : seulement ce que les capitaines ont ajouté
  insert into public.interclub_rencontres (equipe_id, journee, jour, domicile, adversaire) values (e, 1, current_date + 5, false, 'TC TEST') returning id into r;
  insert into public.interclub_dispos (rencontre_id, personne_id, reponse) values (r, p_neuf, 'oui');
  perform set_config('request.jwt.claims', json_build_object('sub', u_cap, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.ic_effectif(e) where retirable; if n <> 3 then raise exception 'T5 retirables : %', n; end if;
  ok := false; begin perform public.ic_retirer(e, p_j); exception when others then ok := true; end; if not ok then raise exception 'T5 capitaine retire un joueur du club'; end if;
  ok := false; begin perform public.ic_retirer(e, p_cap); exception when others then ok := true; end; if not ok then raise exception 'T5 capitaine retiré'; end if;
  perform public.ic_retirer(e, p_ami); perform public.ic_retirer(e, p_neuf);
  reset role;
  if exists (select 1 from public.discussion_membres where discussion_id = did and user_id in (u_ami, u_neuf)) then raise exception 'T5 encore dans le fil'; end if;
  if exists (select 1 from public.interclub_dispos where rencontre_id = r and personne_id = p_neuf) then raise exception 'T5 dispo restée'; end if;

  -- 6. Droit coupé dans les réglages : plus rien pour le capitaine, tout pour la direction
  update public.reglages_publics set valeur = valeur || '{"cap_joueurs": false}' where cle = 'interclubs';
  if not found then insert into public.reglages_publics (cle, valeur) values ('interclubs', '{"cap_joueurs": false}'); end if;
  perform set_config('request.jwt.claims', json_build_object('sub', u_cap, 'role', 'authenticated')::text, true);
  set local role authenticated;
  ok := false; begin perform public.ic_ajouter(e, p_ami, 'discussion'); exception when others then ok := true; end; if not ok then raise exception 'T6 droit coupé mais accepté'; end if;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', dir, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.ic_ajouter(e, p_ami, 'equipe'); perform public.ic_retirer(e, p_j);
  reset role;
  if (select ajoute_par from public.interclub_joueurs where equipe_id = e and personne_id = p_ami) is not null then raise exception 'T6 ajout direction marqué capitaine'; end if;

  -- 7. Une personne exclue à la main par la direction ne revient pas
  update public.discussion_membres set exclu = true, origine = 'manuel' where discussion_id = did and user_id = u_ami;
  perform prive.discussions_suivre();
  if exists (select 1 from public.discussion_membres where discussion_id = did and user_id = u_ami and not exclu) then raise exception 'T7 exclu revenu'; end if;
  raise notice 'TOUS LES TESTS OK (7 parties)';
end $t$;
