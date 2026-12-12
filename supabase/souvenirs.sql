-- Souvenirs du club : dossiers de photos et vidéos, visibles seulement par les personnes concernées (demande de Dorian du 12/12/2026).
-- Les fichiers sont chez Bunny (photos : zone de stockage + CDN signé ; vidéos : Bunny Stream). Ici : dossiers, droits, validations.
-- Les envois, les liens signés et les suppressions passent par la fonction serveur « souvenirs » (les clés Bunny n'en sortent jamais).
-- Droits :
--   gérer (créer, modifier, envoyer directement, supprimer) : module « souvenirs » de Rôles et accès (direction toujours)
--   voir : dossier publié, pas expiré, et la personne est dans un groupe ciblé (ou « tout le club ») à chaque niveau de dossier
--   participer : dossier visible avec « participation » cochée ; validation éventuelle par la direction et les rôles choisis

-- ---------- Tables ----------
create table if not exists public.souvenirs_dossiers (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.souvenirs_dossiers(id) on delete cascade,
  titre text not null check (length(trim(titre)) between 1 and 80),
  description text check (description is null or length(description) <= 500),
  cible text not null default 'groupes' check (cible in ('parent', 'club', 'groupes')),
  telechargement boolean not null default true,
  participation boolean not null default false,
  validation boolean not null default true,
  validateurs text[] not null default array['direction'],
  expire_le date,
  publie boolean not null default false,
  publie_le timestamptz,
  couverture_media uuid,
  ordre integer not null default 0,
  cree_par uuid default auth.uid() references auth.users(id) on delete set null,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now(),
  constraint souv_racine_cible check (parent_id is not null or cible <> 'parent'),
  constraint souv_pas_soi check (parent_id is null or parent_id <> id)
);
create index if not exists souvenirs_dossiers_parent on public.souvenirs_dossiers (parent_id);

create table if not exists public.souvenirs_dossier_groupes (
  dossier_id uuid not null references public.souvenirs_dossiers(id) on delete cascade,
  groupe_id uuid not null references public.groupes(id) on delete cascade,
  primary key (dossier_id, groupe_id)
);
create index if not exists souvenirs_dossier_groupes_groupe on public.souvenirs_dossier_groupes (groupe_id);

create table if not exists public.souvenirs_medias (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references public.souvenirs_dossiers(id) on delete cascade,
  type text not null check (type in ('photo', 'video')),
  chemin text,            -- photo : <dossier>/<id>.jpg dans la zone Bunny (vignette : <dossier>/<id>_v.jpg)
  video_id text,          -- vidéo : identifiant Bunny Stream
  largeur integer, hauteur integer, duree integer, taille bigint,
  mp4 text,               -- vidéo : meilleure version MP4 téléchargeable (ex. 720p), si Bunny en fournit
  statut_final text check (statut_final is null or statut_final in ('attente', 'publie', 'couverture')), -- statut une fois la vidéo convertie
  statut text not null default 'envoi' check (statut in ('envoi', 'traitement', 'attente', 'publie', 'refuse', 'couverture')),
  auteur uuid default auth.uid() references auth.users(id) on delete set null,
  auteur_nom text,
  legende text check (legende is null or length(legende) <= 200),
  valide_par uuid references auth.users(id) on delete set null,
  valide_le timestamptz,
  cree_le timestamptz not null default now()
);
create index if not exists souvenirs_medias_dossier on public.souvenirs_medias (dossier_id, statut);
create index if not exists souvenirs_medias_en_cours on public.souvenirs_medias (statut) where statut in ('envoi', 'traitement', 'refuse');

do $$ begin
  alter table public.souvenirs_dossiers add constraint souvenirs_dossiers_couverture_fk
    foreign key (couverture_media) references public.souvenirs_medias(id) on delete set null;
exception when duplicate_object then null; end $$;

-- ---------- Droits ----------
create or replace function prive.souv_gere() returns boolean
language sql stable security definer set search_path = '' as $$
  select prive.a_acces((select auth.uid()), 'souvenirs');
$$;

-- Valider les envois des membres : la direction, et les rôles choisis pour le dossier
create or replace function prive.souv_peut_valider(d uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and (prive.direction_de((select auth.uid()))
    or exists (select 1 from public.souvenirs_dossiers x where x.id = d and prive.a_role(x.validateurs)));
$$;

-- Voir un dossier : chaque dossier de la chaîne doit être publié, pas expiré, et viser la personne
-- (« comme le dossier parent » = c'est le parent qui décide, il est vérifié au tour suivant)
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
        and (g.groupe_id in (select prive.mes_groupes()) or g.groupe_id in (select prive.groupes_encadres()))) then return false; end if;
    exit when x.parent_id is null;
    cur := x.parent_id;
  end loop;
  return true;
end $$;

-- Public visé (pour les notifications) : on remonte les « comme le dossier parent »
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
    select gm.personne_id from public.groupe_membres gm join public.souvenirs_dossier_groupes g on g.groupe_id = gm.groupe_id where g.dossier_id = x.id)) v);
end $$;

-- ---------- Avant enregistrement ----------
create or replace function prive.souv_dossier_avant() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.maj_le := now();
  new.titre := trim(new.titre);
  if new.parent_id is not null and (tg_op = 'INSERT' or new.parent_id is distinct from old.parent_id) then
    if tg_op = 'UPDATE' and exists (
      with recursive sous(id) as (select new.id union select s.id from public.souvenirs_dossiers s join sous on s.parent_id = sous.id)
      select 1 from sous where sous.id = new.parent_id) then
      raise exception 'Un dossier ne peut pas être rangé dans un de ses sous-dossiers';
    end if;
  end if;
  if new.publie and (tg_op = 'INSERT' or not old.publie) then new.publie_le := now(); end if;
  if new.couverture_media is not null and not exists (select 1 from public.souvenirs_medias m where m.id = new.couverture_media and m.dossier_id = new.id and m.type = 'photo') then
    raise exception 'La couverture doit être une photo de ce dossier';
  end if;
  return new;
end $$;
drop trigger if exists souv_dossier_avant on public.souvenirs_dossiers;
create trigger souv_dossier_avant before insert or update on public.souvenirs_dossiers for each row execute function prive.souv_dossier_avant();

create or replace function prive.souv_media_avant() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.auteur is not null and new.auteur_nom is null then new.auteur_nom := prive.nom_compte(new.auteur); end if;
  return new;
end $$;
drop trigger if exists souv_media_avant on public.souvenirs_medias;
create trigger souv_media_avant before insert on public.souvenirs_medias for each row execute function prive.souv_media_avant();

drop trigger if exists zz_journal on public.souvenirs_dossiers;
create trigger zz_journal after insert or update or delete on public.souvenirs_dossiers for each row execute function prive.journaliser();

-- ---------- Règles d'accès ----------
alter table public.souvenirs_dossiers enable row level security;
alter table public.souvenirs_dossier_groupes enable row level security;
alter table public.souvenirs_medias enable row level security;

drop policy if exists sd_lire on public.souvenirs_dossiers;
create policy sd_lire on public.souvenirs_dossiers for select to authenticated using (prive.souv_voit(id));
drop policy if exists sd_ajouter on public.souvenirs_dossiers;
create policy sd_ajouter on public.souvenirs_dossiers for insert to authenticated with check (prive.souv_gere());
drop policy if exists sd_modifier on public.souvenirs_dossiers;
create policy sd_modifier on public.souvenirs_dossiers for update to authenticated using (prive.souv_gere()) with check (prive.souv_gere());
-- pas de suppression directe : elle passe par la fonction serveur, qui efface aussi les fichiers chez Bunny

drop policy if exists sdg_lire on public.souvenirs_dossier_groupes;
create policy sdg_lire on public.souvenirs_dossier_groupes for select to authenticated using (prive.souv_gere());
drop policy if exists sdg_gerer on public.souvenirs_dossier_groupes;
create policy sdg_gerer on public.souvenirs_dossier_groupes for all to authenticated using (prive.souv_gere()) with check (prive.souv_gere());

drop policy if exists sm_lire on public.souvenirs_medias;
create policy sm_lire on public.souvenirs_medias for select to authenticated using (
  prive.souv_voit(dossier_id) and (statut in ('publie', 'couverture') or auteur = (select auth.uid()) or prive.souv_gere() or prive.souv_peut_valider(dossier_id)));
-- pas d'écriture directe sur les médias : fonction serveur (envois, suppressions) et souv_valider (validation)

-- ---------- Fonctions de l'appli ----------
-- Ce que la personne connectée peut faire dans un dossier (lu aussi par la fonction serveur avant un envoi)
create or replace function public.souv_mon_droit(p_dossier uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare d public.souvenirs_dossiers; g boolean := prive.souv_gere();
begin
  select * into d from public.souvenirs_dossiers where id = p_dossier;
  if d.id is null or not prive.souv_voit(d.id) then return jsonb_build_object('droit', null); end if;
  return jsonb_build_object(
    'droit', case when g then 'gerer' when d.participation and d.publie and (d.expire_le is null or d.expire_le >= current_date) then 'participer' end,
    'statut', case when g or not d.validation then 'publie' else 'attente' end,
    'telechargement', g or d.telechargement,
    'valider', prive.souv_peut_valider(d.id),
    'publie', d.publie);
end $$;

-- Liste pour l'appli : dossiers visibles avec le nombre de photos et vidéos publiées et la couverture
create or replace function public.souv_resume() returns table (dossier_id uuid, nb_photos integer, nb_videos integer, couverture text, a_valider integer, dernier timestamptz)
language sql stable security definer set search_path = '' as $$
  select d.id,
    (select count(*)::int from public.souvenirs_medias m where m.dossier_id = d.id and m.type = 'photo' and m.statut = 'publie'),
    (select count(*)::int from public.souvenirs_medias m where m.dossier_id = d.id and m.type = 'video' and m.statut = 'publie'),
    coalesce((select m.chemin from public.souvenirs_medias m where m.id = d.couverture_media),
             (select m.chemin from public.souvenirs_medias m where m.dossier_id = d.id and m.type = 'photo' and m.statut = 'publie' order by m.cree_le limit 1)),
    case when prive.souv_peut_valider(d.id) then (select count(*)::int from public.souvenirs_medias m where m.dossier_id = d.id and m.statut = 'attente') else 0 end,
    (select max(m.cree_le) from public.souvenirs_medias m where m.dossier_id = d.id and m.statut = 'publie')
  from public.souvenirs_dossiers d where prive.souv_voit(d.id);
$$;

-- Valider ou refuser des envois de membres ; l'auteur est prévenu quand c'est accepté
create or replace function public.souv_valider(p_medias uuid[], p_ok boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); n int; r record;
begin
  if me is null then raise exception 'connexion requise'; end if;
  update public.souvenirs_medias m set statut = case when p_ok then 'publie' else 'refuse' end, valide_par = me, valide_le = now()
    where m.id = any(p_medias) and m.statut = 'attente' and prive.souv_peut_valider(m.dossier_id);
  get diagnostics n = row_count;
  if p_ok and n > 0 then
    for r in select m.auteur, m.dossier_id, d.titre, count(*) nb from public.souvenirs_medias m join public.souvenirs_dossiers d on d.id = m.dossier_id
             where m.id = any(p_medias) and m.statut = 'publie' and m.valide_par = me and m.auteur is not null and m.auteur <> me group by 1, 2, 3 loop
      perform prive.prevenir(array[r.auteur], 'Souvenirs · ' || r.titre,
        case when r.nb > 1 then r.nb || ' de tes souvenirs sont maintenant visibles' else 'Ton souvenir est maintenant visible' end,
        '/app/#/souvenirs/' || r.dossier_id, 'souv-ok-' || r.dossier_id);
    end loop;
  end if;
  return n;
end $$;

-- Publier un dossier et, au choix, prévenir les personnes concernées (notification + téléphone)
create or replace function public.souv_publier(p_dossier uuid, p_prevenir boolean default true) returns integer
language plpgsql security definer set search_path = '' as $$
declare d public.souvenirs_dossiers; u uuid[];
begin
  if not prive.souv_gere() then raise exception 'non autorisé'; end if;
  update public.souvenirs_dossiers set publie = true where id = p_dossier returning * into d;
  if d.id is null then raise exception 'dossier introuvable'; end if;
  if not p_prevenir then return 0; end if;
  u := prive.souv_destinataires(d.id);
  perform prive.prevenir(u, 'Nouveaux souvenirs 📸', d.titre || ' : les photos et vidéos sont en ligne', '/app/#/souvenirs/' || d.id, 'souv-' || d.id);
  return coalesce(array_length(u, 1), 0);
end $$;

-- Réservé à la fonction serveur : prévenir les valideurs d'un envoi à valider, les demandes de retrait et les rappels avant suppression
drop function if exists public.souv_systeme(text, uuid);
create or replace function public.souv_systeme(p_action text, p_dossier uuid default null, p_texte text default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare d record; u uuid[]; n int := 0; jours int;
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'réservé au serveur'; end if;
  if p_action = 'attente' then
    select * into d from public.souvenirs_dossiers where id = p_dossier;
    if d.id is null then return 0; end if;
    u := array(select distinct r.user_id from public.responsabilites r where r.groupe_id is null and (r.role = 'direction' or r.role = any(d.validateurs)));
    perform prive.prevenir(u, 'Souvenirs à valider', d.titre || ' : de nouveaux envois attendent ta validation', '/app/#/souvenirs/' || d.id, 'souv-att-' || d.id);
    return coalesce(array_length(u, 1), 0);
  elsif p_action = 'retrait' then
    select * into d from public.souvenirs_dossiers where id = p_dossier;
    if d.id is null then return 0; end if;
    u := array(select distinct x from unnest(array[d.cree_par] || array(select r.user_id from public.responsabilites r where r.role = 'direction' and r.groupe_id is null)) x where x is not null);
    perform prive.prevenir(u, 'Demande de retrait · ' || d.titre, left(coalesce(p_texte, 'Une famille demande le retrait d''un souvenir'), 200), '/app/gestion/#/souvenirs/' || d.id, null);
    return coalesce(array_length(u, 1), 0);
  elsif p_action = 'rappels' then
    jours := coalesce(nullif((select valeur ->> 'rappel_jours' from public.reglages_publics where cle = 'souvenirs'), '')::int, 7);
    for d in select * from public.souvenirs_dossiers where expire_le = current_date + jours loop
      u := array(select distinct x from unnest(array[d.cree_par] || array(select r.user_id from public.responsabilites r where r.role = 'direction' and r.groupe_id is null)) x where x is not null);
      perform prive.prevenir(u, 'Souvenirs bientôt supprimés', d.titre || ' sera supprimé le ' || to_char(d.expire_le, 'DD/MM') || '. Pour le garder, retire la date dans la gestion.',
        '/app/gestion/#/souvenirs/' || d.id, 'souv-exp-' || d.id);
      if d.publie and d.telechargement then
        perform prive.prevenir(prive.souv_destinataires(d.id), 'Souvenirs · ' || d.titre,
          'Pense à télécharger tes photos et vidéos : elles seront retirées le ' || to_char(d.expire_le, 'DD/MM') || '.', '/app/#/souvenirs/' || d.id, 'souv-exp-' || d.id);
      end if;
      n := n + 1;
    end loop;
    return n;
  end if;
  raise exception 'action inconnue';
end $$;

-- ---------- Autorisations (les règles d'accès ci-dessus filtrent ensuite ligne par ligne) ----------
grant select, insert, update on public.souvenirs_dossiers to authenticated;
grant select, insert, delete on public.souvenirs_dossier_groupes to authenticated;
grant select on public.souvenirs_medias to authenticated;
revoke execute on function public.souv_mon_droit(uuid), public.souv_resume(), public.souv_valider(uuid[], boolean), public.souv_publier(uuid, boolean), public.souv_systeme(text, uuid, text) from public, anon;
grant execute on function public.souv_mon_droit(uuid), public.souv_resume(), public.souv_valider(uuid[], boolean), public.souv_publier(uuid, boolean) to authenticated;
grant execute on function public.souv_systeme(text, uuid, text) to service_role;

-- ---------- Réglages et accès de départ ----------
insert into public.reglages_publics (cle, valeur, maj_le) values ('souvenirs',
  '{"duree_jours": 365, "participation": false, "validation": true, "validateurs": ["direction"], "video_max_min": 3, "rappel_jours": 7}'::jsonb, now())
on conflict (cle) do nothing;

insert into public.acces_roles (role, module) values ('enseignant', 'souvenirs'), ('coach', 'souvenirs') on conflict do nothing;

-- ---------- Tâches automatiques ----------
-- Chaque nuit : suppression des dossiers expirés, des envois abandonnés ou refusés, rappels avant suppression
-- Toutes les 10 min : vidéos dont Bunny a fini la conversion (seulement s'il y en a en cours)
select cron.unschedule(jobid) from cron.job where jobname in ('souvenirs-nettoyage', 'souvenirs-videos');
select cron.schedule('souvenirs-nettoyage', '17 2 * * *', $c$
  select net.http_post(url := 'https://ccvfdsriogqerdcopuuv.supabase.co/functions/v1/souvenirs', body := '{"action":"nettoyer"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select valeur from prive.reglages where cle = 'cron_secret')), timeout_milliseconds := 60000);
$c$);
select cron.schedule('souvenirs-videos', '*/10 * * * *', $c$
  select net.http_post(url := 'https://ccvfdsriogqerdcopuuv.supabase.co/functions/v1/souvenirs', body := '{"action":"videos"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select valeur from prive.reglages where cle = 'cron_secret')), timeout_milliseconds := 60000)
  where exists (select 1 from public.souvenirs_medias where statut = 'traitement');
$c$);
