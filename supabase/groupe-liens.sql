-- Liens de discussion des groupes (demande de Dorian du 22/12/2026) : un ou plusieurs liens vers une discussion externe
-- (WhatsApp, Discord, Telegram, Signal ou autre) par groupe. Facultatif. Repris de Second Service (PR #65).
-- Ajout : direction (tous les groupes), coachs (les groupes qu'ils encadrent).
-- Lecture : familles et joueurs du groupe, ou encadrement seulement. Un jeune qui a son propre compte ne voit un lien
-- que si la case « jeunes » du lien est cochée (décochée au départ) ; ses parents le voient dans tous les cas.

create table if not exists public.groupe_liens (
  id uuid primary key default gen_random_uuid(),
  groupe_id uuid not null references public.groupes(id) on delete cascade,
  nom text not null check (length(btrim(nom)) between 1 and 60),
  -- https obligatoire, nom de domaine simple (ni identifiant@, ni port), pas d'espace ni de guillemet
  adresse text not null check (length(adresse) <= 500 and adresse ~* '^https://[a-z0-9-]+(\.[a-z0-9-]+)+([/?#][^[:space:]<>"'']*)?$'),
  pour text not null default 'membres' check (pour = any (array['membres', 'encadrement'])),
  jeunes boolean not null default false,
  actif boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists groupe_liens_groupe on public.groupe_liens (groupe_id);

create or replace function prive.gere_liens_groupe(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select prive.est_direction() or g in (select prive.groupes_encadres());
$$;
revoke all on function prive.gere_liens_groupe(uuid) from public, anon;
grant execute on function prive.gere_liens_groupe(uuid) to authenticated;

alter table public.groupe_liens enable row level security;
revoke all on public.groupe_liens from anon, authenticated;
grant select, insert, update, delete on public.groupe_liens to authenticated;
drop policy if exists liens_gestion on public.groupe_liens;
create policy liens_gestion on public.groupe_liens for all to authenticated
  using (prive.gere_liens_groupe(groupe_id)) with check (prive.gere_liens_groupe(groupe_id));

drop trigger if exists zz_journal on public.groupe_liens;
create trigger zz_journal after insert or update or delete on public.groupe_liens for each row execute function prive.journaliser();

-- Pour l'écran : le compte connecté peut-il gérer les liens de ce groupe ?
create or replace function public.groupe_liens_droit(p_groupe uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (select 1 from public.groupes g where g.id = p_groupe) and prive.gere_liens_groupe(p_groupe);
$$;
revoke all on function public.groupe_liens_droit(uuid) from public, anon;
grant execute on function public.groupe_liens_droit(uuid) to authenticated;

-- Les liens en service des groupes du compte connecté (les siens, ceux de ses enfants, ceux qu'il encadre)
create or replace function public.mes_liens_groupes()
returns table (id uuid, groupe_id uuid, groupe text, nom text, adresse text, pour text)
language sql stable security definer set search_path = '' as $$
  select l.id, g.id, g.nom, l.nom, l.adresse, l.pour
  from public.groupe_liens l join public.groupes g on g.id = l.groupe_id
  where l.actif and g.actif and auth.uid() is not null and (l.jeunes or not prive.compte_jeune(auth.uid()))
    and (l.groupe_id in (select prive.groupes_encadres())
         or (l.pour = 'membres' and l.groupe_id in (select prive.mes_groupes())))
  order by g.nom, l.created_at;
$$;
revoke all on function public.mes_liens_groupes() from public, anon;
grant execute on function public.mes_liens_groupes() to authenticated;
