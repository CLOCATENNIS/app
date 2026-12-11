-- Tournoi Défi (02/12/2026) : rencontres dynamiques entre niveaux différents, compensées par des bonus et malus.
-- Pilotage : gestion (direction) et espace coach ; écran du club (TV / tablette) relié par un code, sans compte.
-- Aucun accès depuis le téléphone des adhérents. Aucune modification des tables ni des règles Tweener, Masters, Versus.
-- Les points ne vont au classement Tweener qu'à l'envoi par la direction (ou par import d'un fichier), jamais en direct.

-- ---------- Outils ----------
create or replace function prive.defi_rang(n text) returns int
 language sql immutable set search_path = '' as $$
  select array_position(array['Blanc','Violet','Rouge','Orange','Vert','Jaune'], n);
$$;

-- ---------- Tables ----------
create table if not exists public.defi_catalogue (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('format', 'config', 'bonus', 'malus', 'contrainte', 'regle')),
  nom text not null check (length(btrim(nom)) between 1 and 80),
  description text check (description is null or length(description) <= 400),
  niveaux text[] not null default '{}',          -- config : niveaux compatibles ; autres : niveaux concernés (vide = tous)
  cumulable boolean not null default false,       -- peut être donné deux fois au même joueur
  effet_score boolean not null default false,     -- touche le score : affiché comme consigne (pas de comptage en direct)
  duree smallint check (duree is null or duree between 1 and 240),  -- format : durée indicative (minutes)
  points_v numeric check (points_v is null or points_v between 0 and 100),
  points_d numeric check (points_d is null or points_d between 0 and 100),
  ordre smallint not null default 0,
  actif boolean not null default true,
  archive boolean not null default false,         -- jamais supprimé une fois utilisé : archivé
  cree_par uuid default auth.uid(),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);

create table if not exists public.defi_baremes (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(btrim(nom)) between 1 and 80),
  bareme jsonb not null default '{}',
  cree_par uuid default auth.uid(),
  cree_le timestamptz not null default now()
);

create table if not exists public.defi_tournois (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(btrim(titre)) between 1 and 80),
  jour date not null default current_date,
  fin_prevue timestamptz,
  contexte text not null default 'tweener' check (contexte in ('tweener', 'stage', 'animation', 'libre')),
  evenement_id uuid references public.evenements(id) on delete set null,
  statut text not null default 'brouillon' check (statut in ('brouillon', 'en_cours', 'termine')),
  modele boolean not null default false,
  archive boolean not null default false,
  reglages jsonb not null default '{}',
  bareme jsonb not null default '{}',
  pin text not null default lpad((floor(random() * 10000))::int::text, 4, '0'),
  code_ecran text,
  code_ecran_exp timestamptz,
  cle_pilote text unique,
  cree_par uuid default auth.uid(),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);

create table if not exists public.defi_espaces (
  id uuid primary key default gen_random_uuid(),
  tournoi_id uuid not null references public.defi_tournois(id) on delete cascade,
  terrain text not null check (length(btrim(terrain)) between 1 and 40),
  numero smallint not null default 0,              -- 0 = terrain entier
  configs uuid[] not null default '{}',            -- configurations possibles sur cet espace (vide = toutes)
  actif boolean not null default true,
  ordre smallint not null default 0
);
create index if not exists defi_espaces_tournoi on public.defi_espaces(tournoi_id);

create table if not exists public.defi_participants (
  id uuid primary key default gen_random_uuid(),
  tournoi_id uuid not null references public.defi_tournois(id) on delete cascade,
  personne_id uuid references public.personnes(id) on delete set null,
  prenom text not null check (length(btrim(prenom)) between 1 and 60),
  nom text,
  niveau text not null check (prive.defi_rang(niveau) is not null),  -- niveau pour ce tournoi (la fiche n'est pas modifiée)
  statut text not null default 'actif' check (statut in ('actif', 'pause', 'parti')),
  permissions jsonb not null default '{}',
  cree_le timestamptz not null default now(),
  unique (tournoi_id, personne_id)
);
create index if not exists defi_participants_tournoi on public.defi_participants(tournoi_id);

create table if not exists public.defi_rencontres (
  id uuid primary key default gen_random_uuid(),
  tournoi_id uuid not null references public.defi_tournois(id) on delete cascade,
  espace_id uuid references public.defi_espaces(id) on delete set null,
  a uuid not null references public.defi_participants(id) on delete cascade,
  b uuid not null references public.defi_participants(id) on delete cascade,
  statut text not null check (statut in ('a_valider', 'en_cours', 'terminee', 'annulee')),
  mode text not null default 'manuel' check (mode in ('auto', 'joueur', 'manuel')),
  regles jsonb not null,                           -- photo des règles au lancement (noms et descriptions du moment)
  debut timestamptz,
  fin timestamptz,
  issue text check (issue in ('victoire', 'egalite', 'abandon', 'sans')),
  vainqueur smallint check (vainqueur in (1, 2)),
  score text check (score is null or length(score) <= 40),
  saisi_par uuid,
  saisi_le timestamptz,
  via_ecran boolean not null default false,
  version int not null default 1,
  modifs jsonb not null default '[]',
  cree_par uuid default auth.uid(),
  cree_le timestamptz not null default now(),
  check (a <> b)
);
create index if not exists defi_rencontres_tournoi on public.defi_rencontres(tournoi_id);
create unique index if not exists defi_rencontres_espace_actif on public.defi_rencontres(espace_id) where statut in ('a_valider', 'en_cours');

-- Envois et imports vers le classement Tweener : la clé (identifiant du tournoi) empêche de compter deux fois
create table if not exists public.defi_envois (
  cle text primary key,
  tournoi_id uuid references public.defi_tournois(id) on delete set null,
  mode text not null check (mode in ('envoi', 'import')),
  titre text,
  jour date,
  ids jsonb not null default '{}',
  nb_matchs int not null default 0,
  cree_par uuid default auth.uid(),
  cree_le timestamptz not null default now()
);

-- ---------- Droits : équipe sportive (direction, enseignants, coachs) ----------
alter table public.defi_catalogue enable row level security;
alter table public.defi_baremes enable row level security;
alter table public.defi_tournois enable row level security;
alter table public.defi_espaces enable row level security;
alter table public.defi_participants enable row level security;
alter table public.defi_rencontres enable row level security;
alter table public.defi_envois enable row level security;

drop policy if exists defi_catalogue_staff on public.defi_catalogue;
create policy defi_catalogue_staff on public.defi_catalogue for all to authenticated using (prive.challenge_staff()) with check (prive.challenge_staff());
drop policy if exists defi_baremes_staff on public.defi_baremes;
create policy defi_baremes_staff on public.defi_baremes for all to authenticated using (prive.challenge_staff()) with check (prive.challenge_staff());
drop policy if exists defi_tournois_staff on public.defi_tournois;
create policy defi_tournois_staff on public.defi_tournois for all to authenticated using (prive.challenge_staff()) with check (prive.challenge_staff());
drop policy if exists defi_espaces_staff on public.defi_espaces;
create policy defi_espaces_staff on public.defi_espaces for all to authenticated using (prive.challenge_staff()) with check (prive.challenge_staff());
drop policy if exists defi_participants_staff on public.defi_participants;
create policy defi_participants_staff on public.defi_participants for all to authenticated using (prive.challenge_staff()) with check (prive.challenge_staff());
-- Rencontres : lecture seulement ; toute création ou modification passe par les fonctions ci-dessous (règles vérifiées)
drop policy if exists defi_rencontres_lecture on public.defi_rencontres;
create policy defi_rencontres_lecture on public.defi_rencontres for select to authenticated using (prive.challenge_staff());
drop policy if exists defi_envois_lecture on public.defi_envois;
create policy defi_envois_lecture on public.defi_envois for select to authenticated using (prive.challenge_staff());

revoke all on public.defi_catalogue, public.defi_baremes, public.defi_tournois, public.defi_espaces, public.defi_participants, public.defi_rencontres, public.defi_envois from anon;
-- La base ne donne pas les droits par défaut aux nouvelles tables : les accorder explicitement (les règles ci-dessus limitent à l'équipe sportive)
grant select, insert, update, delete on public.defi_catalogue, public.defi_baremes, public.defi_tournois, public.defi_espaces, public.defi_participants to authenticated;
grant select on public.defi_rencontres, public.defi_envois to authenticated;

-- Le code PIN de l'enseignant ne doit jamais sortir vers l'écran : il n'est lu que par l'équipe (table protégée ci-dessus)

-- Journal (historique de la gestion) et date de mise à jour
drop trigger if exists zz_journal on public.defi_catalogue;
create trigger zz_journal after insert or update or delete on public.defi_catalogue for each row execute function prive.journaliser();
drop trigger if exists zz_journal on public.defi_tournois;
create trigger zz_journal after insert or update or delete on public.defi_tournois for each row execute function prive.journaliser();
drop trigger if exists zz_journal on public.defi_rencontres;
create trigger zz_journal after insert or update or delete on public.defi_rencontres for each row execute function prive.journaliser();

create or replace function prive.defi_maj() returns trigger
 language plpgsql set search_path = '' as $$
begin new.maj_le := now(); return new; end $$;
drop trigger if exists defi_tournois_maj on public.defi_tournois;
create trigger defi_tournois_maj before update on public.defi_tournois for each row execute function prive.defi_maj();
drop trigger if exists defi_catalogue_maj on public.defi_catalogue;
create trigger defi_catalogue_maj before update on public.defi_catalogue for each row execute function prive.defi_maj();

-- Un élément du catalogue déjà utilisé dans une rencontre ne peut pas être supprimé (il s'archive)
create or replace function prive.defi_catalogue_suppr() returns trigger
 language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.defi_rencontres r where r.regles::text like '%' || old.id::text || '%') then
    raise exception 'Déjà utilisé dans une rencontre : archive-le plutôt que de le supprimer';
  end if;
  return old;
end $$;
drop trigger if exists defi_catalogue_suppr on public.defi_catalogue;
create trigger defi_catalogue_suppr before delete on public.defi_catalogue for each row execute function prive.defi_catalogue_suppr();

-- ---------- Règles d'une rencontre (vérifiées par la base, quel que soit l'écran) ----------
-- p = { a, b, espace, format, config, regles: [ids], ha: [ids], hb: [ids], mode }
create or replace function prive.defi_verifier(p_t public.defi_tournois, p jsonb, p_ignorer uuid default null)
 returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  pa public.defi_participants; pb public.defi_participants; e public.defi_espaces;
  f public.defi_catalogue; c public.defi_catalogue; it public.defi_catalogue;
  rg jsonb := coalesce(p_t.reglages, '{}'); ecart int; ecart_max int; faible int; x text; cote int;
  ha jsonb := '[]'; hb jsonb := '[]'; rl jsonb := '[]'; ids uuid[]; nb int;
  autorises jsonb;
begin
  select * into pa from public.defi_participants where id = (p->>'a')::uuid and tournoi_id = p_t.id;
  select * into pb from public.defi_participants where id = (p->>'b')::uuid and tournoi_id = p_t.id;
  if pa.id is null or pb.id is null then raise exception 'Choisis deux joueurs du tournoi'; end if;
  if pa.id = pb.id then raise exception 'Un joueur ne peut pas jouer contre lui-même'; end if;
  if pa.statut <> 'actif' then raise exception '% n''est pas disponible (%)', pa.prenom, case pa.statut when 'pause' then 'en pause' else 'parti' end; end if;
  if pb.statut <> 'actif' then raise exception '% n''est pas disponible (%)', pb.prenom, case pb.statut when 'pause' then 'en pause' else 'parti' end; end if;
  if exists (select 1 from public.defi_rencontres r where r.tournoi_id = p_t.id and r.statut in ('a_valider', 'en_cours') and r.id is distinct from p_ignorer and (r.a in (pa.id, pb.id) or r.b in (pa.id, pb.id))) then
    raise exception 'Un des joueurs est déjà sur un match';
  end if;

  -- Espace de jeu
  select * into e from public.defi_espaces where id = (p->>'espace')::uuid and tournoi_id = p_t.id;
  if e.id is null or not e.actif then raise exception 'Choisis un espace de jeu'; end if;
  if exists (select 1 from public.defi_rencontres r join public.defi_espaces x2 on x2.id = r.espace_id
             where r.tournoi_id = p_t.id and r.statut in ('a_valider', 'en_cours') and r.id is distinct from p_ignorer
               and (r.espace_id = e.id or (x2.terrain = e.terrain and (e.numero = 0 or x2.numero = 0)))) then
    raise exception 'Cet espace (ou le terrain entier) est déjà occupé';
  end if;

  -- Format de score
  select * into f from public.defi_catalogue where id = (p->>'format')::uuid and type = 'format' and actif and not archive;
  if f.id is null then raise exception 'Choisis un format de score'; end if;
  autorises := rg->'formats';
  if jsonb_typeof(autorises) = 'array' and jsonb_array_length(autorises) > 0 and not autorises ? f.id::text then raise exception 'Format non retenu pour ce tournoi'; end if;

  -- Configuration de jeu : compatible avec les deux niveaux et avec l'espace
  select * into c from public.defi_catalogue where id = (p->>'config')::uuid and type = 'config' and actif and not archive;
  if c.id is null then raise exception 'Choisis une configuration de jeu'; end if;
  autorises := rg->'configs';
  if jsonb_typeof(autorises) = 'array' and jsonb_array_length(autorises) > 0 and not autorises ? c.id::text then raise exception 'Configuration non retenue pour ce tournoi'; end if;
  if cardinality(c.niveaux) > 0 and not (pa.niveau = any(c.niveaux) and pb.niveau = any(c.niveaux)) then
    raise exception '% n''est pas possible pour % et %', c.nom, pa.niveau, pb.niveau;
  end if;
  if cardinality(e.configs) > 0 and not (c.id = any(e.configs)) then raise exception '% n''est pas possible sur cet espace', c.nom; end if;

  -- Écart de niveau
  ecart := abs(prive.defi_rang(pa.niveau) - prive.defi_rang(pb.niveau));
  ecart_max := coalesce((rg->>'ecart_max')::int, 2);
  if ecart > ecart_max then raise exception 'Écart de % niveaux : le maximum de ce tournoi est %', ecart, ecart_max; end if;
  faible := case when prive.defi_rang(pa.niveau) < prive.defi_rang(pb.niveau) then 1 when prive.defi_rang(pa.niveau) > prive.defi_rang(pb.niveau) then 2 else 0 end;

  -- Handicaps : bonus au moins avancé, malus au plus avancé, total = écart ; à niveau égal, 1 contrainte maximum par joueur
  autorises := rg->'handicaps';
  for cote in 1..2 loop
    nb := 0; ids := '{}';
    for x in select jsonb_array_elements_text(coalesce(p->(case cote when 1 then 'ha' else 'hb' end), '[]')) loop
      select * into it from public.defi_catalogue where id = x::uuid and actif and not archive;
      if it.id is null then raise exception 'Bonus ou malus introuvable'; end if;
      if jsonb_typeof(autorises) = 'array' and jsonb_array_length(autorises) > 0 and not autorises ? it.id::text then raise exception '« % » n''est pas retenu pour ce tournoi', it.nom; end if;
      if ecart = 0 then
        if it.type <> 'contrainte' then raise exception 'À niveau égal, seules les contraintes pédagogiques sont possibles'; end if;
      elsif (faible = cote and it.type <> 'bonus') or (faible <> cote and it.type <> 'malus') then
        raise exception 'Les bonus vont au joueur le moins avancé, les malus au plus avancé';
      end if;
      if cardinality(it.niveaux) > 0 and not ((case cote when 1 then pa.niveau else pb.niveau end) = any(it.niveaux)) then
        raise exception '« % » n''est pas prévu pour ce niveau', it.nom;
      end if;
      if it.id = any(ids) and not it.cumulable then raise exception '« % » ne peut pas être donné deux fois', it.nom; end if;
      ids := ids || it.id; nb := nb + 1;
      if cote = 1 then ha := ha || jsonb_build_array(jsonb_build_object('id', it.id, 'type', it.type, 'nom', it.nom, 'description', it.description, 'effet_score', it.effet_score));
      else hb := hb || jsonb_build_array(jsonb_build_object('id', it.id, 'type', it.type, 'nom', it.nom, 'description', it.description, 'effet_score', it.effet_score)); end if;
    end loop;
    if ecart = 0 and nb > 1 then raise exception 'À niveau égal : une contrainte au maximum par joueur'; end if;
  end loop;
  if ecart > 0 and jsonb_array_length(ha) + jsonb_array_length(hb) <> ecart then
    raise exception 'Écart de % niveau(x) : il faut exactement % bonus ou malus (actuellement %)', ecart, ecart, jsonb_array_length(ha) + jsonb_array_length(hb);
  end if;

  -- Règles spécifiques et matériel (facultatifs)
  for x in select jsonb_array_elements_text(coalesce(p->'regles', '[]')) loop
    select * into it from public.defi_catalogue where id = x::uuid and type = 'regle' and actif and not archive;
    if it.id is null then raise exception 'Règle spécifique introuvable'; end if;
    rl := rl || jsonb_build_array(jsonb_build_object('id', it.id, 'nom', it.nom, 'description', it.description));
  end loop;

  return jsonb_build_object(
    'format', jsonb_build_object('id', f.id, 'nom', f.nom, 'description', f.description, 'duree', f.duree, 'points_v', f.points_v, 'points_d', f.points_d),
    'config', jsonb_build_object('id', c.id, 'nom', c.nom, 'description', c.description),
    'regles', rl, 'ha', ha, 'hb', hb, 'ecart', ecart,
    'niveaux', jsonb_build_object('a', pa.niveau, 'b', pb.niveau),
    'noms', jsonb_build_object('a', pa.prenom || coalesce(' ' || nullif(left(pa.nom, 1), '') || '.', ''), 'b', pb.prenom || coalesce(' ' || nullif(left(pb.nom, 1), '') || '.', '')),
    'espace', jsonb_build_object('id', e.id, 'terrain', e.terrain, 'numero', e.numero));
end $$;

-- Création (verrou par tournoi : deux appareils ne peuvent pas prendre le même joueur ou le même espace)
create or replace function prive.defi_creer(p_t public.defi_tournois, p jsonb, p_ecran boolean)
 returns uuid language plpgsql security definer set search_path = '' as $$
declare snap jsonb; st text; rid uuid; md text := coalesce(nullif(p->>'mode', ''), 'manuel');
begin
  if p_t.statut = 'termine' then raise exception 'Le tournoi est terminé'; end if;
  if p_t.modele or p_t.archive then raise exception 'Tournoi non ouvert'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_t.id::text, 0));
  snap := prive.defi_verifier(p_t, p, null);
  st := case when p_ecran and coalesce(p_t.reglages->>'validation', 'auto') = 'enseignant' then 'a_valider' else 'en_cours' end;
  if md not in ('auto', 'joueur', 'manuel') then md := 'manuel'; end if;
  insert into public.defi_rencontres (tournoi_id, espace_id, a, b, statut, mode, regles, debut, via_ecran, cree_par)
  values (p_t.id, (p->>'espace')::uuid, (p->>'a')::uuid, (p->>'b')::uuid, st, md, snap, case when st = 'en_cours' then now() end, p_ecran, (select auth.uid()))
  returning id into rid;
  if p_t.statut = 'brouillon' then update public.defi_tournois set statut = 'en_cours' where id = p_t.id; end if;
  return rid;
end $$;

-- Résultat (saisie ou correction). Le numéro de version évite qu'un appareil écrase sans le savoir la saisie d'un autre.
create or replace function prive.defi_resultat(p_id uuid, p_issue text, p_vainqueur int, p_score text, p_version int)
 returns int language plpgsql security definer set search_path = '' as $$
declare r public.defi_rencontres; v int;
begin
  select * into r from public.defi_rencontres where id = p_id for update;
  if r.id is null then raise exception 'Rencontre introuvable'; end if;
  if exists (select 1 from public.defi_envois x where x.tournoi_id = r.tournoi_id) then raise exception 'Points déjà envoyés au classement : annule l''envoi pour corriger'; end if;
  if r.statut not in ('en_cours', 'terminee', 'a_valider') then raise exception 'Rencontre annulée'; end if;
  if p_issue not in ('victoire', 'egalite', 'abandon', 'sans') then raise exception 'Résultat inconnu'; end if;
  if p_issue in ('victoire', 'abandon') and p_vainqueur not in (1, 2) then raise exception 'Indique le vainqueur'; end if;
  v := case when p_issue in ('victoire', 'abandon') then p_vainqueur end;
  if p_version is not null and p_version <> r.version then
    if r.statut = 'terminee' and r.issue = p_issue and r.vainqueur is not distinct from v then return r.version; end if; -- même saisie renvoyée : rien à faire
    raise exception 'Résultat déjà modifié sur un autre appareil : recharge avant de corriger';
  end if;
  update public.defi_rencontres set issue = p_issue, vainqueur = v, score = nullif(btrim(coalesce(p_score, '')), ''), statut = 'terminee',
    debut = coalesce(debut, now()), fin = coalesce(fin, now()), saisi_par = (select auth.uid()), saisi_le = now(), version = version + 1,
    modifs = case when r.statut = 'terminee' then modifs || jsonb_build_array(jsonb_build_object('quand', now(), 'qui', (select auth.uid()), 'type', 'correction', 'avant', jsonb_build_object('issue', r.issue, 'vainqueur', r.vainqueur, 'score', r.score))) else modifs end
  where id = p_id returning version into v;
  return v;
end $$;

-- Valider (écran en validation par l'enseignant), annuler, modifier les règles d'un match en cours
create or replace function prive.defi_action(p_id uuid, p_action text, p_data jsonb)
 returns void language plpgsql security definer set search_path = '' as $$
declare r public.defi_rencontres; t public.defi_tournois; snap jsonb; q jsonb;
begin
  select * into r from public.defi_rencontres where id = p_id for update;
  if r.id is null then raise exception 'Rencontre introuvable'; end if;
  select * into t from public.defi_tournois where id = r.tournoi_id;
  if p_action = 'valider' then
    if r.statut <> 'a_valider' then return; end if;
    update public.defi_rencontres set statut = 'en_cours', debut = now(), version = version + 1 where id = p_id;
  elsif p_action = 'annuler' then
    if r.statut = 'terminee' and exists (select 1 from public.defi_envois x where x.tournoi_id = r.tournoi_id) then raise exception 'Points déjà envoyés au classement : annule l''envoi d''abord'; end if;
    update public.defi_rencontres set statut = 'annulee', fin = coalesce(fin, now()), version = version + 1,
      modifs = modifs || jsonb_build_array(jsonb_build_object('quand', now(), 'qui', (select auth.uid()), 'type', 'annulation'))
    where id = p_id;
  elsif p_action = 'regles' then
    if r.statut not in ('a_valider', 'en_cours') then raise exception 'Match terminé : corrige le résultat plutôt que les règles'; end if;
    perform pg_advisory_xact_lock(hashtextextended(t.id::text, 0));
    q := coalesce(p_data, '{}') || jsonb_build_object('a', r.a, 'b', r.b);
    if not q ? 'espace' then q := q || jsonb_build_object('espace', r.espace_id); end if;
    snap := prive.defi_verifier(t, q, r.id);
    update public.defi_rencontres set regles = snap, espace_id = (q->>'espace')::uuid, version = version + 1,
      modifs = modifs || jsonb_build_array(jsonb_build_object('quand', now(), 'qui', (select auth.uid()), 'type', 'regles', 'avant', r.regles))
    where id = p_id;
  else raise exception 'Action inconnue';
  end if;
end $$;

-- ---------- Fonctions pour l'équipe (gestion et espace coach) ----------
create or replace function public.defi_lancer(p_tournoi uuid, p jsonb)
 returns uuid language plpgsql security definer set search_path = '' as $$
declare t public.defi_tournois;
begin
  if not prive.challenge_staff() then raise exception 'Réservé aux coachs et à la direction'; end if;
  select * into t from public.defi_tournois where id = p_tournoi;
  if t.id is null then raise exception 'Tournoi introuvable'; end if;
  return prive.defi_creer(t, p, false);
end $$;

create or replace function public.defi_saisir(p_id uuid, p_issue text, p_vainqueur int, p_score text, p_version int)
 returns int language plpgsql security definer set search_path = '' as $$
begin
  if not prive.challenge_staff() then raise exception 'Réservé aux coachs et à la direction'; end if;
  return prive.defi_resultat(p_id, p_issue, p_vainqueur, p_score, p_version);
end $$;

create or replace function public.defi_agir(p_id uuid, p_action text, p_data jsonb default null)
 returns void language plpgsql security definer set search_path = '' as $$
begin
  if not prive.challenge_staff() then raise exception 'Réservé aux coachs et à la direction'; end if;
  perform prive.defi_action(p_id, p_action, p_data);
end $$;

-- Code à 6 caractères (15 min) pour relier l'écran du club ; l'écran garde ensuite une clé longue
create or replace function public.defi_code_ecran(p_tournoi uuid)
 returns text language plpgsql security definer set search_path = '' as $$
declare c text; k text;
begin
  if not prive.challenge_staff() then raise exception 'Réservé aux coachs et à la direction'; end if;
  c := upper(substr(translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/=0O1IL', ''), 1, 6));
  while length(c) < 6 loop c := c || 'X'; end loop;
  k := encode(extensions.gen_random_bytes(24), 'hex');
  update public.defi_tournois set code_ecran = c, code_ecran_exp = now() + interval '15 minutes', cle_pilote = coalesce(cle_pilote, k) where id = p_tournoi;
  return c;
end $$;

-- ---------- Écran du club (sans compte, relié par la clé) ----------
create or replace function public.defi_cle_ecran(p_code text)
 returns text language sql stable security definer set search_path = '' as $$
  select t.cle_pilote from public.defi_tournois t
  where t.code_ecran = upper(btrim(p_code)) and length(btrim(p_code)) = 6 and t.code_ecran_exp > now() and not t.archive and not t.modele limit 1;
$$;

create or replace function prive.defi_par_cle(p_cle text) returns public.defi_tournois
 language plpgsql stable security definer set search_path = '' as $$
declare t public.defi_tournois;
begin
  select * into t from public.defi_tournois where cle_pilote = p_cle and length(coalesce(p_cle, '')) >= 32 and not archive and not modele;
  if t.id is null then raise exception 'Écran non relié à un tournoi'; end if;
  return t;
end $$;

-- État complet pour l'écran : prénom + initiale du nom, niveaux, espaces, catalogue retenu, rencontres. Jamais le PIN ni les fiches.
create or replace function public.defi_ecran(p_cle text)
 returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare t public.defi_tournois;
begin
  t := prive.defi_par_cle(p_cle);
  return jsonb_build_object(
    'tournoi', jsonb_build_object('id', t.id, 'titre', t.titre, 'jour', t.jour, 'fin_prevue', t.fin_prevue, 'statut', t.statut, 'reglages', t.reglages, 'bareme', t.bareme, 'maj_le', t.maj_le),
    'participants', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'prenom', x.prenom, 'initiale', nullif(left(x.nom, 1), ''), 'niveau', x.niveau, 'statut', x.statut, 'permissions', x.permissions) order by x.prenom) from public.defi_participants x where x.tournoi_id = t.id), '[]'),
    'espaces', coalesce((select jsonb_agg(to_jsonb(e) - 'tournoi_id' order by e.ordre, e.terrain, e.numero) from public.defi_espaces e where e.tournoi_id = t.id and e.actif), '[]'),
    'catalogue', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'type', c.type, 'nom', c.nom, 'description', c.description, 'niveaux', c.niveaux, 'cumulable', c.cumulable, 'effet_score', c.effet_score, 'duree', c.duree) order by c.type, c.ordre, c.nom) from public.defi_catalogue c where c.actif and not c.archive), '[]'),
    'rencontres', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'espace_id', r.espace_id, 'a', r.a, 'b', r.b, 'statut', r.statut, 'mode', r.mode, 'regles', r.regles, 'debut', r.debut, 'fin', r.fin, 'issue', r.issue, 'vainqueur', r.vainqueur, 'score', r.score, 'version', r.version) order by r.cree_le) from public.defi_rencontres r where r.tournoi_id = t.id and r.statut <> 'annulee'), '[]'),
    'maintenant', now());
end $$;

create or replace function prive.defi_pin_ok(t public.defi_tournois, p_pin text) returns boolean
 language sql immutable set search_path = '' as $$ select coalesce(btrim(p_pin), '') = t.pin; $$;

create or replace function public.defi_ecran_lancer(p_cle text, p jsonb)
 returns uuid language plpgsql security definer set search_path = '' as $$
declare t public.defi_tournois;
begin
  t := prive.defi_par_cle(p_cle);
  return prive.defi_creer(t, p, true);
end $$;

create or replace function public.defi_ecran_saisir(p_cle text, p_id uuid, p_issue text, p_vainqueur int, p_score text, p_version int, p_pin text default null)
 returns int language plpgsql security definer set search_path = '' as $$
declare t public.defi_tournois;
begin
  t := prive.defi_par_cle(p_cle);
  if not exists (select 1 from public.defi_rencontres r where r.id = p_id and r.tournoi_id = t.id) then raise exception 'Rencontre introuvable'; end if;
  if coalesce((t.reglages->'ecran'->>'saisie_resultat')::boolean, false) is not true and not prive.defi_pin_ok(t, p_pin) then raise exception 'Code enseignant requis'; end if;
  return prive.defi_resultat(p_id, p_issue, p_vainqueur, p_score, p_version);
end $$;

create or replace function public.defi_ecran_agir(p_cle text, p_id uuid, p_action text, p_data jsonb, p_pin text)
 returns void language plpgsql security definer set search_path = '' as $$
declare t public.defi_tournois;
begin
  t := prive.defi_par_cle(p_cle);
  if not exists (select 1 from public.defi_rencontres r where r.id = p_id and r.tournoi_id = t.id) then raise exception 'Rencontre introuvable'; end if;
  if not prive.defi_pin_ok(t, p_pin) then raise exception 'Code enseignant incorrect'; end if;
  perform prive.defi_action(p_id, p_action, p_data);
end $$;

-- Pause, retour, départ ou ajout d'un joueur depuis l'écran (code enseignant)
create or replace function public.defi_ecran_joueur(p_cle text, p_pin text, p_participant uuid, p_statut text, p_ajout jsonb default null)
 returns uuid language plpgsql security definer set search_path = '' as $$
declare t public.defi_tournois; pid uuid; pers public.personnes; nid uuid;
begin
  t := prive.defi_par_cle(p_cle);
  if not prive.defi_pin_ok(t, p_pin) then raise exception 'Code enseignant incorrect'; end if;
  if p_ajout is not null then
    if prive.defi_rang(p_ajout->>'niveau') is null then raise exception 'Choisis un niveau'; end if;
    if length(btrim(coalesce(p_ajout->>'prenom', ''))) = 0 then raise exception 'Prénom manquant'; end if;
    select * into pers from public.personnes x where x.actif and lower(btrim(x.prenom)) = lower(btrim(p_ajout->>'prenom')) and lower(btrim(x.nom)) = lower(btrim(coalesce(p_ajout->>'nom', ''))) limit 1;
    if pers.id is not null then
      select id into nid from public.defi_participants where tournoi_id = t.id and personne_id = pers.id;
      if nid is not null then update public.defi_participants set statut = 'actif' where id = nid; return nid; end if;
    end if;
    insert into public.defi_participants (tournoi_id, personne_id, prenom, nom, niveau)
    values (t.id, pers.id, coalesce(pers.prenom, btrim(p_ajout->>'prenom')), coalesce(pers.nom, nullif(btrim(coalesce(p_ajout->>'nom', '')), '')), p_ajout->>'niveau') returning id into nid;
    return nid;
  end if;
  if p_statut not in ('actif', 'pause', 'parti') then raise exception 'Statut inconnu'; end if;
  select id into pid from public.defi_participants where id = p_participant and tournoi_id = t.id;
  if pid is null then raise exception 'Joueur introuvable'; end if;
  if p_statut <> 'actif' and exists (select 1 from public.defi_rencontres r where r.tournoi_id = t.id and r.statut in ('a_valider', 'en_cours') and (r.a = pid or r.b = pid)) then
    raise exception 'Ce joueur est sur un match : termine-le d''abord';
  end if;
  update public.defi_participants set statut = p_statut where id = pid;
  return pid;
end $$;

-- Mise en pause / départ depuis la gestion : interdit pendant un match
create or replace function prive.defi_participant_garde() returns trigger
 language plpgsql security definer set search_path = '' as $$
begin
  if new.statut <> 'actif' and old.statut = 'actif' and exists (select 1 from public.defi_rencontres r where r.tournoi_id = new.tournoi_id and r.statut in ('a_valider', 'en_cours') and (r.a = new.id or r.b = new.id)) then
    raise exception 'Ce joueur est sur un match : termine-le d''abord';
  end if;
  return new;
end $$;
drop trigger if exists defi_participant_garde on public.defi_participants;
create trigger defi_participant_garde before update on public.defi_participants for each row execute function prive.defi_participant_garde();

-- ---------- Points vers le classement Tweener ----------
-- Barème : { defaut: [v, d], formats: { <id format>: [v, d] }, participation: false } ; égalité = points de défaite pour les deux,
-- abandon = victoire à l'adversaire, sans résultat = aucun point (décisions du 02/12/2026).
create or replace function prive.defi_points(p_bareme jsonb, p_regles jsonb, p_victoire boolean)
 returns numeric language sql immutable set search_path = '' as $$
  select coalesce(
    (p_bareme->'formats'->(p_regles->'format'->>'id')->>(case when p_victoire then 0 else 1 end))::numeric,
    (p_regles->'format'->>(case when p_victoire then 'points_v' else 'points_d' end))::numeric,
    (p_bareme->'defaut'->>(case when p_victoire then 0 else 1 end))::numeric,
    case when p_victoire then 2 else 1 end);
$$;

-- Écrit des matchs dans l'historique Tweener. p_matchs : [{ format, score, vainqueur, joueurs: [{ p, e, pts, res }] }]
create or replace function prive.defi_inserer(p_cle text, p_tournoi uuid, p_mode text, p_titre text, p_jour date, p_matchs jsonb, p_participations jsonb)
 returns jsonb language plpgsql security definer set search_path = '' as $$
declare m jsonb; j jsonb; mid uuid; nid uuid; moi uuid := (select auth.uid()); pid uuid;
  ids_m uuid[] := '{}'; ids_p uuid[] := '{}'; ids_pa uuid[] := '{}'; fmt text; titre text := left(coalesce(nullif(btrim(p_titre), ''), 'Tournoi Défi'), 80);
begin
  if exists (select 1 from public.defi_envois where cle = p_cle) then raise exception 'Ce tournoi est déjà compté dans le classement Tweener (envoi ou import)'; end if;
  for m in select * from jsonb_array_elements(coalesce(p_matchs, '[]')) loop
    fmt := upper(left(coalesce(nullif(btrim(m->>'format'), ''), 'TOURNOI DÉFI'), 40));
    if not exists (select 1 from jsonb_array_elements(coalesce(m->'joueurs', '[]')) x join public.personnes pp on pp.id::text = x->>'p') then continue; end if;
    insert into public.arena_matchs (date_match, format, score, vainqueur, statut, points_generes, propose_par, valide_par, circuit, commentaire)
    values (p_jour, fmt, left(m->>'score', 40), (m->>'vainqueur')::int, 'valide', true, moi, moi, 'tweener', left('Tournoi Défi · ' || titre, 200))
    returning id into mid;
    ids_m := ids_m || mid;
    for j in select * from jsonb_array_elements(m->'joueurs') loop
      select id into pid from public.personnes where id::text = j->>'p';
      if pid is null then continue; end if;
      insert into public.arena_match_joueurs (match_id, personne_id, equipe, invite) values (mid, pid, (j->>'e')::int, false);
      if coalesce((j->>'pts')::numeric, 0) <> 0 then
        insert into public.arena_points (date_points, personne_id, type, motif, points, match_id, created_by, circuit)
        values (p_jour::timestamptz, pid, fmt, left(coalesce(j->>'res', 'Match') || ' ' || coalesce(m->>'format', '') || ' · Tournoi Défi · ' || titre, 200), (j->>'pts')::numeric, mid, moi, 'tweener');
      end if;
    end loop;
  end loop;
  for j in select * from jsonb_array_elements(coalesce(p_participations, '[]')) loop
    select id into pid from public.personnes where id::text = j #>> '{}';
    if pid is null then continue; end if;
    insert into public.arena_participations (date_participation, personne_id, type, motif, created_by, circuit)
    values (p_jour, pid, 'ANIMATION', left('Tournoi Défi · ' || titre, 200), moi, 'tweener') returning id into nid;
    ids_pa := ids_pa || nid;
  end loop;
  insert into public.defi_envois (cle, tournoi_id, mode, titre, jour, ids, nb_matchs, cree_par)
  values (p_cle, p_tournoi, p_mode, titre, p_jour, jsonb_build_object('matchs', to_jsonb(ids_m), 'participations', to_jsonb(ids_pa)), cardinality(ids_m), moi);
  return jsonb_build_object('matchs', cardinality(ids_m), 'participations', cardinality(ids_pa));
end $$;

-- Lignes calculées par la base à partir des rencontres terminées et du barème du tournoi
create or replace function prive.defi_matchs_tweener(t public.defi_tournois) returns jsonb
 language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'format', r.regles->'format'->>'nom', 'score', r.score, 'vainqueur', r.vainqueur,
    'joueurs', (select coalesce(jsonb_agg(jsonb_build_object('p', x.personne_id, 'e', x.e,
        'pts', prive.defi_points(t.bareme, r.regles, r.issue in ('victoire', 'abandon') and r.vainqueur = x.e),
        'res', case when r.issue = 'egalite' then 'Égalité' when r.vainqueur = x.e then 'Victoire' else 'Défaite' end)), '[]')
      from (select pa.personne_id, 1 as e from public.defi_participants pa where pa.id = r.a and pa.personne_id is not null
            union all select pb.personne_id, 2 from public.defi_participants pb where pb.id = r.b and pb.personne_id is not null) x)
  ) order by r.fin), '[]')
  from public.defi_rencontres r where r.tournoi_id = t.id and r.statut = 'terminee' and r.issue in ('victoire', 'abandon', 'egalite');
$$;

create or replace function public.defi_envoyer(p_tournoi uuid)
 returns jsonb language plpgsql security definer set search_path = '' as $$
declare t public.defi_tournois; part jsonb := '[]';
begin
  if not prive.est_direction() then raise exception 'Réservé à la direction sportive'; end if;
  select * into t from public.defi_tournois where id = p_tournoi for update;
  if t.id is null then raise exception 'Tournoi introuvable'; end if;
  if exists (select 1 from public.defi_rencontres r where r.tournoi_id = t.id and r.statut in ('a_valider', 'en_cours')) then raise exception 'Des matchs sont encore en cours : termine-les d''abord'; end if;
  if coalesce((t.bareme->>'participation')::boolean, false) then
    select coalesce(jsonb_agg(distinct x.personne_id), '[]') into part from public.defi_participants x
    where x.tournoi_id = t.id and x.personne_id is not null and exists (select 1 from public.defi_rencontres r where r.tournoi_id = t.id and r.statut = 'terminee' and (r.a = x.id or r.b = x.id));
  end if;
  return prive.defi_inserer(t.id::text, t.id, 'envoi', t.titre, t.jour, prive.defi_matchs_tweener(t), part);
end $$;

-- Import d'un fichier de points (export d'un Tournoi Défi). La clé du fichier = identifiant du tournoi d'origine.
create or replace function public.defi_importer(p_cle text, p_titre text, p_jour date, p_matchs jsonb, p_participations jsonb default '[]')
 returns jsonb language plpgsql security definer set search_path = '' as $$
declare tid uuid;
begin
  if not prive.est_direction() then raise exception 'Réservé à la direction sportive'; end if;
  if length(btrim(coalesce(p_cle, ''))) < 8 then raise exception 'Fichier sans clé de tournoi'; end if;
  if jsonb_typeof(p_matchs) <> 'array' or jsonb_array_length(p_matchs) > 2000 then raise exception 'Fichier refusé'; end if;
  select id into tid from public.defi_tournois where id::text = btrim(p_cle);
  return prive.defi_inserer(btrim(p_cle), tid, 'import', p_titre, coalesce(p_jour, current_date), p_matchs, p_participations);
end $$;

create or replace function public.defi_annuler_envoi(p_cle text)
 returns void language plpgsql security definer set search_path = '' as $$
declare e public.defi_envois;
begin
  if not prive.est_direction() then raise exception 'Réservé à la direction sportive'; end if;
  select * into e from public.defi_envois where cle = p_cle for update;
  if e.cle is null then return; end if;
  delete from public.arena_points where match_id in (select (x)::uuid from jsonb_array_elements_text(coalesce(e.ids->'matchs', '[]')) x);
  delete from public.arena_match_joueurs where match_id in (select (x)::uuid from jsonb_array_elements_text(coalesce(e.ids->'matchs', '[]')) x);
  delete from public.arena_matchs where id in (select (x)::uuid from jsonb_array_elements_text(coalesce(e.ids->'matchs', '[]')) x);
  delete from public.arena_participations where id in (select (x)::uuid from jsonb_array_elements_text(coalesce(e.ids->'participations', '[]')) x);
  delete from public.defi_envois where cle = p_cle;
end $$;

-- Joueurs à cocher (fiches actives) avec la réponse « Je participe » à un événement si donné
create or replace function public.defi_joueurs(p_evenement uuid default null)
 returns table(id uuid, prenom text, nom text, niveau_arena text, niveau_club text, oui boolean)
 language sql stable security definer set search_path = '' as $$
  select p.id, p.prenom, p.nom, p.niveau_arena, p.niveau_club,
    exists (select 1 from public.participations x where x.evenement_id = p_evenement and x.personne_id = p.id and x.reponse = 'oui')
  from public.personnes p where prive.challenge_staff() and p.actif order by p.prenom, p.nom;
$$;

-- ---------- Droits d'exécution ----------
revoke all on function prive.defi_rang(text), prive.defi_verifier(public.defi_tournois, jsonb, uuid), prive.defi_creer(public.defi_tournois, jsonb, boolean),
  prive.defi_resultat(uuid, text, int, text, int), prive.defi_action(uuid, text, jsonb), prive.defi_par_cle(text), prive.defi_pin_ok(public.defi_tournois, text),
  prive.defi_points(jsonb, jsonb, boolean), prive.defi_inserer(text, uuid, text, text, date, jsonb, jsonb), prive.defi_matchs_tweener(public.defi_tournois) from public, anon, authenticated;
grant execute on function prive.defi_rang(text) to authenticated, anon; -- utilisée par la contrainte sur le niveau des participants
revoke all on function public.defi_lancer(uuid, jsonb), public.defi_saisir(uuid, text, int, text, int), public.defi_agir(uuid, text, jsonb), public.defi_code_ecran(uuid),
  public.defi_envoyer(uuid), public.defi_importer(text, text, date, jsonb, jsonb), public.defi_annuler_envoi(text), public.defi_joueurs(uuid) from public, anon;
grant execute on function public.defi_lancer(uuid, jsonb), public.defi_saisir(uuid, text, int, text, int), public.defi_agir(uuid, text, jsonb), public.defi_code_ecran(uuid),
  public.defi_envoyer(uuid), public.defi_importer(text, text, date, jsonb, jsonb), public.defi_annuler_envoi(text), public.defi_joueurs(uuid) to authenticated;
revoke all on function public.defi_cle_ecran(text), public.defi_ecran(text), public.defi_ecran_lancer(text, jsonb), public.defi_ecran_saisir(text, uuid, text, int, text, int, text),
  public.defi_ecran_agir(text, uuid, text, jsonb, text), public.defi_ecran_joueur(text, text, uuid, text, jsonb) from public;
grant execute on function public.defi_cle_ecran(text), public.defi_ecran(text), public.defi_ecran_lancer(text, jsonb), public.defi_ecran_saisir(text, uuid, text, int, text, int, text),
  public.defi_ecran_agir(text, uuid, text, jsonb, text), public.defi_ecran_joueur(text, text, uuid, text, jsonb) to anon, authenticated;

-- ---------- Catalogue et barème de départ (modifiables ensuite dans la gestion) ----------
insert into public.defi_catalogue (type, nom, description, niveaux, duree, points_v, points_d, ordre, effet_score, cumulable)
select * from (values
  ('format', 'Flash match', 'Format court au choix de l''enseignant', '{}'::text[], 10::smallint, 2::numeric, 1::numeric, 1::smallint, false, false),
  ('format', 'Tie-break', '1 tie-break en 7 points', '{}', 8, 2, 1, 2, false, false),
  ('format', 'Super tie-break', '1 super tie-break en 10 points', '{}', 12, 3, 1, 3, false, false),
  ('format', 'Match court', '1 set complet', '{}', 30, 6, 3, 4, false, false),
  ('config', 'Touch tennis', null, '{Violet,Rouge,Orange,Vert,Jaune}', null, null, null, 1, false, false),
  ('config', 'Mini-tennis', null, '{Blanc,Violet,Rouge,Orange,Vert,Jaune}', null, null, null, 2, false, false),
  ('config', 'Terrain rouge', null, '{Rouge,Orange,Vert,Jaune}', null, null, null, 3, false, false),
  ('config', 'Terrain orange', null, '{Orange,Vert,Jaune}', null, null, null, 4, false, false),
  ('config', 'Grand terrain', null, '{Vert,Jaune}', null, null, null, 5, false, false),
  ('bonus', 'Point d''avance', 'Commence le match avec un point d''avance', '{}', null, null, null, 1, true, true),
  ('bonus', 'Départ à 15-0', 'Chaque jeu commence à 15-0 pour toi', '{}', null, null, null, 2, true, false),
  ('bonus', 'Balle de service en plus', 'Trois balles de service au lieu de deux', '{}', null, null, null, 3, false, false),
  ('bonus', 'Deux rebonds autorisés', 'La balle peut rebondir deux fois de ton côté', '{}', null, null, null, 4, false, false),
  ('bonus', 'Joker : rejouer un point', 'Une fois dans le match, tu peux faire rejouer un point', '{}', null, null, null, 5, false, true),
  ('bonus', 'Choix du premier serveur', 'Tu choisis qui sert en premier', '{}', null, null, null, 6, false, false),
  ('bonus', 'Joker : point doublé', 'Une fois dans le match, annonce un point qui compte double', '{}', null, null, null, 7, true, true),
  ('bonus', 'Zone cible élargie', 'Ta zone pour faire le point est plus grande', '{}', null, null, null, 8, false, false),
  ('malus', 'Point de retard', 'Commence le match avec un point de retard', '{}', null, null, null, 1, true, true),
  ('malus', 'Départ à 0-15', 'Chaque jeu commence à 0-15 pour toi', '{}', null, null, null, 2, true, false),
  ('malus', 'Une seule balle de service', 'Pas de deuxième balle', '{}', null, null, null, 3, false, false),
  ('malus', 'Service à la cuillère', 'Service par en dessous', '{}', null, null, null, 4, false, false),
  ('malus', 'Interdiction de monter au filet', 'Tu restes derrière la ligne de service', '{}', null, null, null, 5, false, false),
  ('malus', 'Zone cible réduite', 'Ta zone pour faire le point est plus petite', '{}', null, null, null, 6, false, false),
  ('malus', 'Revers obligatoire', 'Toutes tes frappes en revers', '{}', null, null, null, 7, false, false),
  ('malus', 'Première frappe en diagonale', 'Ta première frappe de chaque point part en diagonale', '{}', null, null, null, 8, false, false),
  ('contrainte', 'Revers obligatoire', 'Toutes tes frappes en revers', '{}', null, null, null, 1, false, false),
  ('contrainte', 'Pas de volée', 'Laisse toujours rebondir la balle', '{}', null, null, null, 2, false, false),
  ('contrainte', 'Première frappe en diagonale', 'La première frappe de chaque point part en diagonale', '{}', null, null, null, 3, false, false),
  ('contrainte', 'Service à la cuillère', 'Service par en dessous', '{}', null, null, null, 4, false, false),
  ('regle', 'Mise en jeu à la main', 'Pas de service : on lance la balle à la main', '{}', null, null, null, 1, false, false),
  ('regle', 'Balles de mousse', 'Matériel : balles de mousse', '{}', null, null, null, 2, false, false)
) as v(type, nom, description, niveaux, duree, points_v, points_d, ordre, effet_score, cumulable)
where not exists (select 1 from public.defi_catalogue);

insert into public.defi_baremes (nom, bareme)
select 'Barème Tweener (formats)', '{"defaut": [2, 1], "formats": {}, "participation": false}'::jsonb
where not exists (select 1 from public.defi_baremes);

-- 11/12/2026 : règle de balle (un match se joue avec la balle du joueur le moins avancé, proposition automatique seulement)
alter table public.defi_catalogue add column if not exists balle text check (balle is null or balle in ('Rouge', 'Orange', 'Vert', 'Jaune'));
comment on column public.defi_catalogue.balle is 'Configurations : balle utilisée. Le tirage automatique ne propose cette configuration que si c''est la balle du joueur le moins avancé.';
