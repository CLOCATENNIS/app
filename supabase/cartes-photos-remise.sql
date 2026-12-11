-- Décision de Dorian (11/12/2026, 14h08) : les photos des familles sont effacées à « C'est remis », plus à « C'est imprimé ».
-- La purge automatique (personnalisations de plus de 7 jours) doit donc aussi épargner les commandes « imprimee ».
-- Seul changement par rapport à la version en ligne : c.statut in ('nouvelle', 'imprimee') au lieu de c.statut = 'nouvelle'.
create or replace function public.arena_cartes_perimees()
 returns table(personne_id uuid, carte text, photo_path text)
 language sql stable security definer set search_path to ''
as $function$
  select p.personne_id, p.carte, p.photo_path from public.arena_cartes_perso p
  where p.maj_le < now() - case when p.maj_le < '2026-12-08 09:45+01' then interval '24 hours' else interval '7 days' end
    and (prive.est_staff() or p.personne_id in (select prive.mes_personnes()))
    and not exists (select 1 from public.arena_cartes_commandes c, jsonb_array_elements(c.items) i
                    where c.personne_id = p.personne_id and i->>'carte' = p.carte
                      and (c.statut in ('nouvelle', 'imprimee') or (c.statut = 'panier' and (c.created_at > now() - interval '7 days'
                           or exists (select 1 from public.boutique_commandes b where b.id = c.commande_id and b.statut = 'paiement')))));
$function$;
