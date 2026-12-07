-- Cartes joueurs : prix, promotions et lien avec Boutique et ardoise (décisions de Dorian du 07/12/2026)
-- Les prix vivent dans Boutique et ardoise : 4 articles « services » repérés par un code invisible
-- (on peut les renommer sans rien casser). Un article décoché « En vente » = tarif pas encore disponible.
-- Promotions : « X achetées = 1 offerte » ou « -N % sur chaque carte à partir de la Xe », une seule active par article.
-- Le prix est calculé ici (même total pour le studio et la gestion), puis figé dans la commande.
-- Commande validée « imprimée » : une ligne « à payer » est créée sur l'ardoise du joueur.

alter table public.boutique_articles add column if not exists code text unique;

insert into public.boutique_articles (nom, prix, actif, suivi_stock, ordre, code)
select v.nom, 0, false, false, v.ordre, v.code
from (values ('Carte joueur CLOC''ARENA', 'carte', 100), ('Option mot du coach (carte)', 'mot_coach', 101),
             ('Affiche CLOC''ARENA MAG A4', 'affiche_a4', 102), ('Affiche CLOC''ARENA MAG A3', 'affiche_a3', 103)) as v(nom, code, ordre)
where not exists (select 1 from public.boutique_articles a where a.code = v.code);

create table if not exists public.boutique_promos (
  id uuid primary key default gen_random_uuid(),
  code text not null check (code in ('carte', 'mot_coach', 'affiche_a4', 'affiche_a3')),
  type text not null check (type in ('offerte', 'remise')),
  seuil integer not null check (seuil between 1 and 50),
  valeur numeric check (valeur is null or (valeur > 0 and valeur <= 100)),
  debut date,
  fin date,
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  check (type = 'offerte' or valeur is not null)
);
alter table public.boutique_promos enable row level security;
drop policy if exists bp_equipe on public.boutique_promos;
create policy bp_equipe on public.boutique_promos for all to authenticated
  using (prive.a_role(array['direction','bureau','accueil'])) with check (prive.a_role(array['direction','bureau','accueil']));
grant select, insert, update, delete on public.boutique_promos to authenticated;

-- promo en cours pour un article (la plus récente si plusieurs)
create or replace function prive.promo_active(p_code text)
 returns public.boutique_promos
 language sql stable security definer set search_path to ''
as $function$
  select p.* from public.boutique_promos p
  where p.code = p_code and p.actif
    and (p.debut is null or p.debut <= current_date) and (p.fin is null or p.fin >= current_date)
  order by p.created_at desc limit 1;
$function$;

-- devis : items = [{carte, qte, mot}], affiche = 'A4' | 'A3' | null
create or replace function prive.cartes_devis(p_items jsonb, p_affiche text)
 returns jsonb
 language plpgsql stable security definer set search_path to ''
as $function$
declare
  q_carte int; q_mot int; c text; q int; a public.boutique_articles; pr public.boutique_promos;
  lignes jsonb := '[]'::jsonb; total numeric := 0; complet boolean := true;
  offertes int; nr int; montant numeric; promo text;
begin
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
    pr := prive.promo_active(c);
    offertes := 0; nr := 0; promo := null;
    if pr.id is not null and pr.type = 'offerte' then
      offertes := q / (pr.seuil + 1);
      promo := pr.seuil || ' achetée' || case when pr.seuil > 1 then 's' else '' end || ' = 1 offerte';
    elsif pr.id is not null and pr.type = 'remise' then
      nr := greatest(0, q - pr.seuil + 1);
      promo := '-' || trim(to_char(pr.valeur, 'FM990.##')) || ' % dès la ' || pr.seuil || case when pr.seuil = 1 then 're' else 'e' end;
    end if;
    montant := round((q - offertes) * a.prix - nr * a.prix * coalesce(pr.valeur, 0) / 100, 2);
    total := total + montant;
    lignes := lignes || jsonb_build_object('code', c, 'nom', a.nom, 'qte', q, 'pu', a.prix, 'dispo', true,
      'offertes', offertes, 'remisees', nr, 'promo', promo, 'montant', montant);
  end loop;
  return jsonb_build_object('lignes', lignes, 'total', total, 'complet', complet);
end $function$;

-- pour le studio des familles : le devis et les promos en cours (rien d'autre de la boutique n'est lisible)
create or replace function public.arena_cartes_devis(p_items jsonb, p_affiche text default null)
 returns jsonb
 language sql stable security definer set search_path to ''
as $function$
  select case when auth.uid() is null then null else prive.cartes_devis(p_items, p_affiche) end;
$function$;
revoke all on function public.arena_cartes_devis(jsonb, text) from public, anon;
grant execute on function public.arena_cartes_devis(jsonb, text) to authenticated;

alter table public.arena_cartes_commandes
  add column if not exists detail_prix jsonb,
  add column if not exists total numeric,
  add column if not exists vente_id uuid references public.boutique_ventes(id) on delete set null,
  add column if not exists paye boolean not null default false,
  add column if not exists paye_le timestamptz,
  add column if not exists paiement_ref text;

-- prix figé à la commande (calculé ici : la famille ne peut pas choisir son prix)
create or replace function prive.cartes_commande_prix()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
begin
  new.detail_prix := prive.cartes_devis(new.items, new.affiche);
  new.total := (new.detail_prix->>'total')::numeric;
  if not coalesce(prive.est_staff(), false) then new.paye := false; new.paye_le := null; new.paiement_ref := null; new.vente_id := null; end if;
  return new;
end $function$;
drop trigger if exists cartes_prix on public.arena_cartes_commandes;
create trigger cartes_prix before insert on public.arena_cartes_commandes
  for each row execute function prive.cartes_commande_prix();

-- commande imprimée : ligne sur l'ardoise du joueur (payée si déjà réglée en ligne) ; paiement en ligne reporté sur l'ardoise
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
                           when l->>'code' = 'affiche_a4' then 'affiche A4' else 'affiche A3' end, ' + ')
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
drop trigger if exists cartes_ardoise on public.arena_cartes_commandes;
create trigger cartes_ardoise before update on public.arena_cartes_commandes
  for each row execute function prive.cartes_commande_ardoise();

-- mode de paiement HelloAsso dans la boutique
alter table public.boutique_ventes drop constraint if exists boutique_ventes_mode_check;
alter table public.boutique_ventes add constraint boutique_ventes_mode_check check (mode = any (array['especes','cb','cheque','virement','autre','helloasso']));
