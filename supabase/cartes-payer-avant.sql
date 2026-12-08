-- Cartes : payer en ligne ou au club, et rien n'est fabriqué avant le paiement (demande de Dorian du 08/12/2026, 09h34)
-- 1. La famille choisit « en ligne » ou « au club » ; une commande à payer ne peut pas passer « imprimée ».
-- 2. Paiement au club noté dans la commande : la vente apparaît aussitôt dans Boutique › Ventes.
-- 3. Qui encaisse, prépare ou remet : réglé par Dorian dans Rôles et accès (cmd_encaisser, cmd_preparer, cmd_remettre), vérifié ici par la base.
-- 4. Carte personnalisée sans commande : gardée 7 jours (avant : 24 h).
alter table public.arena_cartes_commandes
  add column if not exists paiement text check (paiement in ('en_ligne', 'club')),  -- choix de la famille
  add column if not exists paye_mode text check (paye_mode in ('especes', 'cb', 'cheque', 'virement', 'autre', 'helloasso'));
update public.arena_cartes_commandes set paye_mode = 'helloasso' where paye and paye_mode is null;

-- réglage de départ : comme aujourd'hui pour encaisser et remettre ; préparer = direction. Dorian change les cases quand il veut.
insert into public.acces_roles (role, module) values
  ('bureau', 'cmd_encaisser'), ('accueil', 'cmd_encaisser'), ('bureau', 'cmd_remettre'), ('accueil', 'cmd_remettre')
on conflict do nothing;

-- création : le prix et le paiement viennent toujours du serveur
create or replace function prive.cartes_commande_prix()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
begin
  new.detail_prix := prive.cartes_devis(new.items, new.affiche, new.affiche_option);
  new.total := (new.detail_prix->>'total')::numeric;
  new.paiement_liens := '[]'::jsonb;
  if auth.uid() is not null then new.paye := false; new.paye_le := null; new.paye_mode := null; new.paiement_ref := null; new.vente_id := null; end if;
  return new;
end $function$;

-- qui a le droit de faire quoi sur une commande
create or replace function prive.cartes_commande_droits()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); libres text[] := array['statut', 'paye', 'paye_le', 'paye_mode', 'traitee_le', 'traitee_par', 'vente_id'];
begin
  if new.statut in ('imprimee', 'remise') and old.statut = 'nouvelle' and not new.paye
     and (coalesce(new.total, 0) > 0 or not coalesce((new.detail_prix->>'complet')::boolean, false)) then
    raise exception 'commande pas encore payée';
  end if;
  if u is null then return new; end if; -- serveur (HelloAsso)
  -- la famille retire sa commande (fonction arena_cartes_annuler)
  if old.statut = 'nouvelle' and new.statut = 'annulee' and not old.paye and not new.paye and new.personne_id in (select prive.mes_personnes()) then return new; end if;
  if (new.paye, new.paye_le, new.paye_mode) is distinct from (old.paye, old.paye_le, old.paye_mode) then
    if not prive.a_acces(u, 'cmd_encaisser') then raise exception 'non autorisé : encaisser une commande'; end if;
    if old.paye and old.paye_mode = 'helloasso' then raise exception 'commande payée en ligne'; end if;
    if old.paye and old.statut <> 'nouvelle' then raise exception 'commande déjà imprimée'; end if;
    if new.paye and (new.paye_mode is null or new.paye_mode = 'helloasso') then raise exception 'indique comment la commande a été payée'; end if;
    if new.paye and old.statut = 'annulee' then raise exception 'commande annulée'; end if;
    if not new.paye then new.paye_le := null; new.paye_mode := null; else new.paye_le := coalesce(new.paye_le, now()); end if;
  end if;
  if new.statut is distinct from old.statut then
    if new.statut = 'remise' then
      if not prive.a_acces(u, 'cmd_remettre') then raise exception 'non autorisé : remettre une commande'; end if;
    elsif not prive.a_acces(u, 'cmd_preparer') then raise exception 'non autorisé : préparer ou annuler une commande'; end if;
    new.traitee_par := u;
  end if;
  if (to_jsonb(new) - libres) is distinct from (to_jsonb(old) - libres) and not prive.a_acces(u, 'cmd_preparer') then raise exception 'non autorisé : modifier une commande'; end if;
  return new;
end $function$;
drop trigger if exists a_droits on public.arena_cartes_commandes;
create trigger a_droits before update on public.arena_cartes_commandes for each row execute function prive.cartes_commande_droits();

-- vente créée dès le paiement (ou à l'impression pour les commandes payées avant cette mise à jour)
create or replace function prive.cartes_commande_ardoise()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
declare lib text;
begin
  if new.paye and new.paye_mode is null then new.paye_mode := 'helloasso'; end if;
  if new.vente_id is null and coalesce(new.total, 0) > 0
     and ((new.paye and not old.paye and new.statut <> 'annulee') or (new.statut in ('imprimee', 'remise') and old.statut = 'nouvelle')) then
    select string_agg(case when l->>'code' = 'carte' then (l->>'qte') || ' carte' || case when (l->>'qte')::int > 1 then 's' else '' end
                              || case when (l->>'offertes')::int > 0 then ' (' || (l->>'offertes') || ' offerte' || case when (l->>'offertes')::int > 1 then 's' else '' end || ')' else '' end
                           when l->>'code' = 'mot_coach' then 'mot du coach' || case when (l->>'qte')::int > 1 then ' ×' || (l->>'qte') else '' end
                           else 'affiche ' || case when l->>'code' = 'affiche_a4' then 'A4' else 'A3' end || coalesce(' (' || (l->>'option') || ')', '') end, ' + ')
      into lib from jsonb_array_elements(new.detail_prix->'lignes') l where coalesce((l->>'dispo')::boolean, false);
    insert into public.boutique_ventes (personne_id, article_id, libelle, quantite, prix_unitaire, paye, paye_le, mode, note)
    values (new.personne_id, null, 'Cartes CLOC''ARENA : ' || coalesce(lib, 'commande'), 1, new.total,
            new.paye, new.paye_le, new.paye_mode, 'Commande cartes ' || left(new.id::text, 8))
    returning id into new.vente_id;
  elsif new.paye and not old.paye and new.vente_id is not null then
    update public.boutique_ventes set paye = true, paye_le = coalesce(new.paye_le, now()), mode = new.paye_mode where id = new.vente_id and not paye;
  elsif old.paye and not new.paye then new.vente_id := null; -- paiement noté par erreur : la vente est retirée juste après
  end if;
  return new;
end $function$;
create or replace function prive.cartes_vente_retirer()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
begin
  if old.paye and not new.paye and old.vente_id is not null then delete from public.boutique_ventes where id = old.vente_id; end if;
  return null;
end $function$;
drop trigger if exists cartes_vente_retirer on public.arena_cartes_commandes;
create trigger cartes_vente_retirer after update of paye on public.arena_cartes_commandes for each row execute function prive.cartes_vente_retirer();

-- ---------- les cases de Rôles et accès décident vraiment (module « boutique » et actions sur les commandes) ----------
drop policy if exists cmd_lire on public.arena_cartes_commandes;
create policy cmd_lire on public.arena_cartes_commandes for select to authenticated using (prive.a_acces((select auth.uid()), 'boutique') or personne_id in (select prive.mes_personnes()));
drop policy if exists cmd_creer on public.arena_cartes_commandes;
create policy cmd_creer on public.arena_cartes_commandes for insert to authenticated with check (statut = 'nouvelle' and (prive.a_acces((select auth.uid()), 'boutique') or personne_id in (select prive.mes_personnes())));
drop policy if exists cmd_gerer on public.arena_cartes_commandes;
create policy cmd_gerer on public.arena_cartes_commandes for update to authenticated using (prive.a_acces((select auth.uid()), 'boutique')) with check (prive.a_acces((select auth.uid()), 'boutique'));
drop policy if exists cmd_effacer on public.arena_cartes_commandes;
create policy cmd_effacer on public.arena_cartes_commandes for delete to authenticated using (not paye and prive.a_acces((select auth.uid()), 'boutique') and prive.a_acces((select auth.uid()), 'cmd_preparer'));

drop policy if exists ba_equipe on public.boutique_articles;
create policy ba_equipe on public.boutique_articles for all to authenticated using (prive.a_acces((select auth.uid()), 'boutique')) with check (prive.a_acces((select auth.uid()), 'boutique'));
drop policy if exists bv_equipe on public.boutique_ventes;
create policy bv_equipe on public.boutique_ventes for all to authenticated using (prive.a_acces((select auth.uid()), 'boutique')) with check (prive.a_acces((select auth.uid()), 'boutique'));
drop policy if exists bm_equipe on public.boutique_mouvements;
create policy bm_equipe on public.boutique_mouvements for all to authenticated using (prive.a_acces((select auth.uid()), 'boutique')) with check (prive.a_acces((select auth.uid()), 'boutique'));
drop policy if exists bp_equipe on public.boutique_promos;
create policy bp_equipe on public.boutique_promos for all to authenticated using (prive.a_acces((select auth.uid()), 'boutique')) with check (prive.a_acces((select auth.uid()), 'boutique'));
drop policy if exists bo_equipe on public.boutique_options;
create policy bo_equipe on public.boutique_options for all to authenticated using (prive.a_acces((select auth.uid()), 'boutique')) with check (prive.a_acces((select auth.uid()), 'boutique'));

-- imprimer : stats du joueur, puis effacement de la photo, pour toute personne autorisée à préparer
drop policy if exists arena_cartes_perso_preparer on public.arena_cartes_perso;
create policy arena_cartes_perso_preparer on public.arena_cartes_perso for delete to authenticated using (prive.a_acces((select auth.uid()), 'cmd_preparer'));
drop policy if exists cartes_effacer_preparer on storage.objects;
create policy cartes_effacer_preparer on storage.objects for delete to authenticated using (bucket_id = 'cartes' and prive.a_acces((select auth.uid()), 'cmd_preparer'));
create or replace function public.arena_tweener_palier(p uuid)
 returns jsonb
 language plpgsql stable security definer set search_path to ''
as $function$
begin
  if not (prive.est_staff() or prive.a_acces(auth.uid(), 'cmd_preparer')) then raise exception 'acces refuse'; end if;
  return prive.arena_tweener_palier_calc(p);
end;
$function$;
create or replace function public.arena_tweener_carte(p uuid)
 returns jsonb
 language plpgsql stable security definer set search_path to ''
as $function$
declare
  aujourdhui date := (now() at time zone 'Europe/Paris')::date;
  r record;
begin
  if not (prive.est_staff() or prive.a_acces(auth.uid(), 'cmd_preparer')) then raise exception 'acces refuse'; end if;
  select * into r from public.arena_tweener_rangs(aujourdhui) x where x.personne_id = p;
  return jsonb_build_object(
    'jour', aujourdhui,
    'points', coalesce(r.points, 0), 'matchs', coalesce(r.matchs, 0), 'victoires', coalesce(r.victoires, 0),
    'rang_general', r.rang_general, 'rang_niveau', r.rang_niveau, 'rang_sexe', r.rang_sexe,
    'niveau', r.niveau, 'sexe', r.sexe,
    'meilleur_general', (select jsonb_build_object('rang', h.rang_general, 'jour', h.jour) from public.arena_tweener_hist h
                          where h.personne_id = p order by h.rang_general, h.jour desc limit 1),
    'meilleur_niveau', (select jsonb_build_object('rang', h.rang_niveau, 'jour', h.jour, 'niveau', h.niveau) from public.arena_tweener_hist h
                          where h.personne_id = p and h.rang_niveau is not null order by h.rang_niveau, h.jour desc limit 1),
    'meilleur_sexe', (select jsonb_build_object('rang', h.rang_sexe, 'jour', h.jour) from public.arena_tweener_hist h
                          where h.personne_id = p and h.rang_sexe is not null order by h.rang_sexe, h.jour desc limit 1)
  );
end;
$function$;
-- noms des joueurs qui ont une commande (sans ouvrir les fiches des adhérents)
create or replace function public.arena_cartes_joueurs()
 returns table (id uuid, prenom text, nom text, niveau_arena text, sexe text)
 language sql stable security definer set search_path to ''
as $function$
  select p.id, p.prenom, p.nom, p.niveau_arena::text, p.sexe::text from public.personnes p
   where prive.a_acces(auth.uid(), 'boutique') and p.id in (select c.personne_id from public.arena_cartes_commandes c);
$function$;
revoke all on function public.arena_cartes_joueurs() from public, anon;
grant execute on function public.arena_cartes_joueurs() to authenticated;

create or replace function public.arena_cartes_annuler(p_commande uuid)
 returns boolean
 language plpgsql security definer set search_path to ''
as $function$
declare c public.arena_cartes_commandes; fin timestamptz;
begin
  select * into c from public.arena_cartes_commandes where id = p_commande for update;
  if c.id is null then raise exception 'commande introuvable'; end if;
  if not (prive.a_acces(auth.uid(), 'cmd_preparer') or c.personne_id in (select prive.mes_personnes())) then raise exception 'non autorisé'; end if;
  if c.paye then raise exception 'commande déjà payée : contacte le club'; end if;
  if c.statut <> 'nouvelle' then raise exception 'commande déjà imprimée : contacte le club'; end if;
  select max((x->>'le')::timestamptz) + interval '16 minutes' into fin from jsonb_array_elements(c.paiement_liens) x;
  if fin > now() then
    -- « payée » : mot reconnu par l'appli pour afficher le message tel quel
    raise exception 'Page de paiement encore ouverte. Si la commande n''est pas payée, réessaie dans % min', ceil(extract(epoch from fin - now()) / 60)::int;
  end if;
  if fin is null then delete from public.arena_cartes_commandes where id = c.id;
  else update public.arena_cartes_commandes set statut = 'annulee', traitee_le = now(), traitee_par = auth.uid() where id = c.id; end if;
  return true;
end $function$;

-- 7 jours au lieu de 24 h ; les cartes enregistrées avant la mise à jour gardent la durée annoncée à la famille (24 h)
create or replace function public.arena_cartes_perimees()
 returns table (personne_id uuid, carte text, photo_path text)
 language sql stable security definer set search_path to ''
as $function$
  select p.personne_id, p.carte, p.photo_path from public.arena_cartes_perso p
  where p.maj_le < now() - case when p.maj_le < '2026-12-08 09:45+01' then interval '24 hours' else interval '7 days' end
    and (prive.est_staff() or p.personne_id in (select prive.mes_personnes()))
    and not exists (select 1 from public.arena_cartes_commandes c, jsonb_array_elements(c.items) i
                    where c.personne_id = p.personne_id and c.statut = 'nouvelle' and i->>'carte' = p.carte);
$function$;
