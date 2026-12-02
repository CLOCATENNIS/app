-- Remettre un inscrit en liste d'attente (02/12/2026, demande de Dorian après une validation par erreur).
-- Il garde son rang d'arrivée dans la liste d'attente. La place libérée n'est PAS donnée automatiquement
-- au suivant (sinon la personne remise en attente, souvent la première de la liste, reprendrait aussitôt la place) :
-- la direction choisit ensuite qui passe inscrit avec « Passer inscrit ».
create or replace function prive.liberer_place()
 returns trigger language plpgsql security definer set search_path to '' as $function$
declare r record;
begin
  if current_setting('cloca.sans_promotion', true) = '1' then return null; end if; -- remise en attente volontaire
  if old.statut <> 'inscrit' or (tg_op = 'UPDATE' and new.statut = 'inscrit') then return null; end if;
  for r in select personne_id from public.inscriptions where evenement_id = old.evenement_id and statut = 'attente' order by created_at loop
    if prive.place_dispo(old.evenement_id, r.personne_id) then
      update public.inscriptions set statut = 'inscrit' where evenement_id = old.evenement_id and personne_id = r.personne_id;
      exit;
    end if;
  end loop;
  return null;
end $function$;

create or replace function public.inscription_remettre_attente(p_evenement uuid, p_personne uuid)
 returns void language plpgsql security definer set search_path = '' as $$
begin
  if not (prive.est_staff() or prive.gere_evenement(p_evenement)) then raise exception 'Réservé à l''équipe du club'; end if;
  perform set_config('cloca.sans_promotion', '1', true);
  update public.inscriptions set statut = 'attente' where evenement_id = p_evenement and personne_id = p_personne and statut = 'inscrit';
  if not found then raise exception 'Cette personne n''est pas inscrite à cette séance'; end if;
  perform set_config('cloca.sans_promotion', '', true);
end $$;
revoke all on function public.inscription_remettre_attente(uuid, uuid) from public, anon;
grant execute on function public.inscription_remettre_attente(uuid, uuid) to authenticated;
