-- Panier : ouverture séparée de la Boutique (08/12/2026). La Boutique est ouverte aux familles depuis 10h19 ;
-- les commandes en ligne restent réservées à la direction tant qu'elle ne les ouvre pas (Boutique et ardoise › Apparence).
-- À appliquer après boutique-panier.sql.
alter table public.boutique_reglages add column if not exists panier boolean not null default false;
create or replace function prive.boutique_ouverture() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if (new.ouverte, new.panier) is distinct from (old.ouverte, old.panier) and auth.uid() is not null and not prive.est_direction() then raise exception 'seule la direction ouvre ou ferme la boutique'; end if;
  new.maj_le := now(); return new;
end $$;
create or replace function prive.panier_ouvert(uid uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select uid is not null and (prive.direction_de(uid) or (select r.ouverte and r.panier from public.boutique_reglages r) and exists (select 1 from public.comptes c where c.user_id = uid and (c.foyer_id is not null or c.personne_id is not null)));
$$;
-- « test » : vrai tant que seule la direction voit le panier
do $$ declare d text := pg_get_functiondef('public.panier_lire()'::regprocedure); begin
  if position('''test''' in d) = 0 then
    d := replace(d, 'jsonb_build_object(''ouvert'', true, ', 'jsonb_build_object(''ouvert'', true, ''test'', (select not (r.ouverte and r.panier) from public.boutique_reglages r), ');
    if position('''test''' in d) = 0 then raise exception 'panier_lire a changé'; end if;
    execute d;
  end if;
end $$;
