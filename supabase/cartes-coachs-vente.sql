-- Cartes coachs en vente (décisions de Dorian du 07/12/2026, 13h57) : toutes les cartes de référence avec photo,
-- achetées depuis la fiche joueur, au même prix que la carte joueur (même article, même promo).
create or replace function public.arena_cartes_coachs_vente()
 returns table (personne_id uuid, prenom text, nom text, sexe text, fonction text, depuis integer, cases jsonb, roles text,
                niveau text, palier text, photo_path text, zoom numeric, dx numeric, dy numeric, fond text, maj_le timestamptz)
 language sql stable security definer set search_path to ''
as $function$
  select c.personne_id, p.prenom, p.nom, coalesce(c.sexe, p.sexe), c.fonction, c.depuis, c.cases, c.roles,
         c.niveau, c.palier, c.photo_path, c.zoom, c.dx, c.dy, c.fond, c.maj_le
  from public.arena_cartes_coachs c join public.personnes p on p.id = c.personne_id
  where c.photo_path is not null and (prive.est_staff() or prive.est_adherent())
  order by p.prenom, p.nom;
$function$;
revoke all on function public.arena_cartes_coachs_vente() from public, anon;
grant execute on function public.arena_cartes_coachs_vente() to authenticated;
