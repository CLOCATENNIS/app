-- Tests des droits du module Interclubs. À lancer dans une transaction annulée à la fin (rien n'est gardé) :
--   begin; \i interclubs.sql (si pas encore en ligne) ; \i interclubs-tests.sql ; rollback;
-- Personnes et comptes fictifs (« Test IC »), créés puis effacés par l'annulation.
do $t$
declare
  dir uuid; u_cap uuid := gen_random_uuid(); u_j uuid := gen_random_uuid(); u_ext uuid := gen_random_uuid(); u_par uuid := gen_random_uuid();
  f uuid; p_cap uuid; p_j uuid; p_ext uuid; p_jeune uuid; e uuid; r uuid; r2 uuid; did uuid; n int; ok boolean; res jsonb;
begin
  select user_id into dir from public.responsabilites where role = 'direction' and groupe_id is null limit 1;
  insert into auth.users (id, email, aud, role) values (u_cap, 'cap.testic@exemple.fr', 'authenticated', 'authenticated'), (u_j, 'joueur.testic@exemple.fr', 'authenticated', 'authenticated'),
    (u_ext, 'ext.testic@exemple.fr', 'authenticated', 'authenticated'), (u_par, 'parent.testic@exemple.fr', 'authenticated', 'authenticated');
  insert into public.foyers (nom) values ('TEST IC') returning id into f;
  insert into public.personnes (prenom, nom, profil, foyer_id) values ('Cap', 'TESTIC', 'adulte', null) returning id into p_cap;
  insert into public.personnes (prenom, nom, profil, foyer_id) values ('Joueur', 'TESTIC', 'adulte', null) returning id into p_j;
  insert into public.personnes (prenom, nom, profil, foyer_id) values ('Ext', 'TESTIC', 'adulte', null) returning id into p_ext;
  insert into public.personnes (prenom, nom, profil, foyer_id, annee_naissance) values ('Jeune', 'TESTIC', 'jeune', f, 2014) returning id into p_jeune;
  insert into public.comptes (user_id, email, personne_id) values (u_cap, 'cap.testic@exemple.fr', p_cap), (u_j, 'joueur.testic@exemple.fr', p_j), (u_ext, 'ext.testic@exemple.fr', p_ext)
    on conflict (user_id) do update set personne_id = excluded.personne_id;
  insert into public.comptes (user_id, email, foyer_id) values (u_par, 'parent.testic@exemple.fr', f) on conflict (user_id) do update set foyer_id = excluded.foyer_id, personne_id = null;

  -- 1. Direction : crée l'équipe, les joueurs, le capitaine et le fil
  perform set_config('request.jwt.claims', json_build_object('sub', dir, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.interclub_equipes (nom, nb_simples, nb_doubles, tenup_championnat, tenup_poule) values ('TEST IC +45', 2, 1, '82681093', '514977') returning id into e;
  insert into public.interclub_joueurs (equipe_id, personne_id, capitaine) values (e, p_cap, 'capitaine'), (e, p_j, null), (e, p_jeune, null);
  did := public.ic_fil(e, true);
  reset role;
  select count(*) into n from public.discussion_membres m where m.discussion_id = did and m.user_id in (u_cap, u_j, u_par) and not m.exclu;
  if n <> 3 then raise exception 'T1 fil : % membres attendus 3', n; end if;
  if (select role from public.discussion_membres where discussion_id = did and user_id = u_cap) <> 'admin' then raise exception 'T1 capitaine pas animateur du fil'; end if;
  if exists (select 1 from public.discussion_membres where discussion_id = did and user_id = u_ext) then raise exception 'T1 personne hors équipe dans le fil'; end if;

  -- 2. Joueur : voit l'équipe, donne sa dispo, ne peut ni créer d'équipe ni toucher la compo ni répondre pour un autre
  perform set_config('request.jwt.claims', json_build_object('sub', u_j, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.interclub_equipes where id = e; if n <> 1 then raise exception 'T2 joueur ne voit pas l''équipe'; end if;
  reset role;
  insert into public.interclub_rencontres (equipe_id, journee, jour, domicile, adversaire) values (e, 1, current_date + 2, true, 'TC TEST 1') returning id into r;
  perform set_config('request.jwt.claims', json_build_object('sub', u_j, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.ic_dispo(r, p_j, 'oui');
  ok := false; begin perform public.ic_dispo(r, p_cap, 'non'); exception when others then ok := true; end; if not ok then raise exception 'T2 joueur répond pour un autre'; end if;
  ok := false; begin perform public.ic_compo(r, '{"simples":[], "doubles":[]}'::jsonb, false); exception when others then ok := true; end; if not ok then raise exception 'T2 joueur modifie la compo'; end if;
  ok := false; begin insert into public.interclub_equipes (nom) values ('pirate'); exception when others then ok := true; end; if not ok then raise exception 'T2 joueur crée une équipe'; end if;
  ok := false; begin perform public.ic_rencontre(jsonb_build_object('id', r, 'statut', 'annulee')); exception when others then ok := true; end; if not ok then raise exception 'T2 joueur annule une rencontre'; end if;
  perform public.ic_apport(r, 'Pain', p_j);
  ok := false; begin perform public.ic_apport(r, 'Caviar', p_j); exception when others then ok := true; end; if not ok then raise exception 'T2 objet inventé accepté'; end if;
  perform public.ic_covoit(r, p_j, 'conducteur', 3);
  perform public.ic_dispo(r, p_j, 'non'); -- changement : prévient le capitaine
  reset role;

  -- 3. Parent d'un jeune joueur : répond pour son enfant, voit les dispos
  perform set_config('request.jwt.claims', json_build_object('sub', u_par, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.ic_dispo(r, p_jeune, 'peutetre');
  select count(*) into n from public.interclub_dispos where rencontre_id = r; if n <> 2 then raise exception 'T3 parent voit % dispos, attendu 2', n; end if;
  reset role;

  -- 4. Personne hors équipe : voit le calendrier, pas les dispos ; ne peut rien écrire
  perform set_config('request.jwt.claims', json_build_object('sub', u_ext, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.interclub_rencontres where id = r; if n <> 1 then raise exception 'T4 calendrier invisible'; end if;
  select count(*) into n from public.interclub_dispos where rencontre_id = r; if n <> 0 then raise exception 'T4 dispos visibles hors équipe'; end if;
  select count(*) into n from public.interclub_covoit where rencontre_id = r; if n <> 0 then raise exception 'T4 covoiturage visible hors équipe'; end if;
  ok := false; begin perform public.ic_dispo(r, p_ext, 'oui'); exception when others then ok := true; end; if not ok then raise exception 'T4 dispo hors équipe acceptée'; end if;
  update public.interclub_equipes set nom = 'pirate' where id = e; get diagnostics n = row_count; if n <> 0 then raise exception 'T4 modifie l''équipe'; end if;
  reset role;

  -- 5. Capitaine : compo, rencontre, import Ten'Up ; pas de joueur hors équipe ; pas d'autre poule
  perform set_config('request.jwt.claims', json_build_object('sub', u_cap, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.ic_compo(r, jsonb_build_object('simples', jsonb_build_array(p_cap, p_j), 'doubles', jsonb_build_array(jsonb_build_array(p_cap, p_jeune))), true);
  ok := false; begin perform public.ic_compo(r, jsonb_build_object('simples', jsonb_build_array(p_ext)), true); exception when others then ok := true; end; if not ok then raise exception 'T5 joueur hors équipe aligné'; end if;
  perform public.ic_dispo(r, p_j, 'oui'); -- le capitaine corrige une dispo
  r2 := public.ic_rencontre(jsonb_build_object('equipe_id', e, 'journee', 2, 'jour', current_date + 9, 'domicile', false, 'adversaire', 'TC AUTRE 1'));
  perform public.ic_rencontre(jsonb_build_object('id', r2, 'statut', 'reportee', 'jour', current_date + 16));
  res := public.ic_import_tenup(e, jsonb_build_object('championnat', '82681093', 'poule', '514977', 'titre', 'Coupe test', 'division', 'DIVISION 1 - POULE B', 'equipe', 'TEST IC 1',
    'classement', jsonb_build_array(jsonb_build_object('rang', 1, 'equipe', 'TEST IC 1', 'points', 9)),
    'calendrier', jsonb_build_array(
      jsonb_build_object('journee', 1, 'date', (current_date + 3)::text, 'domicile', 'TEST IC 1', 'exterieur', 'TC TEST 1', 'resultat', '2 / 1'),
      jsonb_build_object('journee', 3, 'date', (current_date + 20)::text, 'domicile', 'TC NOUVEAU 1', 'exterieur', 'TEST IC 1', 'resultat', ''),
      jsonb_build_object('journee', 3, 'date', (current_date + 20)::text, 'domicile', 'TC X 1', 'exterieur', 'TC Y 1', 'resultat', ''))));
  if (res ->> 'nouvelles')::int <> 1 then raise exception 'T5 import : % nouvelles, attendu 1', res ->> 'nouvelles'; end if;
  if jsonb_array_length(res -> 'dates') <> 1 then raise exception 'T5 import : changement de date non vu (%)', res; end if;
  if (select score_club from public.interclub_rencontres where id = r) <> 2 then raise exception 'T5 import : score non repris'; end if;
  ok := false; begin perform public.ic_import_tenup(e, jsonb_build_object('championnat', '111', 'poule', '514977', 'equipe', 'TEST IC 1', 'classement', '[]'::jsonb, 'calendrier', '[]'::jsonb)); exception when others then ok := true; end;
  if not ok then raise exception 'T5 import d''un autre championnat accepté'; end if;
  perform public.ic_prevenir_dates(e, array[r]);
  ok := false; begin insert into public.interclub_joueurs (equipe_id, personne_id) values (e, p_ext); exception when others then ok := true; end; if not ok then raise exception 'T5 capitaine ajoute un joueur'; end if;
  reset role;

  -- 6. Réglage du club : sans le droit « compo », le capitaine ne peut plus faire la compo
  insert into public.reglages_publics (cle, valeur) values ('interclubs', '{"cap_compo": false}'::jsonb) on conflict (cle) do update set valeur = public.reglages_publics.valeur || '{"cap_compo": false}'::jsonb;
  perform set_config('request.jwt.claims', json_build_object('sub', u_cap, 'role', 'authenticated')::text, true);
  set local role authenticated;
  ok := false; begin perform public.ic_compo(r, '{"simples":[]}'::jsonb, false); exception when others then ok := true; end; if not ok then raise exception 'T6 réglage cap_compo ignoré'; end if;
  reset role;

  -- 7. Joueur retiré de l'équipe : il sort du fil ; rappel J-2
  delete from public.interclub_joueurs where equipe_id = e and personne_id = p_j;
  if exists (select 1 from public.discussion_membres where discussion_id = did and user_id = u_j) then raise exception 'T7 joueur retiré toujours dans le fil'; end if;
  update public.interclub_rencontres set jour = current_date + 2, statut = 'prevue', rappel_envoye_le = null where id = r;
  n := prive.ic_rappels(); if n < 1 then raise exception 'T7 rappel J-2 non envoyé'; end if;
  if (select rappel_envoye_le from public.interclub_rencontres where id = r) is null then raise exception 'T7 rappel non noté'; end if;

  raise notice 'Interclubs : tous les tests de droits passent';
end $t$;
