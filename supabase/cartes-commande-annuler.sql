-- La famille peut retirer sa commande de cartes tant qu'elle n'est ni payée ni imprimée (demande de Dorian du 07/12/2026, 18h57).
-- Pour la modifier : la retirer, ajuster la carte (la personnalisation reste), puis commander à nouveau.
create or replace function public.arena_cartes_annuler(p_commande uuid)
 returns boolean
 language plpgsql security definer set search_path to ''
as $function$
declare c public.arena_cartes_commandes;
begin
  select * into c from public.arena_cartes_commandes where id = p_commande;
  if c.id is null then raise exception 'commande introuvable'; end if;
  if not (prive.est_staff() or c.personne_id in (select prive.mes_personnes())) then raise exception 'non autorisé'; end if;
  if c.paye then raise exception 'commande déjà payée : contacte le club'; end if;
  if c.statut <> 'nouvelle' then raise exception 'commande déjà imprimée : contacte le club'; end if;
  delete from public.arena_cartes_commandes where id = c.id;
  return true;
end $function$;
revoke all on function public.arena_cartes_annuler(uuid) from public, anon;
grant execute on function public.arena_cartes_annuler(uuid) to authenticated;
