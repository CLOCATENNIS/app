-- Tickets de tombola : régler sa réservation en ligne (demande de Dorian du 08/12/2026, 10h20)
-- Seul le règlement passe par HelloAsso. Les tickets papier sont remis au club et le tirage se fait sur place, comme avant.
alter table public.fetes add column if not exists paiement_en_ligne boolean not null default false; -- réglage de la fête
alter table public.tombola_commandes
  add column if not exists paiement_liens jsonb not null default '[]'::jsonb, -- [{ci, le, montant, order}] : pages HelloAsso ouvertes
  add column if not exists remis_le timestamptz;                             -- tickets papier remis (payés en ligne : à remettre ensuite)
update public.tombola_commandes set remis_le = coalesce(paye_le, now()) where statut = 'paye' and remis_le is null;
update public.fetes set paiement_en_ligne = true where edition = 'noel-2026';

create or replace function prive.tombola_avant()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
declare dernier int;
begin
  new.offerts := coalesce(new.offerts, 0);
  if tg_op = 'INSERT' or new.nb is distinct from old.nb or new.offerts is distinct from old.offerts then
    new.montant := prive.tombola_montant(new.edition, new.nb - new.offerts);
  end if;
  if tg_op = 'INSERT' then new.paiement_liens := '[]'::jsonb; end if;
  if tg_op = 'UPDATE' then
    -- payé en ligne : le montant et l'état « payé » ne se changent pas (annuler reste possible, après remboursement dans HelloAsso)
    if old.statut = 'paye' and old.mode = 'helloasso' and (new.montant is distinct from old.montant or new.statut = 'reserve' or (new.statut = 'paye' and new.mode is distinct from old.mode)) then raise exception 'tickets payés en ligne'; end if;
    -- page HelloAsso ouverte (elle vit 15 minutes) : on ne change ni le montant ni l'état « réservé » en « annulé »
    if old.statut = 'reserve' and (new.statut = 'annule' or new.montant is distinct from old.montant)
       and exists (select 1 from jsonb_array_elements(old.paiement_liens) x where not x ? 'order' and (x->>'le')::timestamptz > now() - interval '16 minutes') then
      raise exception 'paiement en ligne en cours : réessaie dans 15 minutes';
    end if;
  end if;
  if tg_op = 'UPDATE' and new.statut = 'paye' and new.nb is distinct from old.nb then
    new.numeros := null;
  end if;
  if new.statut = 'paye' and new.numeros is null then
    perform pg_advisory_xact_lock(hashtext('tombola:' || new.edition));
    select coalesce(max(n), 0) into dernier
      from public.tombola_commandes c, unnest(c.numeros) n where c.edition = new.edition and c.id <> new.id;
    new.numeros := array(select generate_series(dernier + 1, dernier + new.nb));
    new.paye_le := coalesce(new.paye_le, now());
  end if;
  -- payé au club : les tickets papier sont donnés tout de suite
  if new.statut = 'paye' and (tg_op = 'INSERT' or old.statut <> 'paye') then new.remis_le := case when new.mode = 'helloasso' then null else now() end; end if;
  if new.statut <> 'paye' and tg_op = 'UPDATE' and old.statut = 'paye' then
    new.numeros := null; new.paye_le := null; new.remis_le := null;
  end if;
  return new;
end $function$;

-- ce que la fonction helloasso doit savoir avant d'ouvrir une page ; « erreur » = message pour la famille
create or replace function public.tombola_a_payer(p_id uuid, p_user uuid, p_jeton uuid)
 returns jsonb
 language plpgsql stable security definer set search_path to ''
as $function$
declare c public.tombola_commandes; f public.fetes;
begin
  select * into c from public.tombola_commandes where id = p_id;
  if c.id is null or not (c.user_id is not distinct from p_user or (p_jeton is not null and c.jeton = p_jeton)) then return jsonb_build_object('erreur', 'réservation introuvable'); end if;
  if c.statut = 'paye' then return jsonb_build_object('id', c.id, 'deja', true); end if;
  select * into f from public.fetes where edition = c.edition;
  return jsonb_build_object('id', c.id, 'nb', c.nb, 'montant', c.montant, 'titre', f.titre, 'edition', c.edition, 'erreur', case
    when c.statut <> 'reserve' then 'réservation annulée'
    when not f.actif or not f.paiement_en_ligne then 'paiement en ligne fermé : règle au club house'
    when f.tirage_publie or now() >= f.debut then 'la fête a commencé : règle sur place'
    when prive.compte_jeune(p_user) then 'compte jeune : règle au club house avec tes parents'
    when not c.montant > 0 then 'rien à payer' end);
end $function$;

create or replace function public.tombola_lien_ajouter(p_id uuid, p_ci text, p_montant numeric)
 returns boolean
 language plpgsql security definer set search_path to ''
as $function$
begin
  update public.tombola_commandes set paiement_liens = paiement_liens || jsonb_build_array(jsonb_build_object('ci', p_ci, 'le', now(), 'montant', p_montant))
   where id = p_id and statut = 'reserve' and montant = p_montant;
  return found;
end $function$;

-- paiement vérifié chez HelloAsso : 'paye' | 'deja' | 'double' | 'annulee'
create or replace function public.tombola_paiement_recu(p_id uuid, p_ci text, p_order text)
 returns text
 language plpgsql security definer set search_path to ''
as $function$
declare c public.tombola_commandes; l jsonb; etat text; liens jsonb;
begin
  select * into c from public.tombola_commandes where id = p_id for update;
  if c.id is null then raise exception 'réservation introuvable'; end if;
  select x into l from jsonb_array_elements(c.paiement_liens) x where x->>'ci' = p_ci;
  if l is null then raise exception 'page de paiement inconnue'; end if;
  if l ? 'order' then return 'deja'; end if;
  etat := case c.statut when 'paye' then 'double' when 'annule' then 'annulee' else 'paye' end;
  select jsonb_agg(case when x->>'ci' = p_ci then x || jsonb_build_object('order', p_order) else x end order by n) into liens from jsonb_array_elements(c.paiement_liens) with ordinality t(x, n);
  if etat = 'paye' then update public.tombola_commandes set paiement_liens = liens, statut = 'paye', mode = 'helloasso' where id = c.id;
  else
    update public.tombola_commandes set paiement_liens = liens where id = c.id;
    insert into public.notifications (user_id, titre, texte, url, cle)
    select distinct r.user_id, case etat when 'double' then 'Tickets de tombola payés deux fois' else 'Tickets de tombola annulés mais payés' end,
           c.nom || ' · ' || replace(to_char((l->>'montant')::numeric, 'FM9990.00'), '.', ',') || ' € · HelloAsso n° ' || p_order || ' : à rembourser dans HelloAsso, ou à voir avec la famille.',
           '/app/gestion/#/fetes/tombola', 'tombola-paiement:' || p_order
      from public.responsabilites r where r.role = 'direction' and r.groupe_id is null
    on conflict (user_id, cle) where cle is not null do nothing;
  end if;
  return etat;
end $function$;
-- réservées au serveur (fonction helloasso)
revoke all on function public.tombola_a_payer(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.tombola_lien_ajouter(uuid, text, numeric) from public, anon, authenticated;
revoke all on function public.tombola_paiement_recu(uuid, text, text) from public, anon, authenticated;
grant execute on function public.tombola_a_payer(uuid, uuid, uuid) to service_role;
grant execute on function public.tombola_lien_ajouter(uuid, text, numeric) to service_role;
grant execute on function public.tombola_paiement_recu(uuid, text, text) to service_role;

create or replace function public.fete_ma_reponse(p_edition text, p_jeton uuid default null::uuid)
 returns json
 language sql stable security definer set search_path to ''
as $function$
  select json_build_object(
    'participation', (select json_build_object('id', p.id, 'jeton', p.jeton, 'nom', p.nom, 'contact', p.contact, 'groupe', p.groupe, 'avec_invites', p.avec_invites, 'photos', p.photos, 'email_photos', p.email_photos, 'annule', p.annule)
      from public.fete_participations p where p.edition = p_edition and ((p_jeton is not null and p.jeton = p_jeton) or (auth.uid() is not null and p.user_id = auth.uid()))
      order by p.maj_le desc limit 1),
    'tickets', coalesce((select json_agg(json_build_object('id', c.id, 'nb', c.nb, 'offerts', c.offerts, 'montant', c.montant, 'statut', c.statut, 'numeros', c.numeros, 'cree_le', c.cree_le,
        'en_ligne', c.mode = 'helloasso', 'remis', c.remis_le is not null, 'a_verifier', c.statut = 'reserve' and c.paiement_liens <> '[]'::jsonb) order by c.cree_le)
      from public.tombola_commandes c where c.edition = p_edition and c.statut <> 'annule' and ((p_jeton is not null and c.jeton = p_jeton) or (auth.uid() is not null and c.user_id = auth.uid()))), '[]'::json),
    'familles', (select count(*) from public.fete_participations p where p.edition = p_edition and not p.annule)
  );
$function$;
