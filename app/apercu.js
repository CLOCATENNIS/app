/* « Voir son appli » (22/12/2026) : la direction voit l'appli comme un membre qui ne s'est jamais connecté.
   Aucun compte n'est créé : elle garde sa session, l'appli n'affiche que les fiches de la personne (apercu_membre),
   et rien ne peut être modifié. Seules les lectures listées ici passent ; toute autre fonction est bloquée,
   y compris celles ajoutées plus tard : une nouvelle lecture utile à une famille s'ajoute à LECTURES. */
(function (g) {
  'use strict';
  // Lectures dont le résultat ne dépend pas du compte connecté
  var LECTURES = ['apercu_membre', 'comptes_liste', 'places_niveaux', 'nb_inscrits', 'nb_inscrits_liste',
    'arena_classement', 'arena_classement_circuit', 'arena_resultats', 'arena_edition_etat', 'arena_edition_classement', 'arena_pochettes', 'arena_cartes_joueur', 'profil_joueur', 'versus_joueurs',
    'masters_classement', 'masters_titres', 'masters_rush', 'masters_finale_noms', 'jeux_a_la_une', 'challenge_public', 'challenge_joueurs',
    'boutique_catalogue', 'annonces_joueurs', 'annonces_contacts', 'cordage_file', 'ic_joueurs'];
  // Lectures qui répondraient pour le compte de la direction : vides en aperçu, sans message
  var MUETTES = ['fete_ma_reponse', 'mes_fiches_visees', 'mes_questionnaires', 'ic_mes_equipes', 'mes_acces', 'mes_jeunes_comptes', 'mes_liens_groupes',
    'mes_discussions', 'mes_personnes_ids', 'peux_lancer_prive', 'suis_compte_jeune', 'groupe_liens_droit', 'adoc_droits', 'adoc_infos_lire', 'panier_lire',
    'evenement_suivi', 'arena_cartes_perimees', 'messages_lus', 'notifs_lues', 'discussion_lu', 'vapid_public', 'souv_mon_droit', 'souv_resume'];
  function cle() { return 'cloca_apercu'; }
  function demande() { try { return JSON.parse(sessionStorage.getItem(cle()) || 'null'); } catch (e) { return null; } }
  function oublier() { try { sessionStorage.removeItem(cle()); } catch (e) { } }
  function aller(url) { location.href = url; setTimeout(function () { location.reload(); }, 50); } // même page, autre ancre : on recharge
  g.Apercu = {
    acces: function (n) { return LECTURES.indexOf(n) >= 0 ? 'lire' : MUETTES.indexOf(n) >= 0 ? 'muet' : 'bloque'; },
    demande: demande, oublier: oublier,
    ouvrir: function (personne, nom, url) {
      try { sessionStorage.setItem(cle(), JSON.stringify({ personne: personne, nom: nom, retour: location.href })); } catch (e) { return alert('Aperçu impossible sur ce navigateur'); }
      aller(url);
    },
    quitter: function (defaut) { var d = demande(); oublier(); aller((d && d.retour) || defaut); },
    // La direction peut lire tout le club : on ne garde que ce que la base montrerait à la personne
    evenements: function (evts, groupes, inscrits) {
      return (evts || []).filter(function (e) {
        var ids = (e.evenement_groupes || []).map(function (x) { return x.groupe_id; }); if (e.groupe_id) ids.push(e.groupe_id);
        return e.public || !ids.length || ids.some(function (x) { return groupes.indexOf(x) >= 0; }) || (inscrits || []).indexOf(e.id) >= 0;
      });
    },
    publications: function (pubs, groupes, liens) {
      return (pubs || []).filter(function (p) {
        return p.visibilite !== 'groupes' || (liens || []).some(function (l) { return l.publication_id === p.id && groupes.indexOf(l.groupe_id) >= 0; });
      });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
