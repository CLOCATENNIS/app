-- Fin d'édition CLOC'ARENA Tweener (décisions de Dorian du 29/12/2026) : clôturer, archiver, repartir à zéro.
-- - C'est la direction sportive qui clôture, quand elle le veut : tout de suite, ou à une date et une heure choisies à l'avance.
--   Rien ne se clôture tout seul si personne ne l'a demandé.
-- - Rien n'est effacé. Une édition = une période : matchs, participations et points restent à leur place, et c'est leur date
--   qui dit à quelle édition ils appartiennent. Le classement en cours ne compte que ce qui suit la dernière clôture.
-- - Pendant 7 jours après la clôture, on peut rouvrir l'édition, et un match oublié (daté d'avant la clôture) compte encore dedans.
--   Ensuite son classement est figé dans arena_editions_classement.
-- - Numéros : Édition 1, 2, 3… et on repart à 1 à chaque saison (du 1er septembre au 31 août).
-- Même fonctionnement que dans Second Service (migration arena_editions), sans la partie multi-clubs.
-- Peut être relancé sans risque.

create table if not exists public.arena_editions (
  id uuid primary key default gen_random_uuid(),
  circuit text not null default 'tweener' check (circuit in ('tweener', 'masters')),
  etat text not null check (etat in ('programmee', 'close')),
  libelle text not null,                 -- « Édition 1 · 2026-2027 », lu aussi par l'historique
  fin_prevue timestamptz,                -- fin programmée : date et heure choisies à l'avance
  rappel_7_le timestamptz,               -- rappels à la direction, envoyés une seule fois
  rappel_1_le timestamptz,
  saison text,
  numero integer check (numero >= 1),
  debut date,                            -- premier jour avec un résultat
  fin date,                              -- dernier jour compté dans l'édition
  automatique boolean not null default false,
  cloturee_le timestamptz,
  cloturee_par uuid,
  definitive_le timestamptz,             -- jusque-là : on peut rouvrir, et le classement suit encore les corrections
  figee boolean not null default false,
  constraint arena_editions_forme check (
    (etat = 'programmee' and fin_prevue is not null and fin is null)
    or (etat = 'close' and fin is not null and debut is not null and debut <= fin and numero is not null and saison is not null
        and cloturee_le is not null and definitive_le is not null))
);
create unique index if not exists arena_editions_une_programmee on public.arena_editions (circuit) where etat = 'programmee';
create unique index if not exists arena_editions_numero on public.arena_editions (circuit, saison, numero) where etat = 'close';
create unique index if not exists arena_editions_fin on public.arena_editions (circuit, fin) where etat = 'close';

-- Classement archivé. Le nom n'est pas recopié : il est lu dans la fiche, et la ligne part avec elle si la fiche est supprimée.
create table if not exists public.arena_editions_classement (
  edition_id uuid not null references public.arena_editions(id) on delete cascade,
  personne_id uuid not null references public.personnes(id) on delete cascade,
  niveau text,
  sexe text,
  points numeric not null default 0,
  participations integer not null default 0,
  matchs integer not null default 0,
  victoires integer not null default 0,
  rang_general integer not null,
  rang_niveau integer,
  rang_sexe integer,
  primary key (edition_id, personne_id)
);
create index if not exists arena_editions_classement_personne on public.arena_editions_classement (personne_id);

-- Les écrans passent par les fonctions, rien ne s'écrit directement
alter table public.arena_editions enable row level security;
alter table public.arena_editions_classement enable row level security;
drop policy if exists arena_editions_lire on public.arena_editions;
create policy arena_editions_lire on public.arena_editions for select to authenticated using (prive.est_direction());
drop policy if exists arena_editions_classement_lire on public.arena_editions_classement;
create policy arena_editions_classement_lire on public.arena_editions_classement for select to authenticated using (prive.est_direction());
revoke all on public.arena_editions, public.arena_editions_classement from anon, authenticated;
grant select on public.arena_editions, public.arena_editions_classement to authenticated;

-- Historique : clôture, réouverture, programmation (pas les rappels ni le gel)
drop trigger if exists zz_journal on public.arena_editions;
create trigger zz_journal after insert or delete on public.arena_editions for each row execute function prive.journaliser();
drop trigger if exists zz_journal_prevue on public.arena_editions;
create trigger zz_journal_prevue after update of fin_prevue on public.arena_editions for each row execute function prive.journaliser();

-- ---------- Repères de date ----------
-- Premier jour de l'édition : en cours (sans date), ou celle qui contient le jour demandé. « -infinity » : jamais clôturée.
create or replace function prive.arena_edition_debut(c text, j date default null) returns date
language sql stable security definer set search_path = '' as $$
  select coalesce((select max(e.fin) + 1 from public.arena_editions e
                    where e.circuit = c and e.etat = 'close' and (j is null or e.fin < j)), '-infinity'::date);
$$;
-- Dernier jour de l'édition qui contient ce jour ; vide si c'est l'édition en cours
create or replace function prive.arena_edition_fin(c text, j date) returns date
language sql stable security definer set search_path = '' as $$
  select min(e.fin) from public.arena_editions e where e.circuit = c and e.etat = 'close' and e.fin >= j;
$$;
-- Jour auquel se lit la carte d'un joueur : aujourd'hui, ou la fin de la dernière édition qu'il a jouée
-- (sa carte ne redevient pas vide au lendemain d'une clôture : elle change à son premier résultat de la nouvelle édition)
create or replace function prive.arena_carte_jour(p uuid) returns date
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select prive.arena_edition_fin('tweener', max(h.jour)) from public.arena_tweener_hist h where h.personne_id = p),
    (now() at time zone 'Europe/Paris')::date);
$$;
create or replace function prive.arena_saison(j date) returns text
language sql immutable set search_path = '' as $$
  select a || '-' || (a + 1) from (select extract(year from j)::int - case when extract(month from j) < 9 then 1 else 0 end as a) x;
$$;
-- Une fin à 00 h 00 compte jusqu'à la veille ; à toute autre heure, le jour même est compté
create or replace function prive.arena_dernier_jour(t timestamptz) returns date
language sql immutable set search_path = '' as $$
  select ((t - interval '1 second') at time zone 'Europe/Paris')::date;
$$;
create or replace function prive.arena_jours_joues() returns table (jour date)
language sql stable security definer set search_path = '' as $$
  select (a.date_points at time zone 'Europe/Paris')::date from public.arena_points a where a.circuit = 'tweener'
  union select a.date_participation from public.arena_participations a where a.circuit = 'tweener'
  union select m.date_match from public.arena_matchs m where m.circuit = 'tweener' and m.statut = 'valide';
$$;

-- Classement calculé en direct pour l'édition qui se termine ce jour-là
create or replace function prive.arena_edition_calcul(p_fin date)
returns table (personne_id uuid, niveau text, sexe text, points numeric, participations integer, matchs integer, victoires integer, rang_general integer, rang_niveau integer, rang_sexe integer)
language sql stable security definer set search_path = '' as $$
  select r.personne_id, r.niveau, r.sexe, r.points,
         (select count(*)::int from public.arena_participations a where a.personne_id = r.personne_id and a.circuit = 'tweener'
            and a.date_participation <= p_fin and a.date_participation >= (select prive.arena_edition_debut('tweener', p_fin))),
         r.matchs, r.victoires, r.rang_general, r.rang_niveau, r.rang_sexe
  from public.arena_tweener_rangs(p_fin) r;
$$;
-- Archive : le classement figé, ou le calcul en direct tant que l'édition peut encore bouger
create or replace function prive.arena_edition_archive(p_id uuid)
returns table (personne_id uuid, niveau text, sexe text, points numeric, participations integer, matchs integer, victoires integer, rang_general integer, rang_niveau integer, rang_sexe integer)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare e public.arena_editions;
begin
  select * into e from public.arena_editions x where x.id = p_id and x.etat = 'close';
  if e.id is null then return; end if;
  if e.figee then
    return query select c.personne_id, c.niveau, c.sexe, c.points, c.participations, c.matchs, c.victoires, c.rang_general, c.rang_niveau, c.rang_sexe
      from public.arena_editions_classement c where c.edition_id = p_id;
  else
    return query select * from prive.arena_edition_calcul(e.fin);
  end if;
end $$;
create or replace function prive.arena_edition_figer(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare d date;
begin
  select e.fin into d from public.arena_editions e where e.id = p_id and e.etat = 'close' and not e.figee;
  if d is null then return; end if;
  delete from public.arena_editions_classement c where c.edition_id = p_id;
  insert into public.arena_editions_classement (edition_id, personne_id, niveau, sexe, points, participations, matchs, victoires, rang_general, rang_niveau, rang_sexe)
    select p_id, x.personne_id, x.niveau, x.sexe, x.points, x.participations, x.matchs, x.victoires, x.rang_general, x.rang_niveau, x.rang_sexe
    from prive.arena_edition_calcul(d) x;
  update public.arena_editions set figee = true where id = p_id;
end $$;

-- Éditions terminées d'un joueur, pour sa fiche (points et rangs, comme le classement que tout adhérent voit déjà)
create or replace function prive.arena_editions_de(p uuid, c text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'libelle', e.libelle, 'fin', e.fin, 'points', a.points, 'matchs', a.matchs,
           'victoires', a.victoires, 'participations', a.participations, 'rang', a.rang_general, 'rang_niveau', a.rang_niveau, 'niveau', a.niveau) order by e.fin desc), '[]'::jsonb)
  from public.arena_editions e cross join lateral prive.arena_edition_archive(e.id) a
  where c = 'tweener' and e.circuit = c and e.etat = 'close' and a.personne_id = p;
$$;

-- ---------- Fonctions existantes, limitées à l'édition ----------
-- Chaque fonction est reprise telle qu'elle est en base, avec seulement les bouts de texte ci-dessous changés.
-- Si un bout ne s'y trouve pas exactement le nombre de fois prévu, la migration s'arrête et rien n'est appliqué.
create or replace function pg_temp.limiter(f text, bouts text[]) returns void language plpgsql as $limiter$
declare d text := pg_get_functiondef(f::regprocedure); i integer; n integer;
begin
  for i in 1 .. array_length(bouts, 1) loop
    n := (length(d) - length(replace(d, bouts[i][1], ''))) / length(bouts[i][1]);
    if n <> bouts[i][3]::integer then raise exception 'Fonction % : « % » trouvé % fois', f, bouts[i][1], n; end if;
    d := replace(d, bouts[i][1], bouts[i][2]);
  end loop;
  execute d;
end $limiter$;

-- Déjà fait (script relancé) : on ne touche à rien
do $deja$
begin
  if to_regprocedure('prive.arena_tweener_palier_calc(uuid, date)') is not null then return; end if;
  perform pg_temp.limiter('public.arena_classement_circuit(text)', array[
  [$r$from public.arena_points where circuit = p_circuit group$r$, $r$from public.arena_points where circuit = p_circuit
                 and (date_points at time zone 'Europe/Paris')::date >= (select prive.arena_edition_debut(p_circuit)) group$r$, '1'],
  [$r$from public.arena_participations where circuit = p_circuit group$r$, $r$from public.arena_participations where circuit = p_circuit
                 and date_participation >= (select prive.arena_edition_debut(p_circuit)) group$r$, '1'],
  [$r$m.statut = 'valide' and m.circuit = p_circuit$r$, $r$m.statut = 'valide' and m.circuit = p_circuit
                 and m.date_match >= (select prive.arena_edition_debut(p_circuit))$r$, '1']]);
  perform pg_temp.limiter('public.arena_classement_v2()', array[
  [$r$from public.arena_points where circuit = 'tweener' group$r$, $r$from public.arena_points where circuit = 'tweener'
                 and (date_points at time zone 'Europe/Paris')::date >= (select prive.arena_edition_debut('tweener')) group$r$, '1'],
  [$r$from public.arena_participations where circuit = 'tweener' group$r$, $r$from public.arena_participations where circuit = 'tweener'
                 and date_participation >= (select prive.arena_edition_debut('tweener')) group$r$, '1'],
  [$r$m.statut = 'valide' and m.circuit = 'tweener'$r$, $r$m.statut = 'valide' and m.circuit = 'tweener'
                 and m.date_match >= (select prive.arena_edition_debut('tweener'))$r$, '1']]);
  perform pg_temp.limiter('public.arena_tweener_rangs(date)', array[
  [$r$(a.date_points at time zone 'Europe/Paris')::date <= p_jour$r$, $r$(a.date_points at time zone 'Europe/Paris')::date <= p_jour
      and (a.date_points at time zone 'Europe/Paris')::date >= (select prive.arena_edition_debut('tweener', p_jour))$r$, '1'],
  [$r$a.date_participation <= p_jour$r$, $r$a.date_participation <= p_jour and a.date_participation >= (select prive.arena_edition_debut('tweener', p_jour))$r$, '1'],
  [$r$m.date_match <= p_jour$r$, $r$m.date_match <= p_jour
      and m.date_match >= (select prive.arena_edition_debut('tweener', p_jour))$r$, '1']]);
  perform pg_temp.limiter('prive.arena_tweener_stats_carte(uuid, date)', array[
  [$r$h record; pire int;$r$, $r$deb date := prive.arena_edition_debut('tweener', d); -- premier jour de l'édition de cette date
  h record; pire int;$r$, '1'],
  [$r$a.personne_id = p and a.jour <= d and a.matchs$r$, $r$a.personne_id = p and a.jour <= d and a.jour >= deb and a.matchs$r$, '1'],
  [$r$a.personne_id = p and a.jour < date_trunc('month', d)::date$r$, $r$a.personne_id = p and a.jour >= deb and a.jour < date_trunc('month', d)::date$r$, '1'],
  [$r$a.jour >= date_trunc('month', d)::date and a.jour <= d$r$, $r$a.jour >= greatest(deb, date_trunc('month', d)::date) and a.jour <= d$r$, '1'],
  [$r$mt.date_match <= d$r$, $r$mt.date_match <= d and mt.date_match >= deb$r$, '1'],
  [$r$(a.date_points at time zone 'Europe/Paris')::date <= d$r$, $r$(a.date_points at time zone 'Europe/Paris')::date <= d and (a.date_points at time zone 'Europe/Paris')::date >= deb$r$, '1'],
  [$r$a.date_participation <= d$r$, $r$a.date_participation <= d and a.date_participation >= deb$r$, '2']]);
  perform pg_temp.limiter('prive.arena_tweener_palier_calc(uuid)', array[
  [$r$(p uuid)$r$, $r$(p uuid, p_jour date)$r$, '1'],
  [$r$  aujourdhui date := (now() at time zone 'Europe/Paris')::date;
$r$, $r$  deb date := prive.arena_edition_debut('tweener', p_jour);
$r$, '1'],
  [$r$h.personne_id = p and h.matchs >= 1$r$, $r$h.personne_id = p and h.matchs >= 1 and h.jour >= deb and h.jour <= p_jour$r$, '1'],
  [$r$prive.arena_tweener_stats_carte(p, aujourdhui)$r$, $r$prive.arena_tweener_stats_carte(p, p_jour)$r$, '1'],
  [$r$    'evenements', coalesce($r$, $r$    'meilleur_niveau', (select jsonb_build_object('rang', h.rang_niveau, 'jour', h.jour) from public.arena_tweener_hist h
                          where h.personne_id = p and h.rang_niveau is not null and h.matchs >= 1 and h.jour >= deb and h.jour <= p_jour order by h.rang_niveau, h.jour desc limit 1),
    'evenements', coalesce($r$, '1']]);
  perform pg_temp.limiter('public.arena_cartes_joueur(uuid)', array[
  [$r$where h.personne_id = p and h.rang_niveau is not null and h.matchs >= 1 order$r$, $r$where h.personne_id = p and h.rang_niveau is not null and h.matchs >= 1
                            and h.jour <= jc and h.jour >= prive.arena_edition_debut('tweener', jc) order$r$, '1'],
  [$r$declare pe public.personnes;$r$, $r$declare pe public.personnes; jc date := prive.arena_carte_jour(p);$r$, '1']]);
  perform pg_temp.limiter('prive.arena_pochettes_de(uuid, uuid)', array[
  [$r$declare c jsonb; pal text;$r$, $r$declare c jsonb; pal text; deb date := prive.arena_edition_debut('tweener', prive.arena_carte_jour(p));$r$, '1'],
  [$r$o.ouverte_par = uid and o.cle like 'palier:%'$r$, $r$o.ouverte_par = uid and o.cle like 'palier:%'
                   and (o.ouverte_le at time zone 'Europe/Paris')::date >= deb -- nouvelle édition = nouvelle carte à ouvrir$r$, '1']]);
  perform pg_temp.limiter('public.arena_pochette_ouvrir(uuid, text)', array[
  [$r$values (p, p_cle, auth.uid()) on conflict do nothing;$r$, $r$values (p, p_cle, auth.uid())
    on conflict (personne_id, ouverte_par, cle) do update set ouverte_le = now();$r$, '1']]);
  perform pg_temp.limiter('public.arena_tweener_carte(uuid)', array[
  [$r$aujourdhui date := (now() at time zone 'Europe/Paris')::date;$r$, $r$aujourdhui date := prive.arena_carte_jour(p); -- aujourd'hui, ou la fin de la dernière édition jouée
  deb date := prive.arena_edition_debut('tweener', aujourdhui);$r$, '1'],
  [$r$where h.personne_id = p order by h.rang_general$r$, $r$where h.personne_id = p and h.jour between deb and aujourdhui order by h.rang_general$r$, '1'],
  [$r$where h.personne_id = p and h.rang_niveau is not null order$r$, $r$where h.personne_id = p and h.jour between deb and aujourdhui and h.rang_niveau is not null order$r$, '1'],
  [$r$where h.personne_id = p and h.rang_sexe is not null order$r$, $r$where h.personne_id = p and h.jour between deb and aujourdhui and h.rang_sexe is not null order$r$, '1']]);
  perform pg_temp.limiter('public.arena_tweener_parcours(uuid)', array[
  [$r$serie jsonb; meilleure_serie int; journee jsonb;$r$, $r$jc date := prive.arena_carte_jour(p); deb date := prive.arena_edition_debut('tweener', jc);
  serie jsonb; meilleure_serie int; journee jsonb;$r$, '1'],
  [$r$from public.arena_tweener_hist h where h.personne_id = p;$r$, $r$from public.arena_tweener_hist h where h.personne_id = p and h.jour between deb and jc;$r$, '1'],
  [$r$mt.statut = 'valide' and mt.circuit = 'tweener'$r$, $r$mt.statut = 'valide' and mt.circuit = 'tweener' and mt.date_match between deb and jc$r$, '1'],
  [$r$from public.arena_points a where a.personne_id = p and a.circuit = 'tweener'$r$, $r$from public.arena_points a where a.personne_id = p and a.circuit = 'tweener'
        and (a.date_points at time zone 'Europe/Paris')::date between deb and jc$r$, '1'],
  [$r$from public.arena_participations a where a.personne_id = p and a.circuit = 'tweener'$r$, $r$from public.arena_participations a where a.personne_id = p and a.circuit = 'tweener' and a.date_participation between deb and jc$r$, '1']]);
  perform pg_temp.limiter('prive.arena_stats(uuid, text)', array[
  [$r$select sum(points) from public.arena_points where personne_id = p and circuit = c)$r$, $r$select sum(points) from public.arena_points where personne_id = p and circuit = c
                          and (date_points at time zone 'Europe/Paris')::date >= (select prive.arena_edition_debut(c)))$r$, '1'],
  [$r$from public.arena_participations where personne_id = p and circuit = c)$r$, $r$from public.arena_participations where personne_id = p and circuit = c and date_participation >= (select prive.arena_edition_debut(c)))$r$, '1'],
  [$r$from public.arena_points where circuit = c group by personne_id$r$, $r$from public.arena_points where circuit = c
                and (date_points at time zone 'Europe/Paris')::date >= (select prive.arena_edition_debut(c)) group by personne_id$r$, '1'],
  [$r$am.statut = 'valide' and am.circuit = c)$r$, $r$am.statut = 'valide' and am.circuit = c and am.date_match >= (select prive.arena_edition_debut(c)))$r$, '1'],
  [$r$where personne_id = p and circuit = c group by 1$r$, $r$where personne_id = p and circuit = c
            and (date_points at time zone 'Europe/Paris')::date >= (select prive.arena_edition_debut(c)) group by 1$r$, '1'],
  [$r$u), '[]'::jsonb)
  );$r$, $r$u), '[]'::jsonb),
    'editions', prive.arena_editions_de(p, c)
  );$r$, '1']]);
end $deja$;

-- Carte d'un joueur : édition en cours, ou dernière édition jouée (voir prive.arena_carte_jour)
create or replace function prive.arena_tweener_palier_calc(p uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select prive.arena_tweener_palier_calc(p, prive.arena_carte_jour(p));
$$;
-- p_jour : jour d'une commande. Une carte commandée avant la clôture garde les résultats de son édition.
drop function if exists public.arena_tweener_palier(uuid);
create or replace function public.arena_tweener_palier(p uuid, p_jour date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (prive.est_staff() or prive.a_acces(auth.uid(), 'cmd_preparer')) then raise exception 'acces refuse'; end if;
  return prive.arena_tweener_palier_calc(p, coalesce(prive.arena_edition_fin('tweener', p_jour), prive.arena_carte_jour(p)));
end $$;

-- ---------- Clôture ----------
-- Bilan de l'édition en cours, arrêtée à un jour donné. Sert à l'aperçu et à la clôture.
create or replace function prive.arena_edition_bilan(p_dernier date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare deb date := prive.arena_edition_debut('tweener'); premier date; sai text; num int; suite text;
begin
  select min(j.jour) into premier from prive.arena_jours_joues() j where j.jour >= deb and j.jour <= p_dernier;
  if premier is null then return null; end if;
  sai := prive.arena_saison(premier);
  num := 1 + coalesce((select max(e.numero) from public.arena_editions e where e.circuit = 'tweener' and e.etat = 'close' and e.saison = sai), 0);
  suite := prive.arena_saison(p_dernier + 1);
  return jsonb_build_object(
    'numero', num, 'saison', sai, 'libelle', 'Édition ' || num || ' · ' || sai, 'debut', premier, 'dernier_jour', p_dernier,
    'joueurs', (select count(*) from prive.arena_edition_calcul(p_dernier)),
    'matchs', (select count(*) from public.arena_matchs m where m.circuit = 'tweener' and m.statut = 'valide' and m.date_match between deb and p_dernier),
    'participations', (select count(*) from public.arena_participations a where a.circuit = 'tweener' and a.date_participation between deb and p_dernier),
    'suivants', (select count(*) from public.arena_matchs m where m.circuit = 'tweener' and m.statut = 'valide' and m.date_match > p_dernier),
    'a_valider', (select count(*) from public.arena_matchs m where m.circuit = 'tweener' and m.statut = 'propose' and m.date_match between deb and p_dernier),
    'suivante', 'Édition ' || case when suite = sai then num + 1 else 1 end || ' · ' || suite,
    'premiers', (select coalesce(jsonb_agg(jsonb_build_object('personne_id', c.personne_id, 'joueur', p.prenom || ' ' || left(coalesce(p.nom, ''), 1) || '.', 'niveau', c.niveau,
                   'sexe', c.sexe, 'points', c.points, 'rang', c.rang_general, 'rang_sexe', c.rang_sexe) order by c.rang_general), '[]'::jsonb)
                 from prive.arena_edition_calcul(p_dernier) c join public.personnes p on p.id = c.personne_id
                 where c.rang_general <= 3 or c.rang_sexe = 1));
end $$;

create or replace function prive.arena_edition_clore(p_dernier date, p_auto boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare b jsonb; nid uuid; deb date;
begin
  perform pg_advisory_xact_lock(hashtext('arena_editions'));
  deb := prive.arena_edition_debut('tweener');
  if p_dernier is null or p_dernier > (now() at time zone 'Europe/Paris')::date then
    raise exception 'Le dernier jour de l''édition ne peut pas être dans le futur' using errcode = '22023';
  end if;
  if p_dernier < deb then
    raise exception 'Ce jour fait déjà partie de l''édition précédente' using errcode = '22023';
  end if;
  b := prive.arena_edition_bilan(p_dernier);
  if b is null then raise exception 'Aucun résultat dans cette édition : il n''y a rien à clôturer' using errcode = '22023'; end if;
  delete from public.arena_editions e where e.circuit = 'tweener' and e.etat = 'programmee';
  insert into public.arena_editions (circuit, etat, libelle, saison, numero, debut, fin, automatique, cloturee_le, cloturee_par, definitive_le)
  values ('tweener', 'close', b->>'libelle', b->>'saison', (b->>'numero')::int, (b->>'debut')::date, p_dernier, p_auto, now(), auth.uid(), now() + interval '7 days')
  returning id into nid;
  -- Rangs de chaque journée : ceux des jours d'après repartent de zéro
  if exists (select 1 from public.arena_tweener_hist h where h.jour > p_dernier) then perform public.arena_tweener_hist_maj(true); end if;
  -- Nouveaux n°1 : on ne prévient pas l'ancien premier qu'il a « perdu » sa place
  delete from prive.arena_tetes t where t.cle like 'tweener:%';
  return nid;
end $$;

-- Aperçu (p_appliquer = false, rien n'est changé) puis clôture. Sans date : le dernier jour joué ou la veille.
create or replace function public.arena_edition_cloturer(p_dernier date default null, p_appliquer boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare auj date := (now() at time zone 'Europe/Paris')::date; d date; b jsonb; nid uuid;
begin
  if not prive.est_direction() then raise exception 'Réservé à la direction sportive' using errcode = '42501'; end if;
  d := coalesce(p_dernier, case when exists (select 1 from prive.arena_jours_joues() j where j.jour = auj) then auj else auj - 1 end);
  if p_appliquer then
    b := prive.arena_edition_bilan(d);
    nid := prive.arena_edition_clore(d, false);
    return b || jsonb_build_object('applique', true, 'id', nid);
  end if;
  if d > auj then raise exception 'Le dernier jour de l''édition ne peut pas être dans le futur' using errcode = '22023'; end if;
  if d < prive.arena_edition_debut('tweener') then raise exception 'Ce jour fait déjà partie de l''édition précédente' using errcode = '22023'; end if;
  b := prive.arena_edition_bilan(d);
  if b is null then raise exception 'Aucun résultat dans cette édition : il n''y a rien à clôturer' using errcode = '22023'; end if;
  return b || jsonb_build_object('applique', false);
end $$;

-- Programmer la fin à l'avance (date et heure), la changer, ou l'enlever (sans date)
create or replace function public.arena_edition_programmer(p_le timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not prive.est_direction() then raise exception 'Réservé à la direction sportive' using errcode = '42501'; end if;
  if p_le is null then
    delete from public.arena_editions e where e.circuit = 'tweener' and e.etat = 'programmee';
    return null;
  end if;
  if p_le <= now() then raise exception 'Choisis une date et une heure à venir' using errcode = '22023'; end if;
  if p_le > now() + interval '18 months' then raise exception 'Choisis une date dans les 18 mois' using errcode = '22023'; end if;
  insert into public.arena_editions as e (circuit, etat, libelle, fin_prevue, rappel_7_le, rappel_1_le)
  values ('tweener', 'programmee', 'Fin d''édition programmée', p_le,
          case when p_le < now() + interval '7 days' then now() end, case when p_le < now() + interval '1 day' then now() end)
  on conflict (circuit) where etat = 'programmee'
  do update set fin_prevue = excluded.fin_prevue, rappel_7_le = excluded.rappel_7_le, rappel_1_le = excluded.rappel_1_le;
  return jsonb_build_object('le', p_le, 'dernier_jour', prive.arena_dernier_jour(p_le));
end $$;

-- Rouvrir la dernière édition clôturée, dans les 7 jours : les points s'additionnent à nouveau comme avant
create or replace function public.arena_edition_rouvrir(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.arena_editions;
begin
  if not prive.est_direction() then raise exception 'Réservé à la direction sportive' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('arena_editions'));
  select * into e from public.arena_editions x where x.id = p_id and x.etat = 'close';
  if e.id is null then raise exception 'Édition introuvable' using errcode = '22023'; end if;
  if exists (select 1 from public.arena_editions x where x.circuit = e.circuit and x.etat = 'close' and x.fin > e.fin) then
    raise exception 'Seule la dernière édition clôturée peut être rouverte' using errcode = '22023';
  end if;
  if e.figee or e.definitive_le <= now() then raise exception 'Cette édition est clôturée depuis plus de 7 jours : elle ne peut plus être rouverte' using errcode = '22023'; end if;
  delete from public.arena_editions x where x.id = p_id;
  if exists (select 1 from public.arena_tweener_hist h where h.jour > e.fin) then perform public.arena_tweener_hist_maj(true); end if;
  delete from prive.arena_tetes t where t.cle like 'tweener:%';
end $$;

-- ---------- Lecture ----------
-- Pour l'appli et la gestion : édition en cours, fin programmée, éditions terminées
create or replace function public.arena_edition_etat() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare deb date := prive.arena_edition_debut('tweener'); auj date := (now() at time zone 'Europe/Paris')::date; premier date; sai text; num int; dir boolean := prive.est_direction();
begin
  if not prive.est_adherent() then return null; end if;
  select min(j.jour) into premier from prive.arena_jours_joues() j where j.jour >= deb;
  sai := prive.arena_saison(coalesce(premier, greatest(deb, auj)));
  num := 1 + coalesce((select max(e.numero) from public.arena_editions e where e.circuit = 'tweener' and e.etat = 'close' and e.saison = sai), 0);
  return jsonb_build_object(
    'numero', num, 'saison', sai, 'libelle', 'Édition ' || num || ' · ' || sai, 'debut', premier, 'ouverte_le', case when isfinite(deb) then deb end,
    'prevue', (select jsonb_build_object('le', e.fin_prevue, 'dernier_jour', prive.arena_dernier_jour(e.fin_prevue))
                 from public.arena_editions e where e.circuit = 'tweener' and e.etat = 'programmee'),
    'passees', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'numero', e.numero, 'saison', e.saison, 'libelle', e.libelle, 'debut', e.debut, 'fin', e.fin)
                 || case when dir then jsonb_build_object('cloturee_le', e.cloturee_le, 'automatique', e.automatique,
                      'rouvrir_jusqu', case when not e.figee and e.definitive_le > now() and e.fin = deb - 1 then e.definitive_le end) else '{}'::jsonb end
                 order by e.fin desc) from public.arena_editions e where e.circuit = 'tweener' and e.etat = 'close'), '[]'::jsonb),
    'gestion', case when dir then jsonb_build_object(
      'joueurs', (select count(*) from public.arena_classement_v2()),
      'matchs', (select count(*) from public.arena_matchs m where m.circuit = 'tweener' and m.statut = 'valide' and m.date_match >= deb),
      'participations', (select count(*) from public.arena_participations a where a.circuit = 'tweener' and a.date_participation >= deb),
      -- Résultats d'une saison passée encore comptés dans l'édition en cours
      'saison_passee', premier is not null and prive.arena_saison(premier) <> prive.arena_saison(auj)) end);
end $$;

-- Classement d'une édition terminée : mêmes colonnes et même ordre que arena_classement_v2 (en cours si p_id est vide)
create or replace function public.arena_edition_classement(p_id uuid default null)
returns table (personne_id uuid, joueur text, sexe text, niveau text, points numeric, participations integer, matchs integer, victoires integer)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not prive.est_adherent() then return; end if;
  if p_id is null then return query select * from public.arena_classement_v2(); return; end if;
  return query select a.personne_id, p.prenom || ' ' || left(coalesce(p.nom, ''), 1) || '.', a.sexe, a.niveau, a.points, a.participations, a.matchs, a.victoires
    from prive.arena_edition_archive(p_id) a join public.personnes p on p.id = a.personne_id and not p.demo order by a.rang_general;
end $$;

-- ---------- Automatique : fins programmées, rappels à la direction, gel après 7 jours ----------
create or replace function prive.arena_editions_maj() returns integer
language plpgsql security definer set search_path = '' as $$
declare e public.arena_editions; n integer := 0; d date; nid uuid; quand text; err text; lien text := '/app/gestion/#/arena/edition';
begin
  for e in select * from public.arena_editions x where x.circuit = 'tweener' and x.etat = 'programmee' loop
    d := prive.arena_dernier_jour(e.fin_prevue);
    quand := to_char(e.fin_prevue at time zone 'Europe/Paris', 'DD/MM/YYYY à HH24"h"MI');
    if e.fin_prevue <= now() then
      begin
        nid := prive.arena_edition_clore(d, true);
        perform public.notif_ajouter(prive.direction_comptes(), '🏁 Édition clôturée',
          (select x.libelle from public.arena_editions x where x.id = nid) || ' est terminée et archivée. Une erreur ? Tu peux la rouvrir pendant 7 jours.', lien, 'edition-close:' || nid);
      exception when others then
        -- Rien à clôturer : on enlève la programmation et on le dit, plutôt que de réessayer sans fin
        err := sqlerrm;
        delete from public.arena_editions x where x.id = e.id;
        perform public.notif_ajouter(prive.direction_comptes(), 'Fin d''édition non faite', 'Prévue le ' || quand || '. ' || err || '.', lien, 'edition-rate:' || e.id);
      end;
      n := n + 1;
    elsif e.rappel_1_le is null and e.fin_prevue <= now() + interval '1 day' then
      update public.arena_editions set rappel_1_le = now(), rappel_7_le = coalesce(rappel_7_le, now()) where id = e.id;
      perform public.notif_ajouter(prive.direction_comptes(), 'Fin d''édition demain', 'L''édition se clôture toute seule le ' || quand || '. Pense aux derniers matchs à saisir.', lien, 'edition-1:' || e.id);
      n := n + 1;
    elsif e.rappel_7_le is null and e.fin_prevue <= now() + interval '7 days' then
      update public.arena_editions set rappel_7_le = now() where id = e.id;
      perform public.notif_ajouter(prive.direction_comptes(), 'Fin d''édition dans 7 jours', 'L''édition se clôture toute seule le ' || quand || '. Tu peux changer la date ou l''enlever.', lien, 'edition-7:' || e.id);
      n := n + 1;
    end if;
  end loop;
  for e in select * from public.arena_editions x where x.etat = 'close' and not x.figee and x.definitive_le <= now() order by x.fin loop
    perform prive.arena_edition_figer(e.id);
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------- Droits ----------
do $$
declare f text;
begin
  foreach f in array array[
    'prive.arena_edition_debut(text, date)', 'prive.arena_edition_fin(text, date)', 'prive.arena_carte_jour(uuid)', 'prive.arena_saison(date)',
    'prive.arena_dernier_jour(timestamptz)', 'prive.arena_jours_joues()', 'prive.arena_edition_calcul(date)', 'prive.arena_edition_archive(uuid)',
    'prive.arena_edition_figer(uuid)', 'prive.arena_editions_de(uuid, text)', 'prive.arena_edition_bilan(date)', 'prive.arena_edition_clore(date, boolean)',
    'prive.arena_editions_maj()', 'prive.arena_tweener_palier_calc(uuid, date)', 'prive.arena_tweener_palier_calc(uuid)'] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'public.arena_tweener_palier(uuid, date)', 'public.arena_edition_cloturer(date, boolean)', 'public.arena_edition_programmer(timestamptz)',
    'public.arena_edition_rouvrir(uuid)', 'public.arena_edition_etat()', 'public.arena_edition_classement(uuid)'] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- Toutes les 15 minutes : fins programmées, rappels, gel des éditions de plus de 7 jours
select cron.schedule('arena-editions', '*/15 * * * *', 'select prive.arena_editions_maj()');
