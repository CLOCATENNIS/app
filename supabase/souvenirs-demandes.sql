-- Souvenirs : demander l'accès à un dossier (demande de Dorian du 28/12/2026).
-- Option par dossier, décochée au départ : rien ne change tant qu'elle n'est pas cochée dans la gestion.
--   coché : les adhérents hors des groupes choisis voient le NOM du dossier avec un cadenas (jamais une photo, ni le nombre, ni la description)
--           et peuvent demander l'accès avec un motif facultatif ; la direction sportive accepte ou refuse.
--   accepté : la personne voit ce dossier et ses sous-dossiers « comme le dossier parent ». Un sous-dossier réservé à d'autres groupes reste fermé.
-- À appliquer AVANT la mise en ligne des écrans (la gestion enregistre la colonne demande_acces).

-- ---------- Tables ----------
alter table public.souvenirs_dossiers add column if not exists demande_acces boolean not null default false;

create table if not exists public.souvenirs_demandes (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references public.souvenirs_dossiers(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  motif text check (motif is null or length(motif) <= 300),
  statut text not null default 'attente' check (statut in ('attente', 'acceptee', 'refusee', 'retiree')),
  cree_le timestamptz not null default now(),
  traite_par uuid references auth.users(id) on delete set null,
  traite_le timestamptz,
  unique (dossier_id, user_id)   -- une seule demande par compte et par dossier : pas de relances en boucle
);
create index if not exists souvenirs_demandes_user on public.souvenirs_demandes (user_id);
create index if not exists souvenirs_demandes_traite_par on public.souvenirs_demandes (traite_par);

-- Aucun accès direct à la table : tout passe par les fonctions ci-dessous
alter table public.souvenirs_demandes enable row level security;
revoke all on public.souvenirs_demandes from anon, authenticated;

-- ---------- Droits ----------
-- Accès accordé par la direction sur ce dossier précis (la personne doit toujours être adhérente)
create or replace function prive.souv_acces_accorde(d uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select prive.est_adherent() and exists (select 1 from public.souvenirs_demandes a
    where a.dossier_id = d and a.user_id = (select auth.uid()) and a.statut = 'acceptee');
$$;

-- Voir un dossier : comme avant, plus les accès accordés sur demande
create or replace function prive.souv_voit(d uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare x record; cur uuid := d; n int := 0;
begin
  if (select auth.uid()) is null then return false; end if;
  if prive.souv_gere() or prive.souv_peut_valider(d) then return true; end if;
  loop
    n := n + 1; if n > 20 then return false; end if;
    select s.id, s.parent_id, s.cible, s.publie, s.expire_le into x from public.souvenirs_dossiers s where s.id = cur;
    if not found then return false; end if;
    if not x.publie or (x.expire_le is not null and x.expire_le < current_date) then return false; end if;
    if x.cible = 'club' and not prive.est_adherent() then return false; end if;
    if x.cible = 'groupes' and not exists (
      select 1 from public.souvenirs_dossier_groupes g where g.dossier_id = x.id
        and (g.groupe_id in (select prive.mes_groupes()) or g.groupe_id in (select prive.groupes_encadres())))
      and not prive.souv_acces_accorde(x.id) then return false; end if;
    exit when x.parent_id is null;
    cur := x.parent_id;
  end loop;
  return true;
end $$;

-- Dossier fermé pour la personne connectée, mais sur lequel elle peut demander l'accès
-- (le dossier parent doit lui être visible : on ne révèle pas le nom d'un dossier rangé dans un dossier caché)
create or replace function prive.souv_demandable(d uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and prive.est_adherent() and exists (
    select 1 from public.souvenirs_dossiers s where s.id = d and s.demande_acces and s.cible = 'groupes' and s.publie
      and (s.expire_le is null or s.expire_le >= current_date)
      and (s.parent_id is null or prive.souv_voit(s.parent_id)))
    and not prive.souv_voit(d);
$$;

-- Public visé (pour les notifications) : comme avant, plus les personnes à qui l'accès a été accordé
create or replace function prive.souv_destinataires(d uuid) returns uuid[]
language plpgsql stable security definer set search_path = '' as $$
declare x record; cur uuid := d; n int := 0;
begin
  loop
    n := n + 1; if n > 20 then return '{}'; end if;
    select s.id, s.parent_id, s.cible into x from public.souvenirs_dossiers s where s.id = cur;
    if not found then return '{}'; end if;
    exit when x.cible <> 'parent';
    cur := x.parent_id;
  end loop;
  if x.cible = 'club' then
    return array(select c.user_id from public.comptes c where c.foyer_id is not null or c.personne_id is not null);
  end if;
  return array(select v.user_id from prive.comptes_voyant(array(
    select gm.personne_id from public.groupe_membres gm join public.souvenirs_dossier_groupes g on g.groupe_id = gm.groupe_id where g.dossier_id = x.id)) v
    union
    select a.user_id from public.souvenirs_demandes a join public.comptes c on c.user_id = a.user_id
    where a.dossier_id = x.id and a.statut = 'acceptee' and (c.foyer_id is not null or c.personne_id is not null));
end $$;

-- ---------- Côté adhérents ----------
-- Dossiers à montrer avec un cadenas, et où en est ma demande
create or replace function public.souv_demandables() returns table (dossier_id uuid, parent_id uuid, titre text, statut text)
language sql stable security definer set search_path = '' as $$
  select d.id, d.parent_id, d.titre, a.statut
  from public.souvenirs_dossiers d
  left join public.souvenirs_demandes a on a.dossier_id = d.id and a.user_id = (select auth.uid())
  where d.demande_acces and prive.souv_demandable(d.id)
  order by d.ordre, d.cree_le desc;
$$;

create or replace function public.souv_demander(p_dossier uuid, p_motif text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); m text := left(nullif(trim(p_motif), ''), 300); t text; n int; s text;
begin
  if me is null then raise exception 'connexion requise'; end if;
  if not prive.souv_demandable(p_dossier) then raise exception 'Ce dossier n''accepte pas de demande d''accès'; end if;
  insert into public.souvenirs_demandes (dossier_id, user_id, motif) values (p_dossier, me, m) on conflict (dossier_id, user_id) do nothing;
  get diagnostics n = row_count;
  if n = 0 then
    select a.statut into s from public.souvenirs_demandes a where a.dossier_id = p_dossier and a.user_id = me;
    return s;
  end if;
  select d.titre into t from public.souvenirs_dossiers d where d.id = p_dossier;
  perform prive.prevenir(array(select distinct r.user_id from public.responsabilites r where r.role = 'direction' and r.groupe_id is null),
    'Demande d''accès · ' || t, prive.nom_compte(me) || coalesce(' : ' || m, ' demande à voir ce dossier'), '/app/gestion/#/souvenirs/demandes', 'souv-demandes');
  return 'attente';
end $$;

-- ---------- Côté direction sportive ----------
-- Toutes les demandes, avec de quoi décider : qui est derrière le compte et dans quels groupes
create or replace function public.souv_demandes_liste() returns table (id uuid, dossier_id uuid, titre text, nom text, famille text, groupes text, motif text, statut text, cree_le timestamptz, traite_le timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not prive.direction_de(auth.uid()) then return; end if;
  return query
    select a.id, a.dossier_id, d.titre, prive.nom_compte(a.user_id),
      (select string_agg(p.prenom || ' ' || p.nom, ', ' order by p.prenom) from public.personnes p where p.id in (select prive.personnes_du_compte(a.user_id))),
      (select string_agg(distinct g.nom, ', ') from public.groupe_membres gm join public.groupes g on g.id = gm.groupe_id where gm.personne_id in (select prive.personnes_du_compte(a.user_id))),
      a.motif, a.statut, a.cree_le, a.traite_le
    from public.souvenirs_demandes a join public.souvenirs_dossiers d on d.id = a.dossier_id
    order by (a.statut = 'attente') desc, coalesce(a.traite_le, a.cree_le) desc;
end $$;

-- Accepter, refuser, ou revenir sur une décision (refuser une demande acceptée = retirer l'accès)
create or replace function public.souv_repondre(p_demande uuid, p_ok boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); a public.souvenirs_demandes; s text; t text;
begin
  if me is null or not prive.direction_de(me) then raise exception 'Réservé à la direction sportive'; end if;
  if p_ok is null then raise exception 'réponse manquante'; end if;
  select * into a from public.souvenirs_demandes where id = p_demande for update;
  if a.id is null then raise exception 'Demande introuvable'; end if;
  s := case when p_ok then 'acceptee' when a.statut in ('acceptee', 'retiree') then 'retiree' else 'refusee' end;
  if s = a.statut then return s; end if;
  update public.souvenirs_demandes set statut = s, traite_par = me, traite_le = now() where id = a.id;
  select d.titre into t from public.souvenirs_dossiers d where d.id = a.dossier_id;
  if s = 'acceptee' then
    perform prive.prevenir(array[a.user_id], 'Accès accordé 📸', 'Tu peux maintenant voir le dossier « ' || t || ' »', '/app/#/souvenirs/' || a.dossier_id, 'souv-dem-' || a.dossier_id);
  elsif s = 'refusee' then
    perform prive.prevenir(array[a.user_id], 'Souvenirs · ' || t, 'Ta demande d''accès n''a pas été acceptée', '/app/#/souvenirs', 'souv-dem-' || a.dossier_id);
  end if; -- accès retiré : pas de notification
  return s;
end $$;

-- ---------- Autorisations ----------
revoke execute on function public.souv_demandables(), public.souv_demander(uuid, text), public.souv_demandes_liste(), public.souv_repondre(uuid, boolean) from public, anon;
grant execute on function public.souv_demandables(), public.souv_demander(uuid, text), public.souv_demandes_liste(), public.souv_repondre(uuid, boolean) to authenticated;
