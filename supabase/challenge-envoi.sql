-- Challenge Week : envoi des points au classement CLOC'ARENA Tweener (01/12/2026, demande de Dorian).
-- La gestion calcule les points du challenge (paliers, meilleur résultat par défi) et les envoie :
-- une ligne BONUS par joueur dans arena_points (circuit tweener), datée du jour de l'envoi.
-- Pas de participation : les séances du challenge sont déjà comptées comme séances Tweener.
-- L'envoi est annulable (les lignes créées sont gardées dans « envoi ») : on annule, on change les paliers, on renvoie.

alter table public.arena_challenges
  add column if not exists envoye_le timestamptz,
  add column if not exists envoye_par uuid,
  add column if not exists envoi jsonb;

create or replace function public.challenge_envoyer(p_id uuid, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.arena_challenges; b jsonb; nid uuid; ids uuid[] := '{}'; tot numeric := 0; moi uuid := (select auth.uid());
begin
  if not prive.est_direction() then raise exception 'réservé à la direction sportive'; end if;
  select * into c from public.arena_challenges where id = p_id for update;
  if c.id is null then raise exception 'challenge introuvable'; end if;
  if c.envoye_le is not null then raise exception 'déjà envoyé au classement'; end if;
  for b in select * from jsonb_array_elements(coalesce(p_data->'bonus', '[]'::jsonb)) loop
    if coalesce((b->>'points')::numeric, 0) <= 0 then continue; end if;
    insert into public.arena_points (date_points, personne_id, type, motif, points, created_by, circuit)
    values (now(), (b->>'p')::uuid, 'BONUS', left(coalesce(b->>'motif', 'Challenge Week · ' || c.titre), 200), (b->>'points')::numeric, moi, 'tweener')
    returning id into nid;
    ids := ids || nid; tot := tot + (b->>'points')::numeric;
  end loop;
  update public.arena_challenges set envoye_le = now(), envoye_par = moi,
    envoi = jsonb_build_object('points', to_jsonb(ids))
  where id = p_id;
  return jsonb_build_object('joueurs', cardinality(ids), 'points', tot);
end $$;

create or replace function public.challenge_annuler_envoi(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare c public.arena_challenges;
begin
  if not prive.est_direction() then raise exception 'réservé à la direction sportive'; end if;
  select * into c from public.arena_challenges where id = p_id for update;
  if c.envoye_le is null then return; end if;
  delete from public.arena_points where id in (select (x)::uuid from jsonb_array_elements_text(coalesce(c.envoi->'points', '[]'::jsonb)) x);
  update public.arena_challenges set envoye_le = null, envoye_par = null, envoi = null where id = p_id;
end $$;

revoke all on function public.challenge_envoyer(uuid, jsonb) from public, anon;
revoke all on function public.challenge_annuler_envoi(uuid) from public, anon;
grant execute on function public.challenge_envoyer(uuid, jsonb) to authenticated;
grant execute on function public.challenge_annuler_envoi(uuid) to authenticated;
