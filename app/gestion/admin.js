/* CLOCA Tennis — espace gestion (direction, bureau, accueil, cordeurs)
   Même base et même connexion que l'appli. Chaque action est vérifiée par la base selon le rôle. */
(function () {
'use strict';

var SUPA_URL = 'https://ccvfdsriogqerdcopuuv.supabase.co';
var SUPA_KEY = 'sb_publishable_01H1gmGMH3t4XLqD1EeTeg_ErdW1VvM';
var WA_CLUB = '33662488087';
var sb = window.supabase ? window.supabase.createClient(SUPA_URL, SUPA_KEY, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'implicit' } }) : null;

// ---------- Rôles et modules ----------
var MODULES = [
  ['accueil', 'Tableau de bord', ['direction', 'bureau', 'accueil', 'cordeur']],
  ['messages', 'Messagerie', ['direction', 'bureau', 'accueil']],
  ['discussions', 'Discussions', ['direction']],
  ['questionnaires', 'Questionnaires', ['direction']],
  ['actus', 'Actus', ['direction', 'bureau', 'accueil']],
  ['accueilapp', 'Accueil de l\'appli', ['direction', 'bureau', 'accueil']],
  ['evenements', 'CLOC\'ARENA organisation', ['direction', 'bureau']],
  ['inscriptions', 'Inscriptions', ['direction', 'bureau', 'accueil']],
  ['fetes', 'Événements', ['direction', 'bureau', 'accueil']],
  ['alaune', 'À la une', ['direction', 'bureau', 'accueil']],
  ['adherents', 'Adhérents', ['direction', 'bureau', 'accueil']],
  ['adoc', 'Mise à jour ADOC', ['direction', 'bureau']],
  ['groupes', 'Groupes', ['direction', 'bureau']],
  ['niveaux', 'Niveaux des joueurs', ['direction']],
  ['annonces', 'Petites annonces', ['direction', 'bureau', 'accueil']],
  ['cordage', 'Cordage', ['direction', 'accueil', 'cordeur']],
  ['boutique', 'Boutique et ardoise', ['direction', 'bureau', 'accueil']],
  ['arena', 'CLOC\'ARENA', ['direction', 'bureau']],
  ['nextgen', 'Next Gen', ['direction']],
  ['missions', 'Missions coachs', ['direction']],
  ['double', 'Double interne', ['direction']],
  ['interclubs', 'Interclubs', ['direction']],
  ['defi', 'Tournoi Défi', ['direction']],
  ['reseaux', 'Réseaux sociaux', ['direction', 'bureau', 'accueil']],
  ['souvenirs', 'Souvenirs', ['direction', 'enseignant', 'coach']],
  ['presence', 'Présence au club', ['direction', 'bureau', 'accueil', 'cordeur']],
  ['equipe', 'Équipe du club', ['direction']],
  ['acces', 'Accès particuliers', ['direction']],
  ['droits', 'Rôles et accès', ['direction']],
  ['retours', 'Idées et bugs', ['direction']],
  ['reglages', 'Réglages de l\'appli', ['direction']],
  ['historique', 'Historique', ['direction']]
];
// Rubriques : le menu principal. Chaque rubrique a sa page d'accueil et ses pages en onglets.
var RUBRIQUES = [
  ['', ['accueil']],
  ['Communication', ['messages', 'discussions', 'questionnaires', 'actus', 'accueilapp', 'reseaux', 'souvenirs'], 'comm', 'megaphone', 'Messages aux familles, discussions de groupe, questionnaires, actus, réseaux sociaux et souvenirs (photos et vidéos).'],
  ['Agenda et activités', ['fetes', 'alaune', 'inscriptions'], 'agenda', 'cal', 'Événements (fête de Noël, tombola, stages, animations…), cartes à la une de l\'accueil et inscriptions à tout ce qui arrive.'],
  ['Adhérents', ['adherents', 'niveaux', 'groupes', 'adoc'], 'adherents', 'users', 'Fiches des adhérents, niveaux des joueurs, groupes et cours, mise à jour depuis ADOC.'],
  ['Compétitions', ['arena', 'double', 'interclubs'], 'competitions', 'trophy', 'CLOC\'ARENA (Tweener, Masters, Versus : séances, inscriptions, résultats), tournoi interne de double et interclubs.'],
  ['Tournoi Défi', ['defi'], 'defi', 'trophy', 'Rencontres entre niveaux différents, équilibrées par des bonus et des malus : joueurs, espaces de jeu, tirage, écran du club, points et export.'],
  ['Équipe pédagogique', ['nextgen', 'missions'], 'equipe', 'cap', 'Jeunes Next Gen et missions des coachs.'],
  ['Services du club', ['cordage', 'boutique', 'annonces', 'presence'], 'services', 'bag', 'Atelier cordage, boutique, stock et ardoise, petites annonces, présence au club.'],
  ['Administration', ['reglages', 'equipe', 'droits', 'acces', 'retours', 'historique'], 'admin', 'shield', 'Réglages de l\'appli, équipe du club (organigramme), rôles et accès, accès particuliers, idées et bugs des adhérents, historique de toutes les actions.']
];
var DESC_MOD = {
  niveaux: 'Niveau club et classement FFT de chaque joueur, demandes de changement de niveau envoyées par les familles.',
  accueil: 'Ce qui demande ton attention aujourd\'hui.', alaune: 'Les cartes mises en avant sur l\'accueil de l\'appli : ordre, visibles ou non, pour qui, dates.', discussions: 'Les fils de groupe de l\'appli (annonces, CLOC\'ARENA, poules, équipes…) qui remplacent les groupes WhatsApp.', questionnaires: 'Formulaires maison : engagements, tailles de vêtements, disponibilités… les réponses arrivent ici.', messages: 'Écrire aux familles, à des groupes, aux inscrits d\'une séance ou aux coachs.', actus: 'Publier les actus du club dans l\'appli et sur le site.',
  reseaux: 'Mettre en avant des publications Instagram et Facebook.', souvenirs: 'Photos et vidéos des événements, rangées en dossiers et montrées seulement aux groupes concernés.', accueilapp: 'Mot du club, ordre des blocs, raccourcis, partenaires et questions fréquentes de l\'appli.', annonces: 'Valider, créer et retrouver les petites annonces.', evenements: 'Organiser les séances CLOC\'ARENA : dates, groupes, places.',
  inscriptions: 'Voir les inscrits, les listes d\'attente et les paiements.', fetes: 'Fête de Noël, tombola, stages, animations et tournois : chaque catégorie a sa page.', presence: 'Indiquer si le club house est ouvert ou fermé.', adherents: 'Fiches des adhérents, familles, cotisations.',
  groupes: 'Groupes, niveaux CLOC\'ARENA et créneaux de cours.', adoc: 'Mettre à jour les adhérents depuis l\'export ADOC.', arena: 'Saisie des résultats, historique des matchs par jour et niveaux des joueurs.',
  double: 'Équipes et poules du tournoi interne de double.', interclubs: 'Équipes engagées en championnat FFT : joueurs, capitaines, rencontres, poule Ten\'Up, discussion de l\'équipe.', defi: 'Préparer et piloter les Tournois Défi, gérer le catalogue de bonus, malus et formats, exporter les points.', nextgen: 'Mini-coachs, coachs juniors et Next Gen : encadrements et absences.', missions: 'Confier des missions aux coachs et suivre ce qui est fait.',
  cordage: 'Raquettes à corder, prêtes et à encaisser ; historique ; tarifs et cordages proposés.', boutique: 'Commandes des familles, ventes et ardoise, articles et stock, apparence de la boutique.', equipe: 'L\'organigramme : coachs, bureau, accueil. Les fonctions donnent automatiquement les bons accès.', acces: 'Cas particuliers : coach d\'un groupe CLOC\'ARENA, responsable d\'une animation…', retours: 'La boîte à idées et les bugs signalés par les adhérents depuis l\'appli.', historique: 'Tout ce qui a été ajouté, modifié ou supprimé.', reglages: 'Infos pratiques, horaires, textes du cordage, durée des annonces, terrains : tout ce que voient les familles.'
};
var ICG = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M17 8a5 5 0 0 1 0 8"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 6h3v2a3 3 0 0 1-3 3M7 6H4v2a3 3 0 0 0 3 3"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'
};
function icg(n, t) { return '<svg width="' + (t || 20) + '" height="' + (t || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICG[n] + '</svg>'; }
function rubDe(v) { return RUBRIQUES.filter(function (r) { return r[0] && r[1].indexOf(v) >= 0; })[0]; }
function nomMod(id) { var m = MODULES.filter(function (x) { return x[0] === id; })[0]; return m ? m[1] : id; }
var NOM_ROLE = { direction: 'Direction sportive', president: 'Président', bureau: 'Bureau', accueil: 'Accueil', cordeur: 'Cordeur', enseignant: 'Coach des cours', coach: 'Coach d\'un groupe', responsable: 'Responsable d\'un groupe' };
var TYPES_EVT = { seance: 'Séance', stage: 'Stage', tournoi: 'Tournoi', animation: 'Animation', reunion: 'Réunion / AG', autre: 'Autre' };
var TYPES_GRP = { niveau: 'Niveaux CLOC\'ARENA', creneau: 'Créneaux de cours', activite: 'Activités', cours: 'Formules ADOC', profil: 'Profils', evenement: 'Événements', autre: 'Autres' };
var A = { user: null, roles: [], mods: [], groupes: [], pers: null, view: 'accueil' };

// ---------- Outils ----------
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $(id) { return document.getElementById(id); }
function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function q(p) { return p.then(function (r) { if (r.error) throw r.error; return r.data; }); }
function nb(p) { return p.then(function (r) { if (r.error) throw r.error; return r.count || 0; }); }
function toast(t) { var d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2800); }
function pad(n) { return ('0' + n).slice(-2); }
function isoJour(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function hhmm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
function fmtH(d) { return pad(d.getHours()) + 'h' + pad(d.getMinutes()); }
function fmtJ(d) { return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }); }
function fmtJour(d) { return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); }
function euros(n) { return n == null || n === '' ? '' : String(+n).replace('.', ',') + ' €'; }
function age(dn) { if (!dn) return ''; var d = new Date(dn + 'T12:00:00'), n = new Date(), a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; }
function telWa(t) { var d = String(t || '').replace(/[^\d+]/g, ''); if (d.indexOf('+') === 0) d = d.slice(1); else if (d.indexOf('00') === 0) d = d.slice(2); else if (/^0\d{9}$/.test(d)) d = '33' + d.slice(1); return d.length >= 10 ? d : ''; }
function combine(jour, h) { if (!jour) return null; var t = (h || '00:00').split(':'), d = new Date(jour + 'T00:00:00'); d.setHours(+t[0], +t[1], 0, 0); return d; }
function aRole(r) { return A.roles.some(function (x) { return !x.groupe_id && (Array.isArray(r) ? r.indexOf(x.role) >= 0 : x.role === r); }); }
function peut(mod) { return A.mods.indexOf(mod) >= 0; }
function droit(k) { return aRole('direction') || (A.acces || []).indexOf(k) >= 0; } // action réglée dans Rôles et accès
function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function csv(nom, lignes) {
  var t = lignes.map(function (l) { return l.map(function (c) { c = String(c == null ? '' : c); return /[";\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';'); }).join('\r\n');
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + t], { type: 'text/csv;charset=utf-8' })); a.download = nom; document.body.appendChild(a); a.click(); a.remove();
}
// Comment les gens répondent à un message (messagerie, actu) : en privé dans l'appli à une personne de l'équipe, par mail, ou pas de réponse
var REPONSE = null; // { gens: [{user_id, nom}], adresses: [...] } chargé une fois
function blocReponse(px) {
  return '<div class="stack" id="' + px + '-rep" style="gap:4px"><span class="l" style="font-size:12px;font-weight:600;color:var(--mut)">Comment les gens répondent ?</span>' +
    '<label class="c"><input type="radio" name="' + px + '-rm" value="prive" checked>Message privé dans l\'appli</label>' +
    '<label class="l" id="' + px + '-rul" style="margin:0 0 6px 26px">Les réponses arrivent à<select class="f" id="' + px + '-ru"><option value="">Moi</option></select></label>' +
    '<label class="c"><input type="radio" name="' + px + '-rm" value="mail">Par mail</label>' +
    '<label class="l" id="' + px + '-ral" style="margin:0 0 6px 26px" hidden>Adresse de réponse<select class="f" id="' + px + '-ra"></select></label>' +
    '<label class="c"><input type="radio" name="' + px + '-rm" value="aucun">Pas de réponse (message d\'info)</label></div>';
}
function lierReponse(px) {
  var maj = function () { var m = modeReponse(px); $(px + '-rul').hidden = m !== 'prive'; $(px + '-ral').hidden = m !== 'mail'; };
  all('input[name="' + px + '-rm"]').forEach(function (i) { i.onchange = maj; });
  maj();
  (REPONSE ? Promise.resolve(REPONSE) : Promise.all([q(sb.rpc('repondants_possibles')).catch(function () { return []; }), q(sb.from('adresses_reponse').select('*').order('ordre').order('libelle')).catch(function () { return []; })])
    .then(function (r) { REPONSE = { gens: r[0] || [], adresses: (r[1] || []).filter(function (a) { return a.actif; }) }; return REPONSE; }))
    .then(function (R) {
      if (!$(px + '-ru')) return;
      $(px + '-ru').innerHTML = R.gens.map(function (g) { return '<option value="' + g.user_id + '">' + esc(g.user_id === A.user.id ? 'Moi (' + g.nom + ')' : g.nom) + '</option>'; }).join('') || '<option value="">Moi</option>';
      $(px + '-ra').innerHTML = R.adresses.map(function (a) { return '<option value="' + a.id + '">' + esc(a.libelle + ' · ' + a.email) + '</option>'; }).join('');
      if (!R.adresses.length) { var mail = document.querySelector('input[name="' + px + '-rm"][value="mail"]'); if (mail) mail.closest('label').hidden = true; }
    });
}
function modeReponse(px) { var i = document.querySelector('input[name="' + px + '-rm"]:checked'); return i ? i.value : 'prive'; }
function lireReponse(px) {
  var m = modeReponse(px);
  return { repMode: m, repUser: m === 'prive' ? ($(px + '-ru').value || null) : null, repondre: m === 'mail' ? ($(px + '-ra').value || null) : null };
}
// Message dans la messagerie des personnes concernées + notification personnalisée
function diffuser(o) {
  return q(sb.rpc('envoyer_message', { p_titre: o.titre, p_texte: o.texte, p_cible: o.cible, p_groupes: o.groupes || null, p_evt: o.evt || null, p_repondre: o.repondre || null, p_lien: o.lien || null, p_source: o.source || 'direct', p_expediteur: o.expediteur || 'CLOCA Tennis', p_rep_mode: o.repMode || null, p_rep_user: o.repUser || null }))
    .then(function (r) {
      return sb.functions.invoke('notifier', { body: { mode: 'message', message_id: r.id } }).then(function (x) {
        var d = x.data || {};
        toast('Message envoyé à ' + r.destinataires + ' compte' + (r.destinataires > 1 ? 's' : '') + (d.envoyes ? ' · notification sur ' + d.envoyes + ' appareil' + (d.envoyes > 1 ? 's' : '') : ''));
        return r;
      }, function () { toast('Message envoyé à ' + r.destinataires + ' compte' + (r.destinataires > 1 ? 's' : '')); return r; });
    }).catch(function (e) { toast(e && e.message ? 'Message non envoyé : ' + e.message : 'Message non envoyé'); });
}
function notifier(corps) {
  return sb.functions.invoke('notifier', { body: corps }).then(function (r) {
    var d = r.data || {};
    if (r.error || d.erreur) toast('Notification non envoyée');
    else toast(d.envoyes ? 'Notification envoyée sur ' + d.envoyes + ' appareil' + (d.envoyes > 1 ? 's' : '') : 'Personne concernée n\'a encore activé les notifications');
  }).catch(function () { toast('Notification non envoyée'); });
}

// Panneau latéral pour les formulaires et fiches
function panneau(titre, html, monter) {
  fermer();
  var ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'ov';
  ov.innerHTML = '<div class="drawer" role="dialog" aria-modal="true" aria-label="' + esc(titre) + '"><div class="dh"><h2>' + esc(titre) + '</h2><button class="x" id="ov-x" aria-label="Fermer">×</button></div><div id="ov-c">' + html + '</div></div>';
  var depart = null;
  ov.onpointerdown = function (e) { depart = e.target; };
  ov.onclick = function (e) { if (e.target === ov && depart === ov) fermer(); depart = null; };
  document.body.appendChild(ov);
  $('ov-x').onclick = fermer;
  if (monter) monter($('ov-c'));
}
function fermer() { var o = $('ov'); if (o) o.remove(); }
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });

// ---------- Données partagées ----------
function chargerGroupes(force) {
  if (A.groupes.length && !force) return Promise.resolve(A.groupes);
  var ORDRE = ['Blanc', 'Violet', 'Rouge', 'Orange', 'Vert', 'Jaune'];
  var JRS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  var rang = function (g) {
    if (g.type === 'niveau') { var i = ORDRE.indexOf(g.cle && g.cle.indexOf('arena:') === 0 ? g.cle.slice(6) : String(g.nom).replace("CLOC'ARENA ", '')); return i >= 0 ? i : 99; }
    if (g.type === 'creneau') { var m = String(g.nom).toLowerCase().match(/^(\w+)\s+(\d+)h(\d*)/); if (m && JRS.indexOf(m[1]) >= 0) return JRS.indexOf(m[1]) * 10000 + (+m[2]) * 100 + (+m[3] || 0); }
    return 99999;
  };
  return q(sb.from('groupes').select('id, nom, type, couleur, actif, description, cle, sous_categorie').order('type').order('nom')).then(function (l) {
    A.groupes = (l || []).sort(function (a, b) { return a.type === b.type ? (rang(a) - rang(b)) || a.nom.localeCompare(b.nom, 'fr') : (a.type < b.type ? -1 : 1); });
    return A.groupes;
  });
}
function chargerPers(force) {
  if (A.pers && !force) return Promise.resolve(A.pers);
  return q(sb.from('personnes').select('id, prenom, nom, profil, sexe, date_naissance, cours, cotisation_a_jour, foyer_id, actif, niveau_arena, niveau_club, classement_fft, meilleur_classement_fft, niveau_fft, photo_path, adoc_id, email, arena_id, groupe_membres(groupe_id)').order('nom').order('prenom'))
    .then(function (l) { A.pers = l || []; return A.pers; });
}
function nomGroupe(id) { var g = A.groupes.filter(function (x) { return x.id === id; })[0]; return g ? g.nom : '?'; }
// Groupe « système » retrouvé par sa clé fixe (le nom affiché, lui, se modifie librement)
// arena:Rouge = niveau CLOC'ARENA ; profil:jeunes / profil:adultes / profil:coachs ; adoc:<nom ADOC> = formule ADOC
var CLES_NOMS = { 'profil:jeunes': 'Jeunes', 'profil:adultes': 'Adultes', 'profil:coachs': 'Coachs' };
function groupeCle(c) {
  return A.groupes.filter(function (g) { return g.cle === c; })[0] ||
    A.groupes.filter(function (g) { return !g.cle && (g.nom === CLES_NOMS[c] || (c.indexOf('arena:') === 0 && g.nom === "CLOC'ARENA " + c.slice(6)) || (c.indexOf('adoc:') === 0 && g.nom === c.slice(5))); })[0];
}
// Sous-rubrique d'un groupe dans les listes : le jour pour les créneaux, sinon la sous-catégorie choisie dans la fiche du groupe
function sousRubrique(g) { return g.type === 'creneau' ? (String(g.nom).split(' ')[0] || '') : (g.sous_categorie || ''); }
// Choix de groupes : catégories repliables (petite flèche), sous-rubriques, recherche et rappel des groupes choisis
function choixGroupes(sel, nomChamp, sansType) {
  var par = {};
  A.groupes.filter(function (g) { return (g.actif !== false || sel.indexOf(g.id) >= 0) && g.type !== sansType; }).forEach(function (g) { (par[g.type] = par[g.type] || []).push(g); });
  var chip = function (g, sansJour) {
    var on = sel.indexOf(g.id) >= 0, nom = String(g.nom).replace("CLOC'ARENA ", '');
    if (sansJour) nom = nom.replace(/^\S+\s+/, '');
    return '<label class="chip' + (on ? ' on' : '') + '" data-gn="' + esc(norm(g.nom + ' ' + (g.sous_categorie || ''))) + '"><input type="checkbox" name="' + nomChamp + '" value="' + g.id + '" data-glib="' + esc(String(g.nom).replace("CLOC'ARENA ", '')) + '"' + (on ? ' checked' : '') + ' style="display:none">' + esc(nom) + '</label>';
  };
  var nbSel = function (l) { return l.filter(function (g) { return sel.indexOf(g.id) >= 0; }).length; };
  var pastille = function (n) { return '<span class="badge b-ac gnb"' + (n ? '' : ' hidden') + '>' + n + ' choisi' + (n > 1 ? 's' : '') + '</span>'; };
  var cats = Object.keys(TYPES_GRP).filter(function (t) { return par[t]; }).map(function (t) {
    var l = par[t], subs = {}, seuls = [];
    l.forEach(function (g) { var s = sousRubrique(g); if (s) (subs[s] = subs[s] || []).push(g); else seuls.push(g); });
    // Une sous-rubrique d'un seul groupe ne sert à rien : il reste avec les autres
    Object.keys(subs).forEach(function (s) { if (subs[s].length < 2 && t !== 'creneau') { seuls = seuls.concat(subs[s]); delete subs[s]; } });
    var n = nbSel(l), ouvert = n > 0 || (t === 'niveau' && !sel.length);
    var contenu = (seuls.length ? '<div class="chips">' + seuls.map(function (g) { return chip(g); }).join('') + '</div>' : '') + Object.keys(subs).map(function (s) {
      var k = nbSel(subs[s]);
      return '<details class="gsub"' + (k ? ' open' : '') + '><summary><span class="gfl">▸</span>' + esc(s) + ' <span class="mut xs">' + subs[s].length + '</span>' + pastille(k) + '</summary><div class="chips">' + subs[s].map(function (g) { return chip(g, t === 'creneau'); }).join('') + '</div></details>';
    }).join('');
    return '<details class="gcat" data-t="' + t + '"' + (ouvert ? ' open' : '') + '><summary><span class="gfl">▸</span><b>' + TYPES_GRP[t] + '</b><span class="mut xs">' + l.length + ' groupe' + (l.length > 1 ? 's' : '') + '</span>' + pastille(n) + '</summary><div class="gcat-c">' + contenu + '</div></details>';
  }).join('');
  var choisis = A.groupes.filter(function (g) { return sel.indexOf(g.id) >= 0; });
  return '<div class="gpick">' +
    '<div class="gpick-top"><input class="f gpick-q" type="search" placeholder="Chercher un groupe…"><a class="btn sm line" href="#/groupes" target="_blank" rel="noopener" title="Renommer, ranger, archiver les groupes (s\'ouvre dans un nouvel onglet)">✏️ Modifier les groupes</a></div>' +
    '<div class="gpick-sel">' + (choisis.length ? '<span class="mut xs">Choisis :</span> ' + choisis.map(function (g) { return '<button type="button" class="gmini" data-gun="' + g.id + '" title="Retirer">' + esc(String(g.nom).replace("CLOC'ARENA ", '')) + ' ×</button>'; }).join('') : '<span class="mut xs">Aucun groupe choisi.</span>') + '</div>' +
    cats + '<div class="mut xs gpick-vide" hidden>Aucun groupe ne correspond.</div></div>';
}
// Mise à jour du rappel « Choisis » et des compteurs, pour toutes les listes de groupes de l'espace gestion
function majGpick(p) {
  var cks = all('input[type="checkbox"]', p).filter(function (i) { return i.closest('label.chip'); });
  cks.forEach(function (i) { i.parentNode.classList.toggle('on', i.checked); });
  var on = cks.filter(function (i) { return i.checked; });
  p.querySelector('.gpick-sel').innerHTML = on.length ? '<span class="mut xs">Choisis :</span> ' + on.map(function (i) { return '<button type="button" class="gmini" data-gun="' + i.value + '" title="Retirer">' + esc(i.dataset.glib) + ' ×</button>'; }).join('') : '<span class="mut xs">Aucun groupe choisi.</span>';
  all('details', p).forEach(function (d) {
    var k = all('input:checked', d).length, b = d.querySelector(':scope > summary .gnb');
    if (b) { b.hidden = !k; b.textContent = k + ' choisi' + (k > 1 ? 's' : ''); }
  });
}
document.addEventListener('change', function (e) { var p = e.target.closest && e.target.closest('.gpick'); if (p && e.target.type === 'checkbox') majGpick(p); });
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-gun]'); if (!b) return;
  var p = b.closest('.gpick'), i = p && all('input[type="checkbox"]', p).filter(function (x) { return x.value === b.dataset.gun; })[0];
  if (i) { i.checked = false; i.dispatchEvent(new Event('change', { bubbles: true })); }
});
document.addEventListener('input', function (e) {
  if (!e.target.classList || !e.target.classList.contains('gpick-q')) return;
  var p = e.target.closest('.gpick'), t = norm(e.target.value).trim(), mots = t.split(/\s+/).filter(Boolean);
  all('details', p).forEach(function (d) { if (d.dataset.ouv === undefined) d.dataset.ouv = d.open ? '1' : ''; });
  all('label.chip', p).forEach(function (c) { c.hidden = mots.length && !mots.every(function (m) { return c.dataset.gn.indexOf(m) >= 0 || norm(c.textContent).indexOf(m) >= 0; }); });
  var visibles = 0;
  all('details', p).reverse().forEach(function (d) {
    var n = all('label.chip', d).filter(function (c) { return !c.hidden; }).length; visibles = Math.max(visibles, n);
    d.hidden = mots.length && !n; d.open = mots.length ? !!n : !!d.dataset.ouv;
    if (!mots.length) delete d.dataset.ouv;
  });
  p.querySelector('.gpick-vide').hidden = !mots.length || visibles > 0;
});
function lierChips(root) {
  all('label.chip input', root).forEach(function (i) { i.onchange = function () { i.parentNode.classList.toggle('on', i.checked); }; });
}
function lus(root, nomChamp) { return all('input[name="' + nomChamp + '"]:checked', root).map(function (i) { return i.value; }); }
function chercheurPers(root, onPick, filtre) {
  var box = root.querySelector('.cherche'), inp = box.querySelector('input'), res = box.querySelector('.res');
  inp.oninput = function () {
    var t = norm(inp.value).trim(); if (t.length < 2) { res.innerHTML = ''; return; }
    var l = A.pers.filter(function (p) { return (!filtre || filtre(p)) && norm(p.prenom + ' ' + p.nom + ' ' + p.nom + ' ' + p.prenom).indexOf(t) >= 0; }).slice(0, 8);
    res.innerHTML = l.length ? l.map(function (p) { return '<button class="chip" data-pick="' + p.id + '" style="margin:4px 4px 0 0">' + esc(p.prenom + ' ' + p.nom) + (p.date_naissance ? ' · ' + age(p.date_naissance) + ' ans' : '') + '</button>'; }).join('') : '<span class="mut xs">Personne trouvée.</span>';
    all('[data-pick]', res).forEach(function (b) { b.onclick = function () { inp.value = ''; res.innerHTML = ''; onPick(A.pers.filter(function (p) { return p.id === b.dataset.pick; })[0]); }; });
  };
}
var CHERCHEUR = '<div class="cherche"><input class="f" placeholder="Rechercher un adhérent (2 lettres minimum)"><div class="res"></div></div>';

// ---------- Mise en page ----------
function compteurs() {
  var c = {};
  var p = [];
  if (peut('annonces')) p.push(nb(sb.from('annonces').select('id', { count: 'exact', head: true }).eq('statut', 'attente')).then(function (n) { c.annonces = n; }).catch(function () { }));
  if (peut('cordage')) p.push(nb(sb.from('cordage_demandes').select('id', { count: 'exact', head: true }).eq('statut', 'attente')).then(function (n) { c.cordage = n; }).catch(function () { }));
  if (peut('adherents')) p.push(q(sb.rpc('comptes_a_rattacher')).then(function (l) { c.adherents = (l || []).length; }).catch(function () { }));
  if (peut('niveaux')) p.push(nb(sb.from('niveau_demandes').select('id', { count: 'exact', head: true }).eq('statut', 'attente')).then(function (n) { c.niveaux = (c.niveaux || 0) + n; }).catch(function () { }));
  if (peut('niveaux')) p.push(nb(sb.from('personnes').select('id', { count: 'exact', head: true }).eq('actif', true).is('niveau_club', null)).then(function (n) { c.niveaux = (c.niveaux || 0) + n; }).catch(function () { })); // joueurs dont le niveau n'est pas défini
  if (aRole('direction')) p.push(q(sb.rpc('souv_demandes_liste')).then(function (l) { c.souvenirs = (l || []).filter(function (x) { return x.statut === 'attente'; }).length; }).catch(function () { })); // demandes d'accès à un dossier Souvenirs
  if (peut('retours')) p.push(nb(sb.from('retours').select('id', { count: 'exact', head: true }).eq('statut', 'nouveau')).then(function (n) { c.retours = n; }).catch(function () { }));
  if (peut('double')) p.push(nb(sb.from('double_reservations').select('id', { count: 'exact', head: true }).eq('statut', 'demande')).then(function (n) { c.double = n; }).catch(function () { }));
  return Promise.all(p).then(function () { return c; });
}
function cadre(contenu) {
  var moi = A.user.email;
  $('root').innerHTML = '<div class="layout"><aside><a class="brand" href="../#/accueil" title="Revenir à l\'appli (accueil)" aria-label="Revenir à l\'appli CLOCA Tennis"><img src="../logo.png" alt=""><div><b>CLOCA Tennis</b><br><span>ESPACE GESTION</span></div></a>' +
    '<nav class="nav" aria-label="Gestion">' + RUBRIQUES.map(function (r) {
      var mods = r[1].filter(peut); if (!mods.length) return '';
      if (!r[0]) return '<a href="#/accueil" class="rubl' + (A.view === 'accueil' ? ' on' : '') + '">' + icg('home') + '<span class="lbl">Tableau de bord</span></a>';
      var act = A.rub === r[2] || mods.indexOf(A.view) >= 0;
      return '<a href="#/r/' + r[2] + '" class="rubl' + (act ? ' on' : '') + '">' + icg(r[3]) + '<span class="lbl">' + esc(r[0]) + '</span><span class="n" data-rcpt="' + r[2] + '" hidden></span></a>' +
        (act && mods.length > 1 ? '<div class="subl">' + mods.map(function (id) { return '<a href="#/' + id + '" class="' + (A.view === id ? 'on' : '') + '">' + nomMod(id) + '<span class="n" data-cpt="' + id + '" hidden></span></a>'; }).join('') + '</div>' : '');
    }).join('') + '</nav>' +
    '<div class="side-foot">' + esc(moi) + '<br>' + A.roles.filter(function (r) { return !r.groupe_id; }).map(function (r) { return NOM_ROLE[r.role]; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(', ') +
    '<br><br><a href="../">Ouvrir l\'appli</a> · <a href="#" id="logout">Se déconnecter</a>' + (aRole('direction') && window.CLOCASimu ? '<br><a href="#" id="simu-go">👤 Se connecter en tant que…</a>' : '') + '</div></aside><div class="col">' + sousNav() + '<main id="main">' + contenu + '</main></div></div>';
  $('logout').onclick = function (e) { e.preventDefault(); sb.auth.signOut().then(function () { location.reload(); }); };
  if ($('simu-go')) $('simu-go').onclick = function (e) { e.preventDefault(); window.CLOCASimu.ouvrirChoix(); };
  compteurs().then(function (c) {
    A.cpt = c;
    Object.keys(c).forEach(function (k) { all('[data-cpt="' + k + '"]').forEach(function (e) { if (c[k]) { e.textContent = c[k]; e.hidden = false; } }); });
    RUBRIQUES.forEach(function (r) { var t = r[1].reduce(function (s2, k) { return s2 + (peut(k) && c[k] ? c[k] : 0); }, 0); if (r[0] && t) all('[data-rcpt="' + r[2] + '"]').forEach(function (e) { e.textContent = t; e.hidden = false; }); });
  });
}
function sousNav() {
  var r = A.rub ? RUBRIQUES.filter(function (x) { return x[2] === A.rub; })[0] : rubDe(A.view);
  if (!r) return '';
  var mods = r[1].filter(peut);
  return '<div class="subnav"><a href="#/r/' + r[2] + '" class="fil">' + icg(r[3], 18) + esc(r[0]) + '</a>' + (mods.length > 1 || A.rub ? '<div class="tabs">' + mods.map(function (id) { return '<a href="#/' + id + '" class="' + (A.view === id && !A.rub ? 'on' : '') + '">' + nomMod(id) + '<span class="n" data-cpt="' + id + '" hidden></span></a>'; }).join('') + '</div>' : '') + '</div>';
}
function grilleRubriques() {
  return '<div class="rgrid">' + RUBRIQUES.filter(function (r) { return r[0] && r[1].some(peut); }).map(function (r) {
    return '<a class="rcard" href="#/r/' + r[2] + '"><span class="ric">' + icg(r[3], 26) + '</span><span class="rtx"><b>' + esc(r[0]) + '<span class="n" data-rcpt="' + r[2] + '" hidden></span></b><span>' + r[1].filter(peut).map(nomMod).join(' · ') + '</span></span></a>';
  }).join('') + '</div>';
}
function vueRubrique(m, slug) {
  var r = RUBRIQUES.filter(function (x) { return x[2] === slug; })[0];
  m.innerHTML = '<div class="head"><div><h1>' + esc(r[0]) + '</h1><p>' + esc(r[4]) + '</p></div></div><div class="pgrid">' + r[1].filter(peut).map(function (id) {
    return '<a class="pcard" href="#/' + id + '"><b>' + nomMod(id) + '<span class="n" data-cpt="' + id + '" hidden></span></b><span>' + esc(DESC_MOD[id] || '') + '</span><span class="go">Ouvrir →</span></a>';
  }).join('') + '</div>';
  if (A.cpt) Object.keys(A.cpt).forEach(function (k) { all('[data-cpt="' + k + '"]', m).forEach(function (e) { if (A.cpt[k]) { e.textContent = A.cpt[k]; e.hidden = false; } }); });
}
function entete(titre, sous, actions) {
  return '<div class="head"><div><h1>' + esc(titre) + '</h1>' + (sous ? '<p>' + sous + '</p>' : '') + '</div><div class="chips">' + (actions || '') + '</div></div>';
}

// ---------- Tableau de bord ----------
function vueAccueil(m) {
  var dans14 = new Date(Date.now() + 14 * 864e5);
  m.innerHTML = entete('Bonjour', 'Ce qui demande ton attention aujourd\'hui.') + grilleRubriques() + '<div class="kpis" id="kpis"><div class="skel"></div></div><div class="two"><div class="card"><div class="sect" style="margin-top:0">Les 14 prochains jours</div><div id="dash-evts" class="list"><div class="skel"></div></div></div><div class="grid"><div id="presence"></div><div class="card" id="dash-liens"></div></div></div>';
  var k = [];
  var P = [];
  if (peut('adherents')) P.push(q(sb.rpc('comptes_a_rattacher')).then(function (l) { var n = (l || []).length; k.push([n, 'compte' + (n > 1 ? 's' : '') + ' à rattacher', '#/adherents/rattacher', n > 0]); }));
  if (peut('annonces')) P.push(nb(sb.from('annonces').select('id', { count: 'exact', head: true }).eq('statut', 'attente')).then(function (n) { k.push([n, 'annonce' + (n > 1 ? 's' : '') + ' à valider', '#/annonces', n > 0]); }));
  if (peut('cordage')) {
    P.push(nb(sb.from('cordage_demandes').select('id', { count: 'exact', head: true }).eq('statut', 'attente')).then(function (n) { k.push([n, 'raquette' + (n > 1 ? 's' : '') + ' à corder', '#/cordage', false]); }));
    P.push(nb(sb.from('cordage_demandes').select('id', { count: 'exact', head: true }).eq('statut', 'fini')).then(function (n) { k.push([n, 'raquette' + (n > 1 ? 's' : '') + ' à récupérer', '#/cordage', false]); }));
  }
  if (peut('niveaux')) P.push(nb(sb.from('personnes').select('id', { count: 'exact', head: true }).eq('actif', true).is('niveau_club', null)).then(function (n) { k.push([n, 'joueur' + (n > 1 ? 's' : '') + ' sans niveau', '#/niveaux/adefinir', n > 0]); }));
  if (peut('arena')) P.push(nb(sb.from('arena_matchs').select('id', { count: 'exact', head: true }).eq('statut', 'propose')).then(function (n) { k.push([n, 'score' + (n > 1 ? 's' : '') + ' CLOC\'ARENA à valider', '#/arena', n > 0]); }));
  if (peut('adherents')) {
    P.push(nb(sb.from('personnes').select('id', { count: 'exact', head: true }).not('adoc_id', 'is', null).eq('actif', true)).then(function (n) { k.push([n, 'adhérents', '#/adherents', false]); }));
    P.push(nb(sb.from('personnes').select('id', { count: 'exact', head: true }).eq('cotisation_a_jour', false).eq('actif', true)).then(function (n) { k.push([n, 'cotisation' + (n > 1 ? 's' : '') + ' pas à jour', '#/adherents/impayes', n > 0]); }));
  }
  Promise.all(P.map(function (p) { return p.catch(function () { }); })).then(function () {
    $('kpis').innerHTML = k.map(function (x) { return '<a class="kpi' + (x[3] ? ' alerte' : '') + '" href="' + x[2] + '"><b>' + x[0] + '</b><span>' + x[1] + '</span></a>'; }).join('') || '';
  });
  q(sb.from('evenements').select('id, titre, type, debut, statut, inscription_ouverte, places_max, inscriptions(count)').gte('debut', new Date().toISOString()).lte('debut', dans14.toISOString()).order('debut')).then(function (l) {
    $('dash-evts').innerHTML = l.length ? l.map(function (e) {
      var n = e.inscriptions && e.inscriptions[0] ? e.inscriptions[0].count : 0, d = new Date(e.debut);
      return '<div class="it"><div><b>' + esc(e.titre) + '</b><div class="mut xs">' + esc(fmtJ(d)) + ' · ' + fmtH(d) + ' · ' + TYPES_EVT[e.type] + '</div></div><div class="chips">' +
        (e.statut !== 'prevu' ? '<span class="badge ' + (e.statut === 'annule' ? 'b-ko' : 'b-warn') + '">' + (e.statut === 'annule' ? 'Annulé' : 'Déplacé') + '</span>' : '') +
        (e.inscription_ouverte || n ? '<a class="badge" href="' + (e.type === 'seance' ? '#/arena/inscriptions/' : '#/inscriptions/') + e.id + '">' + n + (e.places_max ? '/' + e.places_max : '') + ' inscrit' + (n > 1 ? 's' : '') + '</a>' : '') + '</div></div>';
    }).join('') : '<div class="empty">Rien de prévu.</div>';
  }).catch(function () { $('dash-evts').innerHTML = '<div class="empty">Impossible de charger les événements.</div>'; });
  var liens = [];
  if (peut('actus')) liens.push('<a class="btn" href="#/actus/nouvelle">Publier une actu</a>');
  if (peut('evenements')) liens.push('<a class="btn navy" href="#/evenements/nouveau">Créer une séance CLOC\'ARENA</a>');
  if (peut('fetes')) liens.push('<a class="btn line" href="#/fetes">Événements</a>');
  if (peut('adherents')) liens.push('<a class="btn line" href="#/adherents">Chercher un adhérent</a>');
  $('dash-liens').innerHTML = '<div class="sect" style="margin-top:0">Raccourcis</div><div class="chips">' + liens.join('') + '</div>';
  presenceWidget($('presence'));
}

// ---------- Actus ----------
function vueActus(m, arg) {
  m.innerHTML = entete('Actus', 'Ce qui s\'affiche dans « Vie du club » et sur l\'accueil de l\'appli.', '<button class="btn" id="a-new">Nouvelle actu</button>') + '<div id="a-l"><div class="skel"></div></div>';
  $('a-new').onclick = function () { formActu(null); };
  var charger = function () {
    q(sb.from('publications').select('*, publication_groupes(groupe_id)').order('publie_le', { ascending: false }).limit(100)).then(function (l) {
      var now = new Date();
      $('a-l').innerHTML = l.length ? '<div class="tw"><table class="t"><thead><tr><th>Titre</th><th>Publiée</th><th>Visible par</th><th>État</th><th></th></tr></thead><tbody>' + l.map(function (a) {
        var exp = a.expire_le && new Date(a.expire_le) < now, fut = new Date(a.publie_le) > now;
        return '<tr class="click" data-a="' + a.id + '"><td><b>' + esc(a.titre) + '</b>' + (a.urgent ? ' <span class="badge b-ko">Urgent</span>' : '') + (a.epingle ? ' <span class="badge">Épinglée</span>' : '') + '<div class="mut xs">' + esc(String(a.texte || '').slice(0, 90)) + '</div></td>' +
          '<td class="small">' + esc(fmtJour(new Date(a.publie_le))) + '</td><td class="small">' + (a.visibilite === 'public' ? 'Tout le monde' : a.visibilite === 'connectes' ? 'Adhérents connectés' : (a.publication_groupes || []).map(function (g) { return esc(nomGroupe(g.groupe_id)); }).join(', ')) + '</td>' +
          '<td>' + (exp ? '<span class="badge">Expirée</span>' : fut ? '<span class="badge b-warn">Programmée</span>' : '<span class="badge b-ok">En ligne</span>') + '</td><td class="act"><button class="btn sm line" data-asup="' + a.id + '">Supprimer</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="card empty">Aucune actu pour le moment.</div>';
      all('[data-a]').forEach(function (tr) { tr.onclick = function (e) { if (e.target.closest('[data-asup]')) return; formActu(l.filter(function (x) { return x.id === tr.dataset.a; })[0]); }; });
      all('[data-asup]').forEach(function (b) { b.onclick = function () { if (confirm('Supprimer cette actu ?')) q(sb.from('publications').delete().eq('id', b.dataset.asup)).then(function () { toast('Actu supprimée'); charger(); }).catch(function () { toast('Suppression impossible'); }); }; });
    }).catch(function () { $('a-l').innerHTML = '<div class="card empty">Impossible de charger les actus.</div>'; });
  };
  var formActu = function (a) {
    a = a || { visibilite: 'public', publie_le: new Date().toISOString(), publication_groupes: [] };
    var gsel = (a.publication_groupes || []).map(function (g) { return g.groupe_id; }), pd = new Date(a.publie_le);
    panneau(a.id ? 'Modifier l\'actu' : 'Nouvelle actu', '<div class="stack">' +
      '<label class="l">Titre<input class="f" id="p-t" maxlength="120" value="' + esc(a.titre) + '"></label>' +
      '<label class="l">Texte<textarea class="f" id="p-x" rows="6">' + esc(a.texte) + '</textarea></label>' +
      '<div class="row2"><label class="l">Lien (facultatif)<input class="f" id="p-l" placeholder="https://…" value="' + esc(a.lien) + '"></label><label class="l">Image : adresse (facultatif)<input class="f" id="p-i" placeholder="https://…" value="' + esc(a.image_url) + '"></label></div>' +
      '<div class="row2"><label class="c"><input type="checkbox" id="p-u"' + (a.urgent ? ' checked' : '') + '>Urgent (bandeau rouge sur l\'accueil)</label><label class="c"><input type="checkbox" id="p-e"' + (a.epingle ? ' checked' : '') + '>Épingler en haut</label></div>' +
      '<div class="row2"><label class="l">Publier le<input class="f" type="date" id="p-d" value="' + isoJour(pd) + '"></label><label class="l">À quelle heure<input class="f" type="time" id="p-h" value="' + hhmm(pd) + '"></label></div>' +
      '<label class="l">Retirer automatiquement le (facultatif)<input class="f" type="date" id="p-exp" value="' + (a.expire_le ? isoJour(new Date(a.expire_le)) : '') + '"></label>' +
      '<label class="l">Visible par<select class="f" id="p-v"><option value="public"' + (a.visibilite === 'public' ? ' selected' : '') + '>Tout le monde</option><option value="connectes"' + (a.visibilite === 'connectes' ? ' selected' : '') + '>Adhérents connectés</option><option value="groupes"' + (a.visibilite === 'groupes' ? ' selected' : '') + '>Certains groupes</option></select></label>' +
      '<div id="p-gs"' + (a.visibilite === 'groupes' ? '' : ' hidden') + '>' + choixGroupes(gsel, 'pg') + '</div>' +
      '<label class="c"><input type="checkbox" id="p-n"' + (a.id ? '' : ' checked') + '>Envoyer aussi dans la messagerie des personnes concernées (avec notification)</label>' +
      '<div id="p-repw" style="margin-left:26px"' + (a.id ? ' hidden' : '') + '>' + blocReponse('p') + '</div>' +
      '<div class="chips"><button class="btn" id="p-ok">' + (a.id ? 'Enregistrer' : 'Publier') + '</button><button class="btn line" id="p-an">Annuler</button></div></div>', function (r) {
      lierChips(r);
      $('p-v').onchange = function () { $('p-gs').hidden = this.value !== 'groupes'; };
      lierReponse('p');
      $('p-n').onchange = function () { $('p-repw').hidden = !this.checked; };
      $('p-an').onclick = fermer;
      $('p-ok').onclick = function () {
        var titre = $('p-t').value.trim(); if (!titre) return toast('Il faut un titre');
        var vis = $('p-v').value, gs = lus(r, 'pg'); if (vis === 'groupes' && !gs.length) return toast('Choisis au moins un groupe');
        var lien = $('p-l').value.trim(), img = $('p-i').value.trim();
        if ((lien && !/^https?:\/\//.test(lien)) || (img && !/^https?:\/\//.test(img))) return toast('Les adresses doivent commencer par https://');
        var pub = combine($('p-d').value, $('p-h').value) || new Date();
        var row = { titre: titre, texte: $('p-x').value.trim() || null, lien: lien || null, image_url: img || null, urgent: $('p-u').checked, epingle: $('p-e').checked,
          visibilite: vis, publie_le: pub.toISOString(), expire_le: $('p-exp').value ? combine($('p-exp').value, '23:59').toISOString() : null };
        if (!a.id) row.auteur = A.user.id;
        $('p-ok').disabled = true;
        var save = a.id ? q(sb.from('publications').update(row).eq('id', a.id).select('id').single()) : q(sb.from('publications').insert(row).select('id').single());
        var idPub;
        save.then(function (r2) {
          idPub = r2.id;
          return q(sb.from('publication_groupes').delete().eq('publication_id', r2.id)).then(function () {
            return vis === 'groupes' ? q(sb.from('publication_groupes').insert(gs.map(function (g) { return { publication_id: r2.id, groupe_id: g }; }))) : null;
          });
        }).then(function () {
          if ($('p-n').checked) { var rp = lireReponse('p'); diffuser({ titre: (row.urgent ? '⚠️ ' : '') + titre, texte: row.texte || titre, cible: vis === 'groupes' ? 'groupes' : 'tous', groupes: vis === 'groupes' ? gs : null, lien: '#/actu/' + idPub, source: 'actu', repondre: rp.repondre, repMode: rp.repMode, repUser: rp.repUser }); }
          toast(a.id ? 'Actu modifiée' : 'Actu publiée'); fermer(); charger();
        }).catch(function () { toast('Enregistrement impossible'); $('p-ok').disabled = false; });
      };
    });
  };
  chargerGroupes().then(function () { charger(); if (arg === 'nouvelle') formActu(null); });
}

// ---------- Événements et séances ----------
var EVF = { quand: 'avenir', type: '' };
function vueEvenements(m, arg, O) {
  O = O || { titre: 'CLOC\'ARENA organisation', sous: 'Les séances CLOC\'ARENA : dates, groupes, places et inscriptions. Elles apparaissent dans l\'agenda des familles.', types: ['seance'], def: 'seance', btn: 'Nouvelle séance' };
  var avant = O.retour ? '<a class="fil" href="' + O.retour + '">← Événements</a>' : '';
  m.innerHTML = avant + entete(O.titre, O.sous, '<button class="btn" id="e-new">' + esc(O.btn || 'Nouvel événement') + '</button>') + (O.haut || '') +
    '<div class="toolbar"><div class="chips">' + [['avenir', 'À venir'], ['passes', 'Passés']].map(function (x) { return '<button class="chip' + (EVF.quand === x[0] ? ' on' : '') + '" data-eq="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    (O.types.length < 2 ? '</div><div id="e-l"><div class="skel"></div></div>' : '<select class="f" id="e-ty" style="width:auto"><option value="">Tous les types</option>' + O.types.map(function (k) { return '<option value="' + k + '"' + (EVF.type === k ? ' selected' : '') + '>' + TYPES_EVT[k] + '</option>'; }).join('') + '</select></div><div id="e-l"><div class="skel"></div></div>');
  all('[data-eq]').forEach(function (b) { b.onclick = function () { EVF.quand = b.dataset.eq; vueEvenements(m, arg, O); }; });
  if ($('e-ty')) $('e-ty').onchange = function () { EVF.type = this.value; charger(); };
  $('e-new').onclick = function () { if (O.assistant !== undefined) assistantEvenement(O.assistant || null); else formEvt(null); };
  var EV = [];
  var charger = function () {
    var r = sb.from('evenements').select('*, evenement_groupes(groupe_id), inscriptions(count), participations(reponse), evenement_quotas(groupe_id, places)');
    var now = new Date().toISOString();
    // Un événement passe dans « Passés » le lendemain de sa date : jamais dans les deux listes
    var minuit = new Date(); minuit.setHours(0, 0, 0, 0);
    r = EVF.quand === 'avenir' ? r.gte('debut', minuit.toISOString()).order('debut') : r.lt('debut', minuit.toISOString()).order('debut', { ascending: false }).limit(100);
    r = r.in('type', O.types);
    if (O.circuit) r = r.eq('circuit', O.circuit);
    if (EVF.type && O.types.indexOf(EVF.type) >= 0 && O.types.length > 1) r = r.eq('type', EVF.type);
    var avecPages = O.types.indexOf('animation') >= 0;
    Promise.all([q(r), avecPages ? q(sb.from('fetes').select('*').order('debut')).catch(function () { return []; }) : [], avecPages ? q(sb.from('fete_participations').select('edition, annule')).catch(function () { return []; }) : []]).then(function (R) {
      var l = R[0], FTP = R[1] || [], PART = R[2] || [];
      EV = l;
      var nbFam = function (ed) { return PART.filter(function (x) { return x.edition === ed && !x.annule; }).length; };
      var pageDe = function (ed) { return FTP.filter(function (f) { return f.edition === ed; })[0]; };
      // Pages pas encore reliées à l'agenda (anciennes) : une ligne avec « Mettre dans l'agenda »
      var reliees = l.map(function (e) { return e.fete_edition; }).filter(Boolean);
      var minuitP = new Date(); minuitP.setHours(0, 0, 0, 0);
      var seules = FTP.filter(function (f) { var d = new Date(f.debut); return reliees.indexOf(f.edition) < 0 && (EVF.quand === 'avenir' ? d >= minuitP : d < minuitP); });
      $('e-l').innerHTML = l.length || seules.length ? '<div class="tw"><table class="t"><thead><tr><th>Date</th><th>Événement</th><th>Groupes</th><th>Inscrits</th><th>État</th><th></th></tr></thead><tbody>' + l.map(function (e) {
        var d = new Date(e.debut), n = e.inscriptions && e.inscriptions[0] ? e.inscriptions[0].count : 0;
        var gs = groupesEvt(e).map(function (g) { return esc(nomGroupe(g).replace("CLOC'ARENA ", '')); }).join(', ');
        return '<tr class="click" data-e="' + e.id + '"><td class="small" style="white-space:nowrap"><b>' + esc(fmtJ(d)) + '</b><br>' + fmtH(d) + (e.fin ? ' – ' + fmtH(new Date(e.fin)) : '') + '</td>' +
          '<td><b>' + esc(e.titre) + '</b>' + (e.affiche_url ? ' <span title="Affiche en ligne">🖼️</span>' : '') + '<div class="mut xs">' + TYPES_EVT[e.type] + (e.fete_edition ? ' · avec page' : '') + (e.lieu ? ' · ' + esc(e.lieu) : '') + (e.encadrant ? ' · ' + esc(e.encadrant) : '') + '</div></td><td class="small">' + (gs || (e.public ? 'Public' : '—')) + '</td>' +
          '<td class="small" style="white-space:nowrap">' + (e.fete_edition && pageDe(e.fete_edition) ? (function () { var n = nbFam(e.fete_edition), adu = pageDe(e.fete_edition).public_cible === 'adultes'; return '<a href="#/fetes/' + encodeURIComponent(e.fete_edition) + '" title="Confirmations de venue sur la page">' + n + (adu ? ' adhérent' : ' famille') + (n > 1 ? 's' : '') + '</a>' + (pageDe(e.fete_edition).tombola_ouverte ? '<div class="xs mut">+ tombola</div>' : ''); })() : !e.inscription_ouverte && (e.participations || []).length ? '<span title="Réponses « Je participe »"><b style="color:var(--ok)">✓ ' + e.participations.filter(function (x) { return x.reponse === 'oui'; }).length + '</b> · <span style="color:var(--ko)">✗ ' + e.participations.filter(function (x) { return x.reponse === 'non'; }).length + '</span></span>' : e.inscription_ouverte ? '<a href="' + (O.circuit || e.type === 'seance' ? '#/arena/inscriptions/' : '#/inscriptions/') + e.id + '">' + n + ' inscrit' + (n > 1 ? 's' : '') + '</a><br><label class="xs mut" style="display:inline-flex;gap:4px;align-items:center">sur <input class="f" type="number" min="1" data-epl="' + e.id + '" value="' + esc(e.places_max) + '" placeholder="∞" title="Nombre de places (vide = illimité)" style="width:64px;min-height:32px;padding:2px 6px"> places</label>' + ((e.evenement_quotas || []).length ? '<div class="xs mut">' + e.evenement_quotas.map(function (x) { return esc(nomGroupe(x.groupe_id).replace("CLOC'ARENA ", '')) + ' ' + x.places; }).join(' · ') + '</div>' : '') : n ? '<a href="' + (O.circuit || e.type === 'seance' ? '#/arena/inscriptions/' : '#/inscriptions/') + e.id + '">' + n + '</a>' : '—') + '</td>' +
          '<td>' + (e.statut === 'annule' ? '<span class="badge b-ko">Annulé</span>' : e.statut === 'deplace' ? '<span class="badge b-warn">Déplacé</span>' : '<span class="badge b-ok">Prévu</span>') + '</td>' +
          '<td class="act">' + (e.fete_edition && pageDe(e.fete_edition) ? '<a class="btn sm" href="#/fetes/' + encodeURIComponent(e.fete_edition) + '" title="Qui vient, affiches, tombola, réglages de la page">Page</a> ' : '') + '<button class="btn sm line" data-eopt="' + e.id + '" title="Budget, affiche et page, à la une, prévenir">Options</button>' + (e.fete_edition ? '' : ' <button class="btn sm line" data-edup="' + e.id + '" title="Copier à la même heure la semaine suivante">+ 7 jours</button>') + '</td></tr>';
      }).join('') + seules.map(function (f) {
        var d = new Date(f.debut), n = nbFam(f.edition), adu = f.public_cible === 'adultes';
        return '<tr class="click" data-fp="' + esc(f.edition) + '"><td class="small" style="white-space:nowrap"><b>' + esc(fmtJ(d)) + '</b><br>' + fmtH(d) + (f.fin ? ' – ' + fmtH(new Date(f.fin)) : '') + '</td>' +
          '<td><b>' + esc(f.titre) + '</b><div class="mut xs">Animation · page' + (f.tombola_ouverte ? ' · tombola' : '') + ' · <span style="color:var(--ac)">pas encore dans l\'agenda</span></div></td><td class="small">' + ({ jeunes: 'Jeunes', adultes: 'Adultes', tous: 'Tout le club' }[f.public_cible || 'tous']) + '</td>' +
          '<td class="small"><a href="#/fetes/' + encodeURIComponent(f.edition) + '">' + n + (adu ? ' adhérent' : ' famille') + (n > 1 ? 's' : '') + '</a></td><td>' + (f.actif ? '<span class="badge b-ok">Prévu</span>' : '<span class="badge b-warn">Page masquée</span>') + '</td>' +
          '<td class="act"><a class="btn sm" href="#/fetes/' + encodeURIComponent(f.edition) + '">Page</a> <button class="btn sm line" data-fag="' + esc(f.edition) + '">Mettre dans l\'agenda</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="card empty">Aucun événement.</div>';
      all('[data-fag]').forEach(function (b) { b.onclick = function () { var f = pageDe(b.dataset.fag); b.disabled = true; evtDePage(f, true).then(function () { toast('« ' + f.titre + ' » est maintenant une animation de l\'agenda'); charger(); }).catch(function () { b.disabled = false; toast('Ajout impossible'); }); }; });
      all('[data-fp]').forEach(function (tr) { tr.onclick = function (ev) { if (ev.target.closest('a,button')) return; location.hash = '#/fetes/' + encodeURIComponent(tr.dataset.fp); }; });
      all('[data-epl]').forEach(function (inp) {
        inp.onchange = function () {
          var v = inp.value ? parseInt(inp.value, 10) : null;
          if (v !== null && !(v > 0)) { toast('Nombre de places invalide'); return; }
          q(sb.from('evenements').update({ places_max: v }).eq('id', inp.dataset.epl).select('id').single()).then(function () {
            EV.forEach(function (x) { if (x.id === inp.dataset.epl) x.places_max = v; }); toast(v ? v + ' places enregistrées' : 'Places illimitées');
          }).catch(function () { toast('Enregistrement impossible'); });
        };
      });
      all('[data-eopt]').forEach(function (b) { b.onclick = function () { optionsEvenement(EV.filter(function (x) { return x.id === b.dataset.eopt; })[0], formEvt); }; });
      all('[data-e]').forEach(function (tr) { tr.onclick = function (ev) { if (ev.target.closest('[data-edup],[data-eopt],a,[data-epl],label')) return; formEvt(EV.filter(function (x) { return x.id === tr.dataset.e; })[0]); }; });
      all('[data-edup]').forEach(function (b) { b.onclick = function () { dupliquer(EV.filter(function (x) { return x.id === b.dataset.edup; })[0]); }; });
    }).catch(function () { $('e-l').innerHTML = '<div class="card empty">Impossible de charger les événements.</div>'; });
  };
  var groupesEvt = function (e) { var ids = []; if (e.groupe_id) ids.push(e.groupe_id); (e.evenement_groupes || []).forEach(function (g) { if (ids.indexOf(g.groupe_id) < 0) ids.push(g.groupe_id); }); return ids; };
  var champsEvt = ['titre', 'type', 'debut', 'fin', 'lieu', 'encadrant', 'description', 'objectif', 'public', 'statut', 'inscription_ouverte', 'places_max', 'prix_euros', 'format', 'circuit'];
  var dupliquer = function (e) {
    var row = {}; champsEvt.forEach(function (k) { row[k] = e[k]; });
    row.debut = new Date(new Date(e.debut).getTime() + 7 * 864e5).toISOString(); if (e.fin) row.fin = new Date(new Date(e.fin).getTime() + 7 * 864e5).toISOString();
    row.statut = 'prevu'; row.created_by = A.user.id;
    q(sb.from('evenements').insert(row).select('id').single()).then(function (r) {
      var gs = groupesEvt(e); return gs.length ? q(sb.from('evenement_groupes').insert(gs.map(function (g) { return { evenement_id: r.id, groupe_id: g }; }))) : null;
    }).then(function () { toast('Copié au ' + fmtJ(new Date(row.debut))); charger(); }).catch(function () { toast('Copie impossible'); });
  };
  var formEvt = function (e) {
    var nouveau = !e; e = e || { type: O.def || 'seance', statut: 'prevu', public: true };
    var d = e.debut ? new Date(e.debut) : null, f = e.fin ? new Date(e.fin) : null, gsel = e.id ? groupesEvt(e) : [];
    var quotas = {};
    panneau(nouveau ? 'Nouvel événement' : 'Modifier l\'événement', '<div class="stack">' +
      '<label class="l">Titre<input class="f" id="v-t" maxlength="120" value="' + esc(e.titre) + '" placeholder="Ex. CLOC\'ARENA · Rassemblement"></label>' +
      '<div class="row2"><label class="l">Type<select class="f" id="v-ty">' + Object.keys(TYPES_EVT).map(function (k) { return '<option value="' + k + '"' + (e.type === k ? ' selected' : '') + '>' + TYPES_EVT[k] + '</option>'; }).join('') + '</select></label>' +
      '<label class="l">État<select class="f" id="v-st"><option value="prevu"' + (e.statut === 'prevu' ? ' selected' : '') + '>Prévu</option><option value="deplace"' + (e.statut === 'deplace' ? ' selected' : '') + '>Déplacé</option><option value="annule"' + (e.statut === 'annule' ? ' selected' : '') + '>Annulé</option></select></label></div>' +
      '<div class="row3"><label class="l">Date<input class="f" type="date" id="v-d" value="' + (d ? isoJour(d) : '') + '"></label><label class="l">Début<input class="f" type="time" id="v-h1" value="' + (d ? hhmm(d) : '') + '"></label><label class="l">Fin<input class="f" type="time" id="v-h2" value="' + (f ? hhmm(f) : '') + '"></label></div>' +
      '<label class="l">Se termine un autre jour (stage sur plusieurs jours)<input class="f" type="date" id="v-df" value="' + (f && d && isoJour(f) !== isoJour(d) ? isoJour(f) : '') + '"></label>' +
      '<div class="row2"><label class="l">Lieu<input class="f" id="v-l" value="' + esc(e.lieu) + '" placeholder="Ex. Intérieur (2 terrains)"></label><label class="l">Encadré par<input class="f" id="v-en" value="' + esc(e.encadrant) + '"></label></div>' +
      '<label class="l">Objectif / format (séances)<input class="f" id="v-o" value="' + esc(e.objectif) + '" placeholder="Ex. Flash match"></label>' +
      '<label class="l">Description<textarea class="f" id="v-x">' + esc(e.description) + '</textarea></label>' +
      '<div class="sect">Pour qui ?</div><span class="mut xs">Les familles des groupes choisis le verront dans leur agenda.</span>' + choixGroupes(gsel, 'eg') +
      '<label class="c"><input type="checkbox" id="v-p"' + (e.public ? ' checked' : '') + '>Visible par tout le monde (même sans compte)</label><span class="mut xs" id="v-p-n"></span>' +
      '<div class="sect">Inscriptions</div><label class="c"><input type="checkbox" id="v-io"' + (e.inscription_ouverte ? ' checked' : '') + '>Inscriptions ouvertes dans l\'appli</label>' +
      '<span class="mut xs">Places limitées : soit un total, soit par niveau (ex. 8 Rouge et 8 Violet), soit les deux.</span>' +
      '<div class="row2"><label class="l">Nombre de places au total (vide = illimité)<input class="f" type="number" min="1" id="v-pl" value="' + esc(e.places_max) + '"></label><label class="l">Prix en € (facultatif)<input class="f" inputmode="decimal" id="v-pr" value="' + esc(e.prix_euros == null ? '' : String(e.prix_euros).replace('.', ',')) + '"></label></div>' +
      '<div id="v-qt"></div>' +
      '<label class="c"><input type="checkbox" id="v-n">Prévenir les familles concernées (messagerie + notification)</label><textarea class="f" id="v-nm" rows="3" maxlength="4000" placeholder="Message aux familles" hidden></textarea>' +
      '<div class="chips"><button class="btn" id="v-ok">Enregistrer</button><button class="btn line" id="v-an">Annuler</button>' + (nouveau ? '' : '<button class="btn ko" id="v-sup">Supprimer</button>') + '</div></div>', function (r) {
      lierChips(r);
      // « Visible par tout le monde » l'emporte sur les groupes : pour un nouvel événement, la case se décoche dès qu'on choisit un groupe
      var publicChoisi = !nouveau;
      var majPublic = function () {
        var vise = lus(r, 'eg').length, c = $('v-p'); if (!c) return;
        if (!publicChoisi) c.checked = !vise;
        $('v-p-n').style.color = c.checked && vise ? 'var(--ko)' : '';
        $('v-p-n').textContent = c.checked ? (vise ? 'Attention : case cochée, tout le monde voit cet événement, même en dehors des groupes choisis.' : '')
          : vise ? 'Seules les familles concernées le voient, avec l\'encadrement du club.' : 'Tous les adhérents connectés le voient.';
      };
      $('v-p').onchange = function () { publicChoisi = true; majPublic(); };
      majPublic();
      // Places par niveau : une case par groupe choisi
      var majQuotas = function () {
        all('[data-qt]', r).forEach(function (i) { if (i.value) quotas[i.dataset.qt] = i.value; else delete quotas[i.dataset.qt]; });
        var gs = lus(r, 'eg');
        $('v-qt').innerHTML = gs.length > 1 ? '<div class="sect" style="margin-top:6px">Places par niveau (facultatif)</div><div class="chips" style="gap:10px">' + gs.map(function (g) {
          return '<label class="l" style="width:120px">' + esc(nomGroupe(g).replace("CLOC'ARENA ", '')) + '<input class="f" type="number" min="1" data-qt="' + g + '" value="' + esc(quotas[g] || '') + '" placeholder="∞"></label>';
        }).join('') + '</div>' : '';
      };
      r.addEventListener('change', function (ev) { if (ev.target.name === 'eg') { majQuotas(); majPublic(); } });
      if (e.id) q(sb.from('evenement_quotas').select('groupe_id, places').eq('evenement_id', e.id)).then(function (l) { (l || []).forEach(function (x) { quotas[x.groupe_id] = String(x.places); }); majQuotas(); }).catch(majQuotas); else majQuotas();
      var majMsg = function () {
        var st = $('v-st').value, t = $('v-t').value.trim(), dd = combine($('v-d').value, $('v-h1').value);
        $('v-nm').value = st === 'annule' ? 'Annulé : ' + t + (dd ? ' du ' + fmtJ(dd) : '') : st === 'deplace' ? 'Changement : ' + t + (dd ? ', maintenant le ' + fmtJ(dd) + ' à ' + fmtH(dd) : '') : 'Nouveau : ' + t + (dd ? ' le ' + fmtJ(dd) + ' à ' + fmtH(dd) : '');
      };
      $('v-n').onchange = function () { $('v-nm').hidden = !this.checked; if (this.checked) majMsg(); };
      $('v-st').onchange = function () { if (!nouveau && this.value !== e.statut && this.value !== 'prevu') { $('v-n').checked = true; $('v-nm').hidden = false; majMsg(); } };
      $('v-an').onclick = fermer;
      if ($('v-sup')) $('v-sup').onclick = function () {
        if (!confirm('Supprimer définitivement cet événement et ses inscriptions ? Pour prévenir les familles, mieux vaut le passer en « Annulé ».')) return;
        q(sb.from('evenements').delete().eq('id', e.id)).then(function () { toast('Événement supprimé'); fermer(); charger(); }).catch(function () { toast('Suppression impossible'); });
      };
      $('v-ok').onclick = function () {
        var titre = $('v-t').value.trim(); if (!titre) return toast('Il faut un titre');
        var deb = combine($('v-d').value, $('v-h1').value); if (!deb || !$('v-h1').value) return toast('Indique la date et l\'heure de début');
        var fin = $('v-h2').value ? combine($('v-df').value || $('v-d').value, $('v-h2').value) : null;
        if (fin && fin <= deb) return toast('La fin doit être après le début');
        var pl = $('v-pl').value ? parseInt($('v-pl').value, 10) : null, pr = $('v-pr').value ? parseFloat($('v-pr').value.replace(',', '.')) : null;
        if (pl !== null && !(pl > 0)) return toast('Nombre de places invalide');
        if (pr !== null && isNaN(pr)) return toast('Prix invalide');
        var gs = lus(r, 'eg');
        all('[data-qt]', r).forEach(function (i) { if (i.value) quotas[i.dataset.qt] = i.value; else delete quotas[i.dataset.qt]; });
        var qts = gs.filter(function (g) { return quotas[g]; }).map(function (g) { return { groupe_id: g, places: parseInt(quotas[g], 10) }; });
        if (qts.some(function (x) { return !(x.places > 0); })) return toast('Nombre de places par niveau invalide');
        var row = { titre: titre, type: $('v-ty').value, statut: $('v-st').value, debut: deb.toISOString(), fin: fin ? fin.toISOString() : null, lieu: $('v-l').value.trim() || null,
          encadrant: $('v-en').value.trim() || null, objectif: $('v-o').value.trim() || null, description: $('v-x').value.trim() || null, public: $('v-p').checked,
          inscription_ouverte: $('v-io').checked, places_max: pl, prix_euros: pr, groupe_id: null };
        if (nouveau && O.circuit) row.circuit = O.circuit;
        if (nouveau) row.created_by = A.user.id;
        $('v-ok').disabled = true;
        var id;
        (nouveau ? q(sb.from('evenements').insert(row).select('id').single()) : q(sb.from('evenements').update(row).eq('id', e.id).select('id').single())).then(function (x) {
          id = x.id; return q(sb.from('evenement_groupes').delete().eq('evenement_id', id));
        }).then(function () {
          return gs.length ? q(sb.from('evenement_groupes').insert(gs.map(function (g) { return { evenement_id: id, groupe_id: g }; }))) : null;
        }).then(function () {
          return q(sb.from('evenement_quotas').delete().eq('evenement_id', id));
        }).then(function () {
          return qts.length ? q(sb.from('evenement_quotas').insert(qts.map(function (x) { return { evenement_id: id, groupe_id: x.groupe_id, places: x.places }; }))) : null;
        }).then(function () {
          if (!nouveau && e.fete_edition) return q(sb.from('fetes').update({ titre: row.titre, debut: row.debut, fin: row.fin, lieu: row.lieu }).eq('edition', e.fete_edition)).catch(function () { });
        }).then(function () {
          if ($('v-n').checked) diffuser({ titre: (row.statut === 'annule' ? 'Annulé · ' : row.statut === 'deplace' ? 'Changement · ' : '') + titre, texte: $('v-nm').value.trim() || titre, cible: 'evenement', evt: id, lien: '#/evenement/' + id, source: 'seance' });
          toast('Événement enregistré'); fermer(); charger();
        }).catch(function () { toast('Enregistrement impossible'); $('v-ok').disabled = false; });
      };
    });
  };
  chargerGroupes().then(function () { charger(); if (arg === 'nouveau') formEvt(null); });
  if (O.apres) O.apres();
}

// ---------- Inscriptions ----------
function vueInscriptions(m, arg, F) {
  F = F || { titre: 'Inscriptions', base: '#/inscriptions/' };
  m.innerHTML = entete(F.titre, F.types ? 'Qui est inscrit, qui a payé, séance par séance.' : 'Qui est inscrit, qui a payé : stages, fête de Noël, animations, séances…') + '<div class="toolbar"><select class="f grow" id="i-ev"><option value="">Chargement…</option></select></div><div id="i-l"></div>';
  Promise.all([q(sb.from('evenements').select('id, titre, type, circuit, debut, places_max, prix_euros, inscription_ouverte, groupe_id, evenement_groupes(groupe_id), evenement_quotas(groupe_id, places), inscriptions(count)').gte('debut', new Date(Date.now() - 60 * 864e5).toISOString()).order('debut')), chargerPers()]).then(function (r) {
    var l = (r[0] || []).filter(function (e) { e.inscriptions = e.inscriptions || []; return (e.inscription_ouverte || (e.inscriptions[0] && e.inscriptions[0].count)) && (!F.types || F.types.indexOf(e.type) >= 0) && (!F.circuit || (e.circuit || 'tweener') === F.circuit); });
    var sel = arg || (l.filter(function (e) { return new Date(e.debut) > new Date(); })[0] || l[l.length - 1] || {}).id;
    $('i-ev').innerHTML = l.length ? l.map(function (e) { var n = e.inscriptions[0] ? e.inscriptions[0].count : 0; return '<option value="' + e.id + '"' + (e.id === sel ? ' selected' : '') + '>' + esc(fmtJ(new Date(e.debut)) + ' · ' + e.titre + ' (' + n + (e.places_max ? '/' + e.places_max : '') + ')') + '</option>'; }).join('') : '<option value="">Aucun événement avec inscriptions</option>';
    $('i-ev').onchange = function () { location.hash = F.base + this.value; };
    if (sel) liste(l.filter(function (e) { return e.id === sel; })[0] || r[0].filter(function (e) { return e.id === sel; })[0]);
  }).catch(function () { $('i-l').innerHTML = '<div class="card empty">Impossible de charger les inscriptions.</div>'; });
  var liste = function (ev) {
    if (!ev) return;
    Promise.all([q(sb.from('inscriptions').select('personne_id, statut, paye, created_at').eq('evenement_id', ev.id).order('created_at')), chargerGroupes()]).then(function (rr) {
      var ins = rr[0];
      var gids = [], qt = {}; if (ev.groupe_id) gids.push(ev.groupe_id); (ev.evenement_groupes || []).forEach(function (g) { if (gids.indexOf(g.groupe_id) < 0) gids.push(g.groupe_id); });
      (ev.evenement_quotas || []).forEach(function (x) { qt[x.groupe_id] = x.places; });
      var niveauDe = function (pid) { return gids.filter(function (g) { return A.pers.some(function (p) { return p.id === pid && (p.groupe_membres || []).some(function (m) { return m.groupe_id === g; }); }); })[0]; };
      var parNiv = gids.map(function (g) { var n = ins.filter(function (i) { return i.statut === 'inscrit' && niveauDe(i.personne_id) === g; }).length; return '<span class="badge" style="margin-right:6px">' + esc(nomGroupe(g).replace("CLOC'ARENA ", '')) + ' : ' + n + (qt[g] ? ' / ' + qt[g] : '') + '</span>'; }).join('');
      var pp = function (id) { return A.pers.filter(function (p) { return p.id === id; })[0] || { prenom: '?', nom: '' }; };
      var actifs = ins.filter(function (i) { return i.statut !== 'annule'; }), payes = actifs.filter(function (i) { return i.paye; }).length;
      $('i-l').innerHTML = '<div class="card" style="margin-bottom:12px"><span class="mut xs">Pour : </span>' + (gids.length ? parNiv : '<span class="badge">Tout le monde</span>') + '</div><div class="kpis"><div class="kpi"><b>' + actifs.length + (ev.places_max ? ' / ' + ev.places_max : '') + '</b><span>inscrits</span></div><div class="kpi"><b>' + payes + '</b><span>ont payé</span></div>' +
        (ev.prix_euros ? '<div class="kpi"><b>' + euros(payes * ev.prix_euros) + '</b><span>encaissé sur ' + euros(actifs.length * ev.prix_euros) + '</span></div>' : '') + '</div>' +
        '<div class="two"><div>' + (ins.length ? '<div class="tw"><table class="t"><thead><tr><th>Nom</th><th>Âge</th><th>État</th><th>Paiement</th><th></th></tr></thead><tbody>' + ins.map(function (i) {
          var p = pp(i.personne_id);
          return '<tr><td><b>' + esc(p.prenom + ' ' + p.nom) + '</b>' + (niveauDe(i.personne_id) ? '<div class="mut xs">' + esc(nomGroupe(niveauDe(i.personne_id)).replace("CLOC'ARENA ", '')) + '</div>' : '') + '</td><td class="small">' + age(p.date_naissance) + '</td><td>' + (i.statut === 'attente' ? '<span class="badge b-warn">Liste d\'attente</span>' : i.statut === 'annule' ? '<span class="badge">Annulé</span>' : '<span class="badge b-ok">Inscrit</span>') + '</td>' +
            '<td><label class="c"><input type="checkbox" data-ipaye="' + i.personne_id + '"' + (i.paye ? ' checked' : '') + '>' + (i.paye ? 'Payé' : 'À payer') + '</label></td><td class="act">' + (i.statut === 'attente' ? '<button class="btn sm line" data-ipass="' + i.personne_id + '">Passer inscrit</button> ' : i.statut === 'inscrit' ? '<button class="btn sm line" data-iatt="' + i.personne_id + '" title="Remettre en liste d\'attente">Mettre en attente</button> ' : '') + '<button class="btn sm ko" data-isup="' + i.personne_id + '">Retirer</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="card empty">Aucun inscrit pour le moment.</div>') +
        '</div><div class="card stack"><b>Ajouter une inscription</b><span class="mut xs">Pour une inscription faite au club house ou par téléphone.</span>' + CHERCHEUR + '<button class="btn line" id="i-csv">Exporter la liste (Excel)</button></div></div>';
      var maj = function (pid, champs, msg) { q(sb.from('inscriptions').update(champs).eq('evenement_id', ev.id).eq('personne_id', pid)).then(function () { toast(msg); liste(ev); }).catch(function () { toast('Action impossible'); }); };
      all('[data-ipaye]').forEach(function (c) { c.onchange = function () { maj(c.dataset.ipaye, { paye: c.checked }, c.checked ? 'Paiement noté' : 'Paiement retiré'); }; });
      all('[data-ipass]').forEach(function (b) { b.onclick = function () { maj(b.dataset.ipass, { statut: 'inscrit' }, 'Passé en inscrit'); }; });
      // Remise en liste d'attente (erreur de validation) : garde son rang ; la place libérée n'est donnée à personne automatiquement
      all('[data-iatt]').forEach(function (b) { b.onclick = function () { var p = pp(b.dataset.iatt); if (!confirm('Remettre ' + p.prenom + ' en liste d\'attente ?\n\n' + p.prenom + ' garde son rang dans la liste. La place libérée n\'est donnée à personne automatiquement : choisis ensuite qui « Passer inscrit ».')) return; q(sb.rpc('inscription_remettre_attente', { p_evenement: ev.id, p_personne: b.dataset.iatt })).then(function () { toast(p.prenom + ' remis(e) en liste d\'attente'); liste(ev); }).catch(function (e) { toast(e && e.message ? e.message : 'Action impossible'); }); }; });
      all('[data-isup]').forEach(function (b) { b.onclick = function () { if (confirm('Retirer cette inscription ?')) q(sb.from('inscriptions').delete().eq('evenement_id', ev.id).eq('personne_id', b.dataset.isup)).then(function () { toast('Inscription retirée'); liste(ev); }); }; });
      chercheurPers($('i-l'), function (p) {
        if (ins.some(function (i) { return i.personne_id === p.id; })) return toast(p.prenom + ' est déjà inscrit(e)');
        q(sb.from('inscriptions').insert({ evenement_id: ev.id, personne_id: p.id, created_by: A.user.id })).then(function () { toast(p.prenom + ' inscrit(e)'); liste(ev); }).catch(function () { toast('Inscription impossible'); });
      });
      $('i-csv').onclick = function () {
        csv('inscrits-' + isoJour(new Date(ev.debut)) + '.csv', [['Prénom', 'Nom', 'Âge', 'État', 'Payé']].concat(ins.map(function (i) { var p = pp(i.personne_id); return [p.prenom, p.nom, age(p.date_naissance), i.statut, i.paye ? 'oui' : 'non']; })));
      };
    });
  };
}

// ---------- Adhérents ----------
var ADF = { t: '', profil: '', groupe: '', impayes: false };
// À qui est ce compte ? Un adulte = son propre compte (il voit sa fiche + les mineurs de la famille). Un parent sans fiche = compte famille.
function choisirTitulaire(c, foyer, pid, apres) {
  var membres = foyer ? A.pers.filter(function (p) { return p.foyer_id === foyer; }) : A.pers.filter(function (p) { return p.id === pid; });
  var majeur = function (p) { return p.date_naissance ? age(p.date_naissance) >= 18 : p.profil !== 'jeune'; };
  var adultes = membres.filter(majeur), jeunes = membres.filter(function (p) { return !majeur(p); });
  panneau('Relier ' + c.email, '<div class="stack"><span class="mut small">' + (c.prenom ? 'Nom indiqué : <b>' + esc(c.prenom + ' ' + c.nom) + '</b>. ' : '') + 'À qui est ce compte ?</span>' +
    adultes.map(function (p) { return '<button class="btn line" data-tit="' + p.id + '" style="justify-content:flex-start">C\'est le compte de <b style="margin-left:4px">' + esc(p.prenom + ' ' + p.nom) + '</b></button>'; }).join('') +
    (foyer ? '<button class="btn line" data-tit="" style="justify-content:flex-start">Un parent qui n\'a pas de fiche adhérent</button>' :
      membres.filter(function (p) { return !majeur(p); }).map(function (p) { return '<button class="btn line" data-par="' + p.id + '" style="justify-content:flex-start">Un parent de <b style="margin-left:4px">' + esc(p.prenom + ' ' + p.nom) + '</b></button>'; }).join('')) +
    (jeunes.length ? '<span class="mut xs" style="margin-top:6px">Compte jeune (mineur avec son téléphone, accord des parents) :</span>' + jeunes.map(function (p) { return '<button class="btn line" data-tit="' + p.id + '" style="justify-content:flex-start">Compte jeune de <b style="margin-left:4px">' + esc(p.prenom + ' ' + p.nom) + '</b></button>'; }).join('') : '') +
    '<span class="mut xs">Un adulte voit sa propre fiche et les mineurs de sa famille. Un compte parent voit les mineurs (et les adultes qui n\'ont pas leur propre compte). Un compte jeune ne voit que sa propre fiche.</span></div>', function (r) {
    all('[data-tit]', r).forEach(function (b) { b.onclick = function () {
      q(sb.rpc('compte_definir', { p_user: c.user_id, p_foyer: foyer || null, p_personne: b.dataset.tit || null })).then(function () { toast('Compte relié'); fermer(); if (apres) apres(); }).catch(function () { toast('Action impossible'); });
    }; });
    all('[data-par]', r).forEach(function (b) { b.onclick = function () {
      q(sb.rpc('compte_definir_parent', { p_user: c.user_id, p_enfant: b.dataset.par })).then(function () { toast('Compte parent relié'); fermer(); chargerPers(true).then(function () { if (apres) apres(); }); }).catch(function () { toast('Action impossible'); });
    }; });
  });
}
// Tous les comptes de l'appli : qui voit qui, avec les exceptions réglées à la main
var CAF = { t: '' };
function comptesAppli(focus) {
  Promise.all([q(sb.rpc('comptes_liste')), chargerPers()]).then(function (r) {
    var L = r[0] || [], P = {}; A.pers.forEach(function (p) { P[p.id] = p; });
    var nomP = function (id) { var p = P[id]; return p ? p.prenom + ' ' + p.nom : '?'; };
    var mineur = function (p) { return p.date_naissance ? age(p.date_naissance) < 18 : p.profil === 'jeune'; };
    var rendu = function () {
      var t = norm(CAF.t).trim();
      var l = L.filter(function (c) { return !t || norm(c.email + ' ' + (c.prenom || '') + ' ' + (c.nom || '') + ' ' + (c.personne_id ? nomP(c.personne_id) : '') + ' ' + c.voit.map(nomP).join(' ')).indexOf(t) >= 0; });
      return '<input class="f" id="caf-q" placeholder="Chercher un compte, un nom…" value="' + esc(CAF.t) + '">' + l.map(function (c) {
        var fam = c.foyer_id ? A.pers.filter(function (p) { return p.foyer_id === c.foyer_id; }) : [];
        var cand = fam.concat(c.voit.filter(function (id) { return !fam.some(function (p) { return p.id === id; }); }).map(function (id) { return P[id]; }).filter(Boolean));
        return '<div class="card stack" style="gap:8px" data-caf="' + c.user_id + '"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><div><b class="small" style="word-break:break-all">' + esc(c.email) + '</b>' +
          '<div class="xs mut">' + (c.personne_id ? 'Compte de <b>' + esc(nomP(c.personne_id)) + '</b>' : c.foyer_id ? 'Compte famille (parent)' : 'Pas encore relié') + (c.prenom ? ' · nom indiqué : ' + esc(c.prenom + ' ' + c.nom) : '') + '</div></div>' +
          '<span style="display:flex;gap:6px"><button class="btn sm line" data-cft="' + c.user_id + '">' + (c.foyer_id || c.personne_id ? 'Changer' : 'Relier') + '</button><button class="btn sm ko" data-cfx="' + c.user_id + '">Supprimer</button></span></div>' +
          (cand.length ? '<div class="xs mut">Ce compte voit :</div><div class="chips" style="flex-wrap:wrap">' + cand.map(function (p) {
            var on = c.voit.indexOf(p.id) >= 0;
            return '<label class="chip' + (on ? ' on' : '') + '" style="cursor:pointer"><input type="checkbox" data-cfv="' + c.user_id + '|' + p.id + '"' + (on ? ' checked' : '') + ' hidden>' + esc(p.prenom + ' ' + p.nom) + (mineur(p) ? ' <span class="xs">(mineur)</span>' : '') + '</label>';
          }).join('') + '</div>' : '') +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><div data-cfa="' + c.user_id + '" style="flex:1;min-width:220px">' + CHERCHEUR.replace('Rechercher un adhérent (2 lettres minimum)', 'Lui faire voir quelqu\'un d\'autre…') + '</div>' +
          (c.exceptions ? '<button class="btn sm ghost" data-cfr="' + c.user_id + '">Revenir au réglage normal (' + c.exceptions + ' exception' + (c.exceptions > 1 ? 's' : '') + ')</button>' : '') + '</div></div>';
      }).join('') + (l.length ? '' : '<div class="card empty">Aucun compte.</div>');
    };
    panneau('Comptes de l\'appli (' + L.length + ')', '<div class="stack"><span class="mut small">Règle : un adulte a son propre compte et voit sa fiche + les mineurs de sa famille. Les messages, notifications et l\'agenda suivent la même règle. Coche ou décoche pour faire une exception.</span><div id="caf-l" class="stack">' + rendu() + '</div></div>', function (root) {
      var lier = function () {
        $('caf-q').oninput = function () { CAF.t = this.value; var pos = this.selectionStart; $('caf-l').innerHTML = rendu(); lier(); $('caf-q').focus(); $('caf-q').setSelectionRange(pos, pos); };
        all('[data-cft]', root).forEach(function (b) { b.onclick = function () {
          var c = L.filter(function (x) { return x.user_id === b.dataset.cft; })[0];
          if (c.foyer_id || c.personne_id) choisirTitulaire(c, c.foyer_id, c.personne_id, function () { comptesAppli(); });
          else { fermer(); comptesARattacher(); }
        }; });
        all('[data-cfv]', root).forEach(function (i) { i.onchange = function () {
          var x = i.dataset.cfv.split('|');
          q(sb.from('compte_visibilite').upsert({ user_id: x[0], personne_id: x[1], voit: i.checked })).then(function () { toast(i.checked ? 'Ajouté à ce compte' : 'Retiré de ce compte'); comptesAppli(); }).catch(function () { toast('Action impossible'); });
        }; });
        all('[data-cfx]', root).forEach(function (b) { b.onclick = function () { supprimerCompte(L.filter(function (x) { return x.user_id === b.dataset.cfx; })[0], function () { comptesAppli(); }); }; });
        all('[data-cfr]', root).forEach(function (b) { b.onclick = function () { q(sb.from('compte_visibilite').delete().eq('user_id', b.dataset.cfr)).then(function () { toast('Réglage normal rétabli'); comptesAppli(); }); }; });
        all('[data-cfa]', root).forEach(function (box) { chercheurPers(box, function (p) {
          q(sb.from('compte_visibilite').upsert({ user_id: box.dataset.cfa, personne_id: p.id, voit: true })).then(function () { toast(p.prenom + ' ajouté à ce compte'); comptesAppli(); });
        }); });
      };
      lier();
    });
  }).catch(function () { toast('Liste indisponible'); });
}

function supprimerCompte(c, apres) {
  if (!confirm('Supprimer le compte ' + c.email + ' ?\n\nLa personne ne pourra plus se connecter avec cette adresse (elle pourra en recréer un plus tard si besoin). Rien d\'autre n\'est effacé.')) return;
  q(sb.rpc('compte_supprimer', { p_user: c.user_id })).then(function () { toast('Compte supprimé'); if (apres) apres(); })
    .catch(function (e) { toast(String(e && e.message || '').indexOf('rôle') >= 0 ? 'Ce compte a un rôle : retire-le d\'abord' : 'Suppression impossible'); });
}
// Comptes créés dans l'appli mais pas encore reliés à une famille : nom déclaré + suggestions
function comptesARattacher() {
  Promise.all([q(sb.rpc('comptes_a_rattacher')), chargerPers()]).then(function (r) {
    var L = r[0] || [];
    var QUAL = { parent: 'Parent', adherent: 'Adhérent', les_deux: 'Parent et adhérent', coach: 'Coach', autre: 'Autre' };
    var mots = function (x) { return norm(x || '').split(/[^a-z]+/).filter(function (m) { return m.length > 1 && ['et', 'de', 'du', 'la', 'le', 'les'].indexOf(m) < 0; }); };
    var sugg = function (c) {
      var noms = mots(c.nom).concat(mots(c.enfants)), pre = mots(c.enfants).concat(mots(c.prenom)), mail = mots(String(c.email).split('@')[0]);
      var sc = {};
      A.pers.forEach(function (p) {
        var n = mots(p.nom), pr = mots(p.prenom), s2 = 0;
        if (n.some(function (m) { return noms.indexOf(m) >= 0; })) s2 += 3;
        if (n.some(function (m) { return mail.indexOf(m) >= 0 || String(c.email).toLowerCase().indexOf(m) >= 0 && m.length > 3; })) s2 += 2;
        if (pr.some(function (m) { return pre.indexOf(m) >= 0; })) s2 += 2;
        if (p.email && String(p.email).toLowerCase() === String(c.email).toLowerCase()) s2 += 10;
        if (s2 >= 3) { var k = p.foyer_id || p.id; sc[k] = sc[k] || { k: k, foyer: p.foyer_id, pid: p.id, s: 0, l: [] }; sc[k].s = Math.max(sc[k].s, s2); sc[k].l.push(p); }
      });
      return Object.keys(sc).map(function (k) { return sc[k]; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
    };
    var lier = function (c, x) { choisirTitulaire(c, x.foyer, x.pid, comptesARattacher); };
    panneau('Comptes à rattacher (' + L.length + ')', '<div class="stack"><span class="mut small">Ces personnes se sont connectées à l\'appli, mais leur adresse n\'est reliée à aucun adhérent. Elles indiquent leur nom à la première connexion : choisis la bonne famille, et leur agenda s\'affiche aussitôt.</span>' +
      (L.length ? L.map(function (c, i) {
        var sg = sugg(c);
        return '<div class="card stack" style="gap:8px"><div><b>' + (c.prenom ? esc(c.prenom + ' ' + c.nom) : '<span class="mut">Nom pas encore indiqué</span>') + '</b>' + (c.qualite ? ' <span class="badge">' + QUAL[c.qualite] + '</span>' : '') +
          '<div class="xs mut">' + esc(c.email) + ' · inscrit le ' + esc(fmtJour(new Date(c.created_at))) + '</div>' + (c.enfants ? '<div class="small">Enfants : <b>' + esc(c.enfants) + '</b></div>' : '') + '</div>' +
          (sg.length ? '<div class="stack" style="gap:6px"><span class="xs mut">Suggestions :</span>' + sg.map(function (x, j) { return '<button class="btn sm line" data-rsug="' + i + '|' + j + '" style="justify-content:flex-start;text-align:left">Relier à ' + (x.foyer ? 'la famille ' : '') + esc(x.l.map(function (p) { return p.prenom + ' ' + p.nom; }).join(', ')) + '</button>'; }).join('') + '</div>' : '') +
          '<div style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap"><div data-rch="' + i + '" style="flex:1;min-width:200px">' + CHERCHEUR + '</div><button class="btn sm ko" data-rsup="' + i + '">Supprimer ce compte</button></div></div>';
      }).join('') : '<div class="card empty">Tous les comptes sont rattachés. 👍</div>') + '</div>', function (root) {
      L.forEach(function (c, i) {
        var sg = sugg(c);
        all('[data-rsug^="' + i + '|"]', root).forEach(function (b) { b.onclick = function () { lier(c, sg[+b.dataset.rsug.split('|')[1]]); }; });
        var sup = root.querySelector('[data-rsup="' + i + '"]');
        if (sup) sup.onclick = function () { supprimerCompte(c, comptesARattacher); };
        var box = root.querySelector('[data-rch="' + i + '"]');
        if (box) chercheurPers(box, function (p) { if (confirm('Relier ' + c.email + ' à ' + (p.foyer_id ? 'la famille de ' : '') + p.prenom + ' ' + p.nom + ' ?')) lier(c, { foyer: p.foyer_id, pid: p.id }); });
      });
    });
  }).catch(function () { toast('Liste indisponible'); });
}

function vueAdherents(m, arg) {
  if (arg === 'impayes') ADF.impayes = true;
  setTimeout(function () { q(sb.rpc('comptes_a_rattacher')).then(function (l) { if ($('ad-ratn') && l && l.length) { $('ad-ratn').textContent = l.length; $('ad-ratn').hidden = false; } if (arg === 'rattacher') comptesARattacher(); }).catch(function () { }); });
  m.innerHTML = entete('Adhérents', 'Fiches, familles, groupes et cotisations.', '<button class="btn line" id="ad-cpt">Comptes de l\'appli</button><button class="btn line" id="ad-rat">Comptes à rattacher<span class="n" id="ad-ratn" hidden style="margin-left:6px"></span></button><button class="btn line" id="ad-csv">Exporter</button>' + (aRole(['direction', 'bureau', 'accueil']) ? '<button class="btn" id="ad-new">Nouvel adhérent</button>' : '')) +
    '<div class="toolbar"><input class="f grow" id="ad-q" placeholder="Rechercher un nom, un prénom…" value="' + esc(ADF.t) + '">' +
    '<select class="f" id="ad-p" style="width:auto"><option value="">Jeunes et adultes</option><option value="jeune"' + (ADF.profil === 'jeune' ? ' selected' : '') + '>Jeunes</option><option value="adulte"' + (ADF.profil === 'adulte' ? ' selected' : '') + '>Adultes</option></select>' +
    '<select class="f" id="ad-g" style="width:auto"><option value="">Tous les groupes</option></select>' +
    '<label class="c"><input type="checkbox" id="ad-i"' + (ADF.impayes ? ' checked' : '') + '>Cotisation pas à jour</label></div><div id="ad-l"><div class="skel"></div></div>';
  var filtrer = function () {
    var t = norm(ADF.t).trim();
    return A.pers.filter(function (p) {
      return p.actif !== false && (!t || norm(p.prenom + ' ' + p.nom + ' ' + p.nom + ' ' + p.prenom).indexOf(t) >= 0) && (!ADF.profil || p.profil === ADF.profil) &&
        (!ADF.groupe || (p.groupe_membres || []).some(function (g) { return g.groupe_id === ADF.groupe; })) && (!ADF.impayes || !p.cotisation_a_jour);
    });
  };
  var dessiner = function () {
    var l = filtrer();
    $('ad-l').innerHTML = '<p class="mut small">' + l.length + ' personne' + (l.length > 1 ? 's' : '') + '</p>' + (l.length ? '<div class="tw"><table class="t"><thead><tr><th>Nom</th><th>Âge</th><th>Cours</th><th>Groupes</th><th>Cotisation</th></tr></thead><tbody>' + l.slice(0, 400).map(function (p) {
      var gs = (p.groupe_membres || []).map(function (g) { return nomGroupe(g.groupe_id); }).filter(function (n) { return n !== 'Jeunes' && n !== 'Adultes' && n.indexOf('Galaxie') < 0 && n.indexOf('cours') < 0; });
      return '<tr class="click" data-p="' + p.id + '"><td><b>' + esc(p.nom) + '</b> ' + esc(p.prenom) + (p.arena_id ? ' <span class="badge">Arena</span>' : '') + '</td><td class="small">' + age(p.date_naissance) + '</td><td class="small mut">' + esc(String(p.cours || '').split(' | ')[0]) + '</td>' +
        '<td class="small">' + esc(gs.map(function (n) { return n.replace("CLOC'ARENA ", ''); }).join(', ')) + '</td><td>' + (p.cotisation_a_jour ? '<span class="badge b-ok">À jour</span>' : '<span class="badge b-ac">Pas à jour</span>') + '</td></tr>';
    }).join('') + '</tbody></table></div>' : '<div class="card empty">Personne ne correspond.</div>');
    all('[data-p]').forEach(function (tr) { tr.onclick = function () { fiche(tr.dataset.p); }; });
  };
  var fiche = function (id) {
    var p = A.pers.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    Promise.all([
      p.foyer_id ? q(sb.from('personnes').select('id, prenom, nom, date_naissance').eq('foyer_id', p.foyer_id)) : Promise.resolve([p]),
      p.foyer_id ? q(sb.from('acces_emails').select('email, personne_id').eq('foyer_id', p.foyer_id)) : Promise.resolve([]),
      p.foyer_id ? q(sb.from('comptes').select('email, created_at').eq('foyer_id', p.foyer_id)) : Promise.resolve([])
    ]).then(function (r) {
      var estNiv = function (id) { var g = A.groupes.filter(function (x) { return x.id === id; })[0]; return g && g.type === 'niveau'; };
      var gsel = (p.groupe_membres || []).map(function (g) { return g.groupe_id; }).filter(function (id) { return !estNiv(id); });
      panneau(p.prenom + ' ' + p.nom, '<div class="stack">' +
        '<div class="card small">' + (p.date_naissance ? 'Né(e) le ' + esc(fmtJour(new Date(p.date_naissance + 'T12:00:00'))) + ' · ' + age(p.date_naissance) + ' ans<br>' : '') + (p.adoc_id ? 'Licence ' + esc(p.adoc_id) + '<br>' : '') + (p.email ? 'Mail : ' + esc(p.email) + '<br>' : '') + (p.cours ? 'Cours ADOC : ' + esc(p.cours) : '') + '</div>' +
        '<label class="c"><input type="checkbox" id="f-c"' + (p.cotisation_a_jour ? ' checked' : '') + '>Cotisation à jour</label>' +
        '<label class="l">Niveau CLOC\'ARENA' + (aRole('direction') ? '' : ' (modifiable par la direction sportive)') + '<select class="f" id="f-n"' + (aRole('direction') ? '' : ' disabled') + '><option value="">Aucun</option>' + ['Blanc', 'Violet', 'Rouge', 'Orange', 'Vert', 'Jaune'].map(function (n) { return '<option' + (p.niveau_arena === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' +
        '<div class="sect">Fiche joueur</div><div class="row3"><label class="l">Niveau club' + selectBareme('f-nc', p.niveau_club, !aRole('direction')) + '</label><label class="l">Classement FFT<input class="f" id="f-fft" maxlength="8" placeholder="Ex. 30/2" value="' + esc(p.classement_fft || '') + '"' + (aRole('direction') ? '' : ' disabled') + '></label><label class="l">Meilleur classement<input class="f" id="f-fftm" maxlength="8" placeholder="Ex. 30/1" value="' + esc(p.meilleur_classement_fft || '') + '"' + (aRole('direction') ? '' : ' disabled') + '></label></div>' +
        '<span class="mut xs">Visible sur la fiche joueur par les adhérents connectés (« Prénom N. », âge, niveau club, classement FFT, CLOC\'ARENA).</span>' +
        (p.photo_path && aRole('direction') ? '<div class="toolbar"><span class="small">Photo de profil ajoutée par la famille</span><button class="btn sm ko" id="f-phx">Retirer la photo</button></div>' : '') +
        '<div class="sect">Groupes</div><span class="mut xs">Le groupe CLOC\'ARENA suit automatiquement le niveau choisi au-dessus.</span>' + choixGroupes(gsel, 'fg', 'niveau') + '<button class="btn" id="f-ok">Enregistrer</button>' + '<div id="f-ic"></div>' + '<div id="f-adoc"></div>' +
        '<div class="sect">Famille</div><div class="card list">' + r[0].map(function (x) { return '<div class="it"><span>' + esc(x.prenom + ' ' + x.nom) + '</span><span class="mut xs">' + age(x.date_naissance) + ' ans</span></div>'; }).join('') + '</div>' +
        '<div class="sect">Adresses qui ouvrent l\'espace famille</div><div class="card list">' + (r[1].length ? r[1].map(function (a) {
          var c = r[2].filter(function (x) { return x.email === a.email; })[0];
          return '<div class="it"><span class="small">' + esc(a.email) + '<br><span class="mut xs">' + (c ? 'Connecté depuis le ' + esc(fmtJour(new Date(c.created_at))) : 'Jamais connecté') + '</span></span><button class="btn sm ko" data-fdel="' + esc(a.email) + '">Retirer</button></div>';
        }).join('') : '<div class="it mut small">Aucune adresse.</div>') + '</div>' +
        '<div class="toolbar"><input class="f grow" id="f-mail" type="email" placeholder="Ajouter une adresse (parent, joueur)"><button class="btn line" id="f-add">Ajouter</button></div>' +
        '<span class="mut xs">La personne se connecte ensuite à l\'appli avec cette adresse et voit toute la famille.</span></div>', function (root) {
        lierChips(root);
        if (peut('interclubs') && window.ICG_FICHE) window.ICG_FICHE($('f-ic'), p.id, { sb: sb, q: q, esc: esc, toast: toast });
        if (window.ADOC_FICHE) window.ADOC_FICHE($('f-adoc'), p.id, { sb: sb, q: q, esc: esc, toast: toast });
        $('f-ok').onclick = function () {
          var gs = lus(root, 'fg'), avant = gsel;
          var ajout = gs.filter(function (g) { return avant.indexOf(g) < 0; }), retrait = avant.filter(function (g) { return gs.indexOf(g) < 0; });
          $('f-ok').disabled = true;
          var ch = { cotisation_a_jour: $('f-c').checked }; if (aRole('direction') && ($('f-n').value || null) !== (p.niveau_arena || null)) ch.niveau_arena = $('f-n').value || null;
          if (aRole('direction')) { ch.niveau_club = $('f-nc').value || null; ch.classement_fft = $('f-fft').value.trim() || null; ch.meilleur_classement_fft = $('f-fftm').value.trim() || null; }
          q(sb.from('personnes').update(ch).eq('id', p.id)).then(function () {
            return ajout.length ? q(sb.from('groupe_membres').insert(ajout.map(function (g) { return { groupe_id: g, personne_id: p.id }; }))) : null;
          }).then(function () {
            return retrait.length ? q(sb.from('groupe_membres').delete().eq('personne_id', p.id).in('groupe_id', retrait)) : null;
          }).then(function () { toast('Fiche enregistrée'); return chargerPers(true); }).then(function () { fermer(); dessiner(); }).catch(function () { toast('Enregistrement impossible'); $('f-ok').disabled = false; });
        };
        if ($('f-phx')) $('f-phx').onclick = function () { if (confirm('Retirer la photo de profil ? La famille pourra en mettre une autre.')) q(sb.rpc('photo_definir', { p: p.id, chemin: null })).then(function () { toast('Photo retirée'); return chargerPers(true); }).then(function () { fiche(id); }).catch(function () { toast('Action impossible'); }); };
        all('[data-fdel]').forEach(function (b) { b.onclick = function () { if (confirm('Cette adresse ne pourra plus ouvrir l\'espace famille. Continuer ?')) q(sb.from('acces_emails').delete().eq('email', b.dataset.fdel)).then(function () { toast('Adresse retirée'); fiche(id); }); }; });
        $('f-add').onclick = function () {
          var mail = $('f-mail').value.trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return toast('Adresse invalide');
          if (!p.foyer_id) return toast('Cette personne n\'a pas de famille : crée-la d\'abord');
          q(sb.from('acces_emails').upsert({ email: mail, foyer_id: p.foyer_id })).then(function () { toast('Adresse ajoutée'); fiche(id); }).catch(function () { toast('Ajout impossible'); });
        };
      });
    });
  };
  var nouveau = function () {
    panneau('Nouvel adhérent', '<div class="stack"><div class="row2"><label class="l">Prénom<input class="f" id="n-p"></label><label class="l">Nom<input class="f" id="n-n"></label></div>' +
      '<div class="row3"><label class="l">Né(e) le<input class="f" type="date" id="n-d"></label><label class="l">Sexe<select class="f" id="n-s"><option value="F">Fille / femme</option><option value="M">Garçon / homme</option></select></label><label class="l">Licence (facultatif)<input class="f" id="n-l"></label></div>' +
      '<div class="sect">Famille</div><label class="c"><input type="radio" name="n-f" value="new" checked>Nouvelle famille</label><label class="c"><input type="radio" name="n-f" value="old">Ajouter à la famille d\'un adhérent</label>' +
      '<div id="n-old" hidden>' + CHERCHEUR + '<p class="small" id="n-fam"></p></div>' +
      '<label class="l">Adresse mail du parent ou de l\'adhérent (pour se connecter)<input class="f" type="email" id="n-m"></label>' +
      '<button class="btn" id="n-ok">Créer</button></div>', function (root) {
      var foyer = null;
      all('input[name="n-f"]', root).forEach(function (r) { r.onchange = function () { $('n-old').hidden = r.value !== 'old' || !r.checked; }; });
      chercheurPers(root, function (x) { foyer = x.foyer_id; $('n-fam').textContent = x.foyer_id ? 'Famille de ' + x.prenom + ' ' + x.nom : x.prenom + ' n\'a pas encore de famille.'; });
      $('n-ok').onclick = function () {
        var pr = $('n-p').value.trim(), no = $('n-n').value.trim().toUpperCase(), dn = $('n-d').value, mail = $('n-m').value.trim().toLowerCase();
        if (!pr || !no || !dn) return toast('Prénom, nom et date de naissance sont nécessaires');
        if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return toast('Adresse invalide');
        var vieux = root.querySelector('input[name="n-f"]:checked').value === 'old';
        if (vieux && !foyer) return toast('Choisis l\'adhérent dont tu rejoins la famille');
        var majeur = age(dn) >= 18;
        $('n-ok').disabled = true;
        var f = vieux ? Promise.resolve({ id: foyer }) : q(sb.from('foyers').insert({ nom: no, cle: 'M:' + (mail || (no + '-' + Date.now())) }).select('id').single());
        var pid;
        f.then(function (fo) {
          foyer = fo.id;
          return q(sb.from('personnes').insert({ prenom: pr, nom: no, date_naissance: dn, sexe: $('n-s').value, profil: majeur ? 'adulte' : 'jeune', foyer_id: foyer, adoc_id: $('n-l').value.trim() || null, email: majeur && mail ? mail : null, cotisation_a_jour: true, actif: true }).select('id').single());
        }).then(function (pe) {
          pid = pe.id;
          var g = groupeCle(majeur ? 'profil:adultes' : 'profil:jeunes');
          return g ? q(sb.from('groupe_membres').insert({ groupe_id: g.id, personne_id: pid })) : null;
        }).then(function () {
          return mail ? q(sb.from('acces_emails').upsert({ email: mail, foyer_id: foyer, personne_id: majeur ? pid : null })) : null;
        }).then(function () { toast(pr + ' ajouté(e)'); return chargerPers(true); }).then(function () { fermer(); fiche(pid); dessiner(); })
          .catch(function () { toast('Création impossible'); $('n-ok').disabled = false; });
      };
    });
  };
  Promise.all([chargerPers(), chargerGroupes()]).then(function () {
    $('ad-g').innerHTML = '<option value="">Tous les groupes</option>' + A.groupes.map(function (g) { return '<option value="' + g.id + '"' + (ADF.groupe === g.id ? ' selected' : '') + '>' + esc(g.nom) + '</option>'; }).join('');
    $('ad-q').oninput = function () { ADF.t = this.value; dessiner(); };
    $('ad-p').onchange = function () { ADF.profil = this.value; dessiner(); };
    $('ad-g').onchange = function () { ADF.groupe = this.value; dessiner(); };
    $('ad-i').onchange = function () { ADF.impayes = this.checked; dessiner(); };
    if ($('ad-new')) $('ad-new').onclick = nouveau;
    $('ad-rat').onclick = comptesARattacher;
    $('ad-cpt').onclick = function () { comptesAppli(); };
    $('ad-csv').onclick = function () {
      csv('adherents.csv', [['Nom', 'Prénom', 'Date de naissance', 'Âge', 'Profil', 'Licence', 'Cours', 'Groupes', 'Cotisation à jour']].concat(filtrer().map(function (p) {
        return [p.nom, p.prenom, p.date_naissance, age(p.date_naissance), p.profil, p.adoc_id, p.cours, (p.groupe_membres || []).map(function (g) { return nomGroupe(g.groupe_id); }).join(', '), p.cotisation_a_jour ? 'oui' : 'non'];
      })));
    };
    dessiner();
  }).catch(function () { $('ad-l').innerHTML = '<div class="card empty">Impossible de charger les adhérents.</div>'; });
}

// ---------- Mise à jour depuis ADOC ----------
// ADOC n'a pas d'accès direct pour les logiciels extérieurs : on dépose l'export Excel, l'outil compare et met à jour.
// Ce qui vient d'ADOC : identité, date de naissance, licence, mails, cours, solde. Tout le reste reste géré dans l'appli.
// Depuis le 17/12/2026 : toutes les autres colonnes sont aussi reprises dans « Infos ADOC » (adoc-infos.js, supabase/adoc-infos.sql),
// selon le réglage « Tout reprendre d'ADOC » ou les colonnes cochées ; la direction met aussi à jour les classements FFT.
var XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
function chargerXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = XLSX_URL; s.onload = function () { ok(window.XLSX); }; s.onerror = ko; document.head.appendChild(s); });
}
function cle(s) { return norm(s).replace(/[^a-z]/g, ''); }
function coursPropre(c) {
  if (!c) return null;
  var out = String(c).split(', A_').map(function (x) {
    x = x.trim().replace(/^A_/, '').replace(/\s*\((Adhérent|Réservation Mineur)\)\s*$/, '').replace(/\s+/g, ' ').trim();
    return x ? x.charAt(0) + x.slice(1).toLowerCase() : '';
  }).filter(Boolean);
  return out.length ? out.join(' | ') : null;
}
function lireAdoc(XLSX, buf) {
  var wb = XLSX.read(buf, { type: 'array', cellDates: true });
  var ws = wb.Sheets['Détaillé'] || wb.Sheets[wb.SheetNames.filter(function (n) { return /d.taill/i.test(n); })[0]] || wb.Sheets[wb.SheetNames[0]];
  var rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
  var hi = -1; for (var i = 0; i < Math.min(rows.length, 6); i++) { if (rows[i].indexOf('Licence') >= 0 && rows[i].indexOf('Nom') >= 0) { hi = i; break; } }
  if (hi < 0) throw new Error('format');
  var H = rows[hi], col = function (n) { return H.indexOf(n); };
  var C = { fam: col('Famille'), nom: col('Nom'), pre: col('Prénom'), civ: col('Civilité'), dn: col('Date Naiss.'), m1: col('Email'), m2: col('2eme Email'), lic: col('Licence'), cours: col('Enseignement (Cours)'), solde: col('Solde') };
  if (C.lic < 0 || C.nom < 0 || C.pre < 0) throw new Error('format');
  var date = function (v) {
    if (!v) return null;
    if (v instanceof Date) return isoJour(new Date(v.getTime() + 12 * 3600e3));
    var m = String(v).match(/^(\d{2})\/(\d{2})\/(\d{4})/); return m ? m[3] + '-' + m[2] + '-' + m[1] : null;
  };
  return rows.slice(hi + 1).filter(function (r) { return r[C.nom] && r[C.lic]; }).map(function (r) {
    var mail = function (k) { var v = C[k] >= 0 && r[C[k]] ? String(r[C[k]]).trim().toLowerCase() : ''; return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? v : null; };
    var m1 = mail('m1');
    return {
      licence: String(r[C.lic]).trim(), nom: String(r[C.nom]).trim(), prenom: String(r[C.pre]).trim(), sexe: r[C.civ] === 'Madame' ? 'F' : 'M',
      naiss: date(r[C.dn]), email: m1, email2: mail('m2'), cours: C.cours >= 0 ? coursPropre(r[C.cours]) : null,
      solde: C.solde >= 0 ? (parseFloat(r[C.solde]) || 0) : 0, foyerCle: r[C.fam] ? 'F:' + cle(r[C.fam]) : (m1 ? 'M:' + m1 : 'L:' + String(r[C.lic]).trim()),
      foyerNom: String(r[C.fam] || r[C.nom]).trim()
    };
  });
}
function vueAdoc(m) {
  m.innerHTML = entete('Mise à jour depuis ADOC', 'Dépose l\'export ADOC : l\'appli te montre les changements avant de les appliquer.') +
    '<div class="two"><div class="card stack"><b>1. Exporter depuis ADOC</b><span class="small">Dans ADOC : <b>Adhérents → Gestion → Résultats</b>, puis le bouton <b>Excel</b>. Tu obtiens un fichier <i>export.xls</i>.</span>' +
    '<b>2. Le déposer ici</b><input class="f" type="file" id="ad-f" accept=".xls,.xlsx"><div id="ad-r"></div></div>' +
    '<div class="card stack"><b>Ce que fait la mise à jour</b><span class="small">• Ajoute les nouveaux adhérents et leur famille.<br>• Met à jour nom, prénom, date de naissance, cours et cotisation (solde) des adhérents existants, retrouvés par leur licence.<br>• Ajoute les adresses mail qui ouvrent l\'espace famille.<br>• Range chacun dans les groupes de ses cours.</span>' +
    '<span class="small">• Reprend toutes les autres infos de l\'export (téléphones, adresse, licence, offres…) dans le bloc « Infos ADOC » de chaque fiche, selon le réglage ci-dessous.' + (aRole('direction') ? '<br>• Met à jour les classements FFT (le meilleur classement n\'est jamais dégradé).' : '') + '</span>' +
    '<b>Ce qu\'elle ne touche jamais</b><span class="small">Niveaux CLOC\'ARENA, points et matchs, autres groupes, rôles, cordage, inscriptions. Ce que tu gères dans l\'appli reste à toi. Une info corrigée dans l\'appli est gardée : si ADOC dit autre chose, elle apparaît dans « Différent d\'ADOC ».</span>' +
    '<span class="mut xs">Rien n\'est envoyé vers ADOC : les changements faits dans l\'appli restent dans l\'appli. Qui voit et qui modifie les infos ADOC : Administration › Rôles et accès. Les familles ne les voient jamais.</span></div></div>' +
    '<div class="two" style="margin-top:14px"><div class="card stack" id="ad-reg"><div class="skel"></div></div><div class="card stack" id="ad-ec"><div class="skel"></div></div></div>';
  adocReglages(); adocEcarts();
  $('ad-f').onchange = function () {
    var f = this.files[0]; if (!f) return;
    $('ad-r').innerHTML = '<div class="skel"></div>';
    Promise.all([chargerXlsx(), f.arrayBuffer(), chargerPers(true), chargerGroupes(true), q(sb.from('foyers').select('id, cle, nom')), q(sb.from('acces_emails').select('email, foyer_id'))]).then(function (r) {
      var lignes;
      try { lignes = lireAdoc(r[0], r[1]); } catch (e) { $('ad-r').innerHTML = '<p class="small" style="color:var(--ko)">Ce fichier ne ressemble pas à un export ADOC (feuille « Détaillé » avec une colonne « Licence »).</p>'; return; }
      var tout = null, fft = null;
      try { tout = window.ADOC_LIRE_TOUT ? window.ADOC_LIRE_TOUT(r[0], r[1]) : null; } catch (e) { tout = null; }
      if (aRole('direction')) { try { fft = lireFft(r[0], r[1]); } catch (e) { fft = null; } }
      comparer(lignes, r[4] || [], r[5] || [], tout, fft);
    }).catch(function () { $('ad-r').innerHTML = '<p class="small" style="color:var(--ko)">Lecture impossible. Vérifie ta connexion et réessaie.</p>'; });
  };
  var comparer = function (lignes, foyers, acces, tout, fft) {
    var parLic = {}, parNom = {}; A.pers.forEach(function (p) { if (p.adoc_id) parLic[p.adoc_id] = p; else parNom[cle(p.nom) + '|' + cle(p.prenom)] = p; });
    var nouveaux = [], lies = [], modifs = [], vus = {};
    lignes.forEach(function (l) {
      vus[l.licence] = true;
      var p = parLic[l.licence];
      if (!p) { var x = parNom[cle(l.nom) + '|' + cle(l.prenom)]; if (x) { lies.push({ l: l, p: x }); return; } nouveaux.push(l); return; }
      var d = [];
      if (p.nom !== l.nom) d.push('nom'); if (p.prenom !== l.prenom) d.push('prénom');
      if (l.naiss && p.date_naissance !== l.naiss) d.push('naissance');
      if ((p.cours || null) !== l.cours) d.push('cours');
      if (!!p.cotisation_a_jour !== (l.solde >= 0)) d.push(l.solde >= 0 ? 'cotisation réglée' : 'solde négatif');
      if (p.actif === false) d.push('réactivé');
      if (d.length) modifs.push({ l: l, p: p, d: d });
    });
    var partis = A.pers.filter(function (p) { return p.adoc_id && p.actif !== false && !vus[p.adoc_id]; });
    var mailsConnus = {}; acces.forEach(function (a) { mailsConnus[a.email] = 1; });
    var nbMails = 0; lignes.forEach(function (l) { [l.email, l.email2].forEach(function (mm) { if (mm && !mailsConnus[mm]) { mailsConnus[mm] = 1; nbMails++; } }); });
    var liste = function (t, arr, f) { return arr.length ? '<details' + (arr.length < 12 ? ' open' : '') + '><summary class="small"><b>' + t + ' (' + arr.length + ')</b></summary><div class="small mut" style="margin:6px 0 0 14px">' + arr.slice(0, 200).map(f).join('<br>') + '</div></details>' : ''; };
    $('ad-r').innerHTML = '<div class="kpis" style="margin:8px 0"><div class="kpi"><b>' + lignes.length + '</b><span>dans l\'export</span></div><div class="kpi"><b>' + (nouveaux.length + lies.length) + '</b><span>nouveaux</span></div><div class="kpi"><b>' + modifs.length + '</b><span>à mettre à jour</span></div><div class="kpi"><b>' + nbMails + '</b><span>nouvelles adresses</span></div></div>' +
      liste('Nouveaux adhérents', nouveaux, function (l) { return esc(l.prenom + ' ' + l.nom) + (l.cours ? ' · ' + esc(l.cours) : ''); }) +
      liste('Déjà dans l\'appli sans licence, rattachés à ADOC', lies, function (x) { return esc(x.l.prenom + ' ' + x.l.nom); }) +
      liste('Mises à jour', modifs, function (x) { return esc(x.l.prenom + ' ' + x.l.nom) + ' : ' + esc(x.d.join(', ')); }) +
      (partis.length ? liste('Dans l\'appli mais plus dans l\'export', partis, function (p) { return esc(p.prenom + ' ' + p.nom); }) + '<label class="c"><input type="checkbox" id="ad-partis">Les passer en « ancien adhérent » (ils disparaissent des listes, leur historique CLOC\'ARENA est gardé)</label><span class="mut xs">Ne coche que si ton export contient bien tous les adhérents de la saison.</span>' : '') +
      (tout ? '<p class="small">Infos ADOC : <b>' + tout.colonnes.length + ' colonnes</b> lues pour ' + tout.lignes.length + ' adhérents, reprises selon le réglage ci-dessous.</p>' : '') +
      (nouveaux.length + lies.length + modifs.length + nbMails + partis.length || tout ? '<button class="btn" id="ad-go">' + (nouveaux.length + lies.length + modifs.length + nbMails + partis.length ? 'Appliquer la mise à jour' : 'Mettre à jour les infos ADOC') + '</button>' : '<p class="small" style="color:var(--ok)">Tout est déjà à jour.</p>');
    if ($('ad-go')) $('ad-go').onclick = function () { appliquer(lignes, nouveaux, lies, modifs, $('ad-partis') && $('ad-partis').checked ? partis : [], foyers, tout, fft); };
  };
  var appliquer = function (lignes, nouveaux, lies, modifs, partis, foyers, tout, fft) {
    var b = $('ad-go'); b.disabled = true;
    var etape = function (t) { b.textContent = t; };
    var foyerDe = {}; foyers.forEach(function (f) { if (f.cle) foyerDe[f.cle] = f.id; });
    var jeune = function (dn) { return dn ? age(dn) < 18 : false; };
    var gJ = groupeCle('profil:jeunes'), gA = groupeCle('profil:adultes');
    var suite = Promise.resolve(), nbErr = 0, places = 0;
    var seq = function (arr, fn) { arr.forEach(function (x) { suite = suite.then(function () { return fn(x); }).catch(function () { nbErr++; }); }); };
    // 1. Familles manquantes
    var aCreer = {}; nouveaux.concat(lies.map(function (x) { return x.l; })).forEach(function (l) { if (!foyerDe[l.foyerCle]) aCreer[l.foyerCle] = l.foyerNom; });
    etape('Familles…');
    seq(Object.keys(aCreer), function (k) { return q(sb.from('foyers').insert({ cle: k, nom: aCreer[k] }).select('id').single()).then(function (f) { foyerDe[k] = f.id; }); });
    // 2. Nouveaux adhérents
    seq(nouveaux, function (l) {
      etape('Ajout de ' + l.prenom + '…');
      var j = jeune(l.naiss);
      return q(sb.from('personnes').insert({ adoc_id: l.licence, nom: l.nom, prenom: l.prenom, sexe: l.sexe, date_naissance: l.naiss, foyer_id: foyerDe[l.foyerCle], cours: l.cours, profil: j ? 'jeune' : 'adulte', email: j ? null : l.email, cotisation_a_jour: l.solde >= 0, actif: true }).select('id').single())
        .then(function (p) { var g = j ? gJ : gA; return g ? q(sb.from('groupe_membres').insert({ groupe_id: g.id, personne_id: p.id })) : null; });
    });
    // 3. Fiches existantes rattachées ou mises à jour (le niveau CLOC'ARENA n'est jamais touché)
    seq(lies, function (x) { var l = x.l; return q(sb.from('personnes').update({ adoc_id: l.licence, nom: l.nom, prenom: l.prenom, date_naissance: l.naiss || x.p.date_naissance, foyer_id: x.p.foyer_id || foyerDe[l.foyerCle], cours: l.cours, cotisation_a_jour: l.solde >= 0, actif: true }).eq('id', x.p.id)); });
    seq(modifs, function (x) { var l = x.l; etape('Mise à jour de ' + l.prenom + '…'); return q(sb.from('personnes').update({ nom: l.nom, prenom: l.prenom, date_naissance: l.naiss || x.p.date_naissance, cours: l.cours, cotisation_a_jour: l.solde >= 0, actif: true }).eq('id', x.p.id)); });
    seq(partis, function (p) { return q(sb.from('personnes').update({ actif: false }).eq('id', p.id)); });
    // 4. Adresses mail (ajout seulement) et groupes de cours
    suite = suite.then(function () {
      etape('Adresses et groupes…');
      return Promise.all([chargerPers(true), q(sb.from('acces_emails').select('email'))]);
    }).then(function (r) {
      var connus = {}; r[1].forEach(function (a) { connus[a.email] = 1; });
      var parLic = {}; A.pers.forEach(function (p) { if (p.adoc_id) parLic[p.adoc_id] = p; });
      var mails = [];
      lignes.forEach(function (l) { var p = parLic[l.licence]; if (!p || !p.foyer_id) return; [l.email, l.email2].forEach(function (mm) { if (mm && !connus[mm]) { connus[mm] = 1; mails.push({ email: mm, foyer_id: p.foyer_id }); } }); });
      var formules = {}; lignes.forEach(function (l) { String(l.cours || '').split(' | ').filter(Boolean).forEach(function (c) { formules[c] = 1; }); });
      // Formules retrouvées par leur nom ADOC d'origine (clé), même si le groupe a été renommé dans l'appli
      var manquants = Object.keys(formules).filter(function (n) { return !groupeCle('adoc:' + n); });
      return (mails.length ? q(sb.from('acces_emails').upsert(mails)) : Promise.resolve())
        .then(function () { return manquants.length ? q(sb.from('groupes').insert(manquants.map(function (n) { return { nom: A.groupes.some(function (g) { return g.nom === n; }) ? n + ' (ADOC)' : n, cle: 'adoc:' + n, type: 'cours', description: 'Formule de cours ADOC' }; }))) : null; })
        .then(function () { return chargerGroupes(true); })
        .then(function () {
          var ajouts = [], retraits = [];
          lignes.forEach(function (l) {
            var p = parLic[l.licence]; if (!p) return;
            var voulus = String(l.cours || '').split(' | ').filter(Boolean).map(function (n) { var g = groupeCle('adoc:' + n); return g && g.id; }).filter(Boolean);
            var actuels = (p.groupe_membres || []).map(function (g) { return g.groupe_id; }).filter(function (id) { var g = A.groupes.filter(function (x) { return x.id === id; })[0]; return g && (g.type === 'cours' || String(g.cle || '').indexOf('adoc:') === 0); });
            voulus.forEach(function (g) { if (actuels.indexOf(g) < 0) ajouts.push({ groupe_id: g, personne_id: p.id }); });
            actuels.forEach(function (g) { if (voulus.indexOf(g) < 0) retraits.push({ g: g, p: p.id }); });
          });
          var t = ajouts.length ? q(sb.from('groupe_membres').upsert(ajouts, { ignoreDuplicates: true })) : Promise.resolve();
          retraits.forEach(function (x) { t = t.then(function () { return q(sb.from('groupe_membres').delete().eq('groupe_id', x.g).eq('personne_id', x.p)); }); });
          return t;
        });
    }).then(function () {
      // Joueurs du planning qui attendaient d'être dans ADOC : placés dans leur créneau
      etape('Créneaux en attente…');
      return q(sb.from('creneaux_en_attente').select('id, nom_planning, groupe_id')).then(function (att) {
        var jeu = function (s) { return norm(s).replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' '); };
        var t = Promise.resolve();
        (att || []).forEach(function (a) {
          var k = jeu(a.nom_planning), p = A.pers.filter(function (x) { return x.actif !== false && jeu(x.nom + ' ' + x.prenom) === k; });
          if (p.length !== 1) return;
          t = t.then(function () { return q(sb.from('groupe_membres').upsert({ groupe_id: a.groupe_id, personne_id: p[0].id }, { ignoreDuplicates: true })); })
            .then(function () { places++; return q(sb.from('creneaux_en_attente').delete().eq('id', a.id)); });
        });
        return t;
      });
    }).catch(function () { nbErr++; });
    var resInfos = null, nbFft = 0, debutClt = new Date(Date.now() - 5000).toISOString();
    suite.then(function () { return chargerPers(true); }).then(function () {
      // 5. Infos ADOC complètes (toutes les colonnes reprises selon le réglage)
      if (!tout) return;
      etape('Infos ADOC…');
      var parLic = {}; A.pers.forEach(function (p) { if (p.adoc_id) parLic[String(p.adoc_id).trim()] = p.id; });
      var li = tout.lignes.filter(function (l) { return parLic[l.licence]; }).map(function (l) { return { id: parLic[l.licence], infos: l.infos }; });
      return q(sb.rpc('adoc_infos_importer', { p_colonnes: tout.colonnes, p_lignes: li })).then(function (r) { resInfos = r; }).catch(function () { nbErr++; });
    }).then(function () {
      // 6. Classements FFT (direction) : mêmes règles que « Import classements FFT »
      if (!fft) return;
      etape('Classements FFT…');
      var ch = fftChangements(fft).changes;
      if (!ch.length) return;
      return q(sb.rpc('fft_importer', { lignes: ch.map(function (x) { var o = { id: x.p.id, clt: x.clt, best: x.best }; if (x.niv !== undefined) o.niv = x.niv || ''; return o; }) }))
        .then(function () { nbFft = ch.length; return chargerPers(true); }).catch(function () { nbErr++; });
    }).then(function () {
      $('ad-r').innerHTML = '<p class="small" style="color:' + (nbErr ? 'var(--ko)' : 'var(--ok)') + '"><b>' + (nbErr ? 'Mise à jour faite, avec ' + nbErr + ' erreur' + (nbErr > 1 ? 's' : '') + '. Relance l\'import pour voir ce qui reste.' : 'Mise à jour terminée.') + '</b></p>' +
        '<span class="small">' + (nouveaux.length + lies.length) + ' nouveau' + (nouveaux.length + lies.length > 1 ? 'x' : '') + ', ' + modifs.length + ' mis à jour' + (partis.length ? ', ' + partis.length + ' passé' + (partis.length > 1 ? 's' : '') + ' en ancien adhérent' : '') + (places ? ', ' + places + ' placé' + (places > 1 ? 's' : '') + ' dans leur créneau du planning' : '') + '.</span>' +
        (resInfos ? '<span class="small">Infos ADOC à jour pour ' + resInfos.fiches + ' fiche' + (resInfos.fiches > 1 ? 's' : '') + (resInfos.ecarts ? ', <b>' + resInfos.ecarts + ' différence' + (resInfos.ecarts > 1 ? 's' : '') + ' avec l\'appli</b> à regarder ci-dessous' : '') + '.</span>' : '') +
        (nbFft ? '<span class="small">' + nbFft + ' classement' + (nbFft > 1 ? 's' : '') + ' FFT mis à jour.</span>' : '') +
        '<span class="mut xs">Pense à donner leur niveau CLOC\'ARENA aux nouveaux jeunes qui jouent le tournoi.</span>';
      adocEcarts();
      if (nbFft) recapClassements(debutClt, $('ad-r'));
    });
  };
}

// Réglage de l'import : « Tout reprendre d'ADOC » ou seulement les colonnes cochées
function adocReglages() {
  var box = $('ad-reg'); if (!box) return;
  Promise.all([q(sb.from('adoc_reglages').select('tout').eq('id', 1)), q(sb.from('adoc_colonnes').select('nom, groupe, ordre, importer').order('ordre'))]).then(function (r) {
    var tout = !(r[0] && r[0][0] && r[0][0].tout === false), cols = r[1] || [];
    var G = window.ADOC_GROUPES || [];
    box.innerHTML = '<b>Infos reprises d\'ADOC</b>' +
      '<label class="c"><input type="checkbox" id="adr-tout"' + (tout ? ' checked' : '') + '><b>Tout reprendre d\'ADOC</b></label>' +
      '<span class="mut xs">Cochée : toutes les colonnes de l\'export, même celles qu\'ADOC ajoutera plus tard. Décochée : seulement les colonnes cochées ci-dessous ; les autres sont effacées des fiches à la prochaine mise à jour.</span>' +
      '<div id="adr-cols"' + (tout ? ' hidden' : '') + '>' + (cols.length ? G.map(function (g) {
        var l = cols.filter(function (c) { return c.groupe === g[0]; }); if (!l.length) return '';
        return '<div class="sect" style="margin-top:10px">' + esc(g[1]) + ' <button class="btn sm line" data-adrg="' + g[0] + '" style="margin-left:6px">Tout cocher</button></div>' +
          l.map(function (c) { return '<label class="c small"><input type="checkbox" data-adrc="' + esc(c.nom) + '" data-g="' + c.groupe + '"' + (c.importer ? ' checked' : '') + '>' + esc(c.nom) + '</label>'; }).join('');
      }).join('') : '<p class="mut small">La liste des colonnes apparaît après une première mise à jour ADOC.</p>') + '</div>' +
      '<button class="btn" id="adr-ok">Enregistrer le réglage</button>';
    $('adr-tout').onchange = function () { $('adr-cols').hidden = this.checked; };
    all('[data-adrg]').forEach(function (b) { b.onclick = function () { var g = b.dataset.adrg; var l = all('[data-adrc][data-g="' + g + '"]'); var on = l.some(function (c) { return !c.checked; }); l.forEach(function (c) { c.checked = on; }); }; });
    $('adr-ok').onclick = function () {
      var b = this, t = $('adr-tout').checked, choisies = all('[data-adrc]').filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.adrc; });
      b.disabled = true;
      q(sb.rpc('adoc_reglages_enregistrer', { p_tout: t, p_colonnes: t ? null : choisies })).then(function () { toast('Réglage enregistré : il s\'applique à la prochaine mise à jour ADOC'); b.disabled = false; })
        .catch(function () { toast('Enregistrement impossible'); b.disabled = false; });
    };
  }).catch(function () { box.innerHTML = '<span class="mut small">Réglage indisponible (mise à jour de la base à faire).</span>'; });
}
// Infos corrigées dans l'appli qu'ADOC donne autrement : garder l'appli ou prendre ADOC
function adocEcarts() {
  var box = $('ad-ec'); if (!box) return;
  q(sb.rpc('adoc_ecarts')).then(function (l) {
    l = l || [];
    box.innerHTML = '<b>Différent d\'ADOC' + (l.length ? ' (' + l.length + ')' : '') + '</b>' + (l.length ? '<div class="list">' + l.slice(0, 200).map(function (x, i) {
      return '<div class="it"><span class="small"><b>' + esc(x.prenom + ' ' + x.nom) + '</b> · ' + esc(x.colonne) + '<br>Appli : ' + esc(x.appli || 'vide') + '<br>ADOC : ' + esc(x.adoc || 'vide') + '</span>' +
        '<span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><button class="btn sm line" data-ade="' + i + '|1">Garder l\'appli</button><button class="btn sm" data-ade="' + i + '|0">Prendre ADOC</button></span></div>';
    }).join('') + '</div>' : '<span class="mut small">Aucune différence : les infos corrigées dans l\'appli sont identiques à ADOC, ou ont déjà été tranchées.</span>');
    all('[data-ade]').forEach(function (b) { b.onclick = function () {
      var v = b.dataset.ade.split('|'), x = l[+v[0]]; b.disabled = true;
      q(sb.rpc('adoc_ecart_trancher', { p_personne: x.personne_id, p_colonne: x.colonne, p_garder: v[1] === '1' })).then(function () { toast(v[1] === '1' ? 'Valeur de l\'appli gardée' : 'Valeur d\'ADOC reprise'); adocEcarts(); })
        .catch(function () { toast('Enregistrement impossible'); b.disabled = false; });
    }; });
  }).catch(function () { box.innerHTML = '<span class="mut small">Liste indisponible.</span>'; });
}

// ---------- Groupes ----------
var OUVERTS = {}, LIEUX = {};
function vueGroupes(m) {
  m.innerHTML = entete('Groupes', 'Les groupes servent à cibler l\'agenda, les actus et les notifications.', '<button class="btn" id="g-new">Nouveau groupe</button>') + '<div id="g-l"><div class="skel"></div></div>';
  var dessiner = function () {
    var cpt = {}; A.pers.forEach(function (p) { (p.groupe_membres || []).forEach(function (g) { cpt[g.groupe_id] = (cpt[g.groupe_id] || 0) + 1; }); });
    $('g-l').innerHTML = Object.keys(TYPES_GRP).map(function (t) {
      var l = A.groupes.filter(function (g) { return g.type === t; }); if (!l.length) return '';
      var table = function (liste, sansJour) {
        return '<div class="tw"><table class="t"><tbody>' + liste.map(function (g) {
          var nom = sansJour ? String(g.nom).replace(/^\S+\s+/, '') : g.nom;
          return '<tr class="click" data-g="' + g.id + '"><td><span class="dot" style="background:' + esc(g.couleur || '#1f5a85') + ';margin-right:8px"></span><b>' + esc(nom) + '</b>' + (g.actif === false ? ' <span class="badge">Archivé</span>' : '') + '</td><td class="act small">' + (cpt[g.id] || 0) + ' membre' + ((cpt[g.id] || 0) > 1 ? 's' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      };
      var replie = function (titre, sous, contenu, ouvert) {
        return '<details class="card" style="padding:0;margin-bottom:8px"' + (ouvert ? ' open' : '') + '><summary style="padding:12px 16px;cursor:pointer;display:flex;align-items:center;gap:10px;list-style:none"><span class="gfl">▸</span><b style="flex:1">' + titre + '</b><span class="mut small">' + sous + '</span></summary><div style="padding:0 12px 12px">' + contenu + '</div></details>';
      };
      if (t === 'creneau') {
        var jours = {}, ext = function (g) { return /ext[ée]rieur/i.test((LIEUX[g.id] || '') + ' ' + g.nom); };
        l.forEach(function (g) { var j = String(g.nom).split(' ')[0]; (jours[j] = jours[j] || []).push(g); });
        Object.keys(jours).forEach(function (j) {
          var e = jours[j].filter(ext); if (!e.length || e.length === jours[j].length) return;
          var parts = {}; Object.keys(jours).forEach(function (k) { if (k === j) { parts[j + ' intérieur'] = jours[j].filter(function (g) { return !ext(g); }); parts[j + ' extérieur'] = e; } else parts[k] = jours[k]; });
          jours = parts;
        });
        return '<div class="sect">' + TYPES_GRP[t] + '</div>' + Object.keys(jours).map(function (j) {
          var n = jours[j].reduce(function (x, g) { return x + (cpt[g.id] || 0); }, 0);
          return replie(esc(j), jours[j].length + ' cours · ' + n + ' joueurs', table(jours[j], true), OUVERTS[j]);
        }).join('');
      }
      // Sous-catégories choisies dans la fiche des groupes (Interclub, Yvelinoises…) : un bloc repliable chacune
      var subs = {}, seuls = [];
      l.forEach(function (g) { if (g.sous_categorie) (subs[g.sous_categorie] = subs[g.sous_categorie] || []).push(g); else seuls.push(g); });
      if (Object.keys(subs).length) return '<div class="sect">' + TYPES_GRP[t] + '</div>' + Object.keys(subs).sort(function (a, b) { return a.localeCompare(b, 'fr'); }).map(function (s) {
        var n = subs[s].reduce(function (x, g) { return x + (cpt[g.id] || 0); }, 0);
        return replie(esc(s), subs[s].length + ' groupe' + (subs[s].length > 1 ? 's' : '') + ' · ' + n + ' membres', table(subs[s]), OUVERTS[s]);
      }).join('') + (seuls.length ? (seuls.length > 8 ? replie('Autres', seuls.length + ' groupes', table(seuls), OUVERTS['Autres']) : table(seuls)) : '');
      if (l.length > 8) return '<div class="sect">' + TYPES_GRP[t] + '</div>' + replie(TYPES_GRP[t], l.length + ' groupes', table(l), OUVERTS[t]);
      return '<div class="sect">' + TYPES_GRP[t] + '</div>' + table(l);
    }).join('');
    all('[data-g]').forEach(function (tr) { tr.onclick = function () { fiche(A.groupes.filter(function (g) { return g.id === tr.dataset.g; })[0]); }; });
    all('#g-l details').forEach(function (d) { d.ontoggle = function () { OUVERTS[d.querySelector('summary b').textContent] = d.open; }; });
  };
  var fiche = function (g, modele) {
    var nouveau = !g; g = g || modele || { type: 'activite', couleur: '#1f5a85', actif: true };
    var membres = nouveau ? [] : A.pers.filter(function (p) { return (p.groupe_membres || []).some(function (x) { return x.groupe_id === g.id; }); });
    var c = String(g.cle || ''), sys = c.indexOf('arena:') === 0 || c.indexOf('profil:') === 0, adoc = c.indexOf('adoc:') === 0;
    var sousCats = A.groupes.map(function (x) { return x.sous_categorie; }).filter(function (x, k, t) { return x && t.indexOf(x) === k; }).sort();
    var info = c.indexOf('arena:') === 0 ? 'Relié au niveau CLOC\'ARENA <b>' + esc(c.slice(6)) + '</b> : les joueurs de ce niveau y sont placés automatiquement. Tu peux changer le nom et la couleur librement ; la catégorie reste « Niveaux CLOC\'ARENA ».'
      : c.indexOf('profil:') === 0 ? 'Groupe rempli automatiquement à l\'ajout des adhérents. Tu peux changer le nom librement ; la catégorie reste « Profils ».'
      : adoc ? 'Formule ADOC d\'origine : <b>' + esc(c.slice(5)) + '</b>. Tu peux la renommer et la ranger comme tu veux : la mise à jour ADOC la reconnaît toujours et y range les adhérents.' : '';
    panneau(nouveau ? 'Nouveau groupe' : g.nom, '<div class="stack"><label class="l">Nom affiché<input class="f" id="gr-n" maxlength="120" value="' + esc(g.nom) + '"></label>' +
      (info ? '<div class="card small" style="background:var(--soft);border:0">' + info + '</div>' : '') +
      '<div class="row2"><label class="l">Catégorie<select class="f" id="gr-t"' + (sys ? ' disabled' : '') + '>' + Object.keys(TYPES_GRP).map(function (t) { return '<option value="' + t + '"' + (g.type === t ? ' selected' : '') + '>' + TYPES_GRP[t] + '</option>'; }).join('') + '</select></label>' +
      '<label class="l">Sous-catégorie (facultatif)<input class="f" id="gr-s" list="gr-sl" maxlength="40" value="' + esc(g.sous_categorie) + '" placeholder="Ex. Interclub, Galaxie, Stages…"><datalist id="gr-sl">' + sousCats.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></label></div>' +
      '<span class="mut xs" style="margin-top:-6px">Les groupes d\'une même sous-catégorie sont réunis sous une petite flèche dans les listes. Les créneaux sont déjà rangés par jour.</span>' +
      '<label class="l">Description (facultatif)<input class="f" id="gr-d" maxlength="200" value="' + esc(g.description) + '"></label>' +
      '<div class="row2"><label class="l">Couleur<input class="f" type="color" id="gr-c" value="' + esc(g.couleur || '#1f5a85') + '"></label><label class="c" style="margin-top:18px"><input type="checkbox" id="gr-a"' + (g.actif !== false ? ' checked' : '') + '>Actif (décoché = archivé, n\'apparaît plus dans les listes)</label></div>' +
      paletteGroupes() +
      '<div class="chips"><button class="btn" id="gr-ok">Enregistrer</button>' + (nouveau ? '' : '<button class="btn line" id="gr-dup">Dupliquer</button>') + (nouveau || sys ? '' : '<button class="btn ko" id="gr-x">Supprimer le groupe</button>') + '</div>' +
      (nouveau ? '' : '<div id="gr-liens-z" style="display:none"><div class="sect">Liens de discussion</div><div id="gr-liens"></div></div>') +
      (nouveau ? '' : '<div class="sect">Membres (' + membres.length + ')</div>' + CHERCHEUR + '<div class="card list">' + (membres.length ? membres.map(function (p) { return '<div class="it"><span>' + esc(p.prenom + ' ' + p.nom) + ' <span class="mut xs">' + age(p.date_naissance) + ' ans</span></span><button class="btn sm ko" data-grm="' + p.id + '">Retirer</button></div>'; }).join('') : '<div class="it mut">Aucun membre.</div>') + '</div>') + '</div>', function (root) {
      all('[data-gcoul]').forEach(function (b) { b.onclick = function () { $('gr-c').value = b.dataset.gcoul; all('[data-gcoul]').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
      if ($('gr-dup')) $('gr-dup').onclick = function () {
        // Copie des réglages (sans les membres ni le lien automatique ADOC / niveau) : il ne reste qu'à changer le nom
        fiche(null, { nom: g.nom + ' (copie)', type: g.type, couleur: g.couleur, actif: true, sous_categorie: g.sous_categorie, description: g.description });
        setTimeout(function () { var n = $('gr-n'); if (n) { n.focus(); n.select(); } });
      };
      $('gr-ok').onclick = function () {
        var row = { nom: $('gr-n').value.trim(), couleur: $('gr-c').value, actif: $('gr-a').checked, sous_categorie: $('gr-s').value.trim() || null, description: $('gr-d').value.trim() || null }; if (!row.nom) return toast('Il faut un nom');
        if (!sys) row.type = $('gr-t').value;
        if (A.groupes.some(function (x) { return x.id !== g.id && x.nom.toLowerCase() === row.nom.toLowerCase(); })) return toast('Un autre groupe porte déjà ce nom');
        (nouveau ? q(sb.from('groupes').insert(row)) : q(sb.from('groupes').update(row).eq('id', g.id))).then(function () { toast('Groupe enregistré'); return chargerGroupes(true); }).then(function () { fermer(); dessiner(); }).catch(function () { toast('Enregistrement impossible'); });
      };
      if ($('gr-x')) $('gr-x').onclick = function () {
        var msg = 'Supprimer définitivement « ' + g.nom + ' » ?' + (membres.length ? '\n\n' + membres.length + ' membre' + (membres.length > 1 ? 's en sont retirés' : ' en est retiré') + ' (les fiches des joueurs ne sont pas touchées).' : '') + '\n\nIl disparaît aussi des événements, actus et séances qui le visaient.' + (adoc ? '\n\nAttention : c\'est une formule ADOC, elle sera recréée à la prochaine mise à jour ADOC si des adhérents l\'ont encore. Pour la cacher, mieux vaut décocher « Actif ».' : '');
        if (!confirm(msg)) return;
        q(sb.from('groupes').delete().eq('id', g.id)).then(function () { toast('Groupe supprimé'); return Promise.all([chargerGroupes(true), chargerPers(true)]); }).then(function () { fermer(); dessiner(); }).catch(function () { toast('Suppression impossible'); });
      };
      if (nouveau) return;
      // Liens vers une discussion externe (WhatsApp…), écran partagé avec l'espace coach (22/12/2026)
      if ($('gr-liens')) LiensGroupe.editer($('gr-liens'), g.id, { zone: $('gr-liens-z'), sb: sb, q: q, esc: esc, toast: toast });
      var recharger = function () { return chargerPers(true).then(function () { fiche(g); dessiner(); }); };
      chercheurPers(root, function (p) { q(sb.from('groupe_membres').insert({ groupe_id: g.id, personne_id: p.id })).then(function () { toast(p.prenom + ' ajouté(e)'); recharger(); }).catch(function () { toast('Déjà dans le groupe ?'); }); },
        function (p) { return !(p.groupe_membres || []).some(function (x) { return x.groupe_id === g.id; }); });
      all('[data-grm]').forEach(function (b) { b.onclick = function () { q(sb.from('groupe_membres').delete().eq('groupe_id', g.id).eq('personne_id', b.dataset.grm)).then(function () { toast('Retiré du groupe'); recharger(); }); }; });
      if (g.type === 'creneau') horaireCreneau(root, g);
    });
  };
  // Couleurs proposées sous le sélecteur : celles déjà utilisées par les groupes (plus besoin de retaper le code)
  var paletteGroupes = function () {
    var vu = {}, l = [];
    A.groupes.map(function (x) { return x.couleur; }).forEach(function (h) {
      h = String(h || '').toLowerCase(); if (/^#[0-9a-f]{6}$/.test(h) && !vu[h]) { vu[h] = 1; l.push(h); }
    });
    if (!l.length) return '';
    return '<div class="l">Couleurs déjà utilisées<div class="chips" style="margin-top:4px">' + l.slice(0, 24).map(function (h) {
      return '<button type="button" class="chip" data-gcoul="' + h + '" title="' + h + '" aria-label="Couleur ' + h + '" style="min-width:34px;padding:4px"><span style="display:inline-block;width:22px;height:22px;border-radius:50%;background:' + h + ';box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)"></span></button>';
    }).join('') + '</div></div>';
  };
  // Créneau de cours : jour, horaires, lieu, profs, et joueurs du planning en attente d'inscription ADOC
  var horaireCreneau = function (root, g) {
    var bloc = document.createElement('div'); bloc.className = 'stack'; root.querySelector('.stack').insertBefore(bloc, $('gr-ok').parentNode.nextSibling); // sous la ligne de boutons
    var JN = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
    Promise.all([q(sb.from('creneaux').select('*').eq('groupe_id', g.id).limit(1)), q(sb.from('creneaux_en_attente').select('id, nom_planning').eq('groupe_id', g.id)).catch(function () { return []; })]).then(function (r) {
      var c = r[0][0] || { jour_semaine: 1, heure_debut: '18:00', heure_fin: '19:00' };
      bloc.innerHTML = '<div class="sect">Horaire du cours</div><div class="row3"><label class="l">Jour<select class="f" id="cr-j">' + [1, 2, 3, 4, 5, 6].map(function (j) { return '<option value="' + j + '"' + (c.jour_semaine === j ? ' selected' : '') + '>' + JN[j] + '</option>'; }).join('') + '</select></label>' +
        '<label class="l">Début<input class="f" type="time" id="cr-d" value="' + esc(String(c.heure_debut).slice(0, 5)) + '"></label><label class="l">Fin<input class="f" type="time" id="cr-f" value="' + esc(String(c.heure_fin).slice(0, 5)) + '"></label></div>' +
        '<div class="row2"><label class="l">Lieu<input class="f" id="cr-l" value="' + esc(c.lieu) + '" placeholder="Terrain 1, Terrains 1 et 2…"></label><label class="l">Profs<input class="f" id="cr-e" value="' + esc(c.encadrant) + '" placeholder="Florian, Skander"></label></div>' +
        '<button class="btn navy" id="cr-ok">Enregistrer l\'horaire</button><span class="mut xs">Les cours n\'apparaissent pas pendant les vacances scolaires, la semaine de trêve et les jours fériés.</span>' +
        (r[1].length ? '<div class="sect">En attente d\'inscription ADOC (' + r[1].length + ')</div><div class="card list">' + r[1].map(function (a) { return '<div class="it"><span class="small">' + esc(a.nom_planning) + '</span><button class="btn sm ko" data-cea="' + a.id + '">Retirer</button></div>'; }).join('') + '</div><span class="mut xs">Ils seront placés ici automatiquement à la prochaine mise à jour ADOC où ils apparaissent.</span>' : '');
      $('cr-ok').onclick = function () {
        if (!$('cr-d').value || !$('cr-f').value || $('cr-f').value <= $('cr-d').value) return toast('Vérifie les horaires');
        var row = { jour_semaine: +$('cr-j').value, heure_debut: $('cr-d').value, heure_fin: $('cr-f').value, lieu: $('cr-l').value.trim() || null, encadrant: $('cr-e').value.trim() || null };
        (c.id ? q(sb.from('creneaux').update(row).eq('id', c.id)) : q(sb.from('creneaux').insert(Object.assign({ groupe_id: g.id, du: '2026-09-14', au: '2027-06-30' }, row)))).then(function () { toast('Horaire enregistré'); }).catch(function () { toast('Enregistrement impossible'); });
      };
      all('[data-cea]', bloc).forEach(function (b) { b.onclick = function () { q(sb.from('creneaux_en_attente').delete().eq('id', b.dataset.cea)).then(function () { toast('Retiré de l\'attente'); fiche(g); }); }; });
    });
  };
  $('g-new').onclick = function () { fiche(null); };
  Promise.all([chargerGroupes(true), chargerPers(), q(sb.from('creneaux').select('groupe_id, lieu')).catch(function () { return []; })]).then(function (r) {
    LIEUX = {}; (r[2] || []).forEach(function (c) { LIEUX[c.groupe_id] = c.lieu; }); dessiner();
  }).catch(function () { $('g-l').innerHTML = '<div class="card empty">Impossible de charger les groupes.</div>'; });
}

// ---------- Petites annonces ----------
var ANG = { tab: 'valider', form: null };
function vueAnnonces(m) {
  m.innerHTML = entete('Petites annonces', 'Rien n\'est publié sans validation. Tu peux modifier toute annonce : texte, moyens de contact, durée, statut.') +
    '<div class="chips" style="margin-bottom:14px">' + [['valider', 'À valider et en ligne'], ['creer', 'Créer une annonce'], ['historique', 'Historique']].map(function (t) { return '<button class="chip' + (ANG.tab === t[0] ? ' on' : '') + '" data-angt="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div id="an-l"><div class="skel"></div></div>';
  all('[data-angt]').forEach(function (b) { b.onclick = function () { ANG.tab = b.dataset.angt; vueAnnonces(m); }; });
  if (ANG.tab === 'creer') return annonceForm($('an-l'), m);
  var hist = ANG.tab === 'historique';
  var charger = function () {
    var req = sb.from('annonces').select('id, num, type, created_at, prenom, titre, niveau, dispo, prix, description, image_path, images, statut, expire_le, contact_appli, contact_tel, contact_wa').order('created_at', { ascending: false });
    req = hist ? req.or('statut.in.(refusee,close),expire_le.lt.' + isoJour(new Date())).limit(300) : req.in('statut', ['attente', 'publiee']).gte('expire_le', isoJour(new Date()));
    q(req).then(function (l) {
      var bloc = function (titre, liste, mode) {
        return '<div class="sect">' + titre + ' (' + liste.length + ')</div>' + (liste.length ? '<div class="tw"><table class="t"><tbody>' + liste.map(function (a) {
          var etat = a.statut === 'refusee' ? 'Refusée' : a.statut === 'close' ? 'Retirée' : a.statut === 'publiee' ? 'Expirée le ' + fmtJour(new Date(a.expire_le + 'T12:00:00')) : 'Non validée, expirée';
          return '<tr><td style="width:46%"><b>' + esc(a.type === 'vente' ? a.titre : a.prenom + ' · ' + a.niveau) + '</b> ' + (a.prix ? '<span class="badge b-ac">' + esc(a.prix) + '</span>' : '') + '<div class="mut xs">' + esc(a.type === 'vente' ? 'Vente' : 'Partenaire : ' + a.dispo) + ' · n°' + a.num + ' · ' + esc(fmtJour(new Date(a.created_at))) + '</div>' + (a.description ? '<div class="small">' + esc(a.description) + '</div>' : '') +
            ((a.images && a.images.length ? a.images : a.image_path ? [a.image_path] : []).map(function (ph, i, ll) { return '<a class="xs" target="_blank" rel="noopener" href="' + SUPA_URL + '/storage/v1/object/public/annonces/' + esc(ph) + '" style="margin-right:8px">' + (ll.length > 1 ? 'Photo ' + (i + 1) : 'Voir la photo') + '</a>'; }).join('')) + '</td>' +
            '<td class="small" style="width:18%"><span class="mut xs">On le contacte par</span><br>' + moyensBadges(a) + '</td>' +
            '<td class="small" data-anc="' + a.id + '"><button class="btn sm ghost" data-anv="' + a.id + '">Voir le contact</button></td><td class="act">' +
            (mode === 'attente' ? '<button class="btn sm line" data-ane="' + a.id + '">Modifier</button> <button class="btn sm ko" data-ans="' + a.id + '|refusee">Refuser</button> <button class="btn sm ok" data-ans="' + a.id + '|publiee">Publier</button>'
              : mode === 'ligne' ? '<span class="mut xs">jusqu\'au ' + esc(fmtJour(new Date(a.expire_le + 'T12:00:00'))) + '</span> <button class="btn sm line" data-ane="' + a.id + '">Modifier</button> <button class="btn sm line" data-ans="' + a.id + '|close">Retirer</button>'
              : '<span class="badge">' + esc(etat) + '</span> <button class="btn sm line" data-ane="' + a.id + '">Modifier</button> <button class="btn sm line" data-ans="' + a.id + '|publiee">Remettre en ligne</button>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="card empty">' + (mode === 'attente' ? 'Rien à valider.' : mode === 'ligne' ? 'Aucune annonce en ligne.' : 'Aucune annonce terminée.') + '</div>');
      };
      $('an-l').innerHTML = hist ? bloc('Annonces terminées', l, 'histo') : bloc('À valider', l.filter(function (a) { return a.statut === 'attente'; }), 'attente') + bloc('En ligne', l.filter(function (a) { return a.statut === 'publiee'; }), 'ligne');
      all('[data-ane]').forEach(function (b) { b.onclick = function () { annonceEdition(l.filter(function (a) { return a.id === b.dataset.ane; })[0], charger); }; });
      all('[data-ans]').forEach(function (b) { b.onclick = function () { var x = b.dataset.ans.split('|'); q(sb.from('annonces').update({ statut: x[1] }).eq('id', x[0])).then(function () { toast({ publiee: 'Annonce en ligne', refusee: 'Annonce refusée', close: 'Annonce retirée' }[x[1]]); charger(); }).catch(function () { toast('Action impossible'); }); }; });
      all('[data-anv]').forEach(function (b) {
        b.onclick = function () {
          q(sb.rpc('annonce_contact', { a: b.dataset.anv })).then(function (r) {
            var c = r && r[0], w = c && telWa(c.contact);
            document.querySelector('[data-anc="' + b.dataset.anv + '"]').innerHTML = c ? '<b>' + esc(c.contact || '—') + '</b><br><span class="mut xs">' + esc(c.email || '') + '</span>' + (w ? '<br><a target="_blank" rel="noopener" href="https://wa.me/' + w + '">WhatsApp</a>' : '') : '—';
          });
        };
      });
      etiqueterTableaux();
    }).catch(function () { $('an-l').innerHTML = '<div class="card empty">Impossible de charger les annonces.</div>'; });
  };
  charger();
}
// Moyens de contact choisis par l'auteur (messages dans l'appli, numéro affiché, WhatsApp) ; sinon le club fait le lien
function moyensBadges(a) {
  var m = [];
  if (a.contact_appli) m.push('<span class="badge b-ac">Messages</span>'); if (a.contact_tel) m.push('<span class="badge b-ac">Numéro</span>'); if (a.contact_wa) m.push('<span class="badge b-ac">WhatsApp</span>');
  return m.length ? m.join(' ') : '<span class="badge">Via le club</span>';
}
// Modifier une annonce (direction) : tous les champs, les moyens de contact, la durée et le statut.
// Activer un moyen que l'auteur n'avait pas choisi demande de cocher « J'ai l'accord » ; décocher est toujours possible.
function annonceEdition(a, recharger) {
  if (!a) return;
  var v = a.type === 'vente', qui = a.prenom || 'l\'auteur';
  var E = { titre: a.titre, prix: a.prix, prenom: a.prenom, niveau: a.niveau, dispo: a.dispo, description: a.description, appli: !!a.contact_appli, tel: !!a.contact_tel, wa: !!a.contact_wa, contact: '', expire_le: a.expire_le, statut: a.statut, accord: false, prevenir: true };
  var nouveau = function () { return (E.appli && !a.contact_appli) || (E.tel && !a.contact_tel) || (E.wa && !a.contact_wa); };
  var champ = function (k, label, attrs, ta) { return '<label class="l">' + label + (ta ? '<textarea class="f" data-aef="' + k + '" rows="3" ' + (attrs || '') + '>' + esc(E[k] || '') + '</textarea>' : '<input class="f" data-aef="' + k + '" ' + (attrs || '') + ' value="' + esc(E[k] || '') + '">') + '</label>'; };
  var cas = function (k, t, aide) { return '<label class="c"><input type="checkbox" data-aec="' + k + '"' + (E[k] ? ' checked' : '') + '><span><b>' + t + '</b>' + (aide ? ' <span class="mut xs">' + aide + '</span>' : '') + '</span></label>'; };
  var dessin = function (c) {
    c.innerHTML = '<div class="stack">' +
      '<span class="mut xs">' + (v ? 'Vente' : 'Recherche de partenaire') + ' · déposée le ' + esc(fmtJour(new Date(a.created_at))) + '</span>' +
      (v ? '<div class="row2">' + champ('titre', 'Quoi ?', 'maxlength="80"') + champ('prix', 'Prix', 'maxlength="30"') + '</div>' + champ('description', 'Description', 'maxlength="600"', true)
        : '<div class="row2">' + champ('prenom', 'Prénom', 'maxlength="40"') + '<label class="l">Niveau<select class="f" data-aef="niveau">' + ['Blanc', 'Violet', 'Rouge', 'Orange', 'Vert', 'Jaune', 'Adulte / autre'].map(function (n) { return '<option' + (E.niveau === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label></div>' +
          champ('dispo', 'Disponibilités', 'maxlength="140"') + champ('description', 'Message', 'maxlength="600"', true)) +
      '<div class="sect">Comment on contacte ' + esc(qui) + '</div>' +
      cas('appli', 'Messages dans l\'appli', 'numéro caché') + cas('tel', 'Afficher son numéro', 'bouton Appeler') + cas('wa', 'Bouton WhatsApp', 'à partir de son numéro') +
      (E.tel || E.wa ? champ('contact', 'Son numéro', 'type="tel" maxlength="40" placeholder="06 12 34 56 78"') : '') +
      (!E.appli && !E.tel && !E.wa ? '<span class="mut xs">Rien de coché : bouton « Me mettre en relation », c\'est le club qui fait le lien.</span>' : '') +
      (nouveau() ? '<div style="background:var(--soft);border-radius:10px;padding:10px 12px"><label class="c" style="margin:0"><input type="checkbox" id="ae-ok"' + (E.accord ? ' checked' : '') + '><span><b>J\'ai l\'accord de ' + esc(qui) + '</b> pour ces nouveaux moyens de contact (de vive voix, par message…).</span></label></div>' : '') +
      '<div class="sect">Publication</div><div class="row2"><label class="l">Statut<select class="f" data-aef="statut">' + [['attente', 'À valider'], ['publiee', 'En ligne'], ['close', 'Retirée'], ['refusee', 'Refusée']].map(function (x) { return '<option value="' + x[0] + '"' + (E.statut === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      champ('expire_le', 'En ligne jusqu\'au', 'type="date"') + '</div>' +
      '<label class="c"><input type="checkbox" id="ae-prev"' + (E.prevenir ? ' checked' : '') + '>Prévenir ' + esc(qui) + ' dans sa messagerie de l\'appli</label>' +
      '<span class="mut xs">La modification est notée dans l\'Historique.</span>' +
      '<div class="chips" style="justify-content:flex-end"><button class="btn line" id="ae-x">Annuler</button><button class="btn" id="ae-go">Enregistrer</button></div></div>';
    all('[data-aef]', c).forEach(function (i) { i.oninput = i.onchange = function () { E[i.dataset.aef] = i.value; }; });
    all('[data-aec]', c).forEach(function (i) { i.onchange = function () { E[i.dataset.aec] = i.checked; dessin(c); }; });
    if ($('ae-ok')) $('ae-ok').onchange = function () { E.accord = this.checked; };
    $('ae-prev').onchange = function () { E.prevenir = this.checked; };
    $('ae-x').onclick = fermer;
    $('ae-go').onclick = function () {
      var t = function (k) { return String(E[k] || '').trim(); };
      if (v && !t('titre')) return toast('Indique ce qui est vendu');
      if (!v && (!t('prenom') || !t('dispo'))) return toast('Prénom et disponibilités sont nécessaires');
      if ((E.tel || E.wa) && !telWa(t('contact'))) return toast('Vérifie le numéro de téléphone');
      if (nouveau() && !E.accord) return toast('Coche « J\'ai l\'accord » avant d\'activer un nouveau moyen de contact');
      var row = Object.assign(v ? { titre: t('titre'), prix: t('prix') || null, description: t('description') || null } : { prenom: t('prenom'), niveau: E.niveau, dispo: t('dispo'), description: t('description') || null },
        { contact_appli: E.appli, contact_tel: E.tel, contact_wa: E.wa, expire_le: E.expire_le, statut: E.statut });
      if (E.tel || E.wa) row.contact = t('contact');
      var b = this; b.disabled = true;
      q(sb.rpc('annonce_modifier', { p_annonce: a.id, p: row })).then(function () {
        return E.prevenir ? q(sb.rpc('annonce_prevenir_auteur', { p_annonce: a.id })).then(function (mid) {
          if (mid) return sb.functions.invoke('notifier', { body: { mode: 'message', message_id: mid } }).catch(function () { });
        }).catch(function () { }) : null;
      }).then(function () { fermer(); toast('Annonce n°' + a.num + ' modifiée'); recharger(); }).catch(function () { b.disabled = false; toast('Enregistrement impossible'); });
    };
  };
  panneau('Annonce n°' + a.num + ' · ' + (v ? a.titre : a.prenom), '<div class="skel"></div>', function (c) {
    dessin(c);
    // Numéro actuel de l'auteur (jamais affiché ailleurs que dans la gestion)
    q(sb.rpc('annonce_contact', { a: a.id })).then(function (r) { if (r && r[0] && !E.contact) { E.contact = r[0].contact || ''; if (E.tel || E.wa) dessin(c); } }).catch(function () { });
  });
}
// Création d'une annonce par le club : publiée tout de suite
function annonceForm(box, m) {
  var F = ANG.form || (ANG.form = { type: 'vente' }), v = F.type === 'vente';
  var champ = function (k, label, attrs, ta) { return '<label class="l">' + label + (ta ? '<textarea class="f" data-agf="' + k + '" rows="3" ' + (attrs || '') + '>' + esc(F[k] || '') + '</textarea>' : '<input class="f" data-agf="' + k + '" ' + (attrs || '') + ' value="' + esc(F[k] || '') + '">') + '</label>'; };
  box.innerHTML = '<div class="card stack" style="max-width:720px"><div class="chips"><button class="chip' + (v ? ' on' : '') + '" data-agt="vente">Matériel à vendre</button><button class="chip' + (!v ? ' on' : '') + '" data-agt="partenaire">Recherche de partenaire</button></div>' +
    (v ? '<div class="row2">' + champ('titre', 'Quoi ?', 'maxlength="80" placeholder="Ex. Raquette Babolat Pure Drive 26"') + champ('prix', 'Prix', 'maxlength="30" placeholder="Ex. 40 €"') + '</div>' + champ('description', 'Description (facultatif)', 'maxlength="600"', true) +
      '<label class="l">Photos (facultatif, 6 max)<input class="f" type="file" accept="image/*" multiple id="ag-ph"></label>'
      : '<div class="row2">' + champ('prenom', 'Prénom', 'maxlength="40"') + '<label class="l">Niveau<select class="f" data-agf="niveau"><option value="">Choisir…</option>' + ['Blanc', 'Violet', 'Rouge', 'Orange', 'Vert', 'Jaune', 'Adulte / autre'].map(function (n) { return '<option' + (F.niveau === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label></div>' +
        champ('dispo', 'Disponibilités', 'maxlength="140"') + champ('description', 'Message (facultatif)', 'maxlength="600"', true)) +
    '<div class="sect">Comment on contacte la personne</div>' +
    ['appli|Messages dans l\'appli|ils arrivent sur le compte du club', 'tel|Afficher son numéro|bouton Appeler', 'wa|Bouton WhatsApp|à partir de son numéro'].map(function (x) { x = x.split('|'); return '<label class="c"><input type="checkbox" data-agc="' + x[0] + '"' + (F[x[0]] ? ' checked' : '') + '><span><b>' + x[1] + '</b> <span class="mut xs">' + x[2] + '</span></span></label>'; }).join('') +
    champ('contact', 'Son numéro' + (F.tel || F.wa ? '' : ' (jamais affiché si ni « numéro » ni « WhatsApp »)'), 'type="tel" maxlength="40" placeholder="06 12 34 56 78"') +
    (F.appli || F.tel || F.wa ? '<label class="c"><input type="checkbox" id="ag-ok"' + (F.ok ? ' checked' : '') + '><span><b>J\'ai l\'accord de la personne</b> pour ces moyens de contact.</span></label>' : '<span class="mut xs">Rien de coché : c\'est le club qui fait le lien.</span>') +
    '<span class="mut xs">Créée par le club, l\'annonce est publiée tout de suite et reste en ligne selon la durée fixée dans Réglages de l\'appli.</span>' +
    '<div class="chips" style="justify-content:flex-end"><button class="btn" id="ag-go">Publier l\'annonce</button></div></div>';
  all('[data-agt]', box).forEach(function (b) { b.onclick = function () { F.type = b.dataset.agt; annonceForm(box, m); }; });
  all('[data-agf]', box).forEach(function (i) { i.oninput = i.onchange = function () { F[i.dataset.agf] = i.value; }; });
  all('[data-agc]', box).forEach(function (i) { i.onchange = function () { F[i.dataset.agc] = i.checked; annonceForm(box, m); }; });
  if ($('ag-ok')) $('ag-ok').onchange = function () { F.ok = this.checked; };
  $('ag-go').onclick = function () {
    var t = function (k) { return String(F[k] || '').trim(); };
    if (v && !t('titre')) return toast('Indique ce qui est vendu');
    if (!v && (!t('prenom') || !t('niveau') || !t('dispo'))) return toast('Prénom, niveau et disponibilités sont nécessaires');
    if (!telWa(t('contact'))) return toast('Vérifie le numéro de téléphone');
    if ((F.appli || F.tel || F.wa) && !F.ok) return toast('Coche « J\'ai l\'accord de la personne »');
    var row = v ? { type: 'vente', titre: t('titre'), prix: t('prix') || null, description: t('description') || null, contact: t('contact') }
      : { type: 'partenaire', prenom: t('prenom'), niveau: t('niveau'), dispo: t('dispo'), description: t('description') || null, contact: t('contact') };
    Object.assign(row, { contact_appli: !!F.appli, contact_tel: !!F.tel, contact_wa: !!F.wa });
    var b = this; b.disabled = true;
    var fichiers = v && $('ag-ph') ? Array.prototype.slice.call($('ag-ph').files || []).slice(0, 6) : [], chemins = [], base = Date.now();
    fichiers.reduce(function (pr, f, i) {
      return pr.then(function () { var ch = A.user.id + '/' + base + '-' + i + '.jpg'; return sb.storage.from('annonces').upload(ch, f, { contentType: f.type || 'image/jpeg' }).then(function (r) { if (r.error) throw r.error; chemins.push(ch); }); });
    }, Promise.resolve()).then(function () { if (chemins.length) { row.images = chemins; row.image_path = chemins[0]; } return q(sb.from('annonces').insert(row)); }).then(function () {
      toast('Annonce publiée'); ANG.form = null; ANG.tab = 'valider'; vueAnnonces(m);
    }).catch(function (e) { console.error(e); toast('Publication impossible' + (e && e.message ? ' : ' + e.message : '')); b.disabled = false; });
  };
}

// ---------- Discussions (fils de groupe dans l'appli, à la place des groupes WhatsApp) ----------
// Chaque fil a une source (tout le monde, des groupes, une poule du double, Next Gen, ou à la main).
// Les membres se mettent à jour à partir de la source ; les ajouts et retraits manuels sont gardés.
// Un fil « hors ligne » n'apparaît dans l'appli pour personne (direction comprise) : on le met en ligne quand il est prêt.
// Discussions éphémères : le fil entier se ferme à la date choisie (archivé ou supprimé, au choix), pas les messages
var EPH_SVG = function (t, c) { return '<svg width="' + (t || 16) + '" height="' + (t || 16) + '" viewBox="0 0 24 24" fill="none" stroke="' + (c || 'currentColor') + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px"><path d="M12 3a9 9 0 1 1-9 9"/><path d="M3.6 8.5h.01M5.6 5.6h.01M8.5 3.6h.01" stroke-width="2.6"/><path d="M12 7.5V12l3 2"/></svg>'; };
var EPH_DUREES = [[3, '3 j'], [5, '5 j'], [7, '7 j'], [14, '2 sem.'], [30, '1 mois']];
function ephFinDans(jours) { var j = new Date(); j.setDate(j.getDate() + jours); j.setHours(23, 59, 0, 0); return j.toISOString(); }
function ephJourIso(iso) { var j = new Date(iso); return j.getFullYear() + '-' + String(j.getMonth() + 1).padStart(2, '0') + '-' + String(j.getDate()).padStart(2, '0'); }
var SRC_DISC = { tous: 'Tous les comptes', groupe: 'Un ou plusieurs groupes', double: 'Une poule du double interne', nextgen: 'Les jeunes Next Gen', manuel: 'Choisis à la main' };
function vueDiscussions(m) {
  m.innerHTML = entete('Discussions', 'Les fils de l\'appli qui remplacent les groupes WhatsApp. Un fil <b>hors ligne</b> n\'apparaît dans l\'appli pour personne, direction comprise (« Voir le fil » permet de le prévisualiser) ; mets-le en ligne quand il est prêt.', '<button class="btn line" id="dg-eph">' + EPH_SVG(16) + ' Discussion éphémère</button> <button class="btn" id="dg-new">Nouveau fil</button>') + '<div id="dg-l"><div class="skel"></div></div>';
  $('dg-new').onclick = function () { discForm(null, function () { vueDiscussions(m); }); };
  $('dg-eph').onclick = function () { discForm(null, function () { vueDiscussions(m); }, true); };
  q(sb.rpc('discussions_synchroniser_tout')).catch(function () { }).then(function () {
    return Promise.all([q(sb.from('discussions').select('*, discussion_membres(user_id, exclu)').neq('type', 'prive').order('categorie', { nullsFirst: false }).order('ordre').order('nom')), chargerGroupes(),
      q(sb.from('discussion_messages').select('discussion_id, created_at').is('supprime_le', null).order('created_at', { ascending: false }).limit(500))]);
  }).then(function (r) {
    var L = r[0] || [], der = {};
    (r[2] || []).forEach(function (x) { if (!der[x.discussion_id]) der[x.discussion_id] = x.created_at; });
    var srcTxt = function (d) {
      if (d.source === 'groupe') return d.groupes.map(nomGroupe).join(', ') || 'Aucun groupe choisi';
      if (d.source === 'interclub') return 'Équipe interclub (suit les joueurs de l\'équipe)';
      if (d.source === 'double') return 'Double ' + (d.double_categorie || '?') + (d.double_poule ? ' · poule ' + d.double_poule : ' · toutes les poules');
      return SRC_DISC[d.source];
    };
    var ouverts = L.filter(function (d) { return d.ouvert && !d.archive; }).length;
    $('dg-l').innerHTML = '<div class="kpis"><div class="kpi"><b>' + L.filter(function (d) { return !d.archive; }).length + '</b><span>fils</span></div><div class="kpi"><b>' + ouverts + '</b><span>en ligne</span></div><div class="kpi"><b>' + L.filter(function (d) { return !d.ouvert && !d.archive; }).length + '</b><span>hors ligne</span></div></div>' +
      (L.length ? '<div class="tw"><table class="t"><thead><tr><th>Fil</th><th>Qui est dedans</th><th>Membres</th><th>Écriture</th><th>État</th><th></th></tr></thead><tbody>' + L.map(function (d) {
        var n = (d.discussion_membres || []).filter(function (x) { return !x.exclu; }).length;
        return '<tr><td>' + (d.categorie ? '<span class="xs mut" style="text-transform:uppercase;letter-spacing:.5px">' + esc(d.categorie) + '</span><br>' : '') + '<b>' + esc(d.nom) + '</b>' + (der[d.id] ? '<div class="mut xs">Dernier message le ' + esc(fmtJ(new Date(der[d.id]))) + '</div>' : '<div class="mut xs">Pas encore de message</div>') + '</td>' +
          '<td class="small">' + esc(srcTxt(d)) + (d.jeunes ? '<div class="xs mut">Comptes jeunes acceptés</div>' : '') + '</td><td><button class="btn sm ghost" data-dgm="' + d.id + '">' + n + ' membre' + (n > 1 ? 's' : '') + '</button></td>' +
          '<td class="small">' + (d.ecriture === 'admins' ? 'L\'équipe du club seulement' : 'Tout le monde') + '</td>' +
          '<td>' + (d.archive ? '<span class="badge">Archivé</span>' : d.ouvert ? '<span class="badge b-ok">En ligne</span>' : '<span class="badge b-warn">Hors ligne</span>') +
            (d.expire_le ? '<div class="xs mut" style="margin-top:4px;white-space:nowrap">' + EPH_SVG(13) + ' ' + (d.archive ? 'Fermé le ' : (d.fin_action === 'supprimer' ? 'Supprimé le ' : 'Archivé le ')) + esc(fmtJ(new Date(d.expire_le))) + '</div>' : '') + '</td>' +
          '<td class="act">' + (!d.archive ? '<button class="btn sm ' + (d.ouvert ? 'line' : 'ok') + '" data-dgo="' + d.id + '">' + (d.ouvert ? 'Retirer de l\'appli' : 'Mettre en ligne') + '</button> ' : '') +
          '<a class="btn sm line" href="../#/discussion/' + d.id + '" target="_blank" rel="noopener">Voir le fil</a> <button class="btn sm line" data-dge="' + d.id + '">Modifier</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="card empty">Aucun fil pour le moment. Crée le premier avec « Nouveau fil ».</div>') +
      '<div class="card small mut" style="margin-top:14px">Les membres se mettent à jour tout seuls à partir de la source (groupes, poules, Next Gen) à chaque ouverture de cette page. Les comptes jeunes (mineurs avec leur propre compte) n\'entrent que dans les fils qui les acceptent ; les parents voient les fils des groupes de leurs enfants. Il n\'y a pas de messages privés : uniquement des fils de groupe, où la direction est toujours présente.</div>';
    var get = function (id) { return L.filter(function (d) { return d.id === id; })[0]; };
    all('[data-dge]').forEach(function (b) { b.onclick = function () { discForm(get(b.dataset.dge), function () { vueDiscussions(m); }); }; });
    all('[data-dgm]').forEach(function (b) { b.onclick = function () { discMembres(get(b.dataset.dgm), function () { vueDiscussions(m); }); }; });
    all('[data-dgo]').forEach(function (b) {
      b.onclick = function () {
        var d = get(b.dataset.dgo), n = (d.discussion_membres || []).filter(function (x) { return !x.exclu; }).length;
        if (!d.ouvert && !confirm('Mettre « ' + d.nom + ' » en ligne pour ses ' + n + ' membres ?\n\nIls verront le fil dans l\'appli (onglet Messages) et recevront les notifications des nouveaux messages.')) return;
        if (d.ouvert && !confirm('Retirer « ' + d.nom + ' » de l\'appli ?\n\nLe fil disparaît de l\'appli pour tout le monde, direction comprise. Les messages sont gardés : tu pourras le remettre en ligne.')) return;
        q(sb.from('discussions').update({ ouvert: !d.ouvert }).eq('id', d.id)).then(function () { toast(d.ouvert ? 'Fil retiré de l\'appli' : 'Fil en ligne'); vueDiscussions(m); }).catch(function () { toast('Action impossible'); });
      };
    });
    etiqueterTableaux();
  }).catch(function () { $('dg-l').innerHTML = '<div class="card empty">Impossible de charger les discussions.</div>'; });
}
function discForm(d, apres, eph) {
  var F = d ? JSON.parse(JSON.stringify(d)) : { nom: '', categorie: '', description: '', source: 'groupe', groupes: [], double_categorie: '', double_poule: null, ecriture: 'tous', jeunes: false, ouvert: false, archive: false, ordre: 100, expire_le: null, fin_action: 'archiver' };
  // Raccourci « Discussion éphémère » : membres choisis à la main, en ligne tout de suite, fermeture dans 7 jours
  if (!d && eph) Object.assign(F, { source: 'manuel', categorie: 'Interclub', ouvert: true, expire_le: ephFinDans(7) });
  F.fin_action = F.fin_action || 'archiver';
  Promise.all([q(sb.from('double_equipes').select('categorie, poule')).catch(function () { return []; }), q(sb.from('discussions').select('categorie')).catch(function () { return []; })]).then(function (rr) {
    var eqs = rr[0], catsDisc = ['Club', 'CLOC\'ARENA', 'Double interne', 'Interclub', 'CLOCA Next Gen'];
    (rr[1] || []).forEach(function (x) { if (x.categorie && catsDisc.indexOf(x.categorie) < 0) catsDisc.push(x.categorie); });
    var cats = [], poules = {};
    (eqs || []).forEach(function (e) { if (cats.indexOf(e.categorie) < 0) cats.push(e.categorie); (poules[e.categorie] = poules[e.categorie] || []); if (poules[e.categorie].indexOf(e.poule) < 0) poules[e.categorie].push(e.poule); });
    Object.keys(poules).forEach(function (c) { poules[c].sort(function (a, b) { return a - b; }); });
    var dessiner = function () {
      var src = F.source;
      panneau(d ? 'Modifier le fil' : 'Nouveau fil', '<div class="stack">' +
        '<label class="l">Nom du fil<input class="f" id="dgf-nom" maxlength="80" value="' + esc(F.nom) + '" placeholder="Ex. Interclub Senior Eq.1 H"></label>' +
        '<label class="l">Description (facultatif)<input class="f" id="dgf-desc" maxlength="200" value="' + esc(F.description || '') + '" placeholder="Ex. Organisation des rencontres, covoiturage…"></label>' +
        '<label class="l">Catégorie (dossier dans l\'appli)<input class="f" id="dgf-cat2" list="dgf-cats" maxlength="40" value="' + esc(F.categorie || '') + '" placeholder="Ex. Interclub"><datalist id="dgf-cats">' + catsDisc.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></label>' +
        '<span class="mut xs" style="margin-top:-6px">Les fils d\'une même catégorie sont rangés dans un dossier repliable. Choisis-en une dans la liste ou tape un nouveau nom.</span>' +
        (src === 'interclub' ? '<div class="l">Qui est dedans ?<span class="small" style="font-weight:400">Les joueurs de l\'équipe interclub (parents pour les jeunes), ses capitaines et la direction. Se règle dans Compétitions › Interclubs.</span></div>' : '<label class="l">Qui est dedans ?<select class="f" id="dgf-src">' + Object.keys(SRC_DISC).map(function (k) { return '<option value="' + k + '"' + (src === k ? ' selected' : '') + '>' + SRC_DISC[k] + '</option>'; }).join('') + '</select></label>') +
        (src === 'groupe' ? '<div><span class="mut xs">Coche un ou plusieurs groupes. Les familles des joueurs et les coachs responsables du groupe sont ajoutés.</span>' + choixGroupes(F.groupes || [], 'dgf-g') + '</div>' : '') +
        (src === 'double' ? '<div class="row2"><label class="l">Catégorie<select class="f" id="dgf-cat"><option value="">Choisir…</option>' + cats.map(function (c) { return '<option' + (F.double_categorie === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
          '<label class="l">Poule<select class="f" id="dgf-poule"><option value="">Toutes les poules</option>' + (poules[F.double_categorie] || []).map(function (p) { return '<option value="' + p + '"' + (F.double_poule === p ? ' selected' : '') + '>Poule ' + p + '</option>'; }).join('') + '</select></label></div>' : '') +
        (src === 'manuel' ? '<span class="mut xs">Après l\'enregistrement, ajoute les membres un par un avec le bouton « membres ».</span>' : '') +
        (src === 'tous' ? '<span class="mut xs">Tous les comptes de l\'appli, y compris les nouveaux.</span>' : '') +
        '<div class="card stack" style="gap:8px;padding:12px"><label class="c" style="margin:0"><input type="checkbox" id="dgf-eph"' + (F.expire_le ? ' checked' : '') + '>' + EPH_SVG(16) + ' Discussion éphémère (le fil se ferme tout seul à une date)</label>' +
          (F.expire_le ? '<div class="chips">' + EPH_DUREES.map(function (x) { return '<button type="button" class="chip' + (ephJourIso(F.expire_le) === ephJourIso(ephFinDans(x[0])) ? ' on' : '') + '" data-dur="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
            '<label class="l">Se ferme le<input class="f" id="dgf-date" type="date" value="' + ephJourIso(F.expire_le) + '"></label>' +
            '<span class="mut xs" style="margin-top:-4px">Fermeture le ' + esc(new Date(F.expire_le).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })) + ' à 23h59. Tu peux prolonger à tout moment en changeant la date.</span>' +
            '<span class="small" style="font-weight:600">À la fin</span><div class="chips"><button type="button" class="chip' + (F.fin_action === 'archiver' ? ' on' : '') + '" data-fin="archiver">Archiver</button><button type="button" class="chip' + (F.fin_action === 'supprimer' ? ' on' : '') + '" data-fin="supprimer">Supprimer</button></div>' +
            '<span class="mut xs">' + (F.fin_action === 'supprimer' ? 'Le fil et tous ses messages seront effacés définitivement.' : 'Le fil disparaît de l\'appli des joueurs ; tu le gardes ici, en archive, pour relire.') + ' Les participants peuvent quitter le fil eux-mêmes.</span>' : '') + '</div>' +
        '<label class="l">Qui peut écrire ?<select class="f" id="dgf-ecr"><option value="tous"' + (F.ecriture === 'tous' ? ' selected' : '') + '>Tout le monde dans le fil</option><option value="admins"' + (F.ecriture === 'admins' ? ' selected' : '') + '>L\'équipe du club seulement (fil d\'annonces)</option></select></label>' +
        '<label class="c"><input type="checkbox" id="dgf-jeunes"' + (F.jeunes ? ' checked' : '') + '>Accepter les comptes jeunes (mineurs avec leur propre compte)</label>' +
        '<label class="c"><input type="checkbox" id="dgf-ouvert"' + (F.ouvert ? ' checked' : '') + '>En ligne dans l\'appli (sinon : hors ligne, invisible pour tout le monde, direction comprise)</label>' +
        (d ? '<label class="c"><input type="checkbox" id="dgf-arch"' + (F.archive ? ' checked' : '') + '>Archivé (plus personne ne peut écrire, le fil disparaît de cette liste de synchro)</label>' : '') +
        '<label class="l">Ordre d\'affichage (petit = en haut)<input class="f" id="dgf-ordre" type="number" min="0" max="999" value="' + esc(F.ordre) + '"></label>' +
        '<div class="chips" style="justify-content:space-between">' + (d ? '<button class="btn ko" id="dgf-sup">Supprimer le fil</button>' : '<span></span>') + '<button class="btn" id="dgf-ok">' + (d ? 'Enregistrer' : 'Créer le fil') + '</button></div></div>', function (root) {
        lierChips(root);
        var lire = function () {
          F.nom = $('dgf-nom').value; F.categorie = $('dgf-cat2').value.trim(); F.description = $('dgf-desc').value; F.ecriture = $('dgf-ecr').value; F.jeunes = $('dgf-jeunes').checked; F.ouvert = $('dgf-ouvert').checked;
          F.archive = $('dgf-arch') ? $('dgf-arch').checked : false; F.ordre = +$('dgf-ordre').value || 100;
          if ($('dgf-date') && $('dgf-date').value) { var jj = new Date($('dgf-date').value + 'T23:59:00'); if (!isNaN(jj)) F.expire_le = jj.toISOString(); }
          if (F.source === 'groupe') F.groupes = lus(root, 'dgf-g');
          if ($('dgf-cat')) { F.double_categorie = $('dgf-cat').value; F.double_poule = $('dgf-poule') && $('dgf-poule').value ? +$('dgf-poule').value : null; }
        };
        if ($('dgf-src')) $('dgf-src').onchange = function () { lire(); F.source = this.value; dessiner(); };
        $('dgf-eph').onchange = function () { lire(); F.expire_le = this.checked ? ephFinDans(7) : null; dessiner(); };
        all('[data-dur]', root).forEach(function (b) { b.onclick = function () { lire(); F.expire_le = ephFinDans(+b.dataset.dur); dessiner(); }; });
        all('[data-fin]', root).forEach(function (b) { b.onclick = function () { lire(); F.fin_action = b.dataset.fin; dessiner(); }; });
        if ($('dgf-date')) $('dgf-date').onchange = function () { lire(); dessiner(); };
        if ($('dgf-cat')) $('dgf-cat').onchange = function () { lire(); F.double_poule = null; if (!F.categorie) F.categorie = 'Double interne'; if (!F.nom.trim()) F.nom = 'Double interne · ' + F.double_categorie; dessiner(); };
        if ($('dgf-poule')) $('dgf-poule').onchange = function () { lire(); if (!F.nom.trim() || /^Double interne · /.test(F.nom)) F.nom = 'Double interne · ' + F.double_categorie + (F.double_poule ? ' poule ' + F.double_poule : ''); dessiner(); };
        $('dgf-ok').onclick = function () {
          lire();
          if (!F.nom.trim()) return toast('Donne un nom au fil');
          if (F.source === 'groupe' && !F.groupes.length) return toast('Coche au moins un groupe');
          if (F.source === 'double' && !F.double_categorie) return toast('Choisis la catégorie du double');
          if (F.expire_le && new Date(F.expire_le) <= new Date()) return toast('Choisis une date de fin dans le futur');
          // prolonger un fil déjà fermé par l'échéance le rouvre
          if (d && d.expire_le && d.archive && F.archive && F.expire_le && new Date(F.expire_le) > new Date() && new Date(d.expire_le) <= new Date()) F.archive = false;
          var row = { nom: F.nom.trim(), categorie: F.categorie || (F.source === 'double' ? 'Double interne' : F.source === 'nextgen' ? 'CLOCA Next Gen' : null), description: F.description.trim() || null, source: F.source, groupes: F.source === 'groupe' ? F.groupes : [],
            double_categorie: F.source === 'double' ? F.double_categorie : null, double_poule: F.source === 'double' ? F.double_poule : null,
            type: F.ecriture === 'admins' && F.source === 'tous' ? 'annonce' : F.source === 'tous' ? 'general' : 'groupe',
            ecriture: F.ecriture, jeunes: F.jeunes, ouvert: F.ouvert, archive: F.archive, ordre: F.ordre, expire_le: F.expire_le || null, fin_action: F.fin_action || 'archiver' };
          var b = this; b.disabled = true;
          var xid = null;
          (d ? q(sb.from('discussions').update(row).eq('id', d.id).select('id').single()) : q(sb.from('discussions').insert(row).select('id').single())).then(function (x) {
            xid = x.id;
            return q(sb.rpc('discussion_synchroniser', { p_disc: x.id }));
          }).then(function (n) {
            toast((d ? 'Fil enregistré' : 'Fil créé') + ' · ' + n + ' membre' + (n > 1 ? 's' : '')); fermer(); if (apres) apres();
            // nouveau fil choisi à la main : on ouvre directement l'ajout des participants
            if (!d && F.source === 'manuel' && xid) discMembres({ id: xid, nom: row.nom }, apres);
          })
            .catch(function (e) { b.disabled = false; toast('Enregistrement impossible' + (e && e.message ? ' : ' + e.message : '')); });
        };
        if ($('dgf-sup')) $('dgf-sup').onclick = function () {
          if (!confirm('Supprimer définitivement « ' + d.nom + ' » et tous ses messages ?\n\nPour simplement le fermer, coche plutôt « Archivé ».')) return;
          q(sb.from('discussions').delete().eq('id', d.id)).then(function () { toast('Fil supprimé'); fermer(); if (apres) apres(); }).catch(function () { toast('Suppression impossible'); });
        };
      });
    };
    dessiner();
  });
}
function discMembres(d, apres) {
  Promise.all([q(sb.from('discussion_membres').select('user_id, role, origine, exclu, muet, quitte_le').eq('discussion_id', d.id)), q(sb.rpc('comptes_liste')), chargerPers()]).then(function (r) {
    var M = r[0] || [], C = {}, P = {};
    (r[1] || []).forEach(function (c) { C[c.user_id] = c; });
    A.pers.forEach(function (p) { P[p.id] = p; });
    var nomC = function (uid) {
      var c = C[uid]; if (!c) return { nom: 'Compte supprimé', det: '' };
      var p = c.personne_id && P[c.personne_id];
      var nom = p ? p.prenom + ' ' + p.nom : (c.prenom ? c.prenom + ' ' + (c.nom || '') : c.email);
      var enf = (c.voit || []).map(function (id) { return P[id]; }).filter(function (x) { return x && x.id !== c.personne_id; }).map(function (x) { return x.prenom; });
      return { nom: nom, det: c.email + (enf.length ? ' · ' + (p ? 'voit ' : 'parent de ') + enf.join(', ') : '') };
    };
    var tri = function (a, b) { return (a.role === b.role ? 0 : a.role === 'admin' ? -1 : 1) || nomC(a.user_id).nom.localeCompare(nomC(b.user_id).nom, 'fr'); };
    var actifs = M.filter(function (x) { return !x.exclu; }).sort(tri), exclus = M.filter(function (x) { return x.exclu; }).sort(tri);
    var ligne = function (x) {
      var n = nomC(x.user_id);
      return '<div class="row" style="align-items:flex-start"><span class="stack" style="gap:2px;min-width:0"><b class="small">' + esc(n.nom) + '</b><span class="xs mut" style="overflow-wrap:anywhere">' + esc(n.det) + '</span>' +
        '<span>' + (x.role === 'admin' ? '<span class="badge b-ac">Admin</span> ' : '') + (x.exclu && x.quitte_le ? '<span class="badge">A quitté le fil</span> ' : x.origine === 'manuel' ? '<span class="badge">Ajouté à la main</span> ' : '') + (x.muet ? '<span class="badge">Notifs coupées</span>' : '') + '</span></span>' +
        '<span class="chips" style="flex:none">' + (x.exclu ? '<button class="btn sm line" data-dmr="' + x.user_id + '">Réintégrer</button>' :
          '<button class="btn sm ghost" data-dma="' + x.user_id + '">' + (x.role === 'admin' ? 'Retirer admin' : 'Admin') + '</button> <button class="btn sm ko" data-dmx="' + x.user_id + '">Retirer</button>') + '</span></div>';
    };
    panneau(d.nom + ' · membres', '<div class="stack"><span class="mut small">' + actifs.length + ' membre' + (actifs.length > 1 ? 's' : '') + '. Les <b>admins</b> peuvent écrire même dans un fil d\'annonces et retirer des messages. Un membre retiré à la main ne revient pas avec la mise à jour automatique.</span>' +
      '<div class="card stack" style="gap:6px"><b class="small">Ajouter un compte</b><input class="f" id="dmm-q" placeholder="Nom, prénom ou adresse mail (2 lettres minimum)"><div id="dmm-r"></div></div>' +
      '<div class="card tight">' + (actifs.length ? actifs.map(ligne).join('') : '<div class="empty">Personne pour le moment.</div>') + '</div>' +
      (exclus.length ? '<div class="sect">Retirés ou partis (' + exclus.length + ')</div><div class="card tight">' + exclus.map(ligne).join('') + '</div>' : '') + '</div>', function (root) {
      var maj = function (uid, champs) {
        return q(sb.from('discussion_membres').upsert(Object.assign({ discussion_id: d.id, user_id: uid, origine: 'manuel' }, champs), { onConflict: 'discussion_id,user_id' })).then(function () { discMembres(d, apres); if (apres) apres(); }).catch(function () { toast('Action impossible'); });
      };
      all('[data-dmx]', root).forEach(function (b) { b.onclick = function () { maj(b.dataset.dmx, { exclu: true }); }; });
      all('[data-dmr]', root).forEach(function (b) { b.onclick = function () { maj(b.dataset.dmr, { exclu: false, quitte_le: null }); }; });
      all('[data-dma]', root).forEach(function (b) { b.onclick = function () { var x = M.filter(function (y) { return y.user_id === b.dataset.dma; })[0]; maj(b.dataset.dma, { role: x.role === 'admin' ? 'membre' : 'admin' }); }; });
      $('dmm-q').oninput = function () {
        var t = norm(this.value).trim();
        if (t.length < 2) { $('dmm-r').innerHTML = ''; return; }
        var dans = {}; M.forEach(function (x) { if (!x.exclu) dans[x.user_id] = 1; });
        var l = Object.keys(C).filter(function (uid) { var n = nomC(uid); return !dans[uid] && norm(n.nom + ' ' + n.det).indexOf(t) >= 0; }).slice(0, 8);
        $('dmm-r').innerHTML = l.length ? l.map(function (uid) { return '<button class="chip" data-dmp="' + uid + '" style="margin:4px 4px 0 0">' + esc(nomC(uid).nom) + '</button>'; }).join('') : '<span class="mut xs">Aucun compte trouvé.</span>';
        all('[data-dmp]', $('dmm-r')).forEach(function (b) { b.onclick = function () { maj(b.dataset.dmp, { exclu: false, role: 'membre' }); }; });
      };
    });
  }).catch(function () { toast('Membres indisponibles'); });
}

// ---------- Cordage ----------
var CO_TAB = 'raquettes';
function vueCordage(m) {
  var dir = A.roles.some(function (r) { return r.role === 'direction' && !r.groupe_id; });
  if (!dir && CO_TAB === 'tarifs') CO_TAB = 'raquettes';
  m.innerHTML = entete('Cordage', 'Raquettes déposées, tarifs et cordages proposés aux joueurs.') +
    '<div class="card" id="co-ouv" style="margin-bottom:14px;display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><span class="small mut">Chargement…</span></div>' +
    ('<div class="chips" style="margin-bottom:14px">' + [['raquettes', 'Raquettes en cours'], ['historique', 'Historique']].concat(dir ? [['tarifs', 'Tarifs et cordages']] : []).map(function (t) { return '<button class="chip' + (CO_TAB === t[0] ? ' on' : '') + '" data-cotab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>') +
    '<div id="co-l"><div class="skel"></div></div>';
  all('[data-cotab]').forEach(function (b) { b.onclick = function () { CO_TAB = b.dataset.cotab; vueCordage(m); }; });
  var majOuv = function () {
    q(sb.from('reglages_publics').select('valeur').eq('cle', 'cordage_ouvert').maybeSingle()).then(function (r) {
      var ouvert = !r || r.valeur !== false;
      $('co-ouv').innerHTML = '<span class="small"><b>' + (ouvert ? '✅ Cordage ouvert aux familles' : '⏸ Cordage en pause : les familles voient « Bientôt disponible »') + '</b><br><span class="mut xs">' + (ouvert ? 'Les familles peuvent déposer une demande et voir les prix.' : 'Toi, les cordeurs et l\'accueil gardez l\'accès complet pour préparer les prix.') + '</span></span>' +
        '<button class="btn ' + (ouvert ? 'line' : '') + '" id="co-sw">' + (ouvert ? 'Mettre en pause' : 'Ouvrir aux familles') + '</button>';
      $('co-sw').onclick = function () {
        if (!ouvert && !confirm('Ouvrir le dépôt de raquette aux familles ? Vérifie d\'abord les tarifs.')) return;
        q(sb.from('reglages_publics').upsert({ cle: 'cordage_ouvert', valeur: !ouvert, maj_le: new Date().toISOString() })).then(function () { toast(ouvert ? 'Cordage en pause' : 'Cordage ouvert aux familles'); majOuv(); }).catch(function () { toast('Action impossible'); });
      };
    }).catch(function () { $('co-ouv').innerHTML = ''; });
  };
  majOuv();
  if (CO_TAB === 'tarifs') return cordTarifs($('co-l'));
  if (CO_TAB === 'historique') return cordHistorique($('co-l'));
  var charger = function () {
    q(sb.from('cordage_demandes').select('*, cordages(nom)').or('statut.eq.attente,statut.eq.fini,and(statut.eq.recupere,paye.eq.false)').order('created_at')).then(function (l) {
      var ligne = function (d) {
        return '<tr><td><b>' + esc(d.nom) + '</b>' + (d.depose_par ? '<div class="mut xs">déposée par ' + esc(d.depose_par) + '</div>' : '') + '<div class="mut xs">Déposée le ' + esc(fmtJour(new Date(d.created_at))) + (d.besoin_avant ? ' · <b style="color:var(--ac)">pour le ' + esc(fmtJour(new Date(d.besoin_avant + 'T12:00:00'))) + '</b>' : '') + '</div></td>' +
          '<td class="small">' + esc(d.fourni_par === 'club' ? (d.cordages ? d.cordages.nom : 'Club') : 'Perso : ' + (d.cordage_perso || '')) + (d.tension ? '<br><span class="mut">' + esc(d.tension) + '</span>' : '') + (d.raquette ? '<br><span class="mut">' + esc(d.raquette) + '</span>' : '') + (d.note ? '<br><i>' + esc(d.note) + '</i>' : '') + '</td>' +
          '<td><b>' + euros(d.prix) + '</b></td><td class="act">' +
          (d.personne_id ? '<a class="btn sm ghost" href="../#/contacter/' + d.personne_id + '/' + encodeURIComponent((d.pour_tiers && d.depose_par) || d.nom) + '">Contacter</a> ' : '') +
          (d.statut === 'attente' ? '<button class="btn sm ok" data-cof="' + d.id + '">Prête ✓</button>' : '') +
          (d.statut === 'fini' ? '<button class="btn sm line" data-cor="' + d.id + '">Récupérée</button> ' : '') + (d.paye ? ' <span class="badge b-ok">Déjà réglée</span>' : ' <button class="btn sm navy" data-cop="' + d.id + '">Réglée</button>') + '</td></tr>';
      };
      var tab = function (t, liste) { return '<div class="sect">' + t + ' (' + liste.length + ')</div>' + (liste.length ? '<div class="tw"><table class="t"><thead><tr><th>Joueur</th><th>Cordage</th><th>Prix</th><th></th></tr></thead><tbody>' + liste.map(ligne).join('') + '</tbody></table></div>' : '<div class="card empty">Rien ici.</div>'); };
      $('co-l').innerHTML = tab('À corder', l.filter(function (d) { return d.statut === 'attente'; })) + tab('Prêtes, à récupérer', l.filter(function (d) { return d.statut === 'fini'; })) + tab('Récupérées, à régler', l.filter(function (d) { return d.statut === 'recupere'; }));
      var maj = function (id, ch, msg) { return q(sb.from('cordage_demandes').update(ch).eq('id', id)).then(function () { toast(msg); charger(); }).catch(function () { toast('Action impossible'); }); };
      all('[data-cof]').forEach(function (b) {
        b.onclick = function () {
          b.disabled = true; var d = l.filter(function (x) { return x.id === b.dataset.cof; })[0];
          q(sb.from('cordage_demandes').update({ statut: 'fini' }).eq('id', d.id)).then(function () {
            if (!d.personne_id) { toast('Raquette prête : préviens le joueur par WhatsApp'); return; }
            return sb.functions.invoke('cordage-notifier', { body: { demande_id: d.id } }).then(function (r) { var x = r.data || {}; toast(x.envoyes ? 'Prête, joueur prévenu' : 'Prête. Pas de notification possible : utilise WhatsApp'); });
          }).then(charger).catch(function () { toast('Action impossible'); b.disabled = false; });
        };
      });
      all('[data-cor]').forEach(function (b) { b.onclick = function () { maj(b.dataset.cor, { statut: 'recupere' }, 'Raquette rendue'); }; });
      all('[data-cop]').forEach(function (b) { b.onclick = function () { var d = l.filter(function (x) { return x.id === b.dataset.cop; })[0]; if (d.statut === 'attente' && !confirm('Noter ' + euros(d.prix) + ' réglés par ' + d.nom + ' ? La raquette reste à corder.')) return; maj(b.dataset.cop, { paye: true }, 'Paiement noté'); }; });
    }).catch(function () { $('co-l').innerHTML = '<div class="card empty">Impossible de charger le cordage.</div>'; });
  };
  charger();
}

// Profil d'un cordage en graphique (même dessin que dans l'appli)
var AXES_CORDAGE = [['puissance', 'Puissance'], ['controle', 'Contrôle'], ['confort', 'Confort'], ['effet', 'Prise d\'effet'], ['tension', 'Tenue de tension'], ['durabilite', 'Durabilité']];
function radarCordage(c) {
  var R = 100, pt = function (i, v) { var ang = (-90 + i * 60) * Math.PI / 180; return [Math.cos(ang) * R * v / 100, Math.sin(ang) * R * v / 100]; };
  var poly = function (v) { return AXES_CORDAGE.map(function (a, i) { var p = pt(i, typeof v === 'number' ? v : (+((v || {})[a[0]]) || 0)); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); };
  var col = '#c4602f', pf = c.profil || {};
  var h = '<svg viewBox="-185 -150 370 300" style="width:100%;max-width:340px;display:block;margin:0 auto">';
  [20, 40, 60, 80, 100].forEach(function (r) { h += '<polygon points="' + poly(r) + '" fill="none" stroke="var(--line)"/>'; });
  AXES_CORDAGE.forEach(function (a, i) { var p = pt(i, 100); h += '<line x1="0" y1="0" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="var(--line)"/>'; });
  h += '<polygon points="' + poly(pf) + '" fill="' + col + '" fill-opacity="0.13" stroke="' + col + '" stroke-width="2.2" stroke-linejoin="round"/>';
  AXES_CORDAGE.forEach(function (a, i) {
    var v = pf[a[0]], p = pt(i, +v || 0);
    if (v != null) h += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5" fill="' + col + '" stroke="#fff" stroke-width="1.5"/>';
    var q = pt(i, 116), anc = Math.abs(q[0]) < 5 ? 'middle' : q[0] > 0 ? 'start' : 'end';
    var l = a[1] === 'Tenue de tension' ? ['Tenue de', 'tension'] : [a[1]]; l.push(v != null ? String(v) : '–');
    var y0 = q[1] + (q[1] > 10 ? 12 : q[1] < -10 ? -4 - 13 * (l.length - 1) : 4 - 6.5 * (l.length - 1));
    h += '<text text-anchor="' + anc + '" font-size="12" font-weight="600" fill="var(--tx)">' + l.map(function (t, k) { return '<tspan x="' + q[0].toFixed(1) + '" y="' + (y0 + k * 13).toFixed(1) + '"' + (k === l.length - 1 ? ' fill="' + col + '" font-weight="700"' : '') + '>' + esc(t) + '</tspan>'; }).join('') + '</text>';
  });
  return h + '</svg>';
}
// Tarifs, cordages proposés et leur profil (réservé à la direction)
function cordTarifs(box) {
  Promise.all([q(sb.from('cordages').select('*').order('ordre').order('nom')), q(sb.from('cordage_tarifs').select('*'))]).then(function (r) {
    var L = r[0] || [], pose = (r[1] || []).filter(function (x) { return x.code === 'pose'; })[0];
    var num = function (v) { var n = parseFloat(String(v).replace(',', '.')); return isNaN(n) || n < 0 ? null : n; };
    var champ = function (c) {
      return '<div class="card" style="margin-bottom:12px"><div class="two" style="align-items:start">' +
        '<div class="stack"><div class="row2"><label class="l">Nom<input class="f" data-cnom="' + c.id + '" value="' + esc(c.nom) + '"></label><label class="l">Prix pose comprise (€)<input class="f" data-cprix="' + c.id + '" inputmode="decimal" value="' + esc(String(+c.prix).replace('.', ',')) + '"></label></div>' +
        '<label class="c"><input type="checkbox" data-cact="' + c.id + '"' + (c.actif ? ' checked' : '') + '> Proposé aux joueurs</label>' +
        '<label class="l">Ce que c\'est<textarea class="f" data-cdesc="' + c.id + '" rows="2">' + esc(c.description) + '</textarea></label>' +
        '<label class="l">Pour qui ?<textarea class="f" data-cpq="' + c.id + '" rows="2">' + esc(c.pour_qui) + '</textarea></label>' +
        '<label class="l">Sensations, conseils<textarea class="f" data-csen="' + c.id + '" rows="2">' + esc(c.sensation) + '</textarea></label></div>' +
        '<div class="stack"><div class="sect" style="margin:0">Profil du cordage (0 à 100)</div><div data-crad="' + c.id + '">' + radarCordage(c) + '</div>' +
        AXES_CORDAGE.map(function (a) { var v = c.profil && c.profil[a[0]] != null ? c.profil[a[0]] : null; return '<label class="small" style="display:grid;grid-template-columns:120px 1fr 36px;gap:8px;align-items:center">' + a[1] + '<input type="range" min="0" max="100" step="1" data-cpf="' + c.id + '|' + a[0] + '" value="' + (v == null ? 50 : v) + '"' + (v == null ? ' data-vide="1"' : '') + '><b data-cpfv="' + c.id + '|' + a[0] + '" style="text-align:right">' + (v == null ? '–' : v) + '</b></label>'; }).join('') +
        '<span class="mut xs">Le graphique n\'apparaît chez les joueurs que quand les 6 notes sont remplies.</span></div></div>' +
        '<div class="chips" style="margin-top:12px;justify-content:flex-end"><button class="btn" data-csave="' + c.id + '">Enregistrer</button></div></div>';
    };
    box.innerHTML = '<div class="card" style="margin-bottom:14px"><div class="sect" style="margin-top:0">Barème</div><div class="toolbar" style="margin:0"><label class="l grow">Pose seule (cordage apporté par le joueur), en €<input class="f" id="cr-pose" inputmode="decimal" value="' + esc(pose ? String(+pose.prix).replace('.', ',') : '') + '"></label><button class="btn" id="cr-pose-ok" style="align-self:flex-end">Enregistrer</button></div></div>' +
      '<div class="sect">Cordages du club (' + L.length + ')</div>' + L.map(champ).join('') +
      '<div class="card"><div class="sect" style="margin-top:0">Ajouter un cordage</div><div class="toolbar" style="margin:0"><input class="f grow" id="cr-nom" placeholder="Ex. Tecnifibre X-One Biphase 1.30"><input class="f" id="cr-prix" inputmode="decimal" placeholder="Prix en €" style="width:130px"><button class="btn" id="cr-add">Ajouter</button></div></div>' +
      '<p class="mut xs">Les cordeurs se gèrent dans Administration → Équipe du club (fonction « Cordeur »). Les joueurs voient ces cordages dans l\'appli : Cordage → « Quel cordage choisir ? ».</p>';
    var lire = function (id) { var pf = {}, n = 0; AXES_CORDAGE.forEach(function (a) { var x = box.querySelector('[data-cpf="' + id + '|' + a[0] + '"]'); if (x && !x.dataset.vide) { pf[a[0]] = +x.value; n++; } }); return n ? pf : null; };
    all('[data-cpf]', box).forEach(function (x) {
      x.oninput = function () {
        delete x.dataset.vide; var id = x.dataset.cpf.split('|')[0];
        box.querySelector('[data-cpfv="' + x.dataset.cpf + '"]').textContent = x.value;
        box.querySelector('[data-crad="' + id + '"]').innerHTML = radarCordage({ profil: lire(id) });
      };
    });
    $('cr-pose-ok').onclick = function () {
      var n = num($('cr-pose').value); if (n == null) return toast('Prix invalide');
      q(sb.from('cordage_tarifs').update({ prix: n }).eq('code', 'pose')).then(function () { toast('Tarif enregistré'); }).catch(function () { toast('Action impossible'); });
    };
    all('[data-csave]', box).forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.csave, n = num(box.querySelector('[data-cprix="' + id + '"]').value), nom = box.querySelector('[data-cnom="' + id + '"]').value.trim();
        if (n == null || !nom) return toast('Nom ou prix invalide');
        var tx = function (k) { var v = box.querySelector('[data-' + k + '="' + id + '"]').value.trim(); return v || null; };
        q(sb.from('cordages').update({ nom: nom, prix: n, actif: box.querySelector('[data-cact="' + id + '"]').checked, description: tx('cdesc'), pour_qui: tx('cpq'), sensation: tx('csen'), profil: lire(id) }).eq('id', id)).then(function () { toast('Cordage enregistré'); }).catch(function () { toast('Action impossible'); });
      };
    });
    $('cr-add').onclick = function () {
      var n = num($('cr-prix').value), nom = $('cr-nom').value.trim();
      if (n == null || !nom) return toast('Indique un nom et un prix');
      q(sb.from('cordages').insert({ nom: nom, prix: n, ordre: L.length + 1 })).then(function () { toast('Cordage ajouté'); cordTarifs(box); }).catch(function () { toast('Action impossible'); });
    };
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger les cordages.</div>'; });
}

// ---------- CLOC'ARENA (saisie réservée à la direction sportive) ----------
var AR_NIVEAUX = ['Blanc', 'Violet', 'Rouge', 'Orange', 'Vert', 'Jaune'];
var AR = { tab: '', circuit: 'tweener', joueurs: null, jc: {}, formats: null, form: null, formC: 'tweener', ouverts: {} };
// Case « En préparation » de Masters et Versus : cochée, les adhérents voient la page d'info ; décochée, tout le monde a accès au circuit
function arPreparation(c, nom) {
  q(sb.from('reglages_publics').select('valeur').eq('cle', 'arena_circuits').maybeSingle()).then(function (r) {
    var v = (r && r.valeur) || {}, prep = !v[c] || v[c].preparation !== false;
    if (!$('ar-prep')) return;
    $('ar-prep').innerHTML = '<label class="c" style="font-weight:600"><input type="checkbox" id="ar-prep-c"' + (prep ? ' checked' : '') + '> En préparation pour les adhérents</label><div class="mut xs" style="margin-top:4px">' +
      (prep ? 'Cochée : dans l\'appli, les adhérents voient la page « en préparation » de ' + nom + '. Tu peux déjà tout préparer ici. Décoche pour ouvrir le circuit à tout le monde.' : 'Décochée : le circuit ' + nom + ' est ouvert à tout le monde dans l\'appli' + (c === 'versus' ? ' (règles, formats et barème ; les défis arriveront avec la V1).' : ' (classement de la saison).')) + '</div>';
    $('ar-prep-c').onchange = function () {
      var c2 = this, ouvrir = !c2.checked;
      if (ouvrir && !confirm('Ouvrir CLOC\'ARENA ' + nom + ' à tout le monde dans l\'appli ?')) { c2.checked = true; return; }
      v[c] = Object.assign({}, v[c] || {}, { preparation: !ouvrir }); c2.disabled = true;
      q(sb.from('reglages_publics').upsert({ cle: 'arena_circuits', valeur: v, maj_le: new Date().toISOString() })).then(function () { toast(ouvrir ? nom + ' est ouvert à tout le monde' : nom + ' repasse en préparation'); arPreparation(c, nom); }).catch(function () { c2.disabled = false; c2.checked = !ouvrir; toast('Enregistrement impossible'); });
    };
  }).catch(function () { if ($('ar-prep')) $('ar-prep').innerHTML = '<span class="mut small">Impossible de lire le réglage « en préparation ».</span>'; });
}
var AR_CIRCUITS = [['tweener', 'Tweener', 'Jeunes · séances et rassemblements', 'linear-gradient(135deg,#5b3a86,#c62f2f)'], ['masters', 'Masters', 'Adultes et jeunes compétiteurs', 'linear-gradient(135deg,#102f4a,#2f5b7d)'], ['versus', 'Versus', 'Défis · matchs libres FFT', 'linear-gradient(135deg,#0f3d2e,#2f7a4f)']];
function arInit(p) { return p.prenom + ' ' + String(p.nom || '').charAt(0) + '.'; }
function arScorePour(score, eq) { if (eq !== 2 || !score) return score || ''; return String(score).split(/\s+/).map(function (s) { var x = s.split('-'); return x.length === 2 ? x[1] + '-' + x[0] : s; }).join(' '); }
function arLireScore(txt) {
  var sets = String(txt || '').trim().split(/[\s,;/]+/).filter(Boolean), a = 0, b = 0, ok = sets.length > 0;
  sets.forEach(function (s) { var mm = s.match(/^(\d{1,2})-(\d{1,2})$/); if (!mm || mm[1] === mm[2]) { ok = false; return; } if (+mm[1] > +mm[2]) a++; else b++; });
  if (!ok || a === b) return null;
  return { score: sets.join(' '), vainqueur: a > b ? 1 : 2 };
}
// CLOC'ARENA : un circuit par case (Tweener, Masters, Versus). Tweener : séances, inscriptions, saisie, historique, niveaux.
// Adresses : #/arena/<circuit> ou #/arena/<onglet>[/<id>] (onglets du Tweener).
// ---------- Masters et Versus : chacun sa façon de fonctionner (notes Notion « Versus — cahier des charges V1 » et Masters) ----------
var AR_ONGLETS = {
  tweener: [['seances', 'Séances'], ['inscriptions', 'Inscriptions'], ['challenge', 'Challenge Week'], ['defi', 'Tournoi Défi'], ['import', 'Importer des points'], ['saisir', 'Saisir un match'], ['historique', 'Historique des saisies'], ['edition', 'Édition'], ['niveaux', 'Niveaux des joueurs'], ['affiches', 'Affiches classement'], ['cartes', 'Cartes CLOC\'ARENA'], ['notifs', 'Notifications']],
  masters: [['classement', 'Classement ATP'], ['rush', 'Rush Points'], ['quetes', 'Quêtes'], ['saisir', 'Saisir un défi'], ['historique', 'Historique des défis'], ['joueurs', 'Participants'], ['finale', 'Tournoi final'], ['notifs', 'Notifications']],
  versus: [['joueurs', 'Joueurs par catégorie'], ['demandes', 'Demandes de terrain'], ['matchs', 'Matchs'], ['litiges', 'Litiges'], ['adoc', 'À saisir dans ADOC'], ['reglages', 'Réglages']]
};
var CLASS_ORDRE = ['NC', '40', '30/5', '30/4', '30/3', '30/2', '30/1', '30', '15/5', '15/4', '15/3', '15/2', '15/1', '15', '5/6', '4/6', '3/6', '2/6', '1/6', '0'];
function estMasters(p) { return /^Adultes/.test(p.niveau_club || '') || p.niveau_club === 'Ados compétition'; }
// Versus : Orange, Vert, Jaune + Adultes (NC à 30/1). Renvoie [catégorie, raison si pas éligible]
function categorieVersus(p) {
  var n = p.niveau_club || '', c = p.classement_fft, rang = CLASS_ORDRE.indexOf(c);
  if (n === 'Galaxie Orange') return ['Orange', ''];
  if (n === 'Galaxie Vert') return ['Vert', ''];
  if (n === 'Ados balle jaune' || n === 'Ados compétition' || /^Adultes/.test(n)) {
    if (!c) return ['Jaune + Adultes', 'classement à renseigner'];
    if (rang < 0 || rang > CLASS_ORDRE.indexOf('30/1')) return ['Jaune + Adultes', 'classé ' + c + ' (au-delà de 30/1)'];
    return ['Jaune + Adultes', ''];
  }
  return [null, ''];
}
var VS_DEF = { formats: { Orange: ['F5', 'F6'], Vert: ['F5', 'F6', 'F7'], 'Jaune + Adultes': ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'] }, durees: { F1: '2h', F2: '2h', F3: '1h30', F4: '1h30', F5: '1h', F6: '1h30', F7: '1h30', F9: '' },
  orange_vert: false, plages: 3, expiration_h: 72, annulation_h: 24, confirmation_h: 72, meme_adversaire_mois: 1, defis_attente: 3, tweener_v: 10, tweener_d: 4, masters_v: '', masters_d: '', saison_debut: '', saison_fin: '' };
// Participation Masters / Versus : tout le monde est inclus sauf ceux qui ne veulent pas ; la direction peut retirer ou remettre un joueur
function majChoix(pid, champs) { return q(sb.from('arena_choix').upsert(Object.assign({ personne_id: pid, maj_le: new Date().toISOString() }, champs))); }
var MQ_PER = { jour: 'Chaque jour', semaine: 'Chaque semaine', mois: 'Chaque mois', saison: 'Une fois dans la saison' };
var MQ_CRI = { matchs: 'Matchs joués', victoires: 'Victoires', adversaires: 'Adversaires différents', manuel: 'Validée à la main par le club' };
function mqCle(per, d) { // clé de période d'une quête validée à la main
  d = d || new Date();
  if (per === 'jour') return isoJour(d);
  if (per === 'mois') return isoJour(d).slice(0, 7);
  if (per === 'semaine') { var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), j = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - j); var a = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + '-' + pad(Math.ceil(((t - a) / 864e5 + 1) / 7)); }
  return 'saison';
}
function arMasters(box, tab) {
  if (tab === 'rush') return arMastersRush(box);
  if (tab === 'quetes') return arMastersQuetes(box);
  if (tab === 'finale') return arMastersFinale(box);
  if (tab === 'classement' || tab === 'joueurs') {
    Promise.all([q(sb.rpc('masters_classement')), q(sb.from('arena_choix').select('personne_id, masters').eq('masters', false)).catch(function () { return []; }), chargerPers(), q(sb.rpc('masters_retraits')).catch(function () { return []; })]).then(function (r) {
      var L = r[0] || [], sortis = (r[1] || []).map(function (x) { return x.personne_id; }), P = r[2] || [], D = r[3] || [];
      var nomP = function (id) { var p = P.filter(function (x) { return x.id === id; })[0]; return p ? p.prenom + ' ' + p.nom : '?'; };
      var dir = aRole('direction');
      if (tab === 'classement') {
        box.innerHTML = '<p class="mut small" style="margin:0 0 10px">Classement ATP par places. Un joueur peut défier jusqu\'à <b>5 places au-dessus</b> (<b>8</b> avec le bonus ✨). Le challenger qui gagne prend la place ; le défié qui gagne monte d\'une place, gagne le bonus et, dans le top 5, +5 Rush Points (défense du trône). Battre un joueur au moins 5 places au-dessus rapporte +5 (exploit). Un match Versus fait monter le gagnant de 3 places et le perdant d\'1. <b>Déplacer</b> met un joueur à la place de ton choix (les autres se décalent) ; ✨ donne ou retire le bonus.</p>' +
          '<div class="tw"><table class="t"><thead><tr><th>#</th><th>Joueur</th><th>Niveau club</th><th>FFT</th><th>Matchs</th><th>Peut défier</th>' + (dir ? '<th></th>' : '') + '</tr></thead><tbody>' + L.map(function (x) {
            var haut = Math.max(1, x.rang - (x.bonus ? 8 : 5));
            return '<tr><td><b>' + x.rang + '</b></td><td><b>' + esc(x.joueur) + '</b>' + (x.bonus ? ' <span title="Bonus : 8 places">✨</span>' : '') + (x.place == null ? ' <span class="badge">nouveau</span>' : '') + '</td><td class="small">' + esc(x.niveau || '—') + '</td><td class="small">' + esc(x.classement_fft || '—') + '</td><td>' + x.matchs + '</td><td class="small">' + (x.rang > 1 ? 'n°' + haut + ' à ' + (x.rang - 1) : '—') + '</td>' +
              (dir ? '<td class="act" style="white-space:nowrap"><button class="btn sm line" data-mpl="' + x.personne_id + '" data-nom="' + esc(x.joueur) + '" data-rang="' + x.rang + '">Déplacer</button> <button class="btn sm line" data-mbo="' + x.personne_id + '|' + (x.bonus ? 0 : 1) + '" title="' + (x.bonus ? 'Retirer le bonus' : 'Donner le bonus') + '">' + (x.bonus ? '✨ Retirer' : '✨') + '</button></td>' : '') + '</tr>';
          }).join('') + '</tbody></table></div>';
        all('[data-mpl]', box).forEach(function (b) { b.onclick = function () {
          var v = prompt('Nouvelle place pour ' + b.dataset.nom + ' (actuellement ' + b.dataset.rang + (b.dataset.rang === '1' ? 'er' : 'e') + ') :', b.dataset.rang); if (v === null) return;
          var n = parseInt(v, 10); if (!(n >= 1)) return toast('Indique une place (1, 2, 3…)');
          b.disabled = true; q(sb.rpc('masters_placer', { p: b.dataset.mpl, rang_cible: n })).then(function () { toast(b.dataset.nom + ' passe ' + n + (n === 1 ? 'er' : 'e')); arMasters(box, tab); }).catch(function () { b.disabled = false; toast('Déplacement impossible'); });
        }; });
        all('[data-mbo]', box).forEach(function (b) { b.onclick = function () {
          var v = b.dataset.mbo.split('|'); b.disabled = true;
          var fin = function () { toast(v[1] === '1' ? 'Bonus ✨ donné' : 'Bonus retiré'); arMasters(box, tab); };
          q(sb.from('masters_rang').update({ bonus: v[1] === '1', maj_le: new Date().toISOString() }).eq('personne_id', v[0]).select('personne_id')).then(function (l) {
            if ((l || []).length) return fin();
            return q(sb.rpc('masters_placer', { p: v[0], rang_cible: 99999 })).then(function () { return q(sb.from('masters_rang').update({ bonus: v[1] === '1' }).eq('personne_id', v[0])); }).then(fin);
          }).catch(function () { b.disabled = false; toast('Action impossible'); });
        }; });
        return;
      }
      var valideur = aRole(['direction', 'enseignant']);
      box.innerHTML = (D.length ? '<div class="card stack" style="gap:8px;margin-bottom:12px;border-left:4px solid var(--warn,#e9a37f)"><b>Demandes de retrait (' + D.length + ')</b><span class="mut small">Ces adhérents ont coché « Je ne souhaite pas participer ». Ils restent au classement tant que la demande n\'est pas acceptée.</span>' +
          D.map(function (d) { return '<div class="toolbar" style="margin:0;align-items:center"><span class="grow"><b>' + esc(d.joueur) + '</b> <span class="mut xs">demandé le ' + esc(new Date(d.demande_le).toLocaleDateString('fr-FR')) + '</span></span>' + (valideur ? '<button class="btn sm" data-mrt="' + d.personne_id + '|1">Accepter</button><button class="btn sm line" data-mrt="' + d.personne_id + '|0">Refuser</button>' : '') + '</div>'; }).join('') + '</div>' : '') +
        '<p class="mut small" style="margin:0 0 10px">Tout le monde est dans Masters. Un adhérent qui ne veut pas participer coche la case dans l\'appli, confirme, puis la direction ou un enseignant valide sa demande ci-dessus. Tu peux aussi retirer ou remettre un joueur directement : sa place est gardée.</p>' +
        '<div class="tw"><table class="t"><thead><tr><th>#</th><th>Joueur</th><th>Niveau club</th><th>Participe</th></tr></thead><tbody>' + L.map(function (x) {
          return '<tr><td>' + x.rang + '</td><td><b>' + esc(x.joueur) + '</b></td><td class="small">' + esc(x.niveau || '—') + '</td><td><button class="btn sm line" data-msx="' + x.personne_id + '|0">Retirer</button></td></tr>';
        }).join('') + sortis.map(function (id) {
          return '<tr style="opacity:.6"><td>—</td><td><b>' + esc(nomP(id)) + '</b> <span class="badge b-warn">ne participe pas</span></td><td></td><td><button class="btn sm" data-msx="' + id + '|1">Remettre</button></td></tr>';
        }).join('') + '</tbody></table></div>';
      all('[data-msx]', box).forEach(function (b) { b.onclick = function () { var v = b.dataset.msx.split('|'); b.disabled = true; majChoix(v[0], { masters: v[1] === '1' }).then(function () { toast(v[1] === '1' ? 'Remis dans Masters' : 'Retiré de Masters'); arMasters(box, tab); }).catch(function () { b.disabled = false; toast('Action impossible'); }); }; });
      all('[data-mrt]', box).forEach(function (b) { b.onclick = function () { var v = b.dataset.mrt.split('|'); b.disabled = true; q(sb.rpc('masters_retrait_traiter', { p: v[0], accepter: v[1] === '1' })).then(function () { toast(v[1] === '1' ? 'Retrait accepté' : 'Demande refusée : il reste dans Masters'); arMasters(box, tab); }).catch(function () { b.disabled = false; toast('Action impossible'); }); }; });
    }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger le classement Masters.</div>'; });
    return;
  }
}
// Tournoi final : top 4 du Classement ATP, demi-finales 1-4 et 2-3, finale, champion
function saisonCourante(d) { d = d || new Date(); var y = d.getFullYear(); return d.getMonth() >= 7 ? y + '-' + (y + 1) : (y - 1) + '-' + y; }
function arMastersFinale(box) {
  var sa = saisonCourante();
  Promise.all([q(sb.from('masters_finale').select('*').eq('saison', sa).maybeSingle()), q(sb.rpc('masters_classement')), chargerPers()]).then(function (r) {
    var f = r[0], L = r[1] || [], P = r[2] || [];
    var nom = function (id) { if (!id) return '<span class="mut">à venir</span>'; var p = P.filter(function (x) { return x.id === id; })[0]; return esc(p ? p.prenom + ' ' + p.nom : (L.filter(function (x) { return x.personne_id === id; })[0] || {}).joueur || '?'); };
    var top = L.slice(0, 4).map(function (x) { return x.personne_id; });
    var maj = function (champs, msg) { champs.maj_le = new Date().toISOString(); return q(sb.from('masters_finale').update(champs).eq('saison', sa)).then(function () { if (msg) toast(msg); arMastersFinale(box); }).catch(function () { toast('Enregistrement impossible'); }); };
    if (!f) {
      box.innerHTML = '<div class="card stack" style="gap:10px"><b>Tournoi final ' + sa + '</b><span class="mut small">Mai-juin : le top 4 du Classement ATP joue les demi-finales (1er contre 4e, 2e contre 3e) puis la finale, le même jour, en 1 set. Le vainqueur reçoit le titre « Champion CLOC\'ARENA Masters » sur sa fiche joueur.</span>' +
        '<span class="small">Top 4 actuel : ' + (top.length === 4 ? L.slice(0, 4).map(function (x) { return '<b>' + x.rang + '. ' + esc(x.joueur) + '</b>'; }).join(' · ') : 'pas encore 4 joueurs classés') + '</span>' +
        '<div class="toolbar"><button class="btn" id="mf-cree"' + (top.length === 4 ? '' : ' disabled') + '>Créer le tableau avec ce top 4</button></div><span class="mut xs">Le tableau reste invisible pour les adhérents tant que tu ne coches pas « Visible dans l\'appli ». Tu pourras le remettre à jour avec le top 4 du moment tant qu\'aucun match n\'est joué.</span></div>';
      $('mf-cree').onclick = function () { this.disabled = true; q(sb.from('masters_finale').insert({ saison: sa, s1_a: top[0], s1_b: top[3], s2_a: top[1], s2_b: top[2] })).then(function () { toast('Tableau créé'); arMastersFinale(box); }).catch(function () { toast('Création impossible'); }); };
      return;
    }
    var joue = !!(f.s1_gagnant || f.s2_gagnant || f.f_gagnant);
    var match = function (k, titre, a, b, g, sc) {
      var pret = a && b;
      return '<div class="card stack" style="gap:8px"><b>' + titre + '</b>' +
        [a, b].map(function (id) { return '<div class="toolbar" style="margin:0;align-items:center"><span class="grow">' + (g && g === id ? '🏅 <b>' + nom(id) + '</b>' : nom(id)) + '</span>' + (pret ? '<button class="btn sm ' + (g === id ? '' : 'line') + '" data-mfg="' + k + '|' + id + '">' + (g === id ? 'Gagnant ✓' : 'Gagnant') + '</button>' : '') + '</div>'; }).join('') +
        (pret ? '<label class="l">Score<input class="f" data-mfs="' + k + '" value="' + esc(sc || '') + '" placeholder="ex. 6-4"></label>' : '<span class="mut xs">En attente des demi-finales.</span>') + '</div>';
    };
    box.innerHTML = '<div class="card stack" style="gap:10px"><div class="toolbar" style="margin:0;align-items:center"><b class="grow">Tournoi final ' + esc(f.saison) + '</b><label class="c"><input type="checkbox" id="mf-pub"' + (f.publie ? ' checked' : '') + '> Visible dans l\'appli</label></div>' +
        '<div class="row3"><label class="l">Date<input class="f" type="date" id="mf-date" value="' + esc(f.date_finale || '') + '"></label><label class="l">Format<input class="f" id="mf-format" value="' + esc(f.format || '') + '" placeholder="ex. 1 set de 6 jeux, tie-break à 6/6"></label><label class="l">Lot<input class="f" id="mf-lot" value="' + esc(f.lot || '') + '" placeholder="ex. Bon d\'achat, trophée…"></label></div>' +
        '<div class="toolbar"><button class="btn line" id="mf-inf">Enregistrer date, format et lot</button>' + (!joue ? '<button class="btn line" id="mf-top">Remettre le top 4 actuel</button>' : '') + '<button class="btn line" id="mf-sup">Supprimer le tableau</button></div></div>' +
      (f.f_gagnant ? '<div class="card" style="display:flex;gap:12px;align-items:center;background:linear-gradient(135deg,#102f4a,#2f5b7d);color:#fff"><span style="font-size:30px">🏆</span><span class="stack"><span class="xs" style="opacity:.85">CHAMPION CLOC\'ARENA MASTERS ' + esc(f.saison) + '</span><b style="font-size:20px">' + nom(f.f_gagnant) + '</b><span class="xs" style="opacity:.85">Titre affiché sur sa fiche joueur' + (f.publie ? '' : ' dès que le tableau est visible') + '.</span></span></div>' : '') +
      '<div class="grid2" style="gap:12px">' + match('s1', 'Demi-finale 1 · 1er contre 4e', f.s1_a, f.s1_b, f.s1_gagnant, f.s1_score) + match('s2', 'Demi-finale 2 · 2e contre 3e', f.s2_a, f.s2_b, f.s2_gagnant, f.s2_score) + '</div>' +
      match('f', 'Finale', f.s1_gagnant, f.s2_gagnant, f.f_gagnant, f.f_score);
    $('mf-pub').onchange = function () { maj({ publie: this.checked }, this.checked ? 'Tableau visible dans l\'appli' : 'Tableau masqué'); };
    $('mf-inf').onclick = function () { maj({ date_finale: $('mf-date').value || null, format: $('mf-format').value.trim() || null, lot: $('mf-lot').value.trim() || null }, 'Infos enregistrées'); };
    if ($('mf-top')) $('mf-top').onclick = function () { if (top.length < 4) return toast('Pas encore 4 joueurs classés'); maj({ s1_a: top[0], s1_b: top[3], s2_a: top[1], s2_b: top[2] }, 'Top 4 mis à jour'); };
    $('mf-sup').onclick = function () { if (!confirm('Supprimer le tableau du tournoi final ' + sa + ' ?')) return; q(sb.from('masters_finale').delete().eq('saison', sa)).then(function () { toast('Tableau supprimé'); arMastersFinale(box); }).catch(function () { toast('Suppression impossible'); }); };
    all('[data-mfg]', box).forEach(function (b) { b.onclick = function () {
      var v = b.dataset.mfg.split('|'), k = v[0], champs = {};
      champs[k + '_gagnant'] = f[k + '_gagnant'] === v[1] ? null : v[1];
      if (k !== 'f' && f.f_gagnant) champs.f_gagnant = null; // une demi-finale change : la finale est à rejouer
      var sc = box.querySelector('[data-mfs="' + k + '"]'); if (sc) champs[k + '_score'] = sc.value.trim() || null;
      maj(champs, champs[k + '_gagnant'] ? (k === 'f' ? '🏆 Champion enregistré' : 'Qualifié pour la finale') : 'Gagnant retiré');
    }; });
    all('[data-mfs]', box).forEach(function (i) { i.onchange = function () { var c = {}; c[i.dataset.mfs + '_score'] = i.value.trim() || null; maj(c, 'Score enregistré'); }; });
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger le tournoi final.</div>'; });
}
// Rush Points : classement par points (calculé par la base), détail et ajustements manuels
function arMastersRush(box) {
  Promise.all([q(sb.rpc('masters_rush')), q(sb.from('arena_points').select('id, personne_id, type, motif, points, date_points, quete_id').eq('circuit', 'masters').in('type', ['ajustement', 'quete']).order('date_points', { ascending: false }).limit(200)), chargerPers()]).then(function (r) {
    var L = r[0] || [], H = r[1] || [], P = r[2] || [];
    var nomP = function (id) { var p = P.filter(function (x) { return x.id === id; })[0]; return p ? p.prenom + ' ' + p.nom : '?'; };
    var n = function (v) { return (+v || 0).toLocaleString('fr-FR'); };
    box.innerHTML = '<p class="mut small" style="margin:0 0 10px">Rush Points calculés automatiquement : victoire 5, défaite 3, séries (3 victoires +10, 5 +25, 10 +50, 20 +100), quêtes, bonus (défense du trône +5, exploit +5 contre un joueur au moins 5 places au-dessus, matchs Versus +5 / +3), plus tes ajustements. Les joueurs reçoivent une notification « Ace ! » à chaque match validé. Égalité : points, victoires, matchs, puis place au Classement ATP.</p>' +
      '<div class="toolbar"><button class="btn" id="mr-aj">+ Ajuster des points</button></div>' +
      '<div class="tw"><table class="t"><thead><tr><th>#</th><th>Joueur</th><th>Points</th><th>V / M</th><th class="small">Matchs</th><th class="small">Séries</th><th class="small">Quêtes</th><th class="small">Bonus</th><th class="small">Ajust.</th><th></th></tr></thead><tbody>' + L.map(function (x, i) {
        return '<tr><td><b>' + (i + 1) + '</b></td><td><b>' + esc(x.joueur) + '</b>' + (x.serie >= 2 ? ' <span class="mut xs">🔥 ' + x.serie + '</span>' : '') + ' <span class="mut xs">· ATP ' + x.rang_atp + '</span></td><td><b>' + n(x.points) + '</b></td><td class="small">' + x.victoires + ' / ' + x.matchs + '</td><td class="small">' + n(x.pts_matchs) + '</td><td class="small">' + n(x.pts_series) + '</td><td class="small">' + n(x.pts_quetes) + '</td><td class="small">' + n(x.pts_trone) + '</td><td class="small">' + n(x.pts_ajust) + '</td>' +
          '<td class="act"><button class="btn sm line" data-mraj="' + x.personne_id + '">Ajuster</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="sect">Ajustements et quêtes validées à la main</div>' + (H.length ? '<div class="tw"><table class="t"><tbody>' + H.map(function (h) {
        return '<tr><td class="small">' + esc(new Date(h.date_points).toLocaleDateString('fr-FR')) + '</td><td><b>' + esc(nomP(h.personne_id)) + '</b></td><td class="small">' + (h.type === 'quete' ? '🎯 ' : '') + esc(h.motif || '') + '</td><td><b>' + (h.points > 0 ? '+' : '') + n(h.points) + '</b></td><td class="act"><button class="btn sm line" data-mrsup="' + h.id + '">Annuler</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="mut small">Aucun ajustement pour l\'instant.</div>');
    var ajuster = function (pid) {
      panneau('Ajuster des Rush Points', '<div class="stack" style="gap:10px"><label class="l">Joueur<select class="f" id="mr-p">' + L.map(function (x) { return '<option value="' + x.personne_id + '"' + (x.personne_id === pid ? ' selected' : '') + '>' + esc(x.joueur) + ' (' + n(x.points) + ' pts)</option>'; }).join('') + '</select></label>' +
        '<label class="l">Points (négatif pour retirer)<input class="f" type="number" step="0.5" id="mr-v" placeholder="ex. 5 ou -3"></label>' +
        '<label class="l">Motif<input class="f" id="mr-m" maxlength="120" placeholder="ex. Correction d\'un score, bonus fair-play…"></label>' +
        '<button class="btn" id="mr-ok">Enregistrer</button></div>', function () {
        $('mr-ok').onclick = function () {
          var v = parseFloat(String($('mr-v').value).replace(',', '.')), m = $('mr-m').value.trim();
          if (!v) return toast('Indique un nombre de points'); if (!m) return toast('Indique un motif');
          this.disabled = true;
          q(sb.from('arena_points').insert({ personne_id: $('mr-p').value, type: 'ajustement', motif: m, points: v, circuit: 'masters', created_by: A.user.id })).then(function () { fermer(); toast('Points ajustés'); arMastersRush(box); }).catch(function () { $('mr-ok').disabled = false; toast('Enregistrement impossible'); });
        };
      });
    };
    $('mr-aj').onclick = function () { ajuster(null); };
    all('[data-mraj]', box).forEach(function (b) { b.onclick = function () { ajuster(b.dataset.mraj); }; });
    all('[data-mrsup]', box).forEach(function (b) { b.onclick = function () { if (!confirm('Annuler cette ligne de points ?')) return; b.disabled = true; q(sb.from('arena_points').delete().eq('id', b.dataset.mrsup)).then(function () { toast('Ligne annulée'); arMastersRush(box); }).catch(function () { b.disabled = false; toast('Action impossible'); }); }; });
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger les Rush Points.</div>'; });
}
// Quêtes Masters : créées par la direction (jour, semaine, mois, saison), validées automatiquement ou à la main
function arMastersQuetes(box) {
  Promise.all([q(sb.from('masters_quetes').select('*').order('actif', { ascending: false }).order('ordre').order('created_at')), q(sb.rpc('masters_classement'))]).then(function (r) {
    var Q = r[0] || [], L = r[1] || [];
    box.innerHTML = '<p class="mut small" style="margin:0 0 10px">Les quêtes rapportent des Rush Points. <b>Automatiques</b> : l\'appli compte les matchs, victoires ou adversaires différents sur la période. <b>À la main</b> : tu valides toi-même les joueurs qui l\'ont réussie. Une quête « chaque jour / semaine / mois » se refait à chaque nouvelle période.</p>' +
      '<div class="toolbar"><button class="btn" id="mq-new">+ Nouvelle quête</button></div>' +
      (Q.length ? '<div class="stack" style="gap:8px">' + Q.map(function (x) {
        var auto = x.critere !== 'manuel';
        return '<div class="card stack" style="gap:6px' + (x.actif ? '' : ';opacity:.6') + '"><div class="toolbar" style="margin:0;align-items:center"><b class="grow">🎯 ' + esc(x.titre) + ' <span class="badge">+' + (+x.points) + ' pts</span>' + (x.actif ? '' : ' <span class="badge b-warn">en pause</span>') + '</b>' +
          (!auto && x.actif ? '<button class="btn sm" data-mqv="' + x.id + '">Valider pour un joueur</button>' : '') + '<button class="btn sm line" data-mqe="' + x.id + '">Modifier</button></div>' +
          '<span class="small">' + esc(MQ_PER[x.periode] || x.periode) + ' · ' + (auto ? esc(MQ_CRI[x.critere]) + ' : <b>' + x.objectif + '</b>' : 'validée à la main') + (x.debut || x.fin ? ' · du ' + esc(x.debut || '…') + ' au ' + esc(x.fin || '…') : '') + '</span>' +
          (x.description ? '<span class="mut small">' + esc(x.description) + '</span>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="card empty">Aucune quête.</div>');
    var form = function (x) {
      x = x || { titre: '', description: '', periode: 'saison', critere: 'matchs', objectif: 1, points: 5, debut: '', fin: '', actif: true, ordre: Q.length + 1 };
      var opt = function (o, v) { return Object.keys(o).map(function (k) { return '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + o[k] + '</option>'; }).join(''); };
      panneau(x.id ? 'Modifier la quête' : 'Nouvelle quête', '<div class="stack" style="gap:10px">' +
        '<label class="l">Titre<input class="f" id="mq-t" maxlength="80" value="' + esc(x.titre) + '" placeholder="ex. Mission du week-end"></label>' +
        '<label class="l">Description (vue par les joueurs)<input class="f" id="mq-d" maxlength="160" value="' + esc(x.description || '') + '"></label>' +
        '<div class="row3"><label class="l">Période<select class="f" id="mq-p">' + opt(MQ_PER, x.periode) + '</select></label>' +
        '<label class="l">Comment elle se valide<select class="f" id="mq-c">' + opt(MQ_CRI, x.critere) + '</select></label>' +
        '<label class="l">Objectif<input class="f" type="number" min="1" id="mq-o" value="' + esc(x.objectif) + '"></label></div>' +
        '<div class="row3"><label class="l">Rush Points gagnés<input class="f" type="number" step="0.5" id="mq-pts" value="' + esc(x.points) + '"></label>' +
        '<label class="l">Début (facultatif)<input class="f" type="date" id="mq-db" value="' + esc(x.debut || '') + '"></label>' +
        '<label class="l">Fin (facultatif)<input class="f" type="date" id="mq-fn" value="' + esc(x.fin || '') + '"></label></div>' +
        '<label class="c"><input type="checkbox" id="mq-a"' + (x.actif ? ' checked' : '') + '> Quête active</label>' +
        '<div class="toolbar"><button class="btn" id="mq-ok">Enregistrer</button>' + (x.id ? '<button class="btn line" id="mq-sup">Supprimer</button>' : '') + '</div></div>', function () {
        var maj = function () { $('mq-o').disabled = $('mq-c').value === 'manuel'; }; $('mq-c').onchange = maj; maj();
        $('mq-ok').onclick = function () {
          var row = { titre: $('mq-t').value.trim(), description: $('mq-d').value.trim() || null, periode: $('mq-p').value, critere: $('mq-c').value, objectif: Math.max(1, parseInt($('mq-o').value, 10) || 1), points: parseFloat(String($('mq-pts').value).replace(',', '.')) || 0, debut: $('mq-db').value || null, fin: $('mq-fn').value || null, actif: $('mq-a').checked, ordre: x.ordre || 0 };
          if (!row.titre) return toast('Donne un titre à la quête');
          this.disabled = true;
          (x.id ? q(sb.from('masters_quetes').update(row).eq('id', x.id)) : q(sb.from('masters_quetes').insert(row))).then(function () { fermer(); toast('Quête enregistrée'); arMastersQuetes(box); }).catch(function () { $('mq-ok').disabled = false; toast('Enregistrement impossible'); });
        };
        if ($('mq-sup')) $('mq-sup').onclick = function () { if (!confirm('Supprimer cette quête ? Les points déjà donnés à la main pour elle seront retirés. Pour l\'arrêter sans rien retirer, décoche « Quête active ».')) return; q(sb.from('masters_quetes').delete().eq('id', x.id)).then(function () { fermer(); toast('Quête supprimée'); arMastersQuetes(box); }).catch(function () { toast('Suppression impossible'); }); };
      });
    };
    $('mq-new').onclick = function () { form(null); };
    all('[data-mqe]', box).forEach(function (b) { b.onclick = function () { form(Q.filter(function (x) { return x.id === b.dataset.mqe; })[0]); }; });
    all('[data-mqv]', box).forEach(function (b) { b.onclick = function () {
      var x = Q.filter(function (y) { return y.id === b.dataset.mqv; })[0];
      panneau('Valider « ' + x.titre + ' »', '<div class="stack" style="gap:10px"><span class="mut small">' + esc(MQ_PER[x.periode]) + ' · +' + (+x.points) + ' Rush Points. Une seule fois par joueur ' + (x.periode === 'saison' ? 'dans la saison' : 'et par période') + '.</span>' +
        '<label class="l">Joueur<select class="f" id="mqv-p">' + L.map(function (j) { return '<option value="' + j.personne_id + '">' + esc(j.joueur) + '</option>'; }).join('') + '</select></label>' +
        '<label class="l">Date de réussite<input class="f" type="date" id="mqv-d" value="' + isoJour(new Date()) + '"></label>' +
        '<button class="btn" id="mqv-ok">Valider</button></div>', function () {
        $('mqv-ok').onclick = function () {
          var d = $('mqv-d').value ? new Date($('mqv-d').value + 'T12:00:00') : new Date();
          this.disabled = true;
          q(sb.from('arena_points').insert({ personne_id: $('mqv-p').value, type: 'quete', motif: 'Quête : ' + x.titre, points: +x.points, circuit: 'masters', quete_id: x.id, periode_cle: mqCle(x.periode, d), date_points: d.toISOString(), created_by: A.user.id }))
            .then(function () { fermer(); toast('Quête validée : +' + (+x.points) + ' pts'); }).catch(function (e) { $('mqv-ok').disabled = false; toast(/duplicate|unique/i.test(String(e && (e.message || e.code))) || (e && e.code === '23505') ? 'Déjà validée pour ce joueur sur cette période' : 'Validation impossible'); });
        };
      });
    }; });
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger les quêtes.</div>'; });
}
function arVersus(box, tab) {
  var vide = function (titre, texte) { box.innerHTML = '<div class="card stack" style="gap:8px"><b>' + titre + '</b><span class="small mut">' + texte + '</span><span class="badge" style="align-self:flex-start">Arrive avec les défis dans l\'appli (V1)</span></div>'; };
  if (tab === 'demandes') return vide('Demandes de terrain', 'Quand deux joueurs acceptent un défi avec l\'option « Demander au club », la demande arrive ici (date, heure, fin estimée, format, joueurs) avec « Confirmer » (choix du terrain) ou « Indisponible ». La réservation reste faite à la main dans ADOC.');
  if (tab === 'matchs') return vide('Matchs', 'Tous les défis par statut (envoyé, accepté, terrain, score à confirmer, validé, litige, forfait, annulé), avec des filtres. Tu pourras tout corriger : score, statut, forfait. Les points vont dans le classement Tweener (jeunes) ou Masters (adultes) du joueur, il n\'y a pas de classement Versus.');
  if (tab === 'litiges') return vide('Litiges et scores non confirmés', 'Les matchs signalés par un joueur (avec son message) et ceux dont le second joueur n\'a pas confirmé le score après les rappels à 24 h et 48 h. Tu tranches ou tu valides le score déclaré.');
  if (tab === 'adoc') return vide('À saisir dans ADOC', 'Les matchs validés qui comptent comme match libre FFT, avec une case « Saisi dans ADOC » et la date. Jamais les forfaits. Alerte si un match attend depuis plus de 7 jours.');
  if (tab === 'joueurs') {
    q(sb.rpc('versus_joueurs')).then(function (L) {
      L = L || []; var cats = ['Orange', 'Vert', 'Jaune + Adultes'];
      box.innerHTML = '<p class="mut small" style="margin:0 0 10px">Tous les joueurs qui peuvent jouer en Versus, par catégorie (niveau club et classement FFT). Les adultes de NC à 30/1 sont tous ensemble dans Jaune + Adultes ; un jeune de moins de 13 ans n\'y voit que les jeunes. <span style="color:#1f9d55">●</span> = « Prêt à jouer ». Ceux qui ont coché « Je ne souhaite pas participer » ne reçoivent pas de défi.</p>' +
        '<div class="kpis">' + cats.map(function (c) { var n = L.filter(function (x) { return x.categorie === c && x.participe; }).length; return '<div class="kpi"><b>' + n + '</b><span>' + c + '</span></div>'; }).join('') + '<div class="kpi"><b>' + L.filter(function (x) { return x.pret; }).length + '</b><span>prêts à jouer</span></div></div>' +
        cats.map(function (c) {
          var l = L.filter(function (x) { return x.categorie === c; });
          return '<div class="sect">' + c + ' (' + l.filter(function (x) { return x.participe; }).length + ')</div>' + (l.length ? '<div class="tw"><table class="t"><tbody>' + l.map(function (x) {
            return '<tr' + (x.participe ? '' : ' style="opacity:.6"') + '><td style="width:18px">' + (x.pret ? '<span title="Prêt à jouer" style="color:#1f9d55;font-size:16px">●</span>' : '') + '</td><td><b>' + esc(x.joueur) + '</b>' + (x.moins13 ? ' <span class="badge">- de 13 ans</span>' : '') + (x.participe ? '' : ' <span class="badge b-warn">ne participe pas</span>') + '</td><td class="small">' + esc(x.niveau || '') + (x.classement_fft ? ' · ' + esc(x.classement_fft) : '') + '</td><td class="act">' +
              (x.participe ? '<button class="btn sm line" data-vsx="' + x.personne_id + '|0">Retirer</button>' : '<button class="btn sm" data-vsx="' + x.personne_id + '|1">Remettre</button>') + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<div class="mut small">Personne pour l\'instant.</div>');
        }).join('');
      all('[data-vsx]', box).forEach(function (b) { b.onclick = function () { var v = b.dataset.vsx.split('|'); b.disabled = true; majChoix(v[0], v[1] === '1' ? { versus: true } : { versus: false, versus_pret: false }).then(function () { toast(v[1] === '1' ? 'Remis dans Versus' : 'Retiré de Versus'); arVersus(box, 'joueurs'); }).catch(function () { b.disabled = false; toast('Action impossible'); }); }; });
    }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger les joueurs Versus.</div>'; });
    return;
  }
  // Réglages : enregistrés dans reglages_publics (clé versus_reglages), lus par l'appli
  q(sb.from('reglages_publics').select('valeur').eq('cle', 'versus_reglages').maybeSingle()).then(function (r) {
    var V = Object.assign(JSON.parse(JSON.stringify(VS_DEF)), (r && r.valeur) || {}), FMTS = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F9'];
    var num = function (k, lab, suf) { return '<label class="l">' + lab + '<input class="f" type="number" min="0" data-vs="' + k + '" value="' + esc(V[k]) + '"' + (suf ? ' placeholder="' + suf + '"' : '') + '></label>'; };
    box.innerHTML = '<div class="card stack" style="gap:10px"><div class="sect" style="margin-top:0">Formats autorisés par catégorie</div>' +
      Object.keys(VS_DEF.formats).map(function (c) { return '<div><b class="small">' + c + '</b><div class="chips" style="margin-top:4px">' + FMTS.map(function (f) { var on = (V.formats[c] || []).indexOf(f) >= 0; return '<label class="chip' + (on ? ' on' : '') + '"><input type="checkbox" data-vf="' + c + '|' + f + '"' + (on ? ' checked' : '') + ' style="display:none">' + f + '</label>'; }).join('') + '</div></div>'; }).join('') +
      '<div class="sect">Durée indicative de chaque format</div><div class="row3">' + FMTS.map(function (f) { return '<label class="l">' + f + '<input class="f" data-vd="' + f + '" value="' + esc(V.durees[f] || '') + '" placeholder="à fixer"></label>'; }).join('') + '</div>' +
      '<label class="c"><input type="checkbox" id="vs-ov"' + (V.orange_vert ? ' checked' : '') + '> Autoriser Orange contre Vert (à confirmer avec la ligue)</label>' +
      '<div class="sect">Défis</div><div class="row3">' + num('plages', 'Plages proposées (3 à 5)') + num('expiration_h', 'Expiration sans réponse (h)') + num('annulation_h', 'Annulation sans pénalité (h)') + num('confirmation_h', 'Confirmation du score (h)') + num('meme_adversaire_mois', 'Matchs par mois contre le même adversaire') + num('defis_attente', 'Défis en attente maximum') + '</div>' +
      '<div class="sect">Barème (points dans le classement du joueur)</div><div class="row3">' + num('tweener_v', 'Tweener : victoire') + num('tweener_d', 'Tweener : défaite') + num('masters_v', 'Masters : victoire', 'à définir') + num('masters_d', 'Masters : défaite', 'à définir') + '</div>' +
      '<div class="sect">Saison</div><div class="row3"><label class="l">Début<input class="f" type="date" data-vs="saison_debut" value="' + esc(V.saison_debut) + '"></label><label class="l">Fin<input class="f" type="date" data-vs="saison_fin" value="' + esc(V.saison_fin) + '"></label></div>' +
      '<button class="btn" id="vs-ok" style="align-self:flex-start">Enregistrer les réglages</button></div>';
    lierChips(box);
    $('vs-ok').onclick = function () {
      var b = this, F = {};
      all('[data-vf]', box).forEach(function (i) { if (!i.checked) return; var v = i.dataset.vf.split('|'); (F[v[0]] = F[v[0]] || []).push(v[1]); });
      V.formats = F; all('[data-vd]', box).forEach(function (i) { V.durees[i.dataset.vd] = i.value.trim(); });
      all('[data-vs]', box).forEach(function (i) { V[i.dataset.vs] = i.type === 'number' ? (i.value === '' ? '' : +i.value) : i.value; });
      V.orange_vert = $('vs-ov').checked;
      if (V.plages < 3 || V.plages > 5) return toast('Entre 3 et 5 plages');
      b.disabled = true;
      q(sb.from('reglages_publics').upsert({ cle: 'versus_reglages', valeur: V, maj_le: new Date().toISOString() })).then(function () { toast('Réglages Versus enregistrés'); }).catch(function () { toast('Enregistrement impossible'); }).then(function () { b.disabled = false; });
    };
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger les réglages.</div>'; });
}
// ---------- Notifications automatiques CLOC'ARENA (table arena_notif_messages, envoi par la tâche prive.arena_notif_traiter) ----------
// Pour chaque classement : des messages « prise de la 1re place » et « perte de la 1re place », l'appli en tire un au hasard.
// Messages de secours (classement 'tous') : utilisés quand un classement n'a aucun message actif. Récap de résultats : Tweener, une notif par soirée.
var NT_CLASS = {
  tweener: [['tweener:general', 'Général'], ['tweener:filles', 'Filles'], ['tweener:garcons', 'Garçons'], ['tweener:niveau:Blanc', 'Blanc'], ['tweener:niveau:Violet', 'Violet'], ['tweener:niveau:Rouge', 'Rouge'], ['tweener:niveau:Orange', 'Orange'], ['tweener:niveau:Vert', 'Vert'], ['tweener:niveau:Jaune', 'Jaune']],
  masters: [['masters:atp', 'Classement ATP'], ['masters:rush', 'Rush Points']]
};
var NT_TYPES = {
  resultats: ['🎾 Récap de résultats', 'Envoyé à chaque joueur de la séance, 2 min après ta dernière saisie : un seul message pour toute la soirée.', ['prenom', 'bilan', 'points']],
  prise_tete: ['👑 Prise de la 1re place', 'Envoyé au joueur qui devient n°1 de ce classement.', ['prenom', 'classement']],
  perte_tete: ['⚔️ Perte de la 1re place', 'Envoyé au joueur qui n\'est plus n°1 de ce classement.', ['prenom', 'classement', 'rival']]
};
var NT_VARS = { prenom: ['{prenom}', 'prénom du joueur', 'Manon'], classement: ['{classement}', 'nom du classement', 'Rouge'], rival: ['{rival}', 'prénom du nouveau n°1', 'Izia'], bilan: ['{bilan}', 'ex. « 5 victoires sur 7 matchs »', '5 victoires sur 7 matchs'], points: ['{points}', 'ex. « 23 pts »', '23 pts'] };
var NT = { sel: {} };
function ntApercu(t, lab) { return Object.keys(NT_VARS).reduce(function (s, k) { return s.split(NT_VARS[k][0]).join(k === 'classement' && lab ? lab : NT_VARS[k][2]); }, t || ''); }
function arNotifs(box, circuit) {
  var C = NT_CLASS[circuit] || NT_CLASS.tweener;
  var secs = (circuit === 'tweener' ? [['resultats', '🎾 Récap de résultats']] : []).concat(C.map(function (c) { return [c[0], c[1]]; }), [['tous', 'Messages de secours']]);
  if (!secs.some(function (s) { return s[0] === NT.sel[circuit]; })) NT.sel[circuit] = secs[0][0];
  var sel = NT.sel[circuit];
  q(sb.from('arena_notif_messages').select('*').order('created_at')).then(function (M) {
    M = M || [];
    var liste = function (type, cle) { return M.filter(function (m) { return m.type === type && m.classement === cle; }); };
    var actifs = function (cle) { return M.filter(function (m) { return m.actif && m.classement === cle && m.type !== 'resultats'; }).length; };
    var carte = function (type, cle) {
      var T = NT_TYPES[type], L = liste(type, cle), n = L.filter(function (m) { return m.actif; }).length, lab = (C.filter(function (c) { return c[0] === cle; })[0] || [])[1];
      return '<div class="card stack" style="gap:8px"><div class="toolbar" style="margin:0;align-items:center"><b class="grow">' + T[0] + ' <span class="badge' + (n >= 5 ? '' : ' b-warn') + '">' + n + ' actif' + (n > 1 ? 's' : '') + ' · 5 conseillés</span></b><button class="btn sm" data-ntnew="' + type + '|' + cle + '">+ Ajouter</button></div>' +
        '<span class="mut small">' + T[1] + (cle !== 'tous' && type !== 'resultats' && !n ? ' <b>Aucun message ici pour l\'instant : l\'appli prend un message de secours.</b>' : '') + '</span>' +
        (L.length ? L.map(function (m) {
          return '<div class="toolbar" style="margin:0;align-items:center;padding:8px 0;border-top:1px solid var(--bd)' + (m.actif ? '' : ';opacity:.55') + '"><span class="grow small">' + esc(m.texte) + '<div class="xs mut" style="margin-top:2px">Aperçu : ' + esc(ntApercu(m.texte, lab)) + '</div></span>' +
            '<label class="c xs" title="Actif : peut être tiré au sort"><input type="checkbox" data-ntact="' + m.id + '"' + (m.actif ? ' checked' : '') + '> actif</label>' +
            '<button class="btn sm line" data-nted="' + m.id + '">Modifier</button><button class="btn sm line" data-ntsup="' + m.id + '" aria-label="Supprimer">✕</button></div>';
        }).join('') : '<div class="mut small">Aucun message.</div>') + '</div>';
    };
    box.innerHTML = '<p class="mut small" style="margin:0 0 10px">Les notifications partent toutes seules dès que tu saisis des résultats, seulement aux joueurs concernés et à leurs familles. Pour chaque classement, mets jusqu\'à 5 messages (ou plus) : l\'appli en tire un <b>au hasard</b> à chaque fois. Si un joueur prend plusieurs classements d\'un coup, le message vient du plus important (Général, puis Filles / Garçons, puis niveau) et {classement} les cite tous. <b>2 notifs maximum par joueur</b> : son récap de points + une seule notif de classement (s\'il gagne une 1re place, c\'est celle-là ; sinon celle de la place perdue).</p>' +
      '<div class="chips" style="margin-bottom:12px">' + secs.map(function (s) {
        var n = s[0] === 'resultats' ? M.filter(function (m) { return m.actif && m.type === 'resultats'; }).length : actifs(s[0]);
        return '<button class="chip' + (s[0] === sel ? ' on' : '') + '" data-ntsel="' + s[0] + '">' + esc(s[1]) + '<span class="nb">' + (n || '') + '</span></button>';
      }).join('') + '</div>' +
      (sel === 'resultats' ? carte('resultats', 'tous') : '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;align-items:start">' + carte('prise_tete', sel) + carte('perte_tete', sel) + '</div>') +
      (sel === 'tous' ? '<p class="mut xs" style="margin-top:8px">Messages de secours : utilisés pour tous les classements qui n\'ont pas encore leurs propres messages actifs.</p>' : '');
    all('[data-ntsel]', box).forEach(function (b) { b.onclick = function () { NT.sel[circuit] = b.dataset.ntsel; arNotifs(box, circuit); }; });
    var form = function (m) {
      var T = NT_TYPES[m.type], cl = m.classement === 'tous' ? (m.type === 'resultats' ? 'Tweener' : 'secours (tous les classements)') : ((C.filter(function (c) { return c[0] === m.classement; })[0] || [])[1] || m.classement);
      panneau((m.id ? 'Modifier' : 'Nouveau message') + ' · ' + T[0].replace(/^\S+\s/, ''), '<div class="stack" style="gap:10px"><span class="mut small">Classement : <b>' + esc(cl) + '</b>. ' + T[1] + '</span>' +
        '<label class="l">Message (200 caractères max)<textarea class="f" id="nt-t" rows="4" maxlength="200">' + esc(m.texte || '') + '</textarea></label>' +
        '<div class="small">Variables (touche pour insérer) :</div><div class="chips">' + T[2].map(function (k) { return '<button class="chip" type="button" data-ntvar="' + NT_VARS[k][0] + '" title="' + esc(NT_VARS[k][1]) + '">' + NT_VARS[k][0] + '</button>'; }).join('') + '</div>' +
        '<span class="mut xs">' + T[2].map(function (k) { return NT_VARS[k][0] + ' = ' + NT_VARS[k][1]; }).join(' · ') + '</span>' +
        '<div class="card small" style="background:var(--bg,#f6f7f9)"><b class="xs mut">APERÇU SUR LE TÉLÉPHONE</b><div id="nt-ap" style="margin-top:4px"></div></div>' +
        '<label class="c"><input type="checkbox" id="nt-a"' + (m.actif !== false ? ' checked' : '') + '> Actif (peut être tiré au sort)</label>' +
        '<button class="btn" id="nt-ok">Enregistrer</button></div>', function () {
        var lab = (C.filter(function (c) { return c[0] === m.classement; })[0] || [])[1], ta = $('nt-t'), maj = function () { $('nt-ap').textContent = ntApercu(ta.value, lab) || '…'; };
        ta.oninput = maj; maj();
        all('[data-ntvar]').forEach(function (b) { b.onclick = function () {
          var v = b.dataset.ntvar, d = ta.selectionStart || ta.value.length, f = ta.selectionEnd || d;
          ta.value = (ta.value.slice(0, d) + v + ta.value.slice(f)).slice(0, 200); ta.focus(); ta.selectionStart = ta.selectionEnd = d + v.length; maj();
        }; });
        $('nt-ok').onclick = function () {
          var t = ta.value.trim();
          if (t.length < 3) return toast('Écris un message');
          if (T[2].indexOf('prenom') >= 0 && t.indexOf('{prenom}') < 0 && !confirm('Le message ne contient pas {prenom}. Les parents ne sauront pas de quel enfant il s\'agit. Enregistrer quand même ?')) return;
          var row = { type: m.type, classement: m.classement, texte: t, actif: $('nt-a').checked };
          this.disabled = true;
          (m.id ? q(sb.from('arena_notif_messages').update(row).eq('id', m.id)) : q(sb.from('arena_notif_messages').insert(row))).then(function () { fermer(); toast('Message enregistré'); arNotifs(box, circuit); }).catch(function () { $('nt-ok').disabled = false; toast('Enregistrement impossible'); });
        };
      });
    };
    all('[data-ntnew]', box).forEach(function (b) { b.onclick = function () { var v = b.dataset.ntnew.split('|'); form({ type: v[0], classement: v[1], texte: '', actif: true }); }; });
    all('[data-nted]', box).forEach(function (b) { b.onclick = function () { form(M.filter(function (m) { return m.id === b.dataset.nted; })[0]); }; });
    all('[data-ntact]', box).forEach(function (c) { c.onchange = function () { c.disabled = true; q(sb.from('arena_notif_messages').update({ actif: c.checked }).eq('id', c.dataset.ntact)).then(function () { toast(c.checked ? 'Message activé' : 'Message en pause'); arNotifs(box, circuit); }).catch(function () { c.disabled = false; toast('Action impossible'); }); }; });
    all('[data-ntsup]', box).forEach(function (b) { b.onclick = function () { if (!confirm('Supprimer ce message ?')) return; b.disabled = true; q(sb.from('arena_notif_messages').delete().eq('id', b.dataset.ntsup)).then(function () { toast('Message supprimé'); arNotifs(box, circuit); }).catch(function () { b.disabled = false; toast('Suppression impossible'); }); }; });
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger les messages de notification.</div>'; });
}
function vueArena(m, arg, suite) {
  if (arg === 'tweener' || arg === 'masters' || arg === 'versus') AR.circuit = arg;
  else if (arg) { AR.tab = arg; if (arg === 'seances' || arg === 'inscriptions' || arg === 'edition') AR.circuit = 'tweener'; } // séances et inscriptions : Tweener
  var dir = aRole('direction');
  // Tweener : séances et inscriptions (bureau compris). Masters et Versus : direction sportive.
  var tabs = AR_ONGLETS[AR.circuit].filter(function (t) { return t[0] === 'seances' ? peut('evenements') : t[0] === 'inscriptions' ? peut('inscriptions') : (AR.circuit === 'masters' && t[0] === 'joueurs') ? (dir || aRole('enseignant')) : dir; });
  if (!tabs.some(function (t) { return t[0] === AR.tab; })) AR.tab = tabs.length ? tabs[0][0] : '';
  var circ = AR_CIRCUITS.filter(function (c) { return c[0] === AR.circuit; })[0];
  m.innerHTML = entete('CLOC\'ARENA', 'Les trois circuits du club. Les résultats sont saisis uniquement par la direction sportive.') +
    '<div class="ar-circ">' + AR_CIRCUITS.map(function (c) { return '<a href="#/arena/' + c[0] + '" class="' + (c[0] === AR.circuit ? 'on' : '') + '" style="background:' + c[3] + '"><b>' + c[1] + '</b><span>' + c[2] + '</span></a>'; }).join('') + '</div>' +
    (AR.circuit !== 'tweener' ? '<div class="card" id="ar-prep" style="margin-bottom:12px;padding:12px 14px"><div class="skel" style="height:22px"></div></div>' : '') +
    (tabs.length ? '<div class="chips" style="margin-bottom:14px">' + tabs.map(function (t) { return '<button class="chip' + (AR.tab === t[0] ? ' on' : '') + '" data-artab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' : '') +
    '<div id="ar-l"><div class="skel"></div></div>';
  all('[data-artab]').forEach(function (b) { b.onclick = function () { AR.tab = b.dataset.artab; vueArena(m, null, null); }; });
  var box = $('ar-l');
  if (AR.circuit !== 'tweener') arPreparation(AR.circuit, circ[1]);
  if (AR.tab === 'seances') return vueEvenements(box, suite, { titre: 'Séances ' + circ[1], sous: 'Dates, groupes, places et inscriptions des séances ' + circ[1] + '. Elles apparaissent dans l\'agenda des adhérents des groupes choisis.', types: ['seance'], def: 'seance', btn: 'Nouvelle séance', circuit: AR.circuit });
  if (AR.tab === 'inscriptions') return vueInscriptions(box, suite, { types: ['seance'], circuit: AR.circuit, titre: 'Inscriptions ' + circ[1], base: '#/arena/inscriptions/' });
  if (!dir && AR.circuit === 'masters' && AR.tab === 'joueurs') return arMasters(box, 'joueurs'); // les enseignants valident les demandes de retrait
  if (!dir) { box.innerHTML = '<div class="card empty">Réservé à la direction sportive.</div>'; return; }
  if (AR.circuit === 'versus') return arVersus(box, AR.tab);
  if (AR.tab === 'edition') return window.EditionArena ? window.EditionArena.vue(box, { sb: sb, q: q, esc: esc, all: all, toast: toast, $: $, panneau: panneau, fermer: fermer }) : (box.innerHTML = '<div class="card empty">Page indisponible : recharge la page.</div>'); // edition.js
  if (AR.tab === 'affiches') return window.arAffiches ? window.arAffiches(box, { sb: sb, q: q, chargerPers: chargerPers, esc: esc, all: all, toast: toast, $: $ }) : (box.innerHTML = '<div class="card empty">Affiches indisponibles : recharge la page.</div>'); // affiches.js
  if (AR.tab === 'cartes') return window.arCartes ? window.arCartes(box, { sb: sb, q: q, chargerPers: chargerPers, esc: esc, all: all, toast: toast, $: $ }) : (box.innerHTML = '<div class="card empty">Cartes indisponibles : recharge la page.</div>'); // cartes.js
  if (AR.tab === 'notifs') return arNotifs(box, AR.circuit);
  if (AR.tab === 'defi') return window.gsDefi ? window.gsDefi(box, { sb: sb, q: q, esc: esc, toast: toast, $: $, direction: true, contexte: 'tweener' }) : (box.innerHTML = '<div class="card empty">Tournoi Défi indisponible : recharge la page.</div>'); // defi.js
  if (AR.tab === 'import') return window.gsDefiImport ? window.gsDefiImport(box, { sb: sb, q: q, esc: esc, toast: toast, $: $ }) : (box.innerHTML = '<div class="card empty">Import indisponible : recharge la page.</div>'); // defi.js
  if (AR.tab === 'challenge') return window.arChallenge ? window.arChallenge(box, { sb: sb, q: q, chargerPers: chargerPers, esc: esc, all: all, toast: toast, $: $ }) : (box.innerHTML = '<div class="card empty">Challenge Week indisponible : recharge la page.</div>'); // challenge.js
  if (AR.circuit === 'masters' && ['classement', 'joueurs', 'rush', 'quetes', 'finale'].indexOf(AR.tab) >= 0) return arMasters(box, AR.tab);
  var prep = Promise.all([
    AR.jc[AR.circuit] ? AR.jc[AR.circuit] : AR.circuit === 'tweener' ? q(sb.from('personnes').select('id, prenom, nom, niveau_arena').not('arena_id', 'is', null).eq('actif', true).order('prenom'))
      : Promise.all([q(sb.rpc('masters_classement')), chargerPers()]).then(function (r) { var P = r[1] || []; return (r[0] || []).map(function (x) { var p = P.filter(function (y) { return y.id === x.personne_id; })[0] || {}; return { id: x.personne_id, prenom: (x.rang + '. ') + (p.prenom || x.joueur), nom: p.nom || '', niveau_arena: x.niveau }; }); }),
    AR.formats ? AR.formats : q(sb.from('arena_formats').select('*').order('ordre'))
  ]).then(function (r) { AR.joueurs = AR.jc[AR.circuit] = r[0] || []; AR.formats = r[1] || []; if (AR.formC !== AR.circuit) { AR.form = null; AR.formC = AR.circuit; } });
  prep.then(function () {
    if (AR.tab === 'historique') arHistorique(box); else if (AR.tab === 'niveaux') arNiveaux(box); else arSaisir(box);
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger CLOC\'ARENA.</div>'; });
}
// Choix « Un match » / « Plusieurs matchs » au-dessus de la saisie (Tweener)
function arSaisirModes(box, suite) {
  box.innerHTML = '<div class="chips" style="margin-bottom:12px"><button class="chip' + (AR.saisie !== 'multi' ? ' on' : '') + '" data-armode="un">Un match</button><button class="chip' + (AR.saisie === 'multi' ? ' on' : '') + '" data-armode="multi">Plusieurs matchs</button></div><div id="ar-mode-box"></div>';
  all('[data-armode]', box).forEach(function (b) { b.onclick = function () { AR.saisie = b.dataset.armode; arSaisir(box); }; });
  suite();
}
// ---------- Saisie de plusieurs matchs à la suite (demande de Dorian, 12/12/2026) ----------
// Une ligne par match : joueur 1, joueur 2, score. On tape les premières lettres (« MAT » → Matteo), Entrée choisit et passe à la case suivante ;
// Entrée sur un score complet ajoute la ligne suivante. Cases de score selon le format : 2 cases (tie-break, super tie-break, flash match)
// ou 2 à 3 manches (match court, match libre). Double : on choisit le format du double, les cases suivent. Rien n'est compté avant « Enregistrer ».
function arFmt(code) { return AR.formats.filter(function (x) { return x.code === code; })[0] || null; }
function arCasesUniques(f) { return !!f && /tie|flash/i.test(f.code + ' ' + f.libelle); } // un seul score à 2 cases
function arSans(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function arSaisirMulti(box) {
  var simples = AR.formats.filter(function (x) { return !x.double; });
  var M = AR.multi || (AR.multi = { date: isoJour(new Date()), niv: [], lignes: [] });
  var nouvelle = function (prec) { return { format: prec ? prec.format : (simples[0] || AR.formats[0] || {}).code, sous: prec ? prec.sous : (simples[0] || {}).code, j: ['', '', '', ''], t: ['', '', '', ''], inv: [false, false, false, false], sets: [['', ''], ['', ''], ['', '']], err: '' }; };
  if (!M.lignes.length) M.lignes.push(nouvelle());
  var liste = AR.joueurs.filter(function (j) { return !M.niv.length || M.niv.indexOf(j.niveau_arena) >= 0; });
  var joueur = function (id) { return AR.joueurs.filter(function (x) { return x.id === id; })[0]; };
  var court = function (j) { return j ? j.prenom + ' ' + String(j.nom || '').charAt(0) + '.' : ''; };
  var chercher = function (txt) {
    var t = arSans(txt).trim(); if (!t) return [];
    return liste.filter(function (j) { var p = arSans(j.prenom), n = arSans(j.nom); return p.indexOf(t) === 0 || n.indexOf(t) === 0 || (p + ' ' + n).indexOf(t) === 0; }).slice(0, 6);
  };
  var dbl = function (L) { var f = arFmt(L.format); return !!(f && f.double); };
  var forme = function (L) { return arCasesUniques(arFmt(dbl(L) ? L.sous : L.format)) ? 1 : 3; };
  var places = function (L) { return dbl(L) ? [0, 1, 2, 3] : [0, 2]; };
  var scoreTxt = function (L) { return L.sets.slice(0, forme(L)).filter(function (x) { return x[0] !== '' && x[1] !== ''; }).map(function (x) { return (+x[0]) + '-' + (+x[1]); }).join(' '); };
  var vide = function (L) { return !L.j.some(Boolean) && !L.t.some(function (x) { return String(x).trim(); }) && !L.sets.some(function (x) { return x[0] !== '' || x[1] !== ''; }); };
  var probleme = function (L) {
    var ids = places(L).map(function (k) { return L.j[k]; });
    if (ids.some(function (x) { return !x; })) return 'choisis tous les joueurs';
    if (ids.filter(function (x, i) { return ids.indexOf(x) !== i; }).length) return 'un joueur apparaît deux fois';
    if (!arLireScore(scoreTxt(L))) return 'score incomplet ou invalide';
    return '';
  };
  var apercu = function (L) {
    var lu = probleme(L) ? null : arLireScore(scoreTxt(L)); if (!lu) return '';
    var f = arFmt(L.format) || {}, eq = function (n) { return (dbl(L) ? [n === 1 ? 0 : 2, n === 1 ? 1 : 3] : [n === 1 ? 0 : 2]).map(function (k) { return court(joueur(L.j[k])); }).join(' / '); };
    return '🏆 <b>' + esc(eq(lu.vainqueur)) + '</b> +' + (+f.points_victoire) + ' · ' + esc(eq(lu.vainqueur === 1 ? 2 : 1)) + ' +' + (+f.points_defaite);
  };
  var optsFmt = function (val, l) { return l.map(function (x) { return '<option value="' + esc(x.code) + '"' + (x.code === val ? ' selected' : '') + '>' + esc(x.libelle) + '</option>'; }).join(''); };
  var caseJoueur = function (L, i, k) {
    var j = joueur(L.j[k]);
    return '<div style="position:relative;flex:1 1 150px;min-width:130px;max-width:230px"><input class="f" data-mf data-mj="' + i + '-' + k + '" autocomplete="off" placeholder="' + (dbl(L) ? (k < 2 ? 'Équipe 1' : 'Équipe 2') : (k < 2 ? 'Joueur 1' : 'Joueur 2')) + '" value="' + esc(j ? court(j) : L.t[k]) + '"' + (j ? ' style="border-color:var(--ok,#2e7d32);font-weight:600"' : '') + '>' +
      '<label class="c xs" style="margin-top:2px" title="Un invité ne compte pas au classement"><input type="checkbox" data-minv="' + i + '-' + k + '"' + (L.inv[k] ? ' checked' : '') + '> invité</label>' +
      '<div data-msug="' + i + '-' + k + '" class="card" style="position:absolute;z-index:20;left:0;right:0;top:38px;padding:4px;display:none"></div></div>';
  };
  var ligneHtml = function (L, i) {
    var n = forme(L), pl = places(L);
    return '<div class="card" data-ml="' + i + '" style="padding:10px 12px;margin-bottom:8px">' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<b class="small mut" style="width:22px">' + (i + 1) + '.</b>' +
      '<select class="f" data-mfmt="' + i + '" style="width:auto">' + optsFmt(L.format, AR.formats) + '</select>' +
      (dbl(L) ? '<select class="f" data-msous="' + i + '" style="width:auto" title="Format du double">' + optsFmt(L.sous, simples) + '</select>' : '') +
      '<div style="display:flex;gap:6px;flex:2 1 300px;flex-wrap:wrap">' + pl.filter(function (k) { return k < 2; }).map(function (k) { return caseJoueur(L, i, k); }).join('') + '<b style="align-self:center">vs</b>' + pl.filter(function (k) { return k >= 2; }).map(function (k) { return caseJoueur(L, i, k); }).join('') + '</div>' +
      '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">' + [0, 1, 2].slice(0, n).map(function (s) {
        var v = L.sets[s];
        return '<span style="display:inline-flex;gap:2px;align-items:center"' + (n > 1 ? ' title="' + (s === 2 ? 'Manche 3 / super tie-break (facultatif)' : 'Manche ' + (s + 1)) + '"' : '') + '><input class="f" data-mf data-mset="' + i + '-' + s + '-0" type="number" inputmode="numeric" min="0" max="99" value="' + esc(v[0]) + '" style="width:52px;text-align:center' + (s === 2 ? ';opacity:.8' : '') + '"><b>-</b><input class="f" data-mf data-mset="' + i + '-' + s + '-1" type="number" inputmode="numeric" min="0" max="99" value="' + esc(v[1]) + '" style="width:52px;text-align:center' + (s === 2 ? ';opacity:.8' : '') + '"></span>';
      }).join('') + '</div>' +
      '<button class="btn sm ghost" data-mdel="' + i + '" title="Retirer la ligne">✕</button></div>' +
      '<div class="small" data-mp="' + i + '" style="margin-top:6px;min-height:18px">' + (L.err ? '<span style="color:var(--ko,#c62828)">' + esc(L.err) + '</span>' : apercu(L)) + '</div></div>';
  };
  var rendre = function (focus) {
    var prets = M.lignes.filter(function (L) { return !vide(L) && !probleme(L); }).length;
    box.innerHTML = '<div class="card stack" style="margin-bottom:12px">' +
      '<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:end"><label class="l" style="margin:0">Date des matchs<input class="f" type="date" id="mt-date" value="' + esc(M.date) + '"></label>' +
      '<div class="stack" style="gap:4px"><span class="small mut">Filtrer les joueurs par niveau</span><div class="chips"><button class="chip' + (!M.niv.length ? ' on' : '') + '" data-mniv="">Tous</button>' + AR_NIVEAUX.map(function (x) { return '<button class="chip' + (M.niv.indexOf(x) >= 0 ? ' on' : '') + '" data-mniv="' + x + '">' + x + '</button>'; }).join('') + '</div></div></div>' +
      '<span class="mut xs">Tape les premières lettres du prénom (ex. « MAT » pour Matteo) puis Entrée. Entrée sur un score complet ajoute la ligne suivante. Barème : ' + AR.formats.map(function (x) { return esc(x.libelle) + ' ' + (+x.points_victoire) + '/' + (+x.points_defaite); }).join(' · ') + '. Coche « invité » sous le nom d\'un joueur qui ne compte pas au classement.</span></div>' +
      M.lignes.map(ligneHtml).join('') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px"><button class="btn line" id="mt-add">+ Ajouter un match</button><button class="btn" id="mt-save"' + (prets ? '' : ' disabled') + '>Enregistrer ' + (prets > 1 ? 'les ' + prets + ' matchs' : prets === 1 ? 'le match' : 'les matchs') + '</button></div>' +
      '<p class="mut xs" style="margin-top:6px">Rien n\'est compté avant « Enregistrer ». Ensuite, les résultats comptent tout de suite dans le classement. En cas d\'erreur : Historique des saisies → Annuler.</p>';
    brancher();
    if (focus) { var el = box.querySelector(focus); if (el) el.focus(); }
  };
  var majBouton = function () {
    var prets = M.lignes.filter(function (L) { return !vide(L) && !probleme(L); }).length, b = $('mt-save');
    if (b) { b.disabled = !prets; b.textContent = 'Enregistrer ' + (prets > 1 ? 'les ' + prets + ' matchs' : prets === 1 ? 'le match' : 'les matchs'); }
  };
  var majApercu = function (i) { var L = M.lignes[i], p = box.querySelector('[data-mp="' + i + '"]'); L.err = ''; if (p) p.innerHTML = apercu(L); majBouton(); };
  var suivant = function (el) { var l = all('[data-mf]', box), k = l.indexOf(el); if (k >= 0 && l[k + 1]) l[k + 1].focus(); };
  var ajouter = function () { var prec = M.lignes[M.lignes.length - 1]; M.lignes.push(nouvelle(prec)); var i = M.lignes.length - 1; rendre('[data-mj="' + i + '-0"]'); };
  var choisir = function (inp, id) {
    var x = inp.dataset.mj.split('-'), L = M.lignes[+x[0]], k = +x[1], j = joueur(id);
    L.j[k] = id; L.t[k] = ''; inp.value = court(j); inp.style.borderColor = 'var(--ok,#2e7d32)'; inp.style.fontWeight = '600';
    var s = box.querySelector('[data-msug="' + inp.dataset.mj + '"]'); if (s) s.style.display = 'none';
    majApercu(+x[0]); suivant(inp);
  };
  function brancher() {
    $('mt-date').onchange = function () { M.date = this.value; };
    all('[data-mniv]', box).forEach(function (b) { b.onclick = function () { var n = b.dataset.mniv, k = M.niv.indexOf(n); if (!n) M.niv = []; else if (k >= 0) M.niv.splice(k, 1); else M.niv.push(n); arSaisirMulti(box); }; });
    all('[data-mfmt]', box).forEach(function (s) { s.onchange = function () { var i = +s.dataset.mfmt; M.lignes[i].format = s.value; M.lignes[i].err = ''; rendre('[data-mfmt="' + i + '"]'); }; });
    all('[data-msous]', box).forEach(function (s) { s.onchange = function () { var i = +s.dataset.msous; M.lignes[i].sous = s.value; rendre('[data-msous="' + i + '"]'); }; });
    all('[data-mdel]', box).forEach(function (b) { b.onclick = function () { M.lignes.splice(+b.dataset.mdel, 1); rendre(); }; });
    $('mt-add').onclick = ajouter;
    all('[data-mj]', box).forEach(function (inp) {
      var x = inp.dataset.mj.split('-'), i = +x[0], k = +x[1], L = M.lignes[i], sug = box.querySelector('[data-msug="' + inp.dataset.mj + '"]');
      var montrer = function () {
        var l = L.j[k] ? [] : chercher(inp.value);
        sug.innerHTML = l.map(function (j, n) { return '<button type="button" class="btn sm ghost" data-mpick="' + j.id + '" style="display:flex;width:100%;justify-content:space-between' + (n ? '' : ';font-weight:700') + '"><span>' + esc(j.prenom + ' ' + j.nom) + '</span><span class="mut xs">' + esc(j.niveau_arena || '') + '</span></button>'; }).join('') || (inp.value.trim() && !L.j[k] ? '<span class="mut xs" style="padding:4px">Aucun joueur' + (M.niv.length ? ' dans ce niveau' : '') + '</span>' : '');
        sug.style.display = sug.innerHTML ? 'block' : 'none';
        all('[data-mpick]', sug).forEach(function (b) { b.onmousedown = function (e) { e.preventDefault(); choisir(inp, b.dataset.mpick); }; });
      };
      inp.oninput = function () { L.t[k] = inp.value; L.j[k] = ''; inp.style.borderColor = ''; inp.style.fontWeight = ''; majApercu(i); montrer(); };
      inp.onfocus = function () { if (!L.j[k]) montrer(); };
      inp.onblur = function () { setTimeout(function () { sug.style.display = 'none'; }, 150); };
      inp.onkeydown = function (e) {
        if (e.key !== 'Enter' && e.key !== 'Tab') return;
        if (L.j[k]) { if (e.key === 'Enter') { e.preventDefault(); suivant(inp); } return; }
        var l = chercher(inp.value); if (!l.length) { if (e.key === 'Enter') e.preventDefault(); return; }
        e.preventDefault(); choisir(inp, l[0].id);
      };
    });
    all('[data-minv]', box).forEach(function (c) { c.onchange = function () { var x = c.dataset.minv.split('-'); M.lignes[+x[0]].inv[+x[1]] = c.checked; }; });
    all('[data-mset]', box).forEach(function (inp) {
      var x = inp.dataset.mset.split('-'), i = +x[0], s = +x[1], c = +x[2], L = M.lignes[i];
      inp.oninput = function () { L.sets[s][c] = inp.value; majApercu(i); };
      inp.onkeydown = function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (!probleme(L)) { if (i === M.lignes.length - 1) ajouter(); else { var n = box.querySelector('[data-mj="' + (i + 1) + '-0"]'); if (n) n.focus(); } }
        else suivant(inp);
      };
    });
    $('mt-save').onclick = function () {
      var b = this, mauvaise = -1;
      M.lignes.forEach(function (L, i) { L.err = ''; if (!vide(L) && probleme(L) && mauvaise < 0) mauvaise = i; });
      if (mauvaise >= 0) { M.lignes[mauvaise].err = 'Ligne ' + (mauvaise + 1) + ' : ' + probleme(M.lignes[mauvaise]); rendre(); return toast('Ligne ' + (mauvaise + 1) + ' à compléter'); }
      var aFaire = M.lignes.filter(function (L) { return !vide(L); }); if (!aFaire.length) return;
      b.disabled = true; var faits = 0;
      var un = function (L) {
        var lu = arLireScore(scoreTxt(L)), match;
        return q(sb.from('arena_matchs').insert({ date_match: M.date, format: L.format, score: lu.score, vainqueur: lu.vainqueur, statut: 'propose', propose_par: A.user.id, circuit: AR.circuit }).select().single()).then(function (mm) {
          match = mm;
          return q(sb.from('arena_match_joueurs').insert(places(L).map(function (k) { return { match_id: mm.id, personne_id: L.j[k], equipe: k < 2 ? 1 : 2, invite: !!L.inv[k] }; })));
        }).then(function () { return q(sb.from('arena_matchs').update({ statut: 'valide', valide_par: A.user.id }).eq('id', match.id)); })
          .then(function () { L.fait = true; faits++; })
          .catch(function (e) { if (match) sb.from('arena_matchs').delete().eq('id', match.id); L.err = 'Enregistrement impossible pour ce match'; throw e; });
      };
      aFaire.reduce(function (p, L) { return p.then(function () { return un(L); }); }, Promise.resolve()).then(function () {
        toast(faits + ' résultat' + (faits > 1 ? 's' : '') + ' enregistré' + (faits > 1 ? 's' : '') + ', classement à jour');
      }).catch(function () { toast(faits ? faits + ' enregistré' + (faits > 1 ? 's' : '') + ', les autres sont restés à l\'écran' : 'Enregistrement impossible'); }).then(function () {
        var der = M.lignes[M.lignes.length - 1];
        M.lignes = M.lignes.filter(function (L) { return !L.fait && !vide(L); });
        if (!M.lignes.length) M.lignes.push(nouvelle(der));
        rendre('[data-mj="0-0"]');
      });
    };
  }
  rendre('[data-mj="' + (M.lignes.length - 1) + '-0"]');
}
function arSaisir(box) {
  if (AR.circuit === 'tweener' && box.id !== 'ar-mode-box') return arSaisirModes(box, function () { var b = $('ar-mode-box'); if (AR.saisie === 'multi') arSaisirMulti(b); else arSaisir(b); });
  if (!AR.form) AR.form = { date: isoJour(new Date()), format: (AR.formats[0] || {}).code || '', niv: [], e1: ['', ''], e2: ['', ''], inv: {}, sets: [] };
  var F = AR.form, fmt = AR.formats.filter(function (x) { return x.code === F.format; })[0] || AR.formats[0], dbl = fmt && fmt.double;
  var liste = AR.joueurs.filter(function (j) { return !F.niv.length || F.niv.indexOf(j.niveau_arena) >= 0; });
  var opts = function (val) { return '<option value="">Choisir…</option>' + liste.map(function (j) { return '<option value="' + j.id + '"' + (j.id === val ? ' selected' : '') + '>' + esc(j.prenom + ' ' + j.nom) + (F.niv.length === 1 ? '' : ' · ' + esc(j.niveau_arena || '')) + '</option>'; }).join(''); };
  var ligne = function (eq, k) { return '<div class="toolbar" style="margin:0"><select class="f grow" data-arj="' + eq + '-' + k + '">' + opts(F['e' + eq][k]) + '</select><label class="c"><input type="checkbox" data-arinv="' + eq + '-' + k + '"' + (F.inv[eq + '-' + k] ? ' checked' : '') + '> invité</label></div>'; };
  var score = function () { return (F.sets || []).filter(function (x) { return x[0] !== '' && x[1] !== ''; }).map(function (x) { return (+x[0]) + '-' + (+x[1]); }).join(' '); };
  var nomEq = function (eq) { return (dbl ? [0, 1] : [0]).map(function (k) { var j = AR.joueurs.filter(function (x) { return x.id === F['e' + eq][k]; })[0]; return j ? j.prenom : '?'; }).join(' / '); };
  var apercu = function () { var l = arLireScore(score()); return l ? '🏆 ' + esc(nomEq(l.vainqueur)) + ' gagne ' + esc(arScorePour(l.score, l.vainqueur)) : 'Indique le score pour voir le vainqueur.'; };
  box.innerHTML = '<div class="two" style="align-items:start"><div class="card stack">' +
    '<label class="l">Date du match<input class="f" type="date" id="ar-date" value="' + esc(F.date) + '"></label>' +
    '<div class="sect" style="margin:0">Format</div><div class="chips">' + AR.formats.map(function (x) { return '<button class="chip' + (x.code === F.format ? ' on' : '') + '" data-arfmt="' + esc(x.code) + '">' + esc(x.libelle) + ' · ' + (+x.points_victoire) + '/' + (+x.points_defaite) + '</button>'; }).join('') + '</div>' +
    '<div class="sect" style="margin:0">Filtrer les joueurs par niveau</div><div class="chips"><button class="chip' + (!F.niv.length ? ' on' : '') + '" data-arniv="">Tous</button>' + (AR.circuit === 'tweener' ? AR_NIVEAUX : AR.joueurs.map(function (j) { return j.niveau_arena; }).filter(function (n, i, l) { return n && l.indexOf(n) === i; }).sort(function (a, b) { return String(a).localeCompare(String(b), 'fr', { numeric: true }); })).map(function (n) { return '<button class="chip' + (F.niv.indexOf(n) >= 0 ? ' on' : '') + '" data-arniv="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
    '<span class="mut xs">Plusieurs niveaux possibles pour un regroupement (ex. Violet + Rouge).</span></div>' +
    '<div class="card stack"><b class="small">' + (dbl ? 'Équipe 1' : 'Joueur 1') + '</b>' + ligne(1, 0) + (dbl ? ligne(1, 1) : '') +
    '<b class="small">' + (dbl ? 'Équipe 2' : 'Joueur 2') + '</b>' + ligne(2, 0) + (dbl ? ligne(2, 1) : '') +
    '<div class="sect" style="margin:0">Score (côté ' + (dbl ? 'équipe 1' : 'joueur 1') + ' à gauche)</div>' + [0, 1, 2].map(function (k) {
      var v = (F.sets || [])[k] || ['', ''];
      return '<div class="toolbar" style="margin:0;align-items:center"><span class="small mut" style="width:110px">' + ['Set 1 / match', 'Set 2', 'Set 3 / super TB'][k] + '</span><input class="f" data-arset="' + k + '-0" type="number" inputmode="numeric" min="0" max="20" value="' + esc(v[0]) + '" style="width:72px;text-align:center"><b>–</b><input class="f" data-arset="' + k + '-1" type="number" inputmode="numeric" min="0" max="20" value="' + esc(v[1]) + '" style="width:72px;text-align:center"></div>';
    }).join('') +
    '<p class="small" id="ar-prev" style="margin:0">' + apercu() + '</p><button class="btn" id="ar-save">Enregistrer le résultat</button>' +
    '<span class="mut xs">Le résultat compte tout de suite dans le classement. En cas d\'erreur : Historique des saisies → Annuler.</span></div></div>';
  $('ar-date').onchange = function () { F.date = this.value; };
  all('[data-arfmt]', box).forEach(function (b) { b.onclick = function () { F.format = b.dataset.arfmt; arSaisir(box); }; });
  all('[data-arniv]', box).forEach(function (b) { b.onclick = function () { var n = b.dataset.arniv, i = F.niv.indexOf(n); if (!n) F.niv = []; else if (i >= 0) F.niv.splice(i, 1); else F.niv.push(n); arSaisir(box); }; });
  all('[data-arj]', box).forEach(function (s) { s.onchange = function () { var x = s.dataset.arj.split('-'); F['e' + x[0]][+x[1]] = s.value; $('ar-prev').innerHTML = apercu(); }; });
  all('[data-arinv]', box).forEach(function (c) { c.onchange = function () { F.inv[c.dataset.arinv] = c.checked; }; });
  all('[data-arset]', box).forEach(function (i) { i.oninput = function () { F.sets = [0, 1, 2].map(function (k) { return [box.querySelector('[data-arset="' + k + '-0"]').value, box.querySelector('[data-arset="' + k + '-1"]').value]; }); $('ar-prev').innerHTML = apercu(); }; });
  $('ar-save').onclick = function () {
    var ks = dbl ? [0, 1] : [0], tous = ks.map(function (k) { return F.e1[k]; }).concat(ks.map(function (k) { return F.e2[k]; }));
    if (tous.some(function (x) { return !x; })) return toast('Choisis tous les joueurs');
    if (tous.filter(function (x, i) { return tous.indexOf(x) !== i; }).length) return toast('Un joueur apparaît deux fois');
    var lu = arLireScore(score()); if (!lu) return toast('Score invalide');
    var b = this; b.disabled = true; var match;
    q(sb.from('arena_matchs').insert({ date_match: F.date, format: F.format, score: lu.score, vainqueur: lu.vainqueur, statut: 'propose', propose_par: A.user.id, circuit: AR.circuit }).select().single()).then(function (mm) {
      match = mm; var rows = [];
      ks.forEach(function (k) { rows.push({ match_id: mm.id, personne_id: F.e1[k], equipe: 1, invite: !!F.inv['1-' + k] }); rows.push({ match_id: mm.id, personne_id: F.e2[k], equipe: 2, invite: !!F.inv['2-' + k] }); });
      return q(sb.from('arena_match_joueurs').insert(rows));
    }).then(function () { return q(sb.from('arena_matchs').update({ statut: 'valide', valide_par: A.user.id }).eq('id', match.id)); }).then(function () {
      if (AR.circuit === 'masters' || AR.circuit === 'versus') sb.functions.invoke('arena-notifier', { body: { match_id: match.id } }).catch(function () { }); // notifications « Ace ! » sur les téléphones
      toast('Résultat enregistré, classement à jour'); F.e1 = ['', '']; F.e2 = ['', '']; F.inv = {}; F.sets = []; arSaisir(box);
    }).catch(function () { if (match) sb.from('arena_matchs').delete().eq('id', match.id); toast('Enregistrement impossible'); b.disabled = false; });
  };
}
function arHistorique(box) {
  q(sb.from('arena_matchs').select('id, date_match, format, score, vainqueur, statut, legacy_id, created_at, arena_match_joueurs(equipe, invite, personnes(prenom, nom, niveau_arena))').eq('circuit', AR.circuit).in('statut', ['valide', 'refuse']).order('date_match', { ascending: false }).order('created_at', { ascending: false }).limit(1000)).then(function (l) {
    if (!l.length) { box.innerHTML = '<div class="card empty">Aucun match enregistré.</div>'; return; }
    var jours = {}, ordre = [];
    l.forEach(function (mm) { if (!jours[mm.date_match]) { jours[mm.date_match] = []; ordre.push(mm.date_match); } jours[mm.date_match].push(mm); });
    if (!Object.keys(AR.ouverts).length) AR.ouverts[ordre[0]] = true;
    box.innerHTML = '<p class="mut small" style="margin:0 0 10px">' + (function (n) { return n + ' match' + (n > 1 ? 's' : '') + ' compté' + (n > 1 ? 's' : ''); })(l.filter(function (x) { return x.statut === 'valide'; }).length) + ' au classement, classés par jour. Clique sur un jour pour voir ses matchs.</p>' + ordre.map(function (j) {
      var ms = jours[j], val = ms.filter(function (x) { return x.statut === 'valide'; }).length;
      return '<details class="acc" data-arj-jour="' + j + '"' + (AR.ouverts[j] ? ' open' : '') + '><summary><b>' + esc(new Date(j + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</b><span class="badge">' + val + ' match' + (val > 1 ? 's' : '') + '</span></summary>' +
        '<div class="tw"><table class="t"><thead><tr><th>Format</th><th>Match</th><th>Score</th><th></th></tr></thead><tbody>' + ms.map(function (mm) {
          var eq = function (n) { return mm.arena_match_joueurs.filter(function (x) { return x.equipe === n; }).map(function (x) { return arInit(x.personnes) + (x.invite ? ' (inv.)' : ''); }).join(' / '); };
          var niv = mm.arena_match_joueurs.map(function (x) { return x.personnes.niveau_arena; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(', ');
          var g = mm.vainqueur === 1 ? eq(1) : eq(2), p = mm.vainqueur === 1 ? eq(2) : eq(1);
          return '<tr' + (mm.statut === 'refuse' ? ' style="opacity:.55"' : '') + '><td class="small">' + esc(String(mm.format || '').toLowerCase()) + (niv ? '<div class="mut xs">' + esc(niv) + '</div>' : '') + '</td><td><b>' + esc(g) + '</b> <span class="mut">bat</span> ' + esc(p) + '</td><td>' + esc(arScorePour(mm.score, mm.vainqueur)) + '</td><td class="act">' +
            (mm.statut === 'refuse' ? '<span class="badge b-ko">Annulé</span>' : mm.legacy_id ? '<span class="mut xs">importé</span>' : '<button class="btn sm line" data-arann="' + mm.id + '">Annuler</button>') + '</td></tr>';
        }).join('') + '</tbody></table></div></details>';
    }).join('');
    all('details.acc', box).forEach(function (d) { d.ontoggle = function () { if (d.open) AR.ouverts[d.dataset.arjJour] = true; else delete AR.ouverts[d.dataset.arjJour]; }; });
    all('[data-arann]', box).forEach(function (b) {
      b.onclick = function () {
        if (!confirm('Annuler ce match ? Les points sont retirés du classement.')) return;
        q(sb.from('arena_matchs').update({ statut: 'refuse', valide_par: A.user.id }).eq('id', b.dataset.arann)).then(function () { toast('Match annulé'); arHistorique(box); }).catch(function () { toast('Action impossible'); });
      };
    });
    etiqueterTableaux();
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger l\'historique.</div>'; });
}
function arNiveaux(box) {
  var h = '<p class="mut small" style="margin:0 0 10px">Le niveau fixé ici est le niveau de référence du joueur dans CLOC\'ARENA (classement, séances dans son agenda, notifications).</p>';
  AR_NIVEAUX.forEach(function (n) {
    var l = AR.joueurs.filter(function (j) { return j.niveau_arena === n; }); if (!l.length) return;
    h += '<details class="acc"><summary><b>' + n + '</b><span class="badge">' + l.length + ' joueur' + (l.length > 1 ? 's' : '') + '</span></summary><div class="tw"><table class="t"><tbody>' + l.map(function (j) {
      return '<tr><td><b>' + esc(j.prenom + ' ' + j.nom) + '</b></td><td class="act"><select class="f" data-arnv="' + j.id + '" style="width:auto">' + AR_NIVEAUX.map(function (x) { return '<option' + (x === n ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></td></tr>';
    }).join('') + '</tbody></table></div></details>';
  });
  box.innerHTML = h;
  all('[data-arnv]', box).forEach(function (sel) {
    sel.onchange = function () {
      var j = AR.joueurs.filter(function (x) { return x.id === sel.dataset.arnv; })[0], n = sel.value;
      if (!confirm('Passer ' + j.prenom + ' en ' + n + ' ?')) { sel.value = j.niveau_arena; return; }
      q(sb.rpc('changer_niveau', { p: j.id, niveau: n })).then(function () { j.niveau_arena = n; toast(j.prenom + ' passe en ' + n); arNiveaux(box); }).catch(function () { sel.value = j.niveau_arena; toast('Changement impossible'); });
    };
  });
}

// ---------- Réglages de l'appli : tout ce que voient les familles, modifiable sans toucher au code ----------
var HOR_DEF = {
  clubhouse: { 3: [['09:30', '12:00'], ['14:00', '16:30']], 6: [['09:30', '12:00'], ['14:00', '16:30']] },
  coach: { 1: [['17:30', '22:45']], 2: [['17:30', '22:45']], 3: [['09:00', '21:00']], 4: [['17:30', '22:15']], 5: [['17:30', '22:45']], 6: [['09:00', '16:00']] }
};
var ROLES_PRIVE = [['direction', 'Direction sportive'], ['bureau', 'Bureau'], ['enseignant', 'Coachs (enseignants)'], ['coach', 'Coach d\'un groupe'], ['cordeur', 'Cordeur'], ['accueil', 'Accueil'], ['responsable', 'Responsable d\'activité']];
var REGLAGES = [
  ['Le club', [
    ['club_adresse', 'Adresse du club', 'text', '81 rue de Saint-Germain, 78260 Achères'],
    ['club_tel', 'Téléphone du club house', 'tel', '01 39 11 69 47'],
    ['coord_nom', 'Coordinateur sportif (nom affiché)', 'text', 'Dorian'],
    ['wa_club', 'WhatsApp / téléphone du coordinateur (mises en relation, contact)', 'tel', '06 62 48 80 87'],
    ['contact_mail', 'Mail de contact', 'text', 'contact@clocatennis.fr']
  ]],
  ['Horaires (pastille de présence et page Club)', [
    ['horaires_clubhouse', 'Club house ouvert', 'horaires', HOR_DEF.clubhouse],
    ['horaires_coach', 'Un coach est au club (cours)', 'horaires', HOR_DEF.coach]
  ]],
  ['Cordage', [
    ['cordage_cordeur', 'Cordeur affiché aux familles', 'text', 'Skander'],
    ['cordage_paiement', 'Paiement', 'text', 'En espèces, au retrait'],
    ['cordage_consigne', 'Consigne de dépôt', 'textarea', 'Remplis le formulaire, laisse ta raquette au club house avec une étiquette à ton nom : tu es prévenu dès qu\'elle est cordée.'],
    ['cordage_dispo_msg', 'Message sous « J\'en ai besoin pour »', 'textarea', 'Cette date est indicative : le cordage se fait selon la disponibilité du cordeur. Nous ne pouvons pas garantir qu\'elle sera prête à temps.']
  ]],
  ['Petites annonces', [
    ['annonces_duree', 'Durée de publication (jours)', 'number', 60]
  ]],
  ['Double interne', [
    ['terrains_double', 'Terrains proposés (séparés par des virgules)', 'list', ['Couvert 1', 'Couvert 2', 'Terre 3', 'Terre 4', 'Quick 5', 'Quick 6', 'Quick 7']]
  ]]
];
var JOURS_R = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
function horTexte(c) { return (c || []).map(function (x) { return x[0] + '-' + x[1]; }).join(', '); }
function horLire(t) {
  var l = String(t || '').split(/[,;]+/).map(function (s) { return s.trim(); }).filter(Boolean), ok = true;
  var r = l.map(function (s) { var mm = s.replace(/h/gi, ':').replace(/\s/g, '').match(/^(\d{1,2}):?(\d{2})?-(\d{1,2}):?(\d{2})?$/); if (!mm) { ok = false; return null; } return [pad(+mm[1]) + ':' + (mm[2] || '00'), pad(+mm[3]) + ':' + (mm[4] || '00')]; });
  return ok ? r : null;
}
function vueReglages(m) {
  m.innerHTML = entete('Réglages de l\'appli', 'Infos pratiques, horaires, textes du cordage et durées : ce que tu changes ici apparaît tout de suite dans l\'appli des familles.') + '<div id="rg-l"><div class="skel"></div></div>';
  q(sb.from('reglages_publics').select('cle, valeur')).then(function (l) {
    var V = {}; (l || []).forEach(function (x) { V[x.cle] = x.valeur; });
    var val = function (r) { return V[r[0]] != null ? V[r[0]] : r[3]; };
    var champ = function (r) {
      var v = val(r), id = 'rg-' + r[0];
      if (r[2] === 'horaires') return '<div class="l"><b class="small">' + esc(r[1]) + '</b><div class="list">' + [1, 2, 3, 4, 5, 6, 7].map(function (j) { return '<label class="toolbar" style="margin:0;align-items:center"><span class="small" style="width:90px">' + JOURS_R[j] + '</span><input class="f grow" data-rgh="' + r[0] + '|' + j + '" value="' + esc(horTexte(v[j])) + '" placeholder="Fermé (ex. 09:30-12:00, 14:00-16:30)"></label>'; }).join('') + '</div></div>';
      if (r[2] === 'roles') return '<div class="l"><b class="small">' + esc(r[1]) + '</b><div class="chips" style="margin-top:6px">' + ROLES_PRIVE.map(function (x) { return '<label class="c" style="margin:0 12px 6px 0"><input type="checkbox" data-rgrole="' + r[0] + '|' + x[0] + '"' + ((v || []).indexOf(x[0]) >= 0 ? ' checked' : '') + '>' + esc(x[1]) + '</label>'; }).join('') + '</div><span class="xs mut">La direction ne lit une conversation privée que si quelqu\'un la signale.</span></div>';
      if (r[2] === 'textarea') return '<label class="l">' + esc(r[1]) + '<textarea class="f" id="' + id + '" rows="3">' + esc(v) + '</textarea></label>';
      if (r[2] === 'list') return '<label class="l">' + esc(r[1]) + '<input class="f" id="' + id + '" value="' + esc((v || []).join(', ')) + '"></label>';
      return '<label class="l">' + esc(r[1]) + '<input class="f" id="' + id + '" ' + (r[2] === 'number' ? 'type="number" min="1" max="365"' : r[2] === 'tel' ? 'type="tel"' : '') + ' value="' + esc(v) + '"></label>';
    };
    $('rg-l').innerHTML = REGLAGES.map(function (g, gi) {
      return '<div class="card stack" style="margin-bottom:14px"><div class="sect" style="margin-top:0">' + esc(g[0]) + '</div>' + g[1].map(champ).join('') +
        '<div class="chips" style="justify-content:flex-end"><button class="btn" data-rgsave="' + gi + '">Enregistrer</button></div></div>';
    }).join('') + '<p class="mut xs">Les tarifs et cordages se règlent dans Services → Cordage ; l\'ouverture du cordage aux familles aussi. Les rôles et accès se règlent dans Équipe du club et Accès particuliers.</p>';
    all('[data-rgsave]').forEach(function (b) {
      b.onclick = function () {
        var g = REGLAGES[+b.dataset.rgsave], rows = [], err = null;
        g[1].forEach(function (r) {
          var v;
          if (r[2] === 'horaires') { v = {}; [1, 2, 3, 4, 5, 6, 7].forEach(function (j) { var x = horLire(document.querySelector('[data-rgh="' + r[0] + '|' + j + '"]').value); if (x === null) err = 'Horaire illisible le ' + JOURS_R[j].toLowerCase() + ' (ex. 09:30-12:00)'; else if (x.length) v[j] = x; }); }
          else if (r[2] === 'roles') { v = all('[data-rgrole^="' + r[0] + '|"]').filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.rgrole.split('|')[1]; }); }
          else if (r[2] === 'number') { v = parseInt($('rg-' + r[0]).value, 10); if (!(v > 0)) err = 'Nombre invalide : ' + r[1]; }
          else if (r[2] === 'list') { v = $('rg-' + r[0]).value.split(',').map(function (s) { return s.trim(); }).filter(Boolean); if (!v.length) err = 'Liste vide : ' + r[1]; }
          else { v = $('rg-' + r[0]).value.trim(); if (!v) err = 'Champ vide : ' + r[1]; if (r[2] === 'tel' && v && !telWa(v)) err = 'Numéro invalide : ' + r[1]; }
          rows.push({ cle: r[0], valeur: v, maj_le: new Date().toISOString() });
        });
        if (err) return toast(err);
        q(sb.from('reglages_publics').upsert(rows)).then(function () { toast('Réglages enregistrés'); }).catch(function () { toast('Enregistrement impossible'); });
      };
    });
  }).catch(function () { $('rg-l').innerHTML = '<div class="card empty">Impossible de charger les réglages.</div>'; });
}
// Historique de l'atelier cordage, classé par mois
function cordHistorique(box) {
  q(sb.from('cordage_demandes').select('*, cordages(nom)').order('created_at', { ascending: false }).limit(2000)).then(function (l) {
    if (!l.length) { box.innerHTML = '<div class="card empty">Aucune raquette enregistrée pour le moment.</div>'; return; }
    var mois = {}, ordre = [];
    l.forEach(function (d) { var k = d.created_at.slice(0, 7); if (!mois[k]) { mois[k] = []; ordre.push(k); } mois[k].push(d); });
    var ETAT = { attente: ['À corder', ''], fini: ['Prête', 'b-ok'], recupere: ['Récupérée', ''] };
    box.innerHTML = '<div class="toolbar"><input class="f grow" id="ch-q" placeholder="Rechercher un joueur, une raquette, un cordage…"></div>' + ordre.map(function (k, i) {
      var ds = mois[k], tot = ds.filter(function (d) { return d.paye; }).reduce(function (s, d) { return s + (+d.prix || 0); }, 0);
      return '<details class="acc"' + (i === 0 ? ' open' : '') + '><summary><b>' + esc(new Date(k + '-15T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })) + '</b><span class="badge">' + ds.length + ' raquette' + (ds.length > 1 ? 's' : '') + ' · ' + euros(tot) + ' encaissés</span></summary>' +
        '<div class="tw"><table class="t"><thead><tr><th>Déposée</th><th>Joueur</th><th>Cordage</th><th>Prix</th><th>État</th></tr></thead><tbody>' + ds.map(function (d) {
          var e = ETAT[d.statut] || [d.statut, ''];
          return '<tr data-chs="' + esc(norm([d.nom, d.depose_par, d.raquette, d.cordage_perso, d.cordages && d.cordages.nom].join(' '))) + '"><td class="small">' + esc(fmtJour(new Date(d.created_at))) + '</td><td><b>' + esc(d.nom) + '</b>' + (d.depose_par ? '<div class="mut xs">déposée par ' + esc(d.depose_par) + '</div>' : '') + '</td>' +
            '<td class="small">' + esc(d.fourni_par === 'club' ? (d.cordages ? d.cordages.nom : 'Club') : 'Perso : ' + (d.cordage_perso || '')) + (d.tension ? ' · ' + esc(d.tension) : '') + (d.raquette ? '<div class="mut xs">' + esc(d.raquette) + '</div>' : '') + '</td>' +
            '<td>' + euros(d.prix) + '</td><td><span class="badge ' + e[1] + '">' + e[0] + '</span> ' + (d.paye ? '<span class="badge">Réglée' + (d.paye_le ? ' le ' + esc(fmtJour(new Date(d.paye_le))) : '') + '</span>' : d.statut !== 'attente' ? '<span class="badge b-ac">À régler</span>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div></details>';
    }).join('');
    $('ch-q').oninput = function () {
      var s = norm(this.value);
      all('[data-chs]', box).forEach(function (tr) { tr.style.display = !s || tr.dataset.chs.indexOf(s) >= 0 ? '' : 'none'; });
      if (s) all('details.acc', box).forEach(function (d) { d.open = true; });
    };
    etiqueterTableaux();
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger l\'historique.</div>'; });
}

// ---------- Présence au club ----------
var HORAIRES = {
  clubhouse: { 3: [['09:30', '12:00'], ['14:00', '16:30']], 6: [['09:30', '12:00'], ['14:00', '16:30']] },
  coach: { 1: [['17:30', '22:45']], 2: [['17:30', '22:45']], 3: [['09:00', '21:00']], 4: [['17:30', '22:15']], 5: [['17:30', '22:45']], 6: [['09:00', '16:00']] }
};
function appliquerReglages(V) { if (V.horaires_clubhouse) HORAIRES.clubhouse = V.horaires_clubhouse; if (V.horaires_coach) HORAIRES.coach = V.horaires_coach; if (V.wa_club && telWa(V.wa_club)) WA_CLUB = telWa(V.wa_club); }
var ETATS = { ouvert: ['#1f8a4c', 'Club house ouvert'], coach: ['#d9822b', 'Un coach est au club'], ferme: ['#c62f2f', 'Club house fermé'] };
function aHeure(j, hm) { var x = new Date(j), t = hm.split(':'); x.setHours(+t[0], +t[1], 0, 0); return x; }
var PAUSES_P = null;
function isoJ(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function pauseAuj() { var i = isoJ(new Date()); return (PAUSES_P || []).filter(function (v) { return i >= v.debut && i <= v.fin; })[0] || null; }
function creneau(type) { var n = new Date(), js = n.getDay() || 7; if (pauseAuj()) return null; return (HORAIRES[type][js] || []).map(function (c) { return { d: aHeure(n, c[0]), f: aHeure(n, c[1]) }; }).filter(function (c) { return n >= c.d && n < c.f; })[0] || null; }
function presenceWidget(box) {
  if (!box) return;
  Promise.all([q(sb.from('club_presence').select('etat, jusqua, message, maj_le').eq('id', 1).maybeSingle()), PAUSES_P ? Promise.resolve(PAUSES_P) : q(sb.from('periodes_sans_cours').select('debut, fin, libelle')).catch(function () { return []; })]).then(function (r) {
    var p = r[0]; PAUSES_P = r[1] || []; var pz = pauseAuj();
    var now = new Date(), manuel = p && p.jusqua && new Date(p.jusqua) > now, c = creneau('coach'), ch = creneau('clubhouse');
    var etat = manuel ? p.etat : c ? 'coach' : 'ferme', fin = manuel ? new Date(p.jusqua) : c ? c.f : null;
    box.innerHTML = '<div class="card stack"><div class="sect" style="margin:0">Présence au club</div><div style="display:flex;gap:10px;align-items:center"><span class="dot" style="width:14px;height:14px;background:' + ETATS[etat][0] + '"></span><b>' + ETATS[etat][1] + (fin ? ' jusqu\'à ' + fmtH(fin) : '') + '</b></div>' +
      (manuel && p.message ? '<span class="small">' + esc(p.message) + '</span>' : '') + '<span class="mut xs">' + (manuel ? 'Mis à jour à ' + fmtH(new Date(p.maj_le)) : pz ? esc(pz.libelle) + ' : pas de cours, rouge par défaut' : 'D\'après les horaires habituels') + '</span>' +
      '<div class="chips">' + (etat === 'ouvert' && manuel ? '<button class="btn line" data-pr="ferme">Je ferme le club house</button>' : '<button class="btn ok" data-pr="ouvert">J\'ouvre le club house' + (ch ? ' jusqu\'à ' + fmtH(ch.f) : '') + '</button>') +
      (manuel ? '<button class="btn ghost" data-pr="auto">Revenir aux horaires</button>' : '') + '</div></div>';
    all('[data-pr]', box).forEach(function (b) {
      b.onclick = function () {
        var row = { etat: 'ferme', jusqua: null, message: null };
        if (b.dataset.pr === 'ouvert') { var f = ch ? ch.f : new Date(Date.now() + 2 * 3600e3); row = { etat: 'ouvert', jusqua: f.toISOString(), message: null }; }
        q(sb.from('club_presence').update(row).eq('id', 1)).then(function () { toast('Présence mise à jour'); presenceWidget(box); }).catch(function () { toast('Mise à jour impossible'); });
      };
    });
  }).catch(function () { box.innerHTML = ''; });
}
function vuePresence(m) {
  var jours = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  var hor = function (t) { return [1, 2, 3, 4, 5, 6, 7].filter(function (j) { return HORAIRES[t][j]; }).map(function (j) { return '<div class="it"><span>' + jours[j] + '</span><b class="small">' + HORAIRES[t][j].map(function (c) { return c[0].replace(':', 'h') + ' – ' + c[1].replace(':', 'h'); }).join(', ') + '</b></div>'; }).join(''); };
  m.innerHTML = entete('Présence au club', 'La pastille rouge / orange / verte visible dans l\'appli. Pour un imprévu (cours annulé, message), utilise « Autre mise à jour » dans l\'appli.') +
    '<div class="two"><div id="presence"></div><div class="grid"><div class="card"><div class="sect" style="margin-top:0">Club house (vert si quelqu\'un l\'ouvre)</div><div class="list">' + hor('clubhouse') + '</div></div><div class="card"><div class="sect" style="margin-top:0">Cours (orange automatique)</div><div class="list">' + hor('coach') + '</div></div></div></div>';
  presenceWidget($('presence'));
}

// ---------- Accès et rôles ----------
// ---------- Photo réduite et envoyée dans un dossier public ----------
function envoyerPhoto(fichier, dossier) {
  return new Promise(function (ok, ko) {
    var img = new Image(), url = URL.createObjectURL(fichier);
    img.onload = function () {
      var r = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(function (b) { b ? ok(b) : ko(new Error('photo')); }, 'image/jpeg', 0.84);
    };
    img.onerror = function () { ko(new Error('photo')); };
    img.src = url;
  }).then(function (blob) {
    var chemin = Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.jpg';
    return sb.storage.from(dossier).upload(chemin, blob, { contentType: 'image/jpeg' }).then(function (r) {
      if (r.error) throw r.error;
      return sb.storage.from(dossier).getPublicUrl(chemin).data.publicUrl;
    });
  });
}

// ---------- Affiches (événements et fêtes) : fichier d'origine gardé tel quel pour pouvoir l'imprimer ----------
// Dossier public « affiches » : JPG, PNG ou WebP jusqu'à 10 Mo ; au-delà, l'image est réduite (2400 px) avant l'envoi.
function envoyerAffiche(fichier, sous) {
  var types = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  if (!types[fichier.type]) return Promise.reject(new Error('format'));
  var pret = fichier.size <= 10 * 1024 * 1024 ? Promise.resolve(fichier) : new Promise(function (ok, ko) {
    var img = new Image(), url = URL.createObjectURL(fichier);
    img.onload = function () {
      var r = Math.min(1, 2400 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(function (b) { b ? ok(b) : ko(new Error('format')); }, 'image/jpeg', 0.9);
    };
    img.onerror = function () { ko(new Error('format')); };
    img.src = url;
  });
  return pret.then(function (blob) {
    var ext = blob.type === fichier.type ? types[fichier.type] : 'jpg';
    var chemin = (sous || 'divers') + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + ext;
    return sb.storage.from('affiches').upload(chemin, blob, { contentType: blob.type || 'image/jpeg', cacheControl: '31536000' }).then(function (r) {
      if (r.error) throw r.error;
      return sb.storage.from('affiches').getPublicUrl(chemin).data.publicUrl;
    });
  });
}
// Efface le fichier d'une affiche remplacée ou supprimée (seulement s'il est dans le dossier « affiches »)
function effacerAffiche(url) {
  var m = String(url || '').match(/\/storage\/v1\/object\/public\/affiches\/(.+)$/);
  if (m) sb.storage.from('affiches').remove([decodeURIComponent(m[1].split('?')[0])]).catch(function () { });
}
function erreurAffiche(e) { return e && e.message === 'format' ? 'Choisis une image JPG ou PNG' : 'Envoi de l\'affiche impossible'; }
var AFF_PLACES = [['haut', 'En haut de la page'], ['tombola', 'Dans le bloc tombola'], ['flyer', 'Flyer d\'invitation (partagé aux amis)'], ['autre', 'Autres affiches (en bas de la page)']];

// ---------- Boutique : ce qu'on vend au club et ce qui reste à payer ----------
var BTF = { vue: 'commandes' };
function vueBoutique(m, arg) {
  if (['commandes', 'ventes', 'articles', 'apparence'].indexOf(arg) >= 0) BTF.vue = arg;
  var SOUS = { commandes: 'Ce que les familles ont commandé dans l\'appli : à préparer, puis à remettre.', ventes: 'Ce qu\'on vend au club : payé tout de suite ou à payer plus tard.', articles: 'Tout ce que le club vend : touche un article pour changer sa photo, son prix, son stock…', apparence: 'Ce que les familles voient : la bannière de l\'accueil, la page Boutique et les catégories.' };
  m.innerHTML = entete('Boutique et ardoise', SOUS[BTF.vue], BTF.vue === 'ventes' ? '<button class="btn" id="bt-new">Nouvelle vente</button>' : '') +
    '<div class="toolbar"><div class="chips">' + [['commandes', 'Commandes'], ['ventes', 'Ventes'], ['articles', 'Articles'], ['apparence', 'Apparence']].map(function (x) { return '<button class="chip' + (BTF.vue === x[0] ? ' on' : '') + '" data-btv="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div><div id="bt-l"><div class="skel"></div></div>';
  var ART = [], V = [], VAR = [], LV = []; // LV : ce qui se vend, une ligne par choix (surgrip noir, surgrip blanc…)
  var deLV = function (cle) { return LV.filter(function (x) { return x.cle === cle; })[0]; };
  var cleLV = function (v) { return v.article_id ? v.article_id + (v.variante_id ? '|' + v.variante_id : '') : ''; };
  var nomV = function (v) { if (v.personne_id) { var p = A.pers.filter(function (x) { return x.id === v.personne_id; })[0]; return p ? p.prenom + ' ' + p.nom : 'Adhérent'; } return v.nom_libre; };
  var cleV = function (v) { return v.personne_id || ('libre:' + norm(v.nom_libre).trim()); };
  var MODES = { especes: 'Espèces', cb: 'Carte', cheque: 'Chèque', virement: 'Virement', autre: 'Autre', helloasso: 'HelloAsso' };
  var somme = function (l) { return l.reduce(function (s2, v) { return s2 + (+v.total); }, 0); };
  var num = function (x) { var n = parseFloat(String(x || '').replace(',', '.')); return isNaN(n) ? null : n; };
  // promotions en cours (même règle que le studio des cartes : la plus récente, dates comprises)
  var PROMOS = [];
  var chargerPromos = function () { return q(sb.from('boutique_promos').select('*').order('created_at', { ascending: false })).then(function (l) { PROMOS = l || []; }).catch(function () { PROMOS = []; }); };
  var libP = function (p) { return p.type === 'offerte' ? p.seuil + ' acheté' + (p.seuil > 1 ? 's' : '') + ' = 1 offert' : '-' + String(+p.valeur).replace('.', ',') + ' % dès le ' + p.seuil + (p.seuil === 1 ? 'er' : 'e'); };
  var promoDe = function (aid) { var j = isoJour(new Date()); return PROMOS.filter(function (p) { return p.article_id === aid && p.actif && (!p.debut || p.debut <= j) && (!p.fin || p.fin >= j); })[0] || null; };
  // lignes de vente avec la promo : [{quantite, prix_unitaire, promo}] (exact au centime : offerts à 0 €, remisés à part)
  var lignesPromo = function (aid, qn, pr) {
    var p = promoDe(aid); if (!p || !(qn > 0)) return [{ quantite: qn, prix_unitaire: pr }];
    if (p.type === 'offerte') { var off = Math.floor(qn / (p.seuil + 1)); return off ? [{ quantite: qn - off, prix_unitaire: pr }, { quantite: off, prix_unitaire: 0, promo: libP(p) }] : [{ quantite: qn, prix_unitaire: pr }]; }
    var nr = Math.max(0, qn - p.seuil + 1), pleins = qn - nr, l = [];
    if (pleins) l.push({ quantite: pleins, prix_unitaire: pr });
    if (nr) l.push({ quantite: nr, prix_unitaire: Math.round(pr * (100 - p.valeur)) / 100, promo: libP(p) });
    return l;
  };
  var encaisser = function (ids, msg) {
    panneau('Encaisser', '<div class="stack"><span class="small">' + esc(msg) + '</span><label class="l">Payé par<select class="f" id="bt-mode">' + Object.keys(MODES).map(function (k) { return '<option value="' + k + '">' + MODES[k] + '</option>'; }).join('') + '</select></label><button class="btn ok" id="bt-enc">Confirmer le paiement</button></div>', function () {
      $('bt-enc').onclick = function () { q(sb.from('boutique_ventes').update({ paye: true, paye_le: new Date().toISOString(), mode: $('bt-mode').value }).in('id', ids)).then(function () { toast('Paiement enregistré'); fermer(); charger(); }).catch(function () { toast('Action impossible'); }); };
    });
  };
  // Nouvelle vente ou modification d'une vente
  var formVente = function (v) {
    var nouveau = !v; v = v || { quantite: 1, jour: isoJour(new Date()) };
    var qui = v.personne_id ? A.pers.filter(function (x) { return x.id === v.personne_id; })[0] || { id: v.personne_id, prenom: 'Adhérent', nom: '' } : null;
    var art = deLV(cleLV(v));
    panneau(nouveau ? 'Nouvelle vente' : 'Modifier la vente', '<div class="stack"><div class="l">Pour qui ?<div id="bt-qui" class="small" style="margin:6px 0">' + (qui ? '<b>' + esc(qui.prenom + ' ' + qui.nom) + '</b>' : v.nom_libre ? '<b>' + esc(v.nom_libre) + '</b> <span class="badge">non adhérent</span>' : '<span class="mut">Cherche un adhérent, ou écris un nom ci-dessous</span>') + '</div>' + CHERCHEUR + '</div>' +
      '<label class="l">… ou nom d\'une personne non adhérente<input class="f" id="bt-libre" value="' + esc(v.nom_libre) + '" placeholder="Ex. Kylian Janssen"></label>' +
      '<label class="l">Article<select class="f" id="bt-a"><option value="">Autre (à écrire)</option>' + LV.filter(function (x) { return (x.a.actif && x.actif) || x.cle === cleLV(v); }).map(function (x) { return '<option value="' + x.cle + '"' + (x.cle === cleLV(v) ? ' selected' : '') + '>' + esc(x.nom) + ' · ' + euros(x.prix) + (x.a.suivi_stock ? ' · stock ' + x.stock : '') + '</option>'; }).join('') + '</select></label>' +
      '<label class="l" id="bt-libl"' + (art ? ' style="display:none"' : '') + '>Description<input class="f" id="bt-lib" value="' + esc(art ? '' : v.libelle) + '" placeholder="Ex. 2 tubes de balles recyclées"></label>' +
      '<div class="row2"><label class="l">Quantité<input class="f" type="number" min="1" id="bt-q" value="' + esc(v.quantite) + '"></label><label class="l">Prix unitaire (€)<input class="f" inputmode="decimal" id="bt-p" value="' + esc(v.prix_unitaire == null ? '' : String(+v.prix_unitaire).replace('.', ',')) + '"></label></div>' +
      '<b id="bt-tot" class="small"></b>' +
      '<label class="l">Date<input class="f" type="date" id="bt-j" value="' + esc(v.jour) + '"></label>' +
      '<label class="l">Note (facultatif)<input class="f" id="bt-no" maxlength="200" value="' + esc(v.note) + '" placeholder="Ex. paiera samedi"></label>' +
      '<label class="c"><input type="checkbox" id="bt-pp"' + (v.paye ? ' checked' : '') + '>Payé</label><label class="l" id="bt-ml"' + (v.paye ? '' : ' style="display:none"') + '>Payé par<select class="f" id="bt-m">' + Object.keys(MODES).map(function (k) { return '<option value="' + k + '"' + (v.mode === k ? ' selected' : '') + '>' + MODES[k] + '</option>'; }).join('') + '</select></label>' +
      '<div class="chips"><button class="btn" id="bt-ok">Enregistrer</button>' + (nouveau ? '' : '<button class="btn ko" id="bt-sup">Supprimer la vente</button>') + '</div>' + (nouveau ? '' : '<span class="mut xs">Modifier l\'article ou la quantité corrige le stock automatiquement.</span>') + '</div>', function (r) {
      chercheurPers(r, function (p) { qui = p; $('bt-libre').value = ''; $('bt-qui').innerHTML = '<b>' + esc(p.prenom + ' ' + p.nom) + '</b>'; });
      $('bt-libre').oninput = function () { if (this.value.trim()) { qui = null; $('bt-qui').innerHTML = '<b>' + esc(this.value.trim()) + '</b> <span class="badge">non adhérent</span>'; } };
      var artSel = function () { return deLV($('bt-a').value); };
      var tot = function () {
        var qn = parseInt($('bt-q').value, 10) || 0, pr = num($('bt-p').value), a = artSel();
        if (pr == null || !qn) { $('bt-tot').textContent = ''; return; }
        var l = nouveau && a ? lignesPromo(a.a.id, qn, pr) : [{ quantite: qn, prix_unitaire: pr }], promo = l.filter(function (x) { return x.promo; })[0];
        $('bt-tot').textContent = 'Total : ' + euros(Math.round(l.reduce(function (s2, x) { return s2 + x.quantite * x.prix_unitaire; }, 0) * 100) / 100) + (promo ? ' · promo ' + promo.promo + ' appliquée' : nouveau && a && promoDe(a.a.id) ? ' · promo ' + libP(promoDe(a.a.id)) : '');
      };
      $('bt-a').onchange = function () { var a = artSel(); $('bt-libl').style.display = a ? 'none' : ''; if (a) $('bt-p').value = String(+a.prix).replace('.', ','); tot(); };
      $('bt-q').oninput = $('bt-p').oninput = tot; tot();
      $('bt-pp').onchange = function () { $('bt-ml').style.display = this.checked ? '' : 'none'; };
      if ($('bt-sup')) $('bt-sup').onclick = function () { if (confirm('Supprimer cette vente ? Le stock sera remis.')) q(sb.from('boutique_ventes').delete().eq('id', v.id)).then(function () { toast('Vente supprimée'); fermer(); charger(); }); };
      $('bt-ok').onclick = function () {
        var libre = $('bt-libre').value.trim(); if (!qui && !libre) return toast('Indique pour qui');
        var a = artSel(), lib = a ? a.nom : $('bt-lib').value.trim(); if (!lib) return toast('Décris l\'article');
        var qn = parseInt($('bt-q').value, 10), pr = num($('bt-p').value);
        if (!(qn > 0) || pr == null || pr < 0) return toast('Quantité ou prix invalide');
        var paye = $('bt-pp').checked;
        var row = { personne_id: qui ? qui.id : null, nom_libre: qui ? null : libre, article_id: a ? a.a.id : null, variante_id: a ? a.vid : null, libelle: lib, quantite: qn, prix_unitaire: pr, jour: $('bt-j').value || isoJour(new Date()), note: $('bt-no').value.trim() || null, paye: paye, paye_le: paye ? (v.paye_le || new Date().toISOString()) : null, mode: paye ? $('bt-m').value : null };
        var rows = nouveau && a ? lignesPromo(a.a.id, qn, pr).map(function (x) { return Object.assign({}, row, { quantite: x.quantite, prix_unitaire: x.prix_unitaire, note: x.promo ? ('Promo ' + x.promo + (row.note ? ' · ' + row.note : '')) : row.note }); }) : [row];
        (nouveau ? q(sb.from('boutique_ventes').insert(rows)) : q(sb.from('boutique_ventes').update(row).eq('id', v.id)))
          .then(function () { toast(nouveau ? (paye ? 'Vente enregistrée' : 'Ajouté à l\'ardoise') : 'Vente modifiée'); fermer(); charger(); }).catch(function () { toast('Enregistrement impossible'); });
      };
    });
  };
  var charger = function () {
    var dir = aRole('direction'), DC = { encaisser: droit('cmd_encaisser'), preparer: droit('cmd_preparer'), remettre: droit('cmd_remettre') };
    // commandes : même code que le studio des cartes (cartes.js), sans copie
    if (BTF.vue === 'commandes') return window.arCartes ? window.arCartes($('bt-l'), { sb: sb, q: q, chargerPers: chargerPers, esc: esc, all: all, toast: toast, $: $, commandes: true, droits: DC, articles: window.CMDA ? window.CMDA({ sb: sb, q: q, esc: esc, all: all, toast: toast, droits: DC, direction: dir }) : null }) : ($('bt-l').innerHTML = '<div class="card empty">Commandes indisponibles : recharge la page.</div>');
    if (BTF.vue !== 'ventes') return window.BTQG ? window.BTQG($('bt-l'), BTF.vue, { sb: sb, q: q, esc: esc, $: $, all: all, toast: toast, panneau: panneau, fermer: fermer, euros: euros, isoJour: isoJour, fmtJ: fmtJ, direction: dir }) : null;
    Promise.all([q(sb.from('boutique_articles').select('*').order('ordre').order('nom')), chargerPromos(), q(sb.from('boutique_ventes').select('*').order('jour', { ascending: false }).order('created_at', { ascending: false }).limit(1000)), chargerPers(), q(sb.from('boutique_variantes').select('*').order('ordre').order('libelle'))]).then(function (r) {
      ART = (r[0] || []).filter(function (a) { return a.type !== 'passerelle'; }); V = r[2] || []; VAR = r[4] || []; LV = [];
      ART.forEach(function (a) {
        var l = VAR.filter(function (x) { return x.article_id === a.id; });
        if (l.length) l.forEach(function (x) { LV.push({ cle: a.id + '|' + x.id, a: a, vid: x.id, nom: a.nom + ' · ' + x.libelle, prix: x.prix == null ? a.prix : x.prix, stock: x.stock, alerte: x.alerte, actif: x.actif }); });
        else LV.push({ cle: a.id, a: a, vid: null, nom: a.nom, prix: a.prix, stock: a.stock, alerte: a.alerte, actif: true });
      });
      var du = V.filter(function (v) { return !v.paye; });
      var h = '<div class="kpis"><div class="kpi"><b>' + euros(somme(du)) + '</b><span>à encaisser</span></div><div class="kpi"><b>' + Object.keys(du.reduce(function (o, v) { o[cleV(v)] = 1; return o; }, {})).length + '</b><span>personnes concernées</span></div><div class="kpi"><b>' + euros(somme(V.filter(function (v) { return v.paye && v.paye_le && new Date(v.paye_le).getMonth() === new Date().getMonth() && new Date(v.paye_le).getFullYear() === new Date().getFullYear(); }))) + '</b><span>encaissé ce mois-ci</span></div></div>';
      var ligneVente = function (v, avecQui) { return '<div class="it click" data-btv2="' + v.id + '" style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="small">' + esc(fmtJ(new Date(v.jour + 'T12:00:00'))) + ' · ' + (avecQui ? '<b>' + esc(nomV(v)) + '</b> · ' : '') + (v.quantite > 1 ? v.quantite + ' × ' : '') + esc(v.libelle) + (v.note ? ' <span class="mut xs">(' + esc(v.note) + ')</span>' : '') + '</span><span style="display:flex;gap:6px;align-items:center"><b class="small">' + euros(v.total) + '</b>' + (v.paye ? '<span class="badge b-ok">' + (v.mode ? MODES[v.mode] : 'Payé') + '</span>' : '<button class="btn sm line" data-btpay="' + v.id + '">Payé</button>') + '</span></div>'; };
      var par = {}, ordre = [];
      du.forEach(function (v) { var k = cleV(v); if (!par[k]) { par[k] = []; ordre.push(k); } par[k].push(v); });
      ordre.sort(function (a, b) { return somme(par[b]) - somme(par[a]); });
      h += '<h3 style="margin:18px 0 8px">À payer</h3>' + (ordre.length ? '<div class="stack">' + ordre.map(function (k) {
        var l = par[k];
        return '<div class="card stack" style="gap:8px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>' + esc(nomV(l[0])) + (l[0].personne_id ? '' : ' <span class="badge">non adhérent</span>') + '</b><b style="font-size:20px;color:var(--ko)">' + euros(somme(l)) + '</b></div>' +
          l.map(function (v) { return ligneVente(v, false); }).join('') + (l.length > 1 ? '<button class="btn ok sm" data-btall="' + esc(k) + '">Tout est payé (' + euros(somme(l)) + ')</button>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="card empty">Personne ne doit rien. 🎾</div>');
      var payees = V.filter(function (v) { return v.paye; }), vues = BTF.tout ? payees : payees.slice(0, 20);
      h += '<h3 style="margin:22px 0 8px">Ventes payées</h3>' + (payees.length ? '<div class="card stack" style="gap:2px">' + vues.map(function (v) { return ligneVente(v, true); }).join('') + '</div>' : '<div class="card empty">Aucune vente payée pour l\'instant.</div>') +
        (V.length ? '<div class="chips" style="margin-top:12px">' + (vues.length < payees.length ? '<button class="btn line" id="bt-tout">Tout voir (' + payees.length + ')</button>' : '') + '<button class="btn line" id="bt-csv">Exporter (Excel)</button></div><p class="mut xs">Touche une vente pour la modifier ou la supprimer.</p>' : '');
      $('bt-l').innerHTML = h;
      all('[data-btv2]').forEach(function (l) { l.onclick = function (e) { if (e.target.closest('[data-btpay]')) return; formVente(V.filter(function (x) { return x.id === l.dataset.btv2; })[0]); }; });
      all('[data-btpay]').forEach(function (b) { b.onclick = function () { var v = V.filter(function (x) { return x.id === b.dataset.btpay; })[0]; encaisser([v.id], nomV(v) + ' · ' + v.libelle + ' · ' + euros(v.total)); }; });
      all('[data-btall]').forEach(function (b) { b.onclick = function () { var l = du.filter(function (v) { return cleV(v) === b.dataset.btall; }); encaisser(l.map(function (v) { return v.id; }), nomV(l[0]) + ' règle ' + euros(somme(l)) + ' (' + l.length + ' achats)'); }; });
      if ($('bt-tout')) $('bt-tout').onclick = function () { BTF.tout = true; charger(); };
      if ($('bt-csv')) $('bt-csv').onclick = function () { csv('boutique-' + isoJour(new Date()) + '.csv', [['Date', 'Qui', 'Article', 'Quantité', 'Prix unitaire', 'Total', 'Payé', 'Mode', 'Note']].concat(V.map(function (v) { return [v.jour, nomV(v), v.libelle, v.quantite, v.prix_unitaire, v.total, v.paye ? 'oui' : 'non', v.mode ? MODES[v.mode] : '', v.note || '']; }))); };
    }).catch(function () { $('bt-l').innerHTML = '<div class="card empty">Impossible de charger la boutique.</div>'; });
  };
  all('[data-btv]').forEach(function (b) { b.onclick = function () { BTF.vue = b.dataset.btv; BTF.tout = false; vueBoutique(m); }; });
  if ($('bt-new')) $('bt-new').onclick = function () { formVente(null); };
  charger();
}

// ---------- Double interne : équipes, poules et reprise des données de l'appli Google ----------
// Demandes de réservation de terrain envoyées par les joueurs du double
// Scores envoyés par les joueurs : la direction valide, inverse le vainqueur, refuse ou remet en attente (plus d'onglet Organisateur dans l'appli).
// La validation déclenche la notification aux joueurs du match (déclencheur notifier_resultat_double).
function scoresDouble(apres) {
  var box = $('dbx-s'); if (!box) return;
  Promise.all([q(sb.from('double_resultats').select('*').order('date', { ascending: false })), q(sb.from('double_equipes').select('id, joueur1, joueur2'))]).then(function (r) {
    var res = r[0] || [], eqs = r[1] || [];
    var nomEq = function (id) { var e = eqs.filter(function (x) { return x.id === id; })[0]; return e ? e.joueur1 + (e.joueur2 ? ' / ' + e.joueur2 : '') : '?'; };
    var att = res.filter(function (x) { return x.statut === 'en attente'; }), val = res.filter(function (x) { return x.statut === 'validé'; });
    var ligne = function (x, actions) {
      return '<div class="card stack" style="gap:6px"><span class="xs mut">' + esc(x.categorie + ' · Poule ' + x.poule + ' · ' + fmtJ(new Date(x.date)) + (x.saisi_nom ? ' · envoyé par ' + x.saisi_nom : '')) + '</span>' +
        '<span><b>' + esc(nomEq(x.gagnant)) + '</b> bat ' + esc(nomEq(x.perdant)) + ' · ' + esc(x.forfait ? 'forfait' : x.score || '') + '</span><span style="display:flex;gap:6px;flex-wrap:wrap">' + actions + '</span></div>';
    };
    var plus = val.length > 10;
    box.innerHTML = '<div class="sect">Scores à valider (' + att.length + ')</div>' + (att.length ? att.map(function (x) {
      return ligne(x, '<button class="btn sm" data-dsv="' + esc(x.id) + '|validé">Valider</button><button class="btn sm line" data-dsi="' + esc(x.id) + '">Inverser le vainqueur</button><button class="btn sm ko" data-dsv="' + esc(x.id) + '|refusé">Refuser</button>');
    }).join('') : '<div class="card empty">Aucun score en attente.</div>') +
      '<details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:600">Scores validés (' + val.length + ')</summary>' + (val.length ? val.slice(0, 40).map(function (x) {
        return ligne(x, '<button class="btn sm line" data-dsv="' + esc(x.id) + '|en attente">Remettre en attente</button>');
      }).join('') + (val.length > 40 ? '<p class="mut xs">Les 40 derniers sont affichés.</p>' : '') : '<div class="card empty">Aucun score validé.</div>') + '</details>';
    var fini = function (t) { toast(t); scoresDouble(apres); if (apres) apres(); };
    all('[data-dsv]').forEach(function (b) { b.onclick = function () {
      var x = b.dataset.dsv.split('|'); b.disabled = true;
      q(sb.from('double_resultats').update({ statut: x[1], traite_le: new Date().toISOString() }).eq('id', x[0])).then(function () { fini(x[1] === 'validé' ? 'Score validé : les joueurs sont prévenus' : x[1] === 'refusé' ? 'Score refusé' : 'Remis en attente'); }).catch(function () { b.disabled = false; toast('Action impossible'); });
    }; });
    all('[data-dsi]').forEach(function (b) { b.onclick = function () {
      var x = res.filter(function (y) { return y.id === b.dataset.dsi; })[0]; if (!x) return; b.disabled = true;
      q(sb.from('double_resultats').update({ gagnant: x.perdant, perdant: x.gagnant, score: x.score ? String(x.score).replace(/(\d+)-(\d+)/g, '$2-$1') : x.score }).eq('id', x.id)).then(function () { fini('Vainqueur inversé'); }).catch(function () { b.disabled = false; toast('Action impossible'); });
    }; });
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger les scores.</div>'; });
}
function reservationsDouble() {
  var box = $('dbx-r'); if (!box) return;
  Promise.all([
    q(sb.from('double_reservations').select('*').order('jour').order('heure')),
    q(sb.from('double_equipes').select('id, joueur1, joueur2, categorie, poule')),
    q(sb.from('reglages_publics').select('valeur').eq('cle', 'terrains_double')).catch(function () { return []; })
  ]).then(function (r) {
    var L = r[0] || [], EQ = {}; (r[1] || []).forEach(function (e) { EQ[e.id] = e; });
    var terrains = (r[2] && r[2][0] && Array.isArray(r[2][0].valeur)) ? r[2][0].valeur : [];
    var nom = function (id) { var e = EQ[id]; return e ? e.joueur1 + (e.joueur2 ? ' / ' + e.joueur2 : '') : '?'; };
    var cren = function (x) { var h = String(x.heure).slice(0, 5).split(':'), md = h[1] !== '00' ? h[1] : ''; return new Date(x.jour + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + (+h[0]) + 'h' + md + '–' + (+h[0] + 2) + 'h' + md; };
    var auj = new Date().toISOString().slice(0, 10);
    var att = L.filter(function (x) { return x.statut === 'demande'; }), conf = L.filter(function (x) { return x.statut === 'confirmee' && x.jour >= auj; });
    var ligne = function (x, actions) {
      var e = EQ[x.equipe_a];
      return '<div class="card" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b>' + esc(cren(x)) + '</b><span class="badge b-ac">' + esc(x.terrain) + '</span></div>' +
        '<div class="small" style="margin:6px 0">' + esc(nom(x.equipe_a)) + ' <span class="mut">contre</span> ' + esc(nom(x.equipe_b)) + (e ? ' <span class="mut xs">· ' + esc(e.categorie) + ' poule ' + e.poule + '</span>' : '') + '</div>' +
        '<div class="mut xs">Demandé par ' + esc(x.demandeur || '?') + ' le ' + esc(new Date(x.cree_le).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + (x.note ? ' · « ' + esc(x.note) + ' »' : '') + '</div>' +
        (actions ? '<div class="chips" style="margin-top:8px">' + actions + '</div>' : '') + '</div>';
    };
    box.innerHTML = '<div class="sect">Réservations à faire (' + att.length + ')</div>' + (att.length ? att.map(function (x) {
      return ligne(x, '<button class="btn sm ok" data-rsok="' + x.id + '">Réservé ✓</button><button class="btn sm line" data-rsmod="' + x.id + '">Changer le terrain</button><button class="btn sm ko" data-rsko="' + x.id + '">Impossible</button>');
    }).join('') : '<div class="card empty">Aucune demande en attente.</div>') +
      (conf.length ? '<details style="margin:6px 0 14px"><summary class="small"><b>Terrains réservés à venir (' + conf.length + ')</b></summary>' + conf.map(function (x) { return ligne(x, '<button class="btn sm ghost" data-rsan="' + x.id + '">Annuler la réservation</button>'); }).join('') + '</details>' : '') +
      '<details style="margin:0 0 16px"><summary class="small">Terrains proposés aux joueurs</summary><div class="card" style="margin-top:8px"><label class="l">Un terrain par ligne<textarea class="f" id="rs-terr" rows="4">' + esc(terrains.join('\n')) + '</textarea></label><button class="btn sm" id="rs-terr-ok" style="margin-top:8px">Enregistrer</button></div></details>';
    var maj = function (id, champs, msg) {
      champs.traite_le = new Date().toISOString(); champs.traite_par = A.user.id;
      return q(sb.from('double_reservations').update(champs).eq('id', id)).then(function () {
        if (champs.statut === 'confirmee' || champs.statut === 'refusee') sb.functions.invoke('notifier', { body: { mode: 'resa_double', reservation_id: id } }).catch(function () { });
        toast(msg); reservationsDouble(); compteurs().then(function (c) { A.cpt = c; });
      }).catch(function () { toast('Action impossible'); });
    };
    all('[data-rsok]', box).forEach(function (b) { b.onclick = function () { maj(b.dataset.rsok, { statut: 'confirmee' }, 'Réservation confirmée : les joueurs sont prévenus'); }; });
    all('[data-rsko]', box).forEach(function (b) { b.onclick = function () { var m = prompt('Pourquoi ? (ex. terrain déjà pris, proposez 18h30)'); if (m === null) return; maj(b.dataset.rsko, { statut: 'refusee', motif: m.trim().slice(0, 300) || null }, 'Demande refusée : les joueurs sont prévenus'); }; });
    all('[data-rsan]', box).forEach(function (b) { b.onclick = function () { var m = prompt('Annuler cette réservation ? Motif pour les joueurs :'); if (m === null) return; maj(b.dataset.rsan, { statut: 'refusee', motif: (m.trim() || 'Réservation annulée par le club').slice(0, 300) }, 'Réservation annulée : les joueurs sont prévenus'); }; });
    all('[data-rsmod]', box).forEach(function (b) {
      b.onclick = function () {
        var t = prompt('Terrain réservé :' + (terrains.length ? ' (' + terrains.join(', ') + ')' : '')); if (!t || !t.trim()) return;
        maj(b.dataset.rsmod, { statut: 'confirmee', terrain: t.trim().slice(0, 60) }, 'Réservé sur ' + t.trim() + ' : les joueurs sont prévenus');
      };
    });
    $('rs-terr-ok').onclick = function () {
      var v = $('rs-terr').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      if (!v.length) return toast('Indique au moins un terrain');
      q(sb.from('reglages_publics').upsert({ cle: 'terrains_double', valeur: v, maj_le: new Date().toISOString() })).then(function () { toast('Terrains enregistrés'); }).catch(function () { toast('Enregistrement impossible'); });
    };
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger les réservations.</div>'; });
}
function vueDouble(m) {
  m.innerHTML = entete('Double interne', 'Toute la gestion du tournoi interne est ici : scores à valider, réservations, équipes et poules. Les joueurs suivent le tournoi dans l\'appli (tuile Double interne de l\'accueil).', '<button class="btn line" id="dbx-imp">Reprendre les données de l\'appli Google</button><button class="btn" id="dbx-new">Ajouter une équipe</button>') +
    '<input type="file" id="dbx-f" accept=".xlsx,.xls" hidden><div id="dbx-s"><div class="skel"></div></div><div id="dbx-r"><div class="skel"></div></div><div id="dbx-l"><div class="skel"></div></div>';
  reservationsDouble();
  scoresDouble(function () { charger(); });
  var EQ = [], RES = [];
  var charger = function () {
    Promise.all([q(sb.from('double_equipes').select('*').order('categorie').order('poule').order('numero')), q(sb.from('double_resultats').select('gagnant, perdant, statut'))]).then(function (r) {
      EQ = r[0] || []; RES = r[1] || [];
      var groupes = {}; EQ.forEach(function (e) { var k = e.categorie + ' · Poule ' + e.poule; (groupes[k] = groupes[k] || []).push(e); });
      $('dbx-l').innerHTML = EQ.length ? '<div class="kpis"><div class="kpi"><b>' + EQ.length + '</b><span>équipes</span></div><div class="kpi"><b>' + Object.keys(groupes).length + '</b><span>poules</span></div><div class="kpi"><b>' + RES.filter(function (x) { return x.statut === 'validé'; }).length + '</b><span>scores validés</span></div><div class="kpi"><b>' + RES.filter(function (x) { return x.statut === 'en attente'; }).length + '</b><span>en attente</span></div></div>' +
        Object.keys(groupes).map(function (k) {
          return '<div class="sect">' + esc(k) + '</div><div class="tw"><table class="t"><thead><tr><th>#</th><th>Joueur 1</th><th>Joueur 2</th><th>Poule</th><th></th></tr></thead><tbody>' + groupes[k].map(function (e) {
            return '<tr><td class="small">' + e.numero + '</td><td><input class="f" data-dj1="' + esc(e.id) + '" value="' + esc(e.joueur1) + '"></td><td><input class="f" data-dj2="' + esc(e.id) + '" value="' + esc(e.joueur2) + '"></td><td><input class="f" type="number" min="1" max="20" data-dpo="' + esc(e.id) + '" value="' + e.poule + '" style="width:70px"></td>' +
              '<td class="act"><button class="btn sm" data-dsave="' + esc(e.id) + '">Enregistrer</button> <button class="btn sm ko" data-ddel="' + esc(e.id) + '">Retirer</button></td></tr>';
          }).join('') + '</tbody></table></div>';
        }).join('') : '<div class="card stack"><b>Aucune équipe pour le moment</b><span class="small">Pour reprendre le tournoi en cours : ouvre le classeur Google « Double interne CLOCA Tennis 2026-2027 — données », Fichier → Télécharger → Microsoft Excel (.xlsx), puis clique sur « Reprendre les données de l\'appli Google » et choisis ce fichier. Équipes, dispos et scores sont repris tels quels.</span></div>';
      var val = function (a, id) { return document.querySelector('[data-' + a + '="' + id + '"]').value.trim(); };
      all('[data-dsave]').forEach(function (b) { b.onclick = function () {
        var id = b.dataset.dsave, po = parseInt(val('dpo', id), 10); if (!val('dj1', id) || !(po >= 1 && po <= 20)) return toast('Nom ou poule invalide');
        q(sb.from('double_equipes').update({ joueur1: val('dj1', id), joueur2: val('dj2', id) || null, poule: po }).eq('id', id)).then(function () { toast('Équipe enregistrée'); charger(); }).catch(function () { toast('Action impossible'); });
      }; });
      all('[data-ddel]').forEach(function (b) { b.onclick = function () {
        var id = b.dataset.ddel; if (RES.some(function (x) { return x.statut !== 'refusé' && (x.gagnant === id || x.perdant === id); })) return toast('Cette équipe a déjà un score : impossible de la retirer');
        if (confirm('Retirer cette équipe ?')) q(sb.from('double_equipes').delete().eq('id', id)).then(function () { toast('Équipe retirée'); charger(); });
      }; });
    }).catch(function () { $('dbx-l').innerHTML = '<div class="card empty">Impossible de charger le tournoi.</div>'; });
  };
  $('dbx-new').onclick = function () {
    panneau('Nouvelle équipe', '<div class="stack"><label class="l">Catégorie<select class="f" id="dn-c"><option>Hommes</option><option>Dames</option><option>Mixte</option></select></label><label class="l">Poule<input class="f" type="number" min="1" max="20" id="dn-p" value="1"></label>' +
      '<label class="l">Joueur 1<input class="f" id="dn-1" placeholder="Ex. G. Lucile"></label><label class="l">Joueur 2<input class="f" id="dn-2" placeholder="Ex. G. Maxence"></label><button class="btn" id="dn-ok">Ajouter</button></div>', function () {
      $('dn-ok').onclick = function () {
        var c = $('dn-c').value, po = parseInt($('dn-p').value, 10); if (!$('dn-1').value.trim() || !(po >= 1)) return toast('Indique au moins le joueur 1 et la poule');
        var n = EQ.filter(function (e) { return e.categorie === c && e.poule === po; }).length + 1;
        q(sb.from('double_equipes').insert({ id: 'T' + Date.now().toString(36), categorie: c, poule: po, numero: n, joueur1: $('dn-1').value.trim(), joueur2: $('dn-2').value.trim() || null })).then(function () { toast('Équipe ajoutée'); fermer(); charger(); }).catch(function () { toast('Ajout impossible'); });
      };
    });
  };
  $('dbx-imp').onclick = function () { $('dbx-f').click(); };
  $('dbx-f').onchange = function () {
    var f = this.files && this.files[0]; if (!f) return;
    Promise.all([chargerXlsx(), f.arrayBuffer()]).then(function (r) {
      var X = r[0], wb = X.read(r[1], { type: 'array', cellDates: true });
      var feuille = function (nom) { var ws = wb.Sheets[nom] || wb.Sheets[Object.keys(wb.Sheets).filter(function (k) { return norm(k) === norm(nom); })[0]]; return ws ? X.utils.sheet_to_json(ws, { raw: false, defval: '' }) : null; };
      var eqs = feuille('Equipes'), dis = feuille('Dispos') || [], res = feuille('Resultats') || [];
      if (!eqs || !eqs.length) throw new Error('Onglet « Equipes » introuvable dans ce fichier');
      var E = eqs.filter(function (e) { return e.id && e.joueur1; }).map(function (e) { return { id: String(e.id).trim(), categorie: String(e.categorie).trim(), poule: parseInt(e.poule, 10), numero: parseInt(e.numero, 10) || 0, joueur1: String(e.joueur1).trim(), joueur2: String(e.joueur2 || '').trim() || null }; });
      var ids = E.map(function (e) { return e.id; });
      var Dd = dis.filter(function (d) { return ids.indexOf(String(d.equipe).trim()) >= 0 && /^[01]{21}$/.test(String(d.creneaux).trim()); }).map(function (d) { return { equipe_id: String(d.equipe).trim(), joueur: parseInt(d.joueur, 10) === 2 ? 2 : 1, creneaux: String(d.creneaux).trim(), maj: d.maj ? new Date(d.maj).toISOString() : new Date().toISOString() }; });
      var date = function (v) { var t = new Date(v); if (isNaN(t)) { var m = String(v).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); t = m ? new Date(+m[3], +m[2] - 1, +m[1], 12) : new Date(); } return t.toISOString(); };
      var st = function (v) { var n = norm(v); return n.indexOf('valid') === 0 ? 'validé' : n.indexOf('refus') === 0 ? 'refusé' : 'en attente'; };
      var R = res.filter(function (x) { return ids.indexOf(String(x.gagnant).trim()) >= 0 && ids.indexOf(String(x.perdant).trim()) >= 0 && String(x.gagnant).trim() !== String(x.perdant).trim(); }).map(function (x) {
        return { date: date(x.date), categorie: String(x.categorie).trim(), poule: parseInt(x.poule, 10), gagnant: String(x.gagnant).trim(), perdant: String(x.perdant).trim(), score: String(x.score || '').trim() || null, forfait: norm(x.forfait) === 'oui', saisi_nom: String(x.saisiPar || '').trim() || null, statut: st(x.statut), traite_le: x.traiteLe ? date(x.traiteLe) : null };
      });
      if (!confirm('Reprendre ' + E.length + ' équipes, ' + Dd.length + ' dispos et ' + R.length + ' scores ? Les données du double déjà dans l\'appli du club seront remplacées (y compris les réservations de terrain et les liens avec les fiches adhérents).')) return;
      return q(sb.from('double_resultats').delete().not('id', 'is', null)).then(function () { return q(sb.from('double_dispos').delete().not('equipe_id', 'is', null)); })
        .then(function () { return q(sb.from('double_equipes').delete().not('id', 'is', null)); })
        .then(function () { return q(sb.from('double_equipes').insert(E)); })
        .then(function () { return Dd.length ? q(sb.from('double_dispos').insert(Dd)) : null; })
        .then(function () { return R.length ? q(sb.from('double_resultats').insert(R)) : null; })
        .then(function () { toast('Tournoi repris : ' + E.length + ' équipes, ' + R.length + ' scores'); charger(); });
    }).catch(function (e) { toast(e && e.message && e.message.indexOf('Onglet') === 0 ? e.message : 'Reprise impossible : vérifie le fichier'); }).then(function () { $('dbx-f').value = ''; });
  };
  charger();
}

// ---------- Missions des coachs ----------
function vueMissions(m) {
  m.innerHTML = entete('Missions coachs', 'Ce que les coachs doivent faire passer pendant leurs séances (communication d\'un stage, rappel, consigne…). Ils les voient dans leur espace coach de l\'appli et les cochent une fois faites.', '<button class="btn" id="mi-new">Nouvelle mission</button>') + '<div id="mi-l"><div class="skel"></div></div>';
  var L = [], COACHS = [];
  var charger = function () {
    Promise.all([q(sb.from('coach_missions').select('*').order('created_at', { ascending: false })), q(sb.rpc('roles_liste')).catch(function () { return []; })]).then(function (r) {
      L = r[0] || []; COACHS = [];
      (r[1] || []).forEach(function (x) { if (x.nom_coach && COACHS.indexOf(x.nom_coach) < 0) COACHS.push(x.nom_coach); });
      $('mi-l').innerHTML = (COACHS.length ? '' : '<div class="card small" style="margin-bottom:12px">Aucun coach n\'a encore de prénom de coach : règle-le dans <a href="#/acces">Accès et rôles</a> (rôle « Coach des cours »).</div>') +
        (L.length ? '<div class="stack">' + L.map(function (x) {
          return '<div class="card stack click" data-mi="' + x.id + '" style="gap:6px"><div style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(x.titre) + '</b>' + (x.faite_le ? '<span class="badge b-ok">Faite' + (x.faite_par ? ' par ' + esc(x.faite_par) : '') + '</span>' : '<span class="badge b-warn">À faire</span>') + '</div>' +
            '<span class="mut xs">Pour ' + esc(x.pour_nom || 'tous les coachs') + (x.echeance ? ' · avant le ' + esc(fmtJ(new Date(x.echeance + 'T12:00:00'))) : '') + '</span>' + (x.texte ? '<span class="small" style="white-space:pre-line">' + esc(x.texte) + '</span>' : '') +
            (x.image_url ? '<img src="' + esc(x.image_url) + '" alt="" style="max-width:220px;border-radius:10px">' : '') + '</div>';
        }).join('') + '</div>' : '<div class="card empty">Aucune mission pour le moment.</div>');
      all('[data-mi]').forEach(function (c) { c.onclick = function () { form(L.filter(function (x) { return x.id === c.dataset.mi; })[0]); }; });
    }).catch(function () { $('mi-l').innerHTML = '<div class="card empty">Impossible de charger les missions.</div>'; });
  };
  var form = function (x) {
    var nouveau = !x; x = x || {};
    panneau(nouveau ? 'Nouvelle mission' : 'Modifier la mission', '<div class="stack">' +
      '<label class="l">Pour<select class="f" id="mi-p"><option value="">Tous les coachs</option>' + COACHS.map(function (c) { return '<option' + (x.pour_nom === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
      '<label class="l">Titre<input class="f" id="mi-t" maxlength="120" value="' + esc(x.titre) + '" placeholder="Ex. Présenter le stage de Noël à tes groupes"></label>' +
      '<label class="l">Consignes<textarea class="f" id="mi-x" rows="5" placeholder="Ce qu\'il faut dire, à qui, avant quand…">' + esc(x.texte) + '</textarea></label>' +
      '<div class="row2"><label class="l">À faire avant le (facultatif)<input class="f" type="date" id="mi-e" value="' + (x.echeance || '') + '"></label><label class="l">Lien (facultatif)<input class="f" id="mi-li" value="' + esc(x.lien) + '" placeholder="https://…"></label></div>' +
      '<label class="l">Photo / affiche (facultatif)<input class="f" type="file" id="mi-i" accept="image/*"></label>' + (x.image_url ? '<img src="' + esc(x.image_url) + '" alt="" style="max-width:200px;border-radius:10px"><label class="c"><input type="checkbox" id="mi-isup">Retirer la photo</label>' : '') +
      '<label class="c"><input type="checkbox" id="mi-n"' + (nouveau ? ' checked' : '') + '>Prévenir par notification</label>' +
      '<div class="chips"><button class="btn" id="mi-ok">Enregistrer</button><button class="btn line" id="mi-an">Annuler</button>' + (nouveau ? '' : '<button class="btn ko" id="mi-sup">Supprimer</button>') + '</div></div>', function () {
      $('mi-an').onclick = fermer;
      if ($('mi-sup')) $('mi-sup').onclick = function () { if (confirm('Supprimer cette mission ?')) q(sb.from('coach_missions').delete().eq('id', x.id)).then(function () { toast('Mission supprimée'); fermer(); charger(); }); };
      $('mi-ok').onclick = function () {
        var t = $('mi-t').value.trim(); if (!t) return toast('Il faut un titre');
        var li = $('mi-li').value.trim(); if (li && !/^https?:\/\//.test(li)) return toast('Le lien doit commencer par https://');
        $('mi-ok').disabled = true;
        var f = $('mi-i').files && $('mi-i').files[0];
        (f ? envoyerPhoto(f, 'missions') : Promise.resolve(x.image_url && !($('mi-isup') && $('mi-isup').checked) ? x.image_url : null)).then(function (img) {
          var row = { pour_nom: $('mi-p').value || null, titre: t, texte: $('mi-x').value.trim() || null, echeance: $('mi-e').value || null, lien: li || null, image_url: img };
          return nouveau ? q(sb.from('coach_missions').insert(row)) : q(sb.from('coach_missions').update(row).eq('id', x.id));
        }).then(function () {
          if ($('mi-n').checked) notifier({ mode: 'mission', pour_nom: $('mi-p').value || null, titre: 'Nouvelle mission coach', texte: t, url: '/app/#/coach' });
          toast('Mission enregistrée'); fermer(); charger();
        }).catch(function () { toast('Enregistrement impossible'); $('mi-ok').disabled = false; });
      };
    });
  };
  $('mi-new').onclick = function () { form(null); };
  charger();
}

// ---------- Réseaux sociaux : publications mises en avant ----------
function vueReseaux(m) {
  m.innerHTML = entete('Réseaux sociaux', 'Les publications Instagram ou Facebook mises en avant sur le site et sur l\'accueil de l\'appli. Colle le lien de la publication et ajoute sa photo (capture ou photo d\'origine).', '<button class="btn" id="rs-new">Mettre une publication en avant</button>') + '<div id="rs-l"><div class="skel"></div></div>';
  var L = [];
  var charger = function () {
    q(sb.from('mises_en_avant').select('*').order('ordre').order('created_at', { ascending: false })).then(function (l) {
      L = l || [];
      $('rs-l').innerHTML = L.length ? '<div class="grid">' + L.map(function (x) {
        return '<div class="card stack click" data-rs="' + x.id + '" style="gap:6px">' + (x.image_url ? '<img src="' + esc(x.image_url) + '" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px">' : '') +
          '<b class="small">' + (x.plateforme === 'facebook' ? 'Facebook' : x.plateforme === 'instagram' ? 'Instagram' : 'Lien') + '</b>' + (x.legende ? '<span class="small">' + esc(x.legende) + '</span>' : '') + (x.actif ? '<span class="badge b-ok">Affichée</span>' : '<span class="badge">Masquée</span>') + '</div>';
      }).join('') + '</div>' : '<div class="card empty">Aucune publication mise en avant. Le site et l\'appli affichent quand même les boutons Instagram et Facebook.</div>';
      all('[data-rs]').forEach(function (c) { c.onclick = function () { form(L.filter(function (x) { return x.id === c.dataset.rs; })[0]); }; });
    }).catch(function () { $('rs-l').innerHTML = '<div class="card empty">Impossible de charger.</div>'; });
  };
  var form = function (x) {
    var nouveau = !x; x = x || { plateforme: 'instagram', actif: true };
    panneau(nouveau ? 'Publication mise en avant' : 'Modifier', '<div class="stack">' +
      '<label class="l">Réseau<select class="f" id="rs-p"><option value="instagram"' + (x.plateforme === 'instagram' ? ' selected' : '') + '>Instagram</option><option value="facebook"' + (x.plateforme === 'facebook' ? ' selected' : '') + '>Facebook</option><option value="autre"' + (x.plateforme === 'autre' ? ' selected' : '') + '>Autre lien</option></select></label>' +
      '<label class="l">Lien de la publication<input class="f" id="rs-li" value="' + esc(x.lien) + '" placeholder="https://www.instagram.com/p/…"></label>' +
      '<label class="l">Légende courte<input class="f" id="rs-le" maxlength="140" value="' + esc(x.legende) + '" placeholder="Ex. Retour en images sur la Miss Cup !"></label>' +
      '<label class="l">Photo<input class="f" type="file" id="rs-i" accept="image/*"></label>' + (x.image_url ? '<img src="' + esc(x.image_url) + '" alt="" style="max-width:200px;border-radius:10px">' : '') +
      '<div class="row2"><label class="l">Ordre (1 = en premier)<input class="f" type="number" id="rs-o" value="' + esc(x.ordre || 0) + '"></label><label class="c" style="align-self:end"><input type="checkbox" id="rs-a"' + (x.actif ? ' checked' : '') + '>Affichée</label></div>' +
      '<div class="chips"><button class="btn" id="rs-ok">Enregistrer</button><button class="btn line" id="rs-an">Annuler</button>' + (nouveau ? '' : '<button class="btn ko" id="rs-sup">Supprimer</button>') + '</div></div>', function () {
      $('rs-an').onclick = fermer;
      if ($('rs-sup')) $('rs-sup').onclick = function () { if (confirm('Supprimer ?')) q(sb.from('mises_en_avant').delete().eq('id', x.id)).then(function () { toast('Supprimée'); fermer(); charger(); }); };
      $('rs-ok').onclick = function () {
        var li = $('rs-li').value.trim(); if (!/^https?:\/\//.test(li)) return toast('Colle le lien complet (https://…)');
        $('rs-ok').disabled = true;
        var f = $('rs-i').files && $('rs-i').files[0];
        (f ? envoyerPhoto(f, 'reseaux') : Promise.resolve(x.image_url || null)).then(function (img) {
          var row = { plateforme: $('rs-p').value, lien: li, legende: $('rs-le').value.trim() || null, image_url: img, ordre: parseInt($('rs-o').value, 10) || 0, actif: $('rs-a').checked };
          return nouveau ? q(sb.from('mises_en_avant').insert(row)) : q(sb.from('mises_en_avant').update(row).eq('id', x.id));
        }).then(function () { toast('Enregistré'); fermer(); charger(); }).catch(function () { toast('Enregistrement impossible'); $('rs-ok').disabled = false; });
      };
    });
  };
  $('rs-new').onclick = function () { form(null); };
  charger();
}

// ---------- Next Gen : les jeunes qui encadrent un cours ----------
var GRADES_NG = [['mini_coach', 'Mini coach'], ['coach_junior', 'Coach junior'], ['coach_next_gen', 'Coach Next Gen']];
function vueNextGen(m) {
  m.innerHTML = entete('Next Gen', 'Les jeunes du parcours Next Gen (mini coach, coach junior, coach Next Gen) qui s\'engagent sur un cours. Le cours apparaît dans l\'agenda de leur famille, avec leurs horaires (préparation comprise).', '<button class="btn" id="ng-new">Ajouter un engagement</button>') + '<div id="ng-l"><div class="skel"></div></div>';
  var CR = [], NG = [];
  var JRS = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  var nomCours = function (n) { if (!n.groupe_id) return (n.jour_semaine ? JRS[n.jour_semaine] + ' · ' : '') + (n.libelle || 'Encadrement'); var c = CR.filter(function (x) { return x.groupe_id === n.groupe_id; })[0]; return (c && c.groupes ? c.groupes.nom : nomGroupe(n.groupe_id)) + (n.libelle ? ' · ' + n.libelle : ''); };
  var ABS = [];
  var hh = function (t) { return t ? t.slice(0, 5).replace(':', 'h') : ''; };
  var charger = function () {
    Promise.all([q(sb.from('nextgen').select('*, personnes(prenom, nom)').order('created_at')), q(sb.from('creneaux').select('groupe_id, jour_semaine, heure_debut, heure_fin, lieu, encadrant, groupes(nom, type)').order('jour_semaine').order('heure_debut')),
      q(sb.from('nextgen_absences').select('id, jour, motif, created_at, nextgen_id').gte('jour', isoJour(new Date(Date.now() - 14 * 864e5))).order('jour')).catch(function () { return []; })]).then(function (r) {
      NG = r[0] || []; CR = r[1] || []; ABS = r[2] || [];
      var nomNg = function (id) { var n = NG.filter(function (x) { return x.id === id; })[0]; return n && n.personnes ? n.personnes.prenom + ' ' + n.personnes.nom : '?'; };
      $('ng-l').innerHTML = (ABS.length ? '<div class="card stack" style="margin-bottom:14px"><b>Absences signalées</b>' + ABS.map(function (a) { return '<div class="small"><b>' + esc(nomNg(a.nextgen_id)) + '</b> · ' + esc(fmtJ(new Date(a.jour + 'T12:00:00'))) + (a.motif ? ' · ' + esc(a.motif) : '') + ' <span class="mut xs">(signalée le ' + esc(fmtJ(new Date(a.created_at))) + ' à ' + fmtH(new Date(a.created_at)) + ')</span></div>'; }).join('') + '</div>' : '') + (NG.length ? GRADES_NG.map(function (g) {
        var l = NG.filter(function (n) { return n.grade === g[0]; });
        return l.length ? '<div class="sect">' + g[1] + ' (' + l.length + ')</div><div class="tw"><table class="t"><thead><tr><th>Jeune</th><th>Cours</th><th>Présence</th><th>Période</th><th></th></tr></thead><tbody>' + l.map(function (n) {
          return '<tr class="click" data-ng="' + n.id + '"><td><b>' + esc(n.personnes ? n.personnes.prenom + ' ' + n.personnes.nom : '?') + '</b>' + (n.notes ? '<div class="mut xs">' + esc(n.notes) + '</div>' : '') + '</td><td class="small">' + esc(nomCours(n)) + '</td><td class="small">' + hh(n.arrivee) + ' – ' + hh(n.depart) + '</td><td class="small">' + (n.du || n.au ? (n.du ? fmtJ(new Date(n.du + 'T12:00:00')) : '…') + ' → ' + (n.au ? fmtJ(new Date(n.au + 'T12:00:00')) : '…') : 'Toute la saison') + '</td><td class="act"><button class="btn sm ko" data-ngx="' + n.id + '">Retirer</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '';
      }).join('') : '<div class="card empty">Aucun engagement Next Gen pour le moment.</div>');
      all('[data-ng]').forEach(function (tr) { tr.onclick = function (ev) { if (ev.target.closest('[data-ngx]')) return; form(NG.filter(function (x) { return x.id === tr.dataset.ng; })[0]); }; });
      all('[data-ngx]').forEach(function (b) { b.onclick = function () { if (confirm('Retirer cet engagement ?')) q(sb.from('nextgen').delete().eq('id', b.dataset.ngx)).then(function () { toast('Engagement retiré'); charger(); }).catch(function () { toast('Action impossible'); }); }; });
    }).catch(function () { $('ng-l').innerHTML = '<div class="card empty">Impossible de charger les engagements.</div>'; });
  };
  var form = function (n) {
    var nouveau = !n; n = n || { grade: 'coach_next_gen' }; var pers = n.personnes ? { id: n.personne_id, prenom: n.personnes.prenom, nom: n.personnes.nom } : null;
    var jours = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
    var cours = CR.filter(function (c) { return c.groupes && c.groupes.type === 'creneau'; });
    panneau(nouveau ? 'Nouvel engagement Next Gen' : 'Modifier l\'engagement', '<div class="stack">' +
      '<div class="l">Jeune<div id="ng-p" class="small" style="margin:6px 0">' + (pers ? '<b>' + esc(pers.prenom + ' ' + pers.nom) + '</b>' : '<span class="mut">Choisis un adhérent ci-dessous</span>') + '</div>' + (nouveau ? CHERCHEUR : '') + '</div>' +
      '<label class="l">Grade<select class="f" id="ng-g">' + GRADES_NG.map(function (g) { return '<option value="' + g[0] + '"' + (n.grade === g[0] ? ' selected' : '') + '>' + g[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="l">Cours encadré (facultatif)<select class="f" id="ng-c"><option value="">Aucun cours précis (choisir le jour ci-dessous)</option>' + cours.map(function (c) { return '<option value="' + c.groupe_id + '"' + (n.groupe_id === c.groupe_id ? ' selected' : '') + '>' + esc(c.groupes.nom) + '</option>'; }).join('') + '</select></label>' +
      '<div class="row2"><label class="l">Jour (si pas de cours précis)<select class="f" id="ng-j"><option value="">—</option>' + [1, 2, 3, 4, 5, 6, 7].map(function (j) { return '<option value="' + j + '"' + (n.jour_semaine === j ? ' selected' : '') + '>' + jours[j] + '</option>'; }).join('') + '</select></label>' +
      '<label class="l">Intitulé (facultatif)<input class="f" id="ng-li" maxlength="80" value="' + esc(n.libelle) + '" placeholder="Ex. Matinée école de tennis"></label></div>' +
      '<div class="row2"><label class="l">Arrive à<input class="f" type="time" id="ng-a" value="' + (n.arrivee ? n.arrivee.slice(0, 5) : '') + '"></label><label class="l">Repart à<input class="f" type="time" id="ng-d" value="' + (n.depart ? n.depart.slice(0, 5) : '') + '"></label></div>' +
      '<span class="mut xs">Par défaut : 30 minutes de préparation avant le cours, jusqu\'à la fin du cours.</span>' +
      '<div class="row2"><label class="l">À partir du (vide = toute la saison)<input class="f" type="date" id="ng-du" value="' + (n.du || '') + '"></label><label class="l">Jusqu\'au<input class="f" type="date" id="ng-au" value="' + (n.au || '') + '"></label></div>' +
      '<label class="l">Note (rôle, engagement…)<input class="f" id="ng-n" maxlength="200" value="' + esc(n.notes) + '" placeholder="Ex. Engagée sur la saison complète, aide sur les ateliers"></label>' +
      '<div class="chips"><button class="btn" id="ng-ok">Enregistrer</button><button class="btn line" id="ng-an">Annuler</button></div></div>', function (r) {
      if (nouveau) chargerPers().then(function () { chercheurPers(r, function (p) { pers = p; $('ng-p').innerHTML = '<b>' + esc(p.prenom + ' ' + p.nom) + '</b>'; }); });
      $('ng-c').onchange = function () {
        var c = CR.filter(function (x) { return x.groupe_id === $('ng-c').value; })[0]; if (!c) return;
        var t = c.heure_debut.split(':'), d = new Date(2000, 0, 1, +t[0], +t[1] - 30);
        if (!$('ng-a').value) $('ng-a').value = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
        if (!$('ng-d').value) $('ng-d').value = c.heure_fin.slice(0, 5);
      };
      $('ng-an').onclick = fermer;
      $('ng-ok').onclick = function () {
        if (!pers) return toast('Choisis le jeune');
        if (!$('ng-c').value && !$('ng-j').value) return toast('Choisis un cours, ou au moins le jour');
        if (!$('ng-a').value || !$('ng-d').value || $('ng-d').value <= $('ng-a').value) return toast('Vérifie les horaires');
        var row = { personne_id: pers.id, grade: $('ng-g').value, groupe_id: $('ng-c').value || null, jour_semaine: $('ng-c').value ? null : +$('ng-j').value, libelle: $('ng-li').value.trim() || null, arrivee: $('ng-a').value, depart: $('ng-d').value, du: $('ng-du').value || null, au: $('ng-au').value || null, notes: $('ng-n').value.trim() || null };
        (nouveau ? q(sb.from('nextgen').insert(row).select('id').single()) : q(sb.from('nextgen').update(row).eq('id', n.id).select('id').single())).then(function () { toast('Engagement enregistré'); fermer(); charger(); }).catch(function () { toast('Enregistrement impossible'); });
      };
    });
  };
  $('ng-new').onclick = function () { form(null); };
  chargerGroupes().then(charger);
}

// ---------- Questionnaires (formulaires maison : la direction choisit les questions, les familles répondent dans l'appli) ----------
var TYPES_Q = [['oui_non', 'Oui / non'], ['choix', 'Un seul choix'], ['multi', 'Plusieurs choix'], ['taille', 'Taille de vêtement'], ['texte', 'Réponse courte'], ['texte_long', 'Réponse longue'], ['nombre', 'Nombre'], ['date', 'Date']];
var TAILLES_Q = ['6 ans', '8 ans', '10 ans', '12 ans', '14 ans', 'XS', 'S', 'M', 'L', 'XL', 'XXL'];
var MODELE_NG = {
  titre: 'Engagement Next Gen jusqu\'à la fin de saison',
  intro: 'Merci de confirmer ton engagement comme jeune coach CLOCA Next Gen jusqu\'à fin juin. Une réponse par jeune, à remplir avec tes parents.',
  questions: [
    { libelle: 'Je confirme mon engagement Next Gen jusqu\'à la fin de la saison (fin juin)', type: 'oui_non', obligatoire: true },
    { libelle: 'Taille de vêtement (t-shirt / sweat coach)', type: 'taille', obligatoire: true },
    { libelle: 'Un commentaire, une contrainte d\'emploi du temps ?', type: 'texte_long', obligatoire: false }
  ]
};
function txtReponse(qu, v) {
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '';
  if (qu.type === 'oui_non') return v === true || v === 'oui' ? 'Oui' : 'Non';
  if (qu.type === 'date') return fmtJour(new Date(v + 'T12:00:00'));
  return Array.isArray(v) ? v.join(', ') : String(v);
}
function notifierQuestionnaire(qid, rappel) {
  return sb.functions.invoke('notifier', { body: { mode: 'questionnaire', questionnaire_id: qid, rappel: !!rappel } }).then(function (r) {
    if (r.error) throw r.error;
    var d = r.data || {};
    if (d.erreur) throw new Error(d.erreur);
    return d;
  });
}
function vueQuestionnaires(m) {
  m.innerHTML = entete('Questionnaires', 'Comme un Google Form, mais dans l\'appli : tu choisis les questions et le type de réponse, tu l\'envoies à qui tu veux (personnes, groupes, Next Gen, tout le club) et tu vois qui n\'a pas répondu.', '<button class="btn line" id="qs-ng">Modèle engagement Next Gen</button><button class="btn" id="qs-new">Nouveau questionnaire</button>') + '<div id="qs-l"><div class="skel"></div></div>';
  var QS = [], NBR = {};
  var nomCibleQ = function (x) {
    if (x.cible === 'nextgen') return 'Next Gen' + (x.grades && x.grades.length ? ' (' + x.grades.map(function (g) { return (GRADES_NG.filter(function (y) { return y[0] === g; })[0] || [g, g])[1]; }).join(', ') + ')' : '');
    if (x.cible === 'groupes') return (x.groupes || []).map(nomGroupe).join(', ');
    if (x.cible === 'choix') {
      var bouts = (x.groupes || []).map(nomGroupe);
      var np = (x.personnes || []).length; if (np) bouts.push(np + ' personne' + (np > 1 ? 's' : ''));
      if (x.avec_nextgen) bouts.push('Next Gen');
      return bouts.join(', ') || 'Personne';
    }
    return 'Tout le club';
  };
  var ouvertQ = function (x) { return x.ouvert && (!x.date_limite || x.date_limite >= isoJour(new Date())); };
  var charger = function () {
    Promise.all([q(sb.from('questionnaires').select('*').order('created_at', { ascending: false })), q(sb.from('questionnaire_reponses').select('questionnaire_id'))]).then(function (r) {
      QS = r[0] || []; NBR = {}; (r[1] || []).forEach(function (x) { NBR[x.questionnaire_id] = (NBR[x.questionnaire_id] || 0) + 1; });
      $('qs-l').innerHTML = QS.length ? '<div class="tw card" style="padding:0"><table class="t"><thead><tr><th>Questionnaire</th><th>Pour qui</th><th>Date limite</th><th>Réponses</th><th></th></tr></thead><tbody>' + QS.map(function (x) {
        return '<tr class="click" data-qs="' + x.id + '"><td><b>' + esc(x.titre) + '</b></td><td class="small">' + esc(nomCibleQ(x)) + '</td><td class="small">' + (x.date_limite ? esc(fmtJ(new Date(x.date_limite + 'T12:00:00'))) : '—') + '</td><td class="small">' + (NBR[x.id] || 0) + '</td><td class="act">' + (ouvertQ(x) ? '<span class="badge b-ok">Ouvert</span>' : '<span class="badge">Fermé</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="card empty">Aucun questionnaire. Commence avec le modèle « Engagement Next Gen » ou crée le tien.</div>';
      all('[data-qs]').forEach(function (tr) { tr.onclick = function () { suivi(QS.filter(function (x) { return x.id === tr.dataset.qs; })[0]); }; });
    }).catch(function () { $('qs-l').innerHTML = '<div class="card empty">Impossible de charger les questionnaires.</div>'; });
  };

  // Création / modification
  var form = function (x, questions) {
    if (!A.pers) return chargerPers().then(function () { form(x, questions); }).catch(function () { toast('Impossible de charger les adhérents'); });
    var nouveau = !x || !x.id; x = x || { cible: 'choix', ouvert: true, modifiable: true, rappel_auto: true };
    var PS = (x.personnes || []).slice();
    var QQ = (questions || []).map(function (qu) { return { id: qu.id, libelle: qu.libelle, type: qu.type, options: (qu.options || []).slice(), obligatoire: qu.obligatoire !== false }; });
    if (!QQ.length) QQ.push({ libelle: '', type: 'oui_non', options: [], obligatoire: true });
    panneau(nouveau ? 'Nouveau questionnaire' : 'Modifier le questionnaire', '<div class="stack">' +
      '<label class="l">Titre<input class="f" id="qf-t" maxlength="120" value="' + esc(x.titre) + '" placeholder="Ex. Engagement Next Gen jusqu\'à la fin de saison"></label>' +
      '<label class="l">Texte d\'introduction<textarea class="f" id="qf-i" rows="3" maxlength="1500">' + esc(x.intro) + '</textarea></label>' +
      '<label class="l">Pour qui ?<select class="f" id="qf-c"><option value="choix"' + (x.cible === 'choix' ? ' selected' : '') + '>Je choisis : personnes, groupes, Next Gen</option><option value="nextgen"' + (x.cible === 'nextgen' ? ' selected' : '') + '>Les jeunes Next Gen</option>' + (x.cible === 'groupes' ? '<option value="groupes" selected>Des groupes</option>' : '') + '<option value="tous"' + (x.cible === 'tous' ? ' selected' : '') + '>Tout le club</option></select></label>' +
      '<div id="qf-ps" class="stack" style="gap:6px"><div class="sect" style="margin:4px 0 0">Adhérents <span class="mut xs" id="qf-psn"></span></div><div class="chips" id="qf-psl"></div>' +
      '<input class="f" id="qf-psf" placeholder="Filtrer par nom ou prénom">' +
      '<div class="chips"><button type="button" class="btn line sm" id="qf-psa">Cocher la liste affichée</button><button type="button" class="btn line sm" id="qf-psz">Tout décocher</button></div>' +
      '<div id="qf-psc" class="card" style="max-height:280px;overflow:auto;padding:4px 10px"></div></div>' +
      '<label class="small" id="qf-avng"><input type="checkbox" id="qf-av"' + (x.avec_nextgen ? ' checked' : '') + '> Ajouter les jeunes Next Gen</label>' +
      '<div id="qf-ng"><div class="mut xs" style="margin-bottom:4px">Grades concernés (aucun coché = tous)</div><div class="chips">' + GRADES_NG.map(function (g) { var on = (x.grades || []).indexOf(g[0]) >= 0; return '<label class="chip' + (on ? ' on' : '') + '"><input type="checkbox" name="qf-gr" value="' + g[0] + '"' + (on ? ' checked' : '') + ' style="display:none">' + g[1] + '</label>'; }).join('') + '</div></div>' +
      '<div id="qf-gs">' + choixGroupes(x.groupes || [], 'qf-g') + '</div>' +
      '<div class="row2"><label class="l">Date limite (facultatif)<input class="f" type="date" id="qf-d" value="' + (x.date_limite || '') + '"></label>' +
      '<div class="stack" style="gap:6px;justify-content:flex-end"><label class="small"><input type="checkbox" id="qf-o"' + (x.ouvert ? ' checked' : '') + '> Ouvert aux réponses</label><label class="small"><input type="checkbox" id="qf-m"' + (x.modifiable ? ' checked' : '') + '> Réponse modifiable après envoi</label></div></div>' +
      '<div class="card stack" style="gap:6px;padding:10px 12px"><b class="small">Notifications sur le téléphone</b>' +
      '<label class="small"><input type="checkbox" id="qf-n"' + (nouveau || !x.notifie_le ? ' checked' : '') + '> ' + (nouveau ? 'Prévenir les familles concernées dès l\'enregistrement' : 'Prévenir maintenant les familles qui n\'ont pas encore répondu') + '</label>' +
      '<label class="small"><input type="checkbox" id="qf-ra"' + (x.rappel_auto !== false ? ' checked' : '') + '> Rappel automatique la veille de la date limite (seulement aux sans réponse)</label></div>' +
      '<div class="sect">Questions</div><div id="qf-q" class="stack"></div><button class="btn line sm" id="qf-add">+ Ajouter une question</button>' +
      '<div class="chips" style="margin-top:8px"><button class="btn" id="qf-ok">Enregistrer</button><button class="btn line" id="qf-an">Annuler</button></div></div>', function (r) {
      lierChips(r);
      var majCible = function () { var c = $('qf-c').value; $('qf-ng').hidden = !(c === 'nextgen' || (c === 'choix' && $('qf-av').checked)); $('qf-gs').hidden = c !== 'groupes' && c !== 'choix'; $('qf-ps').hidden = c !== 'choix'; $('qf-avng').hidden = c !== 'choix'; };
      $('qf-c').onchange = majCible; $('qf-av').onchange = majCible; majCible();
      var PERS_Q = A.pers.filter(function (p) { return p.actif !== false || PS.indexOf(p.id) >= 0; });
      var visibles = function () { var t = norm($('qf-psf').value).trim(); return PERS_Q.filter(function (p) { return !t || norm(p.prenom + ' ' + p.nom + ' ' + p.nom + ' ' + p.prenom).indexOf(t) >= 0; }); };
      var dessinerPS = function () {
        $('qf-psn').textContent = PS.length ? '· ' + PS.length + ' coché' + (PS.length > 1 ? 's' : '') : '';
        $('qf-psl').innerHTML = PS.map(function (id) { var p = A.pers.filter(function (y) { return y.id === id; })[0]; return '<button type="button" class="chip on" data-psx="' + id + '" title="Retirer">' + esc(p ? p.prenom + ' ' + p.nom : '?') + ' ×</button>'; }).join('');
        all('[data-psx]', r).forEach(function (b) { b.onclick = function () { PS = PS.filter(function (id) { return id !== b.dataset.psx; }); dessinerPS(); dessinerListe(); }; });
      };
      var dessinerListe = function () {
        var l = visibles();
        $('qf-psc').innerHTML = l.length ? l.map(function (p) { return '<label class="small" style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line,#eee)"><input type="checkbox" data-psk="' + p.id + '"' + (PS.indexOf(p.id) >= 0 ? ' checked' : '') + '>' + esc(p.nom + ' ' + p.prenom) + (p.date_naissance ? '<span class="mut xs">' + age(p.date_naissance) + ' ans</span>' : '') + '</label>'; }).join('') : '<div class="mut xs" style="padding:8px 0">Personne trouvée.</div>';
        all('[data-psk]', r).forEach(function (c) { c.onchange = function () { var id = c.dataset.psk; if (c.checked) { if (PS.indexOf(id) < 0) PS.push(id); } else PS = PS.filter(function (y) { return y !== id; }); dessinerPS(); }; });
      };
      $('qf-psf').oninput = dessinerListe;
      $('qf-psa').onclick = function () { visibles().forEach(function (p) { if (PS.indexOf(p.id) < 0) PS.push(p.id); }); dessinerPS(); dessinerListe(); };
      $('qf-psz').onclick = function () { PS = []; dessinerPS(); dessinerListe(); };
      dessinerPS(); dessinerListe();
      var lire = function () {
        all('[data-qi]', r).forEach(function (bloc) {
          var i = +bloc.dataset.qi, qu = QQ[i]; if (!qu) return;
          qu.libelle = bloc.querySelector('[data-k="l"]').value;
          qu.type = bloc.querySelector('[data-k="t"]').value;
          qu.obligatoire = bloc.querySelector('[data-k="o"]').checked;
          var op = bloc.querySelector('[data-k="op"]');
          if (op) qu.options = op.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        });
      };
      var dessiner = function () {
        $('qf-q').innerHTML = QQ.map(function (qu, i) {
          var avecOpt = qu.type === 'choix' || qu.type === 'multi' || qu.type === 'taille';
          var opts = qu.options && qu.options.length ? qu.options : qu.type === 'taille' ? TAILLES_Q : [];
          return '<div class="card stack" data-qi="' + i + '" style="gap:8px;padding:12px"><div style="display:flex;gap:6px;align-items:center"><b class="small" style="flex:1">Question ' + (i + 1) + '</b>' +
            '<button class="btn line sm" data-qm="' + i + '" data-dir="-1"' + (i ? '' : ' disabled') + ' aria-label="Monter">↑</button><button class="btn line sm" data-qm="' + i + '" data-dir="1"' + (i < QQ.length - 1 ? '' : ' disabled') + ' aria-label="Descendre">↓</button><button class="btn sm ko" data-qx="' + i + '" aria-label="Supprimer">×</button></div>' +
            '<input class="f" data-k="l" maxlength="300" value="' + esc(qu.libelle) + '" placeholder="Intitulé de la question">' +
            '<div class="row2"><select class="f" data-k="t">' + TYPES_Q.map(function (t) { return '<option value="' + t[0] + '"' + (qu.type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select>' +
            '<label class="small" style="align-self:center"><input type="checkbox" data-k="o"' + (qu.obligatoire ? ' checked' : '') + '> Réponse obligatoire</label></div>' +
            (avecOpt ? '<label class="l">Choix proposés (un par ligne)<textarea class="f" data-k="op" rows="' + Math.min(8, Math.max(3, opts.length)) + '">' + esc(opts.join('\n')) + '</textarea></label>' : '') + '</div>';
        }).join('');
        all('[data-k="t"]', r).forEach(function (s) { s.onchange = function () { lire(); var qu = QQ[+s.closest('[data-qi]').dataset.qi]; if (qu.type === 'taille' && !qu.options.length) qu.options = TAILLES_Q.slice(); if (qu.type !== 'taille' && qu.options.join() === TAILLES_Q.join()) qu.options = []; dessiner(); }; });
        all('[data-qx]', r).forEach(function (b) { b.onclick = function () { lire(); QQ.splice(+b.dataset.qx, 1); dessiner(); }; });
        all('[data-qm]', r).forEach(function (b) { b.onclick = function () { lire(); var i = +b.dataset.qm, j = i + (+b.dataset.dir), t = QQ[i]; QQ[i] = QQ[j]; QQ[j] = t; dessiner(); }; });
      };
      dessiner();
      $('qf-add').onclick = function () { lire(); QQ.push({ libelle: '', type: 'texte', options: [], obligatoire: false }); dessiner(); };
      $('qf-an').onclick = fermer;
      $('qf-ok').onclick = function () {
        lire();
        var t = $('qf-t').value.trim(), c = $('qf-c').value;
        if (!t) return toast('Donne un titre au questionnaire');
        var qs = QQ.filter(function (qu) { return qu.libelle.trim(); });
        if (!qs.length) return toast('Ajoute au moins une question');
        var vide = qs.filter(function (qu) { return (qu.type === 'choix' || qu.type === 'multi' || qu.type === 'taille') && !qu.options.length; })[0];
        if (vide) return toast('Ajoute les choix de « ' + vide.libelle.trim() + ' »');
        var gs = lus(r, 'qf-g');
        var avNg = c === 'choix' && $('qf-av').checked;
        if (c === 'groupes' && !gs.length) return toast('Choisis au moins un groupe');
        if (c === 'choix' && !gs.length && !PS.length && !avNg) return toast('Ajoute au moins une personne, un groupe ou les Next Gen');
        var row = { titre: t, intro: $('qf-i').value.trim() || null, cible: c, grades: (c === 'nextgen' || avNg) && lus(r, 'qf-gr').length ? lus(r, 'qf-gr') : null, groupes: c === 'groupes' || c === 'choix' ? (gs.length ? gs : null) : null, personnes: c === 'choix' && PS.length ? PS : null, avec_nextgen: avNg, date_limite: $('qf-d').value || null, ouvert: $('qf-o').checked, modifiable: $('qf-m').checked, rappel_auto: $('qf-ra').checked };
        if (nouveau || (row.date_limite || null) !== (x.date_limite || null)) row.rappel_envoye_le = null;
        var notif = $('qf-n').checked && row.ouvert;
        $('qf-ok').disabled = true;
        (nouveau ? q(sb.from('questionnaires').insert(row).select('id').single()) : q(sb.from('questionnaires').update(row).eq('id', x.id).select('id').single())).then(function (s) {
          var qid = s.id, gardes = qs.filter(function (qu) { return qu.id; }).map(function (qu) { return qu.id; });
          var supprimer = nouveau ? Promise.resolve() : (function () { var b = sb.from('questionnaire_questions').delete().eq('questionnaire_id', qid); if (gardes.length) b = b.not('id', 'in', '(' + gardes.join(',') + ')'); return q(b); })();
          return supprimer.then(function () {
            return Promise.all(qs.map(function (qu, i) {
              var l = { questionnaire_id: qid, ordre: i, libelle: qu.libelle.trim(), type: qu.type, options: qu.type === 'choix' || qu.type === 'multi' || qu.type === 'taille' ? qu.options : null, obligatoire: qu.obligatoire };
              return qu.id ? q(sb.from('questionnaire_questions').update(l).eq('id', qu.id)) : q(sb.from('questionnaire_questions').insert(l));
            }));
          }).then(function () { return qid; });
        }).then(function (qid) {
          if (!notif) { toast('Questionnaire enregistré'); return qid; }
          return notifierQuestionnaire(qid).then(function (d) { toast('Questionnaire enregistré · notification envoyée sur ' + (d.envoyes || 0) + ' téléphone' + (d.envoyes > 1 ? 's' : '')); return qid; }, function () { toast('Questionnaire enregistré, mais la notification n\'est pas partie'); return qid; });
        }).then(function (qid) { fermer(); charger(); q(sb.from('questionnaires').select('*').eq('id', qid).single()).then(suivi).catch(function () { }); })
          .catch(function (e) { $('qf-ok').disabled = false; toast(e && e.message ? 'Enregistrement impossible : ' + e.message : 'Enregistrement impossible'); });
      };
    });
  };

  // Suivi des réponses
  var suivi = function (x) {
    panneau(x.titre, '<div id="qv"><div class="skel"></div></div>', function () {
      Promise.all([q(sb.from('questionnaire_questions').select('*').eq('questionnaire_id', x.id).order('ordre')), q(sb.from('questionnaire_reponses').select('*').eq('questionnaire_id', x.id)), q(sb.rpc('questionnaire_suivi', { qid: x.id }))]).then(function (r) {
        var QQ = r[0] || [], REP = r[1] || [], CON = r[2] || [];
        var repDe = function (pid) { return REP.filter(function (y) { return y.personne_id === pid; })[0]; };
        var faits = CON.filter(function (p) { return repDe(p.personne_id); }), manquants = CON.filter(function (p) { return !repDe(p.personne_id); });
        var sansCompte = manquants.filter(function (p) { return !p.a_compte; });
        var lien = location.origin + '/app/#/questionnaire/' + x.id;
        var ligne = function (p) {
          var rep = repDe(p.personne_id);
          return '<div class="card stack" style="gap:4px;padding:10px 12px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b class="small">' + esc(p.prenom + ' ' + p.nom) + '</b>' +
            (rep ? '<span style="display:flex;gap:8px;align-items:center"><span class="mut xs">' + esc(fmtJ(new Date(rep.maj_le))) + '</span><button class="btn sm ko" data-qrx="' + rep.id + '" data-nom="' + esc(p.prenom) + '" aria-label="Supprimer la réponse" title="Supprimer la réponse">×</button></span>' : p.a_compte ? '<span class="badge b-warn">Pas encore répondu</span>' : '<span class="badge b-ko">Sans compte appli</span>') + '</div>' +
            (rep ? QQ.map(function (qu) { var v = txtReponse(qu, rep.reponses[qu.id]); return v ? '<div class="small"><span class="mut">' + esc(qu.libelle) + ' :</span> <b>' + esc(v) + '</b></div>' : ''; }).join('') : '') + '</div>';
        };
        // Synthèse par question à choix (utile pour les tailles)
        var synth = QQ.filter(function (qu) { return ['oui_non', 'choix', 'multi', 'taille'].indexOf(qu.type) >= 0; }).map(function (qu) {
          var cpt = {}; REP.forEach(function (y) { var v = y.reponses[qu.id]; (Array.isArray(v) ? v : v == null || v === '' ? [] : [txtReponse(qu, v)]).forEach(function (k) { cpt[k] = (cpt[k] || 0) + 1; }); });
          var ks = Object.keys(cpt); if (!ks.length) return '';
          var ordre = qu.type === 'oui_non' ? ['Oui', 'Non'] : (qu.options || []);
          ks.sort(function (a, b) { return (ordre.indexOf(a) < 0 ? 99 : ordre.indexOf(a)) - (ordre.indexOf(b) < 0 ? 99 : ordre.indexOf(b)); });
          return '<div class="small"><b>' + esc(qu.libelle) + '</b><div class="chips" style="margin-top:4px">' + ks.map(function (k) { return '<span class="badge">' + esc(k) + ' · ' + cpt[k] + '</span>'; }).join(' ') + '</div></div>';
        }).join('');
        $('qv').innerHTML = '<div class="stack">' +
          '<div class="small"><b>' + faits.length + '</b> réponse' + (faits.length > 1 ? 's' : '') + ' sur ' + CON.length + ' · ' + (ouvertQ(x) ? 'ouvert' : 'fermé') + (x.date_limite ? ' · jusqu\'au ' + esc(fmtJ(new Date(x.date_limite + 'T12:00:00'))) : '') + '</div>' +
          '<div class="chips"><button class="btn sm" id="qv-rel"' + (manquants.length && ouvertQ(x) ? '' : ' disabled') + '>' + (faits.length ? 'Relancer les ' + manquants.length + ' sans réponse' : 'Envoyer aux ' + manquants.length + ' concernés') + '</button>' +
          '<button class="btn line sm" id="qv-push"' + (manquants.length && ouvertQ(x) ? '' : ' disabled') + '>Notifier les sans réponse</button><button class="btn line sm" id="qv-lien">Copier le lien</button><button class="btn line sm" id="qv-csv">Exporter (Excel)</button><button class="btn line sm" id="qv-mod">Modifier</button><button class="btn line sm" id="qv-oc">' + (x.ouvert ? 'Fermer' : 'Rouvrir') + '</button>' + (REP.length ? '<button class="btn line sm" id="qv-rx">Effacer les ' + REP.length + ' réponse' + (REP.length > 1 ? 's' : '') + '</button>' : '') + '<button class="btn sm ko" id="qv-x">Supprimer</button></div>' +
          (sansCompte.length ? '<div class="card small" style="padding:10px 12px;border-left:4px solid var(--ko)"><b>' + sansCompte.length + ' sans compte dans l\'appli</b> : ' + esc(sansCompte.map(function (p) { return p.prenom; }).join(', ')) + '. Ils ne recevront pas le message : envoie-leur le lien par WhatsApp, ou rattache leur famille à un compte.</div>' : '') +
          (synth ? '<div class="sect">Synthèse</div><div class="stack" style="gap:8px">' + synth + '</div>' : '') +
          (manquants.length ? '<div class="sect">Sans réponse (' + manquants.length + ')</div>' + manquants.map(ligne).join('') : '') +
          (faits.length ? '<div class="sect">Réponses (' + faits.length + ')</div>' + faits.map(ligne).join('') : '') +
          (!CON.length ? '<div class="card empty">Personne n\'est concerné pour le moment.</div>' : '') + '</div>';
        all('[data-qrx]').forEach(function (b) { b.onclick = function () {
          if (!confirm('Supprimer la réponse de ' + b.dataset.nom + ' ? La famille pourra répondre à nouveau.')) return;
          b.disabled = true;
          q(sb.from('questionnaire_reponses').delete().eq('id', b.dataset.qrx)).then(function () { toast('Réponse supprimée'); suivi(x); charger(); }).catch(function () { b.disabled = false; toast('Suppression impossible'); });
        }; });
        if ($('qv-rx')) $('qv-rx').onclick = function () {
          if (!confirm('Effacer les ' + REP.length + ' réponse(s) de ce questionnaire ? Le questionnaire et ses questions sont gardés, tout le monde pourra répondre à nouveau.')) return;
          q(sb.from('questionnaire_reponses').delete().eq('questionnaire_id', x.id)).then(function () { toast('Réponses effacées'); suivi(x); charger(); }).catch(function () { toast('Suppression impossible'); });
        };
        $('qv-push').onclick = function () {
          var b = $('qv-push'); b.disabled = true;
          notifierQuestionnaire(x.id, faits.length > 0 || !!x.notifie_le).then(function (d) {
            toast(d.envoyes ? 'Notification envoyée sur ' + d.envoyes + ' téléphone' + (d.envoyes > 1 ? 's' : '') : 'Aucun téléphone avec les notifications activées parmi les sans réponse');
            x.notifie_le = new Date().toISOString(); b.disabled = false;
          }).catch(function (e) { b.disabled = false; toast(e && e.message ? 'Notification non envoyée : ' + e.message : 'Notification non envoyée'); });
        };
        $('qv-mod').onclick = function () { form(x, QQ); };
        $('qv-lien').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(lien) : Promise.reject()).then(function () { toast('Lien copié'); }, function () { prompt('Lien du questionnaire', lien); }); };
        $('qv-csv').onclick = function () {
          csv('questionnaire-' + norm(x.titre).replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '.csv', [['Nom', 'Prénom', 'Grade', 'Répondu le'].concat(QQ.map(function (qu) { return qu.libelle; }))].concat(CON.map(function (p) {
            var rep = repDe(p.personne_id);
            return [p.nom, p.prenom, (p.grade || '').split(',').map(function (g) { return (GRADES_NG.filter(function (y) { return y[0] === g; })[0] || ['', g])[1]; }).join(', '), rep ? fmtJour(new Date(rep.maj_le)) : 'pas de réponse'].concat(QQ.map(function (qu) { return rep ? txtReponse(qu, rep.reponses[qu.id]) : ''; }));
          })));
        };
        $('qv-oc').onclick = function () { q(sb.from('questionnaires').update({ ouvert: !x.ouvert }).eq('id', x.id)).then(function () { x.ouvert = !x.ouvert; toast(x.ouvert ? 'Questionnaire rouvert' : 'Questionnaire fermé'); suivi(x); charger(); }).catch(function () { toast('Action impossible'); }); };
        $('qv-x').onclick = function () { if (confirm('Supprimer ce questionnaire et ses ' + REP.length + ' réponse(s) ?')) q(sb.from('questionnaires').delete().eq('id', x.id)).then(function () { toast('Questionnaire supprimé'); fermer(); charger(); }).catch(function () { toast('Suppression impossible'); }); };
        $('qv-rel').onclick = function () {
          var premier = !faits.length;
          var limite = x.date_limite ? ' avant le ' + fmtJ(new Date(x.date_limite + 'T12:00:00')) : '';
          panneau(premier ? 'Envoyer le questionnaire' : 'Relancer', '<div class="stack"><span class="mut xs">Le message part seulement aux personnes concernées (ou à leur famille) qui n\'ont pas encore répondu, avec un bouton qui ouvre le questionnaire.</span>' +
            '<label class="l">Objet<input class="f" id="qr-t" maxlength="120" value="' + esc((premier ? '' : 'Rappel · ') + x.titre) + '"></label>' +
            '<label class="l">Message<textarea class="f" id="qr-x" rows="5" maxlength="4000">' + esc(premier ? 'Bonjour,\n\nMerci de répondre au questionnaire « ' + x.titre + ' »' + limite + '. Ça prend 1 minute, directement dans l\'appli.\n\nVAMOS HR !' : 'Bonjour,\n\nPetit rappel : on attend encore ta réponse au questionnaire « ' + x.titre + ' »' + limite + '. Ça prend 1 minute.\n\nMerci !') + '</textarea></label>' +
            '<button class="btn" id="qr-ok">Envoyer à ' + manquants.filter(function (p) { return p.a_compte; }).length + ' famille(s)</button></div>', function () {
            $('qr-ok').onclick = function () {
              var t = $('qr-t').value.trim(), tx = $('qr-x').value.trim(); if (!t || !tx) return toast('Écris un objet et un message');
              $('qr-ok').disabled = true;
              q(sb.rpc('envoyer_message', { p_titre: t, p_texte: tx, p_cible: 'questionnaire', p_questionnaire: x.id, p_lien: '#/questionnaire/' + x.id, p_expediteur: 'Direction sportive' })).then(function (res) {
                return sb.functions.invoke('notifier', { body: { mode: 'message', message_id: res.id } }).then(function () { return res; }, function () { return res; });
              }).then(function (res) { toast('Message envoyé à ' + res.destinataires + ' compte' + (res.destinataires > 1 ? 's' : '')); suivi(x); })
                .catch(function (e) { $('qr-ok').disabled = false; toast(e && e.message ? 'Message non envoyé : ' + e.message : 'Message non envoyé'); });
            };
          });
        };
      }).catch(function () { $('qv').innerHTML = '<div class="card empty">Impossible de charger les réponses.</div>'; });
    });
  };
  $('qs-new').onclick = function () { form(null); };
  $('qs-ng').onclick = function () { form({ titre: MODELE_NG.titre, intro: MODELE_NG.intro, cible: 'nextgen', ouvert: true, modifiable: true }, MODELE_NG.questions.map(function (qu) { return { libelle: qu.libelle, type: qu.type, obligatoire: qu.obligatoire, options: qu.type === 'taille' ? TAILLES_Q.slice() : [] }; })); };
  chargerGroupes().then(charger);
}

// ---------- Équipe du club : l'organigramme. Les fonctions donnent les accès, rattachés à la personne (pas à une adresse)
var FONCTIONS = [
  ['direction', 'Direction sportive', 'Tout l\'espace gestion.'],
  ['coach', 'Coach', 'Ses cours dans son agenda, ses groupes, les notes, les missions, écrire à ses groupes.'],
  ['cordeur', 'Cordeur', 'L\'atelier cordage.'],
  ['accueil', 'Accueil', 'Club house, inscriptions, cordage, boutique, messages, annonces.'],
  ['president', 'Président·e', 'Accès bureau (adhérents, actus, événements, boutique…) et accès du rôle Président, réglés dans Rôles et accès.'],
  ['vice_president', 'Vice-président·e', 'Accès bureau.'],
  ['tresorier', 'Trésorier·e', 'Accès bureau.'],
  ['secretaire', 'Secrétaire', 'Accès bureau.'],
  ['bureau', 'Membre du bureau', 'Accès bureau.']
];
var NOM_FCT = {}; FONCTIONS.forEach(function (f) { NOM_FCT[f[0]] = f[1]; });
function vueEquipe(m) {
  m.innerHTML = entete('Équipe du club', 'L\'organigramme du club. Chaque fonction donne automatiquement les bons accès dans l\'appli, à la personne et non à une adresse mail : dès que son compte est relié à sa fiche (même avec une adresse perso), elle retrouve ses accès et ses cours.', '<button class="btn" id="eq-new">Ajouter un membre</button>') + '<div id="eq-l"><div class="skel"></div></div>';
  var EQ = [], CPT = [], CR = [];
  var JRS = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  var coursDe = function (nc) {
    if (!nc) return [];
    var n = norm(nc).trim();
    return CR.filter(function (c) { return String(c.encadrant || '').split(/\s*(?:,|\bet\b|&|\+|\/)\s*/i).some(function (x) { return norm(x).trim() === n; }); });
  };
  var comptesDe = function (e) { return CPT.filter(function (c) { return (e.personne_id && c.personne_id === e.personne_id) || c.user_id === e.user_id; }); };
  var form = function (e) {
    var nouveau = !e; e = e || { fonctions: [], actif: true };
    var fiche = e.personne_id ? A.pers.filter(function (p) { return p.id === e.personne_id; })[0] : null;
    panneau(nouveau ? 'Ajouter un membre' : e.prenom + ' ' + (e.nom || ''), '<div class="stack">' +
      '<div class="l">Fiche ADOC<div id="eq-fiche" class="small" style="margin:6px 0">' + (fiche ? '<b>' + esc(fiche.prenom + ' ' + fiche.nom) + '</b>' : '<span class="mut">Aucune fiche : cherche la personne, ou écris son nom ci-dessous</span>') + '</div>' + CHERCHEUR + '</div>' +
      '<div class="row2"><label class="l">Prénom<input class="f" id="eq-p" value="' + esc(e.prenom) + '"></label><label class="l">Nom<input class="f" id="eq-n" value="' + esc(e.nom) + '"></label></div>' +
      '<div class="sect">Fonctions</div>' + FONCTIONS.map(function (f) { return '<label class="c" style="align-items:flex-start"><input type="checkbox" name="eqf" value="' + f[0] + '"' + (e.fonctions.indexOf(f[0]) >= 0 ? ' checked' : '') + '><span><b>' + f[1] + '</b><br><span class="mut xs">' + f[2] + '</span></span></label>'; }).join('') +
      '<label class="l" id="eq-ncl">Prénom écrit dans les horaires des cours<input class="f" id="eq-nc" value="' + esc(e.nom_coach || e.prenom) + '" placeholder="Ex. David"><span class="mut xs" style="font-weight:400">Ses cours sont retrouvés grâce à ce prénom (colonne « encadrant » des créneaux).</span></label>' +
      '<label class="c"><input type="checkbox" id="eq-a"' + (e.actif ? ' checked' : '') + '>Actif (décoche pour retirer les accès sans effacer la fiche)</label>' +
      '<div class="chips"><button class="btn" id="eq-ok">Enregistrer</button>' + (nouveau ? '' : '<button class="btn ko" id="eq-x">Retirer de l\'équipe</button>') + '</div></div>', function (r) {
      chercheurPers(r, function (p) { fiche = p; $('eq-fiche').innerHTML = '<b>' + esc(p.prenom + ' ' + p.nom) + '</b>'; $('eq-p').value = p.prenom; $('eq-n').value = p.nom; if (!$('eq-nc').value) $('eq-nc').value = p.prenom; });
      var maj = function () { $('eq-ncl').style.display = lus(r, 'eqf').indexOf('coach') >= 0 ? '' : 'none'; };
      all('input[name="eqf"]', r).forEach(function (i) { i.onchange = maj; }); maj();
      if ($('eq-x')) $('eq-x').onclick = function () { if (confirm('Retirer ' + e.prenom + ' de l\'équipe ? Ses accès liés à ses fonctions seront retirés.')) q(sb.from('equipe').delete().eq('id', e.id)).then(function () { toast('Retiré de l\'équipe'); fermer(); charger(); }); };
      $('eq-ok').onclick = function () {
        var pr = $('eq-p').value.trim(); if (!pr) return toast('Indique au moins le prénom');
        var fs = lus(r, 'eqf'); if (!fs.length) return toast('Coche au moins une fonction');
        var row = { personne_id: fiche ? fiche.id : null, prenom: pr, nom: $('eq-n').value.trim().toUpperCase() || null, fonctions: fs, nom_coach: fs.indexOf('coach') >= 0 ? ($('eq-nc').value.trim() || pr) : null, actif: $('eq-a').checked };
        (nouveau ? q(sb.from('equipe').insert(row)) : q(sb.from('equipe').update(row).eq('id', e.id))).then(function () { toast('Enregistré'); fermer(); charger(); })
          .catch(function (err) { toast(String(err && err.message || '').indexOf('duplicate') >= 0 ? 'Cette personne est déjà dans l\'équipe' : 'Enregistrement impossible'); });
      };
    });
  };
  var relierCompte = function (e) {
    var libres = CPT.filter(function (c) { return !c.personne_id || c.personne_id !== e.personne_id; });
    panneau('Relier un compte à ' + e.prenom, '<div class="stack"><span class="mut small">Choisis le compte avec lequel ' + esc(e.prenom) + ' s\'est connecté. ' + (e.personne_id ? 'Le compte sera relié à sa fiche ADOC : il verra sa fiche, ses cours et ses accès.' : 'Il récupérera ses accès.') + '</span>' +
      '<input class="f" id="rc-q" placeholder="Chercher une adresse ou un nom…"><div id="rc-l" class="stack" style="gap:6px"></div></div>', function () {
      var aff = function () {
        var t = norm($('rc-q').value).trim();
        $('rc-l').innerHTML = libres.filter(function (c) { return !t || norm(c.email + ' ' + (c.prenom || '') + ' ' + (c.nom || '')).indexOf(t) >= 0; }).slice(0, 30).map(function (c) {
          return '<button class="btn line" data-rcu="' + c.user_id + '" style="justify-content:flex-start;text-align:left"><span><b>' + esc(c.email) + '</b>' + (c.prenom ? '<br><span class="xs mut">nom indiqué : ' + esc(c.prenom + ' ' + c.nom) + '</span>' : '') + '</span></button>';
        }).join('') || '<span class="mut small">Aucun compte trouvé. La personne doit d\'abord se connecter une fois à l\'appli.</span>';
        all('[data-rcu]').forEach(function (b) { b.onclick = function () {
          var act = e.personne_id ? q(sb.rpc('compte_definir', { p_user: b.dataset.rcu, p_foyer: null, p_personne: e.personne_id })) : q(sb.from('equipe').update({ user_id: b.dataset.rcu }).eq('id', e.id));
          act.then(function () { toast('Compte relié'); fermer(); charger(); }).catch(function () { toast('Action impossible'); });
        }; });
      };
      $('rc-q').oninput = aff; aff();
    });
  };
  var charger = function () {
    Promise.all([q(sb.from('equipe').select('*').order('ordre').order('prenom')), q(sb.rpc('comptes_liste')), q(sb.from('creneaux').select('jour_semaine, heure_debut, heure_fin, encadrant, groupes(nom)').order('jour_semaine').order('heure_debut')), chargerPers()]).then(function (r) {
      EQ = r[0] || []; CPT = r[1] || []; CR = r[2] || [];
      var cat = function (e) { var f = e.fonctions; return f.indexOf('direction') >= 0 ? 0 : f.some(function (x) { return ['president', 'vice_president', 'tresorier', 'secretaire', 'bureau'].indexOf(x) >= 0; }) ? 1 : f.indexOf('coach') >= 0 ? 2 : 3; };
      var titres = ['Direction', 'Bureau', 'Coachs', 'Accueil et atelier'];
      var h = [0, 1, 2, 3].map(function (k) {
        var l = EQ.filter(function (e) { return cat(e) === k; }); if (!l.length) return '';
        return '<div class="sect">' + titres[k] + '</div><div class="pgrid">' + l.map(function (e) {
          var cs = comptesDe(e), cours = e.fonctions.indexOf('coach') >= 0 ? coursDe(e.nom_coach || e.prenom) : [];
          return '<div class="pcard" style="min-height:0;gap:8px' + (e.actif ? '' : ';opacity:.55') + '"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:17px">' + esc(e.prenom + ' ' + (e.nom || '')) + '</b><button class="btn sm line" data-eqe="' + e.id + '">Modifier</button></div>' +
            '<div class="chips" style="gap:4px">' + e.fonctions.map(function (f) { return '<span class="badge">' + NOM_FCT[f] + '</span>'; }).join('') + (e.actif ? '' : '<span class="badge b-ko">Inactif</span>') + '</div>' +
            (e.personne_id ? '' : '<span class="xs" style="color:var(--warn)">Pas de fiche ADOC reliée</span>') +
            (cours.length ? '<details><summary class="xs" style="cursor:pointer">' + cours.length + ' cours (« ' + esc(e.nom_coach) + ' » dans les horaires) ▾</summary><div class="xs mut" style="margin-top:4px;line-height:1.6">' + cours.map(function (c) { return JRS[c.jour_semaine] + ' ' + c.heure_debut.slice(0, 5).replace(':', 'h') + ' · ' + esc(String(c.groupes ? c.groupes.nom : '').replace(/^.*?·\s*/, '')); }).join('<br>') + '</div></details>' : e.fonctions.indexOf('coach') >= 0 ? '<span class="xs mut">Aucun cours trouvé pour « ' + esc(e.nom_coach || e.prenom) + ' » dans les horaires</span>' : '') +
            (cs.length ? cs.map(function (c) { return '<span class="xs" style="color:var(--ok)">✓ Compte : ' + esc(c.email) + '</span>'; }).join('') : '<span class="xs mut">Pas encore connecté à l\'appli</span>') +
            '<button class="btn sm ' + (cs.length ? 'ghost' : 'line') + '" data-eqc="' + e.id + '" style="align-self:flex-start">' + (cs.length ? 'Relier un autre compte' : 'Relier son compte') + '</button></div>';
        }).join('') + '</div>';
      }).join('');
      $('eq-l').innerHTML = (h || '<div class="card empty">Aucun membre pour le moment.</div>') + '<p class="mut xs" style="margin-top:16px">Les accès particuliers (coach d\'un groupe CLOC\'ARENA précis, responsable d\'une animation) se règlent dans « Accès particuliers ».</p>';
      all('[data-eqe]').forEach(function (b) { b.onclick = function () { form(EQ.filter(function (e) { return e.id === b.dataset.eqe; })[0]); }; });
      all('[data-eqc]').forEach(function (b) { b.onclick = function () { relierCompte(EQ.filter(function (e) { return e.id === b.dataset.eqc; })[0]); }; });
    }).catch(function () { $('eq-l').innerHTML = '<div class="card empty">Impossible de charger l\'équipe.</div>'; });
  };
  $('eq-new').onclick = function () { chargerPers().then(function () { form(null); }); };
  charger();
}

// ---------- Rôles et accès : par rôle, puis personne par personne (la base applique la même règle) ----------
var DROITS_ROLES = [['president', 'Président'], ['bureau', 'Bureau'], ['accueil', 'Accueil'], ['enseignant', 'Coachs'], ['cordeur', 'Cordeur'], ['coach', 'Coach d\'un groupe'], ['responsable', 'Responsable']];
var DROITS_APPLI = [['ecrire_groupes', 'Écrire à n\'importe quel groupe (appli)', 'Les coachs écrivent toujours à leurs propres groupes.'], ['prive', 'Démarrer un message privé (bouton + dans Messages)', 'Les adhérents peuvent toujours répondre.']];
// sous « Boutique et ardoise » : qui fait quoi sur les commandes
var DROITS_CMD = [['cmd_encaisser', 'Commandes : noter un paiement au club', 'Avec l\'accès « Boutique et ardoise ».'], ['cmd_preparer', 'Commandes : imprimer, mot du coach, annuler', 'Avec l\'accès « Boutique et ardoise ».'], ['cmd_remettre', 'Commandes : remettre à la famille', 'Avec l\'accès « Boutique et ardoise ».']];
// sous « Mise à jour ADOC » : qui voit chaque groupe d'infos ADOC dans les fiches, et qui peut les corriger (jamais les familles)
var DROITS_ADOC = [['adoc_identite', 'Infos ADOC : voir l\'identité', 'Nationalité, représentant légal, âge…'], ['adoc_telephones', 'Infos ADOC : voir téléphones et mails', ''], ['adoc_coordonnees', 'Infos ADOC : voir l\'adresse', ''],
  ['adoc_licence', 'Infos ADOC : voir la licence', 'Classements, échelon, ancienneté, réductions accordées…'], ['adoc_offres', 'Infos ADOC : voir les offres', 'Adhésion, formules de cours.'], ['adoc_divers', 'Infos ADOC : voir divers', 'Solde, échéances, badge, réservations, commentaire, saisies libres, compte Ten\'Up.'],
  ['adoc_modifier', 'Infos ADOC : modifier', 'Seulement les infos que la personne voit.']];
// sous « Interclubs » : voir sans gérer (la gestion donne déjà la vue complète)
var DROITS_IC = [['interclubs_voir', 'Interclubs : voir toutes les équipes, sans modifier', 'Dispos, compos en préparation, covoiturage, feuilles de match. Pas les discussions.']];
var DROITS_FIXES = ['droits', 'acces', 'equipe', 'reglages', 'historique', 'retours'];
var DR = { onglet: 'roles', qui: null };
function vueDroits(m) {
  m.innerHTML = entete('Rôles et accès', 'Qui voit quoi dans la gestion, et qui peut écrire aux familles. Règle d\'abord par rôle, puis ajuste personne par personne (ex. un membre du bureau chargé de la communication). La direction a toujours tout.') +
    '<div class="chips" style="margin-bottom:14px"><button class="chip' + (DR.onglet === 'roles' ? ' on' : '') + '" data-dro="roles">Par rôle</button><button class="chip' + (DR.onglet === 'perso' ? ' on' : '') + '" data-dro="perso">Par personne</button>' + (window.IC_OUTILS ? '<button class="chip' + (DR.onglet === 'cap' ? ' on' : '') + '" data-dro="cap">Capitaines d\'interclubs</button>' : '') + '</div><div id="dr-l"><div class="skel"></div></div>';
  all('[data-dro]').forEach(function (b) { b.onclick = function () { DR.onglet = b.dataset.dro; vueDroits(m); }; });
  if (DR.onglet === 'cap') return droitsCapitaines($('dr-l'));
  var lignes = []; MODULES.forEach(function (x) { lignes.push([x[0], x[1], '']); if (x[0] === 'boutique') lignes = lignes.concat(DROITS_CMD); if (x[0] === 'adoc') lignes = lignes.concat(DROITS_ADOC); if (x[0] === 'interclubs') lignes = lignes.concat(DROITS_IC); }); lignes = lignes.concat(DROITS_APPLI);
  Promise.all([q(sb.from('acces_roles').select('role, module')), q(sb.rpc('equipe_acces')), q(sb.from('reglages_publics').select('valeur').eq('cle', 'prive_tous')).catch(function () { return []; })]).then(function (r) {
    var R = r[0] || [], E = r[1] || [], tous = !!(r[2] && r[2][0] && r[2][0].valeur === true);
    var aRole = function (role, mod) { return R.some(function (x) { return x.role === role && x.module === mod; }); };
    var box = $('dr-l');
    if (DR.onglet === 'roles') {
      box.innerHTML = '<div class="tw"><table class="t"><thead><tr><th>Module</th><th>Direction</th>' + DROITS_ROLES.map(function (x) { return '<th>' + esc(x[1]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        lignes.map(function (l, i) {
          var fixe = DROITS_FIXES.indexOf(l[0]) >= 0, sep = l[0] === DROITS_APPLI[0][0] ? ' style="border-top:2px solid var(--bd)"' : '';
          return '<tr' + sep + '><td><b class="small">' + esc(l[1]) + '</b>' + (l[2] ? '<div class="xs mut">' + esc(l[2]) + '</div>' : '') + (fixe ? '<div class="xs mut">Réservé à la direction</div>' : '') + '</td><td class="small mut">toujours</td>' +
            DROITS_ROLES.map(function (x) { return '<td>' + (fixe ? '<span class="mut">—</span>' : '<input type="checkbox" style="width:18px;height:18px;accent-color:var(--ac)" data-drr="' + x[0] + '|' + l[0] + '"' + (aRole(x[0], l[0]) ? ' checked' : '') + ' aria-label="' + esc(x[1] + ' : ' + l[1]) + '">') + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div><p class="mut xs">Chaque case s\'enregistre tout de suite. Une personne qui a plusieurs rôles cumule leurs accès, sauf réglage contraire dans « Par personne ».</p>' +
        '<div class="card stack" style="gap:6px;margin-top:14px"><label class="small" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="dr-ptous" style="width:18px;height:18px;accent-color:var(--ac)"' + (tous ? ' checked' : '') + '> <b>Messages privés ouverts à tous les adhérents</b></label>' +
        '<span class="xs mut">Cochée : chaque adhérent qui a un compte voit le bouton « Nouveau message » et peut écrire à n\'importe qui du club. Pour un jeune, le message arrive aussi à ses parents (sauf s\'ils se sont désabonnés). Décochée : seuls les rôles cochés ci-dessus. « Jamais » dans « Par personne » l\'emporte toujours.</span></div>';
      $('dr-ptous').onchange = function () {
        var c = this;
        q(sb.from('reglages_publics').upsert({ cle: 'prive_tous', valeur: c.checked, maj_le: new Date().toISOString() })).then(function () { toast(c.checked ? 'Messages privés ouverts à tous' : 'Messages privés réservés aux rôles cochés'); }).catch(function () { c.checked = !c.checked; toast('Enregistrement impossible'); });
      };
      all('[data-drr]').forEach(function (c) {
        c.onchange = function () {
          var v = c.dataset.drr.split('|'), op = c.checked ? sb.from('acces_roles').insert({ role: v[0], module: v[1] }) : sb.from('acces_roles').delete().eq('role', v[0]).eq('module', v[1]);
          q(op).then(function () { toast('Accès enregistré'); }).catch(function () { c.checked = !c.checked; toast('Enregistrement impossible'); });
        };
      });
      return;
    }
    // Par personne
    var NOMS = {}; DROITS_ROLES.forEach(function (x) { NOMS[x[0]] = x[1]; }); NOMS.direction = 'Direction';
    if (!DR.qui && E.length) DR.qui = E[0].user_id;
    var p = E.filter(function (x) { return x.user_id === DR.qui; })[0];
    var h = '<div class="card stack" style="gap:8px;margin-bottom:14px"><label class="l">Personne<select class="f" id="dr-qui">' + E.map(function (x) { return '<option value="' + x.user_id + '"' + (x.user_id === DR.qui ? ' selected' : '') + '>' + esc(x.nom) + ' · ' + esc(x.roles.map(function (r) { return NOMS[r] || r; }).join(', ')) + '</option>'; }).join('') + '</select></label></div>';
    if (!p) { box.innerHTML = h + '<div class="card empty">Personne dans l\'équipe pour le moment. Ajoute des rôles dans « Équipe du club ».</div>'; }
    else if (p.roles.indexOf('direction') >= 0) { box.innerHTML = h + '<div class="card empty">Direction sportive : accès à tout, non modifiable.</div>'; }
    else {
      var parRole = function (mod) { return p.roles.some(function (r) { return aRole(r, mod); }); };
      h += '<div class="tw"><table class="t"><thead><tr><th>Module</th><th>Selon son rôle</th><th>Réglage pour ' + esc(p.nom) + '</th><th>Résultat</th></tr></thead><tbody>' +
        lignes.filter(function (l) { return DROITS_FIXES.indexOf(l[0]) < 0; }).map(function (l) {
          var perso = Object.prototype.hasOwnProperty.call(p.perso || {}, l[0]) ? p.perso[l[0]] : null, rr = parRole(l[0]), res = perso === null ? rr : perso;
          return '<tr><td><b class="small">' + esc(l[1]) + '</b></td><td class="small">' + (rr ? '✓ oui' : '<span class="mut">non</span>') + '</td>' +
            '<td><select class="f" style="min-width:150px" data-drp="' + l[0] + '"><option value=""' + (perso === null ? ' selected' : '') + '>Selon son rôle</option><option value="1"' + (perso === true ? ' selected' : '') + '>Toujours</option><option value="0"' + (perso === false ? ' selected' : '') + '>Jamais</option></select></td>' +
            '<td>' + (res ? '<span class="badge b-ok">Oui</span>' : '<span class="badge">Non</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div><p class="mut xs">« Toujours » ou « Jamais » l\'emporte sur ses rôles, pour cette personne seulement.</p>';
      box.innerHTML = h;
      all('[data-drp]').forEach(function (sel) {
        sel.onchange = function () {
          var mod = sel.dataset.drp, v = sel.value;
          var op = v === '' ? sb.from('acces_personnes').delete().eq('user_id', p.user_id).eq('module', mod) : sb.from('acces_personnes').upsert({ user_id: p.user_id, module: mod, autorise: v === '1', maj_le: new Date().toISOString() });
          q(op).then(function () { if (v === '') delete p.perso[mod]; else p.perso[mod] = v === '1'; toast('Accès de ' + p.nom + ' enregistré'); vueDroits(m); }).catch(function () { toast('Enregistrement impossible'); });
        };
      });
    }
    if ($('dr-qui')) $('dr-qui').onchange = function () { DR.qui = this.value; vueDroits(m); };
  }).catch(function () { $('dr-l').innerHTML = '<div class="card empty">Impossible de charger les accès (la mise à jour de la base n\'est peut-être pas encore faite).</div>'; });
}
// Capitaines d'interclubs : ce que le club leur permet, sur leur équipe seulement (réglage « interclubs », le même que dans Interclubs › Réglages)
function droitsCapitaines(box) {
  var O = window.IC_OUTILS, lire = function () { return q(sb.from('reglages_publics').select('valeur').eq('cle', 'interclubs').maybeSingle()).then(function (r) { return (r && r.valeur) || {}; }); };
  lire().then(function (R) {
    box.innerHTML = '<div class="card stack" style="gap:12px"><span class="small">Coche ce que les capitaines et capitaines adjoints peuvent faire, <b>seulement sur leur équipe</b>. La direction peut toujours tout faire. Les capitaines se nomment dans Compétitions › Interclubs.</span>' +
      O.DROITS_CAP.map(function (d) {
        return '<label class="small" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" style="width:18px;height:18px;flex:none;margin-top:1px;accent-color:var(--ac)" data-drc="' + d[0] + '"' + (O.droitCap(R, d[0]) ? ' checked' : '') + '><span><b>' + esc(d[1]) + '</b>' + (d[2] ? '<br><span class="xs mut">' + esc(d[2]) + '</span>' : '') + '</span></label>';
      }).join('') + '</div><p class="mut xs">Chaque case s\'enregistre tout de suite.</p>';
    all('[data-drc]', box).forEach(function (c) {
      c.onchange = function () {
        lire().then(function (v) { v = Object.assign({}, v); v[c.dataset.drc] = c.checked; return q(sb.from('reglages_publics').upsert({ cle: 'interclubs', valeur: v, maj_le: new Date().toISOString() })); })
          .then(function () { toast('Droit des capitaines enregistré'); }).catch(function () { c.checked = !c.checked; toast('Enregistrement impossible'); });
      };
    });
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger les droits des capitaines.</div>'; });
}
function vueAcces(m) {
  var ROLES_AC = [['direction', 'Direction sportive (tout)'], ['bureau', 'Bureau / président (adhérents, actus, événements, annonces)'], ['accueil', 'Accueil (club house, annonces, cordage, inscriptions, actus)'], ['cordeur', 'Cordeur'], ['enseignant', 'Coach des cours (ses cours dans son agenda, ses groupes, notes, missions)'], ['coach', 'Coach d\'un groupe CLOC\'ARENA ou d\'une animation (saisit les scores, voit les joueurs du groupe)'], ['responsable', 'Responsable d\'un groupe (même chose, sans être coach)']];
  m.innerHTML = entete('Accès particuliers', 'Qui peut faire quoi. Une même personne peut cumuler plusieurs rôles et plusieurs groupes. Elle doit s\'être connectée une fois à l\'appli avant de recevoir un rôle.') +
    '<div class="two"><div id="ac-l"><div class="skel"></div></div><div class="card stack"><b>Donner des rôles</b><label class="l">Adresse mail<input class="f" id="ac-m" type="email"></label>' +
    '<div class="l">Rôles (plusieurs possibles)<div class="stack" style="gap:6px;margin-top:6px">' + ROLES_AC.map(function (r) { return '<label class="small" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-acrole="' + r[0] + '"> ' + r[1] + '</label>'; }).join('') + '</div></div>' +
    '<div class="l" id="ac-gl" hidden>Groupes concernés (plusieurs possibles)<input class="f" id="ac-gq" placeholder="Filtrer les groupes…" style="margin-top:6px"><div id="ac-g" class="stack" style="gap:4px;max-height:220px;overflow:auto;margin-top:6px;padding:6px;border:1px solid var(--line);border-radius:10px"></div></div>' +
    '<label class="l" id="ac-nl" hidden>Prénom de coach, tel qu\'il apparaît dans les créneaux<input class="f" id="ac-n" placeholder="Ex. Florian"></label>' +
    '<button class="btn" id="ac-ok">Ajouter</button>' +
    '<div class="sect">Ce que voit chaque rôle</div><div class="small list">' + ['direction', 'bureau', 'accueil', 'cordeur'].map(function (r) { return '<div class="it"><b>' + NOM_ROLE[r] + '</b><span class="mut xs" style="text-align:right">' + MODULES.filter(function (x) { return x[2].indexOf(r) >= 0; }).map(function (x) { return x[1]; }).join(', ') + '</span></div>'; }).join('') + '</div></div></div>';
  var charger = function () {
    q(sb.rpc('roles_liste')).then(function (l) {
      var par = {}, ordre = [];
      l.forEach(function (r) { if (!par[r.email]) { par[r.email] = []; ordre.push(r.email); } par[r.email].push(r); });
      $('ac-l').innerHTML = ordre.length ? '<div class="stack">' + ordre.map(function (mail) {
        var nc = par[mail][0].nom_coach;
        return '<div class="card stack" style="gap:8px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b class="small" style="word-break:break-all">' + esc(mail) + (nc ? ' <span class="badge b-ok">Coach : ' + esc(nc) + '</span>' : '') + '</b><button class="btn sm line" data-acplus="' + esc(mail) + '">+ rôle</button></div><div class="chips" style="flex-wrap:wrap">' +
          (function () {
            var puce = function (r, txt) { return '<span class="chip" style="display:inline-flex;gap:6px;align-items:center">' + esc(txt) + '<button title="Retirer" data-acr="' + r.id + '" style="border:0;background:none;cursor:pointer;color:var(--ko);font-weight:700;padding:0 2px">×</button></span>'; };
            var glob = par[mail].filter(function (r) { return !r.groupe; }), pg = {};
            par[mail].filter(function (r) { return r.groupe; }).forEach(function (r) { (pg[r.role] = pg[r.role] || []).push(r); });
            return glob.map(function (r) { return puce(r, NOM_ROLE[r.role] || r.role); }).join('') + '</div>' +
              Object.keys(pg).map(function (role) {
                var l = pg[role].sort(function (a, b) { return a.groupe.localeCompare(b.groupe, 'fr'); });
                return '<details class="acgrp"><summary><span>' + esc(NOM_ROLE[role] || role) + '</span><span class="badge">' + l.length + ' groupe' + (l.length > 1 ? 's' : '') + '</span><span class="mut xs" style="margin-left:auto">voir / retirer ▾</span></summary><div class="chips" style="flex-wrap:wrap;margin-top:8px">' +
                  l.map(function (r) { return puce(r, r.groupe); }).join('') + '</div></details>';
              }).join('') + '<div>';
          })() + '</div></div>';
      }).join('') + '</div>' : '<div class="card empty">Aucun rôle pour le moment.</div>';
      all('[data-acr]').forEach(function (b) { b.onclick = function () { if (confirm('Retirer ce rôle ?')) q(sb.rpc('role_retirer', { r: b.dataset.acr })).then(function () { toast('Rôle retiré'); charger(); }).catch(function (e) { toast(String(e.message || 'Action impossible').indexOf('direction') >= 0 ? 'Il faut garder au moins une personne à la direction' : 'Action impossible'); }); }; });
      all('[data-acplus]').forEach(function (b) { b.onclick = function () { $('ac-m').value = b.dataset.acplus; $('ac-m').focus(); }; });
      A.coachs = []; l.forEach(function (r) { if (r.nom_coach && A.coachs.indexOf(r.nom_coach) < 0) A.coachs.push(r.nom_coach); });
    }).catch(function () { $('ac-l').innerHTML = '<div class="card empty">Impossible de charger les rôles.</div>'; });
  };
  chargerGroupes().then(function () {
    $('ac-g').innerHTML = A.groupes.map(function (g) { return '<label class="small" data-gnom="' + esc(String(g.nom).toLowerCase()) + '" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-acg="' + g.id + '"> ' + esc(g.nom) + '</label>'; }).join('');
  });
  $('ac-gq').oninput = function () { var v = this.value.toLowerCase(); all('[data-gnom]').forEach(function (x) { x.hidden = v && x.dataset.gnom.indexOf(v) < 0; }); };
  all('[data-acrole]').forEach(function (c) { c.onchange = function () {
    $('ac-gl').hidden = !all('[data-acrole]').some(function (x) { return x.checked && ['coach', 'responsable'].indexOf(x.dataset.acrole) >= 0; });
    $('ac-nl').hidden = !all('[data-acrole]').some(function (x) { return x.checked && x.dataset.acrole === 'enseignant'; });
  }; });
  $('ac-ok').onclick = function () {
    var mail = $('ac-m').value.trim();
    var roles = all('[data-acrole]').filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.acrole; });
    var grs = all('[data-acg]').filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.acg; });
    if (!mail) return toast('Indique une adresse');
    if (!roles.length) return toast('Coche au moins un rôle');
    var parGroupe = roles.filter(function (r) { return ['coach', 'responsable'].indexOf(r) >= 0; });
    if (parGroupe.length && !grs.length) return toast('Coche au moins un groupe pour le rôle coach ou responsable');
    var appels = [];
    roles.forEach(function (r) {
      if (parGroupe.indexOf(r) >= 0) grs.forEach(function (g) { appels.push({ mail: mail, le_role: r, groupe: g }); });
      else appels.push({ mail: mail, le_role: r, groupe: null });
    });
    $('ac-ok').disabled = true;
    var nomC = $('ac-n').value.trim();
    if (roles.indexOf('enseignant') >= 0 && !nomC) return toast('Indique le prénom de coach');
    Promise.all(appels.map(function (a) { return q(sb.rpc('role_ajouter', a)); }).concat(nomC ? [q(sb.rpc('compte_nom_coach_mail', { mail: mail, nom: nomC }))] : [])).then(function (rs) {
      if (rs.indexOf('inconnu') >= 0) toast('Cette personne doit d\'abord se connecter une fois à l\'appli');
      else { toast(appels.length > 1 ? appels.length + ' rôles ajoutés' : 'Rôle ajouté'); all('[data-acrole],[data-acg]').forEach(function (x) { x.checked = false; }); $('ac-gl').hidden = true; $('ac-nl').hidden = true; $('ac-n').value = ''; charger(); }
    }).catch(function () { toast('Action impossible'); }).then(function () { $('ac-ok').disabled = false; });
  };
  charger();
}

// ---------- Connexion ----------
function pageConnexion(msg) {
  var etape = 1, mail = '';
  var dessiner = function (info, err) {
    $('root').innerHTML = '<div class="login"><div style="text-align:center;margin-bottom:18px"><img src="../logo.png" alt="" style="width:64px;height:64px;border-radius:50%;background:#fff"><h1 style="font-family:var(--disp);font-size:32px;margin-top:8px">Espace gestion</h1><p class="mut">CLOCA Tennis · réservé à l\'équipe du club</p></div>' +
      '<div class="card stack">' + (msg ? '<p class="small" style="margin:0;color:var(--ko)">' + esc(msg) + '</p>' : '') +
      (etape === 1 ? '<label class="l">Adresse mail<input class="f" id="lg-m" type="email" autocomplete="email" value="' + esc(mail) + '"></label><button class="btn" id="lg-s">Recevoir mon code</button>'
        : '<label class="l">Code reçu par mail<input class="f" id="lg-c" inputmode="numeric" autocomplete="one-time-code"></label><button class="btn" id="lg-o">Me connecter</button><button class="btn line" id="lg-b">Changer d\'adresse</button>') +
      '<p class="small" style="margin:0;color:' + (err ? 'var(--ko)' : 'var(--mut)') + '">' + esc(info || '') + '</p></div><p class="mut xs" style="text-align:center"><a href="../">Retour à l\'appli</a></p></div>';
    if ($('lg-s')) $('lg-s').onclick = function () {
      mail = $('lg-m').value.trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return dessiner('Vérifie ton adresse mail.', true);
      $('lg-s').disabled = true;
      sb.auth.signInWithOtp({ email: mail, options: { emailRedirectTo: location.origin + location.pathname } }).then(function (r) {
        if (r.error) return dessiner(r.error.status === 429 ? 'Trop de demandes : attends quelques minutes.' : 'L\'envoi a échoué.', true);
        etape = 2; msg = ''; dessiner('Un code vient de partir vers ' + mail + '.');
      });
    };
    if ($('lg-o')) $('lg-o').onclick = function () {
      var c = ($('lg-c').value || '').replace(/\s/g, ''); if (!/^\d{6,10}$/.test(c)) return dessiner('Le code contient uniquement des chiffres.', true);
      sb.auth.verifyOtp({ email: mail, token: c, type: 'email' }).then(function (r) { if (r.error) dessiner('Code incorrect ou expiré.', true); });
    };
    if ($('lg-b')) $('lg-b').onclick = function () { etape = 1; dessiner(); };
  };
  dessiner();
}

// ---------- Routeur ----------
// ---------- Messagerie : messages aux familles, aux groupes, aux inscrits d'une séance, aux coachs
var MSF = { vue: 'envoyes' };
var CIBLES_MSG = { tous: 'Tout le club', coachs: 'Les coachs', nextgen: 'Les jeunes Next Gen', groupes: 'Des groupes', evenement: 'Une séance ou un événement' };
var SOURCES_MSG = { direct: 'Message', actu: 'Actu', seance: 'Séance' };
function vueMessages(m) {
  m.innerHTML = entete('Messagerie', 'Les messages arrivent dans la boîte « Messages » de l\'appli des personnes concernées, avec une notification. Ils vont sur le compte de la famille : jamais de message privé à un enfant. Pour chaque message, tu choisis comment les gens répondent : en privé dans l\'appli, par mail ou pas de réponse.', '<button class="btn" id="ms-new">Nouveau message</button>') +
    '<div class="toolbar"><div class="chips">' + [['envoyes', 'Messages envoyés'], ['programmes', 'Programmés'], ['adresses', 'Adresses de réponse']].map(function (x) { return '<button class="chip' + (MSF.vue === x[0] ? ' on' : '') + '" data-msv="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div><div id="ms-l"><div class="skel"></div></div>';
  var AD = [], EV = [];
  var nomCible = function (x) {
    if (x.cible === 'groupes') return (x.groupes || []).map(nomGroupe).join(', ');
    if (x.cible === 'evenement') { var e = EV.filter(function (y) { return y.id === x.evenement_id; })[0]; return e ? e.titre + ' (' + fmtJ(new Date(e.debut)) + ')' : 'Séance'; }
    if (x.cible === 'questionnaire') return 'Sans réponse à un questionnaire';
    return CIBLES_MSG[x.cible];
  };
  var formMsg = function () {
    var maint = new Date(); maint.setDate(maint.getDate() - 1);
    var evts = EV.filter(function (e) { return new Date(e.debut) >= maint; }).slice(0, 80);
    panneau('Nouveau message', '<div class="stack">' +
      '<label class="l">De la part de<select class="f" id="mn-de">' + ['Direction sportive', 'CLOCA Tennis', 'L\'accueil du club', 'Le bureau'].map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select></label>' +
      '<label class="l">À qui ?<select class="f" id="mn-c">' + Object.keys(CIBLES_MSG).map(function (k) { return '<option value="' + k + '">' + CIBLES_MSG[k] + '</option>'; }).join('') + '</select></label>' +
      '<div id="mn-gs" hidden>' + choixGroupes([], 'mg') + '</div>' +
      '<label class="l" id="mn-el" hidden>Séance ou événement<select class="f" id="mn-e"><option value="">Choisir…</option>' + evts.map(function (e) { return '<option value="' + e.id + '">' + esc(fmtJ(new Date(e.debut)) + ' · ' + e.titre) + '</option>'; }).join('') + '</select><span class="mut xs" style="font-weight:400">Les familles des groupes de la séance, ou seulement les inscrits si elle est sur inscription.</span></label>' +
      '<label class="l">Objet<input class="f" id="mn-t" maxlength="120" placeholder="Ex. Pas de cours samedi 14 novembre"></label>' +
      '<label class="l">Message<textarea class="f" id="mn-x" rows="6" maxlength="4000"></textarea></label>' +
      blocReponse('mn') +
      '<label class="l">Quand ?<select class="f" id="mn-q"><option value="">Tout de suite</option><option value="prog">Programmer (date et heure)</option></select></label>' +
      '<div id="mn-qd" hidden style="display:flex;gap:8px;flex-wrap:wrap"><input class="f" type="date" id="mn-qj" style="flex:1;min-width:150px"><input class="f" type="time" id="mn-qh" step="300" style="width:130px"></div>' +
      '<span class="mut xs">Chaque famille voit à qui le message s\'adresse (ex. « Pour Enora, Mila ») et reçoit une notification si elle les a activées.</span>' +
      '<button class="btn" id="mn-ok">Envoyer</button></div>', function (r) {
      lierChips(r);
      lierReponse('mn');
      $('mn-qd').hidden = true;
      $('mn-q').onchange = function () {
        var p = this.value === 'prog'; $('mn-qd').hidden = !p; $('mn-qd').style.display = p ? 'flex' : 'none';
        $('mn-ok').textContent = p ? 'Programmer l\'envoi' : 'Envoyer';
        if (p && !$('mn-qj').value) { var d = new Date(Date.now() + 864e5); $('mn-qj').value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); $('mn-qh').value = '18:00'; }
      };
      $('mn-qd').style.display = 'none';
      $('mn-c').onchange = function () { $('mn-gs').hidden = this.value !== 'groupes'; $('mn-el').hidden = this.value !== 'evenement'; };
      $('mn-ok').onclick = function () {
        var c = $('mn-c').value, gs = lus(r, 'mg'), t = $('mn-t').value.trim(), x = $('mn-x').value.trim(), rp = lireReponse('mn');
        if (c === 'groupes' && !gs.length) return toast('Choisis au moins un groupe');
        if (c === 'evenement' && !$('mn-e').value) return toast('Choisis la séance');
        if (!t || !x) return toast('Écris un objet et un message');
        if ($('mn-q').value === 'prog') {
          var quand = combine($('mn-qj').value, $('mn-qh').value);
          if (!quand || !$('mn-qh').value) return toast('Choisis la date et l\'heure d\'envoi');
          if (quand <= new Date(Date.now() + 60000)) return toast('Choisis une date et une heure à venir');
          if (c === 'tous' && !confirm('Programmer ce message à tout le club ?')) return;
          $('mn-ok').disabled = true;
          return q(sb.from('messages_programmes').insert({ envoyer_le: quand.toISOString(), titre: t, texte: x, cible: c, groupes: c === 'groupes' ? gs : null, evenement_id: c === 'evenement' ? $('mn-e').value : null,
            repondre: rp.repondre, repondre_mode: rp.repMode, repondre_user: rp.repUser, expediteur: $('mn-de').value, lien: c === 'evenement' ? '#/evenement/' + $('mn-e').value : null }))
            .then(function () { toast('Envoi programmé le ' + fmtJ(quand) + ' à ' + fmtH(quand)); fermer(); MSF.vue = 'programmes'; vueMessages(m); })
            .catch(function (e) { $('mn-ok').disabled = false; toast(e && e.message ? 'Programmation impossible : ' + e.message : 'Programmation impossible'); });
        }
        if (c === 'tous' && !confirm('Envoyer ce message à tout le club ?')) return;
        $('mn-ok').disabled = true;
        diffuser({ titre: t, texte: x, cible: c, groupes: c === 'groupes' ? gs : null, evt: c === 'evenement' ? $('mn-e').value : null, repondre: rp.repondre, repMode: rp.repMode, repUser: rp.repUser, expediteur: $('mn-de').value,
          lien: c === 'evenement' ? '#/evenement/' + $('mn-e').value : null }).then(function (res) { if (res) { fermer(); charger(); } else $('mn-ok').disabled = false; });
      };
    });
  };
  var charger = function () {
    Promise.all([q(sb.from('adresses_reponse').select('*').order('ordre').order('libelle')), q(sb.from('evenements').select('id, titre, debut').order('debut')), chargerGroupes(),
      MSF.vue === 'envoyes' ? q(sb.from('messages').select('*, message_destinataires(lu_le)').order('created_at', { ascending: false }).limit(150))
        : MSF.vue === 'programmes' ? q(sb.from('messages_programmes').select('*').order('envoyer_le', { ascending: false }).limit(150)) : Promise.resolve([])]).then(function (r) {
      AD = r[0] || []; EV = r[1] || [];
      var h = '';
      if (MSF.vue === 'envoyes') {
        var L = r[3] || [];
        h = L.length ? '<div class="card stack" style="gap:0;padding:4px 0">' + L.map(function (x, i) {
          var ds = x.message_destinataires || [], lus2 = ds.filter(function (d) { return d.lu_le; }).length;
          return '<details style="padding:12px 16px;' + (i ? 'border-top:1px solid var(--bd)' : '') + '"><summary style="cursor:pointer;list-style:none;display:flex;gap:10px;flex-wrap:wrap;align-items:baseline">' +
            '<span class="mut xs" style="min-width:92px">' + esc(fmtJ(new Date(x.created_at))) + ' ' + esc(fmtH(new Date(x.created_at))) + '</span><span class="badge">' + SOURCES_MSG[x.source] + '</span>' +
            '<span style="flex:1;min-width:200px"><b class="small">' + esc(x.titre) + '</b><br><span class="xs mut">' + esc(x.expediteur) + ' → ' + esc(nomCible(x)) + '</span></span>' +
            '<span class="xs"><b>' + lus2 + '</b> / ' + ds.length + ' lu' + (lus2 > 1 ? 's' : '') + '</span></summary>' +
            '<div class="stack" style="gap:8px;margin-top:10px;padding-left:102px"><div class="small" style="white-space:pre-line">' + esc(x.texte) + '</div>' +
            (x.repondre_mode === 'aucun' ? '<span class="xs mut">Pas de réponse (message d\'info)</span>' : x.repondre_mode === 'prive' ? '<span class="xs mut">Réponses en privé dans l\'appli à : ' + esc(x.repondre_libelle || 'l\'auteur') + '</span>' : x.repondre_a ? '<span class="xs mut">Réponses par mail à : ' + esc((x.repondre_libelle ? x.repondre_libelle + ' · ' : '') + x.repondre_a) + '</span>' : '') +
            '<button class="btn sm ko" data-msx="' + x.id + '" style="align-self:flex-start">Retirer de la messagerie</button></div></details>';
        }).join('') + '</div>' : '<div class="card empty">Aucun message envoyé pour le moment.</div>';
      } else if (MSF.vue === 'programmes') {
        var P = r[3] || [], ETATS = { attente: ['En attente', ''], envoye: ['Envoyé', 'b-ok'], annule: ['Annulé', ''], erreur: ['Erreur', 'b-ko'] };
        var att = P.filter(function (x) { return x.statut === 'attente'; }).sort(function (a, b) { return new Date(a.envoyer_le) - new Date(b.envoyer_le); });
        var reste = P.filter(function (x) { return x.statut !== 'attente'; });
        h = '<p class="mut small">Les messages programmés partent tout seuls à l\'heure choisie (à la minute près), dans la messagerie et en notification, comme un message envoyé à la main.</p>' +
          ((att.concat(reste)).length ? '<div class="card stack" style="gap:0;padding:4px 0">' + att.concat(reste).map(function (x, i) {
            var d = new Date(x.envoyer_le), e = ETATS[x.statut];
            return '<details style="padding:12px 16px;' + (i ? 'border-top:1px solid var(--bd)' : '') + (x.statut === 'annule' ? ';opacity:.55' : '') + '"><summary style="cursor:pointer;list-style:none;display:flex;gap:10px;flex-wrap:wrap;align-items:baseline">' +
              '<span class="xs" style="min-width:92px"><b>' + esc(fmtJ(d)) + ' ' + esc(fmtH(d)) + '</b></span><span class="badge ' + e[1] + '">' + e[0] + '</span>' +
              '<span style="flex:1;min-width:200px"><b class="small">' + esc(x.titre) + '</b><br><span class="xs mut">' + esc(x.expediteur || 'CLOCA Tennis') + ' → ' + esc(nomCible(x)) + '</span></span></summary>' +
              '<div class="stack" style="gap:8px;margin-top:10px;padding-left:102px"><div class="small" style="white-space:pre-line">' + esc(x.texte) + '</div>' +
              (x.statut === 'erreur' && x.erreur ? '<span class="xs" style="color:var(--ko,#c0392b)">' + esc(x.erreur) + '</span>' : '') +
              (x.statut === 'envoye' && x.envoye_le ? '<span class="xs mut">Parti le ' + esc(fmtJ(new Date(x.envoye_le))) + ' à ' + esc(fmtH(new Date(x.envoye_le))) + '</span>' : '') +
              (x.statut === 'attente' ? '<button class="btn sm ko" data-mpa="' + x.id + '" style="align-self:flex-start">Annuler l\'envoi</button>' : '') + '</div></details>';
          }).join('') + '</div>' : '<div class="card empty">Aucun message programmé. Crée un message et choisis « Programmer » dans « Quand ? ».</div>');
      } else {
        h = '<p class="mut small">Ces adresses sont proposées quand on écrit un message. Indique le prénom du coach (comme dans « Accès et rôles ») pour que ses messages répondent à son adresse par défaut.</p>' +
          '<div class="tw"><table class="t"><thead><tr><th>Nom affiché</th><th>Adresse mail</th><th>Coach (prénom)</th><th>Active</th><th></th></tr></thead><tbody>' + AD.map(function (a) {
            return '<tr><td><input class="f" data-arl="' + a.id + '" value="' + esc(a.libelle) + '"></td><td><input class="f" type="email" data-are="' + a.id + '" value="' + esc(a.email) + '"></td><td><input class="f" data-arc="' + a.id + '" value="' + esc(a.nom_coach) + '" placeholder="—" style="width:110px"></td>' +
              '<td><input type="checkbox" data-ara="' + a.id + '"' + (a.actif ? ' checked' : '') + '></td><td class="act"><button class="btn sm" data-ars="' + a.id + '">Enregistrer</button> <button class="btn sm ko" data-arx="' + a.id + '">Supprimer</button></td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div class="card stack" style="margin-top:14px"><b>Ajouter une adresse</b><div style="display:flex;gap:8px;flex-wrap:wrap"><input class="f" id="ar-l" placeholder="Ex. Accueil du club" style="flex:1;min-width:160px"><input class="f" type="email" id="ar-e" placeholder="accueil@clocatennis.fr" style="flex:1;min-width:200px"><input class="f" id="ar-c" placeholder="Prénom coach (facultatif)" style="width:180px"><button class="btn" id="ar-ok">Ajouter</button></div></div>';
      }
      $('ms-l').innerHTML = h;
      all('[data-mpa]').forEach(function (b) { b.onclick = function () { if (confirm('Annuler cet envoi programmé ?')) q(sb.from('messages_programmes').update({ statut: 'annule' }).eq('id', b.dataset.mpa)).then(function () { toast('Envoi annulé'); charger(); }).catch(function () { toast('Annulation impossible'); }); }; });
      all('[data-msx]').forEach(function (b) { b.onclick = function () { if (confirm('Retirer ce message de la messagerie des familles ?')) q(sb.from('messages').delete().eq('id', b.dataset.msx)).then(function () { toast('Message retiré'); charger(); }); }; });
      var mailOk = function (e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e); };
      all('[data-ars]').forEach(function (b) { b.onclick = function () {
        var id = b.dataset.ars, v = function (k) { return document.querySelector('[data-' + k + '="' + id + '"]'); };
        if (!v('arl').value.trim() || !mailOk(v('are').value.trim())) return toast('Nom ou adresse invalide');
        q(sb.from('adresses_reponse').update({ libelle: v('arl').value.trim(), email: v('are').value.trim().toLowerCase(), nom_coach: v('arc').value.trim() || null, actif: v('ara').checked }).eq('id', id)).then(function () { toast('Adresse enregistrée'); charger(); }).catch(function () { toast('Réservé à la direction'); });
      }; });
      all('[data-arx]').forEach(function (b) { b.onclick = function () { if (confirm('Supprimer cette adresse ?')) q(sb.from('adresses_reponse').delete().eq('id', b.dataset.arx)).then(function () { toast('Adresse supprimée'); charger(); }).catch(function () { toast('Réservé à la direction'); }); }; });
      if ($('ar-ok')) $('ar-ok').onclick = function () {
        var l = $('ar-l').value.trim(), e = $('ar-e').value.trim().toLowerCase(); if (!l || !mailOk(e)) return toast('Indique un nom et une adresse valide');
        q(sb.from('adresses_reponse').insert({ libelle: l, email: e, nom_coach: $('ar-c').value.trim() || null, ordre: AD.length + 1 })).then(function () { toast('Adresse ajoutée'); charger(); }).catch(function () { toast('Réservé à la direction'); });
      };
    }).catch(function () { $('ms-l').innerHTML = '<div class="card empty">Impossible de charger la messagerie.</div>'; });
  };
  all('[data-msv]').forEach(function (b) { b.onclick = function () { MSF.vue = b.dataset.msv; vueMessages(m); }; });
  $('ms-new').onclick = function () { if (!AD.length) return toast('Patiente une seconde…'); formMsg(); };
  charger();
}

// ---------- Historique : tout ce qui change dans l'appli, regroupé par jour, par personne et par type
var HIF = { periode: 7, cat: '', txt: '' };
var JCAT = {
  double_reservations: ['Double interne', 'réservation de terrain', 'réservations de terrain'],
  retours: ['Idées et bugs', 'retour d\'adhérent', 'retours d\'adhérents'],
  niveau_demandes: ['Adhérents', 'demande de niveau', 'demandes de niveau'],
  inscriptions: ['Inscriptions', 'inscription', 'inscriptions', 1], participations: ['Inscriptions', 'réponse présent/absent', 'réponses présent/absent', 1],
  evenements: ['Agenda', 'événement / séance', 'événements / séances'], evenement_groupes: ['Agenda', 'groupe d\'événement', 'groupes d\'événements'], evenement_quotas: ['Agenda', 'quota de places', 'quotas de places'],
  creneaux: ['Agenda', 'créneau de cours', 'créneaux de cours'], periodes_sans_cours: ['Agenda', 'période sans cours', 'périodes sans cours', 1],
  personnes: ['Adhérents', 'adhérent', 'adhérents'], foyers: ['Adhérents', 'famille', 'familles', 1], groupe_membres: ['Adhérents', 'joueur dans un groupe', 'joueurs dans des groupes'], creneaux_en_attente: ['Adhérents', 'élève à placer', 'élèves à placer'],
  groupes: ['Groupes', 'groupe', 'groupes'], groupe_liens: ['Groupes', 'lien de discussion', 'liens de discussion'],
  arena_matchs: ['Scores CLOC\'ARENA', 'match', 'matchs'], arena_editions: ['Scores CLOC\'ARENA', 'édition', 'éditions'], arena_match_joueurs: ['Scores CLOC\'ARENA', 'joueur de match', 'joueurs de matchs'], arena_points: ['Scores CLOC\'ARENA', 'ligne de points', 'lignes de points', 1], arena_participations: ['Scores CLOC\'ARENA', 'participation', 'participations', 1], arena_formats: ['Scores CLOC\'ARENA', 'format', 'formats'],
  interclub_equipes: ['Interclubs', 'équipe', 'équipes', 1], interclub_joueurs: ['Interclubs', 'joueur d\'équipe', 'joueurs d\'équipes'], interclub_invites: ['Interclubs', 'personne ajoutée à une discussion', 'personnes ajoutées aux discussions'], interclub_rencontres: ['Interclubs', 'rencontre', 'rencontres', 1],
  double_resultats: ['Double interne', 'score', 'scores'], double_equipes: ['Double interne', 'équipe', 'équipes', 1], double_dispos: ['Double interne', 'disponibilité', 'disponibilités', 1],
  publications: ['Actus', 'actu', 'actus', 1], publication_groupes: ['Actus', 'destinataire d\'actu', 'destinataires d\'actus'], mises_en_avant: ['Réseaux sociaux', 'publication mise en avant', 'publications mises en avant', 1],
  annonces: ['Petites annonces', 'annonce', 'annonces', 1],
  cordage_demandes: ['Cordage', 'demande de cordage', 'demandes de cordage', 1], cordages: ['Cordage', 'cordage', 'cordages'], cordage_tarifs: ['Cordage', 'tarif', 'tarifs'],
  boutique_ventes: ['Boutique', 'vente', 'ventes', 1], boutique_articles: ['Boutique', 'article', 'articles'], boutique_variantes: ['Boutique', 'choix d\'article', 'choix d\'articles'], boutique_rayons: ['Boutique', 'rayon', 'rayons'], boutique_article_rayons: ['Boutique', 'rangement en rayon', 'rangements en rayon'], boutique_reglages: ['Boutique', 'réglage de la vitrine', 'réglages de la vitrine'], boutique_mouvements: ['Boutique', 'mouvement de stock', 'mouvements de stock'],
  coach_missions: ['Coachs', 'mission', 'missions', 1], notes_coach: ['Coachs', 'note de coach', 'notes de coach', 1],
  absences_cours: ['Agenda', 'absence à un cours', 'absences aux cours', 1], nextgen: ['Next Gen', 'jeune Next Gen', 'jeunes Next Gen'], nextgen_absences: ['Next Gen', 'absence', 'absences', 1],
  club_presence: ['Présence au club', 'changement', 'changements'],
  questionnaires: ['Questionnaires', 'questionnaire', 'questionnaires'], questionnaire_reponses: ['Questionnaires', 'réponse', 'réponses', 1],
  messages: ['Messagerie', 'message', 'messages'], messages_programmes: ['Messagerie', 'message programmé', 'messages programmés'], adresses_reponse: ['Messagerie', 'adresse de réponse', 'adresses de réponse', 1],
  equipe: ['Comptes et accès', 'membre de l\'équipe', 'membres de l\'équipe'], connexion_comme: ['Comptes et accès', 'connexion « en tant que »', 'connexions « en tant que »', 1], comptes: ['Comptes et accès', 'nouveau compte', 'nouveaux comptes'], acces_emails: ['Comptes et accès', 'adresse autorisée', 'adresses autorisées', 1], responsabilites: ['Comptes et accès', 'rôle', 'rôles']
};
var JACT = { ajout: ['ajouté', 'ajoutés', 'b-ok', 'ajoutée', 'ajoutées'], modif: ['modifié', 'modifiés', '', 'modifiée', 'modifiées'], suppr: ['supprimé', 'supprimés', 'b-ko', 'supprimée', 'supprimées'] };
function jValeur(v) {
  if (v === null || v === undefined || v === '') return '(vide)';
  if (v === true) return 'oui'; if (v === false) return 'non';
  if (typeof v === 'object') return JSON.stringify(v).slice(0, 120);
  var s2 = String(v);
  if (/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(s2)) { var d = new Date(s2); return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
  if (/^\d{4}-\d\d-\d\d$/.test(s2)) return new Date(s2 + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/.test(s2)) return '…';
  return s2.length > 120 ? s2.slice(0, 120) + '…' : s2;
}
function jChamp(k) { return k.replace(/_id$/, '').replace(/_/g, ' '); }
function vueHistorique(m) {
  m.innerHTML = entete('Historique', 'Tout ce qui est ajouté, modifié ou supprimé dans l\'appli et la gestion : qui, quand, quoi. Clique sur une ligne pour voir le détail.') +
    '<div class="toolbar"><div class="chips">' + [[1, 'Aujourd\'hui'], [7, '7 jours'], [30, '30 jours'], [400, 'Tout']].map(function (x) { return '<button class="chip' + (HIF.periode === x[0] ? ' on' : '') + '" data-hip="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    '<select class="f" id="hi-cat" style="max-width:220px"><option value="">Toutes les catégories</option>' + Object.keys(Object.keys(JCAT).reduce(function (o, t) { o[JCAT[t][0]] = 1; return o; }, {})).sort().map(function (c) { return '<option' + (HIF.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>' +
    '<input class="f" id="hi-q" placeholder="Chercher une personne, un nom…" value="' + esc(HIF.txt) + '" style="max-width:260px"></div><div id="hi-l"><div class="skel"></div></div>';
  var depuis = new Date(); depuis.setHours(0, 0, 0, 0); depuis.setDate(depuis.getDate() - (HIF.periode - 1));
  var L = [];
  var afficher = function () {
    var t = norm(HIF.txt).trim();
    var l = L.filter(function (x) { var c = JCAT[x.table_nom]; return (!HIF.cat || (c ? c[0] : 'Autre') === HIF.cat) && (!t || norm((x.auteur || '') + ' ' + (x.objet || '')).indexOf(t) >= 0); });
    if (!l.length) { $('hi-l').innerHTML = '<div class="card empty">Rien sur cette période.</div>'; return; }
    var jours = {}, ordreJ = [];
    l.forEach(function (x) {
      if (!jours[x.jour]) { jours[x.jour] = { paq: {}, ordre: [] }; ordreJ.push(x.jour); }
      var J = jours[x.jour], k = (x.auteur || 'Système') + '|' + x.table_nom + '|' + x.action;
      if (!J.paq[k]) { J.paq[k] = []; J.ordre.push(k); } J.paq[k].push(x);
    });
    $('hi-l').innerHTML = ordreJ.map(function (j) {
      var J = jours[j];
      return '<h3 style="margin:22px 0 8px;text-transform:capitalize">' + esc(new Date(j + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })) + '</h3><div class="card stack" style="gap:0;padding:4px 0">' + J.ordre.map(function (k, i) {
        var p = J.paq[k], x0 = p[0], c = JCAT[x0.table_nom] || ['Autre', x0.table_nom, x0.table_nom], a = JACT[x0.action];
        var ts = p.map(function (x) { return new Date(x.created_at).getTime(); }), hm = function (n) { return new Date(n).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
        var plage = hm(Math.min.apply(null, ts)) === hm(Math.max.apply(null, ts)) ? hm(ts[0]) : hm(Math.min.apply(null, ts)) + ' – ' + hm(Math.max.apply(null, ts));
        var resume = p.length === 1 ? c[1].charAt(0).toUpperCase() + c[1].slice(1) + ' ' + a[c[3] ? 3 : 0] + (x0.objet ? ' : <b>' + esc(x0.objet) + '</b>' : '') : '<b>' + p.length + ' ' + c[2] + '</b> ' + a[c[3] ? 4 : 1];
        var detail = p.map(function (x) {
          var champs = '';
          if (x.action === 'modif' && x.apres) champs = Object.keys(x.apres).map(function (f) { return '<div class="xs"><span class="mut">' + esc(jChamp(f)) + ' :</span> <s class="mut">' + esc(jValeur(x.avant && x.avant[f])) + '</s> → <b>' + esc(jValeur(x.apres[f])) + '</b></div>'; }).join('');
          else { var o = x.apres || x.avant || {}; champs = '<div class="xs mut">' + Object.keys(o).filter(function (f) { return o[f] !== null && o[f] !== '' && !/^(id|ordre|cree_par|created_by|maj_par|saisi_par|faite_par|auteur|user_id|legacy_id)$/.test(f) && !/^[0-9a-f]{8}-[0-9a-f]{4}-/.test(String(o[f])); }).map(function (f) { return esc(jChamp(f)) + ' : ' + esc(jValeur(o[f])); }).join(' · ') + '</div>'; }
          return '<div style="padding:8px 0;border-top:1px solid var(--bd)"><div class="small"><span class="mut">' + esc(new Date(x.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })) + '</span> · ' + esc(x.objet || c[1]) + '</div>' + champs + '</div>';
        }).join('');
        return '<details style="padding:10px 16px;' + (i ? 'border-top:1px solid var(--bd)' : '') + '"><summary style="cursor:pointer;display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;list-style:none"><span class="mut xs" style="min-width:86px">' + plage + '</span><span class="badge ' + a[2] + '">' + esc(c[0]) + '</span><span class="small" style="flex:1;min-width:200px">' + resume + '</span><span class="xs mut">par <b>' + esc(x0.auteur || 'Système') + '</b></span></summary><div style="margin-top:6px;padding-left:96px">' + detail + '</div></details>';
      }).join('') + '</div>';
    }).join('') + (L.length >= 3000 ? '<p class="mut xs">Seules les 3 000 dernières actions sont affichées : réduis la période.</p>' : '');
  };
  q(sb.from('journal').select('*').gte('created_at', depuis.toISOString()).order('created_at', { ascending: false }).limit(3000)).then(function (r) { L = r || []; afficher(); })
    .catch(function () { $('hi-l').innerHTML = '<div class="card empty">Historique indisponible pour le moment.</div>'; });
  all('[data-hip]').forEach(function (b) { b.onclick = function () { HIF.periode = +b.dataset.hip; vueHistorique(m); }; });
  $('hi-cat').onchange = function () { HIF.cat = this.value; afficher(); };
  $('hi-q').oninput = function () { HIF.txt = this.value; afficher(); };
}

// ---------- Idées et bugs ----------
// ---------- Niveaux des joueurs : barème du club, classement FFT, demandes des familles ----------
var BAREME = [
  ['Galaxie', ['Galaxie Blanc', 'Galaxie Violet', 'Galaxie Rouge', 'Galaxie Orange', 'Galaxie Vert']],
  ['Ados', ['Ados balle jaune', 'Ados compétition']],
  ['Adultes', ['Adultes 1', 'Adultes 2', 'Adultes 3', 'Adultes 4', 'Adultes 5', 'Adultes 6', 'Adultes 7', 'Adultes 8', 'Adultes 9', 'Adultes 10']]
];
var ADULTES_LIB = { 1: 'Débutant balle orange', 2: 'Balle verte', 3: 'Balle dure', 4: 'Débutant +', 5: 'Élémentaire (NC ou 40)', 6: 'Intermédiaire (≈ 30/5 à 30/4)', 7: 'Confirmé (≈ 30/3 à 30/1)', 8: 'Avancé (30 à 15/4)', 9: 'Avancé + (15/3 à 15/1)', 10: 'Expert (15 et mieux)' };
function selectBareme(id, val, off) {
  return '<select class="f" id="' + id + '"' + (off ? ' disabled' : '') + '><option value="">À définir</option>' + BAREME.map(function (g) {
    return '<optgroup label="' + g[0] + '">' + g[1].map(function (n) { var d = /^Adultes (\d+)$/.exec(n); return '<option value="' + n + '"' + (val === n ? ' selected' : '') + '>' + n + (d ? ' · ' + ADULTES_LIB[d[1]] : '') + '</option>'; }).join('') + '</optgroup>';
  }).join('') + '</select>';
}
var NVF = { tab: 'demandes', txt: '', niv: '' };
function vueNiveaux(m, arg) {
  if (arg === 'adefinir') { NVF.tab = 'joueurs'; NVF.niv = '-'; }
  if (arg === 'evolution') NVF.tab = 'evolution';
  m.innerHTML = entete('Niveaux des joueurs', 'Le niveau club est fixé par la direction sportive selon le barème ; les familles peuvent demander un changement depuis la fiche joueur de l\'appli (accepté ou refusé par la direction sportive). Le classement FFT est affiché à titre d\'info.') +
    '<div class="chips" style="margin-bottom:14px">' + [['demandes', 'Demandes des familles'], ['joueurs', 'Tous les joueurs'], ['adefinir', 'Niveau à définir<span class="nb" id="nv-nb"></span>'], ['evolution', 'Évolution des classements'], ['fft', 'Import classements FFT (ADOC)']].map(function (t) { return '<button class="chip' + (NVF.tab === t[0] && !(t[0] === 'joueurs' && NVF.niv === '-') || (t[0] === 'adefinir' && NVF.tab === 'joueurs' && NVF.niv === '-') ? ' on' : '') + '" data-nvt="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div id="nv-l"><div class="skel"></div></div>';
  all('[data-nvt]').forEach(function (b) { b.onclick = function () { var t = b.dataset.nvt; if (t === 'adefinir') { NVF.tab = 'joueurs'; NVF.niv = '-'; } else { NVF.tab = t; if (t === 'joueurs') NVF.niv = ''; } vueNiveaux(m); }; });
  nb(sb.from('personnes').select('id', { count: 'exact', head: true }).eq('actif', true).is('niveau_club', null)).then(function (n) { if ($('nv-nb') && n) $('nv-nb').textContent = n; }).catch(function () { });
  if (NVF.tab === 'joueurs') return nvJoueurs();
  if (NVF.tab === 'fft') return nvImportFft();
  if (NVF.tab === 'evolution') return nvEvolution();
  q(sb.from('niveau_demandes').select('id, personne_id, niveau_actuel, niveau_demande, message, statut, reponse, created_at, traite_le, personnes(prenom, nom, date_naissance, classement_fft)').order('created_at', { ascending: false }).limit(200)).then(function (l) {
    var att = l.filter(function (d) { return d.statut === 'attente'; }), faites = l.filter(function (d) { return d.statut !== 'attente'; });
    var carte = function (d) {
      var p = d.personnes || {};
      return '<div class="card" style="margin-bottom:10px;' + (d.statut === 'attente' ? 'border-left:4px solid var(--ac)' : '') + '"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:baseline"><span><b>' + esc((p.prenom || '') + ' ' + (p.nom || '')) + '</b>' + (p.date_naissance ? ' <span class="mut xs">' + age(p.date_naissance) + ' ans</span>' : '') + (p.classement_fft ? ' <span class="mut xs">· FFT ' + esc(p.classement_fft) + '</span>' : '') + '</span>' +
        '<span class="mut xs">' + esc(fmtJour(new Date(d.created_at))) + '</span></div>' +
        '<div style="margin:8px 0"><span class="badge">' + esc(d.niveau_actuel || 'À définir') + '</span> → <span class="badge b-ac">' + esc(d.niveau_demande) + '</span></div>' +
        (d.message ? '<div class="small" style="white-space:pre-wrap;margin-bottom:8px">« ' + esc(d.message) + ' »</div>' : '') +
        (d.statut === 'attente' ? '<div class="toolbar"><input class="f grow" id="nr-' + d.id + '" placeholder="Réponse à la famille (facultatif)"><button class="btn sm ok" data-nva="' + d.id + '|1">Accepter</button><button class="btn sm ko" data-nva="' + d.id + '|0">Refuser</button></div>'
          : '<span class="badge ' + (d.statut === 'acceptee' ? 'b-ok' : 'b-ko') + '">' + (d.statut === 'acceptee' ? 'Acceptée' : 'Refusée') + '</span>' + (d.reponse ? ' <span class="small mut">' + esc(d.reponse) + '</span>' : '')) + '</div>';
    };
    $('nv-l').innerHTML = (att.length ? att.map(carte).join('') : '<div class="card empty">Aucune demande en attente.</div>') + (faites.length ? '<div class="sect">Déjà traitées</div>' + faites.slice(0, 30).map(carte).join('') : '');
    all('[data-nva]').forEach(function (b) { b.onclick = function () {
      var v = b.dataset.nva.split('|'), rep = ($('nr-' + v[0]) || {}).value || null;
      b.disabled = true;
      q(sb.rpc('niveau_traiter', { d: v[0], accepter: v[1] === '1', reponse: rep })).then(function () { toast(v[1] === '1' ? 'Niveau changé, famille prévenue' : 'Demande refusée, famille prévenue'); A.pers = null; vueNiveaux(m); }).catch(function () { toast('Action impossible'); b.disabled = false; });
    }; });
  }).catch(function () { $('nv-l').innerHTML = '<div class="card empty">Impossible de charger les demandes.</div>'; });
}
// ---------- Import des classements FFT depuis un export Excel d'ADOC ----------
// Joueurs retrouvés par leur licence (sinon nom + prénom). Le meilleur classement n'est jamais dégradé :
// on garde le meilleur entre l'ancien, celui de l'export et le classement actuel.
var ECHELLE_FFT = ['NC', '40', '30/5', '30/4', '30/3', '30/2', '30/1', '30', '15/5', '15/4', '15/3', '15/2', '15/1', '15', '5/6', '4/6', '3/6', '2/6', '1/6', '0', '-2/6', '-4/6', '-15', '-30'];
function fftPropre(v) {
  if (v == null) return null;
  var s = String(v).trim().toUpperCase().replace(/\s+/g, '').replace(/^N\.?C\.?$/, 'NC');
  if (!s || s === '-' || s === '0.0') return null;
  if (/^N°?\d+/.test(s) || /^T\d+/.test(s)) return s.replace(/^N(\d)/, 'N°$1'); // classés numérotés ou top
  return ECHELLE_FFT.indexOf(s) >= 0 ? s : null;
}
// Niveau FFT (Galaxie) d'ADOC : « Niveau Rouge » → « Rouge »
function nivFftPropre(v) {
  var s = String(v || '').replace(/\s+/g, ' ').trim().replace(/^niveau\s*/i, ''); if (!s) return null;
  return ['Blanc', 'Violet', 'Rouge', 'Orange', 'Vert', 'Jaune'].filter(function (x) { return x.toLowerCase() === s.toLowerCase(); })[0] || null;
}
function fftRang(c) { if (!c) return -1; if (/^(N°|T)/.test(c)) return 1000 - (parseInt(c.replace(/\D/g, ''), 10) || 999) / 1000; return ECHELLE_FFT.indexOf(c); }
function fftMeilleur() { var l = Array.prototype.slice.call(arguments).filter(Boolean); return l.sort(function (a, b) { return fftRang(b) - fftRang(a); })[0] || null; }
// Changements de classement FFT à faire (aussi utilisé par la mise à jour ADOC)
function fftChangements(lu) {
  var lic = function (v) { return String(v || '').replace(/\s+/g, '').toUpperCase(); };
  var parLic = {}, parNom = {}; A.pers.forEach(function (p) { if (p.adoc_id) parLic[lic(p.adoc_id)] = p; parNom[cle(p.nom) + '|' + cle(p.prenom)] = p; });
  var changes = [], pareil = 0, inconnus = [], vides = 0;
  lu.lignes.forEach(function (l) {
    var p = (l.licence && parLic[lic(l.licence)]) || parNom[cle(l.nom) + '|' + cle(l.prenom)];
    if (!p) { inconnus.push(l); return; }
    var petit = p.date_naissance && age(p.date_naissance) <= 11;
    var niv = petit && l.niv ? l.niv : undefined; // case vide : le niveau de l'appli est gardé ; 12 ans et plus : la colonne Niveau est ignorée
    if (!l.clt && !l.best && niv === undefined) { vides++; return; }
    var clt = l.clt || p.classement_fft || null, best = fftMeilleur(p.meilleur_classement_fft, l.best, clt);
    var nivChange = niv !== undefined && niv !== (p.niveau_fft || null);
    if (clt === (p.classement_fft || null) && best === (p.meilleur_classement_fft || null) && !nivChange) { pareil++; return; }
    changes.push({ p: p, clt: clt, best: best, niv: niv, nivChange: nivChange });
  });
  return { changes: changes, pareil: pareil, inconnus: inconnus, vides: vides };
}
function lireFft(XLSX, buf) {
  var wb = XLSX.read(buf, { type: 'array' });
  var ws = wb.Sheets['Détaillé'] || wb.Sheets[wb.SheetNames.filter(function (n) { return /d.taill/i.test(n); })[0]] || wb.Sheets[wb.SheetNames[0]];
  var rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: null });
  // Ligne d'en-têtes = celle qui a « Licence » ET une colonne de classement (l'export ADOC a une ligne de titre groupé au-dessus)
  var aCol = function (r, re) { return (r || []).some(function (h) { return re.test(String(h || '')); }); };
  var hi = -1; for (var i = 0; i < Math.min(rows.length, 8); i++) { if (aCol(rows[i], /licence/i) && aCol(rows[i], /class|^clt|meilleur/i)) { hi = i; break; } }
  if (hi < 0) throw new Error('format');
  var H = rows[hi].map(function (h) { return String(h || '').replace(/\s+/g, ' ').trim(); }), trouve = function (re, sauf) { for (var j = 0; j < H.length; j++) if (re.test(H[j]) && !(sauf && sauf.test(H[j]))) return j; return -1; };
  var C = { lic: trouve(/licence/i), nom: trouve(/^nom$/i), pre: trouve(/^pr[ée]nom$/i), clt: trouve(/class|^clt/i, /meilleur|ancien|pr[ée]c/i), best: trouve(/meilleur/i), niv: trouve(/^niveau/i) };
  if (C.clt < 0 && C.best < 0) throw new Error('colonne');
  return { colonnes: { clt: C.clt >= 0 ? H[C.clt] : null, best: C.best >= 0 ? H[C.best] : null, niv: C.niv >= 0 ? H[C.niv] : null }, lignes: rows.slice(hi + 1).filter(function (r) { return r && (r[C.lic] || r[C.nom]); }).map(function (r) {
    return { licence: r[C.lic] ? String(r[C.lic]).trim() : null, nom: C.nom >= 0 ? String(r[C.nom] || '').trim() : '', prenom: C.pre >= 0 ? String(r[C.pre] || '').trim() : '', clt: C.clt >= 0 ? fftPropre(r[C.clt]) : null, best: C.best >= 0 ? fftPropre(r[C.best]) : null, niv: C.niv >= 0 ? nivFftPropre(r[C.niv]) : null };
  }) };
}
function nvImportFft() {
  $('nv-l').innerHTML = '<div class="two"><div class="card stack"><b>1. Exporter depuis ADOC</b><span class="small">Le même export que pour la mise à jour des adhérents (<b>Adhérents → Gestion → Résultats</b>, bouton <b>Excel</b>).</span>' +
    '<b>2. Le déposer ici</b><span class="small">Dépose l\'export ADOC <b>tel quel</b> : l\'appli prend seulement ce qu\'il lui faut.</span><input class="f" type="file" id="ff-f" accept=".xls,.xlsx,.csv"><div id="ff-r"></div>' +
    '<details style="background:var(--soft);border-radius:12px;padding:10px 12px"><summary class="small" style="cursor:pointer"><b>Voir les colonnes lues par l\'appli</b></summary><div class="stack" style="gap:6px;margin-top:8px">' +
      '<table class="t" style="font-size:13px"><thead><tr><th>Colonne</th><th>Obligatoire</th><th>À quoi elle sert</th></tr></thead><tbody>' +
      '<tr><td><b>Nom</b> et <b>Prénom</b></td><td>Conseillé</td><td>Retrouver le joueur si sa licence n\'est pas dans l\'appli</td></tr>' +
      '<tr><td><b>Licence</b></td><td>Oui</td><td>Retrouver le joueur dans l\'appli (ex. 9212937 L)</td></tr>' +
      '<tr><td><b>Dernier class. tennis</b></td><td>Oui</td><td>Classement FFT actuel</td></tr>' +
      '<tr><td><b>Meilleur class. tennis</b></td><td>Non</td><td>Si absent, l\'appli le calcule au fil des imports</td></tr>' +
      '<tr><td><b>Niveau</b></td><td>Non</td><td>Niveau FFT (ex. « Niveau Rouge »), pris seulement pour les <b>11 ans et moins</b> ; ignoré à partir de 12 ans</td></tr></tbody></table>' +
      '<span class="xs mut">Les autres colonnes de l\'export sont ignorées, l\'ordre n\'a pas d\'importance. Valeurs comme sur Ten\'Up : NC, 40, 30/5, 30/2, 30, 15/4, 15, 5/6, 0, -15… Case vide = on ne touche pas. Évite une 2e colonne « Ancien classement ». Feuille « Détaillé » (export ADOC) ou la première feuille ; en-têtes dans les 8 premières lignes.</span>' +
      '<button class="btn sm line" id="ff-modele" style="align-self:flex-start">Télécharger un modèle Excel vide</button></div></details></div>' +
    '<div class="card stack"><b>Ce que fait l\'import</b><span class="small">• Retrouve chaque joueur par sa licence (sinon nom et prénom).<br>• Met à jour son classement FFT actuel.<br>• Garde toujours le <b>meilleur</b> classement connu : il ne baisse jamais.<br>• Tu vois tous les changements avant de valider.</span>' +
    '<b>Ce qu\'il ne touche jamais</b><span class="small">Le niveau club, fixé par la direction sportive, et tout le reste de la fiche.</span></div></div>';
  $('ff-modele').onclick = function () {
    chargerXlsx().then(function (X) {
      var ws = X.utils.aoa_to_sheet([['Nom', 'Prénom', 'Licence', 'Dernier class. tennis', 'Meilleur class. tennis', 'Niveau'], ['MARTIN', 'Léa', '1234567 A', 'NC', 'NC', 'Niveau Rouge']]);
      ws['!cols'] = [{ wch: 18 }, { wch: 16 }, { wch: 12 }, { wch: 20 }, { wch: 20 }, { wch: 16 }];
      var wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Détaillé'); X.writeFile(wb, 'modele-classements-fft.xlsx');
    }).catch(function () { toast('Téléchargement impossible'); });
  };
  $('ff-f').onchange = function () {
    var f = this.files[0]; if (!f) return;
    $('ff-r').innerHTML = '<div class="skel"></div>';
    Promise.all([chargerXlsx(), f.arrayBuffer(), chargerPers(true)]).then(function (r) {
      var lu;
      try { lu = lireFft(r[0], r[1]); } catch (e) { $('ff-r').innerHTML = '<p class="small" style="color:var(--ko)">' + (e.message === 'colonne' ? 'Pas de colonne « Classement » dans ce fichier : ajoute-la dans l\'export ADOC.' : 'Ce fichier ne ressemble pas à un export ADOC (il faut une colonne « Licence »).') + '</p>'; return; }
      var fc = fftChangements(lu), changes = fc.changes, pareil = fc.pareil, inconnus = fc.inconnus, vides = fc.vides;
      var liste = function (t, arr, fn) { return arr.length ? '<details' + (arr.length < 15 ? ' open' : '') + '><summary class="small"><b>' + t + ' (' + arr.length + ')</b></summary><div class="small mut" style="margin:6px 0 0 14px">' + arr.slice(0, 300).map(fn).join('<br>') + '</div></details>' : ''; };
      $('ff-r').innerHTML = '<p class="xs mut">Colonnes lues : ' + esc([lu.colonnes.clt, lu.colonnes.best, lu.colonnes.niv].filter(Boolean).join(' · ')) + (lu.colonnes.niv ? ' (niveau pris seulement pour les 11 ans et moins)' : '') + '</p>' +
        '<div class="kpis" style="margin:8px 0"><div class="kpi"><b>' + lu.lignes.length + '</b><span>dans le fichier</span></div><div class="kpi"><b>' + changes.length + '</b><span>à mettre à jour</span></div><div class="kpi"><b>' + pareil + '</b><span>déjà à jour</span></div><div class="kpi"><b>' + inconnus.length + '</b><span>introuvables</span></div></div>' +
        liste('Changements', changes, function (x) { return '<b>' + esc(x.p.prenom + ' ' + x.p.nom) + '</b> : ' + esc((x.p.classement_fft || '—') + ' → ' + (x.clt || '—')) + (x.best !== (x.p.meilleur_classement_fft || null) ? ' · meilleur ' + esc(x.best || '—') : '') + (x.nivChange ? ' · niveau FFT ' + esc(x.niv || '—') : ''); }) +
        liste('Introuvables dans l\'appli', inconnus, function (l) { return esc((l.prenom + ' ' + l.nom).trim() || l.licence); }) +
        (vides ? '<p class="xs mut">' + vides + ' joueur' + (vides > 1 ? 's' : '') + ' sans classement dans le fichier : rien ne change pour eux.</p>' : '') +
        (changes.length ? '<button class="btn" id="ff-go">Mettre à jour ' + changes.length + ' classement' + (changes.length > 1 ? 's' : '') + '</button>' : '<p class="small" style="color:var(--ok)">Tout est déjà à jour.</p>');
      if ($('ff-go')) $('ff-go').onclick = function () {
        var b = this; b.disabled = true; b.textContent = 'Mise à jour…';
        q(sb.rpc('fft_importer', { lignes: changes.map(function (x) { var o = { id: x.p.id, clt: x.clt, best: x.best }; if (x.niv !== undefined) o.niv = x.niv || ''; return o; }) })).then(function (n) {
          toast((n || changes.length) + ' classements mis à jour'); A.pers = null; NVF.tab = 'evolution'; router();
        }).catch(function () { toast('Mise à jour impossible'); b.disabled = false; b.textContent = 'Réessayer'; });
      };
    }).catch(function () { $('ff-r').innerHTML = '<p class="small" style="color:var(--ko)">Lecture impossible. Vérifie ta connexion et réessaie.</p>'; });
  };
}
// ---------- Évolution des classements FFT (17/12/2026) : noté par la base à chaque changement (ADOC, import FFT, à la main) ----------
var EVF = { sens: '', depuis: '30' };
var SENS_CLT = { montee: ['Montée', 'b-ok'], descente: ['Descente', 'b-ko'], premier: ['Premier classement', 'b-ac'] };
function nvEvolution() {
  var depuis = EVF.depuis ? new Date(Date.now() - (+EVF.depuis) * 864e5).toISOString() : null;
  $('nv-l').innerHTML = '<div class="toolbar"><div class="chips">' + [['', 'Tout'], ['montee', 'Montées'], ['descente', 'Descentes'], ['premier', 'Premiers classements']].map(function (c) { return '<button class="chip' + (EVF.sens === c[0] ? ' on' : '') + '" data-evs="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
    '<select class="f" id="ev-d" style="width:auto">' + [['7', '7 derniers jours'], ['30', '30 derniers jours'], ['365', '12 derniers mois'], ['', 'Depuis le début']].map(function (o) { return '<option value="' + o[0] + '"' + (EVF.depuis === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div><div id="ev-l"><div class="skel"></div></div>';
  all('[data-evs]').forEach(function (b) { b.onclick = function () { EVF.sens = b.dataset.evs; nvEvolution(); }; });
  $('ev-d').onchange = function () { EVF.depuis = this.value; nvEvolution(); };
  q(sb.rpc('classements_evolution', { p_depuis: depuis })).then(function (l) {
    l = l || [];
    var nbS = function (s) { return l.filter(function (x) { return x.sens === s; }).length; }, r = l.filter(function (x) { return !EVF.sens || x.sens === EVF.sens; });
    $('ev-l').innerHTML = '<div class="kpis" style="margin:8px 0"><div class="kpi"><b>' + nbS('montee') + '</b><span>montées</span></div><div class="kpi"><b>' + nbS('descente') + '</b><span>descentes</span></div><div class="kpi"><b>' + nbS('premier') + '</b><span>premiers classements</span></div></div>' +
      (r.length ? '<div class="tw"><table class="t"><thead><tr><th>Date</th><th>Joueur</th><th>Ancien classement</th><th>Nouveau classement</th><th></th></tr></thead><tbody>' + r.map(function (x) {
        var s = SENS_CLT[x.sens] || [x.sens, ''];
        return '<tr><td class="small">' + esc(fmtJour(new Date(x.le))) + '</td><td><b>' + esc(x.prenom + ' ' + x.nom) + '</b>' + (x.date_naissance ? '<div class="mut xs">' + age(x.date_naissance) + ' ans</div>' : '') + '</td>' +
          '<td>' + esc(x.ancien || '—') + '</td><td><b>' + esc(x.nouveau) + '</b></td><td><span class="badge ' + s[1] + '">' + esc(s[0]) + '</span>' + (x.par ? '<div class="mut xs">' + esc(x.par) + '</div>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="card empty">Aucun changement de classement sur cette période.</div>') +
      '<p class="mut xs">Chaque changement de classement FFT est noté automatiquement : mise à jour ADOC, import des classements ou correction à la main. Visible seulement par l\'accès « Niveaux des joueurs ».</p>';
  }).catch(function () { $('ev-l').innerHTML = '<div class="card empty">Évolution indisponible (mise à jour de la base à faire).</div>'; });
}
// Récapitulatif des changements de classement depuis un moment (fin d'import)
function recapClassements(depuis, box) {
  if (!box) return;
  q(sb.rpc('classements_evolution', { p_depuis: depuis })).then(function (l) {
    l = l || []; if (!l.length) return;
    var parS = function (s) { return l.filter(function (x) { return x.sens === s; }); }, mo = parS('montee'), de = parS('descente'), pr = parS('premier');
    var ligne = function (x) { return esc(x.prenom + ' ' + x.nom) + ' : ' + esc(x.ancien || '—') + ' → <b>' + esc(x.nouveau) + '</b>'; };
    var bloc = function (t, arr) { return arr.length ? '<details' + (arr.length < 12 ? ' open' : '') + '><summary class="small"><b>' + t + ' (' + arr.length + ')</b></summary><div class="small" style="margin:6px 0 0 14px">' + arr.map(ligne).join('<br>') + '</div></details>' : ''; };
    var d = document.createElement('div'); d.className = 'card stack'; d.style.marginTop = '10px';
    d.innerHTML = '<b>Classements qui ont changé</b><span class="small">' + [[mo.length, 'montée'], [de.length, 'descente'], [pr.length, 'premier classement']].filter(function (x) { return x[0]; }).map(function (x) { return x[0] + ' ' + x[1] + (x[0] > 1 ? 's' : ''); }).join(', ') + '</span>' +
      bloc('Montées', mo) + bloc('Descentes', de) + bloc('Premiers classements', pr) + '<a class="btn line sm" href="#/niveaux/evolution" style="align-self:flex-start">Voir l\'évolution des classements</a>';
    box.appendChild(d);
  }).catch(function () { });
}
function petit(p) { return !!(p.date_naissance && age(p.date_naissance) <= 11); }
function nvJoueurs() {
  chargerPers().then(function (l) {
    var filtre = function () {
      var t = NVF.txt.toLowerCase();
      return l.filter(function (p) { return p.actif && (!t || (p.prenom + ' ' + p.nom).toLowerCase().indexOf(t) >= 0) && (!NVF.niv || (NVF.niv === '-' ? !p.niveau_club : p.niveau_club === NVF.niv)); });
    };
    var dessiner = function () {
      var r = filtre();
      $('nv-tb').innerHTML = r.slice(0, 150).map(function (p) {
        return '<tr><td><b>' + esc(p.prenom + ' ' + p.nom) + '</b><div class="mut xs">' + (p.date_naissance ? age(p.date_naissance) + ' ans' : '') + (p.niveau_arena ? ' · CLOC\'ARENA ' + esc(p.niveau_arena) : '') + '</div></td>' +
          '<td>' + selectBareme('nvc-' + p.id, p.niveau_club) + '</td><td>' + (petit(p) ? '<select class="f" id="nvn-' + p.id + '"><option value="">—</option>' + ['Blanc', 'Violet', 'Rouge', 'Orange', 'Vert', 'Jaune'].map(function (n) { return '<option' + (p.niveau_fft === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select>' : '<span class="mut xs" title="Seulement pour les 11 ans et moins">—</span>') + '</td><td><input class="f" style="max-width:90px" id="nvf-' + p.id + '" value="' + esc(p.classement_fft || '') + '" placeholder="—"></td><td><input class="f" style="max-width:90px" id="nvm-' + p.id + '" value="' + esc(p.meilleur_classement_fft || '') + '" placeholder="—"></td>' +
          '<td><button class="btn sm line" data-nvs="' + p.id + '">Enregistrer</button></td></tr>';
      }).join('') || '<tr><td colspan="6" class="mut">Personne ne correspond.</td></tr>';
      $('nv-n').textContent = r.length + ' joueur' + (r.length > 1 ? 's' : '') + (r.length > 150 ? ' (150 premiers affichés)' : '');
      all('[data-nvs]').forEach(function (b) { b.onclick = function () {
        var id = b.dataset.nvs, ch = { niveau_club: $('nvc-' + id).value || null, classement_fft: $('nvf-' + id).value.trim() || null, meilleur_classement_fft: $('nvm-' + id).value.trim() || null };
        if ($('nvn-' + id)) ch.niveau_fft = $('nvn-' + id).value || null;
        var args = { p: id, niveau: ch.niveau_club, fft: ch.classement_fft, meilleur: ch.meilleur_classement_fft }; if ('niveau_fft' in ch) args.niv_fft = ch.niveau_fft || '';
        q(sb.rpc('niveau_fixer', args)).then(function () { var p = l.filter(function (x) { return x.id === id; })[0]; Object.assign(p, ch); toast('Enregistré'); }).catch(function () { toast('Enregistrement impossible'); });
      }; });
    };
    $('nv-l').innerHTML = '<div class="toolbar"><input class="f grow" id="nv-q" placeholder="Rechercher un joueur" value="' + esc(NVF.txt) + '"><select class="f" id="nv-niv"><option value="">Tous les niveaux</option><option value="-"' + (NVF.niv === '-' ? ' selected' : '') + '>Niveau à définir</option>' + BAREME.map(function (g) { return g[1].map(function (n) { return '<option' + (NVF.niv === n ? ' selected' : '') + '>' + n + '</option>'; }).join(''); }).join('') + '</select></div>' +
      '<p class="mut xs" id="nv-n"></p><div class="tw"><table class="t"><thead><tr><th>Joueur</th><th>Niveau club</th><th>Niveau FFT <span class="mut" style="font-weight:400">(11 ans et –)</span></th><th>Classement FFT</th><th>Meilleur</th><th></th></tr></thead><tbody id="nv-tb"></tbody></table></div>';
    $('nv-q').oninput = function () { NVF.txt = this.value; dessiner(); };
    $('nv-niv').onchange = function () { NVF.niv = this.value; dessiner(); };
    dessiner();
  });
}
function vueRetours(m) {
  var F = { statut: 'ouverts', type: '' };
  m.innerHTML = entete('Idées et bugs', 'Ce que les adhérents envoient depuis Profil → « Boîte à idées » et « Signaler un bug », et les conversations d\'annonces signalées (lien dans le détail : tu peux alors la lire). Chaque envoi part aussi par mail à contact@clocatennis.fr.') +
    '<div class="chips" id="rt-f" style="margin-bottom:12px"></div><div id="rt-l"><div class="skel"></div></div>';
  var filtres = function () {
    $('rt-f').innerHTML = [['ouverts', 'À traiter'], ['traite', 'Traités'], ['tous', 'Tout']].map(function (x) { return '<button class="chip' + (F.statut === x[0] ? ' on' : '') + '" data-rfs="' + x[0] + '">' + x[1] + '</button>'; }).join('') + ' · ' +
      [['', 'Tout'], ['idee', 'Idées'], ['bug', 'Bugs'], ['signalement', 'Signalements']].map(function (x) { return '<button class="chip' + (F.type === x[0] ? ' on' : '') + '" data-rft="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    all('[data-rfs]').forEach(function (b) { b.onclick = function () { F.statut = b.dataset.rfs; filtres(); charger(); }; });
    all('[data-rft]').forEach(function (b) { b.onclick = function () { F.type = b.dataset.rft; filtres(); charger(); }; });
  };
  var charger = function () {
    var r = sb.from('retours').select('*').order('cree_le', { ascending: false }).limit(300);
    if (F.statut === 'ouverts') r = r.in('statut', ['nouveau', 'lu']); else if (F.statut === 'traite') r = r.eq('statut', 'traite');
    if (F.type) r = r.eq('type', F.type);
    q(r).then(function (l) {
      $('rt-l').innerHTML = l.length ? '<div class="list">' + l.map(function (x) {
        var qui = [x.prenom, x.nom].filter(Boolean).join(' ');
        var mt = 'mailto:' + encodeURIComponent(x.email || '') + '?subject=' + encodeURIComponent('Re : ' + (x.type === 'bug' ? 'ton signalement' : 'ton idée') + ' (' + x.categorie + ')') + '&body=' + encodeURIComponent('Bonjour ' + (x.prenom || '') + ',\n\n\n\n—\nTon message : « ' + x.texte.slice(0, 500) + ' »');
        return '<div class="card" style="margin-bottom:10px;' + (x.statut === 'nouveau' ? 'border-left:4px solid var(--ac)' : '') + '"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:baseline">' +
          '<span><span class="badge ' + (x.type === 'idee' ? 'b-ac' : 'b-ko') + '">' + ({ bug: 'Bug', signalement: 'Conversation signalée' }[x.type] || 'Idée') + '</span> <b>' + esc(x.categorie) + '</b> · ' + esc(qui || 'Adhérent') + (x.statut === 'nouveau' ? ' <span class="badge b-ac">Nouveau</span>' : '') + '</span>' +
          '<span class="mut xs">' + esc(new Date(x.cree_le).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + (x.mail_envoye ? ' · mail envoyé' : ' · <span title="Le mail n\'est pas parti : vérifie les réglages SMTP de la fonction retour">pas de mail</span>') + '</span></div>' +
          '<div style="white-space:pre-wrap;margin:8px 0">' + esc(x.texte) + '</div>' +
          (x.contexte ? (x.type === 'signalement' ? '<span class="xs">' + esc(x.contexte.replace(/ : https:\/\/\S+$/, '')) + ' · <a href="' + esc((x.contexte.match(/https:\/\/\S+$/) || [''])[0]) + '" target="_blank" rel="noopener">Lire la conversation</a></span>' : '<details class="xs mut"><summary>Appareil</summary>' + esc(x.contexte) + '</details>') : '') +
          '<div class="chips" style="margin-top:8px">' + (x.email ? '<a class="btn sm line" href="' + mt + '">Répondre par mail</a>' : '') +
          (x.statut === 'nouveau' ? '<button class="btn sm ghost" data-rts="' + x.id + '|lu">Marquer lu</button>' : '') +
          (x.statut !== 'traite' ? '<button class="btn sm ok" data-rts="' + x.id + '|traite">Traité</button>' : '<button class="btn sm ghost" data-rts="' + x.id + '|lu">Rouvrir</button>') +
          '<button class="btn sm ko" data-rtd="' + x.id + '">Supprimer</button></div></div>';
      }).join('') + '</div>' : '<div class="card empty">' + (F.statut === 'ouverts' ? 'Rien à traiter pour l\'instant.' : 'Aucun retour.') + '</div>';
      all('[data-rts]').forEach(function (b) { b.onclick = function () { var v = b.dataset.rts.split('|'); q(sb.from('retours').update({ statut: v[1] }).eq('id', v[0])).then(function () { toast(v[1] === 'traite' ? 'Marqué traité' : 'Mis à jour'); charger(); }).catch(function () { toast('Action impossible'); }); }; });
      all('[data-rtd]').forEach(function (b) { b.onclick = function () { if (!confirm('Supprimer ce retour ?')) return; q(sb.from('retours').delete().eq('id', b.dataset.rtd)).then(function () { toast('Supprimé'); charger(); }).catch(function () { toast('Suppression impossible'); }); }; });
    }).catch(function () { $('rt-l').innerHTML = '<div class="card empty">Impossible de charger les retours.</div>'; });
  };
  filtres(); charger();
}

// ---------- Jeux et animations (One Point Slam, roi du terrain, montante-descendante, défis) ----------
// La logique des jeux est dans ../jeux-moteur.js (partagée avec l'écran du club ../ecran.html).
var JX = { onglet: 'jouer' };
function jxNomCourt(p) { return p.prenom + ' ' + String(p.nom || '').charAt(0).toUpperCase() + '.'; }
function jxErr(t) { return function (e) { toast(t + ((e && (e.message || e.code)) ? ' : ' + (e.message || e.code) : '')); }; }
function jxLocal(iso) { if (!iso) return ''; var d = new Date(iso); return isoJour(d) + 'T' + hhmm(d); }
function jxLienEcran(cle) { return new URL('../ecran.html?k=' + cle, location.href).href; }
// Soirée : écran des ateliers (pickleball, touch tennis, tombola) relié par un code court, et QR code d'enregistrement sans compte
function jxLienAteliers() { return new URL('../ateliers.html', location.href).href; }
function jxLienInsc(code) { return new URL('../soiree.html?c=' + encodeURIComponent(code), location.href).href; }
function jxQr(box, texte, taille) {
  var go = function () { try { box.innerHTML = ''; new QRCode(box, { text: texte, width: taille, height: taille, correctLevel: QRCode.CorrectLevel.M }); } catch (e) { box.textContent = texte; } };
  if (window.QRCode) return go();
  var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.onload = go; s.onerror = function () { box.textContent = texte; }; document.head.appendChild(s);
}
function jxCodeAteliers(JE) {
  if (!JE.cle_pilote) { toast('La base n\'est pas encore à jour pour les ateliers (script soiree-ateliers.sql)'); return; }
  var abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', a = new Uint32Array(6), c = '';
  crypto.getRandomValues(a); for (var i = 0; i < 6; i++) c += abc[a[i] % abc.length];
  var exp = new Date(Date.now() + 15 * 60000);
  q(sb.from('jeux').update({ code_ecran: c, code_ecran_exp: exp.toISOString() }).eq('id', JE.id)).then(function () {
    var lien = jxLienAteliers();
    panneau('Écran des ateliers', '<div class="stack" style="text-align:center"><p class="mut small" style="margin:0">Sur l\'ordinateur de l\'écran, ouvre</p><div style="font-size:22px;font-weight:700">' + esc(lien.replace(/^https?:\/\//, '').replace(/\.html$/, '')) + '</div><p class="mut small" style="margin:0">puis tape ce code :</p>' +
      '<div style="font-family:var(--disp,\'Barlow Condensed\',sans-serif);font-weight:800;font-size:64px;letter-spacing:.25em;line-height:1">' + c + '</div><p class="mut small" style="margin:0">Valable jusqu\'à ' + fmtH(exp) + '. Une fois relié, l\'écran le reste (même après un redémarrage).</p>' +
      '<p class="mut xs" style="margin:6px 0 0">Pickleball et touch tennis à gauche et à droite, tickets et tirage de la tombola en bas, QR code d\'enregistrement affiché. Les tickets du One Point Slam se comptent tout seuls : 1 par point gagné, 5 par manche gagnée.</p>' +
      '<div class="chips" style="justify-content:center"><a class="btn sm line" target="_blank" rel="noopener" href="' + esc(lien + '?p=' + JE.cle_pilote) + '">Ouvrir sur cet appareil</a></div></div>');
  }).catch(jxErr('Code impossible'));
}
// Tennis-fléchettes : écran du sas (lecture) et téléphone du bénévole à la cible (saisie), reliés à la soirée.
// Le téléphone scanne un QR code (aucun code à taper) ; l'écran s'ouvre d'un clic ou avec le code court sur un autre ordinateur.
function jxFlechettes(JE) {
  if (!JE.cle_pilote) { toast('La base n\'est pas encore à jour pour les ateliers (script soiree-ateliers.sql)'); return; }
  var abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', a = new Uint32Array(6), c = '';
  crypto.getRandomValues(a); for (var i = 0; i < 6; i++) c += abc[a[i] % abc.length];
  var exp = new Date(Date.now() + 15 * 60000), base = new URL('../flechettes.html', location.href).href;
  var lEcran = base + '?vue=ecran&p=' + JE.cle_pilote, lTel = base + '?p=' + JE.cle_pilote;
  q(sb.from('jeux').update({ code_ecran: c, code_ecran_exp: exp.toISOString() }).eq('id', JE.id)).then(function () {
    panneau('Tennis-fléchettes', '<div class="stack" style="text-align:center">' +
      '<b>1. Écran du sas</b><div class="chips" style="justify-content:center"><a class="btn sm line" target="_blank" rel="noopener" href="' + esc(lEcran) + '">Ouvrir l\'écran sur cet appareil</a></div>' +
      '<p class="mut small" style="margin:0">Sur un autre ordinateur : ouvre <b>clocatennis.fr/app/flechettes.html?vue=ecran</b> et tape le code <b style="letter-spacing:.15em">' + c + '</b> (valable jusqu\'à ' + fmtH(exp) + ').</p>' +
      '<hr style="width:100%;border:0;border-top:1px solid var(--line,#ddd)"><b>2. Téléphone du bénévole à la cible</b><p class="mut small" style="margin:0">Scanne ce QR code avec l\'appareil photo du téléphone : il est relié tout de suite, sans code.</p>' +
      '<div id="jf-qr" style="display:grid;place-items:center;background:#fff;padding:10px;border-radius:12px;width:max-content;margin:0 auto"></div>' +
      '<div class="chips" style="justify-content:center"><a class="btn sm line" target="_blank" rel="noopener" href="' + esc(lTel) + '">Ouvrir la saisie sur cet appareil</a></div>' +
      '<p class="mut xs" style="margin:0">Ne partage pas ce QR code : il permet de saisir les scores et compte pour la tombola.</p></div>', function () { jxQr($('jf-qr'), lTel, 220); });
  }).catch(jxErr('Code impossible'));
}
// Lots de la tombola gratuite : une ligne par lot, dans l'ordre du tirage (le 1er ticket tiré gagne le lot 1).
// Affichés seulement si la case est cochée : sur les téléphones (après le QR code) et sur l'écran au moment du tirage.
function jxLots(JE, apres) {
  if (JE.lots === undefined) { toast('La base n\'est pas encore à jour pour les lots (script soiree-tickets-lots.sql)'); return; }
  var L = JE.lots || { afficher: false, liste: [] };
  panneau('Lots de la tombola', '<div class="stack"><label class="check" style="display:flex;gap:8px;font-weight:600"><input type="checkbox" id="jl-on"' + (L.afficher ? ' checked' : '') + '> Afficher les lots sur les téléphones et sur l\'écran du tirage</label>' +
    '<label class="l">Un lot par ligne, dans l\'ordre du tirage<textarea class="f" id="jl-l" style="min-height:160px" placeholder="Ex.\nTube de balles\nBon cordage offert\nSac Tecnifibre">' + esc((L.liste || []).join('\n')) + '</textarea></label>' +
    '<p class="mut small" style="margin:0">Le premier ticket tiré gagne le lot 1, le deuxième le lot 2… Décoché, rien n\'apparaît : utile si tu veux garder la surprise ou si les lots ne sont pas encore prêts.</p>' +
    '<div><button class="btn" id="jl-ok">Enregistrer</button></div></div>', function () {
    $('jl-ok').onclick = function () {
      var nv = { afficher: $('jl-on').checked, liste: $('jl-l').value.split('\n').map(function (x) { return x.trim().slice(0, 80); }).filter(Boolean).slice(0, 40) };
      if (nv.afficher && !nv.liste.length) { toast('Ajoute au moins un lot, ou décoche l\'affichage'); return; }
      q(sb.from('jeux').update({ lots: nv }).eq('id', JE.id)).then(function () { JE.lots = nv; fermer(); toast(nv.afficher ? 'Lots enregistrés et affichés' : 'Lots enregistrés (non affichés)'); if (apres) apres(); }).catch(jxErr('Pas enregistré'));
    };
  });
}
function jxQrInsc(JE) {
  if (!JE.code_insc) { toast('La base n\'est pas encore à jour pour l\'enregistrement (script soiree-ateliers.sql)'); return; }
  var lien = jxLienInsc(JE.code_insc);
  panneau('QR code d\'enregistrement', '<div class="stack" style="text-align:center;align-items:center"><div id="jq-qr" style="background:#fff;padding:12px;border-radius:12px;line-height:0"></div>' +
    '<p style="margin:0;font-weight:600">Chacun scanne, s\'enregistre (et ses invités) et gagne 1 ticket de tombola.</p><p class="mut small" style="margin:0">Fonctionne sans compte, uniquement le jour de la soirée' + (JE.jour ? ' (' + esc(fmtJour(new Date(JE.jour + 'T12:00:00'))) + ')' : '') + '. Les adhérents sont reconnus par leur prénom et leur nom ; les autres sont enregistrés comme invités.</p>' +
    '<div class="mut xs" style="word-break:break-all">' + esc(lien) + '</div><div class="chips" style="justify-content:center"><button class="btn sm" id="jq-print">Imprimer l\'affichette</button><button class="btn sm ghost" id="jq-cp">Copier le lien</button></div></div>', function () {
    jxQr($('jq-qr'), lien, 220);
    $('jq-cp').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(lien) : Promise.reject()).then(function () { toast('Lien copié'); }).catch(function () { window.prompt('Lien d\'enregistrement', lien); }); };
    $('jq-print').onclick = function () {
      var w = window.open('', '_blank'); if (!w) { toast('Autorise les fenêtres pour imprimer'); return; }
      var img = $('jq-qr').querySelector('img,canvas'), src = img ? (img.tagName === 'CANVAS' ? img.toDataURL() : img.src) : '';
      w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Enregistre-toi</title><style>body{font-family:Arial,sans-serif;text-align:center;padding:40px;color:#0B3547}h1{font-size:54px;margin:0 0 6px;text-transform:uppercase}h2{font-size:26px;margin:0 0 30px;font-weight:600}img{width:420px;height:420px;image-rendering:pixelated}p{font-size:24px;margin:24px 0 0}.t{display:inline-block;background:#DDF901;padding:4px 14px;border-radius:999px;font-weight:700}</style></head><body><h1>Enregistre-toi</h1><h2>' + esc(JE.titre) + '</h2>' + (src ? '<img src="' + src + '" alt="QR code">' : '') + '<p>Scanne avec l\'appareil photo de ton téléphone.</p><p><span class="t">1 ticket de tombola offert</span> à chaque personne enregistrée</p><p style="font-size:16px;color:#5d6b78">' + esc(lien) + '</p><script>setTimeout(function(){window.print()},300)<\/script></body></html>');
      w.document.close();
    };
  });
}
function vueJeux(m, id) {
  var J = window.JEUX, F = J ? J.FORMATS : {};
  if (!J) { m.innerHTML = '<div class="card empty">Le module des jeux n\'a pas pu se charger. Recharge la page.</div>'; return; }
  if (!id) {
    m.innerHTML = '<a class="fil" href="#/fetes/animation">← Animations</a>' + entete('Jeux', 'One Point Slam, roi du terrain, montante-descendante, défis à points. Tu pilotes depuis ton téléphone, l\'écran du club affiche en direct.', '<button class="btn" id="jx-new">Nouveau jeu</button>') + '<div id="jx-l"><div class="skel"></div></div>';
    q(sb.from('jeux').select('id, titre, jour, format, joueurs, manches, archive').order('cree_le', { ascending: false })).then(function (l) {
      var actifs = l.filter(function (x) { return !x.archive; }), arch = l.filter(function (x) { return x.archive; });
      var carte = function (x) {
        var fini = (x.manches || []).filter(function (mm) { return mm.etat && mm.etat.statut === 'finie'; }).length;
        return '<a class="card hubc" href="#/fetes/jeux/' + x.id + '"><span class="hube">🎾</span><div style="min-width:0;flex:1"><b style="font-size:17px">' + esc(x.titre) + '</b><div class="mut small">' + (x.jour ? esc(fmtJour(new Date(x.jour + 'T12:00:00'))) + ' · ' : '') + esc((F[x.format] || {}).nom || x.format) + '</div><div class="small" style="margin-top:6px;font-weight:600;color:var(--ac)">' + (x.joueurs || []).length + ' joueur' + ((x.joueurs || []).length > 1 ? 's' : '') + ' · ' + fini + '/' + (x.manches || []).length + ' manche' + ((x.manches || []).length > 1 ? 's' : '') + ' jouée' + (fini > 1 ? 's' : '') + '</div></div><span class="mut" style="font-size:22px">›</span></a>';
      };
      $('jx-l').innerHTML = (actifs.length ? '<div class="hub">' + actifs.map(carte).join('') + '</div>' : '<div class="card empty">Aucun jeu pour l\'instant. Crée le premier avec « Nouveau jeu » : par exemple le One Point Slam de l\'apéro de Noël.</div>') +
        (arch.length ? '<h3 style="margin:22px 0 10px">Archivés</h3><div class="hub">' + arch.map(carte).join('') + '</div>' : '');
    }).catch(function (e) { $('jx-l').innerHTML = '<div class="card empty">Impossible de charger les jeux' + (e && e.message ? ' : ' + esc(e.message) : '') + '.</div>'; });
    $('jx-new').onclick = function () { jxFormulaire(null); };
    return;
  }
  var JE = null, timer = null;
  m.innerHTML = '<a class="fil" href="#/fetes/jeux">← Jeux</a><div id="jx-h"></div><div class="chips" id="jx-tabs" style="margin-bottom:14px"></div><div id="jx-c"><div class="skel"></div></div>';
  var nom = function (k) { var p = JE.joueurs.filter(function (x) { return x.k === k; })[0]; return p ? p.nom : '?'; };
  var gNom = function (ee) { return (ee.gagnants || [ee.gagnant]).map(function (k) { return nom(k); }).join(' & '); };
  var malus = function (k, i) { var t = J.malusDe(JE.manches, JE.config, k, i), ac = J.accDe(JE.manches[i] && JE.manches[i].etat, k); return (t ? ' <span class="badge b-warn">' + esc(t) + '</span>' : '') + (ac.length ? ' <span class="badge jx-acc" title="Accessoires à porter">🎭 ' + ac.map(esc).join(' + ') + '</span>' : ''); };
  var enregistrer = function (champs, quiet) {
    var row = champs || { manches: JE.manches, config: JE.config, actuelle: JE.actuelle };
    return q(sb.from('jeux').update(row).eq('id', JE.id)).catch(jxErr('Pas enregistré'));
  };
  // Les adhérents peuvent s'inscrire depuis l'appli pendant que tu pilotes : on relit la liste avant chaque modification
  var majJoueurs = function (fn) {
    return q(sb.from('jeux').select('joueurs').eq('id', JE.id).single()).then(function (r) {
      JE.joueurs = r.joueurs || []; var res = fn(JE.joueurs);
      return q(sb.from('jeux').update({ joueurs: JE.joueurs }).eq('id', JE.id)).then(function () { entetes(); if (JX.onglet === 'joueurs') joueurs(); return res; });
    }).catch(jxErr('Pas enregistré'));
  };
  var suivre = function () {
    if (location.hash.indexOf(JE.id) < 0) return;
    q(sb.from('jeux').select('joueurs, manches, actuelle').eq('id', JE.id).single()).then(function (r) {
      // L'écran One Point Slam peut aussi faire avancer le jeu (mode pilote) : on reprend son état pour ne jamais l'écraser
      var tape = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (!tape && r.manches && (JSON.stringify(r.manches) !== JSON.stringify(JE.manches) || (r.actuelle || 0) !== (JE.actuelle || 0))) {
        JE.manches = r.manches; JE.actuelle = r.actuelle; if (JX.onglet === 'jouer') jouer();
      }
      var avant = JE.joueurs.length; JE.joueurs = r.joueurs || [];
      if (JE.joueurs.length !== avant) { entetes(); if (JX.onglet !== 'jouer' || !JE.manches[JE.actuelle || 0].etat) vue(); if (JE.joueurs.length > avant) toast((JE.joueurs.length - avant) + ' inscription' + (JE.joueurs.length - avant > 1 ? 's' : '') + ' depuis l\'appli'); }
    }).catch(function () { }).then(function () { setTimeout(suivre, 2500); });
  };
  var plusTard = function () { clearTimeout(timer); timer = setTimeout(function () { enregistrer(); }, 600); };
  var entetes = function () {
    var lien = jxLienEcran(JE.cle);
    $('jx-h').innerHTML = entete(JE.titre, (JE.jour ? esc(fmtJour(new Date(JE.jour + 'T12:00:00'))) + ' · ' : '') + JE.joueurs.length + ' joueur' + (JE.joueurs.length > 1 ? 's' : '') + ' · ' + JE.manches.length + ' manche' + (JE.manches.length > 1 ? 's' : '') + (JE.insc_appli && JE.insc_ouvre_le ? ' · carte dans l\'appli dès le ' + esc(fmtJ(new Date(JE.insc_ouvre_le))) + ' à ' + fmtH(new Date(JE.insc_ouvre_le)) + (JE.public_cible === 'tous' ? '' : ' (adultes)') : ''),
      '<button class="btn sm ghost" id="jx-arch">' + (JE.archive ? 'Désarchiver' : 'Archiver') + '</button><button class="btn sm ko" id="jx-del">Supprimer le jeu</button><a class="btn sm line" href="' + esc(lien.replace('/ecran.html?', '/ecran-slam.html?')) + '" target="_blank" rel="noopener">Écran One Point Slam (sas)</a><a class="btn sm line" href="' + esc(lien) + '" target="_blank" rel="noopener">Ouvrir l\'écran du club</a><a class="btn sm line" href="' + esc(lien + '&vue=prochains') + '" target="_blank" rel="noopener">Petit écran : prochains matchs</a><button class="btn sm ghost" id="jx-cp">Copier le lien de l\'écran</button><button class="btn sm line" id="jx-at">Écran des ateliers (pickleball, touch, tombola)</button><button class="btn sm line" id="jx-fl">Fléchettes (écran + téléphone)</button><button class="btn sm line" id="jx-qr">QR code d\'enregistrement</button><button class="btn sm line" id="jx-lots">Lots de la tombola' + (JE.lots && JE.lots.afficher ? ' · affichés' : '') + '</button>');
    $('jx-del').onclick = function () { if (confirm('Supprimer définitivement « ' + JE.titre + ' », ses joueurs et ses résultats ? La carte disparaît aussi de l\'appli.')) q(sb.from('jeux').delete().eq('id', JE.id)).then(function () { toast('Jeu supprimé'); location.hash = '#/fetes/jeux'; }).catch(jxErr('Suppression impossible')); };
    $('jx-arch').onclick = function () { var v = !JE.archive; q(sb.from('jeux').update({ archive: v }).eq('id', JE.id)).then(function () { JE.archive = v; toast(v ? 'Jeu archivé : la carte de l\'appli et l\'écran sont coupés' : 'Jeu désarchivé'); entetes(); }).catch(jxErr('Action impossible')); };
    $('jx-at').onclick = function () { jxCodeAteliers(JE); };
    $('jx-fl').onclick = function () { jxFlechettes(JE); };
    $('jx-qr').onclick = function () { jxQrInsc(JE); };
    $('jx-lots').onclick = function () { jxLots(JE, entetes); };
    $('jx-cp').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(lien) : Promise.reject()).then(function () { toast('Lien copié : ouvre-le sur l\'ordi ou la TV du club'); }).catch(function () { window.prompt('Lien de l\'écran', lien); }); };
    $('jx-tabs').innerHTML = [['jouer', 'Jouer'], ['joueurs', 'Joueurs (' + JE.joueurs.length + ')'], ['reglages', 'Réglages']].map(function (x) { return '<button class="chip' + (JX.onglet === x[0] ? ' on' : '') + '" data-jxt="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    all('[data-jxt]').forEach(function (b) { b.onclick = function () { JX.onglet = b.dataset.jxt; entetes(); vue(); }; });
  };
  var vue = function () { ({ jouer: jouer, joueurs: joueurs, reglages: reglages })[JX.onglet](); };
  var C = function () { return $('jx-c'); };

  // ----- Jouer -----
  var jouer = function () {
    var i = Math.min(JE.actuelle || 0, JE.manches.length - 1), M = JE.manches[i], e = M.etat, fmt = (e && e.fmt) || M.fmt || JE.format;
    var chips = JE.manches.map(function (mm, j) {
      var g = mm.etat && mm.etat.statut === 'finie' ? ' · ' + esc(gNom(mm.etat)) : mm.etat ? ' · en cours' : '';
      return '<button class="chip' + (j === i ? ' on' : '') + '" data-jxm="' + j + '">' + esc(J.nomManche(mm, j)) + g + '</button>';
    }).join('') + '<button class="chip" id="jx-add" title="Ajouter une manche">+ Manche</button>';
    var h = '<div class="chips" style="margin-bottom:12px">' + chips + '</div>';
    h += '<div class="card" style="margin-bottom:12px;display:flex;gap:10px;flex-wrap:wrap;align-items:end"><label class="l" style="flex:1;min-width:180px">Titre de la manche<input class="f" id="jx-ti" maxlength="40" value="' + esc(M.titre || '') + '" placeholder="Manche ' + (i + 1) + '"></label><label class="l" style="flex:1;min-width:200px">À gagner (affiché sur l\'écran)<input class="f" id="jx-lot" maxlength="80" value="' + esc(M.lot || '') + '" placeholder="Ex. un tube de balles"></label>' +
      (!e ? '<label class="l" style="min-width:200px">Format de la manche<select class="f" id="jx-fmt">' + Object.keys(F).map(function (k) { return '<option value="' + k + '"' + (k === fmt ? ' selected' : '') + '>' + esc(F[k].nom) + '</option>'; }).join('') + '</select></label>' : '<span class="badge">' + esc(F[fmt].nom) + '</span>') + '</div>';
    if (!e) {
      var avec = JE.joueurs.filter(function (p) { return J.malusDe(JE.manches, JE.config, p.k, i); });
      h += '<div class="card stack"><b>Prêt pour le tirage</b><div class="mut small">' + esc(F[fmt].desc) + '</div><div class="small jx-regles"><b>Règles · ' + esc(J.nomManche(M, i)) + '</b><br>' + (J.resumeRegles(J.regles(M, JE.config)).map(esc).join('<br>') || 'Aucun malus : on joue normalement.') + ' <button type="button" class="btn sm line" data-jxreg="1" style="margin-left:4px">Modifier</button></div><div class="small">' + JE.joueurs.length + ' joueur' + (JE.joueurs.length > 1 ? 's' : '') + ' inscrit' + (JE.joueurs.length > 1 ? 's' : '') + (avec.length ? ' · avec malus : ' + avec.map(function (p) { return esc(p.nom) + malus(p.k, i); }).join(', ') : '') + '</div>' +
        ((fmt === 'ops' || fmt === 'roi' || fmt === 'ops2') ? '<div class="chips" role="radiogroup" aria-label="Prochain adversaire">' + [['liste', 'Ordre tiré au sort au départ', 'tout le monde voit qui passe après'], ['surprise', 'Adversaire tiré au hasard à chaque point', 'surprise jusqu\'au dernier moment']].map(function (x) { return '<button class="chip' + ((M.mode || 'liste') === x[0] ? ' on' : '') + '" data-jxmo="' + x[0] + '" title="' + x[2] + '">' + x[1] + '</button>'; }).join('') + '</div>' : '') + '<div><button class="btn ok" id="jx-tirage"' + (JE.joueurs.length < (fmt === 'ops2' ? 4 : 2) ? ' disabled' : '') + '>Lancer le tirage au sort</button>' + (JE.joueurs.length < (fmt === 'ops2' ? 4 : 2) ? ' <span class="mut small">Ajoute au moins ' + (fmt === 'ops2' ? 4 : 2) + ' joueurs dans l\'onglet Joueurs.</span>' : '') + '</div></div>';
    } else if (e.statut === 'finie') {
      var c = J.classement(e);
      h += '<div class="card jx-court" style="text-align:center"><div class="jx-lbl">Vainqueur · ' + esc(J.nomManche(M, i)) + '</div><div class="jx-big">' + esc(gNom(e)) + '</div>' +
        (e.best ? '<div>Plus longue série : <b>' + esc(nom(e.best.k)) + '</b> · ' + e.best.n + ' point' + (e.best.n > 1 ? 's' : '') + ' d\'affilée</div>' : '') +
        (M.lot ? '<div style="margin-top:6px">Remporte : <b>' + esc(M.lot) + '</b></div>' : '') +
        (J.malusDe(JE.manches, JE.config, e.gagnant, i + 1) ? '<div style="margin-top:8px"><span class="badge b-warn">Prochaine manche : ' + esc(J.malusDe(JE.manches, JE.config, e.gagnant, i + 1)) + '</span></div>' : '') + '</div>' +
        '<div class="card" style="margin-top:12px"><b>Classement</b><div class="list" style="margin-top:6px">' + c.slice(0, 10).map(function (x, n) { return '<div class="it"><span>' + (n + 1) + '. ' + esc(nom(x.k)) + '</span><span class="mut small">' + esc(x.txt) + '</span></div>'; }).join('') + '</div></div>' +
        '<div class="chips" style="margin-top:12px"><button class="btn sm ghost" id="jx-undo">Annuler la fin de manche</button>' + (i < JE.manches.length - 1 ? '<button class="btn sm" id="jx-next">Manche ' + (i + 2) + ' →</button>' : '') + '</div>';
    }
    // Joueur pas disponible : reculer d'une place, mettre en attente, puis « Présent » (ou forfait)
    var dispoBtns = function (k, n) {
      if (!e || e.statut !== 'en_cours') return '';
      var b = '';
      if (n < e.file.length - 1) b += '<button class="btn sm ghost" data-jxrec="' + esc(k) + '" title="Il passe après le suivant">Reculer</button>';
      if (fmt === 'ops2' || e.file.length > 1) b += '<button class="btn sm ghost" data-jxatt="' + esc(k) + '" title="Il sort de la file jusqu\'à ce que tu le dises présent">Pas là</button>';
      return b ? '<span style="display:flex;gap:6px;flex-shrink:0">' + b + '</span>' : '';
    };
    var carteAttente = function () {
      if (!e || e.statut !== 'en_cours' || !(fmt === 'ops' || fmt === 'roi' || fmt === 'ops2')) return '';
      var A = e.attente || [];
      var surprise = e.mode === 'surprise' && e.file.length > (fmt === 'ops2' ? 0 : 1) ? '<div class="mut small" style="margin-top:6px">Pas là : ' + e.file.map(function (k) { return '<button class="btn sm ghost" data-jxatt="' + esc(k) + '" style="margin:2px">' + esc(nom(k)) + '</button>'; }).join('') + '</div>' : '';
      return '<div class="card" style="margin-top:12px"><b>En attente</b> <span class="mut small">· joueurs pas disponibles, ils reviennent comme prochain challenger quand tu touches « Présent »' + (fmt === 'roi' ? '' : ' (si la file se vide, ils sont rappelés automatiquement)') + '</span>' +
        '<div class="list" style="margin-top:6px">' + (A.length ? A.map(function (k) { return '<div class="it"><span>' + esc(nom(k)) + '</span><span style="display:flex;gap:6px"><button class="btn sm ok" data-jxpre="' + esc(k) + '">Présent</button><button class="btn sm ko" data-jxfor="' + esc(k) + '">Forfait</button></span></div>'; }).join('') : '<div class="it mut small">Personne.</div>') + '</div>' + surprise + '</div>' +
        // Retardataires : joueurs de la soirée pas encore dans cette manche, ou nouveau nom tapé ici ; ils entrent en fin de file
        (function () {
          var hors = JE.joueurs.filter(function (p) { return (e.ordre || []).indexOf(p.k) < 0; });
          return '<div class="card" style="margin-top:12px"><b>Retardataire</b> <span class="mut small">· il entre dans la manche en cours, à la fin de l\'ordre de passage</span>' +
            (hors.length ? '<div style="margin-top:6px">' + hors.map(function (p) { return '<button class="btn sm line" data-jxret="' + esc(p.k) + '" style="margin:2px">+ ' + esc(p.nom) + (p.hors_ops ? ' <span class="mut xs">(pas coché Slam)</span>' : '') + '</button>'; }).join('') + '</div>' : '') +
            '<div style="display:flex;gap:8px;margin-top:8px"><input class="f" id="jx-retn" maxlength="40" placeholder="Nouveau nom (prénom + initiale)"><button class="btn sm" id="jx-reta">Ajouter et faire jouer</button></div></div>';
        })();
    };
    if (!e || e.statut === 'finie') {
    } else if (fmt === 'ops2') {
      var ms = J.malusSerie(J.regles(M, JE.config), e.serie);
      var anc = function (l) { if (l.length < 2) return ''; var a0 = e.arr[l[0]] || 0, a1 = e.arr[l[1]] || 0; return a0 === a1 ? 'si elle perd : tirage au sort' : 'si elle perd, sort : ' + nom(a0 < a1 ? l[0] : l[1]); };
      var eqB = function (l, cote, lbl) { return '<button class="jx-pick" data-jxw="' + cote + '"><span class="jx-lbl">' + lbl + '</span>' + l.map(function (k) { return '<span class="jx-nom jx-nom2">' + esc(nom(k)) + '</span>' + malus(k, i) + (cote === 'champ' && ms ? ' <span class="badge b-ko">Série ' + e.serie + ' : ' + esc(ms) + '</span>' : ''); }).join('') + '<span class="jx-lbl" style="text-transform:none;letter-spacing:0">' + esc(anc(l)) + '</span><span class="jx-tap">Gagnant</span></button>'; };
      h += '<div class="card jx-court"><div class="jx-vs">' + eqB(e.eqA, 'champ', 'Sur le terrain') + '<span class="jx-x">VS</span>' + eqB(e.eqB, 'chal', 'Challengers') + '</div>' +
        (e.sortie ? '<div style="text-align:center;margin-top:12px">Dernier sortant : <b>' + esc(nom(e.sortie.k)) + '</b> ' + (e.sortie.tirage ? '(tirage au sort)' : '(le plus ancien)') + '</div>' : '') +
        '<div style="text-align:center;margin-top:8px">Série : <b>' + e.serie + '</b>' + (e.best ? ' · record ' + esc(nom(e.best.k)) + ' & ' + esc(nom(e.best.k2)) + ' (' + e.best.n + ')' : '') + ' · ' + e.file.length + ' à entrer</div></div>' +
        '<div class="chips" style="margin:12px 0"><button class="btn sm ghost" id="jx-undo"' + (e.hist && e.hist.length ? '' : ' disabled') + '>Annuler le dernier point</button><button class="btn sm ok" id="jx-fin">Terminer la manche</button><button class="btn sm ko" id="jx-redraw">Refaire le tirage</button></div>' +
        (e.mode === 'surprise' ? '<div class="card"><b>Le joueur qui entre est tiré au hasard</b> <span class="mut small">parmi : ' + e.file.map(function (k) { return esc(nom(k)) + malus(k, i); }).join(', ') + '</span></div>'
          : '<div class="card"><b>Entrent ensuite</b><div class="list" style="margin-top:6px">' + e.file.map(function (k, n) { return '<div class="it"><span>' + (n + 1) + '. ' + esc(nom(k)) + (n === 0 ? ' <span class="badge b-ac">entre au prochain point</span>' : '') + malus(k, i) + '</span>' + dispoBtns(k, n) + '</div>'; }).join('') + (e.file.length ? '' : '<div class="it mut small">Plus personne : le prochain point désigne les vainqueurs.</div>') + '</div></div>') +
        (e.out.length ? '<div class="card" style="margin-top:12px"><span class="mut small">Éliminés : ' + e.out.map(function (k) { return esc(nom(k)); }).join(', ') + '</span></div>' : '');
    } else if (fmt === 'ops' || fmt === 'roi') {
      var ch = e.file[0];
      h += '<div class="card jx-court"><div class="jx-vs"><button class="jx-pick" data-jxw="champ"><span class="jx-lbl">Sur le terrain</span><span class="jx-nom">' + esc(nom(e.champ)) + '</span>' + malus(e.champ, i) + (J.malusSerie(J.regles(M, JE.config), e.serie) ? ' <span class="badge b-ko">Série ' + e.serie + ' : ' + esc(J.malusSerie(J.regles(M, JE.config), e.serie)) + '</span>' : '') + '<span class="jx-tap">Gagnant</span></button><span class="jx-x">VS</span>' +
        '<button class="jx-pick" data-jxw="chal"><span class="jx-lbl">Challenger</span><span class="jx-nom">' + esc(nom(ch)) + '</span>' + malus(ch, i) + '<span class="jx-tap">Gagnant</span></button></div>' +
        '<div style="text-align:center;margin-top:12px">Série : <b>' + e.serie + '</b>' + (e.best ? ' · record ' + esc(nom(e.best.k)) + ' (' + e.best.n + ')' : '') + (fmt === 'ops' ? ' · reste ' + e.file.length + ' challenger' + (e.file.length > 1 ? 's' : '') : '') + '</div></div>' +
        '<div class="chips" style="margin:12px 0"><button class="btn sm ghost" id="jx-undo"' + (e.hist && e.hist.length ? '' : ' disabled') + '>Annuler le dernier point</button>' + (fmt === 'roi' ? '<button class="btn sm ok" id="jx-fin">Terminer la manche</button>' : '') + '<button class="btn sm ko" id="jx-redraw">Refaire le tirage</button></div>' +
        (e.mode === 'surprise' ? '<div class="card"><b>Adversaire suivant tiré au hasard</b> <span class="mut small">' + (e.file.length > 1 ? 'parmi ' + (e.file.length - 1) + ' : ' : 'dernier challenger') + e.file.slice(1).map(function (k) { return esc(nom(k)) + malus(k, i); }).join(', ') + '</span>' + (fmt === 'ops' && e.out.length ? '<div class="mut small" style="margin-top:6px">Éliminés : ' + e.out.map(function (k) { return esc(nom(k)); }).join(', ') + '</div>' : '') + '</div>' : '<div class="card"><b>' + (fmt === 'ops' ? 'Ordre de passage' : 'File d\'attente') + '</b><div class="list" style="margin-top:6px">' +
        e.file.map(function (k, n) { return '<div class="it"><span>' + (n + 1) + '. ' + esc(nom(k)) + (n === 0 ? ' <span class="badge b-ac">au service</span>' : '') + malus(k, i) + '</span>' + (fmt === 'roi' ? '<span class="mut small">' + (e.pts[k] || 0) + ' pt' + ((e.pts[k] || 0) > 1 ? 's' : '') + '</span>' : '') + dispoBtns(k, n) + '</div>'; }).join('') +
        (fmt === 'ops' && e.out.length ? '<div class="it mut small">Éliminés : ' + e.out.map(function (k) { return esc(nom(k)); }).join(', ') + '</div>' : '') + '</div></div>');
    } else if (fmt === 'montante') {
      h += '<div class="card"><b>Tour ' + e.tour + '</b> <span class="mut small">· touche le gagnant de chaque terrain, puis valide le tour</span><div class="stack" style="margin-top:10px">' +
        e.terrains.map(function (t, n) { return '<div class="jx-ter"><span class="jx-tn">T' + (n + 1) + '</span>' + t.map(function (k) { return '<button class="jx-pick sm' + (e.choix[n] === k ? ' on' : '') + '" data-jxc="' + n + '|' + esc(k) + '"><span class="jx-nom">' + esc(nom(k)) + '</span>' + malus(k, i) + '</button>'; }).join('<span class="jx-x">vs</span>') + '</div>'; }).join('') + '</div>' +
        (e.banc.length ? '<div class="mut small" style="margin-top:10px">Sur le banc : ' + e.banc.map(function (k) { return esc(nom(k)); }).join(', ') + '</div>' : '') + '</div>' +
        '<div class="chips" style="margin:12px 0"><button class="btn sm" id="jx-tour"' + (J.tourPret(e) ? '' : ' disabled') + '>Valider le tour</button><button class="btn sm ghost" id="jx-undo"' + (e.hist && e.hist.length ? '' : ' disabled') + '>Annuler le tour</button><button class="btn sm ok" id="jx-fin">Terminer la manche</button><button class="btn sm ko" id="jx-redraw">Refaire le tirage</button></div>' +
        '<div class="card"><b>Victoires</b><div class="list" style="margin-top:6px">' + J.classement(e).map(function (x, n) { return '<div class="it"><span>' + (n + 1) + '. ' + esc(nom(x.k)) + '</span><span class="mut small">' + esc(x.txt) + '</span></div>'; }).join('') + '</div></div>';
    } else if (fmt === 'defis') {
      h += '<div class="card" style="overflow-x:auto"><table class="t"><thead><tr><th>Joueur</th>' + e.defis.map(function (d) { return '<th>' + esc(d) + '</th>'; }).join('') + '<th>Total</th></tr></thead><tbody>' +
        e.ordre.map(function (k) { return '<tr><td>' + esc(nom(k)) + malus(k, i) + '</td>' + e.defis.map(function (d, n) { var v = e.scores[k][n]; return '<td><input class="f" style="width:72px" type="number" inputmode="numeric" data-jxs="' + esc(k) + '|' + n + '" value="' + (v == null ? '' : v) + '"></td>'; }).join('') + '<td><b data-jxtot="' + esc(k) + '">' + J.total(e, k) + '</b></td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="chips" style="margin-top:12px"><button class="btn sm ok" id="jx-fin">Terminer la manche</button><button class="btn sm ko" id="jx-redraw">Recommencer</button></div>';
    }
    h += carteAttente();
    // Palmarès
    var fins = JE.manches.map(function (mm, j) { return [mm, j]; }).filter(function (x) { return x[0].etat && x[0].etat.statut === 'finie'; });
    if (fins.length) h += '<div class="card" style="margin-top:12px"><b>Palmarès</b><div class="list" style="margin-top:6px">' + fins.map(function (x) { var ee = x[0].etat; return '<div class="it"><span>' + esc(J.nomManche(x[0], x[1])) + ' · <b>' + esc(gNom(ee)) + '</b>' + (x[0].lot ? ' · ' + esc(x[0].lot) : '') + '</span><span class="mut small">' + (ee.best ? 'série : ' + esc(nom(ee.best.k)) + ' (' + ee.best.n + ')' : esc(F[ee.fmt].court)) + '</span></div>'; }).join('') + '</div></div>';
    C().innerHTML = h;

    var maj = function (ne) { JE.manches[i].etat = ne; enregistrer(); jouer(); };
    all('[data-jxm]').forEach(function (b) { b.onclick = function () { JE.actuelle = +b.dataset.jxm; enregistrer({ actuelle: JE.actuelle }); jouer(); }; });
    all('[data-jxreg]').forEach(function (b) { b.onclick = function () { JX.onglet = 'reglages'; JX.manche = i; entetes(); vue(); }; });
    $('jx-add').onclick = function () { var der = JE.manches[JE.manches.length - 1]; JE.manches.push({ fmt: der ? der.fmt : JE.format, lot: '', titre: '', regles: der && der.regles ? JSON.parse(JSON.stringify(der.regles)) : undefined }); JE.actuelle = JE.manches.length - 1; enregistrer(); entetes(); jouer(); };
    $('jx-lot').oninput = function () { M.lot = this.value; plusTard(); };
    $('jx-ti').oninput = function () { M.titre = this.value.trim(); plusTard(); };
    $('jx-ti').onchange = function () { jouer(); };
    all('[data-jxmo]').forEach(function (b) { b.onclick = function () { M.mode = b.dataset.jxmo; enregistrer(); jouer(); }; });
    if ($('jx-fmt')) $('jx-fmt').onchange = function () { M.fmt = this.value; enregistrer(); jouer(); };
    if ($('jx-tirage')) $('jx-tirage').onclick = function () { maj(J.demarrer(M.fmt || JE.format, JE.joueurs.filter(function (p) { return !p.hors_ops; }).map(function (p) { return p.k; }), JE.config, M.mode)); toast('Tirage fait : premier match sur le terrain'); };
    all('[data-jxret]').forEach(function (b) { b.onclick = function () { maj(J.ajouterEnCours(e, b.dataset.jxret)); toast(nom(b.dataset.jxret) + ' entre dans la manche (fin de file)'); }; });
    if ($('jx-reta')) $('jx-reta').onclick = function () {
      var n = $('jx-retn').value.trim().slice(0, 40); if (!n) return;
      var k = 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      majJoueurs(function (l) { var base = n, c = 2; while (l.some(function (p) { return p.nom === n; })) n = base + ' (' + (c++) + ')'; l.push({ k: k, nom: n, pid: null }); return true; })
        .then(function () { maj(J.ajouterEnCours(JE.manches[i].etat, k)); toast(n + ' ajouté et entre dans la manche'); });
    };
    all('[data-jxrec]').forEach(function (b) { b.onclick = function () { maj(J.reculer(e, b.dataset.jxrec)); toast(nom(b.dataset.jxrec) + ' recule d\'une place'); }; });
    all('[data-jxatt]').forEach(function (b) { b.onclick = function () { maj(J.enAttente(e, b.dataset.jxatt)); toast(nom(b.dataset.jxatt) + ' est en attente'); }; });
    all('[data-jxpre]').forEach(function (b) { b.onclick = function () { maj(J.present(e, b.dataset.jxpre)); toast(nom(b.dataset.jxpre) + ' revient : prochain challenger'); }; });
    all('[data-jxfor]').forEach(function (b) { b.onclick = function () { if (confirm(nom(b.dataset.jxfor) + ' quitte la manche (forfait, sans point) ?')) maj(J.forfait(e, b.dataset.jxfor)); }; });
    all('[data-jxw]').forEach(function (b) { b.onclick = function () { var ne = J.point(e, b.dataset.jxw, J.regles(M, JE.config)); var msg = []; if (ne.sortie) msg.push(nom(ne.sortie.k) + ' sort' + (ne.sortie.tirage ? ' (tirage au sort)' : ' (le plus ancien)')); if (ne.dernierAcc) msg.push(nom(ne.dernierAcc.k) + ' enfile : ' + ne.dernierAcc.t); if (msg.length) toast(msg.join(' · ')); maj(ne); }; });
    all('[data-jxc]').forEach(function (b) { b.onclick = function () { var v = b.dataset.jxc.split('|'); J.choisir(e, +v[0], v.slice(1).join('|')); maj(e); }; });
    if ($('jx-tour')) $('jx-tour').onclick = function () { maj(J.validerTour(e, J.regles(M, JE.config))); };
    if ($('jx-undo')) $('jx-undo').onclick = function () { maj(J.annuler(e)); };
    if ($('jx-fin')) $('jx-fin').onclick = function () { if (confirm('Terminer « ' + J.nomManche(M, i) + ' » maintenant ? Le premier du classement la gagne.')) maj(J.terminer(e)); };
    if ($('jx-redraw')) $('jx-redraw').onclick = function () { if (confirm('Effacer cette manche et refaire le tirage ?')) { delete M.etat; enregistrer(); jouer(); } };
    if ($('jx-next')) $('jx-next').onclick = function () { JE.actuelle = i + 1; enregistrer({ actuelle: JE.actuelle }); jouer(); };
    all('[data-jxs]').forEach(function (inp) { inp.oninput = function () { var v = inp.dataset.jxs.split('|'), k = v[0]; J.noter(e, k, +v[1], inp.value); var t = document.querySelector('[data-jxtot="' + k + '"]'); if (t) t.textContent = J.total(e, k); plusTard(); }; });
  };

  // ----- Joueurs -----
  var joueurs = function () {
    var enJeu = {}; JE.manches.forEach(function (mm) { if (mm.etat && mm.etat.statut === 'en_cours') (mm.etat.ordre || []).forEach(function (k) { enJeu[k] = 1; }); });
    C().innerHTML = '<div class="card stack" style="margin-bottom:12px"><b>Ajouter un adhérent</b>' + CHERCHEUR + '</div>' +
      '<div class="card stack" style="margin-bottom:12px"><b>Ajouter un invité ou plusieurs noms</b><textarea class="f" id="jx-noms" placeholder="Un nom par ligne (conjoints, amis, joueurs pas encore dans l\'appli)"></textarea><div><button class="btn sm" id="jx-addn">Ajouter</button></div></div>' +
      '<div class="card"><b>' + JE.joueurs.length + ' joueur' + (JE.joueurs.length > 1 ? 's' : '') + '</b><div class="list" style="margin-top:6px">' + (JE.joueurs.length ? JE.joueurs.map(function (p) {
        return '<div class="it"><span>' + esc(p.nom) + ' ' + (p.appli ? '<span class="badge b-ok">inscrit par l\'appli</span>' : p.src === 'qr' ? '<span class="badge b-ok">QR code' + (p.pid ? ' · adhérent' : ' · invité') + '</span>' : p.src === 'ecran' ? '<span class="badge">écran des ateliers' + (p.pid ? ' · adhérent' : '') + '</span>' : p.pid ? '<span class="badge">adhérent</span>' : '<span class="badge">invité</span>') + (p.hors_ops ? ' <span class="badge b-warn">pas au One Point Slam</span>' : '') + (enJeu[p.k] ? ' <span class="badge b-ac">dans la manche en cours</span>' : '') + '</span><span style="display:flex;gap:6px"><button class="btn sm ghost" data-jxops="' + esc(p.k) + '" title="Participe au tirage du One Point Slam ou non">' + (p.hors_ops ? 'Mettre au OPS' : 'Retirer du OPS') + '</button><button class="btn sm ko" data-jxd="' + esc(p.k) + '"' + (enJeu[p.k] ? ' disabled title="Termine ou refais la manche en cours d\'abord"' : '') + '>Retirer</button></span></div>';
      }).join('') : '<div class="it mut">Personne pour l\'instant.</div>') + '</div></div>' +
      '<p class="mut xs" style="margin-top:10px">Les joueurs ajoutés pendant une manche jouent à partir de la manche suivante, ou tout de suite avec « Retardataire » dans l\'onglet Jouer.</p>';
    var ajouter = function (n, pid) {
      n = String(n || '').trim().slice(0, 40); if (!n) return false;
      if (pid && JE.joueurs.some(function (p) { return p.pid === pid; })) { toast(n + ' est déjà inscrit'); return false; }
      var base = n, c = 2; while (JE.joueurs.some(function (p) { return p.nom === n; })) n = base + ' (' + (c++) + ')';
      JE.joueurs.push({ k: 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nom: n, pid: pid || null }); return true;
    };
    chargerPers().then(function () {
      chercheurPers(C(), function (p) { majJoueurs(function () { return ajouter(jxNomCourt(p), p.id); }).then(function (ok) { if (ok) toast(jxNomCourt(p) + ' ajouté'); }); }, function (p) { return p.actif !== false; });
    });
    $('jx-addn').onclick = function () { var l = $('jx-noms').value.split('\n'); majJoueurs(function () { var n = 0; l.forEach(function (x) { if (ajouter(x)) n++; }); return n; }).then(function (n) { if (n) toast(n + ' joueur' + (n > 1 ? 's' : '') + ' ajouté' + (n > 1 ? 's' : '')); }); };
    all('[data-jxd]').forEach(function (b) { b.onclick = function () { majJoueurs(function (l) { JE.joueurs = l.filter(function (p) { return p.k !== b.dataset.jxd; }); }); }; });
    all('[data-jxops]').forEach(function (b) { b.onclick = function () { majJoueurs(function (l) { l.forEach(function (p) { if (p.k === b.dataset.jxops) { if (p.hors_ops) delete p.hors_ops; else p.hors_ops = true; } }); }); }; });
  };

  // ----- Réglages -----
  var reglages = function () {
    var cf = JE.config;
    C().innerHTML = '<div class="card stack"><label class="l">Nom du jeu<input class="f" id="jr-t" maxlength="80" value="' + esc(JE.titre) + '"></label>' +
      '<div class="row2"><label class="l">Date<input class="f" type="date" id="jr-j" value="' + esc(JE.jour || '') + '"></label><label class="l">Format par défaut des manches<select class="f" id="jr-f">' + Object.keys(F).map(function (k) { return '<option value="' + k + '"' + (k === JE.format ? ' selected' : '') + '>' + esc(F[k].nom) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="card" style="background:var(--soft);border:0"><label class="check" style="display:flex;gap:8px;font-weight:600"><input type="checkbox" id="jr-ia"' + (JE.insc_appli ? ' checked' : '') + '> Carte d\'inscription dans l\'appli (comme la fête de Noël)</label>' +
      '<div class="row2" style="margin-top:10px"><label class="l">Apparaît le<input class="f" type="datetime-local" id="jr-io" value="' + esc(jxLocal(JE.insc_ouvre_le) || (JE.jour ? JE.jour + 'T18:30' : '')) + '"></label><label class="l">Disparaît le (vide = fin de journée)<input class="f" type="datetime-local" id="jr-if" value="' + esc(jxLocal(JE.insc_ferme_le)) + '"></label></div>' +
      '<div class="row2" style="margin-top:10px"><label class="l">Qui peut s\'inscrire<select class="f" id="jr-pc"><option value="adultes"' + (JE.public_cible !== 'tous' ? ' selected' : '') + '>Adultes uniquement</option><option value="tous"' + (JE.public_cible === 'tous' ? ' selected' : '') + '>Tout le club</option></select></label><label class="l">Lieu (affiché sur la carte)<input class="f" id="jr-li" maxlength="60" value="' + esc(JE.lieu || '') + '" placeholder="Ex. Couvert 1"></label></div></div>' +
      '<div class="card stack" style="background:var(--soft);border:0;gap:8px" id="jr-ag"></div>' +
      '<div class="stack" style="gap:6px"><b>Règles de chaque manche</b><span class="mut xs">Choisis la manche, puis ses malus et accessoires. Une manche déjà jouée garde ses résultats.</span><div id="jr-rg"></div></div>' +
      '<div class="row2"><label class="l">Terrains (montante-descendante)<input class="f" type="number" min="1" max="7" id="jr-te" value="' + (cf.terrains || 2) + '"></label><label class="l">Défis (une ligne par défi)<textarea class="f" id="jr-d" style="min-height:70px">' + esc((cf.defis || ['Cible', 'Service', 'Précision']).join('\n')) + '</textarea></label></div>' +
      '<div class="chips"><button class="btn" id="jr-ok">Enregistrer</button><button class="btn ghost" id="jr-ar">' + (JE.archive ? 'Désarchiver' : 'Archiver le jeu') + '</button><button class="btn ko" id="jr-sup">Supprimer</button></div>' +
      '<p class="mut xs">Archiver coupe aussi l\'écran du club. Tu peux dupliquer un jeu pour réutiliser les réglages et les joueurs une autre fois.</p><div><button class="btn sm line" id="jr-dup">Dupliquer ce jeu</button></div></div>';
    jxAgenda($('jr-ag'), JE, enregistrer);
    var ED = jxEditeurManches($('jr-rg'), JE.manches.map(function (M) { return Object.assign({}, M.regles || cf, { titre: M.titre || '', fmt: M.fmt || JE.format }); }), 'jrm', JX.manche || 0); JX.manche = 0;
    var lignes = function (id) { return $(id).value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 12); };
    $('jr-ok').onclick = function () {
      JE.titre = $('jr-t').value.trim() || JE.titre; JE.jour = $('jr-j').value || null; JE.format = $('jr-f').value;
      JE.config = { terrains: Math.max(1, Math.min(7, parseInt($('jr-te').value, 10) || 2)), defis: lignes('jr-d'), evt_id: JE.config.evt_id, evt_h: JE.config.evt_h }; var RG = ED.lire(); JE.manches.forEach(function (M, n) { M.regles = RG[n]; M.titre = RG[n].titre || ''; if (!M.etat && RG[n].fmt) M.fmt = RG[n].fmt; });
      JE.insc_appli = $('jr-ia').checked; JE.insc_ouvre_le = $('jr-io').value ? new Date($('jr-io').value).toISOString() : null; JE.insc_ferme_le = $('jr-if').value ? new Date($('jr-if').value).toISOString() : null; JE.public_cible = $('jr-pc').value; JE.lieu = $('jr-li').value.trim() || null;
      if (JE.insc_appli && !JE.insc_ouvre_le) { toast('Indique quand la carte apparaît dans l\'appli'); return; }
      enregistrer({ titre: JE.titre, jour: JE.jour, format: JE.format === 'ops2' ? 'ops' : JE.format, config: JE.config, manches: JE.manches, insc_appli: JE.insc_appli, insc_ouvre_le: JE.insc_ouvre_le, insc_ferme_le: JE.insc_ferme_le, public_cible: JE.public_cible, lieu: JE.lieu }).then(function () { toast('Réglages enregistrés'); entetes(); });
    };
    $('jr-ar').onclick = function () { JE.archive = !JE.archive; enregistrer({ archive: JE.archive }).then(function () { toast(JE.archive ? 'Jeu archivé' : 'Jeu désarchivé'); reglages(); }); };
    $('jr-sup').onclick = function () { if (confirm('Supprimer définitivement « ' + JE.titre + ' » et ses résultats ?')) q(sb.from('jeux').delete().eq('id', JE.id)).then(function () { toast('Jeu supprimé'); location.hash = '#/fetes/jeux'; }).catch(jxErr('Suppression impossible')); };
    $('jr-dup').onclick = function () {
      q(sb.from('jeux').insert({ titre: JE.titre + ' (copie)', format: JE.format === 'ops2' ? 'ops' : JE.format, config: JE.config, joueurs: JE.joueurs, manches: JE.manches.map(function (mm) { return { fmt: mm.fmt, lot: mm.lot || '' }; }) }).select('id').single())
        .then(function (r) { toast('Jeu dupliqué'); location.hash = '#/fetes/jeux/' + r.id; }).catch(jxErr('Duplication impossible'));
    };
  };

  q(sb.from('jeux').select('*').eq('id', id).single()).then(function (r) {
    JE = r; JE.joueurs = JE.joueurs || []; JE.manches = JE.manches && JE.manches.length ? JE.manches : [{ fmt: JE.format, lot: '' }]; JE.config = JE.config || {};
    entetes(); vue(); setTimeout(suivre, 5000);
  }).catch(function () { C().innerHTML = '<div class="card empty">Jeu introuvable.</div>'; });
}
// Malus par paliers : à la victoire de manche (manches gagnées) et à la série (points gagnés d'affilée)
var JX_DEF_MANCHE = [{ n: 1, t: 'Mini raquette' }, { n: 2, t: 'Mini raquette + main faible' }];
var JX_DEF_ACC = ['Bonnet de Noël', 'Lunettes de soleil', 'Boa', 'Nez rouge', 'Serre-tête de renne', 'Cape', 'Couronne', 'Fausse moustache', 'Perruque', 'Tutu'];
var JX_DEF_SERIE = [{ n: 3, t: 'Main faible' }, { n: 5, t: 'Revers interdit' }, { n: 8, t: 'Service à la cuillère' }];
function jxLignePalier(p, x, unite) { return '<div class="jx-pal"><span class="small">Dès</span><input class="f" type="number" min="1" max="50" value="' + (x.n || '') + '" aria-label="Seuil"><span class="small">' + unite + '</span><input class="f" maxlength="60" value="' + esc(x.t || '') + '" placeholder="Malus" aria-label="Malus"><button type="button" class="btn sm ko" data-palx="1" aria-label="Retirer ce palier">×</button></div>'; }
// Agenda et présence : un événement « animation » relié au jeu, visible dans l'agenda des adultes (ou de tout le club) avec Présent / Absent.
// Ça ne touche pas aux inscriptions au jeu, qui se font le jour J.
function jxAgenda(box, JE, enregistrer) {
  var id = JE.config && JE.config.evt_id;
  var heures = (JE.config && JE.config.evt_h) || ['19:00', '20:30'];
  var dessiner = function (ev, parts) {
    if (!JE.jour) { box.innerHTML = '<b>Agenda et présence</b><span class="mut small">Indique d\'abord la date du jeu (plus haut) et enregistre.</span>'; return; }
    var champs = '<div class="row2"><label class="l">Début<input class="f" type="time" id="ja-hd" value="' + esc(ev ? hhmm(new Date(ev.debut)) : heures[0]) + '"></label><label class="l">Fin<input class="f" type="time" id="ja-hf" value="' + esc(ev && ev.fin ? hhmm(new Date(ev.fin)) : heures[1]) + '"></label></div>';
    if (!ev) {
      box.innerHTML = '<b>Agenda et présence</b><span class="mut small">Ajoute l\'événement dans l\'agenda des ' + (JE.public_cible === 'tous' ? 'adhérents' : 'adultes') + ' : chacun répond Présent ou Absent, et une carte apparaît sur leur accueil. Les inscriptions au jeu restent à part, le jour J.</span>' + champs +
        '<label class="check" style="display:flex;gap:8px"><input type="checkbox" id="ja-n" checked> Prévenir par notification</label><div><button type="button" class="btn sm" id="ja-go">Ajouter à l\'agenda</button></div>';
      $('ja-go').onclick = creer; return;
    }
    var oui = parts.filter(function (x) { return x.reponse === 'oui'; }), non = parts.filter(function (x) { return x.reponse === 'non'; });
    var nm = function (x) { return x.personnes ? esc(x.personnes.prenom + ' ' + String(x.personnes.nom || '').charAt(0) + '.') : '?'; };
    box.innerHTML = '<b>Agenda et présence</b><span class="small">Dans l\'agenda : <b>' + esc(ev.titre) + '</b> · ' + esc(fmtJour(new Date(ev.debut))) + ' ' + fmtH(new Date(ev.debut)) + (ev.fin ? ' – ' + fmtH(new Date(ev.fin)) : '') + '</span>' +
      '<div style="display:flex;gap:14px;flex-wrap:wrap"><b style="color:var(--ok)">✓ ' + oui.length + ' présent' + (oui.length > 1 ? 's' : '') + '</b><b style="color:var(--ko)">✗ ' + non.length + ' absent' + (non.length > 1 ? 's' : '') + '</b></div>' +
      (oui.length ? '<span class="small"><b>Présents :</b> ' + oui.map(nm).join(', ') + '</span>' : '') + (non.length ? '<span class="small"><b>Absents :</b> ' + non.map(nm).join(', ') + '</span>' : '') + champs +
      '<div class="chips"><button type="button" class="btn sm line" id="ja-maj">Mettre à jour l\'horaire et le titre</button><button type="button" class="btn sm ko" id="ja-del">Retirer de l\'agenda</button></div>';
    $('ja-maj').onclick = function () { var r = ligne(); q(sb.from('evenements').update(r).eq('id', ev.id)).then(function () { toast('Agenda mis à jour'); charger(); }).catch(jxErr('Mise à jour impossible')); };
    $('ja-del').onclick = function () { if (!confirm('Retirer l\'événement de l\'agenda ? Les réponses Présent / Absent seront perdues.')) return; q(sb.from('evenements').delete().eq('id', ev.id)).then(function () { delete JE.config.evt_id; return enregistrer({ config: JE.config }); }).then(function () { toast('Retiré de l\'agenda'); charger(); }).catch(jxErr('Suppression impossible')); };
  };
  var ligne = function () {
    var hd = $('ja-hd').value || '19:00', hf = $('ja-hf').value || '';
    JE.config.evt_h = [hd, hf];
    return { titre: JE.titre, type: 'animation', debut: combine(JE.jour, hd).toISOString(), fin: hf ? combine(JE.jour, hf).toISOString() : null, lieu: JE.lieu || null, public: JE.public_cible === 'tous', inscription_ouverte: false, groupe_id: null,
      description: 'Inscriptions aux jeux le jour J dans l\'appli. Ici, indique seulement si tu viens.' };
  };
  var creer = function () {
    var r = ligne(); r.statut = 'prevu'; r.created_by = A.user.id;
    var noms = JE.public_cible === 'tous' ? ['Adultes', 'Jeunes'] : ['Adultes'], nid;
    $('ja-go').disabled = true;
    chargerGroupes().then(function () {
      var gs = A.groupes.filter(function (g) { return noms.indexOf(g.nom) >= 0; });
      if (!gs.length) throw { message: 'groupe « Adultes » introuvable (Adhérents → Groupes)' };
      return q(sb.from('evenements').insert(r).select('id').single()).then(function (x) {
        nid = x.id; return q(sb.from('evenement_groupes').insert(gs.map(function (g) { return { evenement_id: nid, groupe_id: g.id }; })));
      }).then(function () { JE.config.evt_id = nid; return enregistrer({ config: JE.config }); }).then(function () {
        if ($('ja-n') && $('ja-n').checked) diffuser({ titre: JE.titre, texte: JE.titre + ' le ' + fmtJour(new Date(r.debut)) + ' à ' + fmtH(new Date(r.debut)) + '. Dis-nous si tu viens (Présent / Absent) dans ton agenda.', cible: 'evenement', evt: nid, lien: '#/evenement/' + nid, source: 'seance' });
        toast('Ajouté à l\'agenda'); charger();
      });
    }).catch(function (e) { $('ja-go').disabled = false; jxErr('Ajout impossible')(e); });
  };
  var charger = function () {
    if (!JE.config.evt_id) return dessiner(null, []);
    Promise.all([q(sb.from('evenements').select('id, titre, debut, fin').eq('id', JE.config.evt_id).maybeSingle()), q(sb.from('participations').select('reponse, personne_id, personnes(prenom, nom)').eq('evenement_id', JE.config.evt_id)).catch(function () { return []; })])
      .then(function (r) { if (!r[0]) { delete JE.config.evt_id; return dessiner(null, []); } dessiner(r[0], r[1] || []); })
      .catch(function () { dessiner(null, []); });
  };
  box.innerHTML = '<div class="skel"></div>'; charger();
}
function jxBlocMalus(cf, p) {
  var pm = cf.paliers_manche || ((cf.malus || []).length ? cf.malus.map(function (t, i) { return { n: i + 1, t: t }; }) : JX_DEF_MANCHE);
  var on1 = cf.malus_manche_on !== false, on2 = !!cf.malus_serie_on, ps = cf.paliers_serie || JX_DEF_SERIE;
  var bloc = function (id, on, titre, aide, l, unite) {
    return '<label class="check" style="display:flex;gap:8px;font-weight:600"><input type="checkbox" id="' + p + '-' + id + '"' + (on ? ' checked' : '') + '> ' + titre + '</label>' +
      '<div class="stack" id="' + p + '-' + id + 'b" style="gap:6px"' + (on ? '' : ' hidden') + '><span class="mut xs">' + aide + '</span><div class="stack" style="gap:6px" data-unite="' + unite + '" id="' + p + '-' + id + 'l">' + l.map(function (x) { return jxLignePalier(p, x, unite); }).join('') + '</div><div><button type="button" class="btn sm line" data-paladd="' + p + '-' + id + 'l">+ Ajouter un palier</button></div></div>';
  };
  return '<div class="card stack" style="background:var(--soft);border:0;gap:10px">' +
    (/m\d+$/.test(p) ? '<div class="row2"><label class="l">Titre de la manche<input class="f" id="' + p + '-ti" maxlength="40" value="' + esc(cf.titre || '') + '" placeholder="Ex. La revanche, Le carnaval"></label><label class="l">Format de la manche<select class="f" id="' + p + '-fm">' + Object.keys(window.JEUX.FORMATS).map(function (k) { return '<option value="' + k + '"' + (k === (cf.fmt || 'ops') ? ' selected' : '') + '>' + esc(window.JEUX.FORMATS[k].nom) + '</option>'; }).join('') + '</select></label></div>' : '') +
    bloc('m1', on1, 'Malus à la victoire de manche', 'Selon le nombre de manches déjà gagnées. Le palier le plus haut atteint s\'applique.', pm, 'manche(s) gagnée(s)') +
    bloc('m2', on2, 'Malus à la série de victoires', 'Pour le joueur sur le terrain (One Point Slam, roi du terrain) : dès X points gagnés d\'affilée. Il s\'arrête dès qu\'il perd un point.', ps, 'points d\'affilée') +
    '<label class="check" style="display:flex;gap:8px;font-weight:600"><input type="checkbox" id="' + p + '-m3"' + (cf.acc_on ? ' checked' : '') + '> Accessoire obligatoire à chaque victoire (déguisements)</label>' +
    '<div class="stack" id="' + p + '-m3b" style="gap:6px"' + (cf.acc_on ? '' : ' hidden') + '><span class="mut xs">Le joueur enfile un accessoire de plus et le garde jusqu\'à la fin de la manche. L\'appli dit lequel.</span>' +
    '<div class="jx-pal jx-pal3" style="grid-template-columns:auto 64px minmax(0,1fr)"><span class="small">Un accessoire tous les</span><input class="f" type="number" min="1" max="20" id="' + p + '-at" value="' + (cf.acc_tous || 1) + '" aria-label="Tous les combien de points"><span class="small">point(s) gagné(s)</span></div>' +
    '<label class="l">Le lot d\'accessoires (un par ligne)<textarea class="f" id="' + p + '-al" style="min-height:120px">' + esc((cf.acc_lot || JX_DEF_ACC).join('\n')) + '</textarea></label>' +
    '<label class="l">Choix de l\'accessoire<select class="f" id="' + p + '-am"><option value="hasard"' + (cf.acc_mode !== 'ordre' ? ' selected' : '') + '>Tiré au hasard dans le lot (sans doublon pour un joueur)</option><option value="ordre"' + (cf.acc_mode === 'ordre' ? ' selected' : '') + '>Dans l\'ordre de la liste</option><option value="choix"' + (cf.acc_mode === 'choix' ? ' selected' : '') + '>Choisi par le challenger qui entre (pas de tirage, la liste ne sert pas)</option></select></label></div></div>';
}
function jxLireMalus(p) {
  var lire = function (id) { return all('#' + id + ' .jx-pal').map(function (r) { var i = r.querySelectorAll('input'); return { n: Math.max(1, Math.min(50, parseInt(i[0].value, 10) || 0)), t: i[1].value.trim() }; }).filter(function (x) { return x.n && x.t; }).sort(function (a, b) { return a.n - b.n; }).slice(0, 12); };
  var pm = lire(p + '-m1l');
  return { titre: $(p + '-ti') ? $(p + '-ti').value.trim().slice(0, 40) : '', fmt: $(p + '-fm') ? $(p + '-fm').value : undefined, malus_manche_on: $(p + '-m1').checked, paliers_manche: pm, malus: pm.map(function (x) { return x.t; }), malus_serie_on: $(p + '-m2').checked, paliers_serie: lire(p + '-m2l'),
    acc_on: $(p + '-m3').checked, acc_tous: Math.max(1, Math.min(20, parseInt($(p + '-at').value, 10) || 1)), acc_lot: $(p + '-al').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 40), acc_mode: $(p + '-am').value };
}
function jxLierMalus(p) {
  ['m1', 'm2', 'm3'].forEach(function (id) { $(p + '-' + id).onchange = function () { $(p + '-' + id + 'b').hidden = !this.checked; }; });
  var lier = function () { all('[data-palx]').forEach(function (b) { b.onclick = function () { b.parentNode.remove(); }; }); };
  all('[data-paladd]').forEach(function (b) { b.onclick = function () { var box = $(b.dataset.paladd), der = box.querySelectorAll('.jx-pal'), n = der.length ? (parseInt(der[der.length - 1].querySelector('input').value, 10) || 0) + 1 : 1; box.insertAdjacentHTML('beforeend', jxLignePalier(p, { n: n, t: '' }, box.dataset.unite)); lier(); var l = box.querySelectorAll('.jx-pal'); l[l.length - 1].querySelectorAll('input')[1].focus(); }; });
  lier();
}
function jxDefRegles() { return { malus_manche_on: true, paliers_manche: JX_DEF_MANCHE.slice(), malus_serie_on: false, paliers_serie: JX_DEF_SERIE.slice(), acc_on: false, acc_tous: 1, acc_lot: JX_DEF_ACC.slice(), acc_mode: 'hasard' }; }
function jxCopie(o) { return JSON.parse(JSON.stringify(o || {})); }
function jxCourt(r) { var R = window.JEUX.regles({ regles: r }), l = []; if (R.manche.length) l.push('malus'); if (R.serie.length) l.push('série'); if (R.acc.length) l.push('🎭'); return l.length ? l.join(' + ') : 'normal'; }
// Éditeur des règles manche par manche : une puce par manche, un bloc de réglages visible à la fois
function jxEditeurManches(box, liste, p, sel) {
  liste = liste.map(function (r) { return jxCopie(r); }); sel = Math.min(sel || 0, liste.length - 1);
  var lire = function () { return liste.map(function (r, i) { return $(p + i + '-m1') ? jxLireMalus(p + i) : r; }); };
  var dessiner = function () {
    box.innerHTML = '<div class="chips" style="margin-bottom:8px">' + liste.map(function (r, i) { return '<button type="button" class="chip' + (i === sel ? ' on' : '') + '" data-jxrm="' + i + '">' + esc(window.JEUX.nomManche(r, i)) + ' · ' + esc(jxCourt(r)) + '</button>'; }).join('') +
      (liste.length >= 3 ? '<button type="button" class="chip" data-jxprog="1" title="Manche 1 sans malus, manche 2 malus de manche + série, manche 3 accessoires">Modèle progressif</button>' : '') + '</div>' +
      liste.map(function (r, i) { return '<div data-jxrp="' + i + '"' + (i === sel ? '' : ' hidden') + '>' + jxBlocMalus(r, p + i) + '<div class="chips" style="margin-top:8px">' + (i > 0 ? '<button type="button" class="btn sm line" data-jxcp="' + i + '">Reprendre les règles de la manche ' + i + '</button>' : '') + (liste.length > 1 ? '<button type="button" class="btn sm line" data-jxall="' + i + '">Appliquer à toutes les manches</button>' : '') + '</div></div>'; }).join('');
    liste.forEach(function (r, i) { jxLierMalus(p + i); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-jxrm]'), function (b) { b.onclick = function () { liste = lire(); sel = +b.dataset.jxrm; dessiner(); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-jxcp]'), function (b) { b.onclick = function () { liste = lire(); var n = +b.dataset.jxcp; var t = liste[n].titre; liste[n] = jxCopie(liste[n - 1]); liste[n].titre = t; dessiner(); toast('Règles de la manche ' + n + ' reprises'); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-jxall]'), function (b) { b.onclick = function () { liste = lire(); var src = liste[+b.dataset.jxall]; liste = liste.map(function (r) { var x = jxCopie(src); x.titre = r.titre; return x; }); dessiner(); toast('Mêmes règles pour toutes les manches'); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-jxprog]'), function (b) { b.onclick = function () {
      liste = lire();
      liste = liste.map(function (r, i) { var x = jxCopie(r); if (!x.paliers_manche || !x.paliers_manche.length) x.paliers_manche = JX_DEF_MANCHE.slice(); if (!x.paliers_serie || !x.paliers_serie.length) x.paliers_serie = JX_DEF_SERIE.slice(); if (!x.acc_lot || !x.acc_lot.length) x.acc_lot = JX_DEF_ACC.slice();
        x.malus_manche_on = i === 1; x.malus_serie_on = i === 1; x.acc_on = i >= 2; return x; });
      dessiner(); toast('Manche 1 normale, manche 2 malus + série, manche 3 accessoires');
    }; });
  };
  dessiner();
  return { lire: lire, taille: function (n) { liste = lire(); while (liste.length < n) { var nv = jxCopie(liste[liste.length - 1] || jxDefRegles()); nv.titre = ''; liste.push(nv); } liste = liste.slice(0, n); sel = Math.min(sel, n - 1); dessiner(); } };
}
function jxFormulaire() {
  var F = window.JEUX.FORMATS;
  panneau('Nouveau jeu', '<div class="stack"><label class="l">Nom<input class="f" id="jn-t" maxlength="80" placeholder="Ex. One Point Slam · apéro de Noël"></label>' +
    '<div class="row2"><label class="l">Date<input class="f" type="date" id="jn-j"></label><label class="l">Nombre de manches<input class="f" type="number" min="1" max="10" id="jn-n" value="3"></label></div>' +
    '<label class="l">Format<select class="f" id="jn-f">' + Object.keys(F).map(function (k) { return '<option value="' + k + '">' + esc(F[k].nom) + '</option>'; }).join('') + '</select></label><p class="mut small" id="jn-d" style="margin:0"></p>' +
    '<label class="check" style="display:flex;gap:8px"><input type="checkbox" id="jn-ia" checked> Carte d\'inscription dans l\'appli le jour J à <input class="f" type="time" id="jn-h" value="18:30" style="width:110px;min-height:30px;padding:2px 6px"> (adultes uniquement)</label>' +
    '<div class="stack" style="gap:6px"><b>Règles de chaque manche</b><div id="jn-rg"></div></div>' +
    '<button class="btn" id="jn-ok">Créer le jeu</button></div>', function () {
    var d = function () { $('jn-d').textContent = F[$('jn-f').value].desc; }; d(); $('jn-f').onchange = function () { d(); all('[id^="jnm"][id$="-fm"]').forEach(function (x) { x.value = $('jn-f').value; }); }; var ED = jxEditeurManches($('jn-rg'), [jxDefRegles(), jxDefRegles(), jxDefRegles()], 'jnm', 0);
    $('jn-n').oninput = function () { ED.taille(Math.max(1, Math.min(10, parseInt(this.value, 10) || 1))); };
    $('jn-ok').onclick = function () {
      var t = $('jn-t').value.trim(); if (!t) { toast('Donne un nom au jeu'); return; }
      var n = Math.max(1, Math.min(10, parseInt($('jn-n').value, 10) || 1)), f = $('jn-f').value, man = [];
      var RG = ED.lire(); for (var i = 0; i < n; i++) man.push({ fmt: (RG[i] && RG[i].fmt) || f, lot: '', titre: (RG[i] && RG[i].titre) || '', regles: RG[i] || RG[RG.length - 1] });
      var jr = $('jn-j').value, ia = $('jn-ia').checked;
      if (ia && !jr) { toast('Indique la date pour que la carte apparaisse dans l\'appli'); return; }
      q(sb.from('jeux').insert({ titre: t, jour: jr || null, format: f === 'ops2' ? 'ops' : f, insc_appli: ia, insc_ouvre_le: ia ? new Date(jr + 'T' + ($('jn-h').value || '18:30')).toISOString() : null, public_cible: 'adultes', manches: man, config: { terrains: 2, defis: ['Cible', 'Service', 'Précision'] } }).select('id').single())
        .then(function (r) { fermer(); JX.onglet = 'joueurs'; toast('Jeu créé : ajoute les joueurs'); location.hash = '#/fetes/jeux/' + r.id; }).catch(function (e) { toast('Création impossible : ' + ((e && (e.message || e.code)) || 'erreur inconnue')); });
    };
  });
}

// ---------- Fêtes du club (Noël…) : présences, tombola, lots et tirage ----------
function vueFetes(m, arg) {
  if (arg === 'jeux') return vueJeux(m);
  // Catégories d'événements tirées de l'agenda (stages, tournois…) : leur propre page
  if (arg && TYPES_EVT[arg] && arg !== 'seance') {
    var NOMS = { stage: ['Stages', 'Stages de vacances et stages adultes : dates, groupes, places et inscriptions.', 'Nouveau stage'], tournoi: ['Tournois', 'Tournois et compétitions du club.', 'Nouveau tournoi'], animation: ['Animations', 'Fête de Noël, tombola, apéro, jeux et animations ponctuelles du club : tout ce qui est animation est ici.', 'Nouvelle animation'], reunion: ['Réunions', 'Réunions du club.', 'Nouvelle réunion'], autre: ['Réunions et autres', 'Réunions et tout ce qui ne rentre pas ailleurs.', 'Nouvel événement'] }[arg];
    var OE = { titre: NOMS[0], sous: NOMS[1], btn: NOMS[2], types: arg === 'autre' ? ['reunion', 'autre'] : [arg], def: arg === 'autre' ? 'reunion' : arg, retour: '#/fetes', assistant: arg === 'autre' ? '' : arg };
    if (arg === 'animation') {
      OE.haut = '<div class="sect" style="margin-top:0">Animations avec page, tombola et jeux</div><div id="anim-hub" class="hub" style="margin-bottom:18px"><div class="skel"></div></div><div class="sect">Animations de l\'agenda (Présent / Absent ou inscription)</div>';
      OE.apres = function () { chargerAnimationsHub().then(function (x) { if (!$('anim-hub')) return; $('anim-hub').innerHTML = x.html; if ($('hub-page')) $('hub-page').onclick = function () { assistantEvenement('animation'); }; }); };
    }
    return vueEvenements(m, null, OE);
  }
  if (!arg) return hubEvenements(m);
  var tombo = arg === 'tombola';
  var F = { onglet: tombo ? (A.tomboOnglet || 'tombola') : (A.feteOnglet || 'presences'), ed: tombo ? A.feteEd : arg };
  var FT = [], fete = null;
  var GRP = { moins5: 'Moins de 5', plus5: '5 et plus' }, MODES_T = { especes: 'Espèces', cb: 'Carte', cheque: 'Chèque', virement: 'Virement' };
  m.innerHTML = '<a class="fil" href="#/fetes/animation">← Animations</a>' + entete(tombo ? 'Tombola' : 'Animation', tombo ? 'Tickets réservés et payés, lots et tirage au sort.' : 'Qui vient et réglages de la page vue par les familles (avec ou sans compte).', '<a class="btn sm line" id="ft-voir">Voir la page des familles</a>') +
    '<div class="chips" id="ft-ed" style="margin-bottom:8px"></div><div class="chips" id="ft-tabs" style="margin-bottom:14px"></div><div id="ft-c"><div class="skel"></div></div>';
  var onglets = function () {
    if (!tombo) { var h1 = m.querySelector('.head h1'); if (h1) h1.textContent = fete.titre + ' ' + new Date(fete.debut).getFullYear(); }
    $('ft-ed').innerHTML = tombo && FT.length > 1 ? FT.map(function (f) { return '<button class="chip' + (f.edition === fete.edition ? ' on' : '') + '" data-fte="' + esc(f.edition) + '">' + esc(f.titre) + ' ' + new Date(f.debut).getFullYear() + '</button>'; }).join('') : '';
    var T = tombo ? [['tombola', 'Tickets'], ['lots', 'Lots et tirage']] : [['presences', 'Qui vient'], ['affiches', 'Affiches'], ['reglages', 'Réglages de la page']];
    $('ft-tabs').innerHTML = T.map(function (x) { return '<button class="chip' + (F.onglet === x[0] ? ' on' : '') + '" data-ftt="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    all('[data-fte]').forEach(function (b) { b.onclick = function () { A.feteEd = F.ed = b.dataset.fte; fete = FT.filter(function (f) { return f.edition === F.ed; })[0]; onglets(); charger(); }; });
    all('[data-ftt]').forEach(function (b) { b.onclick = function () { F.onglet = b.dataset.ftt; if (tombo) A.tomboOnglet = F.onglet; else A.feteOnglet = F.onglet; onglets(); charger(); }; });
    $('ft-voir').href = '../#/fete/' + encodeURIComponent(fete.edition);
  };
  var kpis = function (l) { return '<div class="kpis">' + l.map(function (k) { return '<div class="kpi"><b style="font-size:26px">' + k[0] + '</b><span class="mut small">' + k[1] + '</span></div>'; }).join('') + '</div>'; };
  var C = function () { return $('ft-c'); };

  var presences = function () {
    q(sb.from('fete_participations').select('*').eq('edition', fete.edition).order('cree_le', { ascending: false })).then(function (l) {
      var ok = l.filter(function (x) { return !x.annule; }), an = l.filter(function (x) { return x.annule; });
      var m5 = ok.filter(function (x) { return x.groupe === 'moins5'; }).length, p5 = ok.length - m5;
      var mails = ok.filter(function (x) { return x.photos && x.email_photos; }).map(function (x) { return x.email_photos; });
      var adu = fete.public_cible === 'adultes', inv = ok.filter(function (x) { return x.avec_invites; }).length;
      C().innerHTML = (adu ? kpis([[ok.length, 'adhérent' + (ok.length > 1 ? 's' : '') + ' confirmé' + (ok.length > 1 ? 's' : '')], [inv, 'vien' + (inv > 1 ? 'nent' : 't') + ' avec quelqu\'un'], ['≈ ' + (ok.length + inv), 'personnes (estimation)']]) + '<div class="chips" style="margin-bottom:12px"><button class="btn sm line" id="fp-csv">Exporter la liste</button>' + (mails.length ? '<button class="btn sm line" id="fp-mails">Copier les mails « photos »</button>' : '') + '</div>' : '') + (adu ? '' : kpis([[ok.length, 'famille' + (ok.length > 1 ? 's' : '') + ' confirmée' + (ok.length > 1 ? 's' : '')], ['≈ ' + (m5 * 3 + p5 * 6), 'personnes (estimation : 3 par petit groupe, 6 par grand)'], [m5 + ' / ' + p5, 'moins de 5 / 5 et plus'], [ok.filter(function (x) { return x.avec_invites; }).length, 'viennent avec des invités'], [mails.length, 'veulent le lien des photos']]) +
        '<div class="chips" style="margin-bottom:12px"><button class="btn sm line" id="fp-csv">Exporter la liste</button>' + (mails.length ? '<button class="btn sm line" id="fp-mails">Copier les mails « photos »</button><a class="btn sm ok" href="mailto:?bcc=' + encodeURIComponent(mails.join(',')) + '&subject=' + encodeURIComponent('Les photos de la ' + fete.titre + ' 📸') + '&body=' + encodeURIComponent('Bonjour,\n\nMerci d\'être venus à la ' + fete.titre + ' ! Voici le lien vers les photos :\n\n[colle le lien ici]\n\nVAMOS HR !\nCLOCA Tennis') + '">Envoyer le lien des photos</a>' : '') + '</div>') +
        (ok.length ? '<div class="card"><div class="list">' + ok.map(function (x) {
          return '<div class="it"><div style="min-width:0"><b>' + esc(x.nom) + '</b>' + (adu ? '' : ' <span class="badge ' + (x.groupe === 'plus5' ? 'b-ac' : 'b-ok') + '">' + GRP[x.groupe] + '</span>') + (x.avec_invites ? ' <span class="badge" style="background:var(--soft)">+ invités</span>' : '') +
            '<div class="mut small">' + [x.contact, x.photos ? '📸 ' + x.email_photos : '', x.user_id ? 'compte appli' : 'sans compte'].filter(Boolean).map(esc).join(' · ') + '</div></div>' +
            '<span class="mut xs" style="white-space:nowrap">' + esc(new Date(x.cree_le).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</span></div>';
        }).join('') + '</div></div>' : '<div class="card empty">Personne n\'a encore confirmé. Partage le lien de la page sur le WhatsApp du club.</div>') +
        (an.length ? '<div class="sect">Ne viennent plus (' + an.length + ')</div><div class="card"><div class="list">' + an.map(function (x) { return '<div class="it"><span class="mut">' + esc(x.nom) + '</span></div>'; }).join('') + '</div></div>' : '');
      if ($('fp-csv')) $('fp-csv').onclick = function () { csv('presences-' + fete.edition + '.csv', [['Famille', 'Groupe', 'Avec invités', 'Contact', 'Photos', 'Mail photos', 'Compte', 'Annulé', 'Date']].concat(l.map(function (x) { return [x.nom, GRP[x.groupe], x.avec_invites ? 'oui' : 'non', x.contact || '', x.photos ? 'oui' : 'non', x.email_photos || '', x.user_id ? 'oui' : 'non', x.annule ? 'oui' : 'non', new Date(x.cree_le).toLocaleString('fr-FR')]; }))); };
      if ($('fp-mails')) $('fp-mails').onclick = function () { var t = mails.join(', '); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast(mails.length + ' mails copiés'); }).catch(function () { prompt('Copie les mails :', t); }); };
    }).catch(function () { C().innerHTML = '<div class="card empty">Impossible de charger les réponses.</div>'; });
  };

  var tombola = function () {
    q(sb.from('tombola_commandes').select('*').eq('edition', fete.edition).neq('statut', 'annule').order('cree_le', { ascending: false })).then(function (l) {
      var payes = l.filter(function (x) { return x.statut === 'paye'; }), res = l.filter(function (x) { return x.statut === 'reserve'; }), aDonner = payes.filter(function (x) { return !x.remis_le && x.mode === 'helloasso'; });
      payes = payes.filter(function (x) { return aDonner.indexOf(x) < 0; });
      var koT = function (e) { toast(/en ligne/.test(String(e && e.message)) ? 'Impossible : ' + e.message : 'Action impossible'); };
      var som = function (a, k) { return a.reduce(function (s, x) { return s + Number(x[k] || 0); }, 0); };
      var ligne = function (x) {
        var p = x.statut === 'paye';
        return '<div class="it"><div style="min-width:0"><b>' + esc(x.nom) + '</b> · ' + x.nb + ' ticket' + (x.nb > 1 ? 's' : '') + (x.offerts ? ' <span class="badge" style="background:var(--soft)">dont ' + x.offerts + ' offert' + (x.offerts > 1 ? 's' : '') + '</span>' : '') + ' · <b>' + euros(x.montant) + '</b>' + (x.sur_place ? ' <span class="badge" style="background:var(--soft)">sur place</span>' : '') +
          '<div class="mut small">' + (p ? 'Payé · ' + (x.mode === 'helloasso' ? 'en ligne' + (x.remis_le ? ' · tickets remis' : ' · <b style="color:var(--ac)">tickets à remettre</b>') : esc(MODES_T[x.mode] || 'payé')) : 'Réservé le ' + esc(new Date(x.cree_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))) + (x.contact ? ' · ' + esc(x.contact) : '') + '</div></div>' +
          '<div class="chips" style="flex:none">' + (p && x.mode === 'helloasso' ? '<button class="btn sm ' + (x.remis_le ? 'ghost' : 'ok') + '" data-tkg="' + x.id + '">' + (x.remis_le ? 'Pas encore remis ?' : 'Tickets remis') + '</button>' : p ? '<button class="btn sm ghost" data-tkr="' + x.id + '">Remettre en attente</button>' : '<select class="f" data-tkm="' + x.id + '" style="min-height:34px;width:auto">' + Object.keys(MODES_T).map(function (k) { return '<option value="' + k + '">' + MODES_T[k] + '</option>'; }).join('') + '</select><button class="btn sm ok" data-tke="' + x.id + '">Encaisser</button>') +
          '<button class="btn sm line" data-tkmod="' + x.id + '" title="Modifier le nombre de tickets">Modifier</button><button class="btn sm ko" data-tkd="' + x.id + '" title="Annuler">×</button></div></div>';
      };
      C().innerHTML = kpis([[som(payes.concat(aDonner), 'nb'), 'tickets payés'], [euros(som(payes.concat(aDonner), 'montant')), 'encaissés'], [som(res, 'nb'), 'tickets réservés à encaisser'], [euros(som(res, 'montant')), 'à encaisser']]) +
        '<div class="chips" style="margin-bottom:12px"><button class="btn sm" id="tk-vente">+ Vente sur place</button><button class="btn sm line" id="tk-csv">Exporter la liste</button></div>' +
        '<p class="mut small" style="margin:0 0 12px">' + texteFormulesTombola(fete) + '. Tickets papier doubles : le nom est noté sur chaque talon, qui part dans l\'urne. Ici, on suit seulement les réservations et les paiements.</p>' +
        (aDonner.length ? '<div class="sect">Payés en ligne : tickets papier à remettre (' + aDonner.length + ')</div><div class="card"><div class="list">' + aDonner.map(ligne).join('') + '</div></div><p class="mut xs">Écris le nom sur chaque talon et mets-les dans l\'urne avant le tirage, même si la famille n\'est pas encore passée.</p>' : '') +
        '<div class="sect">À encaisser (' + res.length + ')</div>' + (res.length ? '<div class="card"><div class="list">' + res.map(ligne).join('') + '</div></div>' : '<div class="card empty">Aucune réservation en attente.</div>') +
        '<div class="sect">Payés (' + payes.length + ')</div>' + (payes.length ? '<div class="card"><div class="list">' + payes.map(ligne).join('') + '</div></div>' : '<div class="card empty">Aucun ticket payé pour l\'instant.</div>');
      all('[data-tke]').forEach(function (b) { b.onclick = function () {
        var sel = document.querySelector('[data-tkm="' + b.dataset.tke + '"]'), mode = sel ? sel.value : 'especes', x = l.filter(function (c) { return c.id === b.dataset.tke; })[0] || {}; b.disabled = true;
        // page HelloAsso déjà ouverte : on relit d'abord, pour ne pas encaisser deux fois
        ((x.paiement_liens || []).length ? sb.functions.invoke('helloasso', { body: { action: 'verifier', tombola_id: x.id } }).then(function (r) { return !!(r.data && r.data.paye); }).catch(function () { return false; }) : Promise.resolve(false)).then(function (deja) {
          if (deja) { alert('Déjà payé en ligne : ne pas encaisser. Il reste à remettre les tickets papier.'); return charger(); }
          return q(sb.from('tombola_commandes').update({ statut: 'paye', mode: mode }).eq('id', b.dataset.tke).eq('statut', 'reserve')).then(function () { toast('Encaissé : remets les tickets papier et note le nom sur les talons'); charger(); });
        }).catch(function (e) { b.disabled = false; koT(e); });
      }; });
      all('[data-tkg]').forEach(function (b) { b.onclick = function () { var x = l.filter(function (c) { return c.id === b.dataset.tkg; })[0]; q(sb.from('tombola_commandes').update({ remis_le: x.remis_le ? null : new Date().toISOString() }).eq('id', x.id)).then(function () { toast(x.remis_le ? 'Tickets à remettre' : 'Tickets remis'); charger(); }).catch(koT); }; });
      all('[data-tkr]').forEach(function (b) { b.onclick = function () { if (confirm('Remettre cette commande en attente de paiement ?')) q(sb.from('tombola_commandes').update({ statut: 'reserve', mode: null }).eq('id', b.dataset.tkr)).then(function () { toast('Remis en attente'); charger(); }); }; });
      all('[data-tkd]').forEach(function (b) { b.onclick = function () { var x = l.filter(function (c) { return c.id === b.dataset.tkd; })[0] || {}; if (confirm(x.statut === 'paye' && x.mode === 'helloasso' ? 'Tickets déjà payés en ligne. Si tu annules, pense à rembourser la famille dans HelloAsso.\n\nAnnuler quand même ?' : 'Annuler cette commande de tickets ?')) q(sb.from('tombola_commandes').update({ statut: 'annule' }).eq('id', b.dataset.tkd)).then(function () { toast('Commande annulée'); charger(); }).catch(koT); }; });
      $('tk-csv').onclick = function () { csv('tombola-tickets-' + fete.edition + '.csv', [['Nom', 'Contact', 'Tickets', 'Montant', 'État', 'Paiement', 'Sur place', 'Tickets remis']].concat(l.map(function (x) { return [x.nom, x.contact || '', x.nb, String(x.montant).replace('.', ','), x.statut === 'paye' ? 'Payé' : 'À encaisser', x.mode === 'helloasso' ? 'En ligne' : MODES_T[x.mode] || '', x.sur_place ? 'oui' : 'non', x.statut === 'paye' ? (x.remis_le ? 'oui' : 'non') : '']; }))); };
      all('[data-tkmod]').forEach(function (b) {
        b.onclick = function () {
          var x = l.filter(function (c) { return c.id === b.dataset.tkmod; })[0]; if (!x) return;
          panneau('Modifier la commande', '<div class="stack" style="gap:12px;display:flex;flex-direction:column"><b>' + esc(x.nom) + '</b><span class="mut small">Actuellement ' + x.nb + ' ticket' + (x.nb > 1 ? 's' : '') + (x.offerts ? ' dont ' + x.offerts + ' offert' + (x.offerts > 1 ? 's' : '') : '') + ' · ' + euros(x.montant) + (x.statut === 'paye' ? ' (déjà payé)' : '') + '</span>' +
            '<label class="l">Nombre de tickets (offerts compris)<input class="f" id="tm-nb" type="number" min="1" max="60" value="' + x.nb + '"></label>' +
            '<label class="l">Dont tickets offerts<input class="f" id="tm-off" type="number" min="0" max="59" value="' + (x.offerts || 0) + '"><span class="mut" style="font-weight:400">Les tickets offerts ne sont pas payés : le prix est calculé sur les autres.</span></label>' +
            '<b id="tm-p"></b><span class="small" id="tm-a" style="color:var(--ok)"></span><button class="btn" id="tm-ok">Enregistrer</button></div>', function () {
            var lire = function () {
              var n = Math.max(1, Math.min(60, parseInt($('tm-nb').value, 10) || 1)), o = Math.max(0, Math.min(n - 1, parseInt($('tm-off').value, 10) || 0)), p = prixTombola(fete, n - o);
              $('tm-p').textContent = n + ' ticket' + (n > 1 ? 's' : '') + (o ? ' dont ' + o + ' offert' + (o > 1 ? 's' : '') : '') + ' · ' + euros(p) + (x.statut === 'paye' && p !== +x.montant ? ' (payé : ' + euros(x.montant) + ', écart ' + euros(Math.round((p - x.montant) * 100) / 100) + ')' : '');
              var m = 0; for (var k = n - o + 1; k <= n - o + 20; k++) if (prixTombola(fete, k) <= p + 0.001) m = k;
              $('tm-a').textContent = m ? '💡 Pour le même prix, ' + (m + o) + ' tickets possibles.' : '';
              return { nb: n, offerts: o };
            };
            $('tm-nb').oninput = lire; $('tm-off').oninput = lire; lire();
            $('tm-ok').onclick = function () {
              var v = lire(); if (v.nb === x.nb && v.offerts === (x.offerts || 0)) { fermer(); return; }
              q(sb.from('tombola_commandes').update(v).eq('id', x.id)).then(function () { fermer(); toast('Commande modifiée'); charger(); }).catch(koT);
            };
          });
        };
      });
      $('tk-vente').onclick = function () {
        panneau('Vente sur place', '<div class="stack" style="gap:12px;display:flex;flex-direction:column"><label class="l">Nom<input class="f" id="tv-nom" maxlength="80"></label><label class="l">Nombre de tickets<input class="f" id="tv-nb" type="number" min="1" max="50" value="' + fete.carnet_nb + '"></label>' +
          '<label class="l">Paiement<select class="f" id="tv-mode">' + Object.keys(MODES_T).map(function (k) { return '<option value="' + k + '">' + MODES_T[k] + '</option>'; }).join('') + '</select></label><b id="tv-p"></b><button class="btn" id="tv-ok">Encaisser et donner les numéros</button></div>', function () {
          var prix = function () { var n = Math.max(1, Math.min(50, parseInt($('tv-nb').value, 10) || 1)); $('tv-p').textContent = 'À encaisser : ' + euros(prixTombola(fete, n)); return n; };
          $('tv-nb').oninput = prix; prix(); $('tv-nom').focus();
          $('tv-ok').onclick = function () {
            var nom = $('tv-nom').value.trim(), n = prix(); if (!nom) { toast('Indique un nom'); return; }
            q(sb.from('tombola_commandes').insert({ edition: fete.edition, nom: nom, nb: n, statut: 'paye', mode: $('tv-mode').value, sur_place: true, notifie: true })).then(function () { fermer(); toast('Vente enregistrée : remets les tickets papier'); charger(); }).catch(function () { toast('Enregistrement impossible'); });
          };
        });
      };
    }).catch(function () { C().innerHTML = '<div class="card empty">Impossible de charger la tombola.</div>'; });
  };

  var lots = function () {
    Promise.all([q(sb.from('tombola_lots').select('*').eq('edition', fete.edition).order('rang')), q(sb.from('tombola_commandes').select('nom, numeros').eq('edition', fete.edition).eq('statut', 'paye'))]).then(function (r) {
      var L = r[0], qui = {}, tous = [];
      r[1].forEach(function (c) { (c.numeros || []).forEach(function (n) { qui[n] = c.nom; tous.push(n); }); });
      var pris = L.map(function (x) { return x.gagnant_numero; }).filter(Boolean);
      C().innerHTML = '<div class="card" style="margin-bottom:12px;display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div><b>Résultats dans l\'appli</b><div class="mut small">' + (fete.tirage_publie ? 'Les familles voient les gagnants.' : 'Masqués pour l\'instant. Publie-les après le tirage.') + '</div></div><button class="btn sm ' + (fete.tirage_publie ? 'ghost' : 'ok') + '" id="lt-pub">' + (fete.tirage_publie ? 'Masquer les résultats' : 'Publier les résultats') + '</button></div>' +
        '<div class="chips" style="margin-bottom:12px"><button class="btn sm" id="lt-add">+ Ajouter un lot</button></div>' +
        '<p class="mut small" style="margin:0 0 12px">Le tirage se fait avec les talons dans l\'urne, du plus petit lot au gros lot. Note ici le nom écrit sur chaque talon gagnant, puis publie les résultats : utile pour les gagnants absents.</p>' +
        (L.length ? '<div class="card"><div class="list">' + L.map(function (x) {
          return '<div class="it"><div style="display:flex;gap:10px;align-items:center;min-width:0">' + (x.photo_url ? '<img src="' + esc(x.photo_url) + '" alt="" style="width:44px;height:44px;border-radius:8px;object-fit:cover">' : '<b style="width:28px;text-align:center">' + x.rang + '</b>') +
            '<div style="min-width:0"><b>' + esc(x.nom) + '</b>' + (x.detail ? '<div class="mut small">' + esc(x.detail) + '</div>' : '') + (x.gagnant_nom ? '<div class="small" style="color:var(--ok);font-weight:600">Gagnant : ' + esc(x.gagnant_nom) + '</div>' : '') + '</div></div>' +
            '<div class="chips" style="flex:none">' + (x.gagnant_nom ? '<button class="btn sm ghost" data-ltn="' + x.id + '">Changer</button><button class="btn sm ghost" data-ltz="' + x.id + '">Effacer</button>' : '<button class="btn sm ok" data-ltn="' + x.id + '">Noter le gagnant</button>') + '<button class="btn sm ghost" data-lte="' + x.id + '">Modifier</button></div></div>';
        }).join('') + '</div></div>' : '<div class="card empty">Aucun lot pour l\'instant. Tant qu\'il n\'y en a pas, l\'appli affiche « Les lots seront dévoilés très bientôt ».</div>');
      var gagne = function (id, nom) { q(sb.from('tombola_lots').update({ gagnant_nom: nom, gagnant_numero: null }).eq('id', id)).then(function () { toast(nom ? 'Gagnant : ' + nom : 'Effacé'); charger(); }).catch(function () { toast('Action impossible'); }); };
      all('[data-ltn]').forEach(function (b) { b.onclick = function () { var x = L.filter(function (l) { return l.id === b.dataset.ltn; })[0]; var n = prompt('Nom écrit sur le talon gagnant pour « ' + x.nom + ' » :', x.gagnant_nom || ''); if (n != null && n.trim()) gagne(x.id, n.trim().slice(0, 80)); }; });
      all('[data-ltz]').forEach(function (b) { b.onclick = function () { if (confirm('Effacer le gagnant de ce lot ?')) gagne(b.dataset.ltz, null); }; });
      $('lt-pub').onclick = function () { q(sb.from('fetes').update({ tirage_publie: !fete.tirage_publie }).eq('edition', fete.edition)).then(function () { fete.tirage_publie = !fete.tirage_publie; toast(fete.tirage_publie ? 'Résultats publiés' : 'Résultats masqués'); charger(); }); };
      var form = function (x) {
        x = x || { rang: L.length + 1, nom: '', detail: '', photo_url: '' };
        panneau(x.id ? 'Modifier le lot' : 'Nouveau lot', '<div style="display:flex;flex-direction:column;gap:12px"><label class="l">Nom du lot<input class="f" id="lf-nom" maxlength="80" value="' + esc(x.nom) + '" placeholder="Ex. Grosse balle de tennis"></label>' +
          '<label class="l">Précision (facultatif)<input class="f" id="lf-det" maxlength="140" value="' + esc(x.detail || '') + '"></label><label class="l">Ordre du tirage (1 = tiré en premier)<input class="f" id="lf-rang" type="number" min="1" value="' + x.rang + '"></label>' +
          '<label class="l">Photo (facultatif)<input type="file" accept="image/*" id="lf-ph"></label>' + (x.photo_url ? '<img src="' + esc(x.photo_url) + '" alt="" style="width:90px;border-radius:8px">' : '') +
          '<button class="btn" id="lf-ok">Enregistrer</button>' + (x.id ? '<button class="btn ko" id="lf-sup">Supprimer le lot</button>' : '') + '</div>', function () {
          $('lf-ok').onclick = function () {
            var nom = $('lf-nom').value.trim(), b = this; if (!nom) { toast('Indique le nom du lot'); return; }
            b.disabled = true;
            var fi = $('lf-ph').files[0];
            (fi ? envoyerPhoto(fi, 'fetes') : Promise.resolve(x.photo_url || null)).then(function (url) {
              var row = { edition: fete.edition, nom: nom, detail: $('lf-det').value.trim() || null, rang: parseInt($('lf-rang').value, 10) || 1, photo_url: url };
              return q(x.id ? sb.from('tombola_lots').update(row).eq('id', x.id) : sb.from('tombola_lots').insert(row));
            }).then(function () { fermer(); toast('Lot enregistré'); charger(); }).catch(function () { b.disabled = false; toast('Enregistrement impossible'); });
          };
          if ($('lf-sup')) $('lf-sup').onclick = function () { if (confirm('Supprimer ce lot ?')) q(sb.from('tombola_lots').delete().eq('id', x.id)).then(function () { fermer(); toast('Lot supprimé'); charger(); }); };
        });
      };
      $('lt-add').onclick = function () { form(); };
      all('[data-lte]').forEach(function (b) { b.onclick = function () { form(L.filter(function (x) { return x.id === b.dataset.lte; })[0]); }; });
    }).catch(function () { C().innerHTML = '<div class="card empty">Impossible de charger les lots.</div>'; });
  };

  var reglages = function () {
    var f = fete, d = new Date(f.debut), fi = f.fin ? new Date(f.fin) : null;
    var adu = f.public_cible === 'adultes';
    C().innerHTML = '<div class="card" style="display:flex;flex-direction:column;gap:12px;max-width:640px">' +
      '<label class="check" style="display:flex;gap:8px"><input type="checkbox" id="fr-ins"' + (f.inscription_ouverte ? ' checked' : '') + '> ' + (adu ? 'Les adhérents peuvent confirmer leur venue' : 'Les familles peuvent confirmer leur venue') + '</label>' +
      '<label class="check" style="display:flex;gap:8px"' + (adu ? ' hidden' : '') + '><input type="checkbox" id="fr-tom"' + (f.tombola_ouverte ? ' checked' : '') + '> Réservation de tickets de tombola ouverte</label>' +
      '<label class="check" style="display:flex;gap:8px"' + (adu ? ' hidden' : '') + '><input type="checkbox" id="fr-pel"' + (f.paiement_en_ligne ? ' checked' : '') + '> Les tickets peuvent se payer en ligne (HelloAsso), jusqu\'au début de la fête</label>' +
      '<label class="check" style="display:flex;gap:8px"><input type="checkbox" id="fr-act"' + (f.actif ? ' checked' : '') + '> Page visible dans l\'appli</label>' +
      '<label class="l">Titre<input class="f" id="fr-titre" value="' + esc(f.titre) + '"></label><label class="l">Phrase d\'accroche<input class="f" id="fr-st" value="' + esc(f.sous_titre || '') + '"></label>' +
      '<div class="row2" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px"><label class="l">Jour<input class="f" type="date" id="fr-j" value="' + isoJour(d) + '"></label><label class="l">Début<input class="f" type="time" id="fr-hd" value="' + hhmm(d) + '"></label><label class="l">Fin<input class="f" type="time" id="fr-hf" value="' + (fi ? hhmm(fi) : '') + '"></label></div>' +
      '<label class="l">Lieu<input class="f" id="fr-lieu" value="' + esc(f.lieu || '') + '"></label><label class="l">Pour qui (texte affiché)<input class="f" id="fr-pub" value="' + esc(f.public_vise || '') + '"></label>' +
      '<label class="l">Visible dans l\'appli pour<select class="f" id="fr-cib">' + [['jeunes', 'Les familles de l\'école de tennis (jeunes)'], ['adultes', 'Les adultes'], ['tous', 'Tout le club']].map(function (x) { return '<option value="' + x[0] + '"' + ((f.public_cible || 'tous') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select><span class="mut" style="font-weight:400">La tombola reste visible par tout le club. Le lien d\'invitation marche pour tout le monde.</span></label>' +
      '<div class="row2" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px"' + (adu ? ' hidden' : '') + '><label class="l">Prix du ticket (€)<input class="f" type="number" step="0.5" min="0" id="fr-pt" value="' + f.prix_ticket + '"></label><label class="l">Tickets par carnet<input class="f" type="number" min="1" id="fr-cn" value="' + f.carnet_nb + '"></label><label class="l">Prix du carnet (€)<input class="f" type="number" step="0.5" min="0" id="fr-pc" value="' + f.prix_carnet + '"></label></div>' +
      '<label class="l"' + (adu ? ' hidden' : '') + '>Autres formules de tickets<input class="f" id="fr-form" placeholder="7=10 ; 15=20" value="' + esc(formulesVersTexte(f.formules)) + '"><span class="mut" style="font-weight:400">Nombre de tickets = prix (ex. 7=10, 15=20 : 7 tickets pour 10 €, 15 pour 20 €). L\'appli calcule toujours le prix le plus avantageux.</span></label>' +
      '<div class="l">Affiches<span class="mut" style="font-weight:400">' + affichesDe(f).length + ' affiche' + (affichesDe(f).length > 1 ? 's' : '') + ' en ligne : affiche de la fête, tombola, flyer d\'invitation…</span><a class="btn sm line" href="javascript:void 0" id="fr-aff" style="align-self:flex-start;margin-top:4px">Gérer les affiches</a></div>' +
      '<button class="btn" id="fr-ok">Enregistrer</button></div>';
    $('fr-aff').onclick = function () { F.onglet = A.feteOnglet = 'affiches'; onglets(); charger(); };
    $('fr-ok').onclick = function () {
      var b = this; b.disabled = true;
      Promise.resolve().then(function () {
        var row = { inscription_ouverte: $('fr-ins').checked, tombola_ouverte: $('fr-tom').checked, paiement_en_ligne: $('fr-pel').checked, actif: $('fr-act').checked, titre: $('fr-titre').value.trim() || f.titre, sous_titre: $('fr-st').value.trim() || null,
          debut: combine($('fr-j').value, $('fr-hd').value).toISOString(), fin: $('fr-hf').value ? combine($('fr-j').value, $('fr-hf').value).toISOString() : null, lieu: $('fr-lieu').value.trim() || null, public_vise: $('fr-pub').value.trim() || null, public_cible: $('fr-cib').value,
          prix_ticket: +$('fr-pt').value || 0, carnet_nb: Math.max(1, parseInt($('fr-cn').value, 10) || 1), prix_carnet: +$('fr-pc').value || 0 };
        if ($('fr-form')) row.formules = texteVersFormules($('fr-form').value);
        return q(sb.from('fetes').update(row).eq('edition', f.edition).select('*').single());
      }).then(function (r) {
        var cible = r.public_cible !== f.public_cible; Object.assign(fete, r);
        return evtDePage(fete, cible).then(function () { toast('Réglages enregistrés (agenda mis à jour)'); }, function () { toast('Réglages enregistrés, mais l\'agenda n\'a pas pu être mis à jour'); });
      }).then(function () { charger(); }).catch(function () { b.disabled = false; toast('Enregistrement impossible'); });
    };
  };

  // Plusieurs affiches par fête : chacune a sa place (en haut, tombola, flyer, en bas). Chaque action est enregistrée tout de suite.
  var affiches = function () {
    var L = affichesDe(fete), adu = fete.public_cible === 'adultes';
    var places = AFF_PLACES.filter(function (p) { return !(adu && (p[0] === 'tombola' || p[0] === 'flyer')); });
    var optP = function (v) { return places.map(function (p) { return '<option value="' + p[0] + '"' + (v === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join(''); };
    C().innerHTML = '<div class="stack" style="max-width:760px">' +
      '<p class="mut small" style="margin:0">Téléverse les images (JPG ou PNG, 10 Mo max) et choisis où chacune s\'affiche sur la page des familles. Les familles peuvent les agrandir et les télécharger.' + (adu ? '' : ' Sans flyer, c\'est l\'affiche du haut qui est envoyée en invitation.') + '</p>' +
      (L.length ? L.map(function (a, i) {
        return '<div class="card" style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap"><a href="' + esc(imgAff(a.url)) + '" target="_blank" rel="noopener"><img src="' + esc(imgAff(a.url)) + '" alt="" style="width:110px;max-height:160px;object-fit:cover;border-radius:8px;display:block"></a>' +
          '<div class="stack" style="flex:1;min-width:220px;gap:8px"><label class="l">Nom de l\'affiche<input class="f" data-afn="' + i + '" maxlength="60" value="' + esc(a.titre || '') + '" placeholder="Ex. Affiche de la tombola"></label>' +
          '<label class="l">Où l\'afficher<select class="f" data-afp="' + i + '">' + optP(a.place) + '</select></label>' +
          '<div class="chips"><label class="btn sm line" style="cursor:pointer">Remplacer<input type="file" accept="image/jpeg,image/png,image/webp" data-afr="' + i + '" hidden></label>' + (i ? '<button class="btn sm ghost" data-afu="' + i + '" title="Monter">↑</button>' : '') + '<button class="btn sm ko" data-afx="' + i + '">Supprimer</button></div></div></div>';
      }).join('') : '<div class="card empty">Aucune affiche pour l\'instant.</div>') +
      '<div class="card stack" style="gap:10px"><b>+ Ajouter une affiche</b><div class="row2" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="l">Où l\'afficher<select class="f" id="af-p">' + optP(L.some(function (a) { return a.place === 'haut'; }) ? (adu ? 'autre' : 'tombola') : 'haut') + '</select></label>' +
      '<label class="l">Nom (facultatif)<input class="f" id="af-n" maxlength="60" placeholder="Ex. Affiche de la tombola"></label></div>' +
      '<label class="btn" style="cursor:pointer;align-self:flex-start">Choisir l\'image…<input type="file" accept="image/jpeg,image/png,image/webp" id="af-f" hidden></label><span class="mut xs" id="af-etat"></span></div></div>';
    var enreg = function (liste, msg) {
      var row = { affiches: liste, affiche_url: (liste.filter(function (a) { return a.place === 'haut'; })[0] || {}).url || null, flyer_url: (liste.filter(function (a) { return a.place === 'flyer'; })[0] || {}).url || null };
      return q(sb.from('fetes').update(row).eq('edition', fete.edition).select('*').single()).then(function (r) { Object.assign(fete, r); toast(msg); affiches(); });
    };
    var copie = function () { return L.map(function (a) { return { url: a.url, titre: a.titre || '', place: a.place }; }); };
    all('[data-afn]').forEach(function (i) { i.onchange = function () { var l = copie(); l[+i.dataset.afn].titre = i.value.trim(); enreg(l, 'Nom enregistré').catch(function () { toast('Enregistrement impossible'); }); }; });
    all('[data-afp]').forEach(function (i) { i.onchange = function () { var l = copie(); l[+i.dataset.afp].place = i.value; enreg(l, 'Emplacement enregistré').catch(function () { toast('Enregistrement impossible'); }); }; });
    all('[data-afu]').forEach(function (b) { b.onclick = function () { var l = copie(), k = +b.dataset.afu, x = l.splice(k, 1)[0]; l.splice(k - 1, 0, x); enreg(l, 'Ordre enregistré').catch(function () { toast('Enregistrement impossible'); }); }; });
    all('[data-afx]').forEach(function (b) { b.onclick = function () { if (!confirm('Supprimer cette affiche ?')) return; var l = copie(), x = l.splice(+b.dataset.afx, 1)[0]; enreg(l, 'Affiche supprimée').then(function () { effacerAffiche(x.url); }).catch(function () { toast('Suppression impossible'); }); }; });
    all('[data-afr]').forEach(function (i) {
      i.onchange = function () {
        var fi = i.files[0]; if (!fi) return; var k = +i.dataset.afr, ancien = L[k].url; toast('Envoi de l\'affiche…');
        envoyerAffiche(fi, 'fetes/' + fete.edition).then(function (url) { var l = copie(); l[k].url = url; return enreg(l, 'Affiche remplacée'); }).then(function () { effacerAffiche(ancien); }).catch(function (e) { toast(erreurAffiche(e)); });
      };
    });
    $('af-f').onchange = function () {
      var fi = this.files[0]; if (!fi) return; var place = $('af-p').value, nom = $('af-n').value.trim() || (AFF_PLACES.filter(function (p) { return p[0] === place; })[0] || [])[1] || '';
      $('af-etat').textContent = 'Envoi de « ' + fi.name + ' »…';
      envoyerAffiche(fi, 'fetes/' + fete.edition).then(function (url) { var l = copie(); l.push({ url: url, titre: nom, place: place }); return enreg(l, 'Affiche ajoutée'); }).catch(function (e) { $('af-etat').textContent = ''; toast(erreurAffiche(e)); });
    };
  };

  var charger = function () { C().innerHTML = '<div class="skel"></div>'; ({ presences: presences, tombola: tombola, lots: lots, reglages: reglages, affiches: affiches })[F.onglet](); };
  q(sb.from('fetes').select('*').order('debut', { ascending: false })).then(function (l) {
    FT = l || [];
    if (tombo) FT = FT.filter(function (f) { return f.public_cible !== 'adultes'; }); // la tombola n'est que dans les fêtes des familles
    fete = FT.filter(function (f) { return f.edition === F.ed; })[0] || (tombo ? FT[0] : null);
    if (!fete) { C().innerHTML = '<div class="card empty">' + (tombo ? 'Aucune fête avec tombola.' : 'Cette fête est introuvable.') + '</div>'; return; }
    onglets(); charger();
  }).catch(function () { C().innerHTML = '<div class="card empty">Impossible de charger les données. Recharge la page.</div>'; });
}

// Affiches d'une fête ; avant la colonne « affiches », on reprend l'affiche et le flyer
function affichesDe(f) {
  if (f && Array.isArray(f.affiches) && f.affiches.length) return f.affiches.filter(function (a) { return a && a.url; });
  var l = [];
  if (f && f.affiche_url) l.push({ url: f.affiche_url, titre: 'Affiche de la fête', place: 'haut' });
  if (f && f.flyer_url) l.push({ url: f.flyer_url, titre: 'Flyer d\'invitation', place: 'flyer' });
  return l;
}
function imgAff(u) { return !u ? '' : /^https?:/.test(u) ? u : '../' + u; }
// Page d'accueil des événements : une carte par catégorie, cliquable
// Carte du hub Événements (et du haut de la page Animations)
function carteHub(href, emoji, titre, desc, info, accent) {
  return '<a class="card hubc" href="' + href + '"' + (accent ? ' style="border-color:' + accent + '"' : '') + '><span class="hube">' + emoji + '</span><div style="min-width:0;flex:1"><b style="font-size:17px">' + esc(titre) + '</b><div class="mut small">' + desc + '</div>' + (info ? '<div class="small" style="margin-top:6px;font-weight:600;color:var(--ac)">' + info + '</div>' : '') + '</div><span class="mut" style="font-size:22px">›</span></a>';
}
// Tout ce qui est « animation » au même endroit : animations avec page (fête de Noël, apéro…), tombola, jeux, puis les animations de l'agenda.
function chargerAnimationsHub() {
  return Promise.all([
    q(sb.from('fetes').select('*').order('debut', { ascending: false })).catch(function () { return []; }),
    q(sb.from('fete_participations').select('edition, annule')).catch(function () { return []; }),
    q(sb.from('tombola_commandes').select('edition, nb, statut')).catch(function () { return []; })
  ]).then(function (r) {
    var FT = r[0] || [], P = r[1] || [], T = r[2] || [], h = '';
    FT.forEach(function (f) {
      var n = P.filter(function (x) { return x.edition === f.edition && !x.annule; }).length, d = new Date(f.debut), adu = f.public_cible === 'adultes';
      h += carteHub('#/fetes/' + encodeURIComponent(f.edition), adu ? '🥂' : '🎄', f.titre + ' ' + d.getFullYear(), esc(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })) + (adu ? ' · qui vient, page des adhérents, affiche' : ' · qui vient, page des familles, affiche'), adu ? n + ' adhérent' + (n > 1 ? 's' : '') + ' confirmé' + (n > 1 ? 's' : '') : n + ' famille' + (n > 1 ? 's' : '') + ' confirmée' + (n > 1 ? 's' : ''), adu ? 'var(--navy)' : '#b8862b');
    });
    if (FT.some(function (f) { return f.public_cible !== 'adultes'; })) {
      var payes = T.filter(function (x) { return x.statut === 'paye'; }).reduce(function (s, x) { return s + x.nb; }, 0), res = T.filter(function (x) { return x.statut === 'reserve'; }).length;
      h += carteHub('#/fetes/tombola', '🎟️', 'Tombola', 'Tickets réservés et payés, vente sur place, lots et tirage', payes + ' ticket' + (payes > 1 ? 's' : '') + ' payé' + (payes > 1 ? 's' : '') + (res ? ' · ' + res + ' réservation' + (res > 1 ? 's' : '') + ' à encaisser' : ''));
    }
    h += carteHub('#/fetes/jeux', '🎾', 'Jeux', 'One Point Slam, roi du terrain, montante-descendante, défis à points, avec écran du club en direct', 'Tirage au sort, malus, palmarès');
    h += '<button class="card hubc" id="hub-page" style="border-style:dashed;text-align:left;cursor:pointer;font:inherit;color:inherit"><span class="hube">➕</span><div style="min-width:0;flex:1"><b style="font-size:17px">Nouvelle animation</b><div class="mut small">L\'assistant te guide : infos, réponse (Présent / Absent ou inscription), affiche, tarif, lots, budget…</div></div></button>';
    return { html: h, nb: FT.length };
  });
}
function hubEvenements(m) {
  m.innerHTML = entete('Événements', 'Clique sur une catégorie pour la gérer. Les séances CLOC\'ARENA sont dans Compétitions → CLOC\'ARENA → Tweener.', '<button class="btn" id="hub-new">Nouvel événement</button>') + '<div id="hub" class="hub"><div class="skel"></div></div>';
  $('hub-new').onclick = function () { assistantEvenement(); };
  var depuis = new Date(Date.now() - 864e5).toISOString();
  Promise.all([
    q(sb.from('fetes').select('edition, debut, fin').order('debut', { ascending: false })).catch(function () { return []; }),
    q(sb.from('evenements').select('type, fete_edition').neq('type', 'seance').gte('debut', depuis)).catch(function () { return []; })
  ]).then(function (r) {
    var FT = r[0] || [], E = r[1] || [], h = '';
    var nb = function (t) { var n = E.filter(function (x) { return x.type === t; }).length; return n ? n + ' à venir' : 'Rien de prévu'; };
    var reliees = E.map(function (x) { return x.fete_edition; }).filter(Boolean);
    var fetesAVenir = FT.filter(function (f) { return new Date(f.fin || f.debut) > new Date(Date.now() - 864e5) && reliees.indexOf(f.edition) < 0; }).length, nAnim = E.filter(function (x) { return x.type === 'animation'; }).length + fetesAVenir;
    h += carteHub('#/fetes/animation', '🎉', 'Animations', 'Fête de Noël, tombola, apéro, jeux (One Point Slam…), Miss Cup, animations ponctuelles', nAnim ? nAnim + ' à venir' : 'Rien de prévu', '#b8862b');
    h += carteHub('#/fetes/stage', '🏕️', 'Stages', 'Stages de vacances (dont stage d\'hiver multisport) et stages adultes', nb('stage'));
    h += carteHub('#/fetes/tournoi', '🏆', 'Tournois', 'Tournois et compétitions organisés au club', nb('tournoi'));
    h += carteHub('#/fetes/autre', '📌', 'Réunions / AG et autres', 'Réunions, assemblée générale et tout le reste', E.filter(function (x) { return x.type === 'reunion' || x.type === 'autre'; }).length ? E.filter(function (x) { return x.type === 'reunion' || x.type === 'autre'; }).length + ' à venir' : 'Rien de prévu');
    $('hub').innerHTML = h;
  });
}
// ---------- Options d'un événement (assistant et bouton « Options » de chaque événement) ----------
function slugPage(titre, jour) { return String(titre).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '-' + String(jour).slice(0, 4); }
// Page dédiée (affiche, qui vient, lots) : créée masquée, on la complète dans ses réglages ; reliée à l'animation de l'agenda
function creerPageEvt(e, publicCible, lots) {
  var page = { edition: slugPage(e.titre, e.debut), titre: e.titre, debut: e.debut, fin: e.fin || null, lieu: e.lieu || null, public_cible: publicCible || 'tous',
    actif: false, inscription_ouverte: true, tombola_ouverte: !!lots, prix_ticket: 2, carnet_nb: 5, prix_carnet: 8, tirage_publie: false };
  return q(sb.from('fetes').insert(page).select('edition').single()).then(function (p) {
    if (!e.id) return p;
    e.fete_edition = p.edition;
    return q(sb.from('evenements').update({ fete_edition: p.edition }).eq('id', e.id).select('id').single()).then(function () { return p; }, function () { return p; });
  });
}
// Une page (Fête de Noël…) est une animation de l'agenda : on crée ou met à jour son événement relié (evenements.fete_edition).
// Groupes = public de la page (Jeunes, Adultes ou les deux) : à la création, ou quand « Visible pour » change.
function evtDePage(f, groupes) {
  return chargerGroupes().then(function () {
    var noms = f.public_cible === 'jeunes' ? ['Jeunes'] : f.public_cible === 'adultes' ? ['Adultes'] : ['Jeunes', 'Adultes'];
    var gs = A.groupes.filter(function (g) { return g.type === 'profil' && noms.indexOf(g.nom) >= 0; }).map(function (g) { return g.id; });
    return q(sb.from('evenements').select('id').eq('fete_edition', f.edition).maybeSingle()).then(function (x) {
      var row = { titre: f.titre, debut: f.debut, fin: f.fin || null, lieu: f.lieu || null };
      var nouveau = !x;
      if ((nouveau || groupes) && gs.length && (f.public_cible === 'jeunes' || f.public_cible === 'adultes')) row.public = false; // réservée aux jeunes ou aux adultes : pas affichée à tout le monde
      return (x ? q(sb.from('evenements').update(row).eq('id', x.id).select('id').single())
        : q(sb.from('evenements').insert(Object.assign({ type: 'animation', statut: 'prevu', public: true, inscription_ouverte: false, fete_edition: f.edition, created_by: A.user.id, description: f.sous_titre || f.public_vise || null }, row)).select('id').single())
      ).then(function (r) {
        if (!nouveau && !groupes) return r.id;
        return q(sb.from('evenement_groupes').delete().eq('evenement_id', r.id)).then(function () { return gs.length ? q(sb.from('evenement_groupes').insert(gs.map(function (g) { return { evenement_id: r.id, groupe_id: g }; }))) : null; }).then(function () { return r.id; });
      });
    });
  });
}
// Carte « à la une » sur l'accueil de l'appli, ajoutée en premier ; garde les cartes déjà en place (ou celles proposées par défaut)
function ajouterUne(e, lien, publicCible) {
  return Promise.all([
    q(sb.from('reglages_publics').select('valeur').eq('cle', 'accueil').maybeSingle()),
    q(sb.from('evenements').select('id, titre, debut, type, statut').gte('debut', new Date().toISOString()).order('debut').limit(60)).catch(function () { return []; }),
    q(sb.from('fetes').select('edition, titre, actif, public_cible, debut')).catch(function () { return []; })
  ]).then(function (r) {
    var v = (r[0] && r[0].valeur) || {};
    var une = Array.isArray(v.une) ? v.une : uneDefautG(r[1] || [], r[2] || []);
    var d = new Date(e.debut), fin = e.fin ? new Date(e.fin) : null;
    var quand = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + fmtH(d) + (fin ? ' – ' + fmtH(fin) : '');
    une.unshift({ id: 'u' + Date.now(), actif: true, titre: e.titre, quand: quand.charAt(0).toUpperCase() + quand.slice(1), texte: e.description || '', image: '', lien: lien, lien_txt: 'Voir', couleur: 'ac', public: publicCible || 'tous', debut: '', fin: isoJour(fin || d) });
    v.une = une;
    return q(sb.from('reglages_publics').upsert({ cle: 'accueil', valeur: v, maj_le: new Date().toISOString() }));
  });
}
function enregistrerBudget(evtId, lignes) {
  var L = lignes.filter(function (l) { return String(l.nom || '').trim(); }).map(function (l, i) { return { evenement_id: evtId, nom: String(l.nom).trim(), prix: parseFloat(String(l.prix || 0).replace(',', '.')) || 0, quantite: parseFloat(String(l.qte || l.quantite || 1).replace(',', '.')) || 0, ordre: i }; });
  return q(sb.from('evenement_budget').delete().eq('evenement_id', evtId)).then(function () { return L.length ? q(sb.from('evenement_budget').insert(L)) : null; });
}
// Tombola : mêmes formules et même calcul que l'appli des familles (et que la base, prive.tombola_montant)
function formulesTombola(f) {
  var l = [{ nb: 1, prix: +f.prix_ticket || 0 }];
  if (+f.carnet_nb > 1) l.push({ nb: +f.carnet_nb, prix: +f.prix_carnet || 0 });
  (Array.isArray(f.formules) ? f.formules : []).forEach(function (x) { if (x && +x.nb > 1) l.push({ nb: +x.nb, prix: +x.prix || 0 }); });
  var u = {}; l.forEach(function (x) { if (!(x.nb in u) || x.prix < u[x.nb]) u[x.nb] = x.prix; });
  return Object.keys(u).map(function (k) { return { nb: +k, prix: u[k] }; }).sort(function (a, b) { return a.nb - b.nb; });
}
function prixTombola(f, n) {
  var fl = formulesTombola(f), b = [0]; n = Math.max(0, n);
  for (var i = 1; i <= n; i++) { b[i] = Infinity; fl.forEach(function (x) { if (x.nb <= i && b[i - x.nb] + x.prix < b[i]) b[i] = b[i - x.nb] + x.prix; }); }
  return Math.round(b[n] * 100) / 100;
}
function texteFormulesTombola(f) { return formulesTombola(f).map(function (x) { return x.nb === 1 ? euros(x.prix) + ' le ticket' : x.nb + ' pour ' + euros(x.prix); }).join(' · '); }
// « 7=10, 15=20 » ⇄ [{nb:7,prix:10},{nb:15,prix:20}]
function formulesVersTexte(l) { return (Array.isArray(l) ? l : []).map(function (x) { return x.nb + '=' + String(x.prix).replace('.', ','); }).join(', '); }
function texteVersFormules(t) { return String(t || '').split(/[;]+|,(?!\d)/).map(function (x) { var m = x.replace(/€/g, '').match(/^\s*(\d+)\s*(?:=|pour|:)\s*(\d+(?:[.,]\d+)?)\s*$/i); return m ? { nb: +m[1], prix: +m[2].replace(',', '.') } : null; }).filter(function (x) { return x && x.nb > 1; }); }
function eurosG(n) { return (+n || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; }
// « Options » d'un événement déjà créé : budget du club, page avec affiche, à la une, prévenir les adhérents
function optionsEvenement(e, apres) {
  var B = [], page = null;
  Promise.all([
    q(sb.from('evenement_budget').select('*').eq('evenement_id', e.id).order('ordre')).catch(function () { return []; }),
    q(sb.from('fetes').select('edition, titre, debut')).catch(function () { return []; })
  ]).then(function (r) {
    B = (r[0] || []).map(function (l) { return { nom: l.nom, prix: String(l.prix).replace('.', ','), qte: String(+l.quantite) }; });
    if (!B.length) B.push({ nom: '', prix: '', qte: '1' });
    page = (r[1] || []).filter(function (f) { return e.fete_edition ? f.edition === e.fete_edition : f.titre === e.titre && isoJour(new Date(f.debut)) === isoJour(new Date(e.debut)); })[0] || null;
    panneau('Options · ' + e.titre, '', function () { dessiner(); });
  });
  var total = function () { return B.reduce(function (s, l) { return s + (parseFloat(String(l.prix).replace(',', '.')) || 0) * (parseFloat(l.qte) || 0); }, 0); };
  var lire = function () { all('[data-ob]').forEach(function (i) { var v = i.dataset.ob.split('|'); B[+v[0]][v[1]] = i.value; }); };
  var dessiner = function () {
    var h = '<div class="stack">' +
      '<div class="card stack" style="gap:8px"><b>🧾 Budget du club</b><span class="mut xs">L\'argent à prévoir pour cet événement. Visible seulement par l\'équipe du club.</span>' +
      '<div class="tw"><table class="t"><thead><tr><th>Nom</th><th style="width:90px">Prix €</th><th style="width:84px">Qté</th><th style="width:90px">Total</th><th></th></tr></thead><tbody>' + B.map(function (l, i) {
        var t = (parseFloat(String(l.prix).replace(',', '.')) || 0) * (parseFloat(l.qte) || 0);
        return '<tr><td><input class="f" data-ob="' + i + '|nom" value="' + esc(l.nom) + '" placeholder="Ex. Chocolats"></td><td><input class="f" inputmode="decimal" data-ob="' + i + '|prix" value="' + esc(l.prix) + '"></td><td><input class="f" type="number" min="0" data-ob="' + i + '|qte" value="' + esc(l.qte) + '"></td><td class="small">' + eurosG(t) + '</td><td><button class="btn sm ghost" data-obx="' + i + '" aria-label="Retirer">×</button></td></tr>';
      }).join('') + '</tbody></table></div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span class="chips"><button class="btn sm line" id="ob-add">+ Ajouter une ligne</button><button class="btn sm line" id="ob-csv">Exporter</button></span><b>Total : ' + eurosG(total()) + '</b></div>' +
      '<button class="btn sm" id="ob-ok" style="align-self:flex-start">Enregistrer le budget</button></div>' +
      '<div class="card stack" style="gap:8px"><b>🖼️ Affiche</b><span class="mut xs">En haut de la page de l\'événement dans l\'appli. Les familles peuvent l\'agrandir et la télécharger. JPG ou PNG, 10 Mo max.</span>' +
        (e.affiche_url ? '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><a href="' + esc(e.affiche_url) + '" target="_blank" rel="noopener"><img src="' + esc(e.affiche_url) + '" alt="" style="width:90px;border-radius:8px;display:block"></a><div class="chips"><label class="btn sm line" style="cursor:pointer">Remplacer<input type="file" accept="image/jpeg,image/png,image/webp" id="oa-f" hidden></label><button class="btn sm ko" id="oa-x">Supprimer</button></div></div>'
          : '<label class="btn sm" style="cursor:pointer;align-self:flex-start">Ajouter l\'affiche…<input type="file" accept="image/jpeg,image/png,image/webp" id="oa-f" hidden></label>') + '<span class="mut xs" id="oa-etat"></span></div>' +
      '<div class="card stack" style="gap:8px"><b>📄 Page dédiée</b>' + (page ? '<span class="mut xs">La page existe : affiches, qui vient, lots et réglages.</span><a class="btn sm line" style="align-self:flex-start" href="#/fetes/' + encodeURIComponent(page.edition) + '">Ouvrir la page</a>' :
        '<span class="mut xs">Une page comme la fête de Noël : qui vient, invitation, plusieurs affiches. Créée masquée.</span><div class="chips"><select class="f" id="op-pc" style="width:auto">' + UNE_PUBLIC_G.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('') + '</select><label class="c"><input type="checkbox" id="op-lots"> Avec tombola / lots</label><button class="btn sm" id="op-page">Créer la page</button></div>') + '</div>' +
      '<div class="card stack" style="gap:8px"><b>⭐ À la une de l\'accueil</b><span class="mut xs">Ajoute une carte en haut de l\'accueil de l\'appli, jusqu\'au jour de l\'événement. Tu la règles ensuite dans Agenda et activités → À la une.</span><div class="chips"><select class="f" id="ou-pc" style="width:auto">' + UNE_PUBLIC_G.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('') + '</select><button class="btn sm" id="ou-ok">Mettre à la une</button></div></div>' +
      '<div class="card stack" style="gap:8px"><b>🔔 Prévenir les adhérents concernés</b><span class="mut xs">' + (groupesDe(e).length ? 'Envoyé aux familles des groupes de l\'événement.' : 'Pas de groupe choisi : envoyé à tout le club.') + '</span><textarea class="f" id="on-m" rows="3" placeholder="Message">' + esc(e.titre) + '</textarea><button class="btn sm" id="on-ok" style="align-self:flex-start">Envoyer</button></div>' +
      '<div class="card stack" style="gap:8px"><b>💶 Prix, inscriptions, Présent / Absent</b><span class="mut xs">Dans la fiche de l\'événement.</span><button class="btn sm line" id="oe-mod" style="align-self:flex-start">Modifier l\'événement</button></div></div>';
    $('ov-c').innerHTML = h;
    all('[data-ob]').forEach(function (i) { i.onchange = function () { lire(); dessiner(); }; });
    all('[data-obx]').forEach(function (b) { b.onclick = function () { lire(); B.splice(+b.dataset.obx, 1); if (!B.length) B.push({ nom: '', prix: '', qte: '1' }); dessiner(); }; });
    $('ob-add').onclick = function () { lire(); B.push({ nom: '', prix: '', qte: '1' }); dessiner(); };
    $('ob-csv').onclick = function () { lire(); csv('budget-' + slugPage(e.titre, e.debut) + '.csv', [['Nom', 'Prix', 'Quantité', 'Total']].concat(B.filter(function (l) { return l.nom; }).map(function (l) { var p = parseFloat(String(l.prix).replace(',', '.')) || 0, n = parseFloat(l.qte) || 0; return [l.nom, p, n, p * n]; })).concat([['Total', '', '', total()]])); };
    $('ob-ok').onclick = function () { lire(); var b = this; b.disabled = true; enregistrerBudget(e.id, B).then(function () { toast('Budget enregistré : ' + eurosG(total())); }).catch(function () { toast('Enregistrement impossible'); }).then(function () { b.disabled = false; }); };
    if ($('op-page')) $('op-page').onclick = function () { var b = this; b.disabled = true; creerPageEvt(e, $('op-pc').value, $('op-lots').checked).then(function (p) { fermer(); toast('Page créée : ajoute les affiches'); A.feteOnglet = 'affiches'; location.hash = '#/fetes/' + encodeURIComponent(p.edition); }).catch(function (x) { b.disabled = false; toast(/duplicate|unique/i.test(String(x && x.message)) ? 'Une page avec ce titre existe déjà cette année' : 'Création impossible'); }); };
    var majAffiche = function (url, msg) {
      var ancien = e.affiche_url;
      return q(sb.from('evenements').update({ affiche_url: url }).eq('id', e.id).select('id').single()).then(function () { e.affiche_url = url; toast(msg); if (ancien && ancien !== url) effacerAffiche(ancien); dessiner(); });
    };
    $('oa-f').onchange = function () {
      var fi = this.files[0]; if (!fi) return; $('oa-etat').textContent = 'Envoi de « ' + fi.name + ' »…';
      envoyerAffiche(fi, 'evenements').then(function (url) { return majAffiche(url, e.affiche_url ? 'Affiche remplacée' : 'Affiche ajoutée'); }).catch(function (x) { if ($('oa-etat')) $('oa-etat').textContent = ''; toast(erreurAffiche(x)); });
    };
    if ($('oa-x')) $('oa-x').onclick = function () { if (confirm('Supprimer l\'affiche de cet événement ?')) majAffiche(null, 'Affiche supprimée').catch(function () { toast('Suppression impossible'); }); };
    $('ou-ok').onclick = function () { var b = this; b.disabled = true; ajouterUne(e, page ? '#/fete/' + page.edition : '#/evenement/' + e.id, $('ou-pc').value).then(function () { toast('Ajouté à la une de l\'accueil'); }).catch(function () { b.disabled = false; toast('Enregistrement impossible'); }); };
    $('on-ok').onclick = function () { var t = $('on-m').value.trim(); if (!t) return toast('Écris un message'); var b = this; b.disabled = true; diffuser({ titre: e.titre, texte: t, cible: groupesDe(e).length ? 'evenement' : 'tous', evt: e.id, lien: '#/evenement/' + e.id, source: 'direct' }).then(function () { b.disabled = false; }); };
    $('oe-mod').onclick = function () { fermer(); if (apres) apres(e); };
  };
}
function groupesDe(e) { var ids = []; if (e.groupe_id) ids.push(e.groupe_id); (e.evenement_groupes || []).forEach(function (g) { if (ids.indexOf(g.groupe_id) < 0) ids.push(g.groupe_id); }); return ids; }
// ---------- Assistant « Nouvel événement » : 4 étapes (type, infos, fonctions, récapitulatif) ----------
// Les fonctions cochées décident de ce qui est créé : un événement de l'agenda, et une page avec affiche quand il en faut une.
var ASS_TYPES = [['animation', '🎉', 'Animation', 'Fête, apéro, jeux, Miss Cup…'], ['stage', '🏕️', 'Stage', 'Stages de vacances, stages adultes'], ['tournoi', '🏆', 'Tournoi', 'Tournois et compétitions au club'], ['reunion', '🗂️', 'Réunion / AG', 'Réunions du bureau, assemblée générale'], ['autre', '📌', 'Autre', 'En cas de besoin']];
var ASS_FONCTIONS = [
  ['affiche', '🖼️', 'Affiche', 'Une image (JPG ou PNG) en haut de la page de l\'événement : les familles l\'agrandissent et la téléchargent.'],
  ['page', '📄', 'Page dédiée', 'Une page comme la fête de Noël : qui vient, invitation à partager, plusieurs affiches.'],
  ['payant', '💶', 'Payant', 'Un prix par personne (sinon c\'est gratuit).'],
  ['lots', '🎟️', 'Tombola / lots', 'Tickets, lots et tirage au sort (avec la page dédiée).'],
  ['une', '⭐', 'À la une de l\'accueil', 'Une carte en haut de l\'accueil de l\'appli.'],
  ['budget', '🧾', 'Budget du club', 'L\'argent à prévoir : nom, prix, quantité et total (visible par l\'équipe du club seulement).'],
  ['prevenir', '🔔', 'Prévenir les adhérents concernés', 'Un message et une notification dès la création.']
];
function assistantEvenement(typeDepart) {
  var W = { etape: typeDepart ? 2 : 1, type: typeDepart || '', titre: '', jour: '', hd: '', hf: '', jourFin: '', lieu: '', qui: 'groupes', groupes: [], reponse: 'presence', places: '', prix: '', f: {}, budget: [{ nom: '', prix: '', qte: '1' }], message: '' };
  var nomType = function () { var t = ASS_TYPES.filter(function (x) { return x[0] === W.type; })[0]; return t ? t[2] : ''; };
  var lire = function (r) {
    if (W.etape === 2) {
      W.titre = $('as-t').value.trim(); W.jour = $('as-j').value; W.hd = $('as-hd').value; W.hf = $('as-hf').value; W.jourFin = $('as-jf').value; W.lieu = $('as-l').value.trim();
      W.qui = (r.querySelector('input[name="as-qui"]:checked') || {}).value || 'groupes'; W.groupes = lus(r, 'as-g');
    }
    if (W.etape === 3) {
      W.reponse = (r.querySelector('input[name="as-rep"]:checked') || {}).value || 'aucune'; W.places = $('as-pl') ? $('as-pl').value : W.places;
      all('[data-asf]', r).forEach(function (i) { W.f[i.dataset.asf] = i.checked; });
      if ($('as-px')) W.prix = $('as-px').value;
      if ($('as-msg')) W.message = $('as-msg').value;
      all('[data-asb]', r).forEach(function (i) { var v = i.dataset.asb.split('|'); W.budget[+v[0]][v[1]] = i.value; });
    }
  };
  var totalBudget = function () { return W.budget.reduce(function (s, l) { return s + (parseFloat(String(l.prix).replace(',', '.')) || 0) * (parseFloat(l.qte) || 0); }, 0); };
  var euros = function (n) { return n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; };
  var points = function () { return '<div class="as-pts">' + ['Type', 'Infos', 'Fonctions', 'Récapitulatif'].map(function (t, i) { return '<span class="' + (W.etape === i + 1 ? 'on' : W.etape > i + 1 ? 'fait' : '') + '">' + (i + 1) + '. ' + t + '</span>'; }).join('') + '</div>'; };
  var dessiner = function () {
    var h = points();
    if (W.etape === 1) {
      h += '<p class="small" style="margin:0 0 10px"><b>Quel type d\'événement ?</b></p><div class="as-types">' + ASS_TYPES.map(function (t) {
        return '<button class="as-type' + (W.type === t[0] ? ' on' : '') + '" data-ast="' + t[0] + '"><span class="hube">' + t[1] + '</span><span><b>' + t[2] + '</b><span class="mut xs" style="display:block">' + t[3] + '</span></span></button>';
      }).join('') + '</div>';
    } else if (W.etape === 2) {
      h += '<div class="stack"><label class="l">Titre<input class="f" id="as-t" maxlength="120" value="' + esc(W.titre) + '" placeholder="Ex. Apéro de Noël des adultes"></label>' +
        '<div class="row3"><label class="l">Jour<input class="f" type="date" id="as-j" value="' + esc(W.jour) + '"></label><label class="l">Début<input class="f" type="time" id="as-hd" value="' + esc(W.hd) + '"></label><label class="l">Fin<input class="f" type="time" id="as-hf" value="' + esc(W.hf) + '"></label></div>' +
        '<label class="l">Se termine un autre jour (facultatif)<input class="f" type="date" id="as-jf" value="' + esc(W.jourFin) + '"></label>' +
        '<label class="l">Lieu<input class="f" id="as-l" value="' + esc(W.lieu) + '" placeholder="Ex. Au club"></label>' +
        '<div class="sect">Pour qui ?</div><div class="chips">' + [['tous', 'Tout le club'], ['adultes', 'Les adultes'], ['jeunes', 'Les jeunes (école de tennis)'], ['groupes', 'Des groupes précis']].map(function (x) {
          return '<label class="chip' + (W.qui === x[0] ? ' on' : '') + '"><input type="radio" name="as-qui" value="' + x[0] + '"' + (W.qui === x[0] ? ' checked' : '') + ' style="display:none">' + x[1] + '</label>';
        }).join('') + '</div><div id="as-gr"' + (W.qui === 'groupes' ? '' : ' hidden') + '>' + choixGroupes(W.groupes, 'as-g') + '</div></div>';
    } else if (W.etape === 3) {
      h += '<div class="stack"><div class="sect" style="margin-top:0">Comment les adhérents répondent ?</div><div class="stack" style="gap:6px">' + [['presence', 'Ils confirment leur venue', 'Boutons Présent / Absent'], ['inscription', 'Sur inscription', 'Inscription dans l\'appli, places limitées si besoin'], ['aucune', 'Rien à répondre', 'Simple info dans l\'agenda']].map(function (x) {
          return '<label class="as-opt"><input type="radio" name="as-rep" value="' + x[0] + '"' + (W.reponse === x[0] ? ' checked' : '') + '><span><b>' + x[1] + '</b><span class="mut xs" style="display:block">' + x[2] + '</span></span></label>';
        }).join('') + '</div>' +
        (W.reponse === 'inscription' ? '<label class="l">Nombre de places (vide = illimité)<input class="f" type="number" min="1" id="as-pl" value="' + esc(W.places) + '"></label>' : '') +
        '<div class="sect">Quelles fonctions ?</div><span class="mut xs">Tu pourras en ajouter plus tard avec le bouton « Options » de l\'événement.</span><div class="stack" style="gap:6px">' + ASS_FONCTIONS.map(function (x) {
          var sous = '';
          if (x[0] === 'affiche' && W.f.affiche) sous = '<div style="display:flex;gap:10px;align-items:center;margin-top:6px;flex-wrap:wrap">' + (W.afficheApercu ? '<img src="' + W.afficheApercu + '" alt="" style="width:64px;border-radius:6px">' : '') + '<label class="btn sm line" style="cursor:pointer">' + (W.afficheFichier ? 'Changer d\'image' : 'Choisir l\'image…') + '<input type="file" accept="image/jpeg,image/png,image/webp" id="as-aff" hidden></label><span class="mut xs">' + (W.afficheFichier ? esc(W.afficheFichier.name) : 'Tu peux aussi l\'ajouter plus tard avec « Options ».') + '</span></div>';
          if (x[0] === 'payant' && W.f.payant) sous = '<label class="l" style="margin-top:6px">Prix par personne en €<input class="f" inputmode="decimal" id="as-px" value="' + esc(W.prix) + '" placeholder="Ex. 15"></label>';
          if (x[0] === 'prevenir' && W.f.prevenir) sous = '<textarea class="f" id="as-msg" rows="3" style="margin-top:6px" placeholder="Message aux adhérents concernés">' + esc(W.message) + '</textarea><span class="mut xs">' + ({ groupes: 'Envoyé aux familles des groupes choisis.', adultes: 'Envoyé aux adultes du club.', jeunes: 'Envoyé aux familles des jeunes du club.' }[W.qui] || 'Envoyé à tout le club.') + '</span>';
          if (x[0] === 'budget' && W.f.budget) sous = '<div class="tw" style="margin-top:6px"><table class="t"><thead><tr><th>Nom</th><th style="width:90px">Prix €</th><th style="width:84px">Qté</th><th style="width:90px">Total</th><th></th></tr></thead><tbody>' + W.budget.map(function (l, i) {
            var t = (parseFloat(String(l.prix).replace(',', '.')) || 0) * (parseFloat(l.qte) || 0);
            return '<tr><td><input class="f" data-asb="' + i + '|nom" value="' + esc(l.nom) + '" placeholder="Ex. Chocolats"></td><td><input class="f" inputmode="decimal" data-asb="' + i + '|prix" value="' + esc(l.prix) + '"></td><td><input class="f" type="number" min="0" data-asb="' + i + '|qte" value="' + esc(l.qte) + '"></td><td class="small">' + euros(t) + '</td><td><button class="btn sm ghost" data-asbx="' + i + '" aria-label="Retirer">×</button></td></tr>';
          }).join('') + '</tbody></table></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><button class="btn sm line" id="as-badd">+ Ajouter une ligne</button><b>Total : ' + euros(totalBudget()) + '</b></div>';
          return '<div class="as-opt' + (W.f[x[0]] ? ' on' : '') + '" style="display:block"><label style="display:flex;gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" data-asf="' + x[0] + '"' + (W.f[x[0]] ? ' checked' : '') + '><span>' + x[1] + ' <b>' + x[2] + '</b><span class="mut xs" style="display:block">' + x[3] + '</span></span></label>' + sous + '</div>';
        }).join('') + '</div><p class="mut xs" style="margin:0">L\'export Excel des inscrits ou de qui vient est toujours disponible sur la page de l\'événement.</p></div>';
    } else {
      var d = W.jour ? new Date(W.jour + 'T12:00:00') : null;
      var qui = { tous: 'Tout le club', adultes: 'Les adultes', jeunes: 'Les jeunes (école de tennis)', groupes: W.groupes.map(nomGroupe).join(', ') || 'Aucun groupe choisi' }[W.qui];
      var fs = ASS_FONCTIONS.filter(function (x) { return W.f[x[0]]; }).map(function (x) { return x[2] + (x[0] === 'payant' && W.prix ? ' (' + W.prix + ' €)' : '') + (x[0] === 'budget' ? ' (' + euros(totalBudget()) + ')' : '') + (x[0] === 'affiche' ? (W.afficheFichier ? ' (' + W.afficheFichier.name + ')' : ' (à ajouter ensuite)') : ''); });
      h += '<div class="card stack" style="gap:6px"><span class="eyebrow">' + esc(nomType()) + '</span><b style="font-size:18px">' + esc(W.titre || 'Sans titre') + '</b>' +
        '<span class="small">' + (d ? esc(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })) : 'Jour à choisir') + (W.hd ? ' · ' + W.hd.replace(':', 'h') + (W.hf ? ' – ' + W.hf.replace(':', 'h') : '') : '') + (W.lieu ? ' · ' + esc(W.lieu) : '') + '</span>' +
        '<span class="small">Pour : ' + esc(qui) + '</span><span class="small">Réponse : ' + { presence: 'Présent / Absent', inscription: 'Inscription' + (W.places ? ' (' + W.places + ' places)' : ''), aucune: 'Rien à répondre' }[W.reponse] + '</span>' +
        '<span class="small">Fonctions : ' + esc(fs.length ? fs.join(', ') : 'aucune') + '</span></div>' +
        (W.afficheApercu && W.f.affiche ? '<img src="' + W.afficheApercu + '" alt="" style="width:120px;border-radius:8px;margin-top:8px">' : '') + '<p class="mut xs">Ce qui sera créé : l\'événement dans l\'agenda des personnes concernées' + (W.f.page || W.f.lots ? ', et sa page dédiée (masquée tant que tu n\'as pas mis l\'affiche et coché « visible »)' : '') + '.</p>';
    }
    h += '<div class="chips" style="margin-top:14px;justify-content:space-between">' + (W.etape > 1 ? '<button class="btn line" id="as-prec">← Retour</button>' : '<span></span>') +
      (W.etape === 1 ? '' : W.etape < 4 ? '<button class="btn" id="as-suiv">Suivant →</button>' : '<button class="btn" id="as-ok">Créer l\'événement</button>') + '</div>';
    $('ov-c').innerHTML = h;
    var r = $('ov-c'); lierChips(r);
    all('[data-ast]', r).forEach(function (b) { b.onclick = function () { W.type = b.dataset.ast; W.etape = 2; dessiner(); }; });
    all('input[name="as-qui"]', r).forEach(function (i) { i.onchange = function () { all('input[name="as-qui"]', r).forEach(function (j) { j.parentNode.classList.toggle('on', j.checked); }); $('as-gr').hidden = i.value !== 'groupes'; }; });
    all('input[name="as-rep"], [data-asf]', r).forEach(function (i) { i.onchange = function () { lire(r); if (i.dataset.asf === 'lots' && i.checked) W.f.page = true; dessiner(); }; });
    if ($('as-aff')) $('as-aff').onchange = function () { var fi = this.files[0]; if (!fi) return; lire(r); if (W.afficheApercu) URL.revokeObjectURL(W.afficheApercu); W.afficheFichier = fi; W.afficheApercu = URL.createObjectURL(fi); dessiner(); };
    all('[data-asb]', r).forEach(function (i) { i.onchange = function () { lire(r); dessiner(); }; });
    all('[data-asbx]', r).forEach(function (b) { b.onclick = function () { lire(r); W.budget.splice(+b.dataset.asbx, 1); if (!W.budget.length) W.budget.push({ nom: '', prix: '', qte: '1' }); dessiner(); }; });
    if ($('as-badd')) $('as-badd').onclick = function () { lire(r); W.budget.push({ nom: '', prix: '', qte: '1' }); dessiner(); };
    if ($('as-prec')) $('as-prec').onclick = function () { lire(r); W.etape--; dessiner(); };
    if ($('as-suiv')) $('as-suiv').onclick = function () {
      lire(r);
      if (W.etape === 2) { if (!W.titre) return toast('Indique un titre'); if (!W.jour) return toast('Indique le jour'); if (W.qui === 'groupes' && !W.groupes.length) return toast('Choisis au moins un groupe'); }
      if (W.etape === 3 && W.f.payant && !(parseFloat(String(W.prix).replace(',', '.')) > 0)) return toast('Indique le prix');
      W.etape++; dessiner();
    };
    if ($('as-ok')) $('as-ok').onclick = function () { creer(this); };
  };
  var creer = function (b) {
    // « Les adultes » et « Les jeunes » : les groupes du même nom, pour que seules ces familles voient l'événement
    var nomG = { adultes: 'Adultes', jeunes: 'Jeunes' }[W.qui];
    var gsW = W.qui === 'groupes' ? W.groupes : nomG ? A.groupes.filter(function (g) { return g.type === 'profil' && g.nom === nomG; }).map(function (g) { return g.id; }) : [];
    if (nomG && !gsW.length) return toast('Groupe « ' + nomG + ' » introuvable (Adhérents → Groupes)');
    b.disabled = true;
    var debut = combine(W.jour, W.hd || '00:00'), fin = W.hf ? combine(W.jourFin || W.jour, W.hf) : null;
    var row = { titre: W.titre, type: W.type, debut: debut.toISOString(), fin: fin ? fin.toISOString() : null, lieu: W.lieu || null, statut: 'prevu', public: W.qui === 'tous',
      inscription_ouverte: W.reponse === 'inscription', places_max: W.reponse === 'inscription' && W.places ? +W.places : null, prix_euros: W.f.payant ? parseFloat(String(W.prix).replace(',', '.')) : null };
    var pc = W.qui === 'adultes' ? 'adultes' : W.qui === 'jeunes' ? 'jeunes' : 'tous', evt = null, page = null, soucis = [];
    var etape = function (p, quoi) { return p.catch(function () { soucis.push(quoi); }); };
    q(sb.from('evenements').insert(row).select('id').single()).then(function (x) {
      evt = Object.assign({ id: x.id, evenement_groupes: gsW.map(function (g) { return { groupe_id: g }; }) }, row);
      return gsW.length ? q(sb.from('evenement_groupes').insert(gsW.map(function (g) { return { evenement_id: x.id, groupe_id: g }; }))) : null;
    }).then(function () {
      return (W.f.page || W.f.lots) ? etape(creerPageEvt(evt, pc, W.f.lots).then(function (p) { page = p.edition; }), 'la page') : null;
    }).then(function () {
      var P = [];
      if (W.f.affiche && W.afficheFichier) P.push(etape(envoyerAffiche(W.afficheFichier, 'evenements').then(function (url) { evt.affiche_url = url; return q(sb.from('evenements').update({ affiche_url: url }).eq('id', evt.id)); }), 'l\'affiche'));
      if (W.f.budget) P.push(etape(enregistrerBudget(evt.id, W.budget), 'le budget'));
      if (W.f.une) P.push(etape(ajouterUne(evt, page ? '#/fete/' + page : '#/evenement/' + evt.id, pc), 'la carte à la une'));
      if (W.f.prevenir) P.push(diffuser({ titre: W.titre, texte: W.message.trim() || W.titre, cible: gsW.length ? 'groupes' : 'tous', groupes: gsW.length ? gsW : null, evt: evt.id, lien: '#/evenement/' + evt.id, source: 'direct' }));
      return Promise.all(P);
    }).then(function () {
      fermer();
      toast(soucis.length ? 'Événement créé, mais ' + soucis.join(', ') + ' n\'a pas pu être enregistré' : page ? 'Événement et page créés : ajoute les affiches' : 'Événement créé');
      if (page) { A.feteOnglet = 'affiches'; location.hash = '#/fetes/' + encodeURIComponent(page); } else location.hash = '#/fetes/' + (W.type === 'reunion' ? 'autre' : W.type);
    }).catch(function () { b.disabled = false; if (evt) { fermer(); toast('Événement créé, mais la suite a échoué : vérifie ses options'); } else toast('Création impossible'); });
  };
  chargerGroupes().then(function () { panneau('Nouvel événement', '', function () { dessiner(); }); });
}
// Crée une page d'événement (même fonctionnement que la fête de Noël) puis ouvre ses réglages
function nouvellePageFete() {
  panneau('Nouvelle page d\'événement', '<div class="stack" style="gap:12px">' +
    '<label class="l">Titre<input class="f" id="np-t" maxlength="60" placeholder="Ex. Apéro de Noël"></label>' +
    '<label class="l">Pour qui<select class="f" id="np-c"><option value="adultes">Les adultes</option><option value="jeunes">Les familles de l\'école de tennis (jeunes)</option><option value="tous">Tout le club</option></select></label>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px"><label class="l">Jour<input class="f" type="date" id="np-j"></label><label class="l">Début<input class="f" type="time" id="np-hd" value="19:00"></label><label class="l">Fin<input class="f" type="time" id="np-hf" value="20:30"></label></div>' +
    '<label class="l">Lieu<input class="f" id="np-l" placeholder="Ex. Au club"></label>' +
    '<p class="mut xs" style="margin:0">La page est créée masquée : tu complètes les réglages, puis tu coches « Page visible dans l\'appli ».</p>' +
    '<button class="btn" id="np-ok">Créer la page</button></div>', function () {
    $('np-ok').onclick = function () {
      var t = $('np-t').value.trim(), j = $('np-j').value, b = this;
      if (!t) return toast('Indique un titre');
      if (!j) return toast('Indique le jour');
      var slug = t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '-' + j.slice(0, 4);
      var row = { edition: slug, titre: t, debut: combine(j, $('np-hd').value).toISOString(), fin: $('np-hf').value ? combine(j, $('np-hf').value).toISOString() : null, lieu: $('np-l').value.trim() || null, public_cible: $('np-c').value,
        actif: false, inscription_ouverte: true, tombola_ouverte: false, prix_ticket: 2, carnet_nb: 5, prix_carnet: 8, tirage_publie: false };
      b.disabled = true;
      q(sb.from('fetes').insert(row).select('edition').single()).then(function (r) { return evtDePage(row, true).catch(function () { }).then(function () { return r; }); }).then(function (r) { fermer(); toast('Page et animation de l\'agenda créées : complète ses réglages'); A.feteOnglet = 'reglages'; location.hash = '#/fetes/' + encodeURIComponent(r.edition); })
        .catch(function (e) { b.disabled = false; toast(/duplicate|unique/i.test(String(e && e.message)) ? 'Une page avec ce titre existe déjà cette année' : 'Création impossible'); });
    };
  });
}
// ---------- Accueil de l'appli des familles : tout se règle ici, sans toucher au code ----------
var ACC_BLOCS_G = [['presence', 'Présence au club', 'La pastille rouge / orange / vert'], ['une', 'Annonces à la une', 'Les cartes que tu crées en haut de cette page (fête, tombola, apéro…)'], ['rdv', 'Prochain rendez-vous', 'La prochaine séance ou le prochain événement'], ['arena', 'Mon CLOC\'ARENA', 'Classement et prochaine séance, seulement pour les familles dont un joueur est classé'], ['fete', 'Fête à la une', 'La carte Fête de Noël (quand une fête est en ligne)'], ['actu', 'Dernière actu', 'La dernière actu publiée'], ['tiles', 'Raccourcis', 'Les cases Double interne, Inscriptions…'], ['boutique', 'Boutique', 'La bannière de la boutique (à régler dans Services du club › Boutique et ardoise › Apparence)'], ['reseaux', 'Réseaux sociaux', 'Publications mises en avant, Instagram, Facebook'], ['partners', 'Partenaires', 'Les liens en bas de page']];
var ACC_TUILES_G = { double: 'Double interne', inscriptions: 'Inscriptions', reserver: 'Réserver un court (Ten\'Up)', cordage: 'Cordage', arena: 'CLOC\'ARENA', agenda: 'Mon agenda', annonces: 'Petites annonces', club: 'Infos du club', fete: 'Fête de Noël', aide: 'Aide', souvenirs: 'Souvenirs (photos et vidéos)', interclubs: 'Interclubs' };
var ACC_ICONES_G = [['pin', 'Repère'], ['trophy', 'Trophée'], ['cal', 'Calendrier'], ['check', 'Coche'], ['racket', 'Raquette'], ['people', 'Personnes'], ['chat', 'Bulle'], ['mail', 'Mail'], ['bell', 'Cloche'], ['club', 'Club'], ['user', 'Personne'], ['tool', 'Outil']];
var ACC_DEF_G = {
  mot: { actif: false, titre: '', texte: '', lien: '', lien_txt: '', couleur: 'ac', fin: '' },
  blocs: ACC_BLOCS_G.map(function (b) { return { k: b[0], on: true }; }),
  tuiles: [{ type: 'double' }, { type: 'inscriptions' }, { type: 'reserver' }, { type: 'cordage' }],
  reseaux: { instagram: 'https://www.instagram.com/cloc.acheres.tennis', facebook: 'https://www.facebook.com/ClocaTennis/' },
  partenaires: [{ nom: 'Ecosport', lien: 'https://ecosport-tennis.fr/' }, { nom: 'Tecnifibre', lien: 'https://www.tecnifibre.com/?country=FR' }],
  faq: [],
  une: []
};
// Annonces proposées tant que rien n'est enregistré (les mêmes que dans l'appli des familles)
function uneDefautG(evts, fetes) {
  var pa = (fetes || []).filter(function (f) { return f.actif && f.public_cible === 'adultes' && String(f.debut || '').slice(0, 10) === '2026-12-19'; })[0];
  var ap = (evts || []).filter(function (e) { return e.type === 'animation' && /ap[ée]ro/i.test(e.titre || '') && String(e.debut || '').slice(0, 10) === '2026-12-19'; })[0];
  return [
    { id: 'noel-2026-fete', actif: true, titre: 'Fête de Noël du club', quand: 'Samedi 19 décembre · 14h – 16h', texte: 'Pour les enfants de l\'école de tennis et leurs familles : jeux, animation et goûter. Amis et invités bienvenus !', image: 'noel-2026.jpg', lien: '#/fete/noel-2026', lien_txt: 'Je confirme ma venue', couleur: 'ac', public: 'tous', debut: '', fin: '2026-12-19' },
    { id: 'noel-2026-tombola', actif: true, titre: 'Tombola de Noël', quand: 'Résultats après la fête du 19 décembre', texte: '2 € le ticket, 5 tickets pour 8 €. Ouverte à tout le club : les gagnants sont prévenus dans l\'appli, même s\'ils ne sont pas là au tirage.', image: '', lien: '#/noel/tombola', lien_txt: 'Réserver mes tickets', couleur: 'ok', public: 'tous', debut: '', fin: '2026-12-19' },
    { id: 'noel-2026-apero', actif: true, titre: 'Apéro de Noël des adultes', quand: 'Samedi 19 décembre · 19h – 20h30', texte: 'Un moment entre adhérents adultes, avec des mini-jeux sur le terrain. Dis-nous si tu viens !', image: '', lien: pa ? '#/fete/' + pa.edition : ap ? '#/evenement/' + ap.id : '#/club/evenements', lien_txt: pa ? 'Je confirme ma venue' : 'Je réponds', couleur: 'navy', public: 'adultes', debut: '', fin: '2026-12-19' }
  ];
}
var UNE_COUL_G = [['ac', 'Terre battue', 'var(--ac)'], ['navy', 'Bleu', 'var(--navy)'], ['ok', 'Vert', 'var(--ok)'], ['sun', 'Doré', '#b8862b']];
var UNE_PUBLIC_G = [['tous', 'Tout le club'], ['jeunes', 'Familles de l\'école de tennis'], ['adultes', 'Adhérents adultes'], ['groupes', 'Seulement certains groupes']];
// Libellé du public d'une carte à la une, avec les groupes ajoutés (ex. « Adhérents adultes + 2 groupes »)
function unePublicLib(a) {
  var p = a.public || 'tous', n = (a.groupes || []).length, lib = (UNE_PUBLIC_G.filter(function (x) { return x[0] === p; })[0] || UNE_PUBLIC_G[0])[1];
  if (p === 'groupes') return n ? (a.groupes || []).map(nomGroupe).join(', ') : 'Aucun groupe choisi';
  return p === 'tous' || !n ? lib : lib + ' + ' + n + ' groupe' + (n > 1 ? 's' : '');
}
function uneStatutG(a) {
  var auj = new Date(), iso = auj.getFullYear() + '-' + ('0' + (auj.getMonth() + 1)).slice(-2) + '-' + ('0' + auj.getDate()).slice(-2);
  var jm = function (d) { return d.split('-').reverse().slice(0, 2).join('/'); };
  if (a.actif === false) return ['Masquée', 'var(--mut)'];
  if (a.debut && a.debut > iso) return ['Programmée dès le ' + jm(a.debut), 'var(--navy)'];
  if (a.fin && a.fin < iso) return ['Terminée', 'var(--mut)'];
  return [a.fin ? 'En ligne jusqu\'au ' + jm(a.fin) : 'En ligne', 'var(--ok)'];
}
// Deux pages pour le même réglage : « À la une » (Agenda et activités) montre seulement les cartes mises en avant ;
// « Accueil de l'appli » (Communication) garde le reste. Chacune enregistre toute la configuration de l'accueil.
function vueALaUne(m) { vueAccueilApp(m, null, { seul: 'une' }); }
function vueAccueilApp(m, arg, O) {
  O = O || {};
  m.innerHTML = O.seul === 'une' ? entete('À la une', 'Les cartes mises en avant sur l\'accueil de l\'appli (fête de Noël, tombola, apéro…) : l\'ordre avec les flèches, visible ou non, pour qui, les dates, l\'image et le bouton. Rien ne change pour les adhérents tant que tu n\'as pas enregistré (sauf « Supprimer », qui agit tout de suite).') + '<div id="ac-l"><div class="skel"></div></div>' : entete('Accueil de l\'appli', 'Le mot du club, l\'ordre des blocs, les raccourcis, les réseaux, les partenaires et les questions fréquentes de la page Aide. Rien ne change pour les familles tant que tu n\'as pas enregistré.', '<a class="btn sm line" href="../#/accueil">Voir l\'accueil</a>') + '<div id="ac-l"><div class="skel"></div></div>';
  var E = null, UO = -1, LIENS = { evts: [], fetes: [] };
  var copie = function (o) { return JSON.parse(JSON.stringify(o)); };
  var deplacer = function (l, i, d) { var j = i + d; if (j < 0 || j >= l.length) return; var x = l[i]; l[i] = l[j]; l[j] = x; };
  var fleches = function (cle, i, n) { return '<button class="btn sm ghost" data-up="' + cle + '|' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Monter">↑</button><button class="btn sm ghost" data-dn="' + cle + '|' + i + '"' + (i === n - 1 ? ' disabled' : '') + ' aria-label="Descendre">↓</button>'; };
  var imgG = function (u) { return !u ? '' : /^https?:\/\//i.test(u) ? u : '../' + String(u).replace(/^\/?/, ''); };
  var optionsLien = function () {
    var o = [['', 'Pas de bouton']];
    LIENS.fetes.forEach(function (f) { o.push(['#/fete/' + f.edition, 'Page : ' + f.titre + (f.actif ? '' : ' (masquée)')]); });
    if (LIENS.fetes.some(function (f) { return f.public_cible !== 'adultes'; })) o.push(['#/noel/tombola', 'Tombola de la fête']);
    LIENS.evts.forEach(function (e) { o.push(['#/evenement/' + e.id, 'Agenda : ' + e.titre + ' (' + new Date(e.debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ')']); });
    o.push(['#/inscriptions', 'Inscriptions'], ['#/club/evenements', 'Événements du club'], ['#/arena', 'CLOC\'ARENA'], ['#/cordage', 'Cordage'], ['#/club/annonces', 'Petites annonces']);
    return o;
  };
  var formUne = function (a, i) {
    var o = optionsLien(), connu = o.some(function (x) { return x[0] === (a.lien || ''); });
    return '<div class="stack" style="gap:10px;padding:12px;border:1px solid var(--bd);border-radius:12px;margin-top:4px">' +
      '<label class="check" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-un="' + i + '|actif"' + (a.actif !== false ? ' checked' : '') + '> Afficher cette annonce</label>' +
      '<label class="l">Titre<input class="f" data-un="' + i + '|titre" maxlength="70" value="' + esc(a.titre || '') + '" placeholder="Ex. Tombola de Noël"></label>' +
      '<label class="l">Date et horaire, en une ligne (facultatif)<input class="f" data-un="' + i + '|quand" maxlength="70" value="' + esc(a.quand || '') + '" placeholder="Ex. Samedi 19 décembre · 14h – 16h"></label>' +
      '<label class="l">Texte<textarea class="f" data-un="' + i + '|texte" rows="3" maxlength="400">' + esc(a.texte || '') + '</textarea></label>' +
      '<div class="l">Image (facultatif)<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">' + (a.image ? '<img src="' + esc(imgG(a.image)) + '" alt="" style="width:120px;aspect-ratio:16/9;object-fit:cover;border-radius:8px">' : '') +
      '<label class="btn sm line" style="cursor:pointer">' + (a.image ? 'Changer l\'image' : 'Ajouter une image') + '<input type="file" accept="image/*" data-uimg="' + i + '" hidden></label>' + (a.image ? '<button class="btn sm ghost" data-uimgx="' + i + '">Retirer</button>' : '') + '</div></div>' +
      '<div class="ac-2"><label class="l">Le bouton mène à<select class="f" data-ulien="' + i + '">' + o.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (connu && x[0] === (a.lien || '') ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '<option value="autre"' + (connu ? '' : ' selected') + '>Autre lien…</option></select></label>' +
      '<label class="l">Texte du bouton<input class="f" data-un="' + i + '|lien_txt" maxlength="30" value="' + esc(a.lien_txt || '') + '" placeholder="En savoir plus"></label></div>' +
      (connu ? '' : '<label class="l">Lien<input class="f" data-un="' + i + '|lien" value="' + esc(a.lien || '') + '" placeholder="https://… ou #/page"></label>') +
      '<p class="mut xs" style="margin:0">Si le bouton mène à un événement de l\'agenda qui demande Présent / Absent, les familles concernées répondent directement sur la carte.</p>' +
      '<div class="ac-2"><label class="l">Pour qui<select class="f" data-un="' + i + '|public">' + UNE_PUBLIC_G.map(function (x) { return '<option value="' + x[0] + '"' + ((a.public || 'tous') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      '<div class="l">Couleur<div class="chips">' + UNE_COUL_G.map(function (c) { return '<button class="chip' + ((a.couleur || 'ac') === c[0] ? ' on' : '') + '" data-ucoul="' + i + '|' + c[0] + '"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + c[2] + ';margin-right:6px;vertical-align:-1px"></span>' + c[1] + '</button>'; }).join('') + '</div></div></div>' +
      ((a.public || 'tous') === 'tous' ? '' : '<div class="l">' + (a.public === 'groupes' ? 'Groupes concernés' : 'Ajouter aussi ces groupes (facultatif)') +
        '<span class="mut xs" style="font-weight:400;display:block">' + (a.public === 'groupes' ? 'Seules les familles de ces groupes voient la carte.' : 'Ex. des groupes ados qui peuvent aussi venir : leurs familles voient la carte en plus.') + '</span>' +
        '<div data-ugs="' + i + '">' + choixGroupes(a.groupes || [], 'ug' + i) + '</div></div>') +
      '<div class="ac-2"><label class="l">À partir du (facultatif)<input class="f" type="date" data-un="' + i + '|debut" value="' + esc(a.debut || '') + '"></label><label class="l">Jusqu\'au, inclus (facultatif)<input class="f" type="date" data-un="' + i + '|fin" value="' + esc(a.fin || '') + '"></label></div>' +
      '<div class="chips"><button class="btn sm" data-uok="' + i + '">Fermer</button><button class="btn sm line" data-udup="' + i + '">Dupliquer</button><button class="btn sm ko" data-ux="' + i + '">Supprimer</button></div></div>';
  };
  var dessiner = function () {
    var M = E.mot;
    var h = '<div class="card stack" style="margin-bottom:14px"><div class="sect" style="margin-top:0">Annonces à la une</div>' +
      '<p class="mut small" style="margin:0">Des cartes en haut de l\'accueil (fête, tombola, apéro, stage…). Chacune s\'affiche seule entre ses dates, et seulement pour le public choisi. Sur téléphone, elles défilent de gauche à droite. « Supprimer » agit tout de suite ; pour le reste, n\'oublie pas d\'enregistrer en bas de la page.</p><div class="list">' +
      (E.une.length ? E.une.map(function (a, i) {
        var st = uneStatutG(a);
        return '<div class="it" style="flex-direction:column;align-items:stretch;gap:6px"><div style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;width:100%">' +
          '<div style="display:flex;gap:10px;align-items:center;min-width:0">' + (a.image ? '<img src="' + esc(imgG(a.image)) + '" alt="" style="width:56px;height:36px;object-fit:cover;border-radius:6px;flex:none">' : '<span style="width:6px;height:36px;border-radius:3px;flex:none;background:' + ((UNE_COUL_G.filter(function (c) { return c[0] === (a.couleur || 'ac'); })[0] || UNE_COUL_G[0])[2]) + '"></span>') +
          '<span style="min-width:0"><b>' + esc(a.titre || 'Nouvelle annonce') + '</b><span class="xs" style="display:block;color:' + st[1] + ';font-weight:600">' + esc(st[0]) + ' · ' + esc(unePublicLib(a)) + '</span></span></div>' +
          '<div class="chips" style="flex:none">' + fleches('une', i, E.une.length) + '<button class="btn sm line" data-ued="' + i + '">' + (UO === i ? 'Fermer' : 'Modifier') + '</button>' + (UO === i ? '' : '<button class="btn sm ko" data-ux="' + i + '" aria-label="Supprimer ' + esc(a.titre || 'cette annonce') + '">Supprimer</button>') + '</div></div>' +
          (UO === i ? formUne(a, i) : '') + '</div>';
      }).join('') : '<div class="it mut small">Aucune annonce pour l\'instant.</div>') + '</div>' +
      '<div class="chips"><button class="btn sm line" id="ac-uadd">+ Nouvelle annonce</button>' + (E.une.length > 1 ? '<button class="btn sm ko" id="ac-utout">Tout supprimer</button>' : '') + '</div></div>';
    var hUne = h; h = '';
    h += '<div class="card stack" style="margin-bottom:14px"><div class="sect" style="margin-top:0">Mot du club</div>' +
      '<p class="mut small" style="margin:0">Un bandeau en haut de l\'accueil, pour un message du moment (reprise des cours, fermeture, bonne année…).</p>' +
      '<label class="check" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-mot="actif"' + (M.actif ? ' checked' : '') + '> Afficher le mot du club</label>' +
      '<label class="l">Titre<input class="f" data-mot="titre" maxlength="80" value="' + esc(M.titre) + '" placeholder="Ex. Belle rentrée à tous !"></label>' +
      '<label class="l">Texte<textarea class="f" data-mot="texte" rows="3" maxlength="400">' + esc(M.texte) + '</textarea></label>' +
      '<div class="ac-2"><label class="l">Lien du bouton (facultatif)<input class="f" data-mot="lien" value="' + esc(M.lien) + '" placeholder="#/inscriptions ou https://…"></label><label class="l">Texte du bouton<input class="f" data-mot="lien_txt" maxlength="30" value="' + esc(M.lien_txt) + '" placeholder="En savoir plus"></label></div>' +
      '<div class="ac-2"><div class="l">Couleur<div class="chips">' + [['ac', 'Terre battue', 'var(--ac)'], ['navy', 'Bleu', 'var(--navy)'], ['ok', 'Vert', 'var(--ok)'], ['sun', 'Jaune', 'var(--sun)']].map(function (c) { return '<button class="chip' + (M.couleur === c[0] ? ' on' : '') + '" data-coul="' + c[0] + '"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + c[2] + ';margin-right:6px;vertical-align:-1px"></span>' + c[1] + '</button>'; }).join('') + '</div></div>' +
      '<label class="l">Afficher jusqu\'au (facultatif)<input class="f" type="date" data-mot="fin" value="' + esc(M.fin) + '"></label></div></div>';
    h += '<div class="card stack" style="margin-bottom:14px"><div class="sect" style="margin-top:0">Blocs de l\'accueil</div><p class="mut small" style="margin:0">Coche ce qui s\'affiche et choisis l\'ordre sur téléphone. Les messages non lus, questionnaires et alertes restent toujours visibles, juste après la présence.</p><div class="list">' +
      E.blocs.map(function (b, i) { var d = ACC_BLOCS_G.filter(function (x) { return x[0] === b.k; })[0]; return '<div class="it"><label style="display:flex;gap:10px;align-items:center;min-width:0;flex:1"><input type="checkbox" data-bloc="' + i + '"' + (b.on ? ' checked' : '') + '><span><b>' + esc(d[1]) + '</b><span class="mut xs" style="display:block">' + esc(d[2]) + '</span></span></label><div class="chips" style="flex:none">' + fleches('blocs', i, E.blocs.length) + '</div></div>'; }).join('') + '</div></div>';
    h += '<div class="card stack" style="margin-bottom:14px"><div class="sect" style="margin-top:0">Raccourcis</div><p class="mut small" style="margin:0">Les raccourcis par défaut, deux par ligne. Chaque adhérent connecté peut ensuite choisir les siens avec le crayon ✏️ de l\'accueil (ou Profil → Mon accueil). Ajoute une page de l\'appli ou un lien de ton choix : il sera aussi proposé aux adhérents.</p><div class="list">' +
      (E.tuiles.length ? E.tuiles.map(function (t, i) {
        var tete = '<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;width:100%"><b>' + esc(t.type === 'lien' ? (t.titre || 'Lien personnalisé') : ACC_TUILES_G[t.type]) + '</b><div class="chips" style="flex:none">' + fleches('tuiles', i, E.tuiles.length) + '<button class="btn sm ko" data-tx="' + i + '" aria-label="Retirer">×</button></div></div>';
        if (t.type !== 'lien') return '<div class="it">' + tete + '</div>';
        return '<div class="it" style="flex-direction:column;align-items:stretch;gap:8px">' + tete + '<div class="ac-2"><label class="l">Titre<input class="f" data-tl="' + i + '|titre" maxlength="30" value="' + esc(t.titre || '') + '"></label><label class="l">Sous-titre<input class="f" data-tl="' + i + '|sous" maxlength="40" value="' + esc(t.sous || '') + '"></label></div>' +
          '<div class="ac-2"><label class="l">Lien<input class="f" data-tl="' + i + '|lien" value="' + esc(t.lien || '') + '" placeholder="https://… ou #/page"></label><label class="l">Icône<select class="f" data-tl="' + i + '|icone">' + ACC_ICONES_G.map(function (x) { return '<option value="' + x[0] + '"' + (t.icone === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label></div></div>';
      }).join('') : '<div class="it mut small">Aucun raccourci : le bloc sera vide.</div>') + '</div>' +
      '<div class="chips"><select class="f" id="ac-add" style="width:auto"><option value="">+ Ajouter un raccourci…</option>' + Object.keys(ACC_TUILES_G).filter(function (k) { return !E.tuiles.some(function (t) { return t.type === k; }); }).map(function (k) { return '<option value="' + k + '">' + esc(ACC_TUILES_G[k]) + '</option>'; }).join('') + '<option value="lien">Lien personnalisé</option></select></div></div>';
    h += '<div class="card stack" style="margin-bottom:14px"><div class="sect" style="margin-top:0">Réseaux sociaux</div><div class="ac-2"><label class="l">Lien Instagram<input class="f" data-rs="instagram" value="' + esc(E.reseaux.instagram) + '"></label><label class="l">Lien Facebook<input class="f" data-rs="facebook" value="' + esc(E.reseaux.facebook) + '"></label></div><p class="mut xs" style="margin:0">Les publications mises en avant se gèrent dans Communication → Réseaux sociaux.</p></div>';
    h += '<div class="card stack" style="margin-bottom:14px"><div class="sect" style="margin-top:0">Partenaires</div><div class="list">' + E.partenaires.map(function (x, i) {
      return '<div class="it" style="gap:8px"><input class="f" data-pa="' + i + '|nom" value="' + esc(x.nom) + '" placeholder="Nom" style="flex:1;min-width:0"><input class="f" data-pa="' + i + '|lien" value="' + esc(x.lien || '') + '" placeholder="Site (facultatif)" style="flex:2;min-width:0"><button class="btn sm ko" data-px="' + i + '" aria-label="Retirer">×</button></div>';
    }).join('') + '</div><div class="chips"><button class="btn sm line" id="ac-padd">+ Ajouter un partenaire</button></div></div>';
    h += '<div class="card stack" style="margin-bottom:14px"><div class="sect" style="margin-top:0">Questions fréquentes (page Aide)</div><p class="mut small" style="margin:0">Elles s\'ajoutent sous le guide d\'installation et de connexion.</p><div class="list">' + (E.faq.length ? E.faq.map(function (x, i) {
      return '<div class="it" style="flex-direction:column;align-items:stretch;gap:8px"><div style="display:flex;gap:8px;align-items:center"><input class="f" data-fq="' + i + '|q" value="' + esc(x.q) + '" placeholder="Question" style="flex:1;min-width:0"><div class="chips" style="flex:none">' + fleches('faq', i, E.faq.length) + '<button class="btn sm ko" data-fx="' + i + '" aria-label="Retirer">×</button></div></div><textarea class="f" data-fq="' + i + '|r" rows="2" placeholder="Réponse">' + esc(x.r || '') + '</textarea></div>';
    }).join('') : '<div class="it mut small">Aucune question pour l\'instant.</div>') + '</div><div class="chips"><button class="btn sm line" id="ac-fadd">+ Ajouter une question</button></div></div>';
    var hSave = '<div class="ac-save"><button class="btn sm ghost" id="ac-def"' + (O.seul === 'une' ? ' hidden' : '') + '>Revenir aux réglages d\'origine</button><button class="btn" id="ac-ok">Enregistrer</button></div>';
    $('ac-l').innerHTML = O.seul === 'une' ? hUne + '<div hidden>' + h + '</div>' + hSave : '<div hidden>' + hUne + '</div><p class="mut small" style="margin:0 0 14px">Les cartes mises en avant (fête de Noël, tombola, apéro…) se règlent dans <a href="#/alaune">Agenda et activités → À la une</a>.</p>' + h + hSave;
    lier();
  };
  var lier = function () {
    all('[data-ued]').forEach(function (b) { b.onclick = function () { var i = +b.dataset.ued; UO = UO === i ? -1 : i; dessiner(); }; });
    all('[data-uok]').forEach(function (b) { b.onclick = function () { UO = -1; dessiner(); }; });
    all('[data-un]').forEach(function (x) { x.oninput = x.onchange = function () { var v = x.dataset.un.split('|'); E.une[+v[0]][v[1]] = x.type === 'checkbox' ? x.checked : x.value; if (x.type === 'checkbox' || x.type === 'date' || x.tagName === 'SELECT') dessiner(); }; });
    all('[data-ulien]').forEach(function (x) { x.onchange = function () { var a = E.une[+x.dataset.ulien]; a.lien = x.value === 'autre' ? (/^https?:/.test(a.lien || '') ? a.lien : 'https://') : x.value; dessiner(); }; });
    all('[data-ugs]').forEach(function (box) { var i = +box.dataset.ugs; all('input[name="ug' + i + '"]', box).forEach(function (x) { x.onchange = function () { E.une[i].groupes = lus(box, 'ug' + i); dessiner(); }; }); });
    all('[data-ucoul]').forEach(function (b) { b.onclick = function () { var v = b.dataset.ucoul.split('|'); E.une[+v[0]].couleur = v[1]; dessiner(); }; });
    all('[data-uimgx]').forEach(function (b) { b.onclick = function () { E.une[+b.dataset.uimgx].image = ''; dessiner(); }; });
    all('[data-uimg]').forEach(function (x) { x.onchange = function () { var i = +x.dataset.uimg, f = x.files[0]; if (!f) return; toast('Envoi de l\'image…'); envoyerPhoto(f, 'fetes').then(function (u) { E.une[i].image = u; dessiner(); toast('Image ajoutée : pense à enregistrer'); }).catch(function () { toast('Envoi de l\'image impossible'); }); }; });
    all('[data-udup]').forEach(function (b) { b.onclick = function () { var i = +b.dataset.udup, c = copie(E.une[i]); c.id = 'u' + Date.now(); c.titre = c.titre + ' (copie)'; c.actif = false; E.une.splice(i + 1, 0, c); UO = i + 1; dessiner(); }; });
    // Suppression enregistrée tout de suite (22/12/2026) : on retire les cartes de la version en ligne, sans envoyer les autres modifications en cours
    var supprimerUne = function (ids, msg) {
      var garde = function (a) { return ids.indexOf(a.id) < 0; };
      return q(sb.from('reglages_publics').select('valeur').eq('cle', 'accueil').maybeSingle()).then(function (r) {
        var v = r && r.valeur ? copie(r.valeur) : copie(E);
        v.une = (Array.isArray(v.une) ? v.une : copie(E.une)).filter(garde);
        return q(sb.from('reglages_publics').upsert({ cle: 'accueil', valeur: v, maj_le: new Date().toISOString() }));
      }).then(function () { E.une = E.une.filter(garde); UO = -1; dessiner(); toast(msg); }).catch(function () { toast('Suppression impossible'); });
    };
    all('[data-ux]').forEach(function (b) { b.onclick = function () { var a = E.une[+b.dataset.ux]; if (!confirm('Supprimer l\'annonce « ' + (a.titre || 'sans titre') + ' » ?\n\nElle disparaît tout de suite de l\'appli.')) return; b.disabled = true; supprimerUne([a.id], 'Annonce supprimée').then(function () { b.disabled = false; }); }; });
    if ($('ac-utout')) $('ac-utout').onclick = function () {
      var b = this, n = E.une.length, vives = E.une.filter(function (a) { var s = uneStatutG(a)[0]; return s.indexOf('En ligne') === 0 || s.indexOf('Programmée') === 0; }).length;
      if (!confirm('Supprimer les ' + n + ' annonces à la une ?\n\n' + (vives ? 'Attention : ' + vives + (vives > 1 ? ' sont encore en ligne ou programmées.' : ' est encore en ligne ou programmée.') : 'Aucune n\'est encore en ligne.') + ' Cette action ne s\'annule pas.')) return;
      b.disabled = true; supprimerUne(E.une.map(function (a) { return a.id; }), 'Annonces supprimées').then(function () { b.disabled = false; });
    };
    $('ac-uadd').onclick = function () { E.une.unshift({ id: 'u' + Date.now(), actif: true, titre: '', quand: '', texte: '', image: '', lien: '', lien_txt: '', couleur: 'ac', public: 'tous', debut: '', fin: '' }); UO = 0; dessiner(); var t = document.querySelector('[data-un="0|titre"]'); if (t) t.focus(); };
    all('[data-mot]').forEach(function (x) { x.oninput = x.onchange = function () { E.mot[x.dataset.mot] = x.type === 'checkbox' ? x.checked : x.value; }; });
    all('[data-coul]').forEach(function (b) { b.onclick = function () { E.mot.couleur = b.dataset.coul; dessiner(); }; });
    all('[data-bloc]').forEach(function (x) { x.onchange = function () { E.blocs[+x.dataset.bloc].on = x.checked; }; });
    all('[data-up],[data-dn]').forEach(function (b) { b.onclick = function () { var v = (b.dataset.up || b.dataset.dn).split('|'), d = b.dataset.up ? -1 : 1; deplacer(E[v[0]], +v[1], d); if (v[0] === 'une') UO = -1; dessiner(); }; });
    all('[data-tx]').forEach(function (b) { b.onclick = function () { E.tuiles.splice(+b.dataset.tx, 1); dessiner(); }; });
    all('[data-tl]').forEach(function (x) { x.oninput = x.onchange = function () { var v = x.dataset.tl.split('|'); E.tuiles[+v[0]][v[1]] = x.value; }; });
    $('ac-add').onchange = function () { var k = this.value; if (!k) return; E.tuiles.push(k === 'lien' ? { type: 'lien', titre: '', sous: '', lien: '', icone: 'pin' } : { type: k }); dessiner(); };
    all('[data-rs]').forEach(function (x) { x.oninput = function () { E.reseaux[x.dataset.rs] = x.value; }; });
    all('[data-pa]').forEach(function (x) { x.oninput = function () { var v = x.dataset.pa.split('|'); E.partenaires[+v[0]][v[1]] = x.value; }; });
    all('[data-px]').forEach(function (b) { b.onclick = function () { E.partenaires.splice(+b.dataset.px, 1); dessiner(); }; });
    $('ac-padd').onclick = function () { E.partenaires.push({ nom: '', lien: '' }); dessiner(); };
    all('[data-fq]').forEach(function (x) { x.oninput = function () { var v = x.dataset.fq.split('|'); E.faq[+v[0]][v[1]] = x.value; }; });
    all('[data-fx]').forEach(function (b) { b.onclick = function () { E.faq.splice(+b.dataset.fx, 1); dessiner(); }; });
    $('ac-fadd').onclick = function () { E.faq.push({ q: '', r: '' }); dessiner(); };
    $('ac-def').onclick = function () { if (confirm('Remettre l\'accueil comme à l\'origine ? (Pense à enregistrer ensuite.)')) { E = copie(ACC_DEF_G); dessiner(); } };
    $('ac-ok').onclick = function () {
      var err = null, v = copie(E);
      v.mot.titre = v.mot.titre.trim(); v.mot.texte = v.mot.texte.trim();
      if (v.mot.actif && !v.mot.titre && !v.mot.texte) err = 'Le mot du club est vide : écris un titre ou un texte, ou décoche-le';
      v.tuiles = v.tuiles.filter(function (t) { if (t.type !== 'lien') return true; if (!String(t.titre || '').trim() || !String(t.lien || '').trim()) { err = err || 'Un lien personnalisé n\'a pas de titre ou de lien'; } return true; });
      v.partenaires = v.partenaires.filter(function (x) { return String(x.nom || '').trim(); });
      v.faq = v.faq.filter(function (x) { return String(x.q || '').trim(); });
      v.une.forEach(function (a) { a.titre = String(a.titre || '').trim(); a.texte = String(a.texte || '').trim(); if (!a.titre) err = err || 'Une annonce à la une n\'a pas de titre'; if (a.debut && a.fin && a.fin < a.debut) err = err || 'L\'annonce « ' + a.titre + ' » finit avant de commencer'; if (a.public === 'groupes' && !(a.groupes || []).length) err = err || 'L\'annonce « ' + a.titre + ' » : choisis au moins un groupe'; if ((a.public || 'tous') === 'tous') delete a.groupes; if (a.lien === 'https://') a.lien = ''; });
      if (err) return toast(err);
      var b = this; b.disabled = true;
      q(sb.from('reglages_publics').upsert({ cle: 'accueil', valeur: v, maj_le: new Date().toISOString() })).then(function () { b.disabled = false; UO = -1; dessiner(); toast('Accueil enregistré : visible tout de suite dans l\'appli'); }).catch(function () { b.disabled = false; toast('Enregistrement impossible'); });
    };
  };
  Promise.all([
    q(sb.from('reglages_publics').select('valeur').eq('cle', 'accueil').maybeSingle()),
    q(sb.from('evenements').select('id, titre, debut, type, statut').gte('debut', new Date().toISOString()).order('debut').limit(60)).catch(function () { return []; }),
    q(sb.from('fetes').select('edition, titre, actif, public_cible, debut')).catch(function () { return []; }),
    chargerGroupes().catch(function () { })
  ]).then(function (res) {
    var r = res[0];
    LIENS.evts = (res[1] || []).filter(function (e) { return e.statut !== 'annule' && e.type !== 'seance'; });
    LIENS.fetes = res[2] || [];
    var c = (r && r.valeur) || {}, d = copie(ACC_DEF_G);
    E = {
      mot: Object.assign(d.mot, c.mot || {}),
      blocs: Array.isArray(c.blocs) ? c.blocs.filter(function (b) { return ACC_BLOCS_G.some(function (x) { return x[0] === b.k; }); }) : d.blocs,
      tuiles: Array.isArray(c.tuiles) ? c.tuiles : d.tuiles,
      reseaux: Object.assign(d.reseaux, c.reseaux || {}),
      partenaires: Array.isArray(c.partenaires) ? c.partenaires : d.partenaires,
      faq: Array.isArray(c.faq) ? c.faq : d.faq,
      une: Array.isArray(c.une) ? c.une : uneDefautG(res[1] || [], res[2] || [])
    };
    ACC_BLOCS_G.forEach(function (x) { if (!E.blocs.some(function (b) { return b.k === x[0]; })) { if (x[0] === 'une') E.blocs.unshift({ k: 'une', on: true }); else if (x[0] === 'boutique') { var ir = E.blocs.map(function (b) { return b.k; }).indexOf('reseaux'); E.blocs.splice(ir < 0 ? E.blocs.length : ir, 0, { k: 'boutique', on: true }); } else E.blocs.push({ k: x[0], on: true }); } });
    dessiner();
  }).catch(function () { $('ac-l').innerHTML = '<div class="card empty">Impossible de charger les réglages de l\'accueil.</div>'; });
}

function vueDefi(m, id) {
  m.innerHTML = entete('Tournoi Défi', 'Rencontres entre niveaux différents, équilibrées par des bonus et des malus. Les joueurs n\'utilisent pas leur téléphone : tout se pilote ici, dans l\'espace coach ou sur l\'écran du club.') + '<div id="dfi-box"></div>';
  if (!window.gsDefi || !window.DefiMoteur) { $('dfi-box').innerHTML = '<div class="card empty">Module indisponible : recharge la page.</div>'; return; }
  window.gsDefi($('dfi-box'), { sb: sb, q: q, esc: esc, toast: toast, $: $, direction: aRole('direction'), id: id || null });
}
function vueInterclubs(m, id) {
  m.innerHTML = entete('Interclubs', 'Les équipes du club engagées en championnat FFT. Les joueurs suivent tout dans l\'appli (dispos, compo, rendez-vous, classement) ; les capitaines gèrent leur équipe depuis l\'appli.') + '<div id="ic-box"></div>';
  if (!window.ICG) { $('ic-box').innerHTML = '<div class="card empty">Module indisponible : recharge la page.</div>'; return; }
  window.ICG($('ic-box'), { sb: sb, q: q, esc: esc, $: $, all: all, toast: toast, panneau: panneau, fermer: fermer, chargerPers: chargerPers, pers: function () { return A.pers; }, id: id || null });
}
function vueSouvenirs(m, id) {
  m.innerHTML = entete('Souvenirs', 'Photos et vidéos des événements du club, en dossiers et sous-dossiers. Chaque dossier n\'est visible que par les groupes choisis.') + '<div id="souv-box"></div>';
  if (!window.SOUVG) { $('souv-box').innerHTML = '<div class="card empty">Module indisponible : recharge la page.</div>'; return; }
  window.SOUVG($('souv-box'), { sb: sb, q: q, esc: esc, $: $, all: all, toast: toast, panneau: panneau, fermer: fermer, choixGroupes: choixGroupes, chargerGroupes: chargerGroupes, lus: lus, groupes: function () { return A.groupes; }, direction: aRole('direction') || aRole(['bureau', 'accueil']), decide: aRole('direction'), id: id || null });
}
var VUES = { interclubs: vueInterclubs, souvenirs: vueSouvenirs, defi: vueDefi, droits: vueDroits, alaune: vueALaUne, accueilapp: vueAccueilApp, messages: vueMessages, discussions: vueDiscussions, questionnaires: vueQuestionnaires, adoc: vueAdoc, accueil: vueAccueil, actus: vueActus, evenements: vueEvenements, inscriptions: vueInscriptions, adherents: vueAdherents, groupes: vueGroupes, annonces: vueAnnonces, cordage: vueCordage, arena: vueArena, nextgen: vueNextGen, missions: vueMissions, boutique: vueBoutique, double: vueDouble, reseaux: vueReseaux, presence: vuePresence, equipe: vueEquipe, acces: vueAcces, historique: vueHistorique, retours: vueRetours, niveaux: vueNiveaux, reglages: vueReglages, fetes: vueFetes };
function router() {
  if (!A.user) return;
  fermer();
  // Ouvrir une page de la gestion = lire les notifications de la cloche qui y mènent (demande de réservation, tombola…)
  q(sb.rpc('notifs_lues', { p_url: '/app/gestion/' + (location.hash || '#/accueil') })).catch(function () { });
  var parts = (location.hash || '#/accueil').replace(/^#\/?/, '').split('/'), v = parts[0] || 'accueil';
  A.rub = null;
  if (v === 'r') {
    var rr = RUBRIQUES.filter(function (x) { return x[2] === parts[1] && x[1].some(peut); })[0];
    if (rr) { A.rub = rr[2]; A.view = 'r'; cadre('<div class="skel"></div>'); vueRubrique($('main'), rr[2]); window.scrollTo(0, 0); return; }
    v = 'accueil';
  }
  if (v === 'evenements') { AR.circuit = 'tweener'; location.replace('#/arena/seances' + (parts[1] ? '/' + parts[1] : '')); return; } // séances CLOC'ARENA : Compétitions → CLOC'ARENA → Tweener
  if (!peut(v)) v = A.mods[0];
  A.view = v;
  cadre('<div class="skel"></div>');
  if (v === 'fetes' && parts[1] === 'jeux') vueJeux($('main'), parts[2]); else if (v === 'arena') vueArena($('main'), parts[1], parts[2]); else VUES[v]($('main'), parts[1]);
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', router);
// Sur téléphone, chaque tableau devient une liste de fiches : chaque cellule reçoit le titre de sa colonne
function etiqueterTableaux() {
  all('table.t').forEach(function (t) {
    var th = all('thead th', t).map(function (x) { return x.textContent.trim(); });
    if (!th.length) return;
    all('tbody tr', t).forEach(function (tr) {
      if (tr.dataset.etq === String(tr.children.length)) return;
      Array.prototype.forEach.call(tr.children, function (td, i) {
        if (th[i] == null || td.hasAttribute('colspan')) return;
        td.setAttribute('data-label', th[i]);
        if (i > 0 && !td.classList.contains('act') && td.childNodes.length > 1 && !(td.firstElementChild && td.firstElementChild.classList.contains('v'))) {
          var v = document.createElement('div'); v.className = 'v';
          while (td.firstChild) v.appendChild(td.firstChild);
          td.appendChild(v);
        }
      });
      tr.dataset.etq = String(tr.children.length);
    });
  });
}
(function () {
  var att = null;
  new MutationObserver(function () { clearTimeout(att); att = setTimeout(etiqueterTableaux, 60); }).observe(document.getElementById('root'), { childList: true, subtree: true });
})();
function demarrer(session) {
  A.user = session ? session.user : null;
  if (!A.user) return pageConnexion();
  q(sb.from('responsabilites').select('role, groupe_id').eq('user_id', A.user.id)).then(function (r) {
    A.roles = r || [];
    A.mods = MODULES.filter(function (m) { return A.roles.some(function (x) { return !x.groupe_id && m[2].indexOf(x.role) >= 0; }); }).map(function (m) { return m[0]; });
    return q(sb.rpc('mes_acces')).then(function (l) {
      A.acces = Array.isArray(l) ? l : [];
      if (Array.isArray(l)) A.mods = l.indexOf('*') >= 0 ? MODULES.map(function (m) { return m[0]; }) : MODULES.filter(function (m) { return l.indexOf(m[0]) >= 0; }).map(function (m) { return m[0]; });
    }).catch(function () { }).then(function () { suiteDemarrer(); });
  }).catch(function () { pageConnexion('Connexion au club impossible pour le moment.'); });
}
function suiteDemarrer() {
  (function () {
    if (!A.mods.length) {
      $('root').innerHTML = '<div class="login"><div class="card stack"><b>Accès réservé à l\'équipe du club</b><span class="mut">Tu es connecté avec ' + esc(A.user.email) + ', mais cette adresse n\'a pas de rôle de gestion. Demande à la direction sportive de t\'en donner un.</span>' +
        (A.roles.some(function (x) { return x.role === 'coach' || x.role === 'responsable'; }) ? '' : '') + '<a class="btn line" href="../">Ouvrir l\'appli</a><button class="btn ghost" id="lo">Changer de compte</button></div></div>';
      $('lo').onclick = function () { sb.auth.signOut().then(function () { location.reload(); }); };
      return;
    }
    q(sb.from('reglages_publics').select('cle, valeur')).then(function (l) { var V = {}; (l || []).forEach(function (x) { V[x.cle] = x.valeur; }); appliquerReglages(V); }).catch(function () { }).then(router);
  })();
}
if (!sb) { $('root').innerHTML = '<div class="login card">Connexion impossible : vérifie ta connexion internet.</div>'; return; }
sb.auth.getSession().then(function (r) { demarrer(r.data && r.data.session); });
sb.auth.onAuthStateChange(function (ev, session) { if (ev === 'SIGNED_IN' && (!A.user || A.user.id !== session.user.id)) demarrer(session); });
})();
