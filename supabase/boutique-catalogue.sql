-- Boutique des familles, lot 1 : catalogue et vitrine (validé par Dorian le 08/12/2026, 02h51)
-- Tout se règle dans Gestion › Services du club › Boutique et ardoise. Boutique FERMÉE au départ : seule la direction la voit dans l'appli.
-- Pas encore de panier (lot 2).

-- ---------- articles ----------
alter table public.boutique_articles
  add column if not exists description text check (length(description) <= 2000),
  add column if not exists images text[] not null default '{}',
  add column if not exists type text not null default 'produit' check (type in ('produit', 'personnalisable', 'service', 'pack', 'passerelle')),
  add column if not exists en_boutique boolean not null default false,
  add column if not exists stock_mode text not null default 'reel' check (stock_mode in ('reel', 'illimite', 'fabrication', 'fournisseur', 'precommande')),
  add column if not exists rupture text not null default 'bloquer' check (rupture in ('bloquer', 'alerte_retour', 'commander_quand_meme', 'masquer')),
  add column if not exists lien text check (length(lien) <= 300),
  add column if not exists bouton text check (length(bouton) <= 40);
update public.boutique_articles set stock_mode = 'illimite' where not suivi_stock and stock_mode = 'reel';

-- « stock compté » (ancien réglage) et mode de stock restent toujours d'accord
create or replace function prive.boutique_mode_stock() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if tg_op = 'INSERT' then
    if new.stock_mode <> 'reel' then new.suivi_stock := false; elsif not new.suivi_stock then new.stock_mode := 'illimite'; end if;
  elsif new.stock_mode is distinct from old.stock_mode then new.suivi_stock := new.stock_mode = 'reel';
  elsif new.suivi_stock is distinct from old.suivi_stock then new.stock_mode := case when new.suivi_stock then 'reel' else 'illimite' end;
  end if;
  return new;
end $$;
drop trigger if exists mode_stock on public.boutique_articles;
create trigger mode_stock before insert or update on public.boutique_articles for each row execute function prive.boutique_mode_stock();
update public.boutique_articles set stock_mode = 'fabrication', type = 'personnalisable' where code in ('carte', 'mot_coach', 'affiche_a4', 'affiche_a3');

-- ---------- choix d'un article (couleur, taille…), chacun avec son stock ----------
create table if not exists public.boutique_variantes (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.boutique_articles(id) on delete restrict,
  libelle text not null check (length(trim(libelle)) between 1 and 60),
  prix numeric check (prix >= 0), -- vide = prix de l'article
  stock integer not null default 0,
  alerte integer,
  actif boolean not null default true,
  ordre integer not null default 0,
  created_at timestamptz not null default now(),
  unique (article_id, libelle), unique (article_id, id)
);
alter table public.boutique_articles add column if not exists choix_nom text check (length(choix_nom) <= 30); -- « Couleur », « Taille »
alter table public.boutique_mouvements add column if not exists variante_id uuid;
alter table public.boutique_ventes add column if not exists variante_id uuid;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'boutique_mouvements_variante_fk') then
    alter table public.boutique_mouvements add constraint boutique_mouvements_variante_fk foreign key (article_id, variante_id) references public.boutique_variantes (article_id, id);
    alter table public.boutique_ventes add constraint boutique_ventes_variante_fk foreign key (variante_id) references public.boutique_variantes (id);
  end if;
end $$;

create or replace function prive.stock_mouvement() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    if old.variante_id is null then update public.boutique_articles set stock = stock - old.quantite where id = old.article_id;
    else update public.boutique_variantes set stock = stock - old.quantite where id = old.variante_id; end if;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    if new.variante_id is null then update public.boutique_articles set stock = stock + new.quantite where id = new.article_id;
    else update public.boutique_variantes set stock = stock + new.quantite where id = new.variante_id; end if;
  end if;
  return null;
end $$;
create or replace function prive.stock_vente() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then delete from public.boutique_mouvements where vente_id = old.id; end if;
  if tg_op in ('INSERT', 'UPDATE') and new.article_id is not null then
    insert into public.boutique_mouvements (article_id, variante_id, quantite, motif, vente_id, cree_par)
    values (new.article_id, new.variante_id, -new.quantite, 'vente', new.id, new.cree_par);
  end if;
  return null;
end $$;
drop trigger if exists stock_vente on public.boutique_ventes;
create trigger stock_vente after insert or delete or update of article_id, variante_id, quantite on public.boutique_ventes for each row execute function prive.stock_vente();

-- un article à choix ne bouge jamais sans préciser le choix
create or replace function prive.stock_choix() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.variante_id is null and exists (select 1 from public.boutique_variantes where article_id = new.article_id) then raise exception 'précise le choix (couleur, taille…)'; end if;
  return new;
end $$;
drop trigger if exists stock_choix on public.boutique_mouvements;
create trigger stock_choix before insert on public.boutique_mouvements for each row execute function prive.stock_choix();

-- premier choix créé : il reprend le stock et l'historique de l'article (rien n'est perdu)
create or replace function prive.variante_premiere() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if not exists (select 1 from public.boutique_variantes where article_id = new.article_id and id <> new.id) then
    update public.boutique_ventes set variante_id = new.id where article_id = new.article_id and variante_id is null;
    update public.boutique_mouvements set variante_id = new.id where article_id = new.article_id and variante_id is null;
  end if;
  return null;
end $$;
drop trigger if exists variante_premiere on public.boutique_variantes;
create trigger variante_premiere after insert on public.boutique_variantes for each row execute function prive.variante_premiere();

-- ---------- rayons (catégories, sous-catégories, collections) ----------
create table if not exists public.boutique_rayons (
  id uuid primary key default gen_random_uuid(),
  genre text not null default 'categorie' check (genre in ('categorie', 'collection')),
  parent_id uuid references public.boutique_rayons(id) on delete restrict check (parent_id is distinct from id),
  nom text not null check (length(trim(nom)) between 1 and 40),
  icone text not null default 'bag', ordre integer not null default 0, visible boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.boutique_article_rayons (
  article_id uuid not null references public.boutique_articles(id) on delete cascade,
  rayon_id uuid not null references public.boutique_rayons(id) on delete cascade,
  primary key (article_id, rayon_id)
);

-- ---------- réglages de la vitrine (une seule ligne) ----------
create table if not exists public.boutique_reglages (
  id boolean primary key default true check (id),
  ouverte boolean not null default false,
  accueil jsonb not null default '{}'::jsonb check (jsonb_typeof(accueil) = 'object'),
  page jsonb not null default '{}'::jsonb check (jsonb_typeof(page) = 'object'),
  maj_le timestamptz not null default now()
);
insert into public.boutique_reglages (id) values (true) on conflict do nothing;
create or replace function prive.boutique_ouverture() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.ouverte is distinct from old.ouverte and auth.uid() is not null and not prive.est_direction() then raise exception 'seule la direction ouvre ou ferme la boutique'; end if;
  new.maj_le := now(); return new;
end $$;
drop trigger if exists ouverture on public.boutique_reglages;
create trigger ouverture before update on public.boutique_reglages for each row execute function prive.boutique_ouverture();

-- ---------- droits : module « Boutique et ardoise » de Rôles et accès ----------
do $$ declare t text; begin
  foreach t in array array['boutique_variantes', 'boutique_rayons', 'boutique_article_rayons', 'boutique_reglages'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists gerer on public.%I', t);
    execute format('create policy gerer on public.%I for all to authenticated using (prive.a_acces((select auth.uid()), ''boutique'')) with check (prive.a_acces((select auth.uid()), ''boutique''))', t);
    execute format('drop trigger if exists zz_journal on public.%I', t);
    execute format('create trigger zz_journal after insert or update or delete on public.%I for each row execute function prive.journaliser()', t);
  end loop;
end $$;
revoke insert, delete on public.boutique_reglages from authenticated;

-- photos des articles et bannières : dossier public (donc sauvegardé chaque nuit), écriture réservée au module
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('boutique', 'boutique', true, 4194304, array['image/jpeg', 'image/png', 'image/webp']) on conflict (id) do nothing;
drop policy if exists boutique_deposer on storage.objects;
create policy boutique_deposer on storage.objects for insert to authenticated with check (bucket_id = 'boutique' and prive.a_acces((select auth.uid()), 'boutique'));
drop policy if exists boutique_lire on storage.objects;
create policy boutique_lire on storage.objects for select to authenticated using (bucket_id = 'boutique' and prive.a_acces((select auth.uid()), 'boutique'));
drop policy if exists boutique_effacer on storage.objects;
create policy boutique_effacer on storage.objects for delete to authenticated using (bucket_id = 'boutique' and prive.a_acces((select auth.uid()), 'boutique'));

-- ---------- ce que voient les familles ----------
create or replace function prive.boutique_etat(p_mode text, p_stock integer, p_seuil integer) returns jsonb
language sql immutable set search_path to '' as $$
  select case when p_mode = 'illimite' then '{"e":"libre"}'::jsonb
              when p_mode = 'precommande' then '{"e":"precommande"}'::jsonb
              when p_mode <> 'reel' then '{"e":"commande"}'::jsonb
              when p_stock <= 0 then '{"e":"epuise"}'::jsonb
              when p_stock <= p_seuil then jsonb_build_object('e', 'peu', 'n', p_stock) -- le nombre exact n'est donné que s'il en reste peu
              else '{"e":"stock"}'::jsonb end;
$$;
create or replace function public.boutique_catalogue() returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare r public.boutique_reglages; seuil integer; arts jsonb;
begin
  select * into r from public.boutique_reglages;
  if auth.uid() is null or not (prive.est_direction() or (r.ouverte and prive.est_adherent())) then return null; end if;
  seuil := case when r.page->>'seuil' ~ '^\d{1,3}$' then (r.page->>'seuil')::integer else 2 end;
  select coalesce(jsonb_agg(x.j order by x.ordre, x.nom), '[]'::jsonb) into arts from (
    select a.ordre, a.nom, jsonb_build_object('id', a.id, 'nom', a.nom, 'description', a.description, 'images', a.images, 'prix', a.prix, 'type', a.type, 'code', a.code,
        'lien', a.lien, 'bouton', a.bouton, 'choix_nom', a.choix_nom, 'etat', et.e, 'choix', coalesce(v.l, '[]'::jsonb),
        'promo', (select case when p.type = 'offerte' then p.seuil || ' acheté' || case when p.seuil > 1 then 's' else '' end || ' = 1 offert'
                              else '-' || trim(trailing '.' from to_char(p.valeur, 'FM990.##')) || ' % dès le ' || p.seuil || case when p.seuil = 1 then 'er' else 'e' end end
                    from prive.promo_article(a.id) p where p.id is not null),
        'rayons', (select coalesce(jsonb_agg(ar.rayon_id), '[]'::jsonb) from public.boutique_article_rayons ar join public.boutique_rayons y on y.id = ar.rayon_id and y.visible where ar.article_id = a.id)) j, a.rupture, et.e
      from public.boutique_articles a
      left join lateral (select jsonb_agg(jsonb_build_object('id', w.id, 'nom', w.libelle, 'prix', coalesce(w.prix, a.prix), 'etat', prive.boutique_etat(a.stock_mode, w.stock, seuil)) order by w.ordre, w.libelle) l,
                                sum(greatest(w.stock, 0))::integer s from public.boutique_variantes w where w.article_id = a.id and w.actif) v on true
      cross join lateral (select prive.boutique_etat(a.stock_mode, case when v.l is null then a.stock else v.s end, seuil) e) et
     where a.actif and a.en_boutique and (v.l is not null or not exists (select 1 from public.boutique_variantes w where w.article_id = a.id))
  ) x where not (x.rupture = 'masquer' and x.e->>'e' = 'epuise');
  return jsonb_build_object('ouverte', r.ouverte, 'accueil', r.accueil, 'page', r.page, 'articles', arts,
    'rayons', (select coalesce(jsonb_agg(jsonb_build_object('id', y.id, 'nom', y.nom, 'genre', y.genre, 'parent', y.parent_id, 'icone', y.icone) order by y.ordre, y.nom), '[]'::jsonb) from public.boutique_rayons y where y.visible));
end $$;
revoke all on function public.boutique_catalogue() from public, anon;
grant execute on function public.boutique_catalogue() to authenticated;

-- ---------- contenu de départ (tout se modifie ensuite dans la gestion) ----------
do $$ declare s uuid; b uuid; vb uuid; arena uuid; acc uuid; serv uuid; cord uuid; begin
  if exists (select 1 from public.boutique_rayons) then return; end if; -- déjà fait
  -- les deux surgrips deviennent un seul article avec choix de la couleur ; stock et historique conservés
  select id into s from public.boutique_articles where nom = 'Surgrip Tecnifibre noir';
  select id into b from public.boutique_articles where nom = 'Surgrip Tecnifibre blanc';
  if s is not null and b is not null then
    insert into public.boutique_variantes (article_id, libelle, alerte, ordre) select s, 'Noir', alerte, 1 from public.boutique_articles where id = s;
    insert into public.boutique_variantes (article_id, libelle, alerte, ordre) select s, 'Blanc', alerte, 2 from public.boutique_articles where id = b returning id into vb;
    update public.boutique_ventes set article_id = s, variante_id = vb where article_id = b;
    update public.boutique_mouvements set article_id = s, variante_id = vb where article_id = b;
    update public.boutique_articles set nom = 'Surgrip Tecnifibre', choix_nom = 'Couleur' where id = s;
    update public.boutique_articles set nom = 'Surgrip Tecnifibre blanc (ancien, regroupé)', actif = false, ordre = 900 where id = b;
  end if;
  insert into public.boutique_rayons (nom, icone, ordre) values ('CLOC''ARENA', 'trophy', 1) returning id into arena;
  insert into public.boutique_rayons (nom, icone, ordre) values ('Accessoires', 'bag', 2) returning id into acc;
  insert into public.boutique_rayons (nom, icone, ordre) values ('Services', 'racket', 3) returning id into serv;
  insert into public.boutique_articles (nom, prix, suivi_stock, type, lien, bouton, description, ordre)
    values ('Faire corder sa raquette', 0, false, 'passerelle', '#/cordage', 'Déposer ma raquette', 'Dépôt dans l''appli, règlement en espèces à Skander.', 200) returning id into cord;
  update public.boutique_articles set en_boutique = true where actif and (code in ('carte', 'affiche_a4', 'affiche_a3') or id = cord or (code is null and stock_mode = 'reel'));
  insert into public.boutique_article_rayons (article_id, rayon_id)
    select id, case when code is not null then arena when id = cord then serv else acc end from public.boutique_articles where en_boutique;
  update public.boutique_reglages set
    accueil = jsonb_build_object('format', 'banniere', 'titre', 'La boutique du club', 'texte', 'Cartes, cadres et accessoires', 'bouton', 'Voir la boutique', 'lien', '#/boutique', 'image', null,
      'articles', (select coalesce(jsonb_agg(id order by ordre), '[]') from public.boutique_articles where code in ('carte', 'affiche_a4') or id = s), 'rayons', jsonb_build_array(arena, acc, serv)),
    page = jsonb_build_object('titre', 'Boutique', 'retrait', 'À récupérer au club house : mercredi et samedi, 9h30-12h et 14h-16h30.', 'paiement', 'Paiement en ligne ou au club.', 'seuil', 2, 'sections', '[]'::jsonb);
end $$;
