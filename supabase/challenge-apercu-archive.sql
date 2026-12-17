-- Challenge Week : l'aperçu direction s'arrête une fois les points envoyés au classement Tweener (17/12/2026).
-- Avant : un challenge masqué (en_ligne = false) restait affiché à la direction tant qu'il n'était pas archivé,
-- même terminé et envoyé. Les familles ne voient toujours que les challenges en ligne (inchangé).
-- L'archivage se fait depuis la gestion (bouton « Archiver » dans Tweener › Challenge Week).
create or replace function public.challenge_public()
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select jsonb_build_object('id', c.id, 'titre', c.titre, 'debut', c.debut, 'fin', c.fin, 'en_ligne', c.en_ligne, 'maj_le', c.maj_le,
    'defis', (select coalesce(jsonb_agg(d), '[]'::jsonb) from jsonb_array_elements(c.defis) d where coalesce((d->>'actif')::boolean, true)),
    'seances', (select coalesce(jsonb_agg(jsonb_build_object('jour', s->>'jour', 'niveaux', s->'niveaux')), '[]'::jsonb) from jsonb_array_elements(c.seances) s),
    'joueurs', (select coalesce(jsonb_object_agg(p.id, jsonb_build_object('nom', p.prenom || ' ' || upper(left(coalesce(p.nom, ''), 1)) || '.', 'sexe', p.sexe)), '{}'::jsonb)
                from public.personnes p where p.id in (select unnest(e.joueurs) from public.arena_challenge_essais e where e.challenge_id = c.id and not e.annule)),
    'essais', (select coalesce(jsonb_agg(jsonb_build_object('jour', e.jour, 'defi', e.defi, 'niveau', e.niveau, 'joueurs', to_jsonb(e.joueurs), 'resultat', e.resultat, 'le', e.cree_le) order by e.cree_le), '[]'::jsonb)
               from public.arena_challenge_essais e where e.challenge_id = c.id and not e.annule))
  from public.arena_challenges c
  where not c.archive and (c.en_ligne or (prive.est_direction() and c.envoye_le is null)) and (prive.est_adherent() or prive.est_staff())
  order by c.en_ligne desc, c.cree_le desc limit 1;
$function$;
