-- Infos ADOC complètes dans la fiche joueur (demande de Dorian du 17/12/2026).
-- À appliquer APRÈS supabase/acces.sql.
-- La mise à jour ADOC garde toujours ce qu'elle faisait (identité, licence, mails, cours, solde, familles, groupes).
-- En plus, toutes les colonnes de l'export (feuille « Détaillé ») sont rangées ici, par groupe ADOC :
--   identite, coordonnees, licence, offres, divers (la ligne de titres groupés au-dessus des en-têtes) ;
--   dans « Coordonnées », téléphones et mails forment un groupe à part (telephones) pour pouvoir les montrer sans l'adresse.
-- Réglages :
--   « Tout reprendre d'ADOC » (adoc_reglages.tout) ou seulement les colonnes cochées (adoc_colonnes.importer).
--   Qui voit chaque groupe et qui modifie : écran « Rôles et accès » (modules adoc_identite… et adoc_modifier).
--   La direction a toujours tout. Les familles ne voient jamais ces infos (comme dans ADOC).
-- Modification dans l'appli (choix B) : gardée à l'import suivant ; si ADOC a une autre valeur, c'est un écart
-- à trancher (« Garder l'appli » ou « Prendre ADOC »).
-- Aucune lecture directe des tables : tout passe par les fonctions ci-dessous, qui vérifient les droits.

create table if not exists public.adoc_reglages (
  id int primary key default 1 check (id = 1),
  tout boolean not null default true,
  maj_le timestamptz not null default now()
);
insert into public.adoc_reglages (id, tout) values (1, true) on conflict do nothing;

create table if not exists public.adoc_colonnes (
  nom text primary key,
  groupe text not null check (groupe = any (array['identite', 'telephones', 'coordonnees', 'licence', 'offres', 'divers'])),
  ordre int not null default 0,
  importer boolean not null default true,
  vue_le timestamptz not null default now()
);

create table if not exists public.adoc_infos (
  personne_id uuid primary key references public.personnes(id) on delete cascade,
  infos jsonb not null default '{}'::jsonb,   -- colonne ADOC → valeur du dernier import (texte)
  modifs jsonb not null default '{}'::jsonb,  -- colonne ADOC → { v: valeur saisie dans l'appli, adoc_vu: valeur ADOC déjà vue, par, le }
  importe_le timestamptz,
  maj_le timestamptz not null default now()
);

alter table public.adoc_reglages enable row level security;
alter table public.adoc_colonnes enable row level security;
alter table public.adoc_infos enable row level security;
-- Lecture des réglages par l'équipe du club ; aucune écriture directe ; aucune lecture directe des infos.
drop policy if exists adr_lire on public.adoc_reglages;
create policy adr_lire on public.adoc_reglages for select to authenticated using (prive.est_equipe());
drop policy if exists adc_lire on public.adoc_colonnes;
create policy adc_lire on public.adoc_colonnes for select to authenticated using (prive.est_equipe());
revoke all on public.adoc_infos from anon, authenticated;

-- Groupes ADOC visibles par la personne connectée
create or replace function prive.adoc_groupes_visibles() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array(select g from unnest(array['identite', 'telephones', 'coordonnees', 'licence', 'offres', 'divers']) g
                        where prive.a_acces(auth.uid(), 'adoc_' || g)), '{}');
$$;
-- Colonnes gérées par la fiche de l'adhérent (modifiées là-bas, pas dans « Infos ADOC »)
create or replace function prive.adoc_colonne_fiche(c text) returns boolean
language sql immutable set search_path = '' as $$
  select c = any (array['Famille', 'Nom', 'Prénom', 'Civilité', 'Date Naiss.', 'Email', '2eme Email', 'Licence', 'Enseignement (Cours)', 'Solde']);
$$;
-- Colonne reprise selon les réglages
create or replace function prive.adoc_colonne_reprise(c text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select tout from public.adoc_reglages where id = 1), true)
      or coalesce((select importer from public.adoc_colonnes where nom = c), false);
$$;

-- Pour l'écran : ce que la personne connectée peut faire
create or replace function public.adoc_droits() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('voir', to_jsonb(prive.adoc_groupes_visibles()),
    'modifier', prive.a_acces(auth.uid(), 'adoc_modifier'), 'importer', prive.a_acces(auth.uid(), 'adoc'));
$$;

-- Infos ADOC d'un joueur, limitées aux groupes que la personne connectée a le droit de voir
create or replace function public.adoc_infos_lire(p_personne uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare vis text[] := prive.adoc_groupes_visibles(); r public.adoc_infos;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  if cardinality(vis) = 0 then return null; end if;
  select * into r from public.adoc_infos where personne_id = p_personne;
  if r.personne_id is null then return jsonb_build_object('importe_le', null, 'infos', '[]'::jsonb); end if;
  return jsonb_build_object('importe_le', r.importe_le, 'infos', coalesce((
    select jsonb_agg(jsonb_build_object(
        'nom', c.nom, 'groupe', c.groupe,
        'valeur', coalesce(r.modifs -> c.nom ->> 'v', r.infos ->> c.nom),
        'adoc', r.infos ->> c.nom,
        'modifie', r.modifs ? c.nom,
        'fiche', prive.adoc_colonne_fiche(c.nom),
        'ecart', r.modifs ? c.nom and (r.infos ->> c.nom) is distinct from (r.modifs -> c.nom ->> 'v')
                 and (r.infos ->> c.nom) is distinct from (r.modifs -> c.nom ->> 'adoc_vu'))
      order by c.ordre)
    from public.adoc_colonnes c
    where c.groupe = any (vis) and prive.adoc_colonne_reprise(c.nom)
      and (nullif(r.infos ->> c.nom, '') is not null or r.modifs ? c.nom)), '[]'::jsonb));
end $$;

-- Modifier une info dans l'appli (droit « adoc_modifier » + voir son groupe)
create or replace function public.adoc_info_modifier(p_personne uuid, p_colonne text, p_valeur text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g text; ad text; v text := nullif(left(trim(coalesce(p_valeur, '')), 500), '');
begin
  if not prive.a_acces(me, 'adoc_modifier') then raise exception 'non autorisé'; end if;
  select groupe into g from public.adoc_colonnes where nom = p_colonne;
  if g is null or not (g = any (prive.adoc_groupes_visibles())) then raise exception 'non autorisé'; end if;
  if prive.adoc_colonne_fiche(p_colonne) then raise exception 'à modifier dans la fiche de l''adhérent'; end if;
  if not exists (select 1 from public.personnes where id = p_personne) then raise exception 'fiche introuvable'; end if;
  insert into public.adoc_infos (personne_id) values (p_personne) on conflict do nothing;
  select infos ->> p_colonne into ad from public.adoc_infos where personne_id = p_personne;
  update public.adoc_infos set maj_le = now(), modifs = case
      when v is not distinct from nullif(ad, '') then modifs - p_colonne   -- même valeur qu'ADOC : plus de modification
      else modifs || jsonb_build_object(p_colonne, jsonb_build_object('v', v, 'adoc_vu', ad, 'par', prive.nom_compte(me), 'le', now())) end
    where personne_id = p_personne;
end $$;

-- Trancher un écart : garder la valeur de l'appli, ou reprendre celle d'ADOC
create or replace function public.adoc_ecart_trancher(p_personne uuid, p_colonne text, p_garder boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (prive.a_acces(auth.uid(), 'adoc') or prive.a_acces(auth.uid(), 'adoc_modifier')) then raise exception 'non autorisé'; end if;
  update public.adoc_infos set maj_le = now(), modifs = case when p_garder
      then jsonb_set(modifs, array[p_colonne, 'adoc_vu'], coalesce(to_jsonb(infos ->> p_colonne), 'null'::jsonb))
      else modifs - p_colonne end
    where personne_id = p_personne and modifs ? p_colonne;
end $$;

-- Écarts en attente (page « Mise à jour ADOC »)
create or replace function public.adoc_ecarts() returns table (personne_id uuid, prenom text, nom text, colonne text, appli text, adoc text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not prive.a_acces(auth.uid(), 'adoc') then raise exception 'non autorisé'; end if;
  return query
    select p.id, p.prenom, p.nom, k.key, k.value ->> 'v', a.infos ->> k.key
    from public.adoc_infos a join public.personnes p on p.id = a.personne_id
    cross join lateral jsonb_each(a.modifs) k
    left join public.adoc_colonnes c on c.nom = k.key
    where (a.infos ->> k.key) is distinct from (k.value ->> 'v') and (a.infos ->> k.key) is distinct from (k.value ->> 'adoc_vu')
    order by p.nom, p.prenom, c.ordre;
end $$;

-- Import : colonnes du fichier (nom, groupe, ordre) et infos de chaque adhérent retrouvé ({ id, infos })
-- Seules les colonnes reprises selon les réglages sont gardées ; les autres sont effacées de la fiche.
create or replace function public.adoc_infos_importer(p_colonnes jsonb, p_lignes jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare tout boolean; n int; nb_ecarts int;
begin
  if not prive.a_acces(auth.uid(), 'adoc') then raise exception 'non autorisé'; end if;
  select a.tout into tout from public.adoc_reglages a where id = 1;
  insert into public.adoc_colonnes (nom, groupe, ordre, importer, vue_le)
    select x ->> 'nom', x ->> 'groupe', (x ->> 'ordre')::int, coalesce(tout, true), now()
    from jsonb_array_elements(p_colonnes) x
    where x ->> 'groupe' = any (array['identite', 'telephones', 'coordonnees', 'licence', 'offres', 'divers']) and nullif(trim(x ->> 'nom'), '') is not null
  on conflict (nom) do update set groupe = excluded.groupe, ordre = excluded.ordre, vue_le = now();
  insert into public.adoc_infos (personne_id, infos, importe_le, maj_le)
    select (x ->> 'id')::uuid, coalesce((select jsonb_object_agg(k.key, k.value) from jsonb_each_text(x -> 'infos') k
                                         where nullif(trim(k.value), '') is not null and prive.adoc_colonne_reprise(k.key)), '{}'::jsonb), now(), now()
    from jsonb_array_elements(p_lignes) x
    where exists (select 1 from public.personnes p where p.id = (x ->> 'id')::uuid)
  on conflict (personne_id) do update set infos = excluded.infos, importe_le = now(), maj_le = now();
  get diagnostics n = row_count;
  -- Modifications de l'appli redevenues identiques à ADOC : plus rien à signaler
  update public.adoc_infos a set modifs = coalesce((select jsonb_object_agg(k.key, k.value) from jsonb_each(a.modifs) k
                                                    where (a.infos ->> k.key) is distinct from (k.value ->> 'v')), '{}'::jsonb)
    where a.modifs <> '{}'::jsonb;
  select count(*) into nb_ecarts from public.adoc_infos a cross join lateral jsonb_each(a.modifs) k
    where (a.infos ->> k.key) is distinct from (k.value ->> 'v') and (a.infos ->> k.key) is distinct from (k.value ->> 'adoc_vu');
  return jsonb_build_object('fiches', n, 'ecarts', nb_ecarts);
end $$;

-- Réglages de l'import : « Tout reprendre » ou colonnes cochées (direction et accès « Mise à jour ADOC »)
create or replace function public.adoc_reglages_enregistrer(p_tout boolean, p_colonnes text[] default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not prive.a_acces(auth.uid(), 'adoc') then raise exception 'non autorisé'; end if;
  update public.adoc_reglages set tout = coalesce(p_tout, true), maj_le = now() where id = 1;
  if p_colonnes is not null then
    update public.adoc_colonnes set importer = (nom = any (p_colonnes));
  end if;
end $$;

revoke all on function public.adoc_droits(), public.adoc_infos_lire(uuid), public.adoc_info_modifier(uuid, text, text),
  public.adoc_ecart_trancher(uuid, text, boolean), public.adoc_ecarts(), public.adoc_infos_importer(jsonb, jsonb),
  public.adoc_reglages_enregistrer(boolean, text[]) from public, anon;
grant execute on function public.adoc_droits(), public.adoc_infos_lire(uuid), public.adoc_info_modifier(uuid, text, text),
  public.adoc_ecart_trancher(uuid, text, boolean), public.adoc_ecarts(), public.adoc_infos_importer(jsonb, jsonb),
  public.adoc_reglages_enregistrer(boolean, text[]) to authenticated;
revoke all on function prive.adoc_groupes_visibles(), prive.adoc_colonne_reprise(text) from public, anon;

-- Droits de départ (validés par Dorian le 17/12/2026, modifiables dans « Rôles et accès ») :
-- bureau : tout voir et tout modifier ; coachs des cours : identité, téléphones et mails, licence (sans adresse, offres, divers).
insert into public.acces_roles (role, module) values
  ('bureau', 'adoc_identite'), ('bureau', 'adoc_telephones'), ('bureau', 'adoc_coordonnees'), ('bureau', 'adoc_licence'),
  ('bureau', 'adoc_offres'), ('bureau', 'adoc_divers'), ('bureau', 'adoc_modifier'),
  ('enseignant', 'adoc_identite'), ('enseignant', 'adoc_telephones'), ('enseignant', 'adoc_licence')
on conflict do nothing;
