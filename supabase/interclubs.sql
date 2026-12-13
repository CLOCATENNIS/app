-- Interclubs (demande de Dorian du 13/12/2026) : les équipes du club engagées en championnat FFT, tout au même endroit.
-- Cahier des charges : Notion « Module Interclubs — cahier des charges V1 ».
-- Une équipe = joueurs (dont capitaine et capitaine adjoint, mêmes droits), rencontres, disponibilités, composition,
-- « qui ramène quoi », covoiturage, fil de discussion automatique, et la poule Ten'Up (lien + import du fichier Excel).
-- Droits :
--   gérer (créer les équipes, joueurs, capitaines, tout modifier) : module « interclubs » de Rôles et accès (direction toujours)
--   capitaine d'interclub : agit seulement sur son équipe ; ce qu'il peut faire est réglé par le club (réglage « interclubs »)
--   joueur de l'équipe (ou parent d'un jeune joueur) : voit la fiche, répond aux dispos, « qui ramène quoi », covoiturage, fil
--   tout adhérent connecté : voit les équipes, les joueurs, le calendrier, la compo publiée et le classement

-- ---------- Tables ----------
create table if not exists public.interclub_equipes (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(trim(nom)) between 1 and 60),          -- nom affiché (ex. « +45 messieurs »)
  saison text,                                                             -- ex. « 2027 »
  nb_simples smallint not null default 4 check (nb_simples between 0 and 12),
  nb_doubles smallint not null default 2 check (nb_doubles between 0 and 12),
  tenup_lien text check (tenup_lien is null or tenup_lien ~ '^https://tenup\.fft\.fr/'),
  tenup_championnat text,                                                  -- numéros lus dans le lien ou le fichier
  tenup_poule text,
  tenup_nom text,                                                          -- nom exact de l'équipe sur Ten'Up (ex. « C.L.O.C. ACHERES 1 »)
  tenup_titre text,                                                        -- ex. « Coupe de Doubles 2027 »
  tenup_division text,                                                     -- ex. « DIVISION 1 - PHASE PRELIMINAIRE - POULE B »
  classement jsonb not null default '[]'::jsonb,                           -- [{rang, equipe, points, rencontres, matchs, sets, jeux}]
  calendrier jsonb not null default '[]'::jsonb,                           -- toutes les rencontres de la poule : [{journee, date, domicile, exterieur, resultat}]
  maj_tenup_le timestamptz,
  maj_tenup_par text,
  rappel boolean not null default true,                                    -- rappel 2 jours avant chaque rencontre
  covoiturage boolean not null default true,
  apports text[] not null default array['Viennoiseries', 'Pain', 'Boissons'],
  club_fournit text check (club_fournit is null or length(club_fournit) <= 300),
  discussion_id uuid references public.discussions(id) on delete set null,
  archive boolean not null default false,
  ordre integer not null default 100,
  cree_par uuid default auth.uid() references auth.users(id) on delete set null,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);

create table if not exists public.interclub_joueurs (
  equipe_id uuid not null references public.interclub_equipes(id) on delete cascade,
  personne_id uuid not null references public.personnes(id) on delete cascade,
  capitaine text check (capitaine is null or capitaine in ('capitaine', 'adjoint')),
  ajoute_le timestamptz not null default now(),
  primary key (equipe_id, personne_id)
);
create index if not exists interclub_joueurs_personne on public.interclub_joueurs (personne_id);

create table if not exists public.interclub_rencontres (
  id uuid primary key default gen_random_uuid(),
  equipe_id uuid not null references public.interclub_equipes(id) on delete cascade,
  journee smallint,
  jour date,
  heure time,
  domicile boolean not null default true,
  adversaire text not null default '' check (length(adversaire) <= 80),
  lieu text check (lieu is null or length(lieu) <= 200),                   -- adresse si à l'extérieur
  rdv_heure time,
  rdv_lieu text check (rdv_lieu is null or length(rdv_lieu) <= 120),
  statut text not null default 'prevue' check (statut in ('prevue', 'reportee', 'annulee')),
  annule_pluie boolean not null default false,
  note text check (note is null or length(note) <= 500),
  score_club smallint,
  score_adv smallint,
  compo jsonb,                                                             -- { simples: [personne_id|null…], doubles: [[p1, p2]…] }
  compo_publiee_le timestamptz,
  rappel_envoye_le timestamptz,
  maj_le timestamptz not null default now()
);
create index if not exists interclub_rencontres_equipe on public.interclub_rencontres (equipe_id, jour);

create table if not exists public.interclub_dispos (
  rencontre_id uuid not null references public.interclub_rencontres(id) on delete cascade,
  personne_id uuid not null references public.personnes(id) on delete cascade,
  reponse text not null check (reponse in ('oui', 'non', 'peutetre')),
  maj_le timestamptz not null default now(),
  maj_par uuid default auth.uid() references auth.users(id) on delete set null,
  primary key (rencontre_id, personne_id)
);

-- « Qui ramène quoi » : une ligne par objet pris en charge
create table if not exists public.interclub_apports (
  rencontre_id uuid not null references public.interclub_rencontres(id) on delete cascade,
  objet text not null check (length(trim(objet)) between 1 and 60),
  personne_id uuid not null references public.personnes(id) on delete cascade,
  maj_le timestamptz not null default now(),
  primary key (rencontre_id, objet)
);

-- Covoiturage : qui conduit (et combien de places), qui cherche une place
create table if not exists public.interclub_covoit (
  rencontre_id uuid not null references public.interclub_rencontres(id) on delete cascade,
  personne_id uuid not null references public.personnes(id) on delete cascade,
  type text not null check (type in ('conducteur', 'passager')),
  places smallint check (places is null or places between 1 and 8),
  maj_le timestamptz not null default now(),
  primary key (rencontre_id, personne_id)
);

-- Le fil de discussion d'une équipe est un fil de l'appli comme les autres, avec une source « interclub »
alter table public.discussions add column if not exists interclub_equipe_id uuid references public.interclub_equipes(id) on delete set null;
alter table public.discussions drop constraint if exists discussions_source_check;
alter table public.discussions add constraint discussions_source_check
  check (source = any (array['tous', 'groupe', 'double', 'nextgen', 'manuel', 'annonce', 'equipe', 'reponse', 'interclub']));

-- ---------- Droits ----------
create or replace function prive.ic_gere() returns boolean
language sql stable security definer set search_path = '' as $$
  select prive.a_acces((select auth.uid()), 'interclubs');
$$;

-- Réglages du club (droits des capitaines, valeurs par défaut)
create or replace function prive.ic_reglage(c text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select (r.valeur ->> c)::boolean from public.reglages_publics r where r.cle = 'interclubs'), true);
$$;

-- Le compte connecté est capitaine (ou adjoint) de l'équipe : sa fiche, ou la fiche d'un enfant de son foyer
create or replace function prive.ic_capitaine(e uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.interclub_joueurs j where j.equipe_id = e and j.capitaine is not null and j.personne_id in (select prive.mes_personnes()));
$$;

-- Le capitaine peut faire cette action (réglée par le club), ou la personne gère le module
create or replace function prive.ic_peut(e uuid, action text) returns boolean
language sql stable security definer set search_path = '' as $$
  select prive.ic_gere() or (prive.ic_capitaine(e) and prive.ic_reglage(action));
$$;

-- Le compte connecté fait partie de l'équipe (lui ou un enfant de son foyer)
create or replace function prive.ic_membre(e uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.interclub_joueurs j where j.equipe_id = e and j.personne_id in (select prive.mes_personnes()));
$$;

create or replace function prive.ic_equipe_de(r uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select equipe_id from public.interclub_rencontres where id = r;
$$;

-- Comptes à prévenir pour une équipe : chaque joueur (ou ses parents pour un jeune), sans les comptes jeunes eux-mêmes si un parent est là
create or replace function prive.ic_comptes(e uuid) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct v.user_id), '{}') from prive.comptes_voyant(array(select j.personne_id from public.interclub_joueurs j where j.equipe_id = e)) v;
$$;
create or replace function prive.ic_comptes_capitaines(e uuid) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct v.user_id), '{}') from prive.comptes_voyant(array(select j.personne_id from public.interclub_joueurs j where j.equipe_id = e and j.capitaine is not null)) v;
$$;

revoke all on function prive.ic_gere(), prive.ic_reglage(text), prive.ic_capitaine(uuid), prive.ic_peut(uuid, text), prive.ic_membre(uuid), prive.ic_equipe_de(uuid), prive.ic_comptes(uuid), prive.ic_comptes_capitaines(uuid) from public, anon;
grant execute on function prive.ic_gere(), prive.ic_reglage(text), prive.ic_capitaine(uuid), prive.ic_peut(uuid, text), prive.ic_membre(uuid), prive.ic_equipe_de(uuid) to authenticated;

alter table public.interclub_equipes enable row level security;
alter table public.interclub_joueurs enable row level security;
alter table public.interclub_rencontres enable row level security;
alter table public.interclub_dispos enable row level security;
alter table public.interclub_apports enable row level security;
alter table public.interclub_covoit enable row level security;

-- Équipes, joueurs et rencontres : visibles par tous les adhérents connectés ; écrits par la gestion
-- (les capitaines passent par les fonctions ci-dessous, qui ne touchent que ce que le club leur permet)
drop policy if exists ice_lire on public.interclub_equipes;
create policy ice_lire on public.interclub_equipes for select to authenticated using (not archive or prive.ic_gere() or prive.ic_membre(id));
drop policy if exists ice_gerer on public.interclub_equipes;
create policy ice_gerer on public.interclub_equipes for all to authenticated using (prive.ic_gere()) with check (prive.ic_gere());

drop policy if exists icj_lire on public.interclub_joueurs;
create policy icj_lire on public.interclub_joueurs for select to authenticated using (true);
drop policy if exists icj_gerer on public.interclub_joueurs;
create policy icj_gerer on public.interclub_joueurs for all to authenticated using (prive.ic_gere()) with check (prive.ic_gere());

drop policy if exists icr_lire on public.interclub_rencontres;
create policy icr_lire on public.interclub_rencontres for select to authenticated using (true);
drop policy if exists icr_gerer on public.interclub_rencontres;
create policy icr_gerer on public.interclub_rencontres for all to authenticated using (prive.ic_gere()) with check (prive.ic_gere());

-- Dispos, apports, covoiturage : l'équipe, ses capitaines et la gestion les voient ; chacun écrit pour lui (ou ses enfants)
drop policy if exists icd_lire on public.interclub_dispos;
create policy icd_lire on public.interclub_dispos for select to authenticated using (prive.ic_gere() or prive.ic_membre(prive.ic_equipe_de(rencontre_id)));
drop policy if exists ica_lire on public.interclub_apports;
create policy ica_lire on public.interclub_apports for select to authenticated using (prive.ic_gere() or prive.ic_membre(prive.ic_equipe_de(rencontre_id)));
drop policy if exists icc_lire on public.interclub_covoit;
create policy icc_lire on public.interclub_covoit for select to authenticated using (prive.ic_gere() or prive.ic_membre(prive.ic_equipe_de(rencontre_id)));
-- (aucune écriture directe : tout passe par ic_dispo, ic_apport, ic_covoit)

-- Historique de la gestion
drop trigger if exists zz_journal on public.interclub_equipes;
create trigger zz_journal after insert or update or delete on public.interclub_equipes for each row execute function prive.journaliser();
drop trigger if exists zz_journal on public.interclub_joueurs;
create trigger zz_journal after insert or update or delete on public.interclub_joueurs for each row execute function prive.journaliser();
drop trigger if exists zz_journal on public.interclub_rencontres;
create trigger zz_journal after insert or update or delete on public.interclub_rencontres for each row execute function prive.journaliser();

create or replace function prive.ic_maj() returns trigger language plpgsql set search_path = '' as $$
begin new.maj_le := now(); return new; end $$;
drop trigger if exists ic_maj on public.interclub_equipes;
create trigger ic_maj before update on public.interclub_equipes for each row execute function prive.ic_maj();
drop trigger if exists ic_maj on public.interclub_rencontres;
create trigger ic_maj before update on public.interclub_rencontres for each row execute function prive.ic_maj();

-- ---------- Fil de discussion de l'équipe ----------
-- La synchronisation des fils est la même que celle de l'appli, avec une source de plus (« interclub ») :
-- membres = comptes qui voient un joueur de l'équipe (parents pour un jeune), capitaines en animateurs, direction toujours.
create or replace function prive.disc_synchroniser(p_disc uuid) returns integer
language plpgsql security definer set search_path = '' as $function$
declare d public.discussions; n integer;
begin
  select * into d from public.discussions where id = p_disc;
  if d.id is null then raise exception 'discussion introuvable'; end if;
  -- Conversations privées : jamais de membres ajoutés automatiquement (la direction n'y accède qu'après un signalement).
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
      select j.personne_id from public.interclub_joueurs j where j.equipe_id = d.interclub_equipe_id)) v on conflict do nothing;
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
end $function$;
revoke all on function prive.disc_synchroniser(uuid) from public, anon, authenticated;

-- La fonction de l'appli garde son contrôle (direction) et appelle la synchronisation commune
create or replace function public.discussion_synchroniser(p_disc uuid) returns integer
language plpgsql security definer set search_path = '' as $function$
begin
  if not prive.est_direction() then raise exception 'réservé à la direction'; end if;
  return prive.disc_synchroniser(p_disc);
end $function$;

-- Créer (ou rouvrir) le fil de l'équipe, ou le fermer
create or replace function public.ic_fil(p_equipe uuid, p_actif boolean default true) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e public.interclub_equipes; did uuid;
begin
  if not prive.ic_gere() then raise exception 'non autorisé'; end if;
  select * into e from public.interclub_equipes where id = p_equipe;
  if e.id is null then raise exception 'équipe introuvable'; end if;
  did := e.discussion_id;
  if did is not null and not exists (select 1 from public.discussions where id = did) then did := null; end if;
  if not p_actif then
    if did is not null then update public.discussions set archive = true where id = did; end if;
    return did;
  end if;
  if did is null then
    insert into public.discussions (nom, description, type, source, interclub_equipe_id, ecriture, jeunes, ouvert, archive, categorie, created_by)
    values ('Interclub · ' || e.nom, 'Organisation de l''équipe : dispos, compo, rendez-vous.', 'groupe', 'interclub', e.id, 'tous', false, true, false, 'Interclub', auth.uid())
    returning id into did;
    update public.interclub_equipes set discussion_id = did where id = e.id;
  else
    update public.discussions set archive = false, ouvert = true, nom = 'Interclub · ' || e.nom where id = did;
  end if;
  perform prive.disc_synchroniser(did);
  return did;
end $$;

-- Les membres du fil suivent l'équipe tout seuls
create or replace function prive.ic_fil_suivre() returns trigger
language plpgsql security definer set search_path = '' as $$
declare e uuid := coalesce(new.equipe_id, old.equipe_id); did uuid;
begin
  select discussion_id into did from public.interclub_equipes where id = e;
  if did is not null and exists (select 1 from public.discussions where id = did and not archive) then perform prive.disc_synchroniser(did); end if;
  return null;
end $$;
drop trigger if exists ic_fil_suivre on public.interclub_joueurs;
create trigger ic_fil_suivre after insert or update or delete on public.interclub_joueurs for each row execute function prive.ic_fil_suivre();

-- Message automatique dans le fil (au nom de la personne qui fait l'action)
create or replace function prive.ic_dire(e uuid, texte text) returns void
language plpgsql security definer set search_path = '' as $$
declare did uuid;
begin
  select q.discussion_id into did from public.interclub_equipes q where q.id = e;
  if did is null or not exists (select 1 from public.discussions where id = did and not archive) then return; end if;
  insert into public.discussion_messages (discussion_id, texte) values (did, left(texte, 2000));
exception when others then null;
end $$;

-- ---------- Textes ----------
create or replace function prive.ic_quand(r public.interclub_rencontres) returns text
language sql stable set search_path = '' as $$
  select coalesce((array['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'])[extract(dow from r.jour)::int + 1] || ' ' || to_char(r.jour, 'DD/MM'), 'date à venir')
    || coalesce(' à ' || to_char(r.heure, 'HH24"h"MI'), '')
    || case when r.domicile then ' à domicile' else ' à l''extérieur' end || coalesce(' contre ' || nullif(r.adversaire, ''), '');
$$;

-- Joueurs d'une équipe, avec leur nom : nom complet pour l'équipe et la gestion, « Prénom N. » pour les autres adhérents
create or replace function public.ic_joueurs(p_equipe uuid)
returns table (personne_id uuid, prenom text, nom text, classement_fft text, capitaine text, moi boolean)
language sql stable security definer set search_path = '' as $$
  select j.personne_id, p.prenom,
    case when prive.ic_gere() or prive.ic_membre(p_equipe) then p.nom else left(p.nom, 1) || '.' end,
    p.classement_fft, j.capitaine, j.personne_id in (select prive.mes_personnes())
  from public.interclub_joueurs j join public.personnes p on p.id = j.personne_id
  where j.equipe_id = p_equipe and (select auth.uid()) is not null
  order by j.capitaine is null, p.nom, p.prenom;
$$;

-- Équipes du compte connecté (pour le raccourci de l'accueil et la liste)
create or replace function public.ic_mes_equipes()
returns table (equipe_id uuid, capitaine boolean)
language sql stable security definer set search_path = '' as $$
  select j.equipe_id, bool_or(j.capitaine is not null) from public.interclub_joueurs j join public.interclub_equipes e on e.id = j.equipe_id
  where not e.archive and j.personne_id in (select prive.mes_personnes()) group by j.equipe_id;
$$;

-- ---------- Actions des capitaines et des joueurs ----------
-- Rencontre : créer ou modifier (date, heure, lieu, rendez-vous, statut, pluie, note, score).
-- Un report, une annulation ou un changement de date prévient toute l'équipe (notification + message dans le fil).
create or replace function public.ic_rencontre(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e uuid; r public.interclub_rencontres; avant public.interclub_rencontres; rid uuid := nullif(p ->> 'id', '')::uuid; eq public.interclub_equipes; txt text; titre text;
begin
  if rid is not null then select * into avant from public.interclub_rencontres where id = rid; e := avant.equipe_id;
  else e := (p ->> 'equipe_id')::uuid; end if;
  if e is null then raise exception 'rencontre introuvable'; end if;
  if not prive.ic_peut(e, 'cap_rencontres') then raise exception 'non autorisé'; end if;
  if rid is null then
    insert into public.interclub_rencontres (equipe_id) values (e) returning id into rid;
  end if;
  update public.interclub_rencontres set
    journee = case when p ? 'journee' then nullif(p ->> 'journee', '')::smallint else journee end,
    jour = case when p ? 'jour' then nullif(p ->> 'jour', '')::date else jour end,
    heure = case when p ? 'heure' then nullif(p ->> 'heure', '')::time else heure end,
    domicile = case when p ? 'domicile' then coalesce((p ->> 'domicile')::boolean, true) else domicile end,
    adversaire = case when p ? 'adversaire' then left(coalesce(trim(p ->> 'adversaire'), ''), 80) else adversaire end,
    lieu = case when p ? 'lieu' then nullif(left(trim(p ->> 'lieu'), 200), '') else lieu end,
    rdv_heure = case when p ? 'rdv_heure' then nullif(p ->> 'rdv_heure', '')::time else rdv_heure end,
    rdv_lieu = case when p ? 'rdv_lieu' then nullif(left(trim(p ->> 'rdv_lieu'), 120), '') else rdv_lieu end,
    statut = case when p ? 'statut' then coalesce(nullif(p ->> 'statut', ''), 'prevue') else statut end,
    annule_pluie = case when p ? 'annule_pluie' then coalesce((p ->> 'annule_pluie')::boolean, false) else annule_pluie end,
    note = case when p ? 'note' then nullif(left(trim(p ->> 'note'), 500), '') else note end,
    score_club = case when p ? 'score_club' then nullif(p ->> 'score_club', '')::smallint else score_club end,
    score_adv = case when p ? 'score_adv' then nullif(p ->> 'score_adv', '')::smallint else score_adv end
  where id = rid returning * into r;
  -- Prévenir l'équipe d'un report, d'une annulation ou d'un changement de date/heure d'une rencontre déjà annoncée
  if avant.id is not null and coalesce((p ->> 'prevenir')::boolean, true) then
    select * into eq from public.interclub_equipes where id = e;
    if r.statut = 'annulee' and avant.statut <> 'annulee' then
      titre := 'Rencontre annulée · ' || eq.nom; txt := 'La rencontre du ' || coalesce(to_char(avant.jour, 'DD/MM'), '?') || coalesce(' contre ' || nullif(r.adversaire, ''), '') || ' est annulée.';
    elsif r.statut = 'reportee' and avant.statut <> 'reportee' then
      titre := 'Rencontre reportée · ' || eq.nom; txt := 'La rencontre du ' || coalesce(to_char(avant.jour, 'DD/MM'), '?') || coalesce(' contre ' || nullif(r.adversaire, ''), '') || ' est reportée' || case when r.jour is distinct from avant.jour and r.jour is not null then ' au ' || to_char(r.jour, 'DD/MM') else ', nouvelle date à venir' end || '.';
    elsif r.statut = 'prevue' and avant.jour is not null and (r.jour is distinct from avant.jour or r.heure is distinct from avant.heure) then
      titre := 'Changement · ' || eq.nom; txt := 'Nouveau rendez-vous : ' || prive.ic_quand(r) || '.';
    elsif r.statut = 'prevue' and avant.statut <> 'prevue' then
      titre := 'Rencontre maintenue · ' || eq.nom; txt := 'La rencontre a bien lieu : ' || prive.ic_quand(r) || '.';
    end if;
    if txt is not null then
      if r.note is not null and r.note is distinct from avant.note then txt := txt || ' ' || r.note; end if;
      perform prive.prevenir(prive.ic_comptes(e), titre, txt, '/app/#/interclubs/' || e, 'ic-r-' || r.id);
      perform prive.ic_dire(e, '📣 ' || txt);
    end if;
  end if;
  return rid;
end $$;

create or replace function public.ic_rencontre_supprimer(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e uuid := prive.ic_equipe_de(p_id);
begin
  if e is null then return; end if;
  if not prive.ic_peut(e, 'cap_rencontres') then raise exception 'non autorisé'; end if;
  delete from public.interclub_rencontres where id = p_id;
end $$;

-- Composition : enregistrée en brouillon, ou publiée (l'équipe est prévenue et la compo est postée dans le fil)
create or replace function public.ic_compo(p_rencontre uuid, p_compo jsonb, p_publier boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.interclub_rencontres; eq public.interclub_equipes; ids uuid[]; txt text := ''; i int; x jsonb; nm text; deja boolean;
begin
  select * into r from public.interclub_rencontres where id = p_rencontre;
  if r.id is null then raise exception 'rencontre introuvable'; end if;
  if not prive.ic_peut(r.equipe_id, 'cap_compo') then raise exception 'non autorisé'; end if;
  -- Seuls les joueurs de l'équipe peuvent être alignés
  ids := array(select (v #>> '{}')::uuid from jsonb_path_query(coalesce(p_compo, '{}'::jsonb), '$.simples[*]') v where v <> 'null'::jsonb
               union all select (v #>> '{}')::uuid from jsonb_path_query(coalesce(p_compo, '{}'::jsonb), '$.doubles[*][*]') v where v <> 'null'::jsonb);
  if exists (select 1 from unnest(ids) u where not exists (select 1 from public.interclub_joueurs j where j.equipe_id = r.equipe_id and j.personne_id = u)) then
    raise exception 'un joueur de la compo ne fait pas partie de l''équipe';
  end if;
  deja := r.compo_publiee_le is not null;
  update public.interclub_rencontres set compo = p_compo, compo_publiee_le = case when p_publier then now() else compo_publiee_le end where id = r.id;
  if not p_publier then return; end if;
  select * into eq from public.interclub_equipes where id = r.equipe_id;
  i := 0;
  for x in select * from jsonb_array_elements(coalesce(p_compo -> 'simples', '[]'::jsonb)) loop
    i := i + 1;
    select p.prenom || ' ' || p.nom into nm from public.personnes p where p.id = nullif(x #>> '{}', '')::uuid;
    txt := txt || E'\nS' || i || ' : ' || coalesce(nm, 'à définir');
  end loop;
  i := 0;
  for x in select * from jsonb_array_elements(coalesce(p_compo -> 'doubles', '[]'::jsonb)) loop
    i := i + 1;
    select string_agg(coalesce(p.prenom || ' ' || p.nom, 'à définir'), ' / ' order by o.n) into nm
      from jsonb_array_elements_text(x) with ordinality o(v, n) left join public.personnes p on p.id = nullif(o.v, 'null')::uuid;
    txt := txt || E'\nD' || i || ' : ' || coalesce(nm, 'à définir');
  end loop;
  perform prive.ic_dire(r.equipe_id, '📋 ' || case when deja then 'Compo modifiée' else 'Compo' end || ' · ' || prive.ic_quand(r) || txt);
  perform prive.prevenir(prive.ic_comptes(r.equipe_id), case when deja then 'Compo modifiée · ' else 'Compo publiée · ' end || eq.nom,
    'Rencontre ' || prive.ic_quand(r) || '. Regarde la compo dans l''appli.', '/app/#/interclubs/' || r.equipe_id, 'ic-c-' || r.id);
end $$;

-- Disponibilité d'un joueur (lui-même, un parent pour son enfant, un capitaine ou la gestion pour n'importe quel joueur).
-- Un changement de réponse prévient les capitaines.
create or replace function public.ic_dispo(p_rencontre uuid, p_personne uuid, p_reponse text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.interclub_rencontres; avant text; nm text; eq public.interclub_equipes; lib text;
begin
  select * into r from public.interclub_rencontres where id = p_rencontre;
  if r.id is null then raise exception 'rencontre introuvable'; end if;
  if not exists (select 1 from public.interclub_joueurs j where j.equipe_id = r.equipe_id and j.personne_id = p_personne) then raise exception 'joueur hors de l''équipe'; end if;
  if not (p_personne in (select prive.mes_personnes()) or prive.ic_peut(r.equipe_id, 'cap_rencontres')) then raise exception 'non autorisé'; end if;
  select reponse into avant from public.interclub_dispos where rencontre_id = r.id and personne_id = p_personne;
  if p_reponse is null or p_reponse = '' then
    delete from public.interclub_dispos where rencontre_id = r.id and personne_id = p_personne;
  else
    insert into public.interclub_dispos (rencontre_id, personne_id, reponse) values (r.id, p_personne, p_reponse)
      on conflict (rencontre_id, personne_id) do update set reponse = excluded.reponse, maj_le = now(), maj_par = auth.uid();
  end if;
  if avant is not null and avant is distinct from p_reponse and not prive.ic_capitaine(r.equipe_id) then
    select prenom || ' ' || nom into nm from public.personnes where id = p_personne;
    select * into eq from public.interclub_equipes where id = r.equipe_id;
    lib := case p_reponse when 'oui' then 'disponible' when 'non' then 'pas disponible' when 'peutetre' then 'peut-être disponible' else 'sans réponse' end;
    perform prive.prevenir(prive.ic_comptes_capitaines(r.equipe_id), 'Dispo modifiée · ' || eq.nom,
      nm || ' est maintenant ' || lib || ' pour le ' || coalesce(to_char(r.jour, 'DD/MM'), '?') || coalesce(' contre ' || nullif(r.adversaire, ''), '') || '.', '/app/#/interclubs/' || r.equipe_id, 'ic-d-' || r.id);
  end if;
end $$;

-- « Qui ramène quoi » : prendre un objet (ou le libérer). Les objets proposés sont ceux de l'équipe ; la gestion et les capitaines peuvent en ajouter d'autres.
create or replace function public.ic_apport(p_rencontre uuid, p_objet text, p_personne uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.interclub_rencontres; o text := trim(p_objet); actuel uuid; cap boolean;
begin
  select * into r from public.interclub_rencontres where id = p_rencontre;
  if r.id is null or o = '' then raise exception 'rencontre introuvable'; end if;
  cap := prive.ic_peut(r.equipe_id, 'cap_orga');
  select personne_id into actuel from public.interclub_apports where rencontre_id = r.id and objet = o;
  if p_personne is null then
    if actuel is null then return; end if;
    if not (cap or actuel in (select prive.mes_personnes())) then raise exception 'non autorisé'; end if;
    delete from public.interclub_apports where rencontre_id = r.id and objet = o;
    return;
  end if;
  if not exists (select 1 from public.interclub_joueurs j where j.equipe_id = r.equipe_id and j.personne_id = p_personne) then raise exception 'joueur hors de l''équipe'; end if;
  if not (cap or p_personne in (select prive.mes_personnes())) then raise exception 'non autorisé'; end if;
  if actuel is not null and actuel <> p_personne and not cap then raise exception 'déjà pris par quelqu''un d''autre'; end if;
  if not cap and not exists (select 1 from public.interclub_equipes e where e.id = r.equipe_id and o = any(e.apports)) then raise exception 'objet inconnu'; end if;
  insert into public.interclub_apports (rencontre_id, objet, personne_id) values (r.id, o, p_personne)
    on conflict (rencontre_id, objet) do update set personne_id = excluded.personne_id, maj_le = now();
end $$;

-- Covoiturage : je conduis (n places) / je cherche une place / rien
create or replace function public.ic_covoit(p_rencontre uuid, p_personne uuid, p_type text, p_places int default null) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.interclub_rencontres;
begin
  select * into r from public.interclub_rencontres where id = p_rencontre;
  if r.id is null then raise exception 'rencontre introuvable'; end if;
  if not exists (select 1 from public.interclub_joueurs j where j.equipe_id = r.equipe_id and j.personne_id = p_personne) then raise exception 'joueur hors de l''équipe'; end if;
  if not (p_personne in (select prive.mes_personnes()) or prive.ic_peut(r.equipe_id, 'cap_orga')) then raise exception 'non autorisé'; end if;
  if p_type is null or p_type = '' then
    delete from public.interclub_covoit where rencontre_id = r.id and personne_id = p_personne;
  else
    insert into public.interclub_covoit (rencontre_id, personne_id, type, places) values (r.id, p_personne, p_type, case when p_type = 'conducteur' then greatest(1, least(8, coalesce(p_places, 3))) end)
      on conflict (rencontre_id, personne_id) do update set type = excluded.type, places = excluded.places, maj_le = now();
  end if;
end $$;

-- ---------- Ten'Up : import du fichier « Calendrier, résultats et classement » ----------
-- Le fichier est lu par l'appli ; ici on vérifie que c'est la bonne poule, puis on met à jour la poule et les rencontres du club.
-- p : { championnat, poule, titre, division, equipe (nom Ten'Up du club), classement: [...], calendrier: [{journee, date (AAAA-MM-JJ), domicile, exterieur, resultat}] }
-- Retour : { nouvelles, resultats, dates: [{id, adversaire, avant, apres}] }
create or replace function public.ic_import_tenup(p_equipe uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.interclub_equipes; v_nom text; x jsonb; adv text; dom boolean; d date; rid uuid; ancien date; res text; sc int; sa int;
  nouvelles int := 0; nres int := 0; dates jsonb := '[]'::jsonb; ancien_score text;
begin
  select * into e from public.interclub_equipes where id = p_equipe;
  if e.id is null then raise exception 'équipe introuvable'; end if;
  if not prive.ic_peut(e.id, 'cap_tenup') then raise exception 'non autorisé'; end if;
  if coalesce(p ->> 'championnat', '') <> '' and coalesce(e.tenup_championnat, '') <> '' and p ->> 'championnat' <> e.tenup_championnat then
    raise exception 'Ce fichier est celui d''un autre championnat que celui de l''équipe';
  end if;
  if coalesce(p ->> 'poule', '') <> '' and coalesce(e.tenup_poule, '') <> '' and p ->> 'poule' <> e.tenup_poule then
    raise exception 'Ce fichier est celui d''une autre poule que celle de l''équipe';
  end if;
  v_nom := coalesce(nullif(trim(p ->> 'equipe'), ''), e.tenup_nom);
  if v_nom is null then raise exception 'Choisis d''abord l''équipe du club dans la poule'; end if;
  if jsonb_typeof(p -> 'calendrier') <> 'array' or jsonb_typeof(p -> 'classement') <> 'array' then raise exception 'Fichier illisible'; end if;
  if not exists (select 1 from jsonb_array_elements(p -> 'classement') c where c ->> 'equipe' = v_nom)
     and not exists (select 1 from jsonb_array_elements(p -> 'calendrier') c where c ->> 'domicile' = v_nom or c ->> 'exterieur' = v_nom) then
    raise exception 'L''équipe « % » n''est pas dans ce fichier', v_nom;
  end if;
  update public.interclub_equipes set
    tenup_nom = v_nom,
    tenup_championnat = coalesce(nullif(p ->> 'championnat', ''), tenup_championnat),
    tenup_poule = coalesce(nullif(p ->> 'poule', ''), tenup_poule),
    tenup_titre = coalesce(nullif(left(p ->> 'titre', 120), ''), tenup_titre),
    tenup_division = coalesce(nullif(left(p ->> 'division', 160), ''), tenup_division),
    classement = p -> 'classement', calendrier = p -> 'calendrier',
    maj_tenup_le = now(), maj_tenup_par = prive.nom_compte(auth.uid())
  where id = e.id;
  for x in select * from jsonb_array_elements(p -> 'calendrier') loop
    if x ->> 'domicile' = v_nom then dom := true; adv := x ->> 'exterieur';
    elsif x ->> 'exterieur' = v_nom then dom := false; adv := x ->> 'domicile';
    else continue; end if;
    adv := left(coalesce(adv, ''), 80);
    d := nullif(x ->> 'date', '')::date;
    res := nullif(trim(x ->> 'resultat'), '');
    sc := null; sa := null;
    if res ~ '^\d+\s*/\s*\d+$' then
      sc := split_part(regexp_replace(res, '\s', '', 'g'), '/', case when dom then 1 else 2 end)::int;
      sa := split_part(regexp_replace(res, '\s', '', 'g'), '/', case when dom then 2 else 1 end)::int;
    end if;
    select id, jour, score_club || '/' || score_adv into rid, ancien, ancien_score from public.interclub_rencontres
      where equipe_id = e.id and lower(adversaire) = lower(adv) and (journee is null or journee = nullif(x ->> 'journee', '')::smallint)
      order by (journee is not null) desc limit 1;
    if rid is null then
      insert into public.interclub_rencontres (equipe_id, journee, jour, domicile, adversaire, score_club, score_adv)
        values (e.id, nullif(x ->> 'journee', '')::smallint, d, dom, adv, sc, sa);
      nouvelles := nouvelles + 1;
    else
      update public.interclub_rencontres set journee = coalesce(nullif(x ->> 'journee', '')::smallint, journee), jour = coalesce(d, jour), domicile = dom,
        score_club = coalesce(sc, score_club), score_adv = coalesce(sa, score_adv),
        statut = case when d is distinct from ancien and statut = 'reportee' then 'prevue' else statut end
        where id = rid;
      if sc is not null and ancien_score is distinct from (sc || '/' || sa) then nres := nres + 1; end if;
      if ancien is not null and d is not null and d <> ancien then
        dates := dates || jsonb_build_object('id', rid, 'adversaire', adv, 'avant', ancien, 'apres', d);
      end if;
    end if;
  end loop;
  return jsonb_build_object('nouvelles', nouvelles, 'resultats', nres, 'dates', dates);
end $$;

-- Après un import : prévenir l'équipe des dates qui ont changé (au choix de la personne qui importe)
create or replace function public.ic_prevenir_dates(p_equipe uuid, p_rencontres uuid[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare r public.interclub_rencontres; eq public.interclub_equipes; txt text := ''; n int := 0;
begin
  if not prive.ic_peut(p_equipe, 'cap_tenup') then raise exception 'non autorisé'; end if;
  select * into eq from public.interclub_equipes where id = p_equipe;
  for r in select * from public.interclub_rencontres where equipe_id = p_equipe and id = any(p_rencontres) order by jour loop
    txt := txt || case when n > 0 then ' · ' else '' end || prive.ic_quand(r); n := n + 1;
  end loop;
  if n = 0 then return 0; end if;
  txt := case when n > 1 then 'Nouvelles dates : ' else 'Nouvelle date : ' end || txt || '.';
  perform prive.prevenir(prive.ic_comptes(p_equipe), 'Changement de date · ' || eq.nom, txt, '/app/#/interclubs/' || p_equipe, 'ic-dates-' || p_equipe);
  perform prive.ic_dire(p_equipe, '📅 ' || txt);
  return n;
end $$;

-- ---------- Rappel 2 jours avant ----------
create or replace function prive.ic_rappels() returns integer
language plpgsql security definer set search_path = '' as $$
declare r public.interclub_rencontres; v_nom text; n int := 0;
begin
  for r in select x.* from public.interclub_rencontres x join public.interclub_equipes e on e.id = x.equipe_id
    where x.jour = current_date + 2 and x.statut = 'prevue' and e.rappel and not e.archive and x.rappel_envoye_le is null loop
    select e.nom into v_nom from public.interclub_equipes e where e.id = r.equipe_id;
    perform prive.prevenir(prive.ic_comptes(r.equipe_id), 'Interclub dans 2 jours · ' || v_nom,
      prive.ic_quand(r) || coalesce('. RDV ' || to_char(r.rdv_heure, 'HH24"h"MI'), '') || coalesce(' ' || r.rdv_lieu, '') || '. Pense à donner ta dispo si ce n''est pas fait.',
      '/app/#/interclubs/' || r.equipe_id, 'ic-rap-' || r.id);
    update public.interclub_rencontres set rappel_envoye_le = now() where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function prive.ic_rappels() from public, anon, authenticated;

-- ---------- Autorisations ----------
grant select on public.interclub_equipes, public.interclub_joueurs, public.interclub_rencontres, public.interclub_dispos, public.interclub_apports, public.interclub_covoit to authenticated;
grant insert, update, delete on public.interclub_equipes, public.interclub_joueurs, public.interclub_rencontres to authenticated;
revoke execute on function public.ic_joueurs(uuid), public.ic_mes_equipes() from public, anon;
grant execute on function public.ic_joueurs(uuid), public.ic_mes_equipes() to authenticated;
revoke execute on function public.ic_fil(uuid, boolean), public.ic_rencontre(jsonb), public.ic_rencontre_supprimer(uuid), public.ic_compo(uuid, jsonb, boolean),
  public.ic_dispo(uuid, uuid, text), public.ic_apport(uuid, text, uuid), public.ic_covoit(uuid, uuid, text, int), public.ic_import_tenup(uuid, jsonb), public.ic_prevenir_dates(uuid, uuid[]) from public, anon;
grant execute on function public.ic_fil(uuid, boolean), public.ic_rencontre(jsonb), public.ic_rencontre_supprimer(uuid), public.ic_compo(uuid, jsonb, boolean),
  public.ic_dispo(uuid, uuid, text), public.ic_apport(uuid, text, uuid), public.ic_covoit(uuid, uuid, text, int), public.ic_import_tenup(uuid, jsonb), public.ic_prevenir_dates(uuid, uuid[]) to authenticated;

-- ---------- Réglages de départ ----------
-- cap_* : ce que les capitaines peuvent faire sur leur équipe ; apports et club_fournit : valeurs proposées à la création d'une équipe
insert into public.reglages_publics (cle, valeur, maj_le) values ('interclubs',
  '{"cap_tenup": true, "cap_rencontres": true, "cap_compo": true, "cap_orga": true, "apports": ["Viennoiseries", "Pain", "Boissons"], "club_fournit": "Les balles et les clés du club house.", "tuto": ""}'::jsonb, now())
on conflict (cle) do nothing;

-- ---------- Tâche automatique ----------
-- Chaque matin vers 10 h (heure de Paris) : rappel des rencontres dans 2 jours
select cron.unschedule(jobid) from cron.job where jobname = 'interclubs-rappels';
select cron.schedule('interclubs-rappels', '3 9 * * *', $c$ select prive.ic_rappels(); $c$);

-- ---------- Feuille de match (demande de Dorian du 13/12/2026) ----------
-- Photo(s) de la feuille de match, prises par un capitaine ou la gestion, rangées dans le seau privé « interclubs »
-- (<équipe>/<rencontre>/<fichier>.jpg). À domicile, case « À remplir sur Ten'Up » / « Remplie sur Ten'Up »
-- (c'est le club qui reçoit qui saisit la feuille) ; à l'extérieur, pas de case.
alter table public.interclub_rencontres add column if not exists feuilles text[] not null default '{}';
alter table public.interclub_rencontres add column if not exists feuille_tenup text;
alter table public.interclub_rencontres add column if not exists feuille_le timestamptz;
alter table public.interclub_rencontres add column if not exists feuille_par text;
alter table public.interclub_rencontres drop constraint if exists interclub_rencontres_feuille_tenup_chk;
alter table public.interclub_rencontres add constraint interclub_rencontres_feuille_tenup_chk check (feuille_tenup is null or feuille_tenup in ('a_remplir', 'rempli'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('interclubs', 'interclubs', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Équipe d'un fichier du seau : premier dossier du chemin (rien si ce n'est pas un identifiant valide)
create or replace function prive.ic_equipe_fichier(nom text) returns uuid
language sql immutable set search_path = '' as $$
  select case when (storage.foldername(nom))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then (storage.foldername(nom))[1]::uuid end;
$$;
grant execute on function prive.ic_equipe_fichier(text) to authenticated;

drop policy if exists interclubs_lire on storage.objects;
create policy interclubs_lire on storage.objects for select to authenticated
  using (bucket_id = 'interclubs' and (prive.ic_gere() or prive.ic_membre(prive.ic_equipe_fichier(name))));
drop policy if exists interclubs_deposer on storage.objects;
create policy interclubs_deposer on storage.objects for insert to authenticated
  with check (bucket_id = 'interclubs' and prive.ic_peut(prive.ic_equipe_fichier(name), 'cap_rencontres'));
drop policy if exists interclubs_effacer on storage.objects;
create policy interclubs_effacer on storage.objects for delete to authenticated
  using (bucket_id = 'interclubs' and prive.ic_peut(prive.ic_equipe_fichier(name), 'cap_rencontres'));

-- Enregistrer la feuille (photos et état Ten'Up). p_tenup : 'a_remplir', 'rempli' ou null (ignoré à l'extérieur)
create or replace function public.ic_feuille(p_rencontre uuid, p_feuilles text[], p_tenup text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.interclub_rencontres; f text;
begin
  select * into r from public.interclub_rencontres where id = p_rencontre;
  if r.id is null then raise exception 'rencontre introuvable'; end if;
  if not prive.ic_peut(r.equipe_id, 'cap_rencontres') then raise exception 'non autorisé'; end if;
  foreach f in array coalesce(p_feuilles, '{}') loop
    if f not like r.equipe_id || '/' || r.id || '/%' then raise exception 'photo d''une autre rencontre'; end if;
  end loop;
  update public.interclub_rencontres set feuilles = coalesce(p_feuilles, '{}'),
    feuille_tenup = case when r.domicile and cardinality(coalesce(p_feuilles, '{}')) > 0 then coalesce(p_tenup, 'a_remplir') else null end,
    feuille_le = case when cardinality(coalesce(p_feuilles, '{}')) > 0 then coalesce(feuille_le, now()) end,
    feuille_par = case when cardinality(coalesce(p_feuilles, '{}')) > 0 then prive.nom_compte(auth.uid()) end
  where id = r.id;
end $$;
revoke execute on function public.ic_feuille(uuid, text[], text) from public, anon;
grant execute on function public.ic_feuille(uuid, text[], text) to authenticated;
