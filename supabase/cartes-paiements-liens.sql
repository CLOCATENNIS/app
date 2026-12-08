-- Paiement en ligne des cartes : aucun paiement perdu (demande de Dorian du 08/12/2026, 02h37)
-- 1. Chaque page de paiement HelloAsso ouverte est gardée (avant : la nouvelle remplaçait l'ancienne, et un paiement fait sur l'ancienne n'était pas reconnu).
-- 2. Une commande ne peut pas être retirée dans les 16 minutes qui suivent l'ouverture d'une page de paiement (la page HelloAsso vit 15 minutes).
--    Ensuite elle passe en « annulée » au lieu d'être effacée : un paiement tardif retrouve toujours sa commande.
-- 3. Commande payée deux fois, ou payée alors qu'elle est annulée : notification dans la cloche de la direction.
alter table public.arena_cartes_commandes
  add column if not exists paiement_liens jsonb not null default '[]'::jsonb; -- [{ci, le, order}] : ci = page HelloAsso, order = commande HelloAsso payée

-- reprise des commandes existantes (paiement_ref = ci:<page> ou ci:<page>|order:<commande>)
update public.arena_cartes_commandes set paiement_liens = jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
    'ci', substring(paiement_ref from '^ci:([^|]+)'), 'le', created_at, 'order', substring(paiement_ref from '\|order:(.+)$'))))
 where paiement_ref like 'ci:%' and paiement_liens = '[]'::jsonb;

-- une famille ne peut pas rattacher elle-même un paiement à sa commande
create or replace function prive.cartes_commande_prix()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
begin
  new.detail_prix := prive.cartes_devis(new.items, new.affiche, new.affiche_option);
  new.total := (new.detail_prix->>'total')::numeric;
  new.paiement_liens := '[]'::jsonb;
  if not coalesce(prive.est_staff(), false) then new.paye := false; new.paye_le := null; new.paiement_ref := null; new.vente_id := null; end if;
  return new;
end $function$;

-- page de paiement ouverte : enregistrée AVANT d'être donnée à la famille ; faux = commande retirée, annulée ou payée entre-temps
create or replace function public.cartes_lien_ajouter(p_commande uuid, p_ci text)
 returns boolean
 language plpgsql security definer set search_path to ''
as $function$
begin
  update public.arena_cartes_commandes
     set paiement_liens = paiement_liens || jsonb_build_array(jsonb_build_object('ci', p_ci, 'le', now())), paiement_ref = 'ci:' || p_ci
   where id = p_commande and not paye and statut <> 'annulee';
  return found;
end $function$;

-- paiement vérifié chez HelloAsso : 'paye' | 'deja' | 'double' | 'annulee'
create or replace function public.cartes_paiement_recu(p_commande uuid, p_ci text, p_order text)
 returns text
 language plpgsql security definer set search_path to ''
as $function$
declare c public.arena_cartes_commandes; l jsonb; etat text; qui text;
begin
  select * into c from public.arena_cartes_commandes where id = p_commande for update;
  if c.id is null then raise exception 'commande introuvable'; end if;
  select x into l from jsonb_array_elements(c.paiement_liens) x where x->>'ci' = p_ci;
  if l is null then raise exception 'page de paiement inconnue'; end if;
  if l ? 'order' then return 'deja'; end if;
  etat := case when c.paye then 'double' when c.statut = 'annulee' then 'annulee' else 'paye' end;
  update public.arena_cartes_commandes set
    paiement_liens = (select jsonb_agg(case when x->>'ci' = p_ci then x || jsonb_build_object('order', p_order) else x end order by n)
                        from jsonb_array_elements(c.paiement_liens) with ordinality t(x, n)),
    paye = true, paye_le = coalesce(c.paye_le, now()),
    paiement_ref = case when c.paye then c.paiement_ref else 'ci:' || p_ci || '|order:' || p_order end
   where id = c.id;
  if etat in ('double', 'annulee') then
    select p.prenom || ' ' || p.nom into qui from public.personnes p where p.id = c.personne_id;
    insert into public.notifications (user_id, titre, texte, url, cle)
    select distinct r.user_id, case etat when 'double' then 'Commande de cartes payée deux fois' else 'Commande de cartes annulée mais payée' end,
           coalesce(qui, 'Joueur') || ' · ' || replace(to_char(c.total, 'FM9990.00'), '.', ',') || ' € · HelloAsso n° ' || p_order
             || case etat when 'double' then ' : un paiement à rembourser dans HelloAsso.' else ' : à rembourser dans HelloAsso, ou à voir avec la famille.' end,
           '/app/gestion/#/arena/tweener', 'cartes-paiement:' || p_order
      from public.responsabilites r where r.role = 'direction' and r.groupe_id is null
    on conflict (user_id, cle) where cle is not null do nothing;
  end if;
  return etat;
end $function$;

-- réservées au serveur (fonction helloasso)
revoke all on function public.cartes_lien_ajouter(uuid, text) from public, anon, authenticated;
revoke all on function public.cartes_paiement_recu(uuid, text, text) from public, anon, authenticated;
grant execute on function public.cartes_lien_ajouter(uuid, text) to service_role;
grant execute on function public.cartes_paiement_recu(uuid, text, text) to service_role;

create or replace function public.arena_cartes_annuler(p_commande uuid)
 returns boolean
 language plpgsql security definer set search_path to ''
as $function$
declare c public.arena_cartes_commandes; fin timestamptz;
begin
  select * into c from public.arena_cartes_commandes where id = p_commande for update;
  if c.id is null then raise exception 'commande introuvable'; end if;
  if not (prive.est_staff() or c.personne_id in (select prive.mes_personnes())) then raise exception 'non autorisé'; end if;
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
