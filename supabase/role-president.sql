-- Rôle « Président » et vue complète des interclubs en lecture seule (demande de Dorian du 29/12/2026).
--   La fonction « Président·e » (Équipe du club) donne maintenant deux rôles : « bureau » (inchangé) et « president ».
--   Nouveau droit « interclubs_voir » : voir toutes les équipes (noms complets, dispos, qui ramène quoi, covoiturage, feuilles de match),
--   sans rien pouvoir modifier. Il se règle dans Rôles et accès, par rôle ou par personne ; coché au départ pour « president » seulement.
--   Le fil de discussion des équipes n'est pas concerné : il reste réservé à ses membres et à la direction.
-- Peut être relancé sans risque.

-- ---------- Rôle ----------
alter table public.responsabilites drop constraint if exists responsabilites_role_check;
alter table public.responsabilites add constraint responsabilites_role_check
  check (role = any (array['direction', 'president', 'bureau', 'accueil', 'enseignant', 'coach', 'responsable', 'cordeur']));
alter table public.acces_roles drop constraint if exists acces_roles_role_check;
alter table public.acces_roles add constraint acces_roles_role_check
  check (role = any (array['president', 'bureau', 'accueil', 'enseignant', 'coach', 'responsable', 'cordeur']));

-- Les fonctions de l'équipe du club donnent les rôles (seul changement : « president » en plus de « bureau »)
create or replace function prive.equipe_sync(eid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.equipe; uid uuid; roles text[];
begin
  select * into e from public.equipe where id = eid;
  if e.id is null then return; end if;
  roles := case when e.actif then array(select distinct case f when 'direction' then 'direction' when 'coach' then 'enseignant' when 'cordeur' then 'cordeur' when 'accueil' then 'accueil' else 'bureau' end from unnest(e.fonctions) f) else '{}'::text[] end;
  if e.actif and 'president' = any(e.fonctions) then roles := roles || 'president'::text; end if;
  for uid in select c.user_id from public.comptes c where (e.personne_id is not null and c.personne_id = e.personne_id) or c.user_id = e.user_id loop
    delete from public.responsabilites r where r.user_id = uid and r.source = 'equipe' and r.groupe_id is null and not (r.role = any(roles));
    insert into public.responsabilites (user_id, role, groupe_id, source) select uid, x, null, 'equipe' from unnest(roles) x
      where not exists (select 1 from public.responsabilites r where r.user_id = uid and r.role = x and r.groupe_id is null);
    if e.actif and 'coach' = any(e.fonctions) then update public.comptes set nom_coach = coalesce(nullif(trim(e.nom_coach), ''), e.prenom) where user_id = uid; end if;
  end loop;
end $$;

-- ---------- Droit « voir tous les interclubs » ----------
insert into public.acces_roles (role, module) values ('president', 'interclubs_voir') on conflict do nothing;

create or replace function prive.ic_voit() returns boolean
language sql stable security definer set search_path = '' as $$
  select prive.ic_gere() or prive.a_acces((select auth.uid()), 'interclubs_voir');
$$;
revoke all on function prive.ic_voit() from public, anon;
grant execute on function prive.ic_voit() to authenticated;

-- Lecture seulement : les règles d'écriture (ic_gere, ic_peut) ne changent pas
drop policy if exists ice_lire on public.interclub_equipes;
create policy ice_lire on public.interclub_equipes for select to authenticated using (not archive or prive.ic_voit() or prive.ic_membre(id));
drop policy if exists icd_lire on public.interclub_dispos;
create policy icd_lire on public.interclub_dispos for select to authenticated using (prive.ic_voit() or prive.ic_membre(prive.ic_equipe_de(rencontre_id)));
drop policy if exists ica_lire on public.interclub_apports;
create policy ica_lire on public.interclub_apports for select to authenticated using (prive.ic_voit() or prive.ic_membre(prive.ic_equipe_de(rencontre_id)));
drop policy if exists icc_lire on public.interclub_covoit;
create policy icc_lire on public.interclub_covoit for select to authenticated using (prive.ic_voit() or prive.ic_membre(prive.ic_equipe_de(rencontre_id)));
drop policy if exists interclubs_lire on storage.objects;
create policy interclubs_lire on storage.objects for select to authenticated
  using (bucket_id = 'interclubs' and (prive.ic_voit() or prive.ic_membre(prive.ic_equipe_fichier(name))));

create or replace function public.ic_joueurs(p_equipe uuid)
returns table (personne_id uuid, prenom text, nom text, classement_fft text, capitaine text, moi boolean)
language sql stable security definer set search_path = '' as $$
  select j.personne_id, p.prenom,
    case when prive.ic_voit() or prive.ic_membre(p_equipe) then p.nom else left(p.nom, 1) || '.' end,
    p.classement_fft, j.capitaine, j.personne_id in (select prive.mes_personnes())
  from public.interclub_joueurs j join public.personnes p on p.id = j.personne_id
  where j.equipe_id = p_equipe and (select auth.uid()) is not null
  order by j.capitaine is null, p.nom, p.prenom;
$$;

-- ---------- Appliquer aux fonctions déjà enregistrées ----------
select prive.equipe_sync(id) from public.equipe where 'president' = any(fonctions);
