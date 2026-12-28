-- Interclubs : les capitaines ajoutent des joueurs et des personnes dans la discussion (demande de Dorian du 28/12/2026).
-- Et correction : un joueur qui crée son compte après la création de la discussion y entre maintenant tout seul
-- (avant, la discussion n'était mise à jour que si on modifiait l'équipe ou si la direction ouvrait la page Discussions).
--   cap_joueurs (réglage « interclubs », actif au départ) : ajouter un joueur à l'équipe, ou quelqu'un à la discussion seulement.
--   Un capitaine ne retire que les personnes ajoutées par un capitaine : les joueurs mis par le club, seul le club les retire.
--   On ajoute une personne (sa fiche), pas un compte : sans compte, elle entrera dans la discussion dès sa première connexion.

-- ---------- Tables ----------
alter table public.interclub_joueurs add column if not exists ajoute_par uuid references auth.users(id) on delete set null; -- rempli seulement si ajouté par un capitaine
create index if not exists interclub_joueurs_ajoute_par on public.interclub_joueurs (ajoute_par);

-- Personnes ajoutées à la discussion de l'équipe sans être joueurs (remplaçant, accompagnant…)
create table if not exists public.interclub_invites (
  equipe_id uuid not null references public.interclub_equipes(id) on delete cascade,
  personne_id uuid not null references public.personnes(id) on delete cascade,
  ajoute_par uuid references auth.users(id) on delete set null,
  ajoute_le timestamptz not null default now(),
  primary key (equipe_id, personne_id)
);
create index if not exists interclub_invites_personne on public.interclub_invites (personne_id);
create index if not exists interclub_invites_ajoute_par on public.interclub_invites (ajoute_par);
alter table public.interclub_invites enable row level security; -- aucun accès direct : tout passe par les fonctions
revoke all on public.interclub_invites from anon, authenticated;

-- ---------- Membres de la discussion ----------
-- Comme avant, plus les personnes ajoutées à la discussion seulement (source « interclub »)
create or replace function prive.disc_synchroniser(p_disc uuid)
 returns integer
language plpgsql security definer set search_path = '' as $$
declare d public.discussions; n integer;
begin
  select * into d from public.discussions where id = p_disc;
  if d.id is null then raise exception 'discussion introuvable'; end if;
  if d.type = 'prive' then
    select count(*) into n from public.discussion_membres where discussion_id = p_disc and not exclu;
    return n;
  end if;
  create temp table if not exists _cible (user_id uuid primary key, role text) on commit drop;
  truncate _cible;
  if d.source = 'tous' then
    insert into _cible select distinct c.user_id, 'membre' from public.comptes c on conflict do nothing;
  elsif d.source = 'groupe' and cardinality(d.groupes) > 0 then
    insert into _cible select distinct v.user_id, 'membre' from prive.comptes_voyant(array(select gm.personne_id from public.groupe_membres gm where gm.groupe_id = any(d.groupes))) v on conflict do nothing;
    insert into _cible select distinct r.user_id, 'admin' from public.responsabilites r where r.groupe_id = any(d.groupes)
      on conflict (user_id) do update set role = 'admin';
  elsif d.source = 'double' and d.double_categorie is not null then
    insert into _cible select distinct v.user_id, 'membre' from prive.comptes_voyant(array(
      select x from public.double_equipes e, unnest(array[e.personne1, e.personne2]) x
      where e.categorie = d.double_categorie and (d.double_poule is null or e.poule = d.double_poule) and x is not null)) v on conflict do nothing;
  elsif d.source = 'nextgen' then
    insert into _cible select distinct v.user_id, 'membre' from prive.comptes_voyant(array(
      select ng.personne_id from public.nextgen ng where ng.au is null or ng.au >= current_date)) v on conflict do nothing;
  elsif d.source = 'interclub' and d.interclub_equipe_id is not null then
    insert into _cible select distinct v.user_id, 'membre' from prive.comptes_voyant(array(
      select j.personne_id from public.interclub_joueurs j where j.equipe_id = d.interclub_equipe_id
      union select i.personne_id from public.interclub_invites i where i.equipe_id = d.interclub_equipe_id)) v on conflict do nothing;
    insert into _cible select u, 'admin' from unnest(prive.ic_comptes_capitaines(d.interclub_equipe_id)) u
      on conflict (user_id) do update set role = 'admin';
  end if;
  if not d.jeunes then delete from _cible where prive.compte_jeune(user_id); end if;
  insert into _cible select distinct r.user_id, 'admin' from public.responsabilites r where r.role = 'direction' and r.groupe_id is null
    on conflict (user_id) do update set role = 'admin';
  insert into public.discussion_membres (discussion_id, user_id, role, origine)
    select p_disc, c.user_id, c.role, 'auto' from _cible c
    on conflict (discussion_id, user_id) do update set role = case when public.discussion_membres.origine = 'manuel' then public.discussion_membres.role else excluded.role end;
  delete from public.discussion_membres m where m.discussion_id = p_disc and m.origine = 'auto'
    and not exists (select 1 from _cible c where c.user_id = m.user_id);
  select count(*) into n from public.discussion_membres where discussion_id = p_disc and not exclu;
  return n;
end $$;

drop trigger if exists ic_fil_suivre on public.interclub_invites;
create trigger ic_fil_suivre after insert or delete on public.interclub_invites for each row execute function prive.ic_fil_suivre();
drop trigger if exists zz_journal on public.interclub_invites;
create trigger zz_journal after insert or delete on public.interclub_invites for each row execute function prive.journaliser();

-- Remet à jour toutes les discussions qui suivent un groupe, une équipe, la Next Gen… (jamais les fils à la main ni les messages privés)
create or replace function prive.discussions_suivre() returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select id from public.discussions where not archive and type <> 'prive' and source in ('tous', 'groupe', 'double', 'nextgen', 'interclub') loop
    begin perform prive.disc_synchroniser(r.id); exception when others then null; end; -- une discussion en erreur ne bloque pas les autres
  end loop;
end $$;

-- Nouveau compte, ou compte relié à une fiche ou à une famille : il entre tout de suite dans ses discussions
create or replace function prive.disc_suivre_compte() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.personne_id is not distinct from old.personne_id and new.foyer_id is not distinct from old.foyer_id then return null; end if;
  perform prive.discussions_suivre();
  return null;
exception when others then return null; -- la création d'un compte ne doit jamais échouer à cause d'une discussion
end $$;
drop trigger if exists disc_suivre_compte on public.comptes;
create trigger disc_suivre_compte after insert or update of personne_id, foyer_id on public.comptes for each row execute function prive.disc_suivre_compte();

-- Filet de sécurité chaque nuit (changements de groupes, de famille…)
select cron.unschedule(jobid) from cron.job where jobname = 'discussions-suivre';
select cron.schedule('discussions-suivre', '20 3 * * *', $$ select prive.discussions_suivre(); $$);

-- ---------- Capitaines ----------
-- Où en est une personne dans la discussion : « dedans », « sans_compte » (pas encore sur l'appli) ou « absent »
create or replace function prive.ic_etat_fil(e uuid, p uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case when q.discussion_id is null then null
    when exists (select 1 from public.discussion_membres m join prive.comptes_voyant(array[p]) v on v.user_id = m.user_id where m.discussion_id = q.discussion_id and not m.exclu) then 'dedans'
    when not exists (select 1 from prive.comptes_voyant(array[p])) then 'sans_compte'
    else 'absent' end
  from public.interclub_equipes q where q.id = e;
$$;

-- Joueurs et personnes ajoutées à la discussion, pour les capitaines et la gestion
create or replace function public.ic_effectif(p_equipe uuid) returns table (personne_id uuid, prenom text, nom text, type text, fil text, retirable boolean)
language plpgsql stable security definer set search_path = '' as $$
declare g boolean := prive.ic_gere();
begin
  if (select auth.uid()) is null or not prive.ic_peut(p_equipe, 'cap_joueurs') then return; end if;
  return query
    select j.personne_id, p.prenom, p.nom, 'joueur'::text, prive.ic_etat_fil(p_equipe, j.personne_id), g or (j.ajoute_par is not null and j.capitaine is null)
      from public.interclub_joueurs j join public.personnes p on p.id = j.personne_id where j.equipe_id = p_equipe
    union all
    select i.personne_id, p.prenom, p.nom, 'discussion'::text, prive.ic_etat_fil(p_equipe, i.personne_id), g or i.ajoute_par is not null
      from public.interclub_invites i join public.personnes p on p.id = i.personne_id where i.equipe_id = p_equipe
    order by 4 desc, 3, 2;
end $$;

-- Chercher un adhérent à ajouter
create or replace function public.ic_chercher(p_equipe uuid, p_q text) returns table (personne_id uuid, prenom text, nom text, classement_fft text, type text, compte boolean)
language plpgsql stable security definer set search_path = '' as $$
declare t text := lower(trim(coalesce(p_q, '')));
begin
  if (select auth.uid()) is null or not prive.ic_peut(p_equipe, 'cap_joueurs') then raise exception 'non autorisé'; end if;
  if length(t) < 2 then return; end if;
  return query
    select p.id, p.prenom, p.nom, p.classement_fft,
      case when exists (select 1 from public.interclub_joueurs j where j.equipe_id = p_equipe and j.personne_id = p.id) then 'joueur'
           when exists (select 1 from public.interclub_invites i where i.equipe_id = p_equipe and i.personne_id = p.id) then 'discussion' end,
      exists (select 1 from prive.comptes_voyant(array[p.id]))
    from public.personnes p
    where coalesce(p.actif, true) and not coalesce(p.demo, false)
      and (position(t in lower(p.prenom || ' ' || p.nom)) > 0 or position(t in lower(p.nom || ' ' || p.prenom)) > 0)
    order by p.nom, p.prenom limit 12;
end $$;

-- p_ou : 'equipe' (joueur, donc aussi dans la discussion) ou 'discussion' (discussion seulement)
create or replace function public.ic_ajouter(p_equipe uuid, p_personne uuid, p_ou text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g boolean := prive.ic_gere(); e public.interclub_equipes; p public.personnes; n int;
begin
  if me is null or not prive.ic_peut(p_equipe, 'cap_joueurs') then raise exception 'Réservé aux capitaines de l''équipe'; end if;
  if p_ou is null or p_ou not in ('equipe', 'discussion') then raise exception 'choix manquant'; end if;
  select * into e from public.interclub_equipes where id = p_equipe and not archive;
  if e.id is null then raise exception 'Équipe introuvable'; end if;
  select * into p from public.personnes where id = p_personne and coalesce(actif, true) and not coalesce(demo, false);
  if p.id is null then raise exception 'Adhérent introuvable'; end if;
  if exists (select 1 from public.interclub_joueurs j where j.equipe_id = e.id and j.personne_id = p.id) then raise exception '% est déjà dans l''équipe', p.prenom; end if;
  if p_ou = 'equipe' then
    insert into public.interclub_joueurs (equipe_id, personne_id, ajoute_par) values (e.id, p.id, case when g then null else me end) on conflict do nothing;
    get diagnostics n = row_count;
    delete from public.interclub_invites where equipe_id = e.id and personne_id = p.id;
  else
    if e.discussion_id is null then raise exception 'Cette équipe n''a pas de discussion'; end if;
    insert into public.interclub_invites (equipe_id, personne_id, ajoute_par) values (e.id, p.id, case when g then null else me end) on conflict do nothing;
    get diagnostics n = row_count;
  end if;
  if n > 0 then
    perform prive.prevenir(array(select distinct v.user_id from prive.comptes_voyant(array[p.id]) v where v.user_id <> me and (p_ou = 'equipe' or not prive.compte_jeune(v.user_id))),
      'Interclubs · ' || e.nom, p.prenom || case when p_ou = 'equipe' then ' rejoint l''équipe' else ' rejoint la discussion de l''équipe' end,
      case when p_ou = 'equipe' then '/app/#/interclubs/' || e.id else '/app/#/discussion/' || e.discussion_id end, 'ic-ajout-' || e.id);
    if not g and p_ou = 'equipe' then
      perform prive.prevenir(array(select distinct r.user_id from public.responsabilites r where r.role = 'direction' and r.groupe_id is null),
        'Interclubs · ' || e.nom, prive.nom_compte(me) || ' a ajouté ' || p.prenom || ' ' || p.nom || ' à l''équipe', '/app/gestion/#/interclubs/' || e.id, 'ic-effectif-' || e.id);
    end if;
  end if;
  return prive.ic_etat_fil(e.id, p.id);
end $$;

create or replace function public.ic_retirer(p_equipe uuid, p_personne uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g boolean := prive.ic_gere(); nj int; ni int; t text; qui text;
begin
  if me is null or not prive.ic_peut(p_equipe, 'cap_joueurs') then raise exception 'Réservé aux capitaines de l''équipe'; end if;
  delete from public.interclub_joueurs j where j.equipe_id = p_equipe and j.personne_id = p_personne and (g or (j.ajoute_par is not null and j.capitaine is null));
  get diagnostics nj = row_count;
  delete from public.interclub_invites i where i.equipe_id = p_equipe and i.personne_id = p_personne and (g or i.ajoute_par is not null);
  get diagnostics ni = row_count;
  if nj + ni = 0 then raise exception 'Cette personne a été ajoutée par le club : demande à la direction sportive'; end if;
  if nj > 0 then
    -- plus rien à son nom sur les rencontres à venir
    delete from public.interclub_dispos x using public.interclub_rencontres r where r.id = x.rencontre_id and r.equipe_id = p_equipe and x.personne_id = p_personne and (r.jour is null or r.jour >= current_date);
    delete from public.interclub_apports x using public.interclub_rencontres r where r.id = x.rencontre_id and r.equipe_id = p_equipe and x.personne_id = p_personne and (r.jour is null or r.jour >= current_date);
    delete from public.interclub_covoit x using public.interclub_rencontres r where r.id = x.rencontre_id and r.equipe_id = p_equipe and x.personne_id = p_personne and (r.jour is null or r.jour >= current_date);
    if not g then
      select nom into t from public.interclub_equipes where id = p_equipe;
      select prenom || ' ' || nom into qui from public.personnes where id = p_personne;
      perform prive.prevenir(array(select distinct r.user_id from public.responsabilites r where r.role = 'direction' and r.groupe_id is null),
        'Interclubs · ' || t, prive.nom_compte(me) || ' a retiré ' || qui || ' de l''équipe', '/app/gestion/#/interclubs/' || p_equipe, 'ic-effectif-' || p_equipe);
    end if;
  end if;
end $$;

-- ---------- Autorisations ----------
revoke execute on function public.ic_effectif(uuid), public.ic_chercher(uuid, text), public.ic_ajouter(uuid, uuid, text), public.ic_retirer(uuid, uuid) from public, anon;
grant execute on function public.ic_effectif(uuid), public.ic_chercher(uuid, text), public.ic_ajouter(uuid, uuid, text), public.ic_retirer(uuid, uuid) to authenticated;

-- Mise à niveau immédiate
select prive.discussions_suivre();
