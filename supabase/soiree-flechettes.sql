-- Soirée (17/12/2026) : tennis-fléchettes en 1 contre 1, premier à 300 points pile (une balle qui fait dépasser ne compte pas).
-- S'ajoute à soiree-ateliers.sql et soiree-tickets-lots.sql. Rien d'existant n'est supprimé.
--  - flechettes : état du jeu de fléchettes (file d'attente, match en cours, historique), écrit par la page de saisie
--    (app/flechettes.html), qui se relie à la soirée avec le même code à 6 caractères que l'écran des ateliers.
--    Colonne à part pour que l'écran des ateliers (qui réécrit toute sa colonne) ne l'efface jamais.
--  - tombola : 1 ticket par victoire aux fléchettes (entrées « k = flechettes » ajoutées à l'historique lu par les téléphones).

alter table public.jeux add column if not exists flechettes jsonb not null default '{}'::jsonb;

-- Enregistrer l'état des fléchettes (clé pilote, sans compte)
create or replace function public.jeu_flechettes_maj(p_cle text, p_flechettes jsonb)
 returns timestamptz language plpgsql security definer set search_path = '' as $$
declare t timestamptz;
begin
  if p_flechettes is null or jsonb_typeof(p_flechettes) <> 'object' or pg_column_size(p_flechettes) > 200000 then
    raise exception 'Données refusées';
  end if;
  update public.jeux set flechettes = p_flechettes
   where cle_pilote = p_cle and length(p_cle) >= 16 and not archive returning maj_le into t;
  if t is null then raise exception 'Écran non relié à une soirée'; end if;
  return t;
end $$;
revoke all on function public.jeu_flechettes_maj(text, jsonb) from public;
grant execute on function public.jeu_flechettes_maj(text, jsonb) to anon, authenticated;

-- L'écran des ateliers et la page des fléchettes reçoivent aussi l'état des fléchettes
create or replace function public.jeu_atelier(p_cle text)
 returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', j.id, 'titre', j.titre, 'jour', j.jour, 'lieu', j.lieu, 'maj_le', j.maj_le, 'code_insc', j.code_insc,
    'insc_ouverte', prive.jeu_insc_ouverte(j), 'ateliers', j.ateliers, 'tombola', j.tombola, 'lots', j.lots, 'flechettes', j.flechettes,
    'joueurs', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('k', x->>'k', 'nom', x->>'nom', 'src', x->>'src', 'adh', x ? 'pid' and x->>'pid' is not null))) from jsonb_array_elements(j.joueurs) x), '[]'::jsonb),
    'manches', coalesce((select jsonb_agg(case when jsonb_typeof(y->'etat') = 'object' then jsonb_set(y, '{etat}', (y->'etat') - 'hist') else y end order by n)
                         from jsonb_array_elements(j.manches) with ordinality as t(y, n)), '[]'::jsonb))
  from public.jeux j where j.cle_pilote = p_cle and length(p_cle) >= 16 and not j.archive;
$$;

-- Téléphones : l'historique contient aussi les matchs de fléchettes (k = 'flechettes'), pour compter leurs tickets
create or replace function public.jeu_insc_suivi(p_code text)
 returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('titre', j.titre, 'jour', j.jour, 'lieu', j.lieu, 'ouvert', prive.jeu_insc_ouverte(j),
    'joueurs', coalesce((select jsonb_agg(jsonb_build_object('k', x->>'k', 'nom', x->>'nom')) from jsonb_array_elements(j.joueurs) x), '[]'::jsonb),
    'hist', coalesce((select jsonb_agg(jsonb_build_object('players', h->'players', 'win', h->'win')) from jsonb_array_elements(coalesce(j.ateliers->'hist', '[]'::jsonb)) h), '[]'::jsonb)
         || coalesce((select jsonb_agg(jsonb_build_object('k', 'flechettes', 'players', h->'players', 'win', h->'win')) from jsonb_array_elements(coalesce(j.flechettes->'hist', '[]'::jsonb)) h), '[]'::jsonb),
    'manches', coalesce((select jsonb_agg(jsonb_build_object('etat', case when jsonb_typeof(y->'etat') = 'object' then jsonb_build_object(
        'fmt', y->'etat'->'fmt', 'statut', y->'etat'->'statut', 'pts', y->'etat'->'pts', 'vic', y->'etat'->'vic', 'gagnant', y->'etat'->'gagnant', 'gagnants', y->'etat'->'gagnants') end))
      from jsonb_array_elements(j.manches) y), '[]'::jsonb),
    'winners', coalesce(j.tombola->'winners', '[]'::jsonb),
    'tirage', j.tombola->'tirage',
    'lots', case when (j.lots->>'afficher')::boolean then j.lots else jsonb_build_object('afficher', false) end)
  from public.jeux j
  where j.code_insc = upper(btrim(p_code)) and length(btrim(p_code)) >= 6 and not j.archive
    and (j.jour is null or now() < ((j.jour + 2)::timestamp at time zone 'Europe/Paris'));
$$;

-- 18/12/2026 : l'écran du sas et le téléphone de la cible écrivent tous les deux (cases du prochain match / scores).
-- Chaque page n'envoie que les clés qu'elle change : la base les fusionne au lieu de tout remplacer.
create or replace function public.jeu_flechettes_maj(p_cle text, p_flechettes jsonb)
 returns timestamptz language plpgsql security definer set search_path = '' as $$
declare t timestamptz;
begin
  if p_flechettes is null or jsonb_typeof(p_flechettes) <> 'object' or pg_column_size(p_flechettes) > 200000 then
    raise exception 'Données refusées';
  end if;
  update public.jeux set flechettes = coalesce(flechettes, '{}'::jsonb) || p_flechettes
   where cle_pilote = p_cle and length(p_cle) >= 16 and not archive returning maj_le into t;
  if t is null then raise exception 'Écran non relié à une soirée'; end if;
  return t;
end $$;
