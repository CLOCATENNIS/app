-- Boutique, lot 2 : panier, commandes, accord du parent, stock réservé, notification « commande prête » (go de Dorian, 08/12/2026, 10h34)
-- Tout est invisible pour les familles tant que la Boutique est fermée (boutique_reglages.ouverte) ; la direction peut tester.
--   panier     : en cours, rien n'est réservé
--   parent     : panier d'un compte jeune, envoyé à ses parents
--   paiement   : page HelloAsso ouverte (figé 16 minutes)
--   confirmee  : commande passée (payée, ou à payer au club)
-- Les cartes CLOC'ARENA et les tickets de tombola gardent leurs tables et leur gestion : la commande les regroupe pour un seul paiement.

-- ---------- tables ----------
create sequence if not exists public.boutique_numeros;
revoke all on sequence public.boutique_numeros from anon, authenticated;
create table if not exists public.boutique_commandes (
  id uuid primary key default gen_random_uuid(),
  numero bigint unique,                                             -- donné quand la commande est passée (pas aux simples paniers)
  user_id uuid references auth.users(id) on delete set null,
  nom text not null default '',                                     -- nom du compte, pour la gestion
  statut text not null default 'panier' check (statut in ('panier', 'parent', 'paiement', 'confirmee', 'annulee')),
  paiement text check (paiement in ('en_ligne', 'club')),
  total numeric not null default 0,                                 -- articles et cartes (les tickets sont à part)
  tickets jsonb not null default '[]'::jsonb,                       -- [{id, montant}] réservations de tombola réglées avec ce panier
  paye boolean not null default false, paye_le timestamptz,
  paye_mode text check (paye_mode in ('especes', 'cb', 'cheque', 'virement', 'autre', 'helloasso')),
  paiement_liens jsonb not null default '[]'::jsonb,                -- [{ci, le, montant, empreinte, order}] pages HelloAsso ouvertes
  fige_le timestamptz,                                              -- paiement en cours de préparation
  a_rembourser numeric not null default 0 check (a_rembourser >= 0), rembourse_le timestamptz,
  created_at timestamptz not null default now(), maj_le timestamptz not null default now(), confirmee_le timestamptz
);
create unique index if not exists boutique_un_panier on public.boutique_commandes (user_id) where statut in ('panier', 'parent', 'paiement');
create table if not exists public.boutique_lignes (
  id uuid primary key default gen_random_uuid(),
  commande_id uuid not null references public.boutique_commandes(id) on delete cascade,
  article_id uuid references public.boutique_articles(id) on delete set null,
  variante_id uuid references public.boutique_variantes(id) on delete set null,
  libelle text not null, quantite integer not null check (quantite between 1 and 50),
  prix_unitaire numeric not null default 0, montant numeric not null default 0, promo text,
  offertes integer not null default 0, remisees integer not null default 0, prix_remise numeric not null default 0,
  etat text not null default 'panier' check (etat in ('panier', 'a_preparer', 'prete', 'remise', 'annulee')),
  etat_le timestamptz, etat_par uuid, created_at timestamptz not null default now()
);
create index if not exists boutique_lignes_commande on public.boutique_lignes (commande_id);
create index if not exists boutique_lignes_article on public.boutique_lignes (article_id);
create unique index if not exists boutique_lignes_unique on public.boutique_lignes (commande_id, article_id, coalesce(variante_id, '00000000-0000-0000-0000-000000000000'::uuid)) where etat = 'panier';
alter table public.boutique_ventes add column if not exists ligne_id uuid references public.boutique_lignes(id) on delete set null;
create index if not exists boutique_ventes_ligne on public.boutique_ventes (ligne_id) where ligne_id is not null;
alter table public.arena_cartes_commandes add column if not exists commande_id uuid references public.boutique_commandes(id) on delete set null;
create index if not exists arena_cartes_commandes_commande on public.arena_cartes_commandes (commande_id) where commande_id is not null;
alter table public.arena_cartes_commandes drop constraint if exists arena_cartes_commandes_statut_check;
alter table public.arena_cartes_commandes add constraint arena_cartes_commandes_statut_check check (statut in ('panier', 'nouvelle', 'imprimee', 'remise', 'annulee'));

-- les familles passent uniquement par les fonctions ci-dessous ; l'équipe lit les commandes passées
do $$ declare t text; begin
  foreach t in array array['boutique_commandes', 'boutique_lignes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop trigger if exists zz_journal on public.%I', t);
  end loop;
end $$;
drop policy if exists lire on public.boutique_commandes;
create policy lire on public.boutique_commandes for select to authenticated using (statut in ('confirmee', 'annulee') and prive.a_acces((select auth.uid()), 'boutique'));
drop policy if exists lire on public.boutique_lignes;
create policy lire on public.boutique_lignes for select to authenticated using (etat <> 'panier' and prive.a_acces((select auth.uid()), 'boutique'));

-- ---------- petits outils ----------
create or replace function prive.panier_ouvert(uid uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select uid is not null and (prive.direction_de(uid) or (select r.ouverte from public.boutique_reglages r) and exists (select 1 from public.comptes c where c.user_id = uid and (c.foyer_id is not null or c.personne_id is not null)));
$$;
-- comptes des parents d'un compte jeune (même foyer, comptes adultes)
create or replace function prive.parents_de_compte(uid uuid) returns uuid[]
language sql stable security definer set search_path to '' as $$
  select coalesce(array_agg(distinct c.user_id), '{}') from public.comptes cj
    join public.personnes p on p.id = cj.personne_id join public.comptes c on c.foyer_id = p.foyer_id and c.user_id <> uid
   where cj.user_id = uid and p.foyer_id is not null and prive.compte_jeune(uid) and not prive.compte_jeune(c.user_id) and p.id in (select prive.personnes_du_compte(c.user_id));
$$;
create or replace function prive.lien_ouvert(liens jsonb) returns boolean
language sql stable set search_path to '' as $$
  select exists (select 1 from jsonb_array_elements(liens) x where not x ? 'order' and (x->>'le')::timestamptz > now() - interval '16 minutes');
$$;
-- cloche de l'appli et notification sur le téléphone ; ne bloque jamais l'action en cours
create or replace function prive.prevenir(p_users uuid[], p_titre text, p_texte text, p_url text, p_cle text) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if coalesce(array_length(p_users, 1), 0) = 0 then return; end if;
  perform public.notif_ajouter(p_users, p_titre, p_texte, p_url, p_cle);
  perform net.http_post(url := 'https://ccvfdsriogqerdcopuuv.supabase.co/functions/v1/arena-push',
    body := jsonb_build_object('envois', jsonb_build_array(jsonb_build_object('users', to_jsonb(p_users), 'titre', p_titre, 'texte', left(p_texte, 200), 'url', p_url, 'tag', p_cle))),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select valeur from prive.reglages where cle = 'cron_secret')), timeout_milliseconds := 20000);
exception when others then null;
end $$;
create or replace function prive.direction_comptes() returns uuid[]
language sql stable security definer set search_path to '' as $$ select coalesce(array_agg(distinct user_id), '{}') from public.responsabilites where role = 'direction' and groupe_id is null; $$;
-- nom affiché dans la gestion : compte et famille
create or replace function prive.nom_commande(uid uuid) returns text
language sql stable security definer set search_path to '' as $$
  select left(coalesce(prive.nom_compte(uid), 'Membre') || coalesce((select ' (famille ' || f.nom || ')' from public.comptes c join public.foyers f on f.id = c.foyer_id where c.user_id = uid and coalesce(trim(f.nom), '') <> ''), ''), 120);
$$;
create or replace function prive.eur(n numeric) returns text language sql immutable set search_path to '' as $$ select replace(to_char(n, 'FM99990.00'), '.', ',') || ' €'; $$;

-- pièces disponibles : stock moins ce qui est réservé par les commandes pas encore payées (les payées sont déjà sorties du stock)
create or replace function prive.boutique_dispo(p_article uuid, p_variante uuid, p_sauf uuid default null) returns integer
language sql stable security definer set search_path to '' as $$
  select (case when p_variante is null then (select stock from public.boutique_articles where id = p_article) else (select stock from public.boutique_variantes where id = p_variante) end)
    - coalesce((select sum(l.quantite) from public.boutique_lignes l join public.boutique_commandes c on c.id = l.commande_id
        where l.article_id = p_article and l.variante_id is not distinct from p_variante and l.etat <> 'annulee' and not c.paye and c.id is distinct from p_sauf
          and (c.statut = 'confirmee' or (c.statut = 'paiement' and (prive.lien_ouvert(c.paiement_liens) or c.fige_le > now() - interval '2 minutes')))), 0)::integer;
$$;

-- ---------- prix des cartes : la promo compte toutes les cartes du panier, même pour plusieurs enfants ----------
drop function if exists prive.cartes_devis(jsonb, text, uuid);
create or replace function prive.cartes_devis(p_items jsonb, p_affiche text, p_option uuid default null::uuid, p_avant integer default 0)
 returns jsonb
 language plpgsql stable security definer set search_path to ''
as $function$
declare
  q_carte int; q_mot int; c text; q int; av int; a public.boutique_articles; pr public.boutique_promos; op public.boutique_options;
  lignes jsonb := '[]'::jsonb; total numeric := 0; complet boolean := true; offre jsonb := '{}'::jsonb;
  offertes int; nr int; montant numeric; promo text; ligne jsonb;
begin
  select coalesce(jsonb_object_agg(x.code, jsonb_build_object('actif', x.actif, 'prix', x.prix, 'promo',
           (select case when p.type = 'offerte' then p.seuil || ' achetée' || case when p.seuil > 1 then 's' else '' end || ' = 1 offerte'
                        else '-' || trim(to_char(p.valeur, 'FM990.##')) || ' % dès la ' || p.seuil || case when p.seuil = 1 then 're' else 'e' end end
              from prive.promo_article(x.id) p where p.id is not null),
           'options', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'libelle', o.libelle, 'supplement', o.supplement) order by o.ordre, o.libelle), '[]'::jsonb)
              from public.boutique_options o where o.article_id = x.id and o.actif))), '{}'::jsonb)
    into offre from public.boutique_articles x where x.code in ('carte', 'mot_coach', 'affiche_a4', 'affiche_a3');
  select coalesce(sum(least(greatest(coalesce((i->>'qte')::int, 1), 1), 9)), 0),
         count(*) filter (where coalesce((i->>'mot')::boolean, false))
    into q_carte, q_mot
    from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) i;
  foreach c in array array['carte', 'mot_coach', 'affiche_a4', 'affiche_a3'] loop
    q := case c when 'carte' then q_carte when 'mot_coach' then q_mot
                when 'affiche_a4' then (p_affiche = 'A4')::int when 'affiche_a3' then (p_affiche = 'A3')::int end;
    if coalesce(q, 0) = 0 then continue; end if;
    av := case when c = 'carte' then greatest(coalesce(p_avant, 0), 0) else 0 end; -- cartes déjà comptées avant, dans le même panier
    select * into a from public.boutique_articles where code = c;
    if a.id is null or not a.actif then
      complet := false;
      lignes := lignes || jsonb_build_object('code', c, 'nom', coalesce(a.nom, c), 'qte', q, 'dispo', false);
      continue;
    end if;
    pr := prive.promo_article(a.id);
    offertes := 0; nr := 0; promo := null;
    if pr.id is not null and pr.type = 'offerte' then
      offertes := (av + q) / (pr.seuil + 1) - av / (pr.seuil + 1);
      promo := pr.seuil || ' achetée' || case when pr.seuil > 1 then 's' else '' end || ' = 1 offerte';
    elsif pr.id is not null and pr.type = 'remise' then
      nr := greatest(0, av + q - pr.seuil + 1) - greatest(0, av - pr.seuil + 1);
      promo := '-' || trim(to_char(pr.valeur, 'FM990.##')) || ' % dès la ' || pr.seuil || case when pr.seuil = 1 then 're' else 'e' end;
    end if;
    montant := round((q - offertes) * a.prix - nr * a.prix * coalesce(pr.valeur, 0) / 100, 2);
    ligne := jsonb_build_object('code', c, 'nom', a.nom, 'qte', q, 'pu', a.prix, 'dispo', true, 'offertes', offertes, 'remisees', nr, 'promo', promo);
    if c in ('affiche_a4', 'affiche_a3') and p_option is not null then
      select * into op from public.boutique_options where id = p_option and article_id = a.id and actif;
      if op.id is not null then montant := montant + op.supplement; ligne := ligne || jsonb_build_object('option', op.libelle, 'option_id', op.id, 'supplement', op.supplement); end if;
    end if;
    total := total + montant;
    lignes := lignes || (ligne || jsonb_build_object('montant', montant));
  end loop;
  return jsonb_build_object('lignes', lignes, 'total', total, 'complet', complet, 'offre', offre);
end $function$;

-- recalcule un panier avec les prix et promos du moment
create or replace function prive.panier_calculer(p_commande uuid) returns numeric
language plpgsql security definer set search_path to '' as $$
declare r record; pr public.boutique_promos; av integer; o integer; n integer; px numeric; rem numeric; t numeric; d jsonb;
begin
  for r in select l.id, l.quantite q, l.article_id, coalesce(v.prix, a.prix) pu, a.nom || coalesce(' · ' || v.libelle, '') lib,
                  coalesce(sum(l.quantite) over (partition by l.article_id order by l.created_at, l.id rows between unbounded preceding and 1 preceding), 0)::integer av
             from public.boutique_lignes l join public.boutique_articles a on a.id = l.article_id left join public.boutique_variantes v on v.id = l.variante_id
            where l.commande_id = p_commande and l.etat = 'panier' loop
    pr := prive.promo_article(r.article_id); o := 0; n := 0; rem := 0; av := r.av; px := r.pu;
    if pr.id is not null and pr.type = 'offerte' then o := (av + r.q) / (pr.seuil + 1) - av / (pr.seuil + 1);
    elsif pr.id is not null then n := greatest(0, av + r.q - pr.seuil + 1) - greatest(0, av - pr.seuil + 1); rem := round(px * (100 - pr.valeur) / 100, 2); end if;
    update public.boutique_lignes set prix_unitaire = px, offertes = o, remisees = n, prix_remise = rem, montant = (r.q - o - n) * px + n * rem, libelle = r.lib,
      promo = case when pr.id is null then null when pr.type = 'offerte' then pr.seuil || ' acheté' || case when pr.seuil > 1 then 's' else '' end || ' = 1 offert'
                   else '-' || trim(trailing '.' from to_char(pr.valeur, 'FM990.##')) || ' % dès le ' || pr.seuil || case when pr.seuil = 1 then 'er' else 'e' end end
     where id = r.id;
  end loop;
  av := 0;
  for r in select id, items, affiche, affiche_option from public.arena_cartes_commandes where commande_id = p_commande and statut = 'panier' order by created_at, id loop
    d := prive.cartes_devis(r.items, r.affiche, r.affiche_option, av);
    update public.arena_cartes_commandes set detail_prix = d, total = (d->>'total')::numeric where id = r.id;
    av := av + coalesce((select sum(least(greatest(coalesce((i->>'qte')::int, 1), 1), 9)) from jsonb_array_elements(r.items) i), 0)::integer;
  end loop;
  select coalesce((select sum(montant) from public.boutique_lignes where commande_id = p_commande and etat = 'panier'), 0)
       + coalesce((select sum(total) from public.arena_cartes_commandes where commande_id = p_commande and statut = 'panier'), 0) into t;
  update public.boutique_commandes set total = t, maj_le = now() where id = p_commande;
  return t;
end $$;

-- ce que contient exactement la commande : un paiement ne vaut que pour ce contenu-là
create or replace function prive.panier_empreinte(p_commande uuid) returns text
language sql stable security definer set search_path to '' as $$
  select md5(coalesce((select string_agg(l.article_id || ':' || coalesce(l.variante_id::text, '') || ':' || l.quantite || ':' || l.montant, ',' order by l.id) from public.boutique_lignes l where l.commande_id = p_commande and l.etat <> 'annulee'), '')
    || '|' || coalesce((select string_agg(a.id || ':' || a.total || ':' || md5(a.items::text || coalesce(a.affiche, '')), ',' order by a.id) from public.arena_cartes_commandes a where a.commande_id = p_commande and a.statut <> 'annulee'), '')
    || '|' || (select c.tickets::text from public.boutique_commandes c where c.id = p_commande));
$$;

-- le panier du compte connecté, prêt à être modifié (créé au besoin)
create or replace function prive.panier_modifier() returns public.boutique_commandes
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes; u uuid := auth.uid();
begin
  if not prive.panier_ouvert(u) then raise exception 'la boutique n''est pas encore ouverte'; end if;
  insert into public.boutique_commandes (user_id, nom) values (u, prive.nom_commande(u)) on conflict (user_id) where statut in ('panier', 'parent', 'paiement') do nothing;
  select * into c from public.boutique_commandes where user_id = u and statut in ('panier', 'parent', 'paiement') for update;
  if c.statut = 'paiement' and (prive.lien_ouvert(c.paiement_liens) or c.fige_le > now() - interval '1 minute') then raise exception 'paiement en cours : réessaie dans quelques minutes'; end if;
  if c.statut <> 'panier' then update public.boutique_commandes set statut = 'panier', paiement = null, tickets = '[]'::jsonb, fige_le = null where id = c.id returning * into c; end if;
  return c;
end $$;

-- ---------- ce que voit la famille ----------
create or replace function prive.commande_json(p_commande uuid) returns jsonb
language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('id', c.id, 'numero', c.numero, 'statut', c.statut, 'paiement', c.paiement, 'paye', c.paye, 'paye_mode', c.paye_mode, 'total', c.total, 'date', coalesce(c.confirmee_le, c.created_at),
    'tickets', c.tickets, 'a_rembourser', c.a_rembourser, 'a_verifier', not c.paye and exists (select 1 from jsonb_array_elements(c.paiement_liens) x where not x ? 'order'), 'en_cours', prive.lien_ouvert(c.paiement_liens),
    'qui', (select initcap(lower(p.prenom)) from public.comptes k join public.personnes p on p.id = k.personne_id where k.user_id = c.user_id),
    'lignes', (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'article', l.article_id, 'variante', l.variante_id, 'nom', l.libelle, 'image', a.images[1], 'qte', l.quantite, 'pu', l.prix_unitaire, 'montant', l.montant,
          'promo', case when l.offertes + l.remisees > 0 then l.promo end, 'offertes', l.offertes, 'etat', l.etat,
          'max', case when l.etat = 'panier' then case when a.stock_mode = 'reel' then greatest(0, prive.boutique_dispo(l.article_id, l.variante_id, c.id)) else 20 end end,
          'probleme', case when l.etat <> 'panier' then null when a.id is null or not a.actif or not a.en_boutique or coalesce(not v.actif, false) then 'N''est plus en vente'
                           when a.stock_mode = 'reel' and prive.boutique_dispo(l.article_id, l.variante_id, c.id) < l.quantite then case when prive.boutique_dispo(l.article_id, l.variante_id, c.id) <= 0 then 'Épuisé' else 'Il n''en reste que ' || prive.boutique_dispo(l.article_id, l.variante_id, c.id) end end)
          order by l.created_at, l.id), '[]'::jsonb) from public.boutique_lignes l left join public.boutique_articles a on a.id = l.article_id left join public.boutique_variantes v on v.id = l.variante_id where l.commande_id = c.id),
    'cartes', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'personne', x.personne_id, 'prenom', initcap(lower(p.prenom)), 'statut', x.statut, 'total', x.total, 'complet', (x.detail_prix->>'complet')::boolean, 'affiche', x.affiche, 'prix', x.detail_prix->'lignes',
          'items', (select jsonb_agg(jsonb_build_object('titre', coalesce(i->>'titre', 'Carte'), 'qte', coalesce((i->>'qte')::int, 1), 'mot', coalesce((i->>'mot')::boolean, false), 'photo', i->>'photo_path' is not null)) from jsonb_array_elements(x.items) i))
          order by x.created_at, x.id), '[]'::jsonb) from public.arena_cartes_commandes x join public.personnes p on p.id = x.personne_id where x.commande_id = c.id))
  from public.boutique_commandes c where c.id = p_commande;
$$;
create or replace function public.panier_lire() returns jsonb
language plpgsql security definer set search_path to '' as $$
declare u uuid := auth.uid(); c public.boutique_commandes; enfants uuid[];
begin
  if u is null then return jsonb_build_object('ouvert', false); end if;
  select array_agg(k.user_id) into enfants from public.comptes k join public.comptes m on m.user_id = u and m.foyer_id is not null join public.personnes p on p.id = k.personne_id and p.foyer_id = m.foyer_id
   where k.user_id <> u and u = any(prive.parents_de_compte(k.user_id));
  -- boutique refermée : seules les commandes déjà passées restent visibles
  if not prive.panier_ouvert(u) then
    return jsonb_build_object('ouvert', false, 'retrait', (select page->>'retrait' from public.boutique_reglages), 'commandes', (select coalesce(jsonb_agg(prive.commande_json(k.id) order by k.confirmee_le desc), '[]'::jsonb) from public.boutique_commandes k where (k.user_id = u or k.user_id = any(enfants)) and k.statut = 'confirmee'));
  end if;
  -- cartes personnalisées gardées 7 jours dans le panier (décision du 08/12), puis prix du moment
  for c in select * from public.boutique_commandes where statut in ('panier', 'parent') and (user_id = u or user_id = any(enfants)) for update skip locked loop
    delete from public.arena_cartes_commandes where commande_id = c.id and statut = 'panier' and created_at < now() - interval '7 days';
    perform prive.panier_calculer(c.id);
  end loop;
  return jsonb_build_object('ouvert', true, 'jeune', prive.compte_jeune(u), 'parents', coalesce(array_length(prive.parents_de_compte(u), 1), 0),
    'retrait', (select page->>'retrait' from public.boutique_reglages),
    'panier', (select prive.commande_json(k.id) from public.boutique_commandes k where k.user_id = u and k.statut in ('panier', 'parent', 'paiement')),
    'tickets', case when prive.compte_jeune(u) then '[]'::jsonb else (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'nb', t.nb, 'montant', t.montant, 'titre', f.titre, 'edition', f.edition, 'debut', f.debut) order by t.cree_le), '[]'::jsonb)
        from public.tombola_commandes t join public.fetes f on f.edition = t.edition
       where t.user_id = u and t.statut = 'reserve' and t.montant > 0 and f.actif and f.paiement_en_ligne and not f.tirage_publie and now() < f.debut) end,
    'demandes', (select coalesce(jsonb_agg(prive.commande_json(k.id) order by k.maj_le), '[]'::jsonb) from public.boutique_commandes k where k.user_id = any(enfants) and k.statut in ('parent', 'paiement')),
    'commandes', (select coalesce(jsonb_agg(prive.commande_json(y.id) order by y.confirmee_le desc), '[]'::jsonb) from (select k.id, k.confirmee_le from public.boutique_commandes k
        where (k.user_id = u or k.user_id = any(enfants)) and k.statut in ('confirmee', 'annulee') order by k.confirmee_le desc limit 20) y));
end $$;

-- ---------- remplir le panier ----------
-- p_ajouter : vrai = en plus de ce qui y est déjà, faux = quantité exacte (0 retire la ligne)
create or replace function public.panier_article(p_article uuid, p_variante uuid, p_quantite integer, p_ajouter boolean default false) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes; a public.boutique_articles; v public.boutique_variantes; l public.boutique_lignes; q integer; m integer;
begin
  c := prive.panier_modifier();
  select * into l from public.boutique_lignes where commande_id = c.id and article_id = p_article and variante_id is not distinct from p_variante and etat = 'panier';
  q := case when p_ajouter then coalesce(l.quantite, 0) + coalesce(p_quantite, 0) else coalesce(p_quantite, 0) end;
  if q <= 0 then delete from public.boutique_lignes where id = l.id; return public.panier_lire(); end if;
  select * into a from public.boutique_articles where id = p_article;
  if a.id is null or not a.actif or not a.en_boutique or a.code is not null or a.type not in ('produit', 'service') then raise exception 'cet article n''est plus en vente'; end if;
  if p_variante is null then
    if exists (select 1 from public.boutique_variantes where article_id = a.id) then raise exception 'choisis d''abord : %', lower(coalesce(a.choix_nom, 'modèle')); end if;
  else
    select * into v from public.boutique_variantes where id = p_variante and article_id = a.id and actif;
    if v.id is null then raise exception 'ce choix n''est plus en vente'; end if;
  end if;
  m := case when a.stock_mode = 'reel' then prive.boutique_dispo(a.id, v.id, c.id) else 20 end;
  if m <= 0 then raise exception 'article épuisé'; end if;
  if q > m then raise exception 'pas plus de % disponible%', m, case when m > 1 then 's' else '' end; end if;
  if l.id is null then
    if (select count(*) from public.boutique_lignes where commande_id = c.id) >= 40 then raise exception 'panier plein'; end if;
    insert into public.boutique_lignes (commande_id, article_id, variante_id, libelle, quantite) values (c.id, a.id, v.id, a.nom, q);
  else update public.boutique_lignes set quantite = q where id = l.id; end if;
  return public.panier_lire();
end $$;

-- carte personnalisée dans le studio (ou cartes de coachs) ; regroupée avec les autres cartes du même joueur
create or replace function public.panier_carte(p_personne uuid, p_items jsonb, p_affiche text, p_option uuid, p_note text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes; x public.arena_cartes_commandes;
begin
  c := prive.panier_modifier();
  if not (p_personne in (select prive.mes_personnes())) then raise exception 'non autorisé'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 20 then raise exception 'carte invalide'; end if;
  if exists (select 1 from jsonb_array_elements(p_items) i where i->>'photo_path' is not null and split_part(i->>'photo_path', '/', 1) <> p_personne::text) then raise exception 'photo invalide'; end if;
  select * into x from public.arena_cartes_commandes k where k.commande_id = c.id and k.statut = 'panier' and k.personne_id = p_personne and (k.affiche is null or p_affiche is null)
     and jsonb_array_length(k.items) + jsonb_array_length(p_items) <= 20
     and not exists (select 1 from jsonb_array_elements(k.items) i, jsonb_array_elements(p_items) j where i->>'carte' = j->>'carte') order by k.created_at limit 1;
  if x.id is not null then
    update public.arena_cartes_commandes set items = x.items || p_items, affiche = coalesce(x.affiche, p_affiche), affiche_option = coalesce(x.affiche_option, p_option), note = left(nullif(concat_ws(' · ', x.note, nullif(trim(p_note), '')), ''), 300) where id = x.id;
  else
    -- la même carte refaite remplace l'ancienne version
    delete from public.arena_cartes_commandes k where k.commande_id = c.id and k.statut = 'panier' and k.personne_id = p_personne and jsonb_array_length(k.items) = 1 and k.affiche is not distinct from p_affiche
       and jsonb_array_length(p_items) = 1 and k.items->0->>'carte' = p_items->0->>'carte';
    insert into public.arena_cartes_commandes (personne_id, items, affiche, affiche_option, note, statut, commande_id) values (p_personne, p_items, p_affiche, p_option, left(nullif(trim(p_note), ''), 300), 'panier', c.id);
  end if;
  return public.panier_lire();
end $$;
create or replace function public.panier_carte_retirer(p_id uuid) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes;
begin
  c := prive.panier_modifier();
  delete from public.arena_cartes_commandes where id = p_id and commande_id = c.id and statut = 'panier';
  return public.panier_lire();
end $$;

-- ---------- accord du parent ----------
create or replace function public.panier_demander() returns jsonb
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes; u uuid := auth.uid(); p uuid[]; n text;
begin
  if not prive.compte_jeune(u) then raise exception 'réservé aux comptes jeunes'; end if;
  p := prive.parents_de_compte(u);
  if coalesce(array_length(p, 1), 0) = 0 then raise exception 'aucun parent relié à ton compte : demande au club'; end if;
  c := prive.panier_modifier();
  if not exists (select 1 from public.boutique_lignes where commande_id = c.id) and not exists (select 1 from public.arena_cartes_commandes where commande_id = c.id and statut = 'panier') then raise exception 'ton panier est vide'; end if;
  perform prive.panier_calculer(c.id);
  update public.boutique_commandes set statut = 'parent', maj_le = now() where id = c.id returning * into c;
  select initcap(lower(x.prenom)) into n from public.comptes k join public.personnes x on x.id = k.personne_id where k.user_id = u;
  perform prive.prevenir(p, 'Panier à valider 🛍️', coalesce(n, 'Ton enfant') || ' te demande de valider son panier (' || prive.eur(c.total) || ').', '/app/#/panier', 'panier:' || c.id);
  return public.panier_lire();
end $$;
create or replace function public.panier_refuser(p_commande uuid) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes;
begin
  select * into c from public.boutique_commandes where id = p_commande for update;
  if c.id is null or not (auth.uid() = any(prive.parents_de_compte(c.user_id))) then raise exception 'non autorisé'; end if;
  if c.statut not in ('parent', 'paiement') then raise exception 'ce panier a changé'; end if;
  if prive.lien_ouvert(c.paiement_liens) then raise exception 'paiement en cours : réessaie dans quelques minutes'; end if;
  update public.boutique_commandes set statut = 'panier', paiement = null, fige_le = null, maj_le = now() where id = c.id;
  perform prive.prevenir(array[c.user_id], 'Panier non validé', 'Tes parents n''ont pas validé ton panier. Tu peux le modifier et leur redemander.', '/app/#/panier', 'panier:' || c.id);
  return public.panier_lire();
end $$;

-- ---------- passer la commande ----------
-- vérifie le droit, le contenu, le prix affiché et le stock ; la commande est verrouillée pendant l'opération
create or replace function prive.panier_verrouiller(p_commande uuid, p_user uuid, p_total numeric) returns public.boutique_commandes
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes; r record; parent boolean;
begin
  select * into c from public.boutique_commandes where id = p_commande for update;
  if c.id is null then raise exception 'panier introuvable'; end if;
  if c.statut <> 'confirmee' and not prive.panier_ouvert(p_user) then raise exception 'la boutique n''est pas encore ouverte'; end if;
  parent := p_user = any(prive.parents_de_compte(c.user_id));
  if not (c.user_id = p_user or parent) then raise exception 'panier introuvable'; end if;
  if c.user_id = p_user and prive.compte_jeune(p_user) then raise exception 'demande l''accord de tes parents'; end if;
  if c.paye or c.statut = 'annulee' then raise exception 'commande déjà traitée'; end if;
  if c.statut = 'confirmee' then return c; end if; -- commande à payer au club, réglée finalement en ligne : contenu et prix déjà fixés
  if parent and c.statut = 'panier' then raise exception 'ce panier a changé : attends une nouvelle demande'; end if;
  perform prive.panier_calculer(c.id);
  select * into c from public.boutique_commandes where id = c.id;
  if c.total is distinct from p_total then raise exception 'le prix ou le contenu a changé : vérifie le panier'; end if;
  if exists (select 1 from public.arena_cartes_commandes where commande_id = c.id and statut = 'panier' and not coalesce((detail_prix->>'complet')::boolean, false)) then raise exception 'une carte n''a pas encore de tarif'; end if;
  -- une seule commande à la fois par article : deux familles ne prennent pas la dernière pièce
  perform 1 from public.boutique_articles where id in (select article_id from public.boutique_lignes where commande_id = c.id) order by id for no key update;
  for r in select l.*, a.actif, a.en_boutique, a.stock_mode, v.actif va, v.id vid from public.boutique_lignes l left join public.boutique_articles a on a.id = l.article_id left join public.boutique_variantes v on v.id = l.variante_id where l.commande_id = c.id and l.etat = 'panier' loop
    if not coalesce(r.actif and r.en_boutique, false) or not coalesce(r.va, true) then raise exception '% n''est plus en vente : retire-le du panier', r.libelle; end if;
    if r.stock_mode = 'reel' and prive.boutique_dispo(r.article_id, r.variante_id, c.id) < r.quantite then raise exception '% : il n''en reste pas assez', r.libelle; end if;
  end loop;
  return c;
end $$;

create or replace function prive.commande_payee(p_commande uuid, p_mode text) returns void
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes; t record; trop numeric := 0; quoi text;
begin
  select * into c from public.boutique_commandes where id = p_commande for update;
  if c.paye then return; end if;
  perform set_config('cloca.commande', 'oui', true);
  update public.boutique_commandes set paye = true, paye_le = now(), paye_mode = p_mode, statut = 'confirmee', confirmee_le = coalesce(confirmee_le, now()), paiement = coalesce(paiement, case when p_mode = 'helloasso' then 'en_ligne' else 'club' end), maj_le = now() where id = c.id;
  update public.boutique_lignes set etat = 'a_preparer' where commande_id = c.id and etat = 'panier';
  -- ventes : le stock sort maintenant ; pièces offertes ou remisées notées à part, au centime près
  insert into public.boutique_ventes (personne_id, nom_libre, article_id, variante_id, libelle, quantite, prix_unitaire, paye, paye_le, mode, note, ligne_id)
    select k.personne_id, case when k.personne_id is null then coalesce(nullif(c.nom, ''), 'Commande appli') end, l.article_id, l.variante_id, l.libelle, x.q, x.p, true, now(), p_mode, 'Commande n° ' || c.numero || case when x.p <> l.prix_unitaire then ' · promo ' || l.promo else '' end, l.id
      from public.boutique_lignes l left join public.comptes k on k.user_id = c.user_id
      cross join lateral (values (l.quantite - l.offertes - l.remisees, l.prix_unitaire), (l.remisees, l.prix_remise), (l.offertes, 0)) x(q, p)
     where l.commande_id = c.id and l.etat <> 'annulee' and x.q > 0;
  update public.arena_cartes_commandes set statut = case when statut = 'panier' then 'nouvelle' else statut end, paiement = case when p_mode = 'helloasso' then 'en_ligne' else 'club' end, paye = true, paye_le = now(), paye_mode = p_mode
   where commande_id = c.id and statut in ('panier', 'nouvelle') and not paye;
  -- tickets de tombola réglés avec le panier
  for t in select x->>'id' id, (x->>'montant')::numeric m from jsonb_array_elements(c.tickets) x loop
    update public.tombola_commandes set statut = 'paye', mode = p_mode where id = t.id::uuid and statut = 'reserve' and montant = t.m;
    if not found then trop := trop + t.m; end if; -- déjà payés au club ou annulés entre-temps
  end loop;
  if trop > 0 then
    update public.boutique_commandes set a_rembourser = a_rembourser + trop where id = c.id;
    perform prive.prevenir(prive.direction_comptes(), 'Tickets payés deux fois', c.nom || ' : ' || prive.eur(trop) || ' à rembourser (commande n° ' || c.numero || ').', '/app/gestion/#/boutique/commandes', 'tickets-double:' || c.id);
  end if;
  perform set_config('cloca.commande', '', true);
end $$;
create or replace function prive.commande_annoncer(p_commande uuid) returns void
language sql security definer set search_path to '' as $$
  select prive.prevenir(prive.direction_comptes(), 'Nouvelle commande 🛍️', 'N° ' || c.numero || ' · ' || coalesce(nullif(c.nom, ''), 'Famille') || ' · ' || prive.eur(c.total) || case when c.paye then ' · payée' else ' · à payer au club' end, '/app/gestion/#/boutique/commandes', 'commande:' || c.id)
    from public.boutique_commandes c where c.id = p_commande and (exists (select 1 from public.boutique_lignes where commande_id = c.id) or exists (select 1 from public.arena_cartes_commandes where commande_id = c.id));
$$;

-- paiement au club : la commande est passée, les articles sont mis de côté dans le stock ; les tickets restent réservés à part
create or replace function public.panier_commander(p_commande uuid, p_total numeric) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes;
begin
  c := prive.panier_verrouiller(p_commande, auth.uid(), p_total);
  if c.statut = 'confirmee' then raise exception 'commande déjà passée'; end if;
  if prive.lien_ouvert(c.paiement_liens) then raise exception 'paiement en cours : réessaie dans quelques minutes'; end if;
  if not exists (select 1 from public.boutique_lignes where commande_id = c.id) and not exists (select 1 from public.arena_cartes_commandes where commande_id = c.id and statut = 'panier') then raise exception 'le panier est vide'; end if;
  update public.boutique_commandes set numero = coalesce(numero, nextval('public.boutique_numeros')), statut = 'confirmee', paiement = 'club', tickets = '[]'::jsonb, confirmee_le = now(), maj_le = now(), fige_le = null where id = c.id;
  if c.total = 0 then perform prive.commande_payee(c.id, 'autre');
  else
    update public.boutique_lignes set etat = 'a_preparer' where commande_id = c.id and etat = 'panier';
    update public.arena_cartes_commandes set statut = 'nouvelle', paiement = 'club' where commande_id = c.id and statut = 'panier';
  end if;
  perform prive.commande_annoncer(c.id);
  return public.panier_lire();
end $$;
-- la famille retire une commande pas encore payée
create or replace function prive.commande_retirer(p_commande uuid) returns void
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes;
begin
  select * into c from public.boutique_commandes where id = p_commande for update;
  if c.statut <> 'confirmee' or c.paye then raise exception 'commande déjà payée : contacte le club'; end if;
  if prive.lien_ouvert(c.paiement_liens) then raise exception 'paiement en cours : réessaie dans quelques minutes'; end if;
  perform set_config('cloca.commande', 'oui', true);
  update public.boutique_commandes set statut = 'annulee', maj_le = now() where id = c.id;
  update public.boutique_lignes set etat = 'annulee', etat_le = now(), etat_par = auth.uid() where commande_id = c.id;
  update public.arena_cartes_commandes set statut = 'annulee', traitee_le = now() where commande_id = c.id and statut = 'nouvelle';
  perform set_config('cloca.commande', '', true);
end $$;
create or replace function public.commande_annuler(p_commande uuid) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare o uuid;
begin
  select user_id into o from public.boutique_commandes where id = p_commande;
  if not coalesce((o = auth.uid() and not prive.compte_jeune(o)) or auth.uid() = any(prive.parents_de_compte(o)), false) then raise exception 'non autorisé'; end if;
  perform prive.commande_retirer(p_commande);
  return public.panier_lire();
end $$;

-- ---------- paiement en ligne (fonction helloasso, côté serveur) ----------
create or replace function public.panier_a_payer(p_commande uuid, p_user uuid, p_total numeric, p_tickets uuid[]) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes; tk jsonb := '[]'::jsonb; m numeric;
begin
  if p_commande is null then -- seulement des tickets : pas encore de panier
    if not prive.panier_ouvert(p_user) then raise exception 'la boutique n''est pas encore ouverte'; end if;
    insert into public.boutique_commandes (user_id, nom) values (p_user, prive.nom_commande(p_user)) on conflict (user_id) where statut in ('panier', 'parent', 'paiement') do nothing;
    select id into p_commande from public.boutique_commandes where user_id = p_user and statut in ('panier', 'parent', 'paiement');
  end if;
  c := prive.panier_verrouiller(p_commande, p_user, p_total);
  if c.user_id = p_user and c.statut <> 'confirmee' and coalesce(array_length(p_tickets, 1), 0) > 0 then
    select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'montant', t.montant, 'nb', t.nb, 'titre', f.titre) order by t.id), '[]'::jsonb) into tk from public.tombola_commandes t join public.fetes f on f.edition = t.edition
     where t.id = any(p_tickets) and t.user_id = p_user and t.statut = 'reserve' and f.actif and f.paiement_en_ligne and not f.tirage_publie and now() < f.debut and not prive.lien_ouvert(t.paiement_liens);
    if jsonb_array_length(tk) <> array_length(p_tickets, 1) then raise exception 'tes tickets ont changé : recharge le panier'; end if;
  end if;
  m := c.total + coalesce((select sum((x->>'montant')::numeric) from jsonb_array_elements(tk) x), 0);
  if m <= 0 then raise exception 'rien à payer en ligne'; end if;
  if c.statut <> 'confirmee' then update public.boutique_commandes set numero = coalesce(numero, nextval('public.boutique_numeros')), statut = 'paiement', paiement = 'en_ligne', tickets = tk, fige_le = now(), maj_le = now() where id = c.id returning * into c; end if;
  return jsonb_build_object('id', c.id, 'numero', c.numero, 'montant', m, 'empreinte', prive.panier_empreinte(c.id));
exception when raise_exception then return jsonb_build_object('erreur', sqlerrm);
end $$;
create or replace function public.panier_lien_ajouter(p_commande uuid, p_ci text, p_montant numeric, p_empreinte text) returns boolean
language plpgsql security definer set search_path to '' as $$
begin
  perform 1 from public.boutique_commandes where id = p_commande for update;
  update public.boutique_commandes set paiement_liens = paiement_liens || jsonb_build_array(jsonb_build_object('ci', p_ci, 'le', now(), 'montant', p_montant, 'empreinte', p_empreinte)), fige_le = null
   where id = p_commande and not paye and statut in ('paiement', 'confirmee') and prive.panier_empreinte(id) = p_empreinte;
  return found;
end $$;
-- paiement vérifié chez HelloAsso : 'paye' | 'deja' | 'double' | 'ecart'
create or replace function public.panier_paiement_recu(p_commande uuid, p_ci text, p_order text) returns text
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes; l jsonb; etat text;
begin
  select * into c from public.boutique_commandes where id = p_commande for update;
  if c.id is null then raise exception 'commande introuvable'; end if;
  select x into l from jsonb_array_elements(c.paiement_liens) x where x->>'ci' = p_ci;
  if l is null then raise exception 'page de paiement inconnue'; end if;
  if l ? 'order' then return 'deja'; end if;
  etat := case when c.paye then 'double' when c.statut = 'annulee' or prive.panier_empreinte(c.id) is distinct from l->>'empreinte' then 'ecart' else 'paye' end;
  update public.boutique_commandes set paiement_liens = (select jsonb_agg(case when x->>'ci' = p_ci then x || jsonb_build_object('order', p_order) else x end order by n) from jsonb_array_elements(c.paiement_liens) with ordinality t(x, n)) where id = c.id;
  if etat = 'paye' then perform prive.commande_payee(c.id, 'helloasso'); perform prive.commande_annoncer(c.id);
  else
    perform prive.prevenir(prive.direction_comptes(), case etat when 'double' then 'Commande payée deux fois' else 'Paiement à vérifier' end,
      c.nom || ' · commande n° ' || c.numero || ' · ' || prive.eur((l->>'montant')::numeric) || ' · HelloAsso n° ' || p_order || case etat when 'double' then ' : à rembourser.' else ' : le panier avait changé ou était annulé. À voir avec la famille ou à rembourser.' end,
      '/app/gestion/#/boutique/commandes', 'panier-paiement:' || p_order);
  end if;
  return etat;
end $$;
create or replace function public.panier_peut_verifier(p_commande uuid, p_user uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.boutique_commandes c where c.id = p_commande and (c.user_id = p_user or p_user = any(prive.parents_de_compte(c.user_id)) or prive.a_acces(p_user, 'boutique')));
$$;

-- ---------- gestion ----------
create or replace function public.commandes_encaisser(p_ids uuid[], p_mode text) returns integer
language plpgsql security definer set search_path to '' as $$
declare i uuid; n integer := 0;
begin
  if not (prive.a_acces(auth.uid(), 'boutique') and prive.a_acces(auth.uid(), 'cmd_encaisser')) then raise exception 'non autorisé : encaisser une commande'; end if;
  if p_mode is null or p_mode not in ('especes', 'cb', 'cheque', 'virement', 'autre') then raise exception 'indique comment la commande a été payée'; end if;
  for i in select id from public.boutique_commandes where id = any(p_ids) and statut = 'confirmee' and not paye order by id for update loop perform prive.commande_payee(i, p_mode); n := n + 1; end loop;
  return n;
end $$;
-- paiement noté par erreur : possible tant que rien n'est prêt
create or replace function public.commande_non_payee(p_id uuid) returns void
language plpgsql security definer set search_path to '' as $$
declare c public.boutique_commandes;
begin
  if not (prive.a_acces(auth.uid(), 'boutique') and prive.a_acces(auth.uid(), 'cmd_encaisser')) then raise exception 'non autorisé : encaisser une commande'; end if;
  select * into c from public.boutique_commandes where id = p_id for update;
  if not c.paye or c.statut <> 'confirmee' then raise exception 'commande pas payée'; end if;
  if c.paye_mode = 'helloasso' then raise exception 'commande payée en ligne'; end if;
  if exists (select 1 from public.boutique_lignes where commande_id = c.id and etat <> 'a_preparer') or exists (select 1 from public.arena_cartes_commandes where commande_id = c.id and statut <> 'nouvelle') then raise exception 'commande déjà préparée'; end if;
  perform set_config('cloca.commande', 'oui', true);
  delete from public.boutique_ventes where ligne_id in (select id from public.boutique_lignes where commande_id = c.id);
  update public.arena_cartes_commandes set paye = false, paye_le = null, paye_mode = null where commande_id = c.id;
  update public.boutique_commandes set paye = false, paye_le = null, paye_mode = null, maj_le = now() where id = c.id;
  perform set_config('cloca.commande', '', true);
end $$;
create or replace function public.commandes_retirer(p_ids uuid[]) returns integer
language plpgsql security definer set search_path to '' as $$
declare i uuid; n integer := 0;
begin
  if not (prive.a_acces(auth.uid(), 'boutique') and prive.a_acces(auth.uid(), 'cmd_preparer')) then raise exception 'non autorisé : annuler une commande'; end if;
  foreach i in array p_ids loop perform prive.commande_retirer(i); n := n + 1; end loop;
  return n;
end $$;
-- articles : à préparer → prête (la famille est prévenue) → remise ; annulée = à rembourser
create or replace function public.lignes_etat(p_ids uuid[], p_etat text) returns integer
language plpgsql security definer set search_path to '' as $$
declare u uuid := auth.uid(); r record; n integer := 0; k record;
begin
  if not prive.a_acces(u, 'boutique') or not prive.a_acces(u, case p_etat when 'remise' then 'cmd_remettre' else 'cmd_preparer' end) then raise exception 'non autorisé : % une commande', case p_etat when 'remise' then 'remettre' else 'préparer' end; end if;
  if p_etat not in ('a_preparer', 'prete', 'remise', 'annulee') then raise exception 'état inconnu'; end if;
  perform 1 from public.boutique_commandes where id in (select commande_id from public.boutique_lignes where id = any(p_ids)) order by id for update;
  for r in select l.*, c.paye from public.boutique_lignes l join public.boutique_commandes c on c.id = l.commande_id where l.id = any(p_ids) and c.statut = 'confirmee' order by l.id loop
    if not r.paye then raise exception 'commande pas encore payée'; end if;
    if r.etat = p_etat or r.etat = 'annulee' then continue; end if;
    update public.boutique_lignes set etat = p_etat, etat_le = now(), etat_par = u where id = r.id; n := n + 1;
    if p_etat = 'annulee' then
      delete from public.boutique_ventes where ligne_id = r.id; -- la pièce revient en stock
      update public.boutique_commandes set a_rembourser = a_rembourser + r.montant, rembourse_le = null, maj_le = now() where id = r.commande_id;
    end if;
  end loop;
  if p_etat = 'prete' then
    for k in select c.id, c.numero, c.user_id, string_agg(case when l.quantite > 1 then l.quantite || ' × ' else '' end || l.libelle, ', ' order by l.created_at) quoi
               from public.boutique_lignes l join public.boutique_commandes c on c.id = l.commande_id where l.id = any(p_ids) and l.etat = 'prete' and l.etat_le = now() group by c.id loop
      perform prive.prevenir(array(select k.user_id union select unnest(prive.parents_de_compte(k.user_id))), 'Ta commande est prête 🎁', k.quoi || '. ' || coalesce((select page->>'retrait' from public.boutique_reglages), 'À récupérer au club house.'), '/app/#/panier', 'prete:' || k.id);
    end loop;
  end if;
  return n;
end $$;
create or replace function public.commande_remboursee(p_id uuid) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if not prive.direction_de(auth.uid()) then raise exception 'réservé à la direction'; end if;
  update public.boutique_commandes set rembourse_le = now() where id = p_id and a_rembourser > 0;
end $$;

-- ---------- cartes : droits et notification « prête » ----------
create or replace function prive.cartes_commande_prix()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
begin
  new.detail_prix := prive.cartes_devis(new.items, new.affiche, new.affiche_option);
  new.total := (new.detail_prix->>'total')::numeric;
  new.paiement_liens := '[]'::jsonb;
  if new.statut <> 'panier' then new.commande_id := null; end if; -- seules les fonctions du panier rattachent des cartes à une commande
  if auth.uid() is not null then new.paye := false; new.paye_le := null; new.paye_mode := null; new.paiement_ref := null; new.vente_id := null; end if;
  return new;
end $function$;
create or replace function prive.cartes_commande_droits()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
declare u uuid := auth.uid(); libres text[] := array['statut', 'paye', 'paye_le', 'paye_mode', 'traitee_le', 'traitee_par', 'vente_id']; groupe boolean := coalesce(current_setting('cloca.commande', true), '') = 'oui';
begin
  if new.statut in ('imprimee', 'remise') and old.statut in ('panier', 'nouvelle') and not new.paye
     and (coalesce(new.total, 0) > 0 or not coalesce((new.detail_prix->>'complet')::boolean, false)) then
    raise exception 'commande pas encore payée';
  end if;
  if u is null or groupe or old.statut = 'panier' then return new; end if; -- serveur, commande groupée ou panier (fonctions ci-dessus)
  -- la famille retire sa commande (fonction arena_cartes_annuler)
  if old.statut = 'nouvelle' and new.statut = 'annulee' and not old.paye and not new.paye and new.commande_id is null and new.personne_id in (select prive.mes_personnes()) then return new; end if;
  if (new.paye, new.paye_le, new.paye_mode) is distinct from (old.paye, old.paye_le, old.paye_mode) then
    if not prive.a_acces(u, 'cmd_encaisser') then raise exception 'non autorisé : encaisser une commande'; end if;
    if new.commande_id is not null then raise exception 'ces cartes font partie d''une commande : encaisse la commande entière'; end if;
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
    if new.statut = 'annulee' and new.commande_id is not null and not new.paye then raise exception 'ces cartes font partie d''une commande : annule la commande entière'; end if;
    new.traitee_par := u;
  end if;
  if (to_jsonb(new) - libres) is distinct from (to_jsonb(old) - libres) and not prive.a_acces(u, 'cmd_preparer') then raise exception 'non autorisé : modifier une commande'; end if;
  return new;
end $function$;
create or replace function prive.cartes_commande_suite()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
declare n text;
begin
  if new.statut = 'imprimee' and old.statut = 'nouvelle' then
    select initcap(lower(prenom)) into n from public.personnes where id = new.personne_id;
    perform prive.prevenir(array(select c.user_id from public.comptes_concernes(array[new.personne_id]) c), 'Cartes prêtes 🃏', 'La commande de cartes de ' || coalesce(n, 'ton joueur') || ' est prête. ' || coalesce((select page->>'retrait' from public.boutique_reglages), 'À récupérer au club house.'),
      '/app/#/joueur/' || new.personne_id || '/cartes', 'cartes-pretes:' || new.id);
  elsif new.statut = 'annulee' and old.statut in ('nouvelle', 'imprimee') and new.paye and new.commande_id is not null then
    update public.boutique_commandes set a_rembourser = a_rembourser + coalesce(new.total, 0), rembourse_le = null, maj_le = now() where id = new.commande_id;
    delete from public.boutique_ventes where id = new.vente_id;
  end if;
  return null;
end $function$;
drop trigger if exists cartes_suite on public.arena_cartes_commandes;
create trigger cartes_suite after update of statut on public.arena_cartes_commandes for each row execute function prive.cartes_commande_suite();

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
  if c.commande_id is not null then raise exception 'pas encore payée : annule la commande dans Mon panier'; end if;
  if c.statut <> 'nouvelle' then raise exception 'commande déjà imprimée : contacte le club'; end if;
  select max((x->>'le')::timestamptz) + interval '16 minutes' into fin from jsonb_array_elements(c.paiement_liens) x;
  if fin > now() then
    raise exception 'Page de paiement encore ouverte. Si la commande n''est pas payée, réessaie dans % min', ceil(extract(epoch from fin - now()) / 60)::int;
  end if;
  if fin is null then delete from public.arena_cartes_commandes where id = c.id;
  else update public.arena_cartes_commandes set statut = 'annulee', traitee_le = now(), traitee_par = auth.uid() where id = c.id; end if;
  return true;
end $function$;
create or replace function public.arena_cartes_perimees()
 returns table (personne_id uuid, carte text, photo_path text)
 language sql stable security definer set search_path to ''
as $function$
  select p.personne_id, p.carte, p.photo_path from public.arena_cartes_perso p
  where p.maj_le < now() - case when p.maj_le < '2026-12-08 09:45+01' then interval '24 hours' else interval '7 days' end
    and (prive.est_staff() or p.personne_id in (select prive.mes_personnes()))
    and not exists (select 1 from public.arena_cartes_commandes c, jsonb_array_elements(c.items) i
                    where c.personne_id = p.personne_id and i->>'carte' = p.carte
                      and (c.statut = 'nouvelle' or (c.statut = 'panier' and (c.created_at > now() - interval '7 days'
                           or exists (select 1 from public.boutique_commandes b where b.id = c.commande_id and b.statut = 'paiement')))));
$function$;

-- tickets : pas de double paiement entre la page de la fête et le panier
create or replace function prive.ticket_en_paiement(p_id uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.boutique_commandes c where c.statut = 'paiement' and prive.lien_ouvert(c.paiement_liens) and c.tickets @> jsonb_build_array(jsonb_build_object('id', p_id)));
$$;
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
    when prive.ticket_en_paiement(c.id) then 'ces tickets sont déjà dans un paiement en cours : réessaie dans quelques minutes'
    when not c.montant > 0 then 'rien à payer' end);
end $function$;
create or replace function prive.tombola_panier() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if old.statut = 'reserve' and (new.statut = 'annule' or new.montant is distinct from old.montant or new.nb is distinct from old.nb) and prive.ticket_en_paiement(old.id) then raise exception 'paiement en ligne en cours : réessaie dans 15 minutes'; end if;
  return new;
end $$;
drop trigger if exists tombola_panier on public.tombola_commandes;
create trigger tombola_panier before update on public.tombola_commandes for each row execute function prive.tombola_panier();

-- ---------- catalogue : disponibilité réelle (réservations comprises) et panier ouvert ----------
create or replace function public.boutique_catalogue() returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare r public.boutique_reglages; seuil integer; arts jsonb;
begin
  select * into r from public.boutique_reglages;
  if auth.uid() is null or not (prive.est_direction() or (r.ouverte and prive.est_adherent())) then return null; end if;
  seuil := case when r.page->>'seuil' ~ '^\d{1,3}$' then (r.page->>'seuil')::integer else 2 end;
  select coalesce(jsonb_agg(x.j order by x.ordre, x.nom), '[]'::jsonb) into arts from (
    select a.ordre, a.nom, jsonb_build_object('id', a.id, 'nom', a.nom, 'description', a.description, 'images', a.images, 'prix', a.prix, 'type', a.type, 'code', a.code,
        'lien', a.lien, 'bouton', a.bouton, 'choix_nom', a.choix_nom, 'etat', et.e, 'choix', coalesce(v.l, '[]'::jsonb),
        'promo', (select case when p.type = 'offerte' then p.seuil || ' acheté' || case when p.seuil > 1 then 's' else '' end || ' = 1 offert'
                              else '-' || trim(trailing '.' from to_char(p.valeur, 'FM990.##')) || ' % dès le ' || p.seuil || case when p.seuil = 1 then 'er' else 'e' end end
                    from prive.promo_article(a.id) p where p.id is not null),
        'rayons', (select coalesce(jsonb_agg(ar.rayon_id), '[]'::jsonb) from public.boutique_article_rayons ar join public.boutique_rayons y on y.id = ar.rayon_id and y.visible where ar.article_id = a.id)) j, a.rupture, et.e
      from public.boutique_articles a
      left join lateral (select jsonb_agg(jsonb_build_object('id', w.id, 'nom', w.libelle, 'prix', coalesce(w.prix, a.prix), 'etat', prive.boutique_etat(a.stock_mode, w.d, seuil)) order by w.ordre, w.libelle) l,
                                sum(greatest(w.d, 0))::integer s from (select z.*, prive.boutique_dispo(a.id, z.id) d from public.boutique_variantes z where z.article_id = a.id and z.actif) w) v on true
      cross join lateral (select prive.boutique_etat(a.stock_mode, case when v.l is null then prive.boutique_dispo(a.id, null) else v.s end, seuil) e) et
     where a.actif and a.en_boutique and (v.l is not null or not exists (select 1 from public.boutique_variantes w where w.article_id = a.id))
  ) x where not (x.rupture = 'masquer' and x.e->>'e' = 'epuise');
  return jsonb_build_object('ouverte', r.ouverte, 'accueil', r.accueil, 'page', r.page, 'articles', arts,
    'rayons', (select coalesce(jsonb_agg(jsonb_build_object('id', y.id, 'nom', y.nom, 'genre', y.genre, 'parent', y.parent_id, 'icone', y.icone) order by y.ordre, y.nom), '[]'::jsonb) from public.boutique_rayons y where y.visible));
end $$;

-- ---------- qui peut appeler quoi ----------
do $$ declare f text; begin
  foreach f in array array['panier_lire()', 'panier_article(uuid, uuid, integer, boolean)', 'panier_carte(uuid, jsonb, text, uuid, text)', 'panier_carte_retirer(uuid)', 'panier_demander()', 'panier_refuser(uuid)', 'panier_commander(uuid, numeric)', 'commande_annuler(uuid)',
      'commandes_encaisser(uuid[], text)', 'commande_non_payee(uuid)', 'commandes_retirer(uuid[])', 'lignes_etat(uuid[], text)', 'commande_remboursee(uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon'; execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  foreach f in array array['panier_a_payer(uuid, uuid, numeric, uuid[])', 'panier_lien_ajouter(uuid, text, numeric, text)', 'panier_paiement_recu(uuid, text, text)', 'panier_peut_verifier(uuid, uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated'; execute 'grant execute on function public.' || f || ' to service_role';
  end loop;
end $$;
