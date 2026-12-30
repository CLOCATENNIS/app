-- Événements visibles seulement par les personnes concernées (demande de Dorian, 30/12/2026).
-- Les écrans décochent maintenant « Visible par tout le monde » dès qu'un groupe est choisi. Les coachs voyaient les événements grâce à cette case :
-- la règle de lecture les ajoute, pour qu'ils gardent tout l'agenda du club. Pour les familles et les visiteurs, la règle ne change pas.
alter policy evt_lecture_connectes on public.evenements using (
  public
  or (groupe_id is null and not exists (select 1 from public.evenement_groupes eg where eg.evenement_id = evenements.id))
  or prive.evt_me_concerne(id)
  or prive.gere_evenement(id)
  or prive.est_staff()
  or (select prive.mon_nom_coach()) is not null
  or id in (select prive.mes_evenements_inscrits())
);
