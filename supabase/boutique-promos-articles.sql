-- Promotions de la boutique pour n'importe quel article (demande de Dorian du 07/12/2026, 13h04)
-- Une promo se rattache à un article de Boutique et ardoise (plus seulement aux 4 articles « Cartes »).
-- Elle s'applique au studio des cartes (calcul côté base) et aux ventes notées dans la boutique.
-- Le studio ne propose une option (mot du coach, cadres) que si son article est « En vente ».

alter table public.boutique_promos add column if not exists article_id uuid references public.boutique_articles(id) on delete cascade;
update public.boutique_promos p set article_id = a.id from public.boutique_articles a where p.article_id is null and a.code = p.code;
alter table public.boutique_promos alter column code drop not null;
alter table public.boutique_promos drop constraint if exists boutique_promos_code_check;
alter table public.boutique_promos alter column article_id set not null;

create or replace function prive.promo_article(p_article uuid)
 returns public.boutique_promos
 language sql stable security definer set search_path to ''
as $function$
  select p.* from public.boutique_promos p
  where p.article_id = p_article and p.actif
    and (p.debut is null or p.debut <= current_date) and (p.fin is null or p.fin >= current_date)
  order by p.created_at desc limit 1;
$function$;
drop function if exists prive.promo_active(text);

create or replace function prive.cartes_devis(p_items jsonb, p_affiche text)
 returns jsonb
 language plpgsql stable security definer set search_path to ''
as $function$
declare
  q_carte int; q_mot int; c text; q int; a public.boutique_articles; pr public.boutique_promos;
  lignes jsonb := '[]'::jsonb; total numeric := 0; complet boolean := true; offre jsonb := '{}'::jsonb;
  offertes int; nr int; montant numeric; promo text;
begin
  -- ce que le studio peut proposer (articles « En vente »)
  select coalesce(jsonb_object_agg(x.code, jsonb_build_object('actif', x.actif, 'prix', x.prix, 'promo',
           (select case when p.type = 'offerte' then p.seuil || ' achetée' || case when p.seuil > 1 then 's' else '' end || ' = 1 offerte'
                        else '-' || trim(to_char(p.valeur, 'FM990.##')) || ' % dès la ' || p.seuil || case when p.seuil = 1 then 're' else 'e' end end
              from prive.promo_article(x.id) p where p.id is not null))), '{}'::jsonb)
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
    total := total + montant;
    lignes := lignes || jsonb_build_object('code', c, 'nom', a.nom, 'qte', q, 'pu', a.prix, 'dispo', true,
      'offertes', offertes, 'remisees', nr, 'promo', promo, 'montant', montant);
  end loop;
  return jsonb_build_object('lignes', lignes, 'total', total, 'complet', complet, 'offre', offre);
end $function$;
