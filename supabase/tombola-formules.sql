-- Tombola : formules de tickets en plus (ex. 7 pour 10 €, 15 pour 20 €) et tickets offerts (04/12/2026)
-- Le prix d'une commande = la combinaison de formules la moins chère pour les tickets payants (nb - offerts).
-- Les commandes existantes gardent leur montant : il n'est recalculé que si le nombre de tickets ou d'offerts change.

alter table public.fetes add column if not exists formules jsonb;
alter table public.tombola_commandes add column if not exists offerts integer not null default 0;
alter table public.tombola_commandes drop constraint if exists tombola_commandes_offerts_ok;
alter table public.tombola_commandes add constraint tombola_commandes_offerts_ok check (offerts >= 0 and offerts < nb);

create or replace function prive.tombola_montant(p_edition text, p_nb integer)
 returns numeric
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare
  f public.fetes; nbs int[]; prix numeric[]; best numeric[]; i int; j int; x jsonb;
begin
  select * into f from public.fetes where edition = p_edition;
  if not found or p_nb is null or p_nb <= 0 then return 0; end if;
  nbs := array[1]; prix := array[coalesce(f.prix_ticket, 0)];
  if coalesce(f.carnet_nb, 0) > 1 then nbs := nbs || f.carnet_nb; prix := prix || coalesce(f.prix_carnet, 0); end if;
  if jsonb_typeof(f.formules) = 'array' then
    for x in select * from jsonb_array_elements(f.formules) loop
      if (x->>'nb') ~ '^\d+$' and (x->>'nb')::int > 1 and (x->>'prix') ~ '^\d+(\.\d+)?$' then
        nbs := nbs || (x->>'nb')::int; prix := prix || (x->>'prix')::numeric;
      end if;
    end loop;
  end if;
  best := array_fill(null::numeric, array[p_nb + 1], array[0]);
  best[0] := 0;
  for i in 1..p_nb loop
    for j in 1..array_length(nbs, 1) loop
      if nbs[j] <= i and best[i - nbs[j]] is not null and (best[i] is null or best[i - nbs[j]] + prix[j] < best[i]) then
        best[i] := best[i - nbs[j]] + prix[j];
      end if;
    end loop;
  end loop;
  return best[p_nb];
end $function$;

create or replace function prive.tombola_avant()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare dernier int;
begin
  new.offerts := coalesce(new.offerts, 0);
  if tg_op = 'INSERT' or new.nb is distinct from old.nb or new.offerts is distinct from old.offerts then
    new.montant := prive.tombola_montant(new.edition, new.nb - new.offerts);
  end if;
  -- commande déjà payée dont le nombre de tickets change : nouveaux numéros
  if tg_op = 'UPDATE' and new.statut = 'paye' and new.nb is distinct from old.nb then
    new.numeros := null;
  end if;
  if new.statut = 'paye' and new.numeros is null then
    perform pg_advisory_xact_lock(hashtext('tombola:' || new.edition));
    select coalesce(max(n), 0) into dernier
      from public.tombola_commandes c, unnest(c.numeros) n where c.edition = new.edition and c.id <> new.id;
    new.numeros := array(select generate_series(dernier + 1, dernier + new.nb));
    new.paye_le := coalesce(new.paye_le, now());
  end if;
  if new.statut <> 'paye' and tg_op = 'UPDATE' and old.statut = 'paye' then
    new.numeros := null; new.paye_le := null;
  end if;
  return new;
end $function$;

-- « Mes tickets » côté familles : on renvoie aussi les tickets offerts
create or replace function public.fete_ma_reponse(p_edition text, p_jeton uuid default null::uuid)
 returns json
 language sql
 stable security definer
 set search_path to ''
as $function$
  select json_build_object(
    'participation', (select json_build_object('id', p.id, 'jeton', p.jeton, 'nom', p.nom, 'contact', p.contact, 'groupe', p.groupe, 'avec_invites', p.avec_invites, 'photos', p.photos, 'email_photos', p.email_photos, 'annule', p.annule)
      from public.fete_participations p where p.edition = p_edition and ((p_jeton is not null and p.jeton = p_jeton) or (auth.uid() is not null and p.user_id = auth.uid()))
      order by p.maj_le desc limit 1),
    'tickets', coalesce((select json_agg(json_build_object('id', c.id, 'nb', c.nb, 'offerts', c.offerts, 'montant', c.montant, 'statut', c.statut, 'numeros', c.numeros, 'cree_le', c.cree_le) order by c.cree_le)
      from public.tombola_commandes c where c.edition = p_edition and c.statut <> 'annule' and ((p_jeton is not null and c.jeton = p_jeton) or (auth.uid() is not null and c.user_id = auth.uid()))), '[]'::json),
    'familles', (select count(*) from public.fete_participations p where p.edition = p_edition and not p.annule)
  );
$function$;

-- Noël 2026 : 7 tickets pour 10 €, 15 pour 20 € (choix de Dorian, 04/12/2026)
update public.fetes set formules = '[{"nb":7,"prix":10},{"nb":15,"prix":20}]'::jsonb where edition = 'noel-2026';
