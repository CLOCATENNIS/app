-- Se connecter « en tant que » (23/11/2026) : la direction sportive peut ouvrir n'importe quel compte de l'appli
-- pour voir et faire exactement ce que la personne voit et fait sur son téléphone (assistance, tests).
-- La connexion elle-même passe par la fonction Edge « connexion-comme » (vérifie le rôle direction et note chaque entrée au journal).

-- Recherche d'un compte par adresse mail ou par le nom d'un adhérent relié (direction uniquement)
create or replace function public.comptes_chercher(p_q text)
 returns table(user_id uuid, email text, noms text, roles text)
 language sql stable security definer set search_path to ''
as $$
  select c.user_id, c.email,
    coalesce((select string_agg(p.prenom || ' ' || coalesce(p.nom, ''), ', ' order by p.prenom) from public.personnes p
              where p.actif and (p.id = c.personne_id or (c.personne_id is null and p.foyer_id = c.foyer_id))), coalesce((select e.prenom || ' ' || coalesce(e.nom, '') from public.equipe e where e.user_id = c.user_id limit 1), c.prenom_declare || ' ' || c.nom_declare, '')) as noms,
    (select string_agg(distinct r.role, ', ') from public.responsabilites r where r.user_id = c.user_id) as roles
  from public.comptes c
  where prive.est_direction() and c.user_id is not null and c.user_id <> (select auth.uid()) and length(trim(p_q)) >= 2
    and (c.email ilike '%' || trim(p_q) || '%'
      or exists (select 1 from public.personnes p where (p.id = c.personne_id or p.foyer_id = c.foyer_id)
                 and (p.prenom || ' ' || coalesce(p.nom, '')) ilike '%' || trim(p_q) || '%')
      or exists (select 1 from public.equipe e where e.user_id = c.user_id and (coalesce(e.prenom, '') || ' ' || coalesce(e.nom, '') || ' ' || coalesce(e.nom_coach, '')) ilike '%' || trim(p_q) || '%'))
  order by c.email limit 12;
$$;
revoke all on function public.comptes_chercher(text) from public, anon;
grant execute on function public.comptes_chercher(text) to authenticated;


-- =====================================================================
-- 22/12/2026 : adhérents jamais connectés (demande de Dorian), comme sur Second Service.
--   membres_sans_compte(q)  : la recherche montre aussi les adhérents et membres de l'équipe sans compte (ni fiche, ni foyer) ;
--                             l'adresse mail n'est jamais renvoyée.
--   apercu_membre(personne) : « Voir son appli », les fiches que la personne verra à sa première connexion
--                             (mêmes règles que prive.personnes_du_compte). Aucune écriture, aucun compte créé.
-- =====================================================================
create or replace function public.membres_sans_compte(p_q text)
returns table(prenom text, nom text, fonctions text[], adresse boolean, personne_id uuid)
language sql stable security definer set search_path = '' as $$
  with q as (select '%' || trim(p_q) || '%' as motif where prive.est_direction() and length(trim(coalesce(p_q, ''))) >= 2),
  gens as (
    select p.prenom, p.nom, e.fonctions,
      exists (select 1 from public.acces_emails a where a.personne_id = p.id or a.foyer_id = p.foyer_id) as adresse, p.id as pid
    from q join public.personnes p on p.actif
    left join lateral (select x.fonctions, x.nom_coach, x.user_id from public.equipe x where x.personne_id = p.id and x.actif order by x.ordre limit 1) e on true
    where not exists (select 1 from public.comptes c where c.personne_id = p.id or c.foyer_id = p.foyer_id or c.user_id = e.user_id)
      and ((coalesce(p.prenom, '') || ' ' || coalesce(p.nom, '') || ' ' || coalesce(p.prenom, '') || ' ' || coalesce(e.nom_coach, '')) ilike q.motif
        or exists (select 1 from public.acces_emails a where (a.personne_id = p.id or a.foyer_id = p.foyer_id) and a.email ilike q.motif))
    union all
    select e.prenom, e.nom, e.fonctions, false, null::uuid
    from q join public.equipe e on e.actif and e.personne_id is null
    where not exists (select 1 from public.comptes c where c.user_id = e.user_id)
      and (coalesce(e.prenom, '') || ' ' || coalesce(e.nom, '') || ' ' || coalesce(e.prenom, '') || ' ' || coalesce(e.nom_coach, '')) ilike q.motif
  )
  select g.prenom, g.nom, g.fonctions, g.adresse, g.pid from gens g
  order by (g.fonctions is null), g.nom, g.prenom limit 21;
$$;
revoke all on function public.membres_sans_compte(text) from public, anon;
grant execute on function public.membres_sans_compte(text) to authenticated;

create or replace function public.apercu_membre(p_personne uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  p public.personnes;
  a record;
  cf uuid; -- foyer du futur compte
  cp uuid; -- fiche du futur compte (null : l'adresse ouvre tout le foyer)
  ids uuid[];
begin
  if (select auth.uid()) is null or not prive.est_direction() then raise exception 'Réservé à la direction sportive'; end if;
  select * into p from public.personnes where id = p_personne and actif;
  if p.id is null then raise exception 'Adhérent introuvable'; end if;
  if exists (select 1 from public.comptes c where c.personne_id = p.id or c.foyer_id = p.foyer_id) then
    raise exception 'Cette personne s''est déjà connectée : choisis son compte dans la recherche';
  end if;
  -- L'adresse avec laquelle elle se connectera : la sienne, sinon celle qui ouvre tout le foyer, sinon celle d'un parent
  select e.foyer_id, e.personne_id into a from public.acces_emails e
   where e.personne_id = p.id or e.foyer_id = p.foyer_id
   order by coalesce(e.personne_id = p.id, false) desc, (e.personne_id is null) desc, e.email limit 1;
  if not found then
    cf := p.foyer_id; cp := case when p.foyer_id is null then p.id end;
  elsif a.personne_id is null then
    cf := a.foyer_id;
  elsif a.personne_id = p.id or prive.mineur(p.date_naissance, p.annee_naissance, p.profil) then
    cf := a.foyer_id; cp := a.personne_id;
  else
    cf := p.foyer_id; cp := p.id;
  end if;
  select array_agg(x.id) into ids from public.personnes x
   where x.id = cp or (cf is not null and x.foyer_id = cf
     and not exists (select 1 from public.personnes t where t.id = cp and prive.mineur(t.date_naissance, t.annee_naissance, t.profil))
     and (prive.mineur(x.date_naissance, x.annee_naissance, x.profil)
          or (cp is null and not exists (select 1 from public.comptes c2 where c2.personne_id = x.id))));
  return jsonb_build_object('nom', trim(coalesce(p.prenom, '') || ' ' || coalesce(p.nom, '')), 'personnes', to_jsonb(coalesce(ids, '{}')),
    'personne_id', cp, 'foyer_id', cf, 'equipe', exists (select 1 from public.equipe e where e.personne_id = p.id and e.actif));
end $$;
revoke all on function public.apercu_membre(uuid) from public, anon;
grant execute on function public.apercu_membre(uuid) to authenticated;
