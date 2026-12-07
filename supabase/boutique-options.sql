-- Options des articles de la boutique (décision de Dorian du 07/12/2026, 19h00) : ex. finition du cadre bois / noir / blanc.
-- Tout se gère dans Boutique et ardoise (ajouter, renommer, supplément, activer, supprimer), pour n'importe quel article.
-- Le studio des cartes propose les options actives de l'article « Cadre » choisi ; le supplément s'ajoute au prix.
create table if not exists public.boutique_options (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.boutique_articles(id) on delete cascade,
  libelle text not null check (length(trim(libelle)) between 1 and 40),
  supplement numeric not null default 0 check (supplement >= 0),
  actif boolean not null default true,
  ordre integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.boutique_options enable row level security;
drop policy if exists bo_equipe on public.boutique_options;
create policy bo_equipe on public.boutique_options for all to authenticated
  using (prive.a_role(array['direction','bureau','accueil'])) with check (prive.a_role(array['direction','bureau','accueil']));
grant select, insert, update, delete on public.boutique_options to authenticated;

alter table public.arena_cartes_commandes add column if not exists affiche_option uuid references public.boutique_options(id) on delete set null;

drop function if exists public.arena_cartes_devis(jsonb, text);
drop function if exists prive.cartes_devis(jsonb, text);
create or replace function prive.cartes_devis(p_items jsonb, p_affiche text, p_option uuid default null)
 returns jsonb
 language plpgsql stable security definer set search_path to ''
as $function$
declare
  q_carte int; q_mot int; c text; q int; a public.boutique_articles; pr public.boutique_promos; op public.boutique_options;
  lignes jsonb := '[]'::jsonb; total numeric := 0; complet boolean := true; offre jsonb := '{}'::jsonb;
  offertes int; nr int; montant numeric; promo text; ligne jsonb;
begin
  -- ce que le studio peut proposer (articles « En vente », promos et options actives)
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
    select * into a from public.boutique_articles where code = c;
    if a.id is null or not a.actif then
      complet := false;
      lignes := lignes || jsonb_build_object('code', c, 'nom', coalesce(a.nom, c), 'qte', q, 'dispo', false);
      continue;
    end if;
    pr := prive.promo_article(a.id);
    offertes := 0; nr := 0; promo := null;
    if pr.id is not null and pr.type = 'offerte' then
      offertes := q / (pr.seuil + 1);
      promo := pr.seuil || ' achetée' || case when pr.seuil > 1 then 's' else '' end || ' = 1 offerte';
    elsif pr.id is not null and pr.type = 'remise' then
      nr := greatest(0, q - pr.seuil + 1);
      promo := '-' || trim(to_char(pr.valeur, 'FM990.##')) || ' % dès la ' || pr.seuil || case when pr.seuil = 1 then 're' else 'e' end;
    end if;
    montant := round((q - offertes) * a.prix - nr * a.prix * coalesce(pr.valeur, 0) / 100, 2);
    ligne := jsonb_build_object('code', c, 'nom', a.nom, 'qte', q, 'pu', a.prix, 'dispo', true, 'offertes', offertes, 'remisees', nr, 'promo', promo);
    -- option choisie (finition du cadre…) : seulement une option active de cet article
    if c in ('affiche_a4', 'affiche_a3') and p_option is not null then
      select * into op from public.boutique_options where id = p_option and article_id = a.id and actif;
      if op.id is not null then montant := montant + op.supplement; ligne := ligne || jsonb_build_object('option', op.libelle, 'option_id', op.id, 'supplement', op.supplement); end if;
    end if;
    total := total + montant;
    lignes := lignes || (ligne || jsonb_build_object('montant', montant));
  end loop;
  return jsonb_build_object('lignes', lignes, 'total', total, 'complet', complet, 'offre', offre);
end $function$;

create or replace function public.arena_cartes_devis(p_items jsonb, p_affiche text default null, p_option uuid default null)
 returns jsonb
 language sql stable security definer set search_path to ''
as $function$
  select case when auth.uid() is null then null else prive.cartes_devis(p_items, p_affiche, p_option) end;
$function$;
revoke all on function public.arena_cartes_devis(jsonb, text, uuid) from public, anon;
grant execute on function public.arena_cartes_devis(jsonb, text, uuid) to authenticated;

create or replace function prive.cartes_commande_prix()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
begin
  new.detail_prix := prive.cartes_devis(new.items, new.affiche, new.affiche_option);
  new.total := (new.detail_prix->>'total')::numeric;
  if not coalesce(prive.est_staff(), false) then new.paye := false; new.paye_le := null; new.paiement_ref := null; new.vente_id := null; end if;
  return new;
end $function$;

create or replace function prive.cartes_commande_ardoise()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
declare lib text;
begin
  if new.statut in ('imprimee', 'remise') and old.statut = 'nouvelle' and new.vente_id is null and coalesce(new.total, 0) > 0 then
    select string_agg(case when l->>'code' = 'carte' then (l->>'qte') || ' carte' || case when (l->>'qte')::int > 1 then 's' else '' end
                              || case when (l->>'offertes')::int > 0 then ' (' || (l->>'offertes') || ' offerte' || case when (l->>'offertes')::int > 1 then 's' else '' end || ')' else '' end
                           when l->>'code' = 'mot_coach' then 'mot du coach' || case when (l->>'qte')::int > 1 then ' ×' || (l->>'qte') else '' end
                           else 'affiche ' || case when l->>'code' = 'affiche_a4' then 'A4' else 'A3' end || coalesce(' (' || (l->>'option') || ')', '') end, ' + ')
      into lib from jsonb_array_elements(new.detail_prix->'lignes') l where coalesce((l->>'dispo')::boolean, false);
    insert into public.boutique_ventes (personne_id, article_id, libelle, quantite, prix_unitaire, paye, paye_le, mode, note)
    values (new.personne_id, null, 'Cartes CLOC''ARENA : ' || coalesce(lib, 'commande'), 1, new.total,
            new.paye, new.paye_le, case when new.paye then 'helloasso' end, 'Commande cartes ' || left(new.id::text, 8))
    returning id into new.vente_id;
  end if;
  if new.paye and not old.paye and new.vente_id is not null then
    update public.boutique_ventes set paye = true, paye_le = coalesce(new.paye_le, now()), mode = 'helloasso' where id = new.vente_id and not paye;
  end if;
  return new;
end $function$;
