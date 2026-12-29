/* CLOCA Tennis — nouvelle appli (version de test)
   Données : base Supabase du club. Les droits sont appliqués par la base elle-même. */
(function () {
'use strict';

// ---------- Réglages ----------
var SUPA_URL = 'https://ccvfdsriogqerdcopuuv.supabase.co';
var SUPA_KEY = 'sb_publishable_01H1gmGMH3t4XLqD1EeTeg_ErdW1VvM';
var ADOC_URL = 'https://tenup.fft.fr/club/57780019/reservations';
var INSTAGRAM_URL = 'https://www.instagram.com/cloc.acheres.tennis?cplk=Mnd4OTkwdWFjdGZz';
var FACEBOOK_URL = 'https://www.facebook.com/ClocaTennis/';
var WA_CLUB = '33662488087';
var LOGO = 'logo.png';
var NIVEAUX = ['Blanc', 'Violet', 'Rouge', 'Orange', 'Vert', 'Jaune'];
var NIV = {
  Blanc: { bg: '#e4e8eb', fg: '#2b3943' }, Violet: { bg: '#7b4fa0', fg: '#fff' }, Rouge: { bg: '#c62f2f', fg: '#fff' },
  Orange: { bg: '#c95a12', fg: '#fff' }, Vert: { bg: '#2a7d4f', fg: '#fff' }, Jaune: { bg: '#f2cf3a', fg: '#3a2f00' }
};
var FAMILLE = ['#7b4fa0', '#c62f2f', '#1f5a85', '#2a7d4f', '#c95a12', '#b4532a'];

var sb = window.supabase ? window.supabase.createClient(SUPA_URL, SUPA_KEY, {
  auth: { persistSession: true, detectSessionInUrl: true, flowType: 'implicit' }
}) : null;

// ---------- État ----------
var S = {
  user: null, compte: null, pers: [], roles: [], groupesDe: {}, couleur: {},
  isDir: false, isStaff: false, gere: [], sel: 'all',
  pubs: null, evts: null, classement: null, formats: null,
  clubTab: 'actus', arenaTab: 'classement', arenaFiltre: 'Général', progNiv: '', gesTab: 'saisir',
  week: 0, loginStep: 1, loginEmail: ''
};

// ---------- Outils ----------
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $(id) { return document.getElementById(id); }
function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }
function toast(t) { if (S.apercuT && Date.now() - S.apercuT < 1500 && t.indexOf('Aperçu') < 0) return; var d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }
function fmtJour(d) { var s = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); return s.charAt(0).toUpperCase() + s.slice(1); }
function fmtCourt(d) { return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); }
function fmtH(d) { return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h'); }
function isoJour(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function debutJour(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function lundi(d) { var x = debutJour(d); var j = (x.getDay() + 6) % 7; x.setDate(x.getDate() - j); return x; }
function niveauBadge(n) { var c = NIV[n] || { bg: '#667068', fg: '#fff' }; return '<span class="badge" style="background:' + c.bg + ';color:' + c.fg + '">' + esc(n) + '</span>'; }
function groupeBadge(g) {
  if (!g) return '';
  var n = String(g.nom || '').replace("CLOC'ARENA ", '');
  if (NIV[n]) return niveauBadge(n);
  return '<span class="badge" style="background:' + esc(g.couleur || '#1f5a85') + ';color:#fff">' + esc(n) + '</span>';
}
function initiale(p) { return p.prenom + ' ' + String(p.nom || '').charAt(0) + '.'; }
function go(h) { if (location.hash === h) render(); else location.hash = h; }
window.CT = { go: go };

var IC = {
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  home: '<path d="M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10z"/>',
  cal: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 10h18M8 2v4M16 2v4"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  club: '<path d="M3 11l18-8-6 18-3-8-9-2z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  check: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  back: '<path d="M15 18l-6-6 6-6"/>', next: '<path d="M9 18l6-6-6-6"/>',
  send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z"/>',
  mute: '<path d="M18 8a6 6 0 0 0-9.3-5M6 8c0 7-3 9-3 9h14"/><path d="M13.7 21a2 2 0 0 1-3.4 0M3 3l18 18"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5h.01"/>',
  dl: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  racket: '<ellipse cx="14" cy="9" rx="6" ry="7" transform="rotate(35 14 9)"/><path d="M9.5 13.5L3 20M11 6l6 6M9 9l6 6M12 4l4 8"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M15 20a4.5 4.5 0 0 1 6-4.2"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  wa: '<path d="M3 21l1.7-4.6A8.5 8.5 0 1 1 8 19.6L3 21z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1.2-1.6-2-1-.9.9a4.5 4.5 0 0 1-2.6-2.6l.9-.9-1-2L9 8.5z"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4.5L17 13H5"/>',
  // discussion éphémère : cercle en pointillés avec une aiguille
  eph: '<path d="M12 3a9 9 0 1 1-9 9"/><path d="M3.6 8.5h.01M5.6 5.6h.01M8.5 3.6h.01" stroke-width="2.6"/><path d="M12 7.5V12l3 2"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  bag: '<path d="M5 8h14l1 13H4L5 8z"/><path d="M9 11V7a3 3 0 0 1 6 0v4"/>', loupe: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/>',
  sortie: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'
};
function ic(n, size, color) {
  return '<svg width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" stroke="' + (color || 'currentColor') +
    '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>';
}

// ---------- Données ----------
function q(p) { return p.then(function (r) { if (r.error) throw r.error; return r.data; }); }
// Aperçu d'une famille (direction) : on lit ses données, on n'écrit jamais rien
if (sb) (function () {
  var from = sb.from.bind(sb), rpc = sb.rpc.bind(sb);
  var bloque = function (muet) {
    if (muet !== true) { toast('Aperçu : rien n\'est enregistré'); S.apercuT = Date.now(); }
    var f = { then: function (ok, ko) { return Promise.resolve({ data: null, error: { message: 'apercu' } }).then(ok, ko); } };
    ['eq', 'neq', 'in', 'is', 'match', 'select', 'single', 'maybeSingle', 'order', 'limit', 'not', 'or', 'gte', 'lte', 'gt', 'lt'].forEach(function (m) { f[m] = function () { return f; }; });
    f.catch = function (ko) { return f.then(function (x) { return x; }).catch(ko); };
    return f;
  };
  sb.from = function (t) {
    var b = from(t);
    if (S.apercu) ['insert', 'update', 'delete', 'upsert'].forEach(function (m) { b[m] = bloque; });
    return b;
  };
  // Seules les lectures connues passent (apercu.js) : une fonction ajoutée plus tard est bloquée par défaut
  sb.rpc = function (n, a) { var x = S.apercu ? window.Apercu.acces(n) : 'lire'; return x === 'lire' ? rpc(n, a) : bloque(x === 'muet'); };
  // Fichiers et fonctions serveur (envoi de photo, paiement, notifications) : rien non plus
  var garder = function (cle, f) {
    var d = Object.getOwnPropertyDescriptor(sb, cle), proto = Object.getPrototypeOf(sb);
    var vrai = d && 'value' in d ? function () { return d.value; } : function () { return Reflect.get(proto, cle, sb); };
    Object.defineProperty(sb, cle, { configurable: true, get: function () { return S.apercu ? f(vrai()) : vrai(); } });
  };
  garder('functions', function () { return { invoke: function () { return bloque(true); } }; });
  garder('storage', function (st) {
    return { from: function (b) { var x = st.from(b); ['upload', 'remove', 'update', 'move', 'copy', 'uploadToSignedUrl'].forEach(function (m) { x[m] = bloque; }); return x; } };
  });
})();

// La base laisse la direction et l'auteur relire leurs actus expirées ou programmées (pour la gestion) :
// dans l'appli, on ne montre que celles en ligne, comme aux familles (22/12/2026). 10 min de marge si l'heure du téléphone retarde.
function actuEnLigne(a) {
  var n = Date.now();
  return new Date(a.publie_le).getTime() <= n + 6e5 && (!a.expire_le || new Date(a.expire_le).getTime() > n);
}
function chargerPublic() {
  if (!sb) return Promise.resolve();
  var depuis = new Date(); depuis.setDate(depuis.getDate() - 60);
  return Promise.all([
    q(sb.from('publications').select('*').order('epingle', { ascending: false }).order('publie_le', { ascending: false }).limit(20)).catch(function () { return []; }),
    q(sb.from('evenements').select('*, groupes!evenements_groupe_id_fkey(nom,couleur), evenement_groupes(groupe_id, groupes(nom,couleur))').gte('debut', depuis.toISOString()).order('debut')).catch(function () { return []; }),
    q(sb.from('fetes').select('*').eq('actif', true).order('debut')).catch(function () { return []; })
  ]).then(function (r) { S.pubs = r[0].filter(actuEnLigne); S.evts = r[1]; S.fetes = r[2]; return q(sb.from('reglages_publics').select('cle, valeur')).catch(function () { return []; }); })
    .then(function (l) { S.reglages = {}; (l || []).forEach(function (x) { S.reglages[x.cle] = x.valeur; }); appliquerReglages(); return filtrerApercu(); });
}
// Aperçu : la direction peut tout lire, on ne garde que les événements et actus que la personne verra
function filtrerApercu() {
  if (!S.apercu || !S.apercu.ids || !S.pers.length) return Promise.resolve();
  var gr = Object.keys(S.groupesDe), aussi = (S.pubs || []).some(function (p) { return p.visibilite === 'groupes'; });
  return Promise.all([
    q(sb.from('inscriptions').select('evenement_id').in('personne_id', S.apercu.ids)).catch(function () { return []; }),
    aussi ? q(sb.from('publication_groupes').select('publication_id, groupe_id')).catch(function () { return []; }) : []
  ]).then(function (r) {
    S.evts = window.Apercu.evenements(S.evts, gr, (r[0] || []).map(function (i) { return i.evenement_id; }));
    S.pubs = window.Apercu.publications(S.pubs, gr, r[1]);
  });
}
// Réglages modifiables depuis l'espace gestion (Administration → Réglages de l'appli)
function reg(k, def) { var v = S.reglages && S.reglages[k]; return v == null || v === '' ? def : v; }
function appliquerReglages() {
  if (reg('horaires_clubhouse')) HORAIRES.clubhouse = reg('horaires_clubhouse');
  if (reg('horaires_coach')) HORAIRES.coach = reg('horaires_coach');
  if (reg('wa_club') && telWa(reg('wa_club'))) WA_CLUB = telWa(reg('wa_club'));
}
// Le cordage via l'appli peut être mis en pause par le club (prix pas encore prêts…) ; l'équipe garde l'accès
function cordageOuvert() { return !S.reglages || S.reglages.cordage_ouvert !== false || (S.user && (estCordeur() || S.isStaff)); }

// Peut être lancé deux fois en même temps (démarrage + événement de connexion de Supabase) : seul le dernier appel
// remplit la famille, sinon chaque enfant apparaît en double dans l'agenda (21/11)
var GEN_UTIL = 0;
function chargerUtilisateur() {
  var gen = ++GEN_UTIL;
  S.compte = null; S.pers = []; S.roles = []; S.groupesDe = {}; S.couleur = {}; S.isDir = false; S.isStaff = false; S.gere = [];
  S.mode = S.user && localStorageGet('cloca-mode') === S.user.id ? 'coach' : ''; // l'appli rouvre là où le coach l'a laissée
  if (!S.user) return Promise.resolve();
  return Promise.all([
    q(sb.from('comptes').select('*').eq('user_id', S.user.id).maybeSingle()),
    q(sb.from('responsabilites').select('role, groupe_id').eq('user_id', S.user.id))
  ]).then(function (r) {
    S.compte = r[0]; S.roles = r[1] || [];
    S.isDir = S.roles.some(function (x) { return x.role === 'direction' && !x.groupe_id; });
    S.isStaff = S.roles.some(function (x) { return ['direction', 'bureau', 'accueil'].indexOf(x.role) >= 0 && !x.groupe_id; });
    S.gere = S.roles.filter(function (x) { return x.groupe_id; }).map(function (x) { return x.groupe_id; });
    var cible = S.apercu && S.isDir ? { foyer_id: S.apercu.foyer, personne_id: null } : S.compte;
    if (!S.isDir) S.apercu = null;
    if (S.apercu) { S.roles = []; S.isStaff = false; S.isDir = false; S.isSS = false; S.ss = ''; S.acces = []; S.gere = []; } // l'appli exactement comme un parent
    if (S.apercu && S.apercu.ids) S.compte = { foyer_id: S.apercu.foyer, personne_id: S.apercu.personne }; // le compte qu'aura la personne
    var champs = 'id, prenom, nom, sexe, profil, niveau_arena, niveau_club, foyer_id, groupe_membres(groupe_id, groupes(nom,couleur,type))';
    // Qui suit qui : un adulte voit sa fiche et les mineurs de sa famille (la règle est appliquée par la base)
    var liste = S.apercu && S.apercu.ids ? q(sb.from('personnes').select(champs).in('id', S.apercu.ids).order('prenom'))
      : S.apercu ? q(sb.from('personnes').select(champs).eq('foyer_id', cible.foyer_id).order('prenom'))
      : q(sb.rpc('mes_personnes_ids')).then(function (ids) {
        ids = (ids || []).map(function (x) { return typeof x === 'string' ? x : x.mes_personnes_ids; });
        return ids.length ? q(sb.from('personnes').select(champs).in('id', ids).order('prenom')) : [];
      });
    if (!S.apercu && (!cible || (!cible.foyer_id && !cible.personne_id))) return;
    return liste.then(function (pers) {
      if (gen !== GEN_UTIL) return; // un chargement plus récent est en cours : il remplira la famille
      S.pers = pers || []; S.groupesDe = {}; S.couleur = {};
      S.pers.forEach(function (p, i) {
        S.couleur[p.id] = FAMILLE[i % FAMILLE.length];
        (p.groupe_membres || []).forEach(function (g) { (S.groupesDe[g.groupe_id] = S.groupesDe[g.groupe_id] || []).push(p); });
      });
    });
  });
}

function evGroupes(ev) {
  var ids = [], gs = [];
  if (ev.groupe_id) { ids.push(ev.groupe_id); if (ev.groupes) gs.push(ev.groupes); }
  (ev.evenement_groupes || []).forEach(function (x) { if (ids.indexOf(x.groupe_id) < 0) { ids.push(x.groupe_id); if (x.groupes) gs.push(x.groupes); } });
  return { ids: ids, gs: gs };
}
function concernes(ev, insc) {
  var qui = [];
  if (!ev.inscription_ouverte) evGroupes(ev).ids.forEach(function (g) { (S.groupesDe[g] || []).forEach(function (p) { if (qui.indexOf(p) < 0) qui.push(p); }); });
  (insc || []).forEach(function (i) {
    if (i.evenement_id !== ev.id || (i.statut !== 'inscrit' && i.statut !== 'attente')) return;
    var p = S.pers.filter(function (x) { return x.id === i.personne_id; })[0];
    if (p && qui.indexOf(p) < 0) qui.push(p);
  });
  if (S.sel !== 'all') qui = qui.filter(function (p) { return p.id === S.sel; });
  return qui;
}

// Qui de la famille peut s'inscrire : les membres des groupes visés, ou tout le monde si l'événement n'a pas de groupe
function eligibles(ev) {
  var ids = evGroupes(ev).ids;
  return S.pers.filter(function (p) { return !ids.length || ids.some(function (g) { return (S.groupesDe[g] || []).indexOf(p) >= 0; }); });
}
function inscOuverte(ev) { return ev.inscription_ouverte && ev.statut !== 'annule' && new Date(ev.debut) > new Date(); }
function monInsc(ev, p) { return ((AG && AG.insc) || []).filter(function (i) { return i.evenement_id === ev.id && i.personne_id === p.id && i.statut !== 'annule'; })[0]; }

// Une seule séance CLOC'ARENA sur inscription à venir par joueur : la prochaine se réserve une fois celle-ci passée
function seanceAVenir(p, sauf) {
  var now = new Date();
  return ((AG && AG.insc) || []).map(function (i) {
    if (i.personne_id !== p.id || i.evenement_id === sauf || (i.statut !== 'inscrit' && i.statut !== 'attente')) return null;
    var e = (S.evts || []).filter(function (x) { return x.id === i.evenement_id; })[0];
    return e && e.type === 'seance' && e.statut !== 'annule' && new Date(e.fin || (new Date(e.debut).getTime() + 3600e3)) > now ? e : null;
  }).filter(Boolean)[0] || null;
}
function blocage(ev, p) {
  if (ev.type !== 'seance') return '';
  var x = seanceAVenir(p, ev.id);
  return x ? 'Déjà inscrit' + (p.sexe === 'F' ? 'e' : '') + ' le ' + fmtJour(new Date(x.debut)).toLowerCase() + ' : une séance à la fois' : '';
}
// État d'inscription lisible, enfant par enfant
function etatInsc(ev, qui) {
  if (!S.user || !qui || !qui.length || !ev.inscription_ouverte || ev.statut === 'annule') return '';
  var passe = new Date(ev.debut) <= new Date();
  return '<span class="stack" style="gap:2px">' + qui.map(function (p) {
    var i = monInsc(ev, p), nom = qui.length > 1 || S.pers.length > 1 ? '<b style="color:' + S.couleur[p.id] + '">' + esc(p.prenom) + '</b> : ' : '';
    if (i && i.statut === 'inscrit') return '<span class="small" style="color:var(--ok);font-weight:600">' + nom + '✓ Inscription confirmée</span>';
    if (i && i.statut === 'attente') return '<span class="small" style="color:var(--ac);font-weight:600">' + nom + '⏳ En liste d\'attente</span>';
    return '<span class="small mut">' + nom + (passe ? 'Non inscrit' + (p.sexe === 'F' ? 'e' : '') : 'Pas encore inscrit' + (p.sexe === 'F' ? 'e' : '') + ' · clique pour t\'inscrire') + '</span>';
  }).join('') + '</span>';
}

// « Je participe » pour les séances sans inscription
function maReponse(ev, p) { var r = ((AG && AG.part) || []).filter(function (x) { return x.evenement_id === ev.id && x.personne_id === p.id; })[0]; return r ? r.reponse : null; }
function peutRepondre(ev) { return S.user && !ev.fete_edition && !ev.inscription_ouverte && ev.statut !== 'annule' && new Date(ev.debut) > new Date() && evGroupes(ev).ids.length; }
function boutonsPart(ev, qui) {
  if (!peutRepondre(ev) || !qui || !qui.length) return ''; // personne du compte n'est concerné : pas de question sans boutons
  return '<span class="stack" style="gap:6px;margin-top:4px">' + qui.map(function (p) {
    var r = maReponse(ev, p);
    return '<span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">' + (qui.length > 1 || S.pers.length > 1 ? '<b class="small" style="min-width:56px;color:' + S.couleur[p.id] + '">' + esc(p.prenom) + '</b>' : '') +
      '<button class="chip' + (r === 'oui' ? ' on' : '') + '" data-part="oui|' + ev.id + '|' + p.id + '" style="min-height:36px">' + (r === 'oui' ? '✓ Présent' + (p.sexe === 'F' ? 'e' : '') : 'Présent' + (p.sexe === 'F' ? 'e' : '')) + '</button>' +
      '<button class="chip' + (r === 'non' ? ' on' : '') + '" data-part="non|' + ev.id + '|' + p.id + '" style="min-height:36px">' + (r === 'non' ? '✗ Absent' + (p.sexe === 'F' ? 'e' : '') : 'Absent' + (p.sexe === 'F' ? 'e' : '')) + '</button></span>';
  }).join('') + '</span>';
}
function lierPart() {
  Array.prototype.forEach.call(document.querySelectorAll('[data-part]'), function (b) {
    b.onclick = function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      var x = b.dataset.part.split('|'), deja = (AG.part || []).filter(function (r) { return r.evenement_id === x[1] && r.personne_id === x[2]; })[0];
      var op = deja && deja.reponse === x[0] ? sb.from('participations').delete().eq('evenement_id', x[1]).eq('personne_id', x[2])
        : sb.from('participations').upsert({ evenement_id: x[1], personne_id: x[2], reponse: x[0], maj_le: new Date().toISOString() });
      b.disabled = true;
      q(op).then(function () {
        AG.part = (AG.part || []).filter(function (r) { return !(r.evenement_id === x[1] && r.personne_id === x[2]); });
        if (!(deja && deja.reponse === x[0])) AG.part.push({ evenement_id: x[1], personne_id: x[2], reponse: x[0] });
        toast(deja && deja.reponse === x[0] ? 'Réponse retirée' : x[0] === 'oui' ? 'Présence notée' : 'Absence notée'); render();
      }).catch(function () { toast('Réponse impossible pour le moment'); b.disabled = false; });
    };
  });
}

var AG = null; // cache agenda : {creneaux, insc, part}
function chargerAgenda() {
  if (!S.user || (!S.pers.length && !nomCoachCompte())) return Promise.resolve(AG = { creneaux: [], insc: [] });
  return Promise.all([
    q(sb.from('creneaux').select('*, groupes(nom,couleur)')).catch(function () { return []; }),
    q(sb.from('inscriptions').select('evenement_id, personne_id, statut, paye').in('personne_id', S.pers.map(function (p) { return p.id; }))).catch(function () { return []; }),
    q(sb.from('periodes_sans_cours').select('debut, fin, libelle')).catch(function () { return []; }),
    q(sb.from('participations').select('evenement_id, personne_id, reponse').in('personne_id', S.pers.map(function (p) { return p.id; }))).catch(function () { return []; }),
    q(sb.from('nextgen').select('*').in('personne_id', S.pers.map(function (p) { return p.id; }))).catch(function () { return []; }),
    q(sb.from('nextgen_absences').select('id, nextgen_id, jour, motif')).catch(function () { return []; }),
    q(sb.from('absences_cours').select('creneau_id, jour, personne_id, personnes(prenom, nom)').gte('jour', isoJour(new Date(Date.now() - 14 * 864e5)))).catch(function () { return []; })
  ]).then(function (r) { AG = { creneaux: r[0], insc: r[1], pauses: r[2] || [], part: r[3] || [], ng: r[4] || [], ngabs: r[5] || [], abs: r[6] || [] }; return AG; });
}

function mesItems(du, au) {
  var items = [];
  (S.evts || []).forEach(function (ev) {
    var d = new Date(ev.debut); if (d < du || d >= au) return;
    var qui = concernes(ev, AG && AG.insc);
    if (!qui.length && nomCoachCompte() && S.sel === 'all' && encadrePar(ev.encadrant, nomCoachCompte())) { items.push({ d: d, f: ev.fin ? new Date(ev.fin) : null, titre: ev.titre, lieu: ev.lieu, enc: ev.encadrant, statut: ev.statut, objectif: ev.objectif, qui: [], gs: evGroupes(ev).gs, id: ev.id, type: ev.type, coach: true }); return; }
    if (qui.length) items.push({ d: d, f: ev.fin ? new Date(ev.fin) : null, titre: ev.titre, lieu: ev.lieu, enc: ev.encadrant, statut: ev.statut, objectif: ev.objectif, qui: qui, gs: evGroupes(ev).gs, id: ev.id, type: ev.type, inscrit: ev.inscription_ouverte });
    else if (inscOuverte(ev) && evGroupes(ev).ids.length) {
      var pos = eligibles(ev).filter(function (p) { return S.sel === 'all' || p.id === S.sel; });
      if (pos.length) items.push({ d: d, f: ev.fin ? new Date(ev.fin) : null, titre: ev.titre, lieu: ev.lieu, statut: ev.statut, qui: pos, gs: evGroupes(ev).gs, id: ev.id, type: ev.type, possible: true });
    }
  });
  (AG ? AG.creneaux : []).forEach(function (cr) {
    for (var j = new Date(du); j < au; j.setDate(j.getDate() + 1)) {
      var js = j.getDay() === 0 ? 7 : j.getDay(), iso = isoJour(j);
      if (cr.jour_semaine !== js || (cr.du && iso < cr.du) || (cr.au && iso > cr.au)) continue;
      if ((AG.pauses || []).some(function (v) { return iso >= v.debut && iso <= v.fin; })) continue;
      var qui = (S.groupesDe[cr.groupe_id] || []).filter(function (p) { return S.sel === 'all' || p.id === S.sel; });
      var jeCoache = nomCoachCompte() && encadrePar(cr.encadrant, nomCoachCompte()) && S.sel === 'all';
      if (!qui.length && !jeCoache) continue;
      var a = cr.heure_debut.split(':'), b = cr.heure_fin.split(':');
      var d = new Date(j); d.setHours(+a[0], +a[1], 0, 0); var f = new Date(j); f.setHours(+b[0], +b[1], 0, 0);
      items.push({ d: d, f: f, titre: cr.groupes ? String(cr.groupes.nom).replace(/^.*?·\s*/, '').replace(/\s*\([^)]*\)\s*$/, '') : 'Cours', lieu: cr.lieu, enc: cr.encadrant, statut: 'prevu', qui: qui, gs: cr.groupes ? [cr.groupes] : [], gid: cr.groupe_id, coach: !qui.length || !!jeCoache, crid: cr.id, jour: iso, eleve: qui.length > 0 });
    }
  });
  // Encadrement Next Gen : le jeune vient aider sur un cours, avec ses propres horaires
  ((AG && AG.ng) || []).forEach(function (n) {
    var p = S.pers.filter(function (x) { return x.id === n.personne_id; })[0];
    if (!p || (S.sel !== 'all' && S.sel !== p.id)) return;
    (n.groupe_id ? (AG.creneaux || []).filter(function (cr) { return cr.groupe_id === n.groupe_id; }) : [{ jour_semaine: n.jour_semaine, lieu: null, encadrant: null, groupes: { nom: n.libelle || 'Encadrement' } }]).forEach(function (cr) {
      for (var j = new Date(du); j < au; j.setDate(j.getDate() + 1)) {
        var js = j.getDay() === 0 ? 7 : j.getDay(), iso = isoJour(j);
        if (cr.jour_semaine !== js || (n.du && iso < n.du) || (n.au && iso > n.au) || (cr.du && iso < cr.du) || (cr.au && iso > cr.au)) continue;
        if ((AG.pauses || []).some(function (v) { return iso >= v.debut && iso <= v.fin; })) continue;
        var a = n.arrivee.split(':'), b = n.depart.split(':');
        var d = new Date(j); d.setHours(+a[0], +a[1], 0, 0); var f = new Date(j); f.setHours(+b[0], +b[1], 0, 0);
        var abs = ((AG && AG.ngabs) || []).filter(function (x) { return x.nextgen_id === n.id && x.jour === iso; })[0];
        items.push({ d: d, f: f, titre: GRADES_NG[n.grade] + ' · ' + (n.libelle && n.groupe_id ? n.libelle : cr.groupes ? String(cr.groupes.nom).replace(/^.*?·\s*/, '').replace(/\s*\([^)]*\)\s*$/, '') : 'Cours'), lieu: cr.lieu, enc: cr.encadrant, statut: abs ? 'annule' : 'prevu', qui: [p], gs: [], ng: n.id, ngJour: iso, ngAbs: abs, objectif: n.notes });
      }
    });
  });
  items.sort(function (x, y) { return x.d - y.d; });
  return items;
}
var GRADES_NG = { mini_coach: 'Mini coach', coach_junior: 'Coach junior', coach_next_gen: 'Coach Next Gen' };

// ---------- Mise en page commune ----------
// Écran large (tablette et ordinateur) : certaines pages changent de disposition. Le téléphone garde l'affichage d'origine.
var MQ_LARGE = window.matchMedia ? window.matchMedia('(min-width: 768px)') : null;
function vueLarge() { return !!(MQ_LARGE && MQ_LARGE.matches); }
// Agendas sur écran large : chaque journée (titre + séances) est regroupée dans un bloc, pour les afficher côte à côte
function grouperJours() {
  if (!vueLarge()) return;
  Array.prototype.forEach.call(document.querySelectorAll('#app .dayhead.jour'), function (dh) {
    if (dh.parentNode.classList.contains('ag-jour')) return;
    var g = document.createElement('div'); g.className = 'ag-jour';
    dh.parentNode.insertBefore(g, dh);
    var n = dh;
    while (n) { var suiv = n.nextElementSibling; g.appendChild(n); n = suiv && suiv.classList.contains('ev') ? suiv : null; }
  });
}
// Rafraîchir la barre sans argument garde l'onglet en cours (ex. compteur de non-lus mis à jour dans un fil de Messages)
var TAB_ACTIF = 'accueil';
function tabs(actif) {
  actif = actif || TAB_ACTIF; TAB_ACTIF = actif;
  // Arena n'est plus dans la barre : carte « Mon CLOC'ARENA » sur l'accueil (joueurs concernés) et Club → Compétitions
  var t = [['accueil', 'home', 'Accueil'], ['agenda', 'cal', 'Agenda'], ['messages', 'chat', 'Messages'], ['club', 'club', 'Club']];
  var nm = totalNonLus();
  t.push(aDesEspaces() ? ['gestion', 'tool', 'Gestion'] : ['profil', 'user', 'Profil']);
  if (enModeCoach()) t = [['coach', 'cal', 'Mes cours'], ['coach/evts', 'trophy', 'Séances'], ['coach/groupes', 'people', 'Groupes'], ['coach/missions', 'check', 'Missions'], ['messages', 'chat', 'Messages']];
  $('tabs-in').style.setProperty('--n', t.length);
  $('tabs-in').innerHTML = t.map(function (x) {
    return '<a href="#/' + x[0] + '" class="' + (actif === x[0] ? 'on' : '') + '"' + (actif === x[0] ? ' aria-current="page"' : '') + ' style="position:relative">' + ic(x[1], 24) + x[2] + (x[0] === 'messages' && nm ? '<span class="bulle-tab" aria-label="' + nm + ' non lu' + (nm > 1 ? 's' : '') + '">' + (nm > 99 ? '99+' : nm) + '</span>' : '') + '</a>';
  }).join('');
}
function backLink(h, label, light) { return '<a class="back" href="' + h + '" style="color:' + (light ? '#fff' : 'var(--tx)') + '">' + ic('back', 20) + esc(label) + '</a>'; }
function selFamille(onHero) {
  if (S.pers.length < 2) return '';
  return '<div class="chips" style="margin-top:12px">' +
    '<button class="chip ' + (S.sel === 'all' ? 'on' : '') + '" data-sel="all">Tous</button>' +
    S.pers.map(function (p) { return '<button class="chip ' + (S.sel === p.id ? 'on' : '') + '" data-sel="' + p.id + '"><span class="dot" style="background:' + S.couleur[p.id] + '"></span>' + esc(p.prenom) + '</button>'; }).join('') + '</div>';
}
function lierSel() {
  Array.prototype.forEach.call(document.querySelectorAll('[data-sel]'), function (b) { b.onclick = function () { S.sel = b.dataset.sel; render(); }; });
}
var VERSION_APPLI = '16/11 balles classement';
function nomAffiche() {
  if (!S.user) return '';
  var moi = S.pers.filter(function (p) { return S.compte && p.id === S.compte.personne_id; })[0];
  if (moi) return moi.prenom;
  if (S.compte && S.compte.prenom_declare && !S.apercu) return S.compte.prenom_declare;
  if (S.pers.length) return 'Famille ' + S.pers[0].nom.charAt(0) + S.pers[0].nom.slice(1).toLowerCase();
  return S.isDir ? 'Direction sportive' : 'Bienvenue';
}

// ---------- Accueil ----------

// ---------- Accueil réglable depuis la gestion (Communication → Accueil de l'appli) ----------
var ACC_BLOCS = [['presence', 'Présence au club'], ['une', 'Annonces à la une'], ['rdv', 'Prochain rendez-vous'], ['arena', 'Mon CLOC\'ARENA'], ['fete', 'Fête à la une'], ['actu', 'Dernière actu'], ['tiles', 'Raccourcis'], ['boutique', 'Boutique'], ['reseaux', 'Réseaux sociaux'], ['partners', 'Partenaires']];
var ACC_TUILES = {
  double: ['Double interne', 'trophy', '#/double'], inscriptions: ['Inscriptions', 'check', '#/inscriptions'], reserver: ['Réserver un court', 'cal', ''],
  cordage: ['Cordage', 'racket', '#/cordage'], arena: ['CLOC\'ARENA', 'trophy', '#/arena'], agenda: ['Mon agenda', 'cal', '#/agenda'],
  annonces: ['Petites annonces', 'chat', '#/club/annonces'], club: ['Infos du club', 'club', '#/club/infos'], fete: ['Fête de Noël', 'people', '#/noel'], aide: ['Aide', 'user', '#/aide'],
  souvenirs: ['Souvenirs', 'cam', '#/souvenirs'], interclubs: ['Interclubs', 'trophy', '#/interclubs']
};
var ACC_DEF = {
  mot: { actif: false, titre: '', texte: '', lien: '', lien_txt: '', couleur: 'ac', fin: '' },
  blocs: ACC_BLOCS.map(function (b) { return { k: b[0], on: true }; }),
  tuiles: [{ type: 'double' }, { type: 'inscriptions' }, { type: 'reserver' }, { type: 'cordage' }],
  reseaux: { instagram: 'https://www.instagram.com/cloc.acheres.tennis', facebook: 'https://www.facebook.com/ClocaTennis/' },
  partenaires: [{ nom: 'Ecosport', lien: 'https://ecosport-tennis.fr/' }, { nom: 'Tecnifibre', lien: 'https://www.tecnifibre.com/?country=FR' }],
  faq: []
};
function accueilCfg() {
  var c = (S.reglages && S.reglages.accueil) || {}, d = ACC_DEF;
  var blocs = Array.isArray(c.blocs) ? c.blocs.filter(function (b) { return b && ACC_BLOCS.some(function (x) { return x[0] === b.k; }); }) : [];
  ACC_BLOCS.forEach(function (x) { if (!blocs.some(function (b) { return b.k === x[0]; })) { if (x[0] === 'une') blocs.unshift({ k: 'une', on: true }); else if (x[0] === 'boutique') { var ir = blocs.map(function (b) { return b.k; }).indexOf('reseaux'); blocs.splice(ir < 0 ? blocs.length : ir, 0, { k: 'boutique', on: true }); } else blocs.push({ k: x[0], on: true }); } }); // la Boutique arrive juste au-dessus de « Suivez le club » ; un bloc ajouté plus tard apparaît par défaut (les annonces à la une en haut)
  return {
    mot: Object.assign({}, d.mot, c.mot || {}), blocs: blocs,
    tuiles: Array.isArray(c.tuiles) ? c.tuiles.filter(function (t) { return t && (ACC_TUILES[t.type] || (t.type === 'lien' && t.titre && t.lien)); }) : d.tuiles,
    reseaux: Object.assign({}, d.reseaux, c.reseaux || {}),
    partenaires: Array.isArray(c.partenaires) ? c.partenaires.filter(function (x) { return x && x.nom; }) : d.partenaires,
    faq: Array.isArray(c.faq) ? c.faq.filter(function (x) { return x && x.q; }) : d.faq,
    une: Array.isArray(c.une) ? c.une.filter(function (x) { return x && x.titre; }) : uneParDefaut()
  };
}
// Accueil personnalisé : chaque compte choisit ses raccourcis, directement sur l'accueil (crayon ✏️) ou dans Profil → Mon accueil.
// Les deux écrans lisent et écrivent la même ligne compte_accueil (une par compte, protégée par la base).
// Blocs fixes (club house, prochain RDV, fête, dernière actu, réseaux, partenaires) : jamais réglables par l'adhérent.
var ACC_PERSO = ['double', 'inscriptions', 'reserver', 'cordage', 'arena', 'annonces', 'souvenirs', 'interclubs'];
var ACC_BLOCS_PERSO = []; // aucun bloc masquable par l'adhérent (Mon CLOC'ARENA s'affiche tout seul pour les familles qui participent)
function cleTuile(x) { return x.type === 'lien' ? 'lien:' + x.titre : x.type; }
// Raccourcis proposés : les 6 du club + ceux ajoutés par le club dans la gestion (sauf la fête, qui a son propre bloc)
function catalogueTuiles(club) {
  var l = ACC_PERSO.map(function (k) { return { type: k }; });
  club.tuiles.forEach(function (t) { if (t.type !== 'fete' && !l.some(function (x) { return cleTuile(x) === cleTuile(t); })) l.push(t); });
  return l;
}
function participeArena() { return !!(S.user && S.pers.some(function (p) { return p.niveau_arena; })); }
function tuilesParDefaut(club) {
  var l = club.tuiles.slice();
  if (participeArena() && !l.some(function (t) { return t.type === 'arena'; })) l.push({ type: 'arena' });
  if (Sv && Sv.nb() && !l.some(function (t) { return t.type === 'souvenirs'; })) l.push({ type: 'souvenirs' }); // apparaît tout seul dès qu'un dossier concerne la famille
  if (Ic && Ic.nb() && !l.some(function (t) { return t.type === 'interclubs'; })) l.push({ type: 'interclubs' }); // apparaît tout seul pour les joueurs d'une équipe
  return l;
}
function accueilPerso(cfg) {
  var m = S.monAccueil;
  if (!m) { cfg.tuiles = tuilesParDefaut(cfg); return cfg; }
  var cat = catalogueTuiles(cfg);
  if (Array.isArray(m.tuiles)) cfg.tuiles = m.tuiles.map(function (k) { return cat.filter(function (x) { return cleTuile(x) === k; })[0]; }).filter(Boolean);
  (m.blocs_masques || []).forEach(function (k) { if (ACC_BLOCS_PERSO.indexOf(k) >= 0) cfg.blocs.forEach(function (b) { if (b.k === k) b.on = false; }); });
  return cfg;
}
function chargerMonAccueil() {
  S.monAccueil = null;
  if (!S.user || S.apercu) return Promise.resolve();
  return q(sb.from('compte_accueil').select('tuiles, blocs_masques').eq('user_id', S.user.id).maybeSingle()).then(function (r) { S.monAccueil = r; }).catch(function () { });
}
// Choix actuel du compte (ou, à défaut, les raccourcis réglés par le club), prêt à modifier
function monAccueilBrouillon() {
  var club = accueilCfg(), cat = catalogueTuiles(club), cles = cat.map(cleTuile);
  var base = S.monAccueil && Array.isArray(S.monAccueil.tuiles) ? S.monAccueil.tuiles : tuilesParDefaut(club).map(cleTuile);
  return { tuiles: base.filter(function (k) { return cles.indexOf(k) >= 0; }) };
}
function enregistrerMonAccueil(E, ok) {
  var blocs = [];
  return q(sb.from('compte_accueil').upsert({ user_id: S.user.id, tuiles: E.tuiles, blocs_masques: blocs, maj_le: new Date().toISOString() })).then(function () { S.monAccueil = { tuiles: E.tuiles.slice(), blocs_masques: blocs }; ok(); }).catch(function () { toast('Enregistrement impossible, réessaie'); });
}
function retablirAccueilClub(ok) {
  q(sb.from('compte_accueil').delete().eq('user_id', S.user.id)).then(function () { S.monAccueil = null; ok(); }).catch(function () { toast('Action impossible'); });
}
function infoTuile(t) {
  if (t.type === 'lien') return { titre: t.titre, icone: IC[t.icone] ? t.icone : 'pin', aide: t.sous || 'Lien du club' };
  var d = ACC_TUILES[t.type]; return { titre: t.titre || d[0], icone: d[1], aide: ACC_AIDE[t.type] || '' };
}
var ACC_AIDE = { interclubs: 'Dispos, compo, classement', souvenirs: 'Photos et vidéos du club', double: 'Poules, dispos, scores', inscriptions: 'Stages et événements', reserver: 'Ten\'Up', cordage: 'Déposer une raquette', arena: 'Tweener, Masters, Versus', agenda: 'Mon planning', annonces: 'Vendre, chercher un partenaire', club: 'Horaires, adresse', fete: 'Fête du club', aide: 'Installer, se connecter' };
function pageMonAccueil() {
  var club = accueilCfg(), cat = catalogueTuiles(club);
  var E = S.monAccEd || (S.monAccEd = monAccueilBrouillon());
  var dispo = cat.slice().sort(function (a, b) { var ia = E.tuiles.indexOf(cleTuile(a)), ib = E.tuiles.indexOf(cleTuile(b)); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  var h = '<div class="pagehead wrap">' + backLink('#/profil', 'Profil') + '<h1 style="font-size:26px">Mon accueil</h1><p class="mut small" style="margin:4px 0 0">Choisis tes raccourcis. Astuce : tu peux aussi le faire directement sur l\'accueil avec le crayon ✏️.</p></div><main>' +
    '<section class="card stack" style="gap:2px"><span class="eyebrow" style="margin-bottom:6px">Mes raccourcis</span>' + dispo.map(function (t) {
      var k = cleTuile(t), d = infoTuile(t), i = E.tuiles.indexOf(k), on = i >= 0;
      return '<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--bd)"><label class="check" style="flex:1;min-height:0;padding:0;align-items:center"><input type="checkbox" data-mat="' + esc(k) + '"' + (on ? ' checked' : '') + '>' +
        '<span style="width:36px;height:36px;border-radius:10px;background:var(--soft);display:flex;align-items:center;justify-content:center;flex:none">' + ic(d.icone, 20, on ? 'var(--ac)' : 'var(--mut)') + '</span><span class="stack" style="gap:0"><b class="small">' + esc(d.titre) + '</b><span class="xs mut">' + esc(d.aide) + '</span></span></label>' +
        (on ? '<span style="display:flex;gap:4px;flex:none"><button class="chip" data-mam="' + i + '|-1" aria-label="Monter"' + (i ? '' : ' disabled style="opacity:.35"') + '>↑</button><button class="chip" data-mam="' + i + '|1" aria-label="Descendre"' + (i < E.tuiles.length - 1 ? '' : ' disabled style="opacity:.35"') + '>↓</button></span>' : '') + '</div>';
    }).join('') + '</section>' +
    '<span class="xs mut" style="padding:0 4px">Le club house, le prochain rendez-vous, la dernière actu, les réseaux, les partenaires et les messages importants restent toujours affichés. La carte Mon CLOC\'ARENA s\'affiche toute seule pour les familles qui participent.</span>' +
    '<button class="btn" id="ma-go">Enregistrer</button><button class="btn line" id="ma-raz">Revenir aux raccourcis du club</button></main>';
  setTimeout(function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-mat]'), function (c) { c.onchange = function () { var k = c.dataset.mat; if (c.checked) E.tuiles.push(k); else E.tuiles = E.tuiles.filter(function (x) { return x !== k; }); render(); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-mam]'), function (b) { b.onclick = function () { var x = b.dataset.mam.split('|'), i = +x[0], j = i + +x[1], t = E.tuiles[i]; E.tuiles[i] = E.tuiles[j]; E.tuiles[j] = t; render(); }; });
    $('ma-go').onclick = function () { enregistrerMonAccueil(E, function () { S.monAccEd = null; toast('Accueil enregistré'); go('#/accueil'); }); };
    $('ma-raz').onclick = function () { retablirAccueilClub(function () { S.monAccEd = null; toast('Raccourcis du club rétablis'); go('#/accueil'); }); };
  });
  return h;
}
// Sous-textes des raccourcis (inscriptions ouvertes, rang CLOC'ARENA, cordage…)
function dynRaccourcis() {
  var ouverts = (S.evts || []).filter(function (e) { return inscOuverte(e) && (!S.user || !S.pers.length || eligibles(e).length); }).length;
  var arenaTxt = 'Classements et programme';
  if (S.user && S.pers.length && S.classement) {
    var rangs = S.pers.filter(function (p) { return p.niveau_arena; }).map(function (p) {
      var i = S.classement.map(function (c) { return c.personne_id; }).indexOf(p.id); return i >= 0 ? esc(p.prenom) + ' ' + (i + 1) + (i ? 'e' : 'er') : null;
    }).filter(Boolean);
    if (rangs.length) arenaTxt = rangs.join(' · ');
  }
  return { double: 'Poules, dispos, scores', inscriptions: ouverts ? ouverts + ' ouverte' + (ouverts > 1 ? 's' : '') : 'Stages et événements', reserver: 'Sur Ten\'Up', cordage: resumeCordage(), arena: arenaTxt, agenda: 'Mon planning de la semaine', annonces: 'Vendre, acheter, échanger', club: 'Horaires, adresse, contacts', fete: 'Toutes les infos', aide: 'Installer, se connecter', souvenirs: Sv ? Sv.sousTitre() : 'Photos et vidéos du club', interclubs: Ic ? Ic.sousTitre() : 'Dispos, compo, classement' };
}
// Zone « Mes raccourcis » de l'accueil : affichage normal, ou mode modification (crayon) pour déplacer, retirer, réajouter
function zoneRaccourcis(cfg, dyn) {
  var peut = S.user && !S.apercu, E = peut && S.accEd;
  if (!E) {
    var grille = tuilesAccueil(cfg, dyn);
    if (!peut) return grille;
    var bulle = !localStorageGet('cloca-crayon-vu');
    return '<div class="acc-rac" id="acc-rac"><div class="acc-rac-h"><span class="eyebrow">Mes raccourcis</span><button class="acc-crayon' + (bulle ? ' neuf' : '') + '" id="acc-ed" aria-label="Modifier mes raccourcis" title="Modifier mes raccourcis">' + ic('edit', 17) + '</button></div>' +
      (bulle ? '<div class="acc-bulle" role="note"><span class="small"><b>Nouveau :</b> choisis tes raccourcis ! Touche le crayon ✏️ pour les déplacer, en retirer ou en ajouter.</span><span style="display:flex;gap:8px"><button class="btn sm" id="acc-bulle-go">Essayer</button><button class="btn sm line" id="acc-bulle-ok">OK, compris</button></span></div>' : '') +
      (grille || '<button class="tile acc-vide" id="acc-ed2">' + ic('plus', 22) + '<b>Ajouter des raccourcis</b><span class="mut small">Cordage, CLOC\'ARENA, annonces…</span></button>') + '</div>';
  }
  var cat = catalogueTuiles(accueilCfg());
  var parCle = function (k) { return cat.filter(function (x) { return cleTuile(x) === k; })[0]; };
  var vis = E.tuiles.map(parCle).filter(Boolean), caches = cat.filter(function (t) { return E.tuiles.indexOf(cleTuile(t)) < 0; });
  return '<section class="card stack acc-edit" id="acc-rac" style="gap:12px"><div class="acc-rac-h" style="margin:0"><span class="eyebrow">Mes raccourcis</span><span class="xs mut">Modification</span></div>' +
    '<span class="small mut" style="margin-top:-6px">Fais glisser une case pour la déplacer, touche <b>−</b> pour la retirer.</span>' +
    (vis.length ? '<div class="grid2 acc-grille" id="acc-grille">' + vis.map(function (t) {
      var d = infoTuile(t), k = cleTuile(t);
      return '<div class="tile acc-t" data-k="' + esc(k) + '">' + '<button class="acc-x" data-acx="' + esc(k) + '" aria-label="Retirer ' + esc(d.titre) + '">−</button>' + ic(d.icone, 24) + '<b>' + esc(d.titre) + '</b><span class="mut xs">' + esc(d.aide) + '</span></div>';
    }).join('') + '</div>' : '<span class="small mut">Aucun raccourci affiché. Ajoute ceux que tu veux ci-dessous.</span>') +
    (caches.length ? '<div class="stack" style="gap:8px"><span class="eyebrow">Ajouter</span><div class="acc-ajout">' + caches.map(function (t) {
      var d = infoTuile(t); return '<button class="chip" data-aca="' + esc(cleTuile(t)) + '">' + ic('plus', 15) + esc(d.titre) + '</button>';
    }).join('') + '</div></div>' : '') +
    '<div class="grid2"><button class="btn line" id="acc-annul">Annuler</button><button class="btn" id="acc-ok">Terminer</button></div>' +
    '<button class="btn ghost" id="acc-raz" style="min-height:36px">Revenir aux raccourcis du club</button></section>';
}
// Mode crayon : seule la zone des raccourcis est redessinée (l'écran ne bouge pas, rien d'autre ne se recharge)
function majRaccourcis(montrer) {
  var z = $('acc-rac'); if (!z) return render();
  var haut = z.getBoundingClientRect().top, tmp = document.createElement('div');
  tmp.innerHTML = zoneRaccourcis(accueilPerso(accueilCfg()), dynRaccourcis());
  var neuf = tmp.firstElementChild; if (!neuf) return render();
  z.replaceWith(neuf); window.scrollBy(0, neuf.getBoundingClientRect().top - haut); // la zone reste au même endroit à l'écran
  if (montrer) { var t = neuf.getBoundingClientRect().top; if (t < 70) window.scrollBy(0, t - 80); } // après Terminer / Annuler : on voit ses raccourcis rangés
  lierRaccourcis();
}
function lierRaccourcis() {
  var vu = function () { localStorageSet('cloca-crayon-vu', '1'); };
  if ($('acc-bulle-ok')) $('acc-bulle-ok').onclick = function () { vu(); majRaccourcis(); };
  if ($('acc-bulle-go')) $('acc-bulle-go').onclick = function () { ouvrir(); };
  var ouvrir = function () { vu(); S.accEd = monAccueilBrouillon(); majRaccourcis(); };
  if ($('acc-ed')) $('acc-ed').onclick = ouvrir;
  if ($('acc-ed2')) $('acc-ed2').onclick = ouvrir;
  var E = S.accEd; if (!E || !$('acc-rac')) return;
  Array.prototype.forEach.call(document.querySelectorAll('[data-acx]'), function (b) { b.onclick = function (e) { e.stopPropagation(); var k = b.dataset.acx; E.tuiles = E.tuiles.filter(function (x) { return x !== k; }); majRaccourcis(); }; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-aca]'), function (b) { b.onclick = function () { E.tuiles.push(b.dataset.aca); majRaccourcis(); }; });
  $('acc-annul').onclick = function () { S.accEd = null; majRaccourcis(true); };
  $('acc-ok').onclick = function () { var b = this; b.disabled = true; enregistrerMonAccueil(E, function () { S.accEd = null; toast('Raccourcis enregistrés'); majRaccourcis(true); }); setTimeout(function () { b.disabled = false; }, 3000); };
  $('acc-raz').onclick = function () { retablirAccueilClub(function () { S.accEd = null; toast('Raccourcis du club rétablis'); majRaccourcis(true); }); };
  // Glisser-déposer (doigt ou souris) : la case suit le doigt et prend la place de celle survolée
  var g = $('acc-grille'); if (!g) return;
  var drag = null;
  var bouger = function () {
    if (!drag) return; drag.raf = 0;
    var el = drag.el, x = drag.cx, y = drag.cy;
    var cible = document.elementsFromPoint(x, y).filter(function (n) { return n !== el && n.classList && n.classList.contains('acc-t'); })[0];
    if (cible) {
      var l0 = el.offsetLeft, t0 = el.offsetTop, liste = Array.prototype.slice.call(g.children);
      g.insertBefore(el, liste.indexOf(cible) > liste.indexOf(el) ? cible.nextSibling : cible);
      drag.x += el.offsetLeft - l0; drag.y += el.offsetTop - t0;
    }
    el.style.transform = 'translate3d(' + (x - drag.x) + 'px,' + (y - drag.y) + 'px,0)';
  };
  // les mouvements sont suivis sur toute la fenêtre : la case change de place dans la grille sans « lâcher » le doigt
  var bougerEv = function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on) { if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 6) return; drag.on = true; drag.el.classList.add('drag'); g.classList.add('en-cours'); }
    if (e.cancelable) e.preventDefault();
    drag.cx = e.clientX; drag.cy = e.clientY;
    if (!drag.raf) drag.raf = requestAnimationFrame(bouger);
  };
  var finEv = function (e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    window.removeEventListener('pointermove', bougerEv); window.removeEventListener('pointerup', finEv); window.removeEventListener('pointercancel', finEv);
    if (drag.raf) cancelAnimationFrame(drag.raf);
    var el = drag.el; el.style.transform = ''; el.classList.remove('drag'); g.classList.remove('en-cours');
    if (drag.on) E.tuiles = Array.prototype.map.call(g.querySelectorAll('.acc-t'), function (x) { return x.dataset.k; });
    drag = null;
  };
  Array.prototype.forEach.call(g.querySelectorAll('.acc-t'), function (el) {
    el.addEventListener('pointerdown', function (e) {
      if (drag || e.target.closest('.acc-x') || (e.button && e.button !== 0)) return;
      e.preventDefault();
      drag = { el: el, id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, on: false, raf: 0 };
      window.addEventListener('pointermove', bougerEv, { passive: false }); window.addEventListener('pointerup', finEv); window.addEventListener('pointercancel', finEv);
    });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
}
// Rangée du haut : Club house (petite case, 25 %) + Prochain rendez-vous (75 %)
function quandCourt(d) {
  var n = Math.round((debutJour(d) - debutJour(new Date())) / 864e5);
  return (n === 0 ? '' : n === 1 ? 'demain ' : d.toLocaleDateString('fr-FR', { weekday: 'short' }) + ' ') + fmtH(d);
}
function caseRdv(prochain) {
  var lien = '#/' + (S.user ? 'agenda' : 'arena');
  if (!prochain) return '<a class="tile acc-rdv" href="' + lien + '"><span class="acc-lab mut">Prochain rendez-vous</span><b style="font-size:17px">Rien de prévu pour l\'instant</b><span class="mut xs">' + (S.user ? 'Voir mon agenda →' : 'Voir la programmation →') + '</span></a>';
  var g = prochain.gs && prochain.gs[0], coul = g && /^#[0-9a-f]{3,8}$/i.test(g.couleur || '') ? g.couleur : '';
  return '<a class="tile acc-rdv" href="' + lien + '"' + (coul ? ' style="--g:' + coul + '"' : '') + '><span class="acc-lab mut">Prochain rendez-vous</span>' +
    '<span class="acc-rdv-c"><span class="datebox sm"><span>' + esc(prochain.d.toLocaleDateString('fr-FR', { weekday: 'short' })) + '</span><b>' + prochain.d.getDate() + '</b></span>' +
    '<span class="stack" style="gap:2px;min-width:0"><b class="acc-rdv-t">' + esc(prochain.titre) + '</b>' +
    '<span class="mut xs">' + fmtH(prochain.d) + (prochain.f ? ' – ' + fmtH(prochain.f) : '') + (prochain.lieu ? ' · ' + esc(prochain.lieu) : '') + '</span>' +
    (prochain.qui.length ? '<span class="xs">' + prochain.qui.map(function (p) { return '<b style="color:' + S.couleur[p.id] + '">' + esc(p.prenom) + '</b>'; }).join(', ') + (prochain.enc ? '<span class="mut"> · avec ' + esc(prochain.enc) + '</span>' : '') + '</span>' : (prochain.enc ? '<span class="mut xs">Avec ' + esc(prochain.enc) + '</span>' : '')) +
    '</span></span></a>';
}
function lienSur(u) { u = String(u || '').trim(); return /^(https?:\/\/|#\/|mailto:|tel:)/i.test(u) ? u : (u && /^[\w.-]+\.[a-z]{2,}/i.test(u) ? 'https://' + u : ''); }
function lienExterne(u) { return /^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : ''; }
function motDuClub(cfg) {
  var m = cfg.mot; if (!m.actif || !(m.titre || m.texte)) return '';
  if (m.fin && m.fin < isoJour(new Date())) return '';
  var fond = { ac: 'var(--ac)', navy: 'var(--navy)', ok: 'var(--ok)', sun: '#f3d98a' }[m.couleur] || 'var(--ac)', clair = m.couleur === 'sun', tx = clair ? '#12304a' : '#fff';
  var lien = lienSur(m.lien);
  return '<section class="card stack mot-club" style="gap:6px;background:' + fond + ';border-color:' + fond + ';color:' + tx + '">' +
    (m.titre ? '<b style="font-size:18px;line-height:1.25">' + esc(m.titre) + '</b>' : '') + (m.texte ? '<span class="small" style="white-space:pre-line;line-height:1.5">' + esc(m.texte) + '</span>' : '') +
    (lien ? '<a class="btn" href="' + esc(lien) + '"' + lienExterne(lien) + ' style="align-self:flex-start;margin-top:4px;background:' + (clair ? 'var(--navy)' : '#fff') + ';color:' + (clair ? '#fff' : 'var(--navy)') + '">' + esc(m.lien_txt || 'En savoir plus') + '</a>' : '') + '</section>';
}
// ---------- Annonces à la une : des cartes réglées dans la gestion (Accueil de l'appli), sans toucher au code ----------
// Tant que le club n'a rien enregistré, on propose les annonces de Noël 2026 (elles disparaissent seules après le 19 décembre).
function uneParDefaut() {
  var ap = (S.evts || []).filter(function (e) { return e.type === 'animation' && /ap[ée]ro/i.test(e.titre || '') && isoJour(new Date(e.debut)) === '2026-12-19'; })[0];
  var pa = (S.fetes || []).filter(function (f) { return feteAdultes(f) && isoJour(new Date(f.debut)) === '2026-12-19'; })[0];
  return [
    { id: 'noel-2026-fete', actif: true, titre: 'Fête de Noël du club', quand: 'Samedi 19 décembre · 14h – 16h', texte: 'Pour les enfants de l\'école de tennis et leurs familles : jeux, animation et goûter. Amis et invités bienvenus !', image: 'noel-2026.jpg', lien: '#/fete/noel-2026', lien_txt: 'Je confirme ma venue', couleur: 'ac', public: 'tous', debut: '', fin: '2026-12-19' },
    { id: 'noel-2026-tombola', actif: true, titre: 'Tombola de Noël', quand: 'Résultats après la fête du 19 décembre', texte: '2 € le ticket, 5 tickets pour 8 €. Ouverte à tout le club : les gagnants sont prévenus dans l\'appli, même s\'ils ne sont pas là au tirage.', image: '', lien: '#/noel/tombola', lien_txt: 'Réserver mes tickets', couleur: 'ok', public: 'tous', debut: '', fin: '2026-12-19' },
    { id: 'noel-2026-apero', actif: true, titre: 'Apéro de Noël des adultes', quand: 'Samedi 19 décembre · 19h – 20h30', texte: 'Un moment entre adhérents adultes, avec des mini-jeux sur le terrain. Dis-nous si tu viens !', image: '', lien: pa ? '#/fete/' + pa.edition : ap ? '#/evenement/' + ap.id : '#/club/evenements', lien_txt: pa ? 'Je confirme ma venue' : 'Je réponds', couleur: 'navy', public: 'adultes', debut: '', fin: '2026-12-19' }
  ];
}
function uneVisibles(cfg) {
  var auj = isoJour(new Date());
  return (cfg.une || []).filter(function (a) {
    if (a.actif === false || !a.titre) return false;
    if (a.debut && a.debut > auj) return false;
    if (a.fin && a.fin < auj) return false;
    // Groupes choisis dans la gestion : leurs familles voient la carte (en plus du public, ou seuls avec « Seulement certains groupes »)
    var dansGroupe = (a.groupes || []).some(function (g) { return S.groupesDe && S.groupesDe[g] && S.groupesDe[g].length; });
    if (a.public === 'groupes') return !!S.user && (S.isStaff || dansGroupe);
    return feteConcerne({ public_cible: a.public || 'tous' }) || dansGroupe;
  });
}
// Ce que les annonces couvrent déjà : la carte Fête et la carte « Rendez-vous du club » ne s'affichent pas en double
function uneCouvre(l) {
  var c = { fetes: {}, evts: {} };
  l.forEach(function (a) {
    var m = String(a.lien || '').match(/^#\/(fete|noel|evenement)(?:\/([^\/?#]+))?/);
    if (!m) return;
    if (m[1] === 'evenement' && m[2]) c.evts[decodeURIComponent(m[2])] = 1;
    else { var f = m[1] === 'noel' ? feteActive() : (S.fetes || []).filter(function (x) { return x.edition === decodeURIComponent(m[2] || ''); })[0]; if (f) c.fetes[f.edition] = 1; }
  });
  return c;
}
function carteUne(a) {
  var coul = { ac: 'var(--ac)', navy: 'var(--navy)', ok: 'var(--ok)', sun: '#b8862b' }[a.couleur] || 'var(--ac)';
  var lien = lienSur(a.lien), bouton = '', extra = '';
  var mf = String(a.lien || '').match(/^#\/(fete|noel)(?:\/([^\/?#]+))?/), me = String(a.lien || '').match(/^#\/evenement\/([^\/?#]+)/);
  if (mf && !/tombola/.test(a.lien)) {
    var f = mf[1] === 'noel' ? feteActive() : (S.fetes || []).filter(function (x) { return x.edition === decodeURIComponent(mf[2] || ''); })[0];
    if (f && localStorageGet('cloca-fete-ok-' + f.edition)) bouton = '<a class="btn" href="' + esc(lien) + '" style="align-self:flex-start;background:var(--ok)">Ta venue est confirmée ✅</a>';
  }
  if (me) {
    var ev = (S.evts || []).filter(function (x) { return x.id === decodeURIComponent(me[1]); })[0];
    var qui = ev && peutRepondre(ev) ? eligibles(ev) : [];
    if (qui.length) extra = '<span class="small">Tu viens ?</span>' + boutonsPart(ev, qui);
  }
  if (!bouton && lien && !extra) bouton = '<a class="btn" href="' + esc(lien) + '"' + lienExterne(lien) + ' style="align-self:flex-start;background:' + coul + '">' + esc(a.lien_txt || 'En savoir plus') + '</a>';
  var img = a.image ? '<a class="une-img" href="' + esc(lien || '#/accueil') + '"' + lienExterne(lien) + '><img src="' + esc(feteImg(a.image)) + '" alt="" loading="lazy"></a>' : '';
  return '<section class="card une-carte' + (img ? ' avec-img' : '') + '" style="box-shadow:inset 0 5px 0 ' + coul + '">' + img +
    '<div class="stack" style="gap:6px;min-width:0;flex:1"><b style="font-size:17px;line-height:1.25">' + esc(a.titre) + '</b>' +
    (a.quand ? '<span class="small" style="color:' + coul + ';font-weight:700">' + esc(a.quand) + '</span>' : '') +
    (a.texte ? '<span class="mut small" style="white-space:pre-line;line-height:1.5">' + esc(a.texte) + '</span>' : '') +
    extra + (extra && lien ? '<a class="small" href="' + esc(lien) + '" style="color:' + coul + '">' + esc(a.lien_txt && !/r[ée]ponds/i.test(a.lien_txt) ? a.lien_txt : 'Voir le détail') + ' →</a>' : bouton) + '</div></section>';
}
function blocUne(l) {
  if (!l.length) return '';
  return '<div class="une' + (l.length > 1 ? ' plusieurs' : '') + '" aria-label="Annonces à la une">' + l.map(carteUne).join('') + '</div>';
}
function tuilesAccueil(cfg, dyn) {
  var l = cfg.tuiles; if (!l.length) return '';
  return '<div class="grid2">' + l.map(function (t) {
    if (t.type === 'lien') { var u = lienSur(t.lien); if (!u) return ''; return '<a class="tile" href="' + esc(u) + '"' + lienExterne(u) + '>' + ic(IC[t.icone] ? t.icone : 'pin', 24) + '<b>' + esc(t.titre) + '</b><span class="mut small">' + esc(t.sous || '') + '</span></a>'; }
    if (t.type === 'fete' && !feteConcerne(feteActive())) return '';
    var d = ACC_TUILES[t.type], href = t.type === 'reserver' ? ADOC_URL : d[2];
    var sous = t.sous || dyn[t.type] || '';
    return '<a class="tile" href="' + href + '"' + lienExterne(href) + '>' + ic(d[1], 24) + '<b>' + esc(t.titre || d[0]) + '</b><span class="mut small">' + sous + '</span></a>';
  }).join('') + '</div>';
}

// Message important (actu « urgente ») : même mise en forme que la page Actu, replié sur quelques lignes avec « Lire la suite »
function carteUrgent(u) {
  var ouvert = S.urgentOuvert === u.id;
  return '<div class="alert urgent urg' + (ouvert ? ' ouvert' : '') + '" data-urg="' + esc(u.id) + '">' + ic('alert', 20, '#fff') +
    '<div class="stack" style="gap:6px;min-width:0;flex:1"><b style="font-size:17px;line-height:1.25">' + esc(u.titre) + '</b>' +
    (u.texte ? '<div class="urg-txt small">' + parasTexte(u.texte) + '</div><button class="urg-plus" type="button" hidden>' + (ouvert ? 'Réduire ▴' : 'Lire la suite ▾') + '</button>' : '') + '</div></div>';
}
function lierUrgent() {
  Array.prototype.forEach.call(document.querySelectorAll('.urg'), function (c) {
    var t = c.querySelector('.urg-txt'), b = c.querySelector('.urg-plus'); if (!t || !b) return;
    if (c.classList.contains('ouvert') || t.scrollHeight > t.clientHeight + 4) b.hidden = false; // bouton seulement si le texte dépasse
    else c.classList.add('court');
    b.onclick = function () {
      var o = c.classList.toggle('ouvert'); S.urgentOuvert = o ? c.dataset.urg : null;
      b.textContent = o ? 'Réduire ▴' : 'Lire la suite ▾';
      if (!o) { var r = c.getBoundingClientRect(); if (r.top < 70) window.scrollBy(0, r.top - 80); }
    };
  });
}
function pageAccueil() {
  setTimeout(lierUrgent);
  var urgent = (S.pubs || []).filter(function (p) { return p.urgent; })[0];
  var h = '<div class="hero"><div class="wrap"><div class="hero-row"><img class="logo" src="' + LOGO + '" alt="Logo CLOCA Tennis">' +
    '<div style="flex:1"><div class="hello">' + (S.user ? 'Bonjour' : 'Bienvenue au club') + '</div><div class="hello-name">' + esc(S.user ? nomAffiche() : 'CLOCA Tennis') + '</div></div>' + cloche() + '</div>' +
    selMode() + selFamille(true) + '</div></div><main>';
  var tDisc = ''; // les discussions sont dans l'onglet Messages
  var cfg = accueilPerso(accueilCfg()), une = uneVisibles(cfg), couvre = uneCouvre(une);
  var top = h, P = { presence: '', msg: '', disc: '', qst: carteQuestionnairesAccueil(), urgent: '', une: blocUne(une), fete: carteFeteAccueil(couvre.fetes) + carteAnimAccueil(couvre.evts), rdv: '', tiles: '', login: '', install: '', actu: '', boutique: Btq ? Btq.accueil() : '', reseaux: '<div id="reseaux"></div>', partners: '', mot: '' };
  var nl = nonLus();
  if (nl.length) P.msg = '<a class="card stack" href="#/' + (nl.length === 1 ? 'message/' + nl[0].messages.id : 'messages') + '" style="gap:4px;text-decoration:none;color:inherit;border-left:4px solid var(--ac)"><span class="eyebrow">' + (nl.length === 1 ? 'Nouveau message' : nl.length + ' nouveaux messages') + '</span><b>' + esc(nl[0].messages.titre) + '</b><span class="mut small">' + esc(nl[0].messages.expediteur) + (nl[0].pour ? ' · pour ' + esc(nl[0].pour) : '') + '</span></a>';
  if (urgent) P.urgent = carteUrgent(urgent);

  // Prochain rendez-vous
  var now = new Date(), fin = new Date(); fin.setDate(fin.getDate() + 45);
  var prochain = null;
  if (S.user && S.pers.length) prochain = mesItems(new Date(now.getTime() - 3600e3), fin).filter(function (i) { return (i.f || i.d) > now; })[0];
  else prochain = (S.evts || []).filter(function (e) { return e.public && new Date(e.fin || e.debut) > now && e.statut !== 'annule'; }).map(function (e) { return { d: new Date(e.debut), f: e.fin ? new Date(e.fin) : null, titre: e.titre, lieu: e.lieu, enc: e.encadrant, gs: evGroupes(e).gs, qui: [], id: e.id }; })[0];
  P.rdv = caseRdv(prochain);
  var rep = prochain && prochain.id ? boutonsPart((S.evts || []).filter(function (x) { return x.id === prochain.id; })[0] || {}, prochain.qui) : '';
  if (prochain && prochain.id && (P.fete + P.une).indexOf('#/evenement/' + prochain.id + '"') >= 0) rep = ''; // déjà dans la carte « Rendez-vous du club »
  P.repRdv = rep ? '<section class="card stack" style="gap:6px;padding:12px 14px"><span class="small">Tu viens à <b>' + esc(prochain.titre) + '</b> ?</span>' + rep + '</section>' : '';

  P.arena = carteArenaAccueil();
  P.tiles = zoneRaccourcis(cfg, dynRaccourcis());
  P.mot = motDuClub(cfg);
  if (!S.user) P.login = '<section class="card stack" style="gap:12px;border:2px solid var(--ac)"><span class="eyebrow" style="color:var(--ac)">Tu n\'es pas connecté</span><b style="font-size:18px">Connecte-toi en 1 minute</b>' +
    '<ol class="small" style="margin:0;padding-left:20px;line-height:1.7"><li>Tape l\'adresse mail donnée au club</li><li>Ouvre le mail : tu reçois un code</li><li>Tape le code : c\'est fait !</li></ol>' +
    '<a class="btn" href="#/profil">Me connecter</a><button class="btn line" data-guide="1">Besoin d\'aide ? Le guide pas à pas</button></section>';
  else if (!S.pers.length && !S.isStaff) P.login = '<section class="card stack" style="gap:8px"><b>Compte pas encore relié</b><span class="mut small">Tu es connecté avec ' + esc(S.user.email) + ', mais cette adresse n\'est pas encore rattachée à un adhérent. ' + (S.compte && S.compte.identite_le ? 'Le club a reçu ton nom (' + esc(S.compte.prenom_declare + ' ' + S.compte.nom_declare) + ') et va relier ton compte à ta famille.' : 'Indique ton nom pour que le club relie ton compte à ta famille.') + '</span>' + (S.compte && S.compte.identite_le ? '' : '<button class="btn" data-identite="1">Indiquer mon nom</button>') + '</section>';

  if (S.user && estMobile() && !estInstallee() && !localStorageGet('cloca-install-masque')) P.install = '<section class="card stack" style="gap:8px"><b>📲 Installe l\'appli sur ton téléphone</b><span class="mut small">Une icône sur l\'écran d\'accueil, et les notifications du club.</span><div style="display:flex;gap:8px"><button class="btn" data-guide="1" style="flex:2">Me montrer comment</button><button class="btn line" id="inst-masq" style="flex:1">Plus tard</button></div></section>';
  var actu = (S.pubs || []).filter(function (p) { return !p.urgent; })[0];
  if (actu) P.actu = carteActu(actu, 'Dernière actu');
  // (l'espace coach est dans l'onglet Gestion)
  P.partners = cfg.partenaires.length ? '<div class="partners"><div class="eyebrow" style="margin-bottom:6px">Nos partenaires</div>' + cfg.partenaires.map(function (x) { var u = lienSur(x.lien); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(x.nom) + '</a>' : '<span>' + esc(x.nom) + '</span>'; }).join('') + '</div>' : '';
  var signature = '<div class="signature" role="img" aria-label="Vamos HR!"><span class="sig-w">VAMOS <span>HR!</span></span><svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path d="M4 13 C 60 4, 130 2, 196 6 C 150 7, 80 11, 8 17 Z"/></svg></div>';
  // Blocs masqués dans la gestion
  cfg.blocs.forEach(function (b) { if (!b.on) P[b.k] = ''; });
  // Rangée du haut : Club house (25 %) + Prochain rendez-vous (75 %) ; si l'un des deux est masqué par le club, l'autre prend toute la largeur
  var avecCh = cfg.blocs.some(function (b) { return b.k === 'presence' && b.on; }), avecRdv = !!P.rdv;
  P.presence = avecCh || avecRdv ? '<div class="acc-row' + (avecCh && avecRdv ? '' : ' solo') + '">' + (avecCh ? '<div id="presence" class="acc-ch"></div>' : '') + P.rdv + '</div>' + (avecCh ? '<div id="presence-det"></div>' : '') + (avecRdv ? P.repRdv || '' : '') : '';
  P.rdv = '';
  // Sur ordinateur et tablette : deux colonnes. Sur téléphone : exactement l'ordre d'origine.
  // Ordre réglable : messages, questionnaires et alertes restent juste après la présence (ou en haut si elle est masquée)
  P.urgent += S.user && S.pers.length ? '<div id="jeux-une"></div>' : '';
  var poch = cartePochettesAccueil(), auto = (urgent ? '' : poch) + P.msg + P.disc + P.qst + P.urgent + (urgent ? poch : ''), ordre = cfg.blocs.filter(function (b) { return b.on && b.k !== 'presence' && b.k !== 'rdv' && b.k !== 'partners'; }).map(function (b) { return b.k; });
  if (vueLarge()) {
    var col1 = ['une', 'fete', 'actu'], c1 = P.presence, c2 = '';
    ordre.forEach(function (k) { if (col1.indexOf(k) >= 0) c1 += P[k]; else c2 += P[k]; });
    return top + P.mot + '<div class="dk-home">' + (auto ? '<div class="dk-top">' + (urgent ? '' : poch) + P.urgent + P.msg + P.disc + P.qst + (urgent ? poch : '') + '</div>' : '') +
      '<div class="dk-col">' + c1 + P.login + P.install + '</div><div class="dk-col">' + c2 + '</div></div>' + P.partners + signature + '</main>';
  }
  var corps = P.presence + auto;
  ordre.forEach(function (k) {
    corps += P[k];
    if (k === 'tiles') corps += P.login + P.install;
  });
  if (ordre.indexOf('tiles') < 0) corps += P.login + P.install;
  return top + P.mot + corps + P.partners + signature + '</main>';
}

// Carte « Mon CLOC'ARENA » : seulement pour les familles dont un joueur a un niveau CLOC'ARENA
function carteArenaAccueil() {
  var joueurs = S.user ? S.pers.filter(function (p) { return p.niveau_arena; }) : [];
  if (!joueurs.length) return '';
  var cl = S.classement || [], now = new Date();
  // Prochaine séance de CHAQUE joueur : seulement celles de ses groupes (son niveau), pas la première du club
  var aVenir = (S.evts || []).filter(function (e) { return e.type === 'seance' && e.statut !== 'annule' && new Date(e.debut) > now; });
  var prochaine = function (p) {
    return aVenir.filter(function (e) { var ids = evGroupes(e).ids; return !ids.length || ids.some(function (g) { return (S.groupesDe[g] || []).indexOf(p) >= 0; }); })[0] || null;
  };
  var parJoueur = joueurs.map(prochaine), distinctes = parJoueur.filter(function (s, i) { return s && parJoueur.indexOf(s) === i; });
  var ligne = function (s, qui) { return '<span class="small" style="opacity:.92">Prochaine séance' + (qui ? ' de ' + esc(qui) : '') + ' : <b>' + esc(fmtJour(new Date(s.debut))) + ' à ' + fmtH(new Date(s.debut)) + '</b></span>'; };
  var lignesSeance = joueurs.length === 1 || (distinctes.length === 1 && parJoueur.every(Boolean))
    ? (distinctes[0] ? ligne(distinctes[0]) : '')
    : joueurs.map(function (p, i) { return parJoueur[i] ? ligne(parJoueur[i], p.prenom) : ''; }).join('');
  return '<a href="#/arena/tweener" class="card stack" style="gap:10px;text-decoration:none;color:#fff;background:linear-gradient(135deg,#5b3a86,#c62f2f);border:0">' +
    '<div style="display:flex;justify-content:space-between;align-items:center"><span class="xs" style="letter-spacing:1.2px;font-weight:700;opacity:.9">MON CLOC\'ARENA</span>' + ic('trophy', 20, '#fff') + '</div>' +
    joueurs.map(function (p) {
      var i = cl.map(function (c) { return c.personne_id; }).indexOf(p.id), c = cl[i];
      return '<div style="display:flex;align-items:center;gap:10px"><span class="disp" style="font-size:30px;line-height:1;min-width:46px">' + (i >= 0 ? (i + 1) + '<sup style="font-size:14px">' + (i ? 'e' : 'er') + '</sup>' : '–') + '</span>' +
        '<span class="stack" style="gap:2px;flex:1"><b>' + esc(p.prenom) + '</b><span class="xs" style="opacity:.85">' + (c ? (+c.points) + ' points · ' + c.participations + ' séance' + (c.participations > 1 ? 's' : '') : 'Pas encore classé') + '</span></span>' + niveauBadge(p.niveau_arena) + '</div>';
    }).join('') +
    lignesSeance +
    '<span class="small" style="font-weight:700">Classement et programme →</span></a>';
}
// ---------- Pochettes à ouvrir (08/12) : chaque nouvelle carte attend fermée sur l'accueil, une ouverture par compte relié au joueur ----------
function pochetteMini() { return '<span class="poch-m" aria-hidden="true"><img src="logo.png" alt=""><i>CLOC\'ARENA</i></span>'; }
function cartePochettesAccueil() {
  var l = S.user ? (S.poch || []) : []; if (!l.length) return '';
  return '<section class="poch-acc">' + l.map(function (j) {
    var n = j.cartes.length, moi = !S.apercu && (j.moi || (S.compte && S.compte.personne_id === j.personne_id)), coach = j.cartes[0].carte === 'coach'; // moi : le joueur ou le coach sur son propre compte
    return '<button type="button" class="poch-l" data-poch="' + esc(j.personne_id) + '">' + pochetteMini() +
      '<span class="poch-t"><b>' + (moi ? (n > 1 ? n + ' pochettes t\'attendent' : 'Une pochette t\'attend') : (n > 1 ? n + ' pochettes attendent ' : 'Une pochette attend ') + esc(j.prenom)) + '</b><span>' + (n > 1 ? (moi ? 'Tes' : 'Ses') + ' nouvelles cartes CLOC\'ARENA sont dedans.' : (moi ? 'Ta' : 'Sa') + ' carte ' + (coach ? 'coach ' : '') + 'CLOC\'ARENA est dedans.') + '</span><em>Ouvrir</em></span></button>';
  }).join('') + '</section>';
}
function lierPochettes() { tousLes('[data-poch]').forEach(function (b) { b.onclick = function () { ouvrirPochette(b.dataset.poch); }; }); }
var POCHETTE_JS = null;
function chargerPochetteJs() {
  if (!POCHETTE_JS) POCHETTE_JS = new Promise(function (ok, ko) { var sc = document.createElement('script'); sc.src = 'pochette.js?v=202612081600'; sc.onload = ok; sc.onerror = function () { POCHETTE_JS = null; ko(); }; document.head.appendChild(sc); });
  return POCHETTE_JS;
}
function pochettesDe(id) { var j = (S.poch || []).filter(function (x) { return x.personne_id === id; })[0]; return j ? j.cartes : []; }
// ouvre la première pochette du joueur (ou celle demandée) : elle s'affiche tout de suite, la carte se dessine pendant ce temps
function ouvrirPochette(id, carte) {
  var l = pochettesDe(id), x = carte ? l.filter(function (c) { return c.carte === carte; })[0] : l[0]; if (!x) return;
  var d, c, pe = null, j = S.poch.filter(function (y) { return y.personne_id === id; })[0];
  var coach = x.carte === 'coach';
  var recto = coach ? Promise.all([q(sb.rpc('arena_cartes_coachs_vente')), chargerCartesJs()]).then(function (r) {
    var k = (r[0] || []).filter(function (y) { return y.personne_id === id; })[0]; if (!k) throw new Error('carte absente');
    return photoCarte(k.photo_path).then(function (ph) { return window.carteCoachApercu(k, ph, true); });
  }) : Promise.all([q(sb.rpc('arena_cartes_joueur', { p: id })), q(sb.from('arena_cartes_perso').select('*').eq('personne_id', id)).catch(function () { return []; }), chargerCartesJs()]).then(function (r) {
    d = r[0]; c = window.cartesListe(d).filter(function (y) { return y.cle === x.carte; })[0]; if (!c) throw new Error('carte absente');
    if (S.apercu) d.famille = true;
    pe = (r[1] || []).filter(function (y) { return y.carte === c.cle; })[0] || null;
    return photoCarte(pe && pe.photo_path).then(function (ph) { return window.carteApercu(d, c, pe, ph, true); });
  });
  chargerPochetteJs().then(function () {
    window.POCHETTE.ouvrir({
      palier: x.palier, titre: x.titre || '', alt: 'Carte de ' + j.prenom, pour: j.prenom, recto: recto, verso: chargerCartesJs().then(function () { return window.carteVerso(x.palier); }), fermee: true,
      ouverte: function () {
        if (S.apercu) return; // aperçu de la direction : la pochette reste fermée pour la famille
        j.cartes = j.cartes.filter(function (y) { return y !== x; }); S.poch = S.poch.filter(function (y) { return y.cartes.length; });
        q(sb.rpc('arena_pochette_ouvrir', { p: id, p_cle: x.cle })).catch(function () { }); // sans réseau : elle reviendra simplement à la prochaine ouverture de l'appli
      },
      actions: function () {
        var s = S.apercu ? null : pochettesDe(id)[0];
        return [s ? { t: 'Ouvrir la suivante', principal: true, f: function () { ouvrirPochette(id, s.carte); } } : null,
          coach ? null : { t: 'La commander', principal: !s, f: function () { studioCarte(id, d, c, pe, function (n, commande) { if ($('jr-cartes')) blocCartes(id); }); } }].filter(Boolean);
      },
      erreur: function () { toast('Carte indisponible pour le moment, réessaie'); },
      fini: function (vue) { if (!vue) return; if ($('jr-cartes')) blocCartes(id); else if (tousLes('.poch-acc').length) render(); }
    });
  }).catch(function () { toast('Ouverture impossible, vérifie ta connexion'); });
}
// ---------- Jeux à la une (One Point Slam…) : la carte apparaît à l'heure d'ouverture choisie par le club ----------
var JEUX_UNE_T = null;
function chargerJeuxUne() {
  var box = $('jeux-une'); if (!box || !S.user) return;
  q(sb.rpc('jeux_a_la_une')).then(function (l) {
    box = $('jeux-une'); if (!box) return;
    l = (l || []).filter(function (j) { return j.moi && j.moi.length; });
    box.innerHTML = l.map(function (j) {
      var tous = j.moi.every(function (p) { return p.inscrit; }), un = j.moi.length === 1;
      return '<section class="card stack jeu-une" style="gap:10px;border:2px solid var(--ac)"><span class="eyebrow" style="color:var(--ac)">🎾 Ce soir au club · adultes</span>' +
        '<b style="font-size:19px;line-height:1.2">' + esc(j.titre) + '</b>' +
        '<span class="mut small">' + (j.lieu ? esc(j.lieu) + ' · ' : '') + j.inscrits + ' inscrit' + (j.inscrits > 1 ? 's' : '') + ' pour l\'instant. Le tirage au sort décide de l\'ordre de passage.</span>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' + j.moi.map(function (p) {
          return '<button class="btn' + (p.inscrit ? ' line' : '') + '" data-jeu="' + esc(j.id) + '|' + esc(p.id) + '|' + (p.inscrit ? '0' : '1') + '">' +
            (p.inscrit ? '✅ ' + (un ? 'Inscription faite' : esc(p.prenom) + ' joue') + ' · annuler' : (un ? 'Je participe' : esc(p.prenom) + ' participe')) + '</button>';
        }).join('') + '</div>' + (tous ? '<span class="small">Rendez-vous sur le terrain, l\'écran du club affiche quand c\'est ton tour.</span>' : '') + '</section>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('[data-jeu]'), function (b) {
      b.onclick = function () {
        var v = b.dataset.jeu.split('|'); b.disabled = true;
        q(sb.rpc('jeu_inscrire', { p_jeu: v[0], p_pers: v[1], p_oui: v[2] === '1' })).then(function () { toast(v[2] === '1' ? 'Inscrit, à tout de suite sur le terrain !' : 'Inscription annulée'); chargerJeuxUne(); })
          .catch(function (e) { b.disabled = false; toast((e && e.message) || 'Inscription impossible'); });
      };
    });
  }).catch(function () { });
  clearTimeout(JEUX_UNE_T); JEUX_UNE_T = setTimeout(chargerJeuxUne, 60000);
}
function lierAccueilAide() {
  chargerJeuxUne(); lierPochettes();
  Array.prototype.forEach.call(document.querySelectorAll('[data-guide]'), function (b) { b.onclick = function () { ouvrirGuide(0); }; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-identite]'), function (b) { b.onclick = function () { modale(formIdentite(false), function () { lierIdentite(function () { fermerModale(); render(); }); }); }; });
  if ($('inst-masq')) $('inst-masq').onclick = function () { localStorageSet('cloca-install-masque', '1'); render(); };
}

// ---------- Agenda ----------
// L'agenda ne montre que ce qui reste à venir : pas de retour sur les semaines passées
function fini(it) { return (it.f || new Date(it.d.getTime() + 3600e3)) <= new Date(); }
function enteteSemaine(l) {
  return '<div style="display:flex;justify-content:space-between;align-items:center">' +
    '<button class="back" aria-label="Semaine précédente" id="wk-prev" style="width:44px;justify-content:center' + (S.week <= 0 ? ';visibility:hidden' : '') + '">' + ic('back', 20) + '</button>' +
    '<b>' + (S.week === 0 ? 'Cette semaine' : S.week === 1 ? 'Semaine prochaine' : S.week === -1 ? 'Semaine dernière' : 'Semaine du ' + fmtCourt(l)) + '</b>' +
    '<button class="back" aria-label="Semaine suivante" id="wk-next" style="width:44px;justify-content:center">' + ic('next', 20) + '</button></div>';
}
function blocPause(pauses, l, f) {
  var pause = (pauses || []).slice().sort(function (x, y) { return (y.fin > y.debut) - (x.fin > x.debut); }).filter(function (v) { return v.debut <= isoJour(new Date(f.getTime() - 864e5)) && v.fin >= isoJour(l); })[0];
  if (!pause) return '';
  return '<section class="card" style="background:var(--sun);border-color:var(--sun)"><b style="color:#12304a">' + esc(pause.libelle) + '</b><span class="small" style="display:block;color:#12304a">' + (pause.debut === pause.fin ? 'Pas de cours collectifs ce jour-là (' + esc(fmtJour(new Date(pause.debut + 'T12:00:00')).toLowerCase()) + ').' : 'Pas de cours collectifs du ' + esc(fmtCourt(new Date(pause.debut + 'T12:00:00'))) + ' au ' + esc(fmtCourt(new Date(pause.fin + 'T12:00:00'))) + ' inclus.') + '</span></section>';
}
function carteAgenda(it, couleur, quiHtml) {
  var etat = it.statut === 'annule' ? '<span class="badge" style="background:var(--ko);color:#fff">Annulé</span>' : it.statut === 'deplace' ? '<span class="badge" style="background:var(--ac);color:#fff">Déplacé</span>' : it.possible || it.surInsc || it.inscrit ? '<span class="badge" style="background:var(--sun);color:#12304a">Sur inscription</span>' : '';
  var det = [fmtH(it.d) + (it.f ? ' – ' + fmtH(it.f) : '')]; if (it.lieu) det.push(esc(it.lieu)); if (it.enc) det.push('avec ' + esc(it.enc));
  var href = it.id ? '#/evenement/' + it.id : it.gid && voitGroupe(it.gid) ? '#/groupe/' + it.gid : null;
  if (it.coach) quiHtml = (quiHtml || '') + '<span class="small" style="color:var(--navy);font-weight:600">Tu encadres' + (href && !it.id ? ' · clique pour voir le groupe' : '') + '</span>';
  if (it.crid) {
    var absL = ((AG && AG.abs) || []).filter(function (x) { return x.creneau_id === it.crid && x.jour === it.jour; });
    var futur = it.d > new Date() && !S.apercu;
    if (it.eleve) quiHtml = (quiHtml || '') + '<span style="display:flex;gap:6px;flex-wrap:wrap">' + it.qui.map(function (p) {
      var ab = absL.some(function (x) { return x.personne_id === p.id; }), nom = it.qui.length > 1 || S.pers.length > 1 ? esc(p.prenom) + ' : ' : '';
      return ab ? '<span class="chip" style="min-height:32px;border-color:var(--ko);color:var(--ko)">' + nom + 'Absent' + (futur ? ' · <u data-absx="' + it.crid + '|' + it.jour + '|' + p.id + '">annuler</u>' : '') + '</span>'
        : futur ? '<button class="chip" data-absc="' + it.crid + '|' + it.jour + '|' + p.id + '" style="min-height:32px">' + nom + 'Absent à ce cours</button>' : '';
    }).join('') + '</span>';
    if (it.coach && nomCoachCompte()) quiHtml = (quiHtml || '') + '<span class="small" style="color:' + (absL.length ? 'var(--ko)' : 'var(--mut)') + ';font-weight:600">' + (absL.length ? absL.length + ' absent' + (absL.length > 1 ? 's' : '') + ' : ' + esc(absL.map(function (x) { return x.personnes ? x.personnes.prenom + ' ' + x.personnes.nom.charAt(0) + '.' : '?'; }).join(', ')) : 'Aucune absence signalée') + '</span>';
  }
  if (it.ng) quiHtml = (quiHtml || '') + (it.ngAbs ? '<span class="small" style="color:var(--ko);font-weight:600">Absence signalée' + (it.ngAbs.motif ? ' · ' + esc(it.ngAbs.motif) : '') + '</span>' : it.d > new Date() && !S.apercu ? '<button class="chip" data-ngabs="' + it.ng + '|' + it.ngJour + '" style="align-self:flex-start;min-height:34px">Je serai absent</button>' : '');
  return '<' + (href ? 'a href="' + href + '"' : 'div') + ' class="ev' + (it.statut === 'annule' ? ' off' : '') + (it.possible ? ' possible' : '') + '"><span class="bar" style="background:' + couleur + '"></span><div class="stack" style="flex:1;min-width:0">' +
    '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b class="t">' + esc(it.titre) + '</b>' + etat + '</div>' +
    '<span class="mut small">' + det.join(' · ') + '</span>' + (it.objectif ? '<span class="mut small">' + esc(it.objectif) + '</span>' : '') + (quiHtml || '') +
    '</div></' + (href ? 'a' : 'div') + '>';
}
function couleurGroupes(gs) { var n = gs[0] && String(gs[0].nom).replace("CLOC'ARENA ", ''); return NIV[n] ? NIV[n].bg : '#1f5a85'; }
function pageAgenda() {
  var perso = !!S.user;
  var tab = S.agTab || (perso ? 'moi' : 'tout');
  if (!perso && tab === 'moi') tab = 'tout';
  var vue = tab === 'moi' ? 'moi' : 'club';
  if (!(S.week > 0)) S.week = 0;
  var l = lundi(new Date()); l.setDate(l.getDate() + 7 * S.week);
  var f = new Date(l); f.setDate(f.getDate() + 7);
  var h = '<div class="pagehead wrap"><h1>' + (vue === 'club' ? 'Agenda du club' : 'Mon agenda') + '</h1></div><main>';
  h += '<div class="chips">' + (perso ? [['moi', 'Mon agenda']] : []).concat([['cours', 'Cours'], ['arena', 'CLOC\'ARENA'], ['evt', 'Événements'], ['tout', 'Tout le club']]).map(function (x) { return '<button class="chip ' + (tab === x[0] ? 'on' : '') + '" data-agf="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
  if (vue === 'club') {
    S.agFiltre = tab;
    h += (S.pers.length > 1 ? selFamille() : '') + enteteSemaine(l) + '<div id="club-ag" style="display:flex;flex-direction:column;gap:12px"><div class="skel"></div></div>' +
      (!S.user ? '<section class="card stack" style="gap:10px"><b>Ton agenda personnel</b><span class="mut small">Connecte-toi pour ne voir que les cours et séances de ta famille, et les ajouter à ton téléphone.</span><a class="btn" href="#/profil">Me connecter</a></section>' : '') + '</main>';
    setTimeout(function () { lierAgenda(); lierSel(); agendaClub(l, f); });
    return h;
  }
  if (!S.pers.length && !nomCoachCompte()) {
    h += enteteSemaine(l) + '<section class="card stack" style="gap:6px"><b>Aucun cours rattaché à ce compte</b><span class="mut small">Pour un coach : la direction indique ton prénom de coach dans « Accès et rôles » (rôle Coach des cours), et tes cours apparaissent ici.</span></section></main>';
    setTimeout(lierAgenda);
    return h;
  }
  var items = mesItems(l, f).filter(function (it) { return !fini(it); });
  h += (S.pers.length > 1 ? selFamille() : '') + enteteSemaine(l) + blocPause(AG && AG.pauses, l, f);
  if (!items.length) h += '<section class="card empty">' + (S.week === 0 ? 'Plus rien de prévu cette semaine.' : 'Rien de prévu cette semaine.') + '</section>';
  var jour = '';
  items.forEach(function (it) {
    var jl = fmtJour(it.d);
    if (jl !== jour) { jour = jl; h += '<div class="dayhead jour">' + esc(jl) + '</div>'; }
    var c = it.coach ? 'var(--navy)' : it.qui.length === 1 ? S.couleur[it.qui[0].id] : couleurGroupes(it.gs);
    var evo = it.id && !it.possible ? (S.evts || []).filter(function (x) { return x.id === it.id; })[0] : null;
    var evi = it.id ? (S.evts || []).filter(function (x) { return x.id === it.id; })[0] : null;
    if (evi && evi.inscription_ouverte) { h += carteAgenda(it, c, etatInsc(evi, it.possible ? it.qui : eligibles(evi).filter(function (p) { return S.sel === 'all' || p.id === S.sel; }))); return; }
    h += carteAgenda(it, c, (S.pers.length > 1 && !(evo && peutRepondre(evo)) ? '<span class="small">' + it.qui.map(function (p) { return '<b style="color:' + S.couleur[p.id] + '">' + esc(p.prenom) + '</b>'; }).join(', ') + '</span>' : '') + (evo ? boutonsPart(evo, it.qui) : ''));
  });
  h += blocSynchro() + '</main>';
  setTimeout(function () { lierAgenda(); lierSynchro(); lierSel(); lierPart(); lierAbsenceNg(); lierAbsenceCours(); });
  return h;
}
function lierAgenda() {
  $('wk-prev').onclick = function () { if (S.week > 0) { S.week--; render(); } };
  $('wk-next').onclick = function () { S.week++; render(); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-agf]'), function (b) { b.onclick = function () { S.agTab = b.dataset.agf; render(); }; });
}
// Agenda de tout le club : cours de la semaine, séances CLOC'ARENA et événements
var CLUBAG = null;
function coachNom() { try { return localStorage.getItem('coachNom') || ''; } catch (e) { return ''; } }
function nomsEncadrants(t) { return String(t || '').split(/\s*(?:,|\bet\b|&|\+|\/)\s*/).map(function (x) { return x.trim(); }).filter(Boolean); }
function encadrePar(t, nom) { return nomsEncadrants(t).some(function (x) { return x.toLowerCase() === nom.toLowerCase(); }); }
function choixCoach(C, nom) {
  var box = $('coach-nom'); if (!box) return;
  var noms = [];
  C.cren.forEach(function (cr) { nomsEncadrants(cr.encadrant).forEach(function (n) { if (noms.indexOf(n) < 0) noms.push(n); }); });
  noms.sort(function (a, b) { return a.localeCompare(b, 'fr'); });
  box.innerHTML = '<section class="card stack" style="gap:8px"><b>' + (nom === '?' ? 'Qui es-tu ?' : 'Mes cours en tant que') + '</b>' +
    (nom === '?' ? '<span class="mut small">Choisis ton prénom pour voir tes cours et séances.</span>' : '') +
    '<div class="chips" style="flex-wrap:wrap">' + noms.map(function (n) { return '<button class="chip ' + (n === nom ? 'on' : '') + '" data-coach="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div></section>';
  Array.prototype.forEach.call(box.querySelectorAll('[data-coach]'), function (b) { b.onclick = function () { try { localStorage.setItem('coachNom', b.dataset.coach); } catch (e) {} S.coachNomMem = b.dataset.coach; render(); }; });
}
// Un cours collectif n'apparaît que pour ceux qu'il concerne : la famille (élève ou Next Gen), ou le coach qui l'encadre
function monCours(cr, coach) {
  if (!S.user) return false;
  if (S.sel && S.sel !== 'all') return (S.groupesDe[cr.groupe_id] || []).some(function (p) { return p.id === S.sel; }) || ((AG && AG.ng) || []).some(function (n) { return n.groupe_id === cr.groupe_id && n.personne_id === S.sel; });
  if (S.groupesDe[cr.groupe_id] && S.groupesDe[cr.groupe_id].length) return true;
  if (((AG && AG.ng) || []).some(function (n) { return n.groupe_id === cr.groupe_id; })) return true;
  var nom = nomCoachCompte();
  if (nom && encadrePar(cr.encadrant, nom)) return true;
  return S.gere.indexOf(cr.groupe_id) >= 0;
}
function agendaClub(l, f, coach) {
  var box = $('club-ag');
  (CLUBAG ? Promise.resolve(CLUBAG) : Promise.all([
    q(sb.from('creneaux').select('groupe_id, jour_semaine, heure_debut, heure_fin, lieu, encadrant, du, au, groupes(nom, type)')),
    q(sb.from('periodes_sans_cours').select('debut, fin, libelle')).catch(function () { return []; })
  ]).then(function (r) { CLUBAG = { cren: r[0] || [], pauses: r[1] || [] }; return CLUBAG; })).then(function (C) {
    if (!$('club-ag')) return;
    if (coach === '?' && S.coachNomMem) coach = S.coachNomMem;
    if (coach) { choixCoach(C, coach); if (coach === '?') { box.innerHTML = ''; return; } }
    var fl = coach ? 'tout' : (S.agFiltre || 'tout'), items = [];
    if (fl === 'tout' || fl === 'cours') {
      C.cren.forEach(function (cr) {
        for (var j = new Date(l); j < f; j.setDate(j.getDate() + 1)) {
          var js = j.getDay() === 0 ? 7 : j.getDay(), iso = isoJour(j);
          if (cr.jour_semaine !== js || (cr.du && iso < cr.du) || (cr.au && iso > cr.au)) continue;
          if (C.pauses.some(function (v) { return iso >= v.debut && iso <= v.fin; })) continue;
          if (!monCours(cr, coach)) continue;
          var a = cr.heure_debut.split(':'), b = cr.heure_fin.split(':');
          var d = new Date(j); d.setHours(+a[0], +a[1], 0, 0); var fi = new Date(j); fi.setHours(+b[0], +b[1], 0, 0);
          items.push({ d: d, f: fi, titre: cr.groupes ? String(cr.groupes.nom).replace(/^.*?·\s*/, '').replace(/\s*\([^)]*\)\s*$/, '') : 'Cours', lieu: cr.lieu, enc: cr.encadrant, c: '#5d6b78', type: 'cours' });
        }
      });
    }
    (S.evts || []).forEach(function (e) {
      var d = new Date(e.debut); if (d < l || d >= f) return;
      var arena = e.type === 'seance';
      if (fl === 'cours' || (fl === 'arena' && !arena) || (fl === 'evt' && arena)) return;
      var eg = evGroupes(e), gs = eg.gs;
      if (S.user && S.sel && S.sel !== 'all' && eg.ids.length && !eg.ids.some(function (g) { return (S.groupesDe[g] || []).some(function (p) { return p.id === S.sel; }); })) return;
      if (coach && !encadrePar(e.encadrant, coach) && !eg.ids.some(function (g) { return S.gere.indexOf(g) >= 0; })) return;
      items.push({ d: d, f: e.fin ? new Date(e.fin) : null, titre: e.titre, lieu: e.lieu, enc: e.encadrant, statut: e.statut, objectif: e.objectif, id: e.id, c: arena ? couleurGroupes(gs) : 'var(--ac)', gs: gs, surInsc: e.inscription_ouverte });
    });
    items = items.filter(function (it) { return !fini(it); });
    items.sort(function (x, y) { return x.d - y.d; });
    var h = blocPause(C.pauses, l, f);
    if (!items.length) h += '<section class="card empty">' + (S.week === 0 ? 'Plus rien au programme cette semaine.' : 'Rien au programme cette semaine.') + '</section>';
    var jour = '';
    items.forEach(function (it) {
      var jl = fmtJour(it.d);
      if (jl !== jour) { jour = jl; h += '<div class="dayhead jour">' + esc(jl) + '</div>'; }
      var evc = it.surInsc ? (S.evts || []).filter(function (x) { return x.id === it.id; })[0] : null;
      h += carteAgenda(it, it.c, (it.gs && it.gs.length ? '<span>' + it.gs.map(groupeBadge).join(' ') + '</span>' : '') + (evc && S.pers.length ? etatInsc(evc, eligibles(evc)) : ''));
    });
    box.innerHTML = h;
  }).catch(function () { box.innerHTML = '<section class="card empty">Impossible de charger l\'agenda du club.</section>'; });
}

// Abonnement : l'agenda du club se met à jour tout seul dans le téléphone
function lienAgenda() { return S.compte && S.compte.calendrier_token ? SUPA_URL + '/functions/v1/agenda?t=' + S.compte.calendrier_token : ''; }
function blocSynchro() {
  if (S.apercu) return '<section class="card"><span class="mut small">Synchronisation du téléphone : non disponible en aperçu.</span></section>';
  var l = lienAgenda(); if (!l) return '';
  var web = l.replace(/^https:/, 'webcal:'), ouvert = S.synchroOuverte, gUrl = 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(web), andr = estAndroid();
  return '<section class="card stack" style="gap:10px"><b>Mon agenda dans mon téléphone</b><span class="mut small">Ajoute-le une seule fois : les séances, stages et annulations s\'y mettent ensuite à jour tout seuls, pour toute la famille.</span>' +
    '<div class="grid2"><a class="btn navy" href="' + esc(web) + '">' + ic('cal', 18, '#fff') + 'iPhone / Mac</a>' + (andr ? '<button class="btn navy" id="sync-google">Google Agenda</button>' : '<a class="btn navy" target="_blank" rel="noopener" href="' + esc(gUrl) + '">Google Agenda</a>') + '</div>' +
    '<button class="btn line" id="sync-plus">' + (ouvert ? 'Masquer' : 'Android, Outlook et autres') + '</button>' +
    (ouvert ? '<span class="small"><b>Android et Samsung Calendar</b> : ajoute-le avec le bouton Google Agenda (le lien est copié, puis tu le colles sur la page Google). Il apparaît ensuite dans l\'agenda du téléphone, y compris Samsung Calendar : vérifie que « CLOCA Tennis » est coché dans ses calendriers. <b>Outlook</b> : Ajouter un calendrier → À partir d\'Internet, puis colle le lien.</span>' +
      '<input class="f" readonly value="' + esc(l) + '" id="sync-lien" aria-label="Lien de l\'agenda"><div class="grid2"><button class="btn ghost" id="sync-copier">Copier le lien</button><button class="btn ghost" id="sync-reset">Changer de lien</button></div>' +
      '<span class="mut xs">Ce lien est personnel : ne le partage pas. « Changer de lien » désactive l\'ancien (il faudra ré-ajouter l\'agenda).</span>' : '') + '</section>';
}
// Android : seul l'ajout « À partir de l'URL » sur la page web de Google marche (testé le 8/11/2026).
// Le bouton copie le lien puis ouvre cette page dans Chrome (l'appli Google Agenda ignorerait le lien).
function popupGoogleAgenda() {
  var l = lienAgenda(); if (!l) return;
  var page = 'https://calendar.google.com/calendar/r/settings/addbyurl';
  var chrome = 'intent://' + page.replace(/^https:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(page) + ';end';
  var et = function (n, t) { return '<div class="getape"><span>' + n + '</span><div>' + t + '</div></div>'; };
  modale('<div class="stack" style="gap:14px"><div style="text-align:center"><div class="gico">' + ic('cal', 26, '#fff') + '</div><h2 style="margin:10px 0 0;font-size:20px">Ajouter à Google Agenda</h2><span class="mut small">À faire une seule fois.</span></div>' +
    '<div class="stack" style="gap:10px">' + et(1, 'Appuie sur le bouton : le lien est copié et la page Google s\'ouvre. Si elle est en version mobile : menu <b>⋮</b> → <b>« Version pour ordinateur »</b>.') +
    et(2, 'Vérifie en haut à droite que c\'est <b>le compte Google de ton téléphone</b>, colle le lien dans <b>« URL de l\'agenda »</b> et appuie sur <b>« Ajouter un agenda »</b>.') +
    et(3, 'Dans l\'appli <b>Google Agenda</b> : ☰ → <b>Paramètres</b> → ton compte → <b>CLOCA Tennis</b> → active <b>« Synchroniser »</b>.') + '</div>' +
    '<button class="btn navy" id="g-go">Ajouter à Google Agenda</button>' +
    '<input class="f" readonly id="g-lien" value="' + esc(l) + '" aria-label="Lien de l\'agenda" style="display:none"></div>',
    function (d) {
      d.classList.add('centre');
      $('g-go').onclick = function () {
        var ouvrir = function () { location.href = chrome; };
        (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(function () { toast('Lien copié'); setTimeout(ouvrir, 600); })
          .catch(function () { var i = $('g-lien'); i.style.display = ''; i.select(); try { document.execCommand('copy'); toast('Lien copié'); setTimeout(ouvrir, 600); } catch (e) { toast('Copie le lien ci-dessous, puis réappuie'); } });
      };
    });
}
function lierSynchro() {
  if ($('sync-plus')) $('sync-plus').onclick = function () { S.synchroOuverte = !S.synchroOuverte; render(); };
  if ($('sync-google')) $('sync-google').onclick = popupGoogleAgenda;
  if ($('sync-copier')) $('sync-copier').onclick = function () {
    var i = $('sync-lien'); i.select();
    (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).then(function () { toast('Lien copié'); }).catch(function () { document.execCommand && document.execCommand('copy'); toast('Lien copié'); });
  };
  if ($('sync-reset')) $('sync-reset').onclick = function () {
    if (!confirm('L\'ancien lien ne marchera plus. Il faudra ré-ajouter l\'agenda sur tes appareils. Continuer ?')) return;
    q(sb.rpc('calendrier_nouveau_lien')).then(function (t) { S.compte.calendrier_token = t; toast('Nouveau lien créé'); render(); }).catch(function () { toast('Action impossible'); });
  };
}
function icsDate(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
function telechargerIcs(items, nom) {
  var l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CLOCA Tennis//Appli//FR', 'CALSCALE:GREGORIAN'];
  items.forEach(function (it, i) {
    if (it.statut === 'annule') return;
    l.push('BEGIN:VEVENT', 'UID:' + (it.id || 'c' + i) + '-' + icsDate(it.d) + '@clocatennis.fr', 'DTSTAMP:' + icsDate(new Date()),
      'DTSTART:' + icsDate(it.d), 'DTEND:' + icsDate(it.f || new Date(it.d.getTime() + 3600e3)),
      'SUMMARY:' + String(it.titre).replace(/[,;]/g, ' ') + (it.qui && it.qui.length ? ' (' + it.qui.map(function (p) { return p.prenom; }).join(' ') + ')' : ''),
      'LOCATION:' + String(it.lieu || 'CLOCA Tennis, 81 rue de Saint-Germain, Achères').replace(/[,;]/g, ' '), 'END:VEVENT');
  });
  l.push('END:VCALENDAR');
  var a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([l.join('\r\n')], { type: 'text/calendar' }));
  a.download = nom; document.body.appendChild(a); a.click(); a.remove();
}

// ---------- CLOC'ARENA ----------
function pageArenaAccueil() {
  var niv = ['Blanc', 'Violet', 'Rouge', 'Orange', 'Vert', 'Jaune'].map(function (n) { return '<span style="width:18px;height:6px;border-radius:3px;background:' + (NIV[n] ? NIV[n].bg : '#ccc') + '"></span>'; }).join('');
  return '<div class="darkhead"><div class="wrap"><div class="kicker">LES CIRCUITS DU CLUB · SAISON 2026-2027</div><h1>CLOC\'ARENA</h1><p class="small" style="color:#c9d6e2;margin:6px 0 0">Choisis ton circuit.</p></div></div><main>' +
    '<a href="#/arena/tweener" class="card stack" style="gap:10px;text-decoration:none;color:#fff;background:linear-gradient(135deg,#5b3a86,#c62f2f);border:0;padding:22px">' +
      '<span class="xs" style="letter-spacing:1.4px;font-weight:700;opacity:.85">JEUNES · JUSQU\'À 17 ANS</span><span class="disp" style="font-size:34px;line-height:1">CLOC\'ARENA<br>Tweener</span>' +
      '<span class="small" style="opacity:.9">Le tournoi des jeunes toute la saison : classement, programme et résultats, du Blanc au Jaune.</span>' +
      '<span style="display:flex;gap:4px;margin-top:2px">' + niv + '</span><span class="small" style="font-weight:700">Entrer →</span></a>' +
    '<a href="#/arena/masters" class="card stack" style="gap:10px;text-decoration:none;color:#fff;background:linear-gradient(135deg,#102f4a,#2f5b7d);border:0;padding:22px">' +
      '<span class="xs" style="letter-spacing:1.4px;font-weight:700;opacity:.85">ADULTES</span><span class="disp" style="font-size:34px;line-height:1">CLOC\'ARENA<br>Masters</span>' +
      '<span class="small" style="opacity:.9">Le circuit des adultes du club : matchs, défis et classement.</span>' +
      (circuitEnPrep('masters') ? '<span><span class="badge" style="background:#e9a37f;color:#12304a">En préparation</span></span>' : '<span><span class="badge" style="background:#e9a37f;color:#12304a">En cours</span></span>') + '<span class="small" style="font-weight:700">Découvrir →</span></a>' +
    '<a href="#/arena/versus" class="card stack" style="gap:10px;text-decoration:none;color:#fff;background:' + VERSUS_FOND + ';border:0;padding:22px">' +
      '<span class="xs" style="letter-spacing:1.4px;font-weight:700;opacity:.85">DÉFIS · MATCHS LIBRES FFT</span><span class="disp" style="font-size:34px;line-height:1">CLOC\'ARENA<br>Versus</span>' +
      '<span class="small" style="opacity:.9">Défie un joueur de ta catégorie et grimpe au classement de la saison.</span>' +
      (circuitEnPrep('versus') ? '<span><span class="badge" style="background:#e9a37f;color:#12304a">En préparation</span></span>' : '<span><span class="badge" style="background:#e9a37f;color:#12304a">En cours</span></span>') + '<span class="small" style="font-weight:700">Découvrir →</span></a>' +
    '<p style="text-align:center;margin:4px 0 0"><a href="#/arena/regles/tweener" class="small mut" style="text-decoration:underline;text-underline-offset:3px">ⓘ Règles des circuits</a></p></main>';
}
// CLOC'ARENA Versus : circuit des défis (matchs libres FFT). En préparation : page d'info seulement, aucun défi possible.
var VERSUS_FOND = 'linear-gradient(135deg,#0f3d2e,#2f7a4f)';
// Masters et Versus : « en préparation » tant que la case est cochée dans la gestion (l'équipe du club voit déjà la vraie page pour tester)
function circuitEnPrep(c) { var v = S.reglages && S.reglages.arena_circuits; return !v || !v[c] || v[c].preparation !== false; }
function circuitVisible(c) { return !circuitEnPrep(c) || (S.user && S.isStaff && !S.apercu); }
function pageCircuit(c, nom, fond, kicker) {
  var now = new Date();
  var seances = [];
  setTimeout(function () {
    var box = $('circ-cl'); if (!box) return;
    if (!S.user) { box.innerHTML = '<span class="mut small">Connecte-toi pour voir le classement.</span>'; return; }
    q(sb.rpc('arena_classement_circuit', { p_circuit: c })).then(function (l) {
      if (!$('circ-cl')) return;
      $('circ-cl').innerHTML = (l || []).length ? '<div class="stack" style="gap:0">' + l.slice(0, 50).map(function (x, i) {
        return '<div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-top:' + (i ? '1px solid var(--line)' : '0') + '"><b style="width:28px;text-align:right">' + (i + 1) + '</b><span style="flex:1">' + esc(x.joueur) + (x.niveau ? ' <span class="mut xs">· ' + esc(x.niveau) + '</span>' : '') + '</span><span class="mut xs">' + x.matchs + ' match' + (x.matchs > 1 ? 's' : '') + '</span><b>' + (+x.points) + ' pts</b></div>';
      }).join('') + '</div>' : '<span class="mut small">Le classement apparaîtra après les premiers matchs.</span>';
    }).catch(function () { if ($('circ-cl')) $('circ-cl').innerHTML = '<span class="mut small">Classement indisponible pour le moment.</span>'; });
  });
  return '<div class="darkhead" style="background:' + fond + '"><div class="wrap">' + backLink('#/arena', 'CLOC\'ARENA', true) + '<div class="kicker" style="margin-top:8px">' + kicker + '</div><h1>CLOC\'ARENA ' + nom + '</h1></div></div><main>' +
    (circuitEnPrep(c) ? '<div class="alert" style="background:var(--sun);color:#12304a"><span><b>Aperçu équipe</b> · Le circuit est encore « en préparation » : les adhérents voient la page d\'info. Décoche la case dans la gestion pour l\'ouvrir.</span></div>' : '') +
    '<section class="card stack" style="gap:6px"><span class="eyebrow">Le circuit</span><span class="small">Pour les adultes et les jeunes compétiteurs du club. Chaque match saisi par la direction sportive rapporte des points ; les matchs CLOC\'ARENA Versus des adultes compteront aussi ici.</span></section>' +
    '<section class="card stack" style="gap:8px"><span class="eyebrow">Classement de la saison</span><div id="circ-cl"><div class="skel"></div></div></section></main>';
}
// Icône « Défier » : deux raquettes croisées avec un petit VS
function icDefi(t) { t = t || 30; return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><ellipse cx="10" cy="10" rx="5.5" ry="6.5" transform="rotate(-45 10 10)"/><path d="M14 14l9 9"/><ellipse cx="22" cy="10" rx="5.5" ry="6.5" transform="rotate(45 22 10)"/><path d="M18 14l-9 9"/></g><rect x="10" y="18.5" width="12" height="8" rx="3" fill="var(--ac)"/><text x="16" y="24.6" text-anchor="middle" font-size="6.5" font-weight="800" fill="#fff" font-family="Arial,sans-serif">VS</text></svg>'; }
// Mes choix CLOC'ARENA (participer, prêt à jouer) pour chaque profil du compte
function choixArena(pid, champs, apres) {
  if (S.apercu) return toast('Aperçu : rien n\'est enregistré');
  q(sb.from('arena_choix').upsert(Object.assign({ personne_id: pid, maj_le: new Date().toISOString() }, champs))).then(function () { toast('C\'est noté'); if (apres) apres(); }).catch(function () { toast('Enregistrement impossible'); });
}
// Tournoi final Masters (top 4 du Classement ATP, demi-finales 1-4 et 2-3, finale)
function saisonCourante(d) { d = d || new Date(); var y = d.getFullYear(); return d.getMonth() >= 7 ? y + '-' + (y + 1) : (y - 1) + '-' + y; }
function afficherFinaleMasters() {
  var sa = saisonCourante();
  Promise.all([q(sb.from('masters_finale').select('*').eq('saison', sa).maybeSingle()), q(sb.rpc('masters_finale_noms', { s: sa })).catch(function () { return []; })]).then(function (r) {
    var f = r[0], N = {}, el = $('ms-finale'); (r[1] || []).forEach(function (x) { N[x.personne_id] = x.joueur; });
    if (!el || !f || !f.publie) return;
    var nom = function (id) { return id ? esc(N[id] || '?') : '<span class="mut">à venir</span>'; };
    var ligne = function (a, b, g, sc, t) {
      var j = function (id) { return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;' + (g && g === id ? 'font-weight:800' : g ? 'opacity:.55' : '') + '"><span>' + (g && g === id ? '🏅 ' : '') + nom(id) + '</span></div>'; };
      return '<div class="stack" style="gap:0;border:1px solid var(--line);border-radius:12px;padding:6px 12px"><span class="mut xs">' + t + (sc ? ' · ' + esc(sc) : '') + '</span>' + j(a) + '<div style="border-top:1px solid var(--line)"></div>' + j(b) + '</div>';
    };
    el.innerHTML = '<span class="eyebrow">Tournoi final ' + esc(f.saison) + '</span>' +
      '<span class="small">Top 4 du Classement ATP · demi-finales puis finale' + (f.format ? ' · ' + esc(f.format) : ' · 1 set') + (f.date_finale ? ' · <b>' + esc(new Date(f.date_finale + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })) + '</b>' : '') + '</span>' +
      (f.f_gagnant ? '<div class="card" style="display:flex;gap:10px;align-items:center;background:linear-gradient(135deg,#102f4a,#2f5b7d);color:#fff;margin:4px 0"><span style="font-size:28px">🏆</span><span class="stack" style="gap:2px"><span class="xs" style="opacity:.85">CHAMPION CLOC\'ARENA MASTERS</span><b style="font-size:18px">' + nom(f.f_gagnant) + '</b></span></div>' : '') +
      '<div class="grid2" style="gap:8px">' + ligne(f.s1_a, f.s1_b, f.s1_gagnant, f.s1_score, 'Demi-finale 1 (1er – 4e)') + ligne(f.s2_a, f.s2_b, f.s2_gagnant, f.s2_score, 'Demi-finale 2 (2e – 3e)') + '</div>' +
      ligne(f.s1_gagnant, f.s2_gagnant, f.f_gagnant, f.f_score, 'Finale') +
      (f.lot ? '<span class="small">🎁 ' + esc(f.lot) + '</span>' : '');
    el.style.display = '';
  }).catch(function () { });
}
function pageMastersOuvert() {
  setTimeout(function () {
    var box = $('ms-cl'); if (!box) return;
    afficherFinaleMasters();
    Array.prototype.forEach.call(document.querySelectorAll('[data-msvue]'), function (b) { b.onclick = function () {
      S.msVue = b.dataset.msvue;
      Array.prototype.forEach.call(document.querySelectorAll('[data-msvue]'), function (x) { x.classList.toggle('on', x === b); });
      Array.prototype.forEach.call(document.querySelectorAll('[data-msbloc]'), function (x) { x.classList.toggle('on', x.dataset.msbloc === S.msVue); });
    }; });
    if (!S.user) { box.innerHTML = '<span class="mut small">Connecte-toi pour voir le classement.</span>'; return; }
    var mesIds = (S.pers || []).map(function (p) { return p.id; });
    Promise.all([q(sb.rpc('masters_classement')), q(sb.from('arena_choix').select('personne_id, masters, masters_retrait_le').in('personne_id', mesIds.length ? mesIds : ['00000000-0000-0000-0000-000000000000'])).catch(function () { return []; })]).then(function (r) {
      if (!$('ms-cl')) return;
      var L = r[0] || [], C = r[1] || [];
      var moi = L.filter(function (x) { return mesIds.indexOf(x.personne_id) >= 0; });
      var portee = {}; moi.forEach(function (x) { portee[x.personne_id] = [Math.max(1, x.rang - (x.bonus ? 8 : 5)), x.rang - 1]; });
      var peutDefier = function (x) { return moi.some(function (m) { var p = portee[m.personne_id]; return x.rang >= p[0] && x.rang <= p[1]; }); };
      $('ms-cl').innerHTML = (moi.length ? moi.map(function (m) { return '<div class="small" style="margin-bottom:8px">' + esc(m.joueur) + ' : <b>' + m.rang + (m.rang === 1 ? 'er' : 'e') + '</b>' + (m.rang > 1 ? ' · tu peux défier du n°' + portee[m.personne_id][0] + ' au n°' + (m.rang - 1) + (m.bonus ? ' ✨ bonus' : '') : '') + '</div>'; }).join('') : '') +
        '<div class="stack" style="gap:0">' + L.map(function (x) {
          var mine = mesIds.indexOf(x.personne_id) >= 0, ok = !mine && peutDefier(x);
          return '<div style="display:flex;gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--line)' + (mine ? ';background:rgba(223,245,0,.18)' : '') + '"><b style="width:30px;text-align:right">' + x.rang + '</b><span style="flex:1;min-width:0">' + esc(x.joueur) + (x.bonus ? ' ✨' : '') + ' <span class="mut xs">' + esc(x.classement_fft || '') + '</span></span>' +
            (ok ? '<button class="btn sm line" data-defi="' + esc(x.personne_id) + '" data-nom="' + esc(x.joueur) + '" aria-label="Défier ' + esc(x.joueur) + '" style="padding:2px 8px;color:var(--navy)">' + icDefi(28) + '</button>' : '') + '</div>';
        }).join('') + '</div>';
      Array.prototype.forEach.call(document.querySelectorAll('[data-defi]'), function (b) { b.onclick = function () { modale('<div class="stack" style="gap:10px"><div style="display:flex;gap:10px;align-items:center;color:var(--navy)">' + icDefi(40) + '<b style="font-size:18px">Défier ' + esc(b.dataset.nom) + '</b></div><p class="small" style="margin:0">Les défis se lanceront directement dans l\'appli très bientôt (créneaux, terrain, score).</p><p class="small" style="margin:0">En attendant : mettez-vous d\'accord, jouez le match au club, puis donnez le score à la direction sportive. Si tu gagnes, tu prends sa place.</p><button class="btn" id="df-ok">J\'ai compris</button></div>', function () { $('df-ok').onclick = fermerModale; }, true); }; });
      // Participation : un bouton par profil du compte concerné par Masters
      var dedans = moi.map(function (m) { return m.personne_id; }), dehors = C.filter(function (c) { return c.masters === false; }).map(function (c) { return c.personne_id; });
      var enAttente = C.filter(function (c) { return c.masters_retrait_le && c.masters !== false; }).map(function (c) { return c.personne_id; });
      var lignes = (S.pers || []).filter(function (p) { return dedans.indexOf(p.id) >= 0 || dehors.indexOf(p.id) >= 0; }).map(function (p) {
        if (enAttente.indexOf(p.id) >= 0) return '<div class="small" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span>⏳ ' + esc(p.prenom) + ' : demande de retrait envoyée, en attente de validation du club.</span><button class="btn sm line" data-msann="' + esc(p.id) + '">Annuler ma demande</button></div>';
        var out = dehors.indexOf(p.id) >= 0;
        return '<label class="c" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-msopt="' + esc(p.id) + '"' + (out ? ' checked' : '') + '> ' + esc(p.prenom) + ' : je ne souhaite pas participer à CLOC\'ARENA Masters</label>';
      }).join('');
      if ($('ms-part')) { $('ms-part').innerHTML = lignes ? '<span class="eyebrow">Ma participation</span>' + lignes + '<span class="mut xs">Tout le monde est inclus au départ. Une demande de retrait est validée par le club ; tu peux revenir quand tu veux, ta place est gardée.</span>' : ''; $('ms-part').style.display = lignes ? '' : 'none'; }
      Array.prototype.forEach.call(document.querySelectorAll('[data-msopt]'), function (i) { i.onchange = function () {
        if (!i.checked) return choixArena(i.dataset.msopt, { masters: true }, function () { render(); }); // revenir : tout de suite
        i.checked = false;
        var p = (S.pers || []).filter(function (x) { return x.id === i.dataset.msopt; })[0] || {};
        modale('<div class="stack" style="gap:10px"><b style="font-size:18px">Es-tu sûr ?</b><p class="small" style="margin:0">' + esc(p.prenom || '') + ' ne participera plus à CLOC\'ARENA Masters : plus de défis ni de classement. Ta demande sera validée par le club.</p><button class="btn" id="msr-ok">Oui, envoyer ma demande</button><button class="btn line" id="msr-non">Non, je reste</button></div>', function () {
          $('msr-non').onclick = fermerModale;
          $('msr-ok').onclick = function () { fermerModale(); if (S.apercu) return toast('Aperçu : rien n\'est enregistré'); q(sb.from('arena_choix').upsert({ personne_id: i.dataset.msopt, masters: false, maj_le: new Date().toISOString() })).then(function () { toast('Demande envoyée au club'); render(); }).catch(function () { toast('Enregistrement impossible'); }); };
        }, true);
      }; });
      Array.prototype.forEach.call(document.querySelectorAll('[data-msann]'), function (b) { b.onclick = function () { b.disabled = true; q(sb.rpc('masters_retrait_annuler', { p: b.dataset.msann })).then(function () { toast('Demande annulée : tu restes dans Masters'); render(); }).catch(function () { b.disabled = false; toast('Action impossible'); }); }; });
      // Rush Points et quêtes
      if ($('ms-rush')) Promise.all([q(sb.rpc('masters_rush')), q(sb.from('masters_quetes').select('titre, description, periode, critere, objectif, points').eq('actif', true).order('ordre')).catch(function () { return []; })]).then(function (rr) {
        var R = rr[0] || [], Q = rr[1] || [], PER = { jour: 'chaque jour', semaine: 'chaque semaine', mois: 'chaque mois', saison: 'une fois dans la saison' };
        if (!$('ms-rush')) return;
        $('ms-rush').innerHTML = '<div class="stack" style="gap:0">' + R.slice(0, 50).map(function (x, k) {
          var mine = mesIds.indexOf(x.personne_id) >= 0;
          return '<div style="display:flex;gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--line)' + (mine ? ';background:rgba(223,245,0,.18)' : '') + '"><b style="width:30px;text-align:right">' + (k + 1) + '</b><span style="flex:1;min-width:0">' + esc(x.joueur) + (x.serie >= 2 ? ' <span class="mut xs">🔥' + x.serie + '</span>' : '') + '</span><span class="mut xs">' + x.victoires + 'V · ' + x.matchs + 'M</span><b>' + (+x.points) + ' pts</b></div>';
        }).join('') + '</div>';
        if ($('ms-quetes')) { $('ms-quetes').innerHTML = Q.length ? '<span class="eyebrow">Quêtes</span>' + Q.map(function (x) { return '<div class="small" style="display:flex;gap:8px;padding:5px 0;border-top:1px solid var(--line)"><span style="flex:1">🎯 <b>' + esc(x.titre) + '</b> <span class="mut xs">· ' + (PER[x.periode] || '') + '</span>' + (x.description ? '<br><span class="mut xs">' + esc(x.description) + '</span>' : '') + '</span><b>+' + (+x.points) + '</b></div>'; }).join('') : ''; $('ms-quetes').style.display = Q.length ? '' : 'none'; }
      }).catch(function () { if ($('ms-rush')) $('ms-rush').innerHTML = '<span class="mut small">Rush Points indisponibles pour le moment.</span>'; });
    }).catch(function () { if ($('ms-cl')) $('ms-cl').innerHTML = '<span class="mut small">Classement indisponible pour le moment.</span>'; });
  });
  return '<div class="darkhead" style="background:linear-gradient(135deg,#102f4a,#2f5b7d)"><div class="wrap">' + backLink('#/arena', 'CLOC\'ARENA', true) + '<div class="kicker" style="margin-top:8px">ADULTES ET JEUNES COMPÉTITEURS</div><h1>CLOC\'ARENA Masters</h1>' + lienRegles('masters') + '</div></div><main>' +
    (circuitEnPrep('masters') ? '<div class="alert" style="background:var(--sun);color:#12304a"><span><b>Aperçu équipe</b> · Masters est encore « en préparation » : les adhérents voient la page d\'info. Décoche la case dans la gestion pour l\'ouvrir.</span></div>' : '') +
    '<section class="card stack" style="gap:6px"><span class="eyebrow">Le principe</span><span class="small">🎾 Chaque joueur apporte ses balles. Deux classements : le <b>Classement ATP</b> et les <b>Rush Points</b>. Tu peux défier les joueurs jusqu\'à <b>5 places au-dessus</b> de toi (' + icDefi(18) + '). Si tu gagnes, <b>tu prends sa place</b> et les joueurs entre vous reculent d\'une place. Si tu gagnes un défi reçu, tu montes d\'une place et tu gagnes le <b>bonus ✨</b> : ton prochain défi peut viser jusqu\'à 8 places au-dessus.</span></section>' +
    '<section class="card stack" style="gap:8px;display:none" id="ms-part"></section>' +
    '<div class="seg ms-seg">' + [['atp', 'Classement ATP'], ['rush', 'Rush Points']].map(function (t) { return '<button data-msvue="' + t[0] + '" class="' + ((S.msVue || 'atp') === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div class="ms-duo"><section class="card stack' + ((S.msVue || 'atp') === 'atp' ? ' on' : '') + '" style="gap:8px" data-msbloc="atp"><span class="eyebrow">Classement ATP</span><div id="ms-cl"><div class="skel"></div></div></section>' +
    '<section class="card stack' + (S.msVue === 'rush' ? ' on' : '') + '" style="gap:8px" data-msbloc="rush"><span class="eyebrow">Rush Points</span><div id="ms-rush"><div class="skel"></div></div></section></div>' +
    '<section class="card stack" style="gap:8px;display:none" id="ms-quetes"></section>' +
    '<section class="card stack" style="gap:8px;display:none" id="ms-finale"></section></main>';
}
function pageVersusOuvert() {
  setTimeout(function () {
    if (!$('vs-l')) return;
    if (!S.user) { $('vs-l').innerHTML = '<span class="mut small">Connecte-toi pour voir les joueurs.</span>'; return; }
    q(sb.rpc('versus_joueurs')).then(function (L) {
      if (!$('vs-l')) return; L = L || [];
      var mesIds = (S.pers || []).map(function (p) { return p.id; }), moi = L.filter(function (x) { return mesIds.indexOf(x.personne_id) >= 0; });
      var adulte = function (x) { return /^Adultes/.test(x.niveau || ''); };
      var visibles = !moi.length ? L.filter(function (x) { return x.participe; }) : L.filter(function (x) {
        return x.participe && mesIds.indexOf(x.personne_id) < 0 && moi.some(function (m) { return m.categorie === x.categorie && !(m.moins13 && adulte(x)) && !(x.moins13 && adulte(m)); });
      });
      var cats = ['Orange', 'Vert', 'Jaune + Adultes'].filter(function (c) { return visibles.some(function (x) { return x.categorie === c; }); });
      $('vs-l').innerHTML = cats.length ? cats.map(function (c) {
        return '<div class="small" style="font-weight:700;margin-top:6px">' + c + '</div>' + visibles.filter(function (x) { return x.categorie === c; }).sort(function (a, b) { return (b.pret ? 1 : 0) - (a.pret ? 1 : 0); }).map(function (x) {
          return '<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--line)"><span style="width:12px;color:#1f9d55">' + (x.pret ? '●' : '') + '</span><span style="flex:1">' + esc(x.joueur) + '</span><span class="mut xs">' + esc(x.classement_fft || '') + '</span></div>';
        }).join('');
      }).join('') : '<span class="mut small">Personne pour l\'instant.</span>';
      if ($('vs-moi')) {
        $('vs-moi').hidden = !moi.length;
        $('vs-moi').innerHTML = '<span class="eyebrow">Mes choix</span>' + moi.map(function (m) {
          return '<div class="stack" style="gap:6px;padding:6px 0;border-top:1px solid var(--line)"><b class="small">' + esc(m.joueur) + ' · ' + esc(m.categorie) + '</b>' +
            '<label class="c"><input type="checkbox" data-vspret="' + esc(m.personne_id) + '"' + (m.pret ? ' checked' : '') + (m.participe ? '' : ' disabled') + '> <span style="color:#1f9d55">●</span> Prêt à jouer : je cherche un match</label>' +
            '<label class="c"><input type="checkbox" data-vsout="' + esc(m.personne_id) + '"' + (m.participe ? '' : ' checked') + '> Je ne souhaite pas participer à Versus (je ne reçois pas de défi)</label></div>';
        }).join('');
        Array.prototype.forEach.call(document.querySelectorAll('[data-vspret]'), function (i) { i.onchange = function () { choixArena(i.dataset.vspret, { versus_pret: i.checked }, function () { render(); }); }; });
        Array.prototype.forEach.call(document.querySelectorAll('[data-vsout]'), function (i) { i.onchange = function () { choixArena(i.dataset.vsout, i.checked ? { versus: false, versus_pret: false } : { versus: true }, function () { render(); }); }; });
      }
    }).catch(function () { if ($('vs-l')) $('vs-l').innerHTML = '<span class="mut small">Liste indisponible pour le moment.</span>'; });
  });
  var V = (S.reglages && S.reglages.versus_reglages) || {}, F = V.formats || { Orange: ['F5', 'F6'], Vert: ['F5', 'F6', 'F7'], 'Jaune + Adultes': ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'] }, D = V.durees || { F1: '2h', F2: '2h', F3: '1h30', F4: '1h30', F5: '1h', F6: '1h30', F7: '1h30' };
  var tv = V.tweener_v || 10, td = V.tweener_d || 4;
  return '<div class="darkhead" style="background:' + VERSUS_FOND + '"><div class="wrap">' + backLink('#/arena', 'CLOC\'ARENA', true) + '<div class="kicker" style="margin-top:8px">DÉFIS · MATCHS LIBRES FFT</div><h1>CLOC\'ARENA Versus</h1>' + lienRegles('versus') + '</div></div><main>' +
    (circuitEnPrep('versus') ? '<div class="alert" style="background:var(--sun);color:#12304a"><span><b>Aperçu équipe</b> · Versus est encore « en préparation » : les adhérents voient la page d\'info. Décoche la case dans la gestion pour l\'ouvrir.</span></div>' : '') +
    '<section class="card stack" style="gap:8px"><b>Le principe</b><span class="small">Tu défies un joueur de ta catégorie, vous choisissez ensemble le créneau et le format, et vous jouez un vrai match libre FFT au club. Le club le saisit dans ADOC : il compte pour ton palmarès FFT.</span>' +
    '<span class="small">Pas de classement Versus : chaque match validé rapporte des points dans ton classement CLOC\'ARENA. Tweener : <b>' + tv + ' pts</b> la victoire, <b>' + td + ' pts</b> la défaite' + (V.masters_v ? ' · Masters : <b>' + V.masters_v + ' pts</b> la victoire, <b>' + (V.masters_d || 0) + ' pts</b> la défaite' : '') + '.</span></section>' +
    '<section class="card stack" style="gap:8px"><span class="eyebrow">Catégories et formats</span>' + Object.keys(F).map(function (c) { return '<div class="small"><b>' + esc(c) + '</b> · ' + (F[c] || []).map(function (f) { return esc(f) + (D[f] ? ' (' + esc(D[f]) + ')' : ''); }).join(', ') + '</div>'; }).join('') +
    '<span class="mut xs">Galaxie Orange, Galaxie Vert, balle jaune et adultes de NC à 30/1. Un jeune de moins de 13 ans ne joue que contre des jeunes.</span></section>' +
    '<section class="card stack" style="gap:8px" id="vs-moi" hidden></section>' +
    '<section class="card stack" style="gap:8px"><span class="eyebrow">Les joueurs de ta catégorie</span><div id="vs-l"><div class="skel"></div></div><span class="mut xs"><span style="color:#1f9d55">●</span> prêt à jouer · Lancer un défi, choisir le créneau et le terrain, déclarer le score : bientôt dans l\'appli.</span></section></main>';
}
function pageVersus() {
  if (circuitVisible('versus')) return pageVersusOuvert();
  return '<div class="darkhead" style="background:' + VERSUS_FOND + '"><div class="wrap">' + backLink('#/arena', 'CLOC\'ARENA', true) + '<div class="kicker" style="margin-top:8px">DÉFIS · MATCHS LIBRES FFT</div><h1>CLOC\'ARENA Versus</h1>' + lienRegles('versus') + '</div></div><main>' +
    '<section class="card stack" style="gap:10px"><span class="badge" style="background:var(--sun);color:#12304a;align-self:flex-start">En préparation</span><b>Le circuit des défis arrive bientôt</b>' +
    '<span class="mut small">Tu défies un joueur de ta catégorie, vous choisissez ensemble le créneau et le format, et vous jouez votre match au club. Chaque match compte pour le classement Versus de la saison et, selon les conditions, comme match libre pour ton classement FFT.</span></section>' +
    '<section class="card stack" style="gap:8px"><span class="eyebrow">Pour qui ?</span>' +
    '<span class="small">Les joueurs qui ont accès aux matchs libres FFT : Galaxie Orange, Galaxie Vert, balle jaune et adultes de NC à 30/1.</span>' +
    '<span class="mut small">Les infos seront publiées ici et dans les actus du club.</span></section></main>';
}
function pageMasters() {
  if (circuitVisible('masters')) return pageMastersOuvert();
  return '<div class="darkhead" style="background:linear-gradient(135deg,#102f4a,#2f5b7d)"><div class="wrap">' + backLink('#/arena', 'CLOC\'ARENA', true) + '<div class="kicker" style="margin-top:8px">ADULTES ET JEUNES COMPÉTITEURS</div><h1>CLOC\'ARENA Masters</h1>' + lienRegles('masters') + '</div></div><main>' +
    '<section class="card stack" style="gap:10px"><span class="badge" style="background:var(--sun);color:#12304a;align-self:flex-start">En préparation</span><b>Le circuit des adultes arrive bientôt</b>' +
    '<span class="mut small">Matchs entre adhérents adultes, défis et classement de la saison, sur le même principe que CLOC\'ARENA Tweener pour les jeunes. Les infos seront publiées ici et dans les actus du club.</span></section></main>';
}
function pageArena() {
  chargerChallenge();
  var tabs = [['classement', 'Classement'], ['programme', 'Programme'], ['resultats', 'Résultats']];
  if (S.arenaTab === 'challenge') S.arenaTab = 'classement';
  var h = '<div class="darkhead"><div class="wrap">' + backLink('#/arena', 'CLOC\'ARENA', true) + '<div class="kicker" style="margin-top:8px">JEUNES · SAISON 2026-2027</div><h1>CLOC\'ARENA Tweener</h1>' + lienRegles('tweener') +
    '<div class="seg" style="margin-top:14px">' + tabs.map(function (t) {
      return '<button data-atab="' + t[0] + '" class="' + (S.arenaTab === t[0] ? 'on' : '') + '">' + t[1] + '</button>';
    }).join('') + '</div></div></div><main>' + carteChallenge() + '<div id="arena-main" style="display:contents"><div class="skel"></div></div></main>';
  setTimeout(function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-atab]'), function (b) { b.onclick = function () { S.arenaTab = b.dataset.atab; render(); }; });
    if (S.arenaTab === 'classement') arenaClassement();
    else if (S.arenaTab === 'programme') arenaProgramme();
    else arenaResultats();
  });
  return h;
}
// ---------- Challenge Week (animation temporaire du Tweener : défis, records et points par paliers) ----------
// Données : rpc challenge_public (Challenge Week en ligne, noms « Prénom N. »). Calculs : challenge-moteur.js.
function chargerChallenge(force) {
  if (!window.ChallengeMoteur || !S.user || !estAdherent()) return;
  if (S.challengeEtat === 'charge' || (S.challengeEtat === 'ok' && !force)) return;
  S.challengeEtat = 'charge';
  q(sb.rpc('challenge_public')).then(function (d) {
    var avant = !!S.challenge;
    S.challenge = d && d.id ? d : null; S.challengeEtat = 'ok';
    if (/#\/arena\/challenge/.test(location.hash)) arenaChallenge();
    else if (/#\/arena\/tweener/.test(location.hash) && avant !== !!S.challenge) render();
  }).catch(function () { S.challengeEtat = 'ok'; });
}
function arenaChallenge() {
  var box = $('arena-main'), C = S.challenge, M = window.ChallengeMoteur;
  if (!box) return;
  if (!C || !M) { box.innerHTML = '<section class="card empty">Pas de challenge en cours.</section>'; return; }
  var R = M.calcul(C.defis, C.essais), J = C.joueurs || {};
  var nomJ = function (pid) { return (J[pid] || {}).nom || '?'; };
  var nivs = M.ordreNiveaux([].concat.apply([], (C.seances || []).map(function (s) { return s.niveaux || []; })).concat(Object.keys(R.classement)).filter(function (n, i, l) { return l.indexOf(n) === i; }));
  var mes = S.pers.map(function (p) { return p.id; });
  if (nivs.indexOf(S.challengeNiv) < 0) { var m = S.pers.filter(function (p) { return nivs.indexOf(p.niveau_arena) >= 0; })[0]; S.challengeNiv = m ? m.niveau_arena : nivs[0]; }
  var n = S.challengeNiv, cl = R.classement[n] || [];
  var seanceN = (C.seances || []).filter(function (s) { return (s.niveaux || []).indexOf(n) >= 0; })[0];
  var h = '<section class="card stack" style="gap:6px">' + (C.en_ligne ? '' : '<span class="badge" style="background:var(--sun);color:#12304a;align-self:flex-start">Aperçu direction : pas encore visible des familles</span>') +
    '<span class="small">Des défis en équipe pendant les rassemblements. Tentatives illimitées : seul le meilleur résultat compte, et il rapporte des points selon des paliers.</span>' +
    '<span class="xs mut">' + (C.seances || []).map(function (s) { return esc(new Date(s.jour + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })) + ' : ' + esc(M.ordreNiveaux(s.niveaux || []).join(', ')); }).join(' · ') + '</span></section>';
  h += '<div class="chips">' + nivs.map(function (x) { var st = NIV[x] && n === x ? ' style="background:' + NIV[x].bg + ';border-color:' + NIV[x].bg + ';color:' + NIV[x].fg + '"' : ''; return '<button class="chip ' + (n === x ? 'on' : '') + '" data-chniv="' + x + '"' + st + '>' + x + '</button>'; }).join('') + '</div>';
  if (!cl.length) h += '<section class="card empty">' + (seanceN ? 'Le challenge des ' + esc(n) + ' a lieu le ' + esc(new Date(seanceN.jour + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })) + '. Les records s\'afficheront ici en direct.' : 'Pas encore de résultat pour ce niveau.') + '</section>';
  else h += '<section class="card tight"><div class="rk h" style="grid-template-columns:34px minmax(0,1fr) 54px 54px"><span>#</span><span>Joueur</span><span class="n">Défis</span><span class="n">Points</span></div>' + cl.map(function (x) {
      var me = mes.indexOf(x.pid) >= 0;
      return '<div class="rk' + (me ? ' me' : '') + '"><span>' + (x.rang === 1 ? '🥇' : x.rang === 2 ? '🥈' : x.rang === 3 ? '🥉' : x.rang) + '</span><span>' + balleArena(n) + esc(nomJ(x.pid)) + (me ? ' <span class="xs" style="color:#6f43a0">· ' + (S.compte && S.compte.personne_id === x.pid ? 'toi' : 'ta famille') + '</span>' : '') + '</span><span class="n mut">' + x.defis + '</span><span class="n"><b>' + x.points + '</b></span></div>';
    }).join('') + '</section>';
  h += '<span class="eyebrow" style="margin:6px 2px 0">Records des défis · ' + esc(n) + '</span>';
  (C.defis || []).forEach(function (d) {
    var l = ((R.records[d.k] || {})[n] || []).slice(0, 5), pal = M.seuils(d, n);
    h += '<section class="card stack" style="gap:8px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>' + esc(d.nom) + '</b><span class="xs mut">' + (d.mode === 'duo' ? 'en binôme' : d.mode === 'sparring' ? 'individuel, avec un sparring' : d.mode === 'equipe' ? 'à deux' : 'en solo') + '</span></div>' +
      (l.length ? l.map(function (r) { var me = r.joueurs.some(function (p) { return mes.indexOf(p) >= 0; }); return '<div class="small" style="display:flex;gap:8px;align-items:center' + (me ? ';font-weight:700' : '') + '"><span style="width:24px">' + (r.rang === 1 ? '🥇' : r.rang === 2 ? '🥈' : r.rang === 3 ? '🥉' : r.rang) + '</span><span style="flex:1">' + r.joueurs.map(function (p) { return esc(nomJ(p)); }).join(' / ') + '</span><b>' + esc(M.fmt(d, r.resultat)) + '</b></div>'; }).join('') : '<span class="mut small">Pas encore de record.</span>') +
      '<details><summary class="xs mut" style="cursor:pointer">La règle et les paliers</summary><div class="xs" style="margin-top:6px">' + esc(d.consigne || '') + (d.consignes && d.consignes[n] ? ' <b>' + esc(n) + ' : ' + esc(d.consignes[n]) + '</b>' : '') + '</div>' +
      (pal.length ? '<div class="xs mut" style="margin-top:4px">' + pal.map(function (x) { return (M.chrono(d) ? '≤ ' + M.fmt(d, x[0]) : x[0] + ' et +') + ' : ' + x[1] + ' pt' + (x[1] > 1 ? 's' : ''); }).join(' · ') + '</div>' : '') + '</details></section>';
  });
  h += '<p class="mut xs" style="text-align:center;margin:0 0 6px">Classement par niveau : la somme des points du meilleur résultat de chaque défi. Mis à jour en direct pendant les séances.</p>';
  box.innerHTML = h;
  Array.prototype.forEach.call(box.querySelectorAll('[data-chniv]'), function (b) { b.onclick = function () { S.challengeNiv = b.dataset.chniv; arenaChallenge(); }; });
  clearTimeout(S.challengeTimer);
  S.challengeTimer = setTimeout(function () { if (/#\/arena\/challenge/.test(location.hash) && !document.hidden) chargerChallenge(true); }, 30000);
}
// La case violette du Tweener, au-dessus du classement (le menu Classement / Programme / Résultats ne change pas)
function carteChallenge() {
  var C = S.challenge; if (!C) return '';
  var n = (C.essais || []).length;
  return '<a href="#/arena/challenge" class="card stack" style="gap:6px;text-decoration:none;color:#fff;background:linear-gradient(135deg,#5b3a86,#7c3ce6);border:0">' +
    '<span class="eyebrow" style="color:#e6d6ff">Animation de la semaine' + (C.en_ligne ? '' : ' · aperçu direction') + '</span>' +
    '<span style="display:flex;justify-content:space-between;align-items:center;gap:10px"><b style="font-size:20px">🏆 ' + esc(C.titre) + '</b><span style="font-size:22px">›</span></span>' +
    '<span class="small" style="color:#efe6fb">Défis en équipe, records et points en direct' + (n ? ' · ' + n + ' tentative' + (n > 1 ? 's' : '') + ' saisie' + (n > 1 ? 's' : '') : '') + '</span></a>';
}
function pageChallengeWeek() {
  chargerChallenge();
  var C = S.challenge;
  setTimeout(function () { if ($('arena-main')) arenaChallenge(); });
  return '<div class="darkhead" style="background:linear-gradient(135deg,#5b3a86,#7c3ce6)"><div class="wrap">' + backLink('#/arena/tweener', 'CLOC\'ARENA Tweener', true) + '<div class="kicker" style="margin-top:8px">ANIMATION DE LA SEMAINE</div><h1>' + esc(C ? C.titre : 'Challenge Week') + '</h1></div></div><main id="arena-main"><div class="skel"></div></main>';
}
// ---------- Fiches « Comment ça marche ? » des trois circuits (#/arena/regles/tweener|masters|versus) ----------
var REGLES_CIRCUITS = {
  tweener: { nom: 'Tweener', fond: '', kicker: 'JEUNES · SAISON 2026-2027' },
  masters: { nom: 'Masters', fond: 'linear-gradient(135deg,#102f4a,#2f5b7d)', kicker: 'ADULTES ET JEUNES COMPÉTITEURS' },
  versus: { nom: 'Versus', fond: VERSUS_FOND, kicker: 'MATCHS LIBRES FFT' }
};
function lienRegles(c) { return '<a href="#/arena/regles/' + c + '" class="xs" style="display:inline-block;margin-top:8px;color:#c9d6e2;text-decoration:underline;text-underline-offset:3px">ⓘ Comment ça marche ?</a>'; }
function blocRegle(titre, corps) { return '<section class="card stack" style="gap:6px"><span class="eyebrow">' + titre + '</span>' + corps + '</section>'; }
function listeRegle(l) { return '<ul class="small" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px">' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }
function pReg(t) { return '<span class="small">' + t + '</span>'; }
function contenuRegles(c) {
  if (c === 'tweener') {
    var F = (S.formats && S.formats.length) ? S.formats : [
      { libelle: 'Flash match', description: 'Format personnalisable', points_victoire: 2, points_defaite: 1 },
      { libelle: 'Tie-break', description: '1 tie-break à 7', points_victoire: 2, points_defaite: 1 },
      { libelle: 'Super tie-break', description: '1 super tie-break à 10', points_victoire: 3, points_defaite: 1 },
      { libelle: 'Match court', description: '1 set complet', points_victoire: 6, points_defaite: 3 },
      { libelle: 'Match libre', description: '2 sets gagnants + super tie-break à 10 si 1-1', points_victoire: 10, points_defaite: 5 },
      { libelle: 'Double', description: 'Match en double', points_victoire: 4, points_defaite: 2 }];
    var V = (S.reglages && S.reglages.versus_reglages) || {};
    return blocRegle('C\'est quoi ?', pReg('Le circuit de la saison pour les jeunes non compétiteurs, du niveau Blanc au niveau Jaune. On joue, on progresse, on marque des points.')) +
      blocRegle('Quand ?', pReg('Des rassemblements le <b>lundi</b> et le <b>vendredi de 17h30 à 18h30</b>, et le <b>samedi de 14h30 à 16h</b>. Chaque séance concerne un ou plusieurs niveaux : le programme est dans l\'onglet Programme.')) +
      blocRegle('Comment participer ?', listeRegle([
        'Certaines séances sont <b>sur inscription</b>, avec un nombre de places limité. Tu peux être inscrit à une seule séance sur inscription à la fois.',
        'Pour les autres, indique <b>« Je participe »</b> pour que les coachs s\'organisent.'])) +
      blocRegle('Les points', listeRegle([
        'Participation à un rassemblement : <b>1 point</b>.',
        'Les points d\'un match dépendent du format joué ce jour-là :'
      ]) + '<div class="stack" style="gap:0">' + F.map(function (f, i) {
        return '<div class="small" style="display:flex;gap:8px;align-items:baseline;padding:6px 0;border-top:' + (i ? '1px solid var(--line)' : '0') + '"><span style="flex:1"><b>' + esc(f.libelle) + '</b>' + (f.description ? ' <span class="mut xs">· ' + esc(f.description) + '</span>' : '') + '</span><span style="white-space:nowrap">V <b>' + (+f.points_victoire) + '</b> · D <b>' + (+f.points_defaite) + '</b></span></div>';
      }).join('') + '</div>' + listeRegle([
        'Stage de vacances : <b>5 points</b> de bonus.',
        'Match CLOC\'ARENA Versus (Orange, Vert, ados sélectionnés) : victoire <b>' + (V.tweener_v || 10) + '</b>, défaite <b>' + (V.tweener_d || 4) + '</b>.',
        'Un joueur invité ne marque pas de points ; le joueur du club, lui, marque les siens.'])) +
      blocRegle('Les classements', pReg('Général, filles, garçons, et un par niveau. Les points d\'abord. À égalité de points : participations, puis victoires, puis matchs joués, puis niveau (le plus petit niveau passe devant).'));
  }
  if (c === 'masters') {
    return blocRegle('C\'est quoi ?', pReg('Le circuit des adultes et des ados compétiteurs, toute la saison, avec deux classements : le <b>Classement ATP</b> et les <b>Rush Points</b>.')) +
      blocRegle('Qui joue ?', pReg('Tous les adultes et ados compétiteurs sont inclus. Si tu ne veux pas participer, coche « Je ne souhaite pas participer » sur la page Masters et confirme : ta demande est validée par le club. Tu peux revenir quand tu veux.')) +
      blocRegle('Le Classement ATP', listeRegle([
        'Tu peux défier un joueur jusqu\'à <b>5 places au-dessus</b> de toi, avec le bouton Défier ' + icDefi(18) + ' dans le classement.',
        '<b>Tu gagnes ton défi</b> : tu prends la place du joueur défié, et tous ceux entre vous deux reculent d\'une place.',
        '<b>Tu gagnes un défi reçu</b> : tu montes d\'une place et tu gagnes le bonus <b>Portée +3</b> ✨ : ton prochain défi peut viser jusqu\'à 8 places au-dessus. Il ne sert qu\'une fois, n\'expire jamais, et tu le gardes tant que tu défies dans tes 5 places normales.',
        '<b>Tu perds ton défi</b> : tu gardes ta place. Tu ne peux redéfier le même joueur qu\'une fois par mois.'])) +
      blocRegle('Les Rush Points', listeRegle([
        'Victoire : <b>5 points</b>. Défaite : <b>3 points</b>.',
        'Séries de victoires d\'affilée : 3 victoires <b>+10</b>, 5 victoires <b>+25</b>, 10 victoires <b>+50</b>, 20 victoires <b>+100</b> (les bonus s\'additionnent). Une défaite remet la série à zéro.',
        'Défense du trône : un joueur du top 5 qui gagne un défi reçu marque <b>+5</b>.',
        'Exploit : battre un joueur classé au moins 5 places au-dessus de toi rapporte <b>+5</b>.',
        'Quêtes : premier match <b>+3</b> ; 5 adversaires différents <b>+10</b> ; Mission du mois (2 matchs dans le mois) <b>+5</b>, à refaire chaque mois. D\'autres quêtes (du jour, de la semaine…) peuvent être ajoutées par le club : elles s\'affichent sur la page Masters.',
        'En cas d\'égalité : les points, puis les victoires, puis les matchs joués, puis la meilleure place au Classement ATP.'])) +
      blocRegle('Lancer et jouer un défi', '<ol class="small" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px">' + [
        'Tu proposes jusqu\'à <b>5 créneaux</b> (date et plage horaire), au moins 48 h à l\'avance, et tu coches les formats que tu acceptes.',
        'Ton adversaire a <b>3 jours</b> pour choisir un créneau et un format, ou te renvoyer jusqu\'à 5 créneaux à lui. Sans réponse, le défi expire : personne ne gagne ni ne perd, et tu peux relancer.',
        'Le club réserve le terrain. Une discussion s\'ouvre avec ton adversaire et le club.',
        '🎾 Chaque joueur apporte ses balles.',
        'Après le match, un joueur poste le score et l\'autre le confirme. Sinon, le club valide. Tu reçois alors une notification « Ace ! » avec tes points, tes séries et tes quêtes réussies.'].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' +
        pReg('Tu peux avoir jusqu\'à <b>5 défis en cours</b> (lancés et reçus). Si le classement bouge et qu\'un défi pas encore accepté n\'est plus possible, il s\'annule et tu es prévenu.')) +
      blocRegle('Les formats', listeRegle([
        '<b>A · 1 h</b> : 1 set de 6 jeux avec avantage, tie-break à 6/6.',
        '<b>B · 1 h</b> : 2 sets de 4 jeux sans avantage, tie-break à 3/3, super tie-break à un set partout.',
        '<b>C · 2 h</b> : 2 sets gagnants de 6 jeux sans avantage, super tie-break à un set partout.'])) +
      blocRegle('Fin de saison', pReg('En <b>mai-juin</b>, le <b>top 4 du Classement ATP</b> se qualifie pour le tournoi final, le même jour : demi-finales (1er contre 4e, 2e contre 3e) puis finale, en <b>1 set</b>. Le vainqueur reçoit le titre <b>Champion CLOC\'ARENA Masters</b> sur sa fiche joueur, et un lot. La date est annoncée dans l\'appli.'));
  }
  return blocRegle('C\'est quoi ?', pReg('Des matchs libres officiels FFT entre joueurs du club. Ils sont enregistrés par le club dans ADOC et comptent pour ton palmarès FFT.')) +
    blocRegle('Qui peut jouer ?', listeRegle([
      'Orange contre Orange, Vert contre Vert.',
      'Les adultes de NC à 30/1, et les ados balle jaune sélectionnés par le club (à partir de 13 ans).',
      'Jusqu\'à 12 ans, les matchs peuvent être mixtes ; à partir de 13 ans, filles contre filles et garçons contre garçons.',
      'Tu ne vois dans ta liste que les adversaires que tu peux affronter. Pour ne pas recevoir de défi, coche « Je ne souhaite pas participer ».'])) +
    blocRegle('Comment ça marche ?', listeRegle([
      'Tu proposes des créneaux et des formats FFT, ton adversaire choisit.',
      'Le terrain : demande au club, ou réservation par les joueurs. Pour les Orange, les matchs se jouent sur un créneau encadré par un coach ou un jeune Next Gen.',
      '🎾 Chaque joueur apporte ses balles.',
      'Après le match, les deux joueurs confirment le score, puis le club l\'enregistre dans ADOC. Tu reçois une notification « Ace ! » avec le résultat.',
      'Un match par mois maximum contre le même adversaire.'])) +
    blocRegle('Ce que ça te rapporte', listeRegle([
      'Sur ton profil : matchs joués, victoires, défaites.',
      'Trois distinctions par catégorie : <b>Meilleur joueur Versus</b> (meilleur ratio, 5 matchs minimum), <b>Meilleur participant Versus</b> (le plus de matchs), <b>Meilleur joueur du mois</b> (le plus de victoires dans le mois). Le meilleur joueur du mois passe sur Instagram et Facebook.',
      'Si tu joues aussi le Masters : une victoire te fait monter de <b>3 places</b> au Classement ATP et rapporte 5 Rush Points ; une défaite te fait monter d\'<b>1 place</b> et rapporte 3 Rush Points.',
      'Si tu joues le Tweener : victoire <b>10 points</b>, défaite <b>4 points</b>.']));
}
function pageReglesArena(c) {
  if (!REGLES_CIRCUITS[c]) c = 'tweener';
  var R = REGLES_CIRCUITS[c];
  if (c === 'tweener' && !S.formats) { try { chargerFormats().then(function () { if (/#\/arena\/regles\/tweener/.test(location.hash)) render(); }).catch(function () { S.formats = []; }); } catch (e) { S.formats = []; } }
  setTimeout(function () { Array.prototype.forEach.call(document.querySelectorAll('[data-rgl]'), function (b) { b.onclick = function () { location.hash = '#/arena/regles/' + b.dataset.rgl; }; }); });
  return '<div class="darkhead"' + (R.fond ? ' style="background:' + R.fond + '"' : '') + '><div class="wrap">' + backLink('#/arena/' + c, 'CLOC\'ARENA ' + R.nom, true) +
    '<div class="kicker" style="margin-top:8px">COMMENT ÇA MARCHE ?</div><h1>CLOC\'ARENA ' + R.nom + '</h1>' +
    '<div class="seg" style="margin-top:14px">' + ['tweener', 'masters', 'versus'].map(function (k) { return '<button data-rgl="' + k + '" class="' + (k === c ? 'on' : '') + '">' + REGLES_CIRCUITS[k].nom + '</button>'; }).join('') + '</div></div></div><main>' +
    contenuRegles(c) + '</main>';
}
function chargerClassement() {
  if (S.classement) return Promise.resolve(S.classement);
  return q(sb.rpc('arena_classement')).then(function (d) { S.classement = d || []; return S.classement; });
}
function chargerEdition() { // sans réponse : on affiche le classement comme avant
  if (S.edition) return Promise.resolve(S.edition);
  return q(sb.rpc('arena_edition_etat')).then(function (d) { S.edition = d; return d; }).catch(function () { return null; });
}
function arenaClassement() {
  var box = $('arena-main');
  if (!estAdherent()) { box.innerHTML = carteReservee('Classement réservé aux adhérents du club'); return; }
  // Éditions terminées (29/12/2026) : le choix n'apparaît qu'une fois une édition clôturée
  Promise.all([chargerEdition(), S.arenaEd ? q(sb.rpc('arena_edition_classement', { p_id: S.arenaEd })) : chargerClassement()]).then(function (rr) {
    var ED = rr[0], all = rr[1] || [], passees = (ED && ED.passees) || [];
    var filtres = ['Général', 'Filles', 'Garçons'].concat(NIVEAUX);
    var f = S.arenaFiltre;
    var l = all.filter(function (c) { return f === 'Général' || (f === 'Filles' && c.sexe === 'F') || (f === 'Garçons' && c.sexe === 'M') || c.niveau === f; });
    var mes = S.pers.map(function (p) { return p.id; });
    var lien = function (c, inner) { return lienJoueur(c.personne_id, inner); };
    var h = (!passees.length ? '' : '<div class="chips">' + [{ id: '', libelle: 'Édition ' + ED.numero + ' · en cours' }].concat(passees).map(function (e) {
      return '<button class="chip ' + ((S.arenaEd || '') === e.id ? 'on' : '') + '" data-edition="' + e.id + '">' + esc(e.libelle) + '</button>';
    }).join('') + '</div>') + '<div class="chips">' + filtres.map(function (x) {
      var st = NIV[x] && f === x ? ' style="background:' + NIV[x].bg + ';border-color:' + NIV[x].bg + ';color:' + NIV[x].fg + '"' : '';
      return '<button class="chip ' + (f === x ? 'on' : '') + '" data-filtre="' + x + '"' + st + '>' + x + '</button>';
    }).join('') + '</div>';
    if (!l.length) { box.innerHTML = h + '<section class="card empty">' + (passees.length && !S.arenaEd && !all.length ? 'L\'édition ' + ED.numero + ' commence ! Le classement apparaîtra après les premiers résultats.' : 'Pas encore de joueur classé ici.') + '</section>'; lierFiltres(); return; }
    var p = l.slice(0, 3), ordre = [1, 0, 2], hauteurs = [96, 70, 54], fonds = ['var(--ac)', '#dfe6ec', '#ede3d2'], txt = ['#fff', '#102f4a', '#102f4a'];
    h += '<section class="card podium">' + ordre.map(function (i) {
      var c = p[i]; if (!c) return '<div></div>';
      return '<div class="p">' + balleArena(c.niveau, 34) + lien(c, '<b>' + esc(c.joueur) + '</b>') + '<span class="mut small">' + (+c.points) + ' pts</span><div class="blk" style="height:' + hauteurs[i] + 'px;background:' + fonds[i] + ';color:' + txt[i] + '">' + (i + 1) + '</div></div>';
    }).join('') + '</section>';
    h += '<section class="card tight"><div class="rk h"><span>#</span><span>Joueur</span><span class="n">Part.</span><span class="n">Points</span></div>' +
      l.slice(3).map(function (c, i) {
        var me = mes.indexOf(c.personne_id) >= 0;
        return '<div class="rk' + (me ? ' me' : '') + '"><span>' + (i + 4) + '</span><span>' + lien(c, balleArena(c.niveau) + esc(c.joueur) + (me ? ' <span class="xs" style="color:#6f43a0">· ' + (S.compte && S.compte.personne_id === c.personne_id ? 'toi' : 'ta famille') + '</span>' : '')) + '</span><span class="n mut">' + c.participations + '</span><span class="n"><b>' + (+c.points) + '</b></span></div>';
      }).join('') + '</section><p class="mut xs" style="text-align:center;margin:0 0 6px">Classement par points. À égalité : participations, puis victoires, puis matchs joués, puis niveau.</p>';
    box.innerHTML = h; lierFiltres();
  }).catch(function () { box.innerHTML = '<section class="card empty">Impossible de charger le classement pour le moment.</section>'; });
}
// Petite balle de la couleur du niveau CLOC'ARENA devant chaque joueur du classement Tweener (pastille de couleur si pas d'image)
function balleArena(n, t) {
  t = t || 22; var f = { Blanc: 'blanc', Violet: 'violet', Rouge: 'rouge', Orange: 'orange', Vert: 'vert', Jaune: 'jaune' }[n || ''];
  if (f) return '<img src="balles/' + f + '.webp" alt="' + esc(n) + '" title="' + esc(n) + '" width="' + t + '" height="' + t + '" loading="lazy" style="width:' + t + 'px;height:' + t + 'px;object-fit:contain;vertical-align:middle;margin-right:6px;flex:none">';
  var c = NIV[n]; return c ? '<span title="' + esc(n) + '" style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + c.bg + ';vertical-align:middle;margin-right:6px"></span>' : '';
}
function lierFiltres() { Array.prototype.forEach.call(document.querySelectorAll('[data-edition]'), function (b) { b.onclick = function () { S.arenaEd = b.dataset.edition; arenaClassement(); }; }); Array.prototype.forEach.call(document.querySelectorAll('[data-filtre]'), function (b) { b.onclick = function () { S.arenaFiltre = b.dataset.filtre; arenaClassement(); }; }); }

function arenaProgramme() {
  var box = $('arena-main'), now = debutJour(new Date());
  var l = (S.evts || []).filter(function (e) { return e.type === 'seance' && new Date(e.debut) >= now; });
  var mesNiv = S.pers.map(function (p) { return p.niveau_arena; }).filter(Boolean);
  var f = S.progNiv;
  if (f) l = l.filter(function (e) { return evGroupes(e).gs.some(function (g) { return String(g.nom).indexOf(f) >= 0; }); });
  var h = '<div class="chips"><button class="chip ' + (!f ? 'on' : '') + '" data-pn="">Tous</button>' + NIVEAUX.concat(['Miss Cup']).map(function (n) {
    return '<button class="chip ' + (f === n ? 'on' : '') + '" data-pn="' + n + '">' + n + (mesNiv.indexOf(n) >= 0 ? ' ★' : '') + '</button>';
  }).join('') + '</div>';
  if (!l.length) h += '<section class="card empty">Pas de séance programmée pour l\'instant.</section>';
  var jour = '';
  l.forEach(function (e) {
    var d = new Date(e.debut), jl = fmtJour(d);
    if (jl !== jour) { jour = jl; h += '<div class="dayhead jour">' + esc(jl) + '</div>'; }
    h += '<div class="ev' + (e.statut === 'annule' ? ' off' : '') + '"><div class="stack" style="flex:1">' +
      '<div style="display:flex;justify-content:space-between;gap:8px"><b class="t">' + esc(e.titre) + '</b><b class="small">' + fmtH(d) + '</b></div>' +
      '<span class="mut small">' + [e.fin ? 'jusqu\'à ' + fmtH(new Date(e.fin)) : '', e.lieu].filter(Boolean).map(esc).join(' · ') + '</span>' +
      (e.objectif ? '<span class="mut small">' + esc(e.objectif) + '</span>' : '') +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">' + evGroupes(e).gs.map(groupeBadge).join('') + (e.statut === 'annule' ? '<span class="badge" style="background:var(--ko);color:#fff">Annulé</span>' : '') + '</div></div></div>';
  });
  box.innerHTML = h;
  Array.prototype.forEach.call(document.querySelectorAll('[data-pn]'), function (b) { b.onclick = function () { S.progNiv = b.dataset.pn; arenaProgramme(); }; });
}

function scorePour(score, equipe) {
  if (equipe !== 2 || !score) return score || '';
  return String(score).split(/\s+/).map(function (s) { var x = s.split('-'); return x.length === 2 ? x[1] + '-' + x[0] : s; }).join(' ');
}
function arenaResultats() {
  var box = $('arena-main');
  if (!estAdherent()) { box.innerHTML = carteReservee('Résultats réservés aux adhérents du club'); return; }
  q(sb.rpc('arena_resultats', { nb: 80 })).then(function (l) {
    if (!l || !l.length) { box.innerHTML = '<section class="card empty">Pas encore de résultats.</section>'; return; }
    var parJour = {}, ordre = [];
    l.forEach(function (m) { if (!parJour[m.date_match]) { parJour[m.date_match] = []; ordre.push(m.date_match); } parJour[m.date_match].push(m); });
    box.innerHTML = ordre.map(function (d) {
      return '<div class="dayhead">' + esc(fmtJour(new Date(d + 'T12:00:00'))) + '</div><section class="card tight">' + parJour[d].map(function (m) {
        var g = m.vainqueur === 1 ? m.equipe1 : m.equipe2, p = m.vainqueur === 1 ? m.equipe2 : m.equipe1;
        return '<div class="row"><div class="stack"><span><b>' + esc(g) + '</b> <span class="mut">bat</span> ' + esc(p) + '</span><span class="mut xs">' + esc(m.format.charAt(0) + m.format.slice(1).toLowerCase()) + '</span></div><b>' + esc(scorePour(m.score, m.vainqueur)) + '</b></div>';
      }).join('') + '</section>';
    }).join('');
  }).catch(function () { box.innerHTML = '<section class="card empty">Impossible de charger les résultats.</section>'; });
}

// Adhérent = compte rattaché à un adhérent (ou équipe du club). Les visiteurs et comptes non rattachés n'ont pas accès
// aux fiches ni au classement / résultats CLOC'ARENA (la base le refuse aussi).
function estAdherent() { return !!(S.user && (S.isStaff || S.pers.length || (S.compte && (S.compte.foyer_id || S.compte.personne_id)))); }
function carteReservee(quoi) {
  return '<section class="card stack" style="gap:10px">' + ic('lock', 22) + '<b>' + esc(quoi) + '</b><span class="mut small">' +
    (S.user ? 'Ton adresse n\'est rattachée à aucun adhérent. Si tu es adhérent, écris au club pour qu\'il l\'ajoute : <a href="mailto:contact@clocatennis.fr">contact@clocatennis.fr</a>.' : 'Connecte-toi avec l\'adresse mail donnée au club.') + '</span>' +
    (S.user ? '' : '<a class="btn" href="#/profil">Me connecter</a>') + '</section>';
}
// ---------- Fiche joueur ----------
// Une fiche par personne, visible de tous les adhérents connectés (règle appliquée par la base, fonction profil_joueur) :
// « Prénom L. », âge, niveau club (barème du club, fixé par l'équipe), classement FFT actuel et meilleur,
// et les stats de chaque circuit CLOC'ARENA auquel le joueur participe. La famille peut demander un changement de niveau.
var BAREME = [
  ['Galaxie', ['Galaxie Blanc', 'Galaxie Violet', 'Galaxie Rouge', 'Galaxie Orange', 'Galaxie Vert']],
  ['Ados', ['Ados balle jaune', 'Ados compétition']],
  ['Adultes', ['Adultes 1', 'Adultes 2', 'Adultes 3', 'Adultes 4', 'Adultes 5', 'Adultes 6', 'Adultes 7', 'Adultes 8', 'Adultes 9', 'Adultes 10']]
];
var ADULTES_LIB = { 1: 'Débutant balle orange', 2: 'Balle verte', 3: 'Balle dure', 4: 'Débutant +', 5: 'Élémentaire (NC ou 40)', 6: 'Intermédiaire (≈ 30/5 à 30/4)', 7: 'Confirmé (≈ 30/3 à 30/1)', 8: 'Avancé (30 à 15/4)', 9: 'Avancé + (15/3 à 15/1)', 10: 'Expert (15 et mieux)' };
function nivClubDetail(n) { var m = /^Adultes (\d+)$/.exec(n || ''); return m ? ADULTES_LIB[m[1]] || '' : ''; }
function nivClubCouleur(n) {
  n = n || '';
  if (n.indexOf('Galaxie ') === 0 && NIV[n.slice(8)]) return NIV[n.slice(8)];
  if (n === 'Ados balle jaune') return NIV.Jaune;
  if (n === 'Ados compétition') return { bg: '#0B3547', fg: '#fff' };
  if (n.indexOf('Adultes') === 0) return { bg: '#1f5a85', fg: '#fff' };
  return { bg: '#667068', fg: '#fff' };
}
// Mascotte balle du niveau : seulement pour les jeunes (17 ans et moins) jusqu'à la balle jaune.
// Ados compétition et adultes n'en ont pas.
function balleNiveau(n, age) {
  if (age != null && age > 17) return '';
  return { 'Galaxie Blanc': 'blanc', 'Galaxie Violet': 'violet', 'Galaxie Rouge': 'rouge', 'Galaxie Orange': 'orange', 'Galaxie Vert': 'vert', 'Ados balle jaune': 'jaune' }[n || ''] || '';
}
function nivClubBadge(n) { var c = nivClubCouleur(n); return '<span class="badge" style="background:' + c.bg + ';color:' + c.fg + '">' + esc(n || 'À définir') + '</span>'; }
function nomCourt(f) { return f.prenom + (f.initiale ? ' ' + f.initiale + '.' : ''); }
function ageTxt(a) { return a == null ? '' : a + ' an' + (a > 1 ? 's' : ''); }
function lienJoueur(id, inner) { return '<a href="#/joueur/' + id + '">' + inner + '</a>'; }
function blocCircuit(ci) {
  if (ci.ouvert === false) return '<div class="dayhead">' + esc(ci.libelle) + '</div><section class="card" style="display:flex;gap:14px;align-items:center">' +
    '<span class="sablier" aria-hidden="true">⏳</span><span class="stack" style="gap:2px"><b>Bientôt</b><span class="mut small">Le circuit n\'a pas encore commencé. Points, matchs et classement s\'afficheront ici dès l\'ouverture.</span></span></section>';
  var c = NIV[ci.niveau] || { bg: '#1f5a85', fg: '#fff' };
  var v = (ci.matchs || []).filter(function (m) { return m.gagne; }).length;
  var h = '<div class="dayhead" style="display:flex;justify-content:space-between;align-items:center">' + esc(ci.libelle) +
    '<span class="small mut" style="text-transform:none;letter-spacing:0">' + (ci.rang ? ci.rang + (ci.rang === 1 ? 'er' : 'e') + ' au général' : '') + (ci.rang_niveau ? ' · ' + ci.rang_niveau + (ci.rang_niveau === 1 ? 'er' : 'e') + ' en ' + esc(ci.niveau) : '') + '</span></div>' +
    '<div class="grid4"><div class="stat"><b>' + (+ci.points) + '</b><span class="mut xs">points</span></div><div class="stat"><b>' + (ci.matchs || []).length + '</b><span class="mut xs">matchs</span></div><div class="stat"><b>' + v + '</b><span class="mut xs">victoires</span></div><div class="stat"><b>' + (ci.participations || 0) + '</b><span class="mut xs">présences</span></div></div>';
  var pr = (ci.progression || []).slice(-10);
  if (pr.length > 1) {
    var max = Math.max.apply(null, pr.map(function (x) { return +x.cumul; })) || 1;
    h += '<section class="card stack" style="gap:8px"><span class="eyebrow">Progression des points</span><div style="display:flex;align-items:flex-end;gap:6px;height:70px">' + pr.map(function (x, i) {
      return '<div title="' + esc(fmtCourt(new Date(x.date + 'T12:00:00')) + ' : ' + (+x.cumul) + ' pts') + '" style="flex:1;height:' + Math.max(6, Math.round(+x.cumul / max * 100)) + '%;border-radius:6px 6px 0 0;background:' + (i === pr.length - 1 ? c.bg : 'var(--soft)') + '"></div>';
    }).join('') + '</div></section>';
  }
  if ((ci.editions || []).length) h += '<section class="card tight"><div class="eyebrow" style="padding:12px 0 4px">Éditions terminées</div>' + ci.editions.map(function (e) {
    return '<div class="row"><div class="stack"><b class="small">' + esc(e.libelle) + '</b><span class="mut xs">' + e.rang + (e.rang === 1 ? 'er' : 'e') + ' au général' + (e.rang_niveau && e.niveau ? ' · ' + e.rang_niveau + (e.rang_niveau === 1 ? 'er' : 'e') + ' en ' + esc(e.niveau) : '') + ' · ' + e.matchs + ' match' + (e.matchs > 1 ? 's' : '') + '</span></div><b>' + String(+e.points).replace('.', ',') + ' pts</b></div>';
  }).join('') + '</section>';
  h += '<section class="card tight"><div class="eyebrow" style="padding:12px 0 4px">Derniers matchs</div>' + ((ci.matchs || []).length ? ci.matchs.slice(0, 5).map(function (m) {
    return '<div class="row"><div class="stack"><b class="small">' + (m.partenaires ? 'avec ' + esc(m.partenaires) + ' ' : '') + 'contre ' + esc(m.adversaires || '—') + '</b><span class="mut xs">' + esc(fmtCourt(new Date(m.date + 'T12:00:00'))) + ' · ' + esc(m.format.toLowerCase()) + (m.invite ? ' · invité' : '') + '</span></div>' +
      '<div style="display:flex;gap:8px;align-items:center"><b class="small" style="white-space:nowrap">' + esc(scorePour(m.score, m.equipe)) + '</b><span class="badge" style="background:' + (m.gagne ? 'var(--ok)' : '#f3dcc8') + ';color:' + (m.gagne ? '#fff' : '#5d3a17') + '">' + (m.gagne ? 'Gagné' : 'Perdu') + '</span></div></div>';
  }).join('') : '<div class="empty">Pas encore de match.</div>') + '</section>';
  return h;
}
// ---------- Cartes joueurs dans la fiche (étape 2, décision du 06/12) ----------
// Visibles par tous les adhérents connectés, toujours en aperçu basse définition avec filigrane.
// Le dessin réutilise le générateur de la gestion (gestion/cartes.js), chargé seulement ici.
var CARTES_JS = null;
function chargerCartesJs() {
  if (CARTES_JS) return CARTES_JS;
  window.CARTES_BASE = 'gestion/';
  CARTES_JS = new Promise(function (ok, ko) { var sc = document.createElement('script'); sc.src = 'gestion/cartes.js?v=202612081600'; sc.onload = ok; sc.onerror = function () { CARTES_JS = null; ko(); }; document.head.appendChild(sc); });
  return CARTES_JS;
}
// photos des cartes : bucket privé « cartes », chargées en blob (pas de souci de canvas « tainted »)
// (app.js n'a pas de fonction all() : celle-ci sert aux cartes et au studio)
function tousLes(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
var PHOTOS_CARTES = {};
function photoCarte(chemin) {
  if (!chemin) return Promise.resolve(null);
  if (PHOTOS_CARTES[chemin]) return PHOTOS_CARTES[chemin];
  PHOTOS_CARTES[chemin] = sb.storage.from('cartes').download(chemin).then(function (r) {
    if (r.error || !r.data) throw r.error;
    return new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = ko; i.src = URL.createObjectURL(r.data); });
  }).catch(function () { delete PHOTOS_CARTES[chemin]; return null; });
  return PHOTOS_CARTES[chemin];
}
function blocCartes(id, ouvrir) {
  q(sb.rpc('arena_cartes_joueur', { p: id })).then(function (d) {
    if (!d || !d.palier) return [d, [], []];
    // aperçu de la direction : on se met à la place de la famille affichée (l'enregistrement reste bloqué)
    if (S.apercu && (S.pers || []).some(function (x) { return x.id === id; })) d.famille = true;
    if (!d.famille) return [d, [], []]; // les versions personnalisées ne sont visibles que de la famille
    // personnalisations de plus de 7 jours sans commande : effacées (décision du 08/12)
    return q(sb.rpc('arena_cartes_perimees')).then(function (l) {
      l = (l || []).filter(function (x) { return x.personne_id === id; });
      var ch = l.map(function (x) { return x.photo_path; }).filter(Boolean);
      return Promise.resolve(ch.length ? sb.storage.from('cartes').remove(ch) : null).then(function () {
        return Promise.all(l.map(function (x) { return q(sb.from('arena_cartes_perso').delete().eq('personne_id', id).eq('carte', x.carte)); }));
      });
    }).catch(function () { }).then(function () {
      return Promise.all([q(sb.from('arena_cartes_perso').select('*').eq('personne_id', id)).catch(function () { return []; }),
        q(sb.from('arena_cartes_commandes').select('id, statut, created_at, items, affiche, total, paye, paiement, detail_prix, paiement_ref, commande_id').eq('personne_id', id).in('statut', ['nouvelle', 'imprimee']).order('created_at', { ascending: false })).catch(function () { return []; })]);
    }).then(function (r) { return [d, r[0], r[1]]; });
  }).then(function (rr) {
    var d = rr[0], persos = {}, cmds = rr[2] || []; (rr[1] || []).forEach(function (x) { persos[x.carte] = x; });
    var zone = $('jr-cartes'); if (!zone || !d || !d.palier) return;
    return chargerCartesJs().then(function () {
      var l = window.cartesListe(d); if (!l.length) return;
      zone.hidden = false;
      var pf = d.famille ? pochettesDe(id) : [], fermee = function (c) { return pf.some(function (x) { return x.carte === c.cle; }); };
      zone.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="eyebrow">' + (d.famille ? 'Ses cartes' : 'Cartes') + ' · ' + l.length + '</span><span class="mut xs">Aperçus</span></div>' +
        '<div style="display:flex;gap:10px;overflow-x:auto;padding-bottom:4px">' + l.map(function (c, i) {
          return '<button type="button" data-jcarte="' + i + '" style="flex:0 0 auto;width:110px;border:0;background:none;padding:0;text-align:center;cursor:pointer"><span class="jc-v' + (fermee(c) ? '' : ' jc-b') + '" style="display:block;width:110px;height:154px;border-radius:8px;background:var(--soft);overflow:hidden">' + (fermee(c) ? pochetteMini() : '<img alt="" style="width:100%;height:100%;display:none">') + '</span><span class="xs" style="display:block;margin-top:4px;line-height:1.2">' + (fermee(c) ? '<b>À ouvrir</b>' : esc(c.titre)) + '</span></button>';
        }).join('') + '</div>' +
        (cmds.length ? '<div class="stack" style="gap:6px">' + cmds.map(function (c) {
          var aPayer = !c.paye && +c.total > 0 && c.detail_prix && c.detail_prix.complet && !c.commande_id;
          return '<div class="stack" style="gap:4px"><span class="small">🧾 Commande du ' + fmtCourt(new Date(c.created_at)) + ' · ' + (c.statut === 'imprimee' ? '<b>prête, à récupérer au club</b>' : !c.paye && (+c.total > 0 || !(c.detail_prix || {}).complet) ? '<b>en attente de paiement</b>' : 'en préparation') +
            (+c.total > 0 ? ' · ' + String((+c.total).toFixed(2)).replace('.', ',') + ' € ' + (c.paye ? '<span class="badge" style="background:#1f9d55;color:#fff">payée</span>' : '<span class="badge">' + (c.paiement === 'club' ? 'à régler au club' : 'à régler') + '</span>') : '') + '</span>' +
            (c.commande_id && !c.paye ? '<a class="btn sm line" href="#/panier">Voir dans mon panier</a>' : (aPayer || (!c.paye && c.statut === 'nouvelle')) ? '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
              (aPayer ? '<button class="btn sm" data-jpayer="' + c.id + '">Payer en ligne (' + String((+c.total).toFixed(2)).replace('.', ',') + ' €)</button>' : '') +
              (!c.paye && c.statut === 'nouvelle' ? '<button class="btn sm ghost" data-jannul="' + c.id + '">Modifier ou retirer</button>' : '') + '</div>' : '') + '</div>';
        }).join('') + '<span class="mut xs">' + (cmds.some(function (c) { return !c.paye && +c.total > 0; }) ? '<b>Ta commande est fabriquée dès que le paiement est fait</b> : en ligne avec HelloAsso (sa contribution est facultative) ou au club house.' : 'Commande payée : le club s\'en occupe.') + '</span></div>' : '') +
        '<span class="mut xs">' + (d.famille ? 'Touche une carte pour la voir briller et la personnaliser (photo, fond, stats), puis ' + (panierOuvert() ? 'ajoute-la à ton panier' : 'envoie ta commande au club') + '. Sans commande, la personnalisation s\'efface au bout de 7 jours.' : 'Collection CLOC\'ARENA du joueur.') + '</span>';
      if (d.famille) zone.insertAdjacentHTML('beforeend', '<div id="jr-coachs" class="stack" style="gap:8px" hidden></div>');
      var urls = [];
      var dessinerVignette = function (c, i) {
        var pe = persos[c.cle] || null;
        return photoCarte(pe && pe.photo_path).then(function (ph) { return window.carteApercu(d, c, pe, ph); })
          .then(function (u) { urls[i] = u; if (fermee(c)) return; var im = zone.querySelector('[data-jcarte="' + i + '"] img'); if (im) { im.src = u; im.style.display = 'block'; } })
          .catch(function (e) { urls[i] = false; if (fermee(c)) return; var sp = zone.querySelector('[data-jcarte="' + i + '"] span'); if (sp) sp.innerHTML = '<span class="mut xs" style="display:block;padding-top:60px">Aperçu indisponible</span>'; if (window.console) console.warn('carte', e); });
      };
      l.forEach(dessinerVignette);
      tousLes('[data-jcarte]', zone).forEach(function (b) {
        b.onclick = function () {
          var i = +b.dataset.jcarte, c = l[i];
          if (fermee(c)) return ouvrirPochette(id, c.cle);
          if (urls[i] === undefined) return toast('Aperçu en cours de chargement…');
          var studio = function () { studioCarte(id, d, c, persos[c.cle] || null, function (pe, commande) { persos[c.cle] = pe; dessinerVignette(c, i); if (commande) blocCartes(id); }); };
          if (d.famille && urls[i] === false) return studio();
          if (!urls[i]) return toast('Aperçu indisponible pour le moment');
          var pal = c.type === 'palier' ? d.palier : 'evenement', pn = persos[c.cle] || null;
          var net = d.famille ? photoCarte(pn && pn.photo_path).then(function (ph) { return window.carteApercu(d, c, pn, ph, true); }) : null; // sans filigrane en grand pour la famille
          // la carte brillante ; si elle ne peut pas s'afficher, on garde l'accès au studio
          chargerPochetteJs().then(function () {
            window.POCHETTE.ouvrir({ palier: pal, titre: c.titre, alt: c.titre + ' de ' + (d.prenom || ''), pour: d.prenom, recto: d.famille ? net : urls[i], verso: window.carteVerso(pal), fermee: false, revoir: !!d.famille,
              actions: d.famille ? [{ t: 'Personnaliser et commander', principal: true, f: studio }] : [], legende: 'Aperçu de la carte. La version imprimée est plus nette.', erreur: function () { if (d.famille) studio(); } });
          }).catch(function () { if (d.famille) studio(); else toast('Carte indisponible, vérifie ta connexion'); });
        };
      });
      tousLes('[data-jpayer]', zone).forEach(function (b) {
        b.onclick = function () {
          var cid = b.dataset.jpayer; payerCartes(cmds.filter(function (x) { return x.id === cid; })[0] || { id: cid }, id);
        };
      });
      // retirer une commande non payée et pas encore imprimée (pour la modifier : retirer, ajuster la carte, recommander)
      tousLes('[data-jannul]', zone).forEach(function (b) {
        b.onclick = function () {
          if (S.apercu) return toast('Aperçu : rien n\'est modifié');
          if (!confirm('Retirer cette commande ?\n\nPour la modifier : retire-la, ajuste la carte (ta personnalisation reste enregistrée 7 jours), puis commande à nouveau.')) return;
          b.disabled = true;
          q(sb.rpc('arena_cartes_annuler', { p_commande: b.dataset.jannul })).then(function () { toast('Commande retirée'); blocCartes(id); })
            .catch(function (e) { toast(/payée|imprimée/.test(String(e && e.message)) ? String(e.message) : 'Impossible de retirer la commande'); b.disabled = false; });
        };
      });
      // paiement lancé mais pas encore confirmé (page HelloAsso fermée trop tôt…) : on revérifie une fois
      cmds.filter(function (c) { return !c.paye && /^ci:/.test(c.paiement_ref || '') && !blocCartes.verifie[c.id]; }).forEach(function (c) {
        blocCartes.verifie[c.id] = 1;
        sb.functions.invoke('helloasso', { body: { action: 'verifier', commande_id: c.id } }).then(function (r) { if (r.data && r.data.paye) { toast('Paiement reçu, merci !'); blocCartes(id); } }).catch(function () { });
      });
      if (d.famille) cartesCoachs(id, $('jr-coachs'), function () { blocCartes(id); });
      if (ouvrir) zone.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }).catch(function () { });
}
blocCartes.verifie = {};
// paiement en ligne d'une commande de cartes (depuis la commande, ou juste après l'avoir envoyée)
function payerCartes(cm, pid) { payerEnLigne(cm.total, { commande_id: cm.id }, function () { blocCartes(pid); }); }
// page HelloAsso : quoi = { commande_id } (cartes), { tombola_id, jeton } (tickets) ou { panier, total, tickets } (Boutique) ; relire = si c'était déjà payé
function payerEnLigne(total, quoi, relire) {
  if (S.apercu) return toast('Aperçu : pas de paiement');
  var aller = function (b) {
    sb.functions.invoke('helloasso', { body: Object.assign({ action: 'payer' }, quoi) }).then(function (r) {
      var x = r.data || {};
      if (x.url) { location.href = x.url; return; }
      if (x.deja) { fermerModale(); toast('Déjà payé, merci !'); relire(); return; }
      if (x.erreur && x.erreur !== 'HelloAsso indisponible') { toast(x.erreur.charAt(0).toUpperCase() + x.erreur.slice(1)); b.disabled = false; b.textContent = 'Continuer vers HelloAsso'; if (quoi.panier) { fermerModale(); relire(); } return; }
      throw new Error(x.erreur || 'paiement');
    }).catch(function (e) { toast(e && e.message === 'tarif pas encore fixé' ? 'Le club n\'a pas encore fixé le tarif' : 'Paiement indisponible, réessaie ou règle au club'); b.disabled = false; b.textContent = 'Continuer vers HelloAsso'; });
  };
  // HelloAsso affiche toujours une « contribution volontaire » : on prévient la famille avant d'y aller
  modale('<div class="stack" style="gap:10px"><b style="font-size:18px">Paiement sécurisé HelloAsso</b>' +
    '<span class="small">Tu vas payer <b>' + String((+total).toFixed(2)).replace('.', ',') + ' €</b> au club sur la page HelloAsso.</span>' +
    '<div class="stack small" style="gap:8px;padding:10px;border-radius:12px;background:#fff4e5;color:#7a4300"><span><b>Bon à savoir :</b> HelloAsso ajoute une « contribution volontaire ». Elle va à HelloAsso (pas au club) et elle est <b>facultative</b>. Pour la mettre à 0 € :</span>' +
    '<span><b>1.</b> Touche <b>« Modifier »</b> sous « Votre contribution à HelloAsso ».</span><img src="tuto/helloasso-1.jpg" alt="Lien Modifier sous la contribution" style="width:100%;border-radius:8px">' +
    '<span><b>2.</b> Touche <b>« Autre montant »</b>, puis écris <b>0</b> dans la case.</span><img src="tuto/helloasso-2.jpg" alt="Bouton Autre montant et case à 0" style="width:100%;border-radius:8px">' +
    '<span><b>3.</b> Vérifie que le <b>Total</b> est bien le prix du club (' + String((+total).toFixed(2)).replace('.', ',') + ' €), puis termine le paiement.</span><img src="tuto/helloasso-3.jpg" alt="Total égal au prix du club" style="width:100%;border-radius:8px"></div>' +
    '<button class="btn" id="pa-go">Continuer vers HelloAsso</button><button class="btn line" id="pa-non">Plus tard</button></div>', function () {
      $('pa-non').onclick = fermerModale;
      $('pa-go').onclick = function () { this.disabled = true; this.textContent = 'Ouverture d\'HelloAsso…'; aller(this); };
    });
}
// choix du paiement au moment de commander ; rien n'est fabriqué avant le paiement (décision de Dorian, 08/12)
function choixPaiement(k) {
  if (panierOuvert()) return '<div id="' + k + '-pay" hidden></div>';
  return '<div id="' + k + '-pay" hidden><div class="stack" style="gap:6px"><b class="small">Tu paies comment ?</b>' +
    '<label class="check"><input type="radio" name="' + k + '-pm" value="en_ligne" checked><span class="small"><b>En ligne, maintenant</b><span class="mut xs" style="display:block">Page sécurisée HelloAsso</span></span></label>' +
    '<label class="check"><input type="radio" name="' + k + '-pm" value="club"><span class="small"><b>Au club house</b><span class="mut xs" style="display:block">Tu règles sur place</span></span></label>' +
    '<span class="small" style="padding:8px 10px;border-radius:10px;background:#fff4e5;color:#7a4300"><b>À savoir :</b> ta commande est fabriquée seulement une fois le paiement fait.</span></div></div>';
}
function paiementChoisi(k) { var z = $(k + '-pay'), r = document.querySelector('input[name="' + k + '-pm"]:checked'); return z && !z.hidden && r ? r.value : null; }
function majPaiement(k, bouton, dv) {
  if (panierOuvert()) { $(bouton).textContent = 'Ajouter au panier' + (dv && dv.complet && +dv.total > 0 ? ' · ' + String((+dv.total).toFixed(2)).replace('.', ',') + ' €' : ''); return; }
  var du = !!(dv && dv.complet && +dv.total > 0), maj = function () { var p = paiementChoisi(k); $(bouton).textContent = p === 'en_ligne' ? 'Commander et payer ' + String((+dv.total).toFixed(2)).replace('.', ',') + ' €' : p === 'club' ? 'Commander, je paie au club' : 'Envoyer ma commande au club'; };
  $(k + '-pay').hidden = !du; tousLes('input[name="' + k + '-pm"]').forEach(function (r) { r.onchange = maj; }); maj();
}
function commandeEnvoyee(c, choix, pid) {
  if (choix === 'en_ligne' && +c.total > 0) { toast('Commande enregistrée : plus qu\'à payer'); payerCartes(c, pid); }
  else toast(choix === 'club' ? 'Commande enregistrée : elle sera fabriquée dès que tu auras payé au club house' : 'Commande envoyée au club');
}
// ---------- cartes des coachs à collectionner (décisions du 07/12, 13h57) ----------
// Toutes les cartes de référence avec photo, commandées depuis la fiche joueur, au prix de la carte joueur (même promo).
function cartesCoachs(pid, z, fini) {
  if (!z) return;
  q(sb.rpc('arena_cartes_coachs_vente')).then(function (l) {
    l = l || []; if (!l.length) return;
    z.hidden = false;
    z.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="eyebrow">Cartes des coachs · ' + l.length + '</span><span class="mut xs">À collectionner</span></div>' +
      '<div style="display:flex;gap:10px;overflow-x:auto;padding-bottom:4px">' + l.map(function (r, i) {
        return '<button type="button" data-jcoach="' + i + '" style="flex:0 0 auto;width:90px;border:0;background:none;padding:0;text-align:center;cursor:pointer"><span style="display:block;width:90px;height:126px;border-radius:7px;background:var(--soft);overflow:hidden"><img alt="" style="width:100%;height:100%;display:none"></span><span class="xs" style="display:block;margin-top:4px;line-height:1.2">' + esc(r.prenom) + '</span></button>';
      }).join('') + '</div><button class="btn line sm" id="jc-cmd" style="align-self:flex-start">Commander des cartes coachs</button>';
    var urls = [];
    l.forEach(function (r, i) {
      photoCarte(r.photo_path).then(function (ph) { return window.carteCoachApercu(r, ph); }).then(function (u) {
        urls[i] = u; tousLes('[data-jcoach="' + i + '"] img').forEach(function (im) { im.src = u; im.style.display = 'block'; });
      }).catch(function () { urls[i] = false; });
    });
    var ouvrir = function (pre) {
      var Q = {}; if (pre !== undefined) Q[pre] = 1;
      modale('<div class="stack" style="gap:12px"><b style="font-size:18px">Cartes des coachs</b><span class="mut small">Choisis le nombre de cartes de chaque coach. Elles s\'ajoutent à une commande pour ce joueur.</span>' +
        '<div class="stack" style="gap:10px">' + l.map(function (r, i) {
          return '<div style="display:flex;gap:10px;align-items:center"><img data-jcm="' + i + '" alt="" src="' + (urls[i] || '') + '" style="width:64px;height:90px;border-radius:6px;background:var(--soft);object-fit:cover;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;pointer-events:none">' +
            '<span class="small" style="flex:1"><b>' + esc(r.prenom + ' ' + String(r.nom || '').toUpperCase()) + '</b>' + (r.fonction ? '<span class="mut xs" style="display:block">' + esc(r.fonction) + '</span>' : '') + '</span>' +
            '<select class="f" data-jcq="' + i + '" style="width:auto">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<option' + ((Q[i] || 0) === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div>';
        }).join('') + '</div><div id="jc-prix" class="stack" style="gap:2px"></div>' +
        choixPaiement('jc') + '<button class="btn" id="jc-go">Envoyer ma commande au club</button></div>', function () {
          var items = function () { return l.map(function (r, i) { return { r: r, n: +(document.querySelector('[data-jcq="' + i + '"]') || {}).value || 0 }; }).filter(function (x) { return x.n > 0; }); };
          var nD = 0, devis = function () {
            var n = ++nD, it = items(), zp = $('jc-prix'); if (!zp) return;
            if (!it.length) { zp.innerHTML = '<span class="mut xs">Aucune carte choisie.</span>'; majPaiement('jc', 'jc-go', null); return; }
            q(sb.rpc('arena_cartes_devis', { p_items: it.map(function (x) { return { carte: 'coach:' + x.r.personne_id, qte: x.n }; }), p_affiche: null })).then(function (dv) {
              if (n !== nD || !dv || !$('jc-go')) return;
              majPaiement('jc', 'jc-go', dv);
              var eur = function (x) { return String((+x).toFixed(2)).replace('.', ',') + ' €'; };
              zp.innerHTML = (dv.lignes || []).map(function (li) { return '<div class="small" style="display:flex;justify-content:space-between;gap:8px"><span>' + li.qte + ' carte' + (li.qte > 1 ? 's' : '') + (li.promo ? ' <span class="badge" style="background:#e07b00;color:#fff">' + esc(li.promo) + '</span>' : '') + '</span><span>' + (li.dispo ? eur(li.montant) : '<span class="mut xs">tarif bientôt</span>') + '</span></div>' + (li.offertes > 0 ? '<span class="xs" style="color:#1f9d55">dont ' + li.offertes + ' offerte' + (li.offertes > 1 ? 's' : '') + '</span>' : ''); }).join('') +
                '<div style="display:flex;justify-content:space-between;gap:8px;border-top:1px solid var(--line);padding-top:4px"><b>Total</b><b>' + (dv.complet ? eur(dv.total) : 'Tarif bientôt disponible') + '</b></div>';
            }).catch(function () { zp.innerHTML = ''; });
          };
          tousLes('[data-jcq]').forEach(function (sel) { sel.onchange = devis; }); devis();
          $('jc-go').onclick = function () {
            if (S.apercu) return toast('Aperçu : rien n\'est enregistré');
            var it = items(); if (!it.length) return toast('Choisis au moins une carte');
            if (it.length > 20) return toast('20 coachs maximum par commande');
            var bt = this, choix = paiementChoisi('jc'); bt.disabled = true;
            if (panierOuvert()) { Pan.ajouterCarte(pid, it.map(function (x) { return { carte: 'coach:' + x.r.personne_id, titre: 'Carte coach ' + x.r.prenom, qte: x.n, coach: true }; }), null, null, null, 'Cartes des coachs').catch(function () { bt.disabled = false; }); return; }
            q(sb.from('arena_cartes_commandes').insert({ personne_id: pid, paiement: choix, items: it.map(function (x) { return { carte: 'coach:' + x.r.personne_id, titre: 'Carte coach ' + x.r.prenom, qte: x.n, coach: true }; }) }).select('id, total').single())
              .then(function (cm) { fermerModale(); fini(); commandeEnvoyee(cm, choix, pid); })
              .catch(function () { toast('Commande impossible, réessaie'); bt.disabled = false; });
          };
        });
    };
    $('jc-cmd').onclick = function () { ouvrir(); };
    tousLes('[data-jcoach]', z).forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.jcoach, r = l[i]; if (!urls[i]) return ouvrir(i);
        chargerPochetteJs().then(function () {
          window.POCHETTE.ouvrir({ palier: r.palier || 'or', titre: 'Carte coach', alt: 'Carte coach de ' + r.prenom, pour: r.prenom, recto: urls[i], verso: window.carteVerso(r.palier || 'or'), fermee: false, revoir: false,
            actions: [{ t: 'Commander', principal: true, f: function () { ouvrir(i); } }], legende: 'Aperçu de la carte. La version imprimée est plus nette.', erreur: function () { ouvrir(i); } });
        }).catch(function () { ouvrir(i); });
      };
    });
  }).catch(function () { });
}
// retour de la page de paiement HelloAsso : ?paiement=ok|attente|annule
(function () {
  var m = /[?&]paiement=(ok|attente|annule)/.exec(location.search), tombola = /[?&]pour=tombola/.test(location.search), panier = /[?&]pour=panier/.test(location.search); if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { }
  setTimeout(function () { toast(panier ? (m[1] === 'ok' ? 'Paiement reçu, merci ! Le club prépare ta commande.' : m[1] === 'attente' ? 'Paiement en cours de confirmation par HelloAsso' : 'Pas encore payé : ton panier est toujours là.') : m[1] === 'ok' ? tombola ? 'Paiement reçu, merci ! Tes tickets papier t\'attendent au club.' : 'Paiement reçu, merci ! Le club prépare tes cartes.' : m[1] === 'attente' ? 'Paiement en cours de confirmation par HelloAsso' : tombola ? 'Pas encore payé : tes tickets restent réservés. Tu peux réessayer ou régler au club.' : 'Pas encore payé : ta commande attend. Tu peux réessayer ou régler au club.'); }, 1200);
})();
// photo importée : réduite à 2400 px ; PNG gardé seulement s'il a de la transparence (photo détourée par la famille)
function preparerPhotoCarte(fichier) {
  return new Promise(function (ok, ko) {
    var im = new Image(), url = URL.createObjectURL(fichier);
    im.onload = function () {
      var k = Math.min(1, 2400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      // réduction par moitiés pour garder une photo nette
      var src = im, sw = im.width, sh = im.height;
      while (sw / 2 >= c.width * 1.5) { var t = document.createElement('canvas'); t.width = Math.round(sw / 2); t.height = Math.round(sh / 2); var tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(src, 0, 0, t.width, t.height); src = t; sw = t.width; sh = t.height; }
      var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      var transp = false;
      if (/png|webp/i.test(fichier.type)) { var px = x.getImageData(0, 0, c.width, c.height).data; for (var j = 3; j < px.length; j += 4 * 37) { if (px[j] < 240) { transp = true; break; } } }
      c.toBlob(function (b) { if (!b) return ko(new Error('photo')); var i2 = new Image(); i2.onload = function () { ok({ blob: b, img: i2, png: transp }); }; i2.src = URL.createObjectURL(b); }, transp ? 'image/png' : 'image/jpeg', 0.92);
    };
    im.onerror = function () { ko(new Error('photo')); };
    im.src = url;
  });
}
// ---------- studio : la famille personnalise une carte (étape 3, décisions du 07/12) ----------
function studioCarte(pid, d, c, pe, fini) {
  var cfg = window.cartesCfg(), possibles = window.cartesCasesPossibles(d, c);
  var R = { zoom: pe ? +pe.zoom : 1, dx: pe ? +pe.dx : 0, dy: pe ? +pe.dy : 0, fond: pe ? pe.fond : 'arene', cases: (pe ? pe.cases : cfg.statsDefaut).filter(function (k) { return possibles.indexOf(k) >= 0; }), accord: pe ? pe.accord : false, photo_path: pe ? pe.photo_path : null };
  if (!R.cases.length) R.cases = cfg.statsDefaut.slice();
  var photo = null, nouvelle = null, png = /\.png$/i.test(R.photo_path || ''), tour = 0, attente = null;
  modale('<div class="stack" style="gap:12px"><b style="font-size:18px">' + esc(c.titre) + '</b>' +
    '<div style="display:flex;justify-content:center"><img id="st-ap" alt="" style="width:220px;max-width:100%;border-radius:10px;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none"></div>' +
    '<span class="mut xs" style="text-align:center">Glisse la photo du doigt pour la placer.</span>' +
    '<label class="btn line">Importer une photo<input type="file" accept="image/jpeg,image/png" id="st-f" hidden></label>' +
    '<span class="mut xs">Photo normale : elle remplit le cadre. Photo déjà détourée (PNG sans fond, faite de ton côté) : le joueur apparaît devant le fond choisi.</span>' +
    '<div id="st-photo" class="stack" style="gap:8px"><label class="small">Taille<input type="range" id="st-z" min="0.3" max="3" step="0.01" style="width:100%"></label>' +
    '<label class="check"><input type="checkbox" id="st-ok"><span class="small">Je suis son parent (ou le joueur majeur) et j\'accepte que cette photo apparaisse sur ses cartes, visibles des adhérents connectés.</span></label></div>' +
    '<div class="stack" style="gap:6px"><b class="small">Fond derrière le joueur</b><div class="chips" id="st-fonds" style="margin:0"><button class="chip" data-stfond="">Aucun</button>' + cfg.fonds.map(function (f) { return '<button class="chip" data-stfond="' + f.id + '">' + esc(f.nom) + '</button>'; }).join('') + '</div></div>' +
    '<div class="stack" style="gap:6px"><b class="small">Cases de stats (1 à 4)</b><div class="chips" id="st-cases" style="margin:0">' + cfg.stats.filter(function (x) { return possibles.indexOf(x.id) >= 0; }).map(function (x) { return '<button class="chip" data-stcase="' + x.id + '">' + esc(x.lib) + '</button>'; }).join('') + '</div></div>' +
    '<div class="stack" style="gap:8px;padding:10px;border-radius:12px;background:var(--soft)"><b class="small">Commander</b>' +
    '<label class="small" style="display:flex;align-items:center;justify-content:space-between;gap:8px">Nombre d\'exemplaires<select id="st-qte" class="f" style="width:auto">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select></label>' +
    '<label class="check" id="st-motl" style="display:none"><input type="checkbox" id="st-mot"><span class="small">Ajouter le « Mot du coach » au dos (écrit par son enseignant) <b id="st-motp"></b></span></label>' +
    '<span id="st-motinfo" class="xs" style="display:none;color:#e07b00;font-weight:600">Le mot du coach est rédigé par l\'enseignant : compte quelques jours de plus pour recevoir la carte.</span>' +
    '<label class="check" id="st-affl" style="display:none"><input type="checkbox" id="st-aff"><span class="small">Ajouter l\'affiche « CLOC\'ARENA MAG » encadrée <span class="mut xs">(avec la mascotte de son niveau, sans photo)</span></span></label>' +
    '<select id="st-affs" class="f" style="display:none"><option value="A4">Cadre A4</option><option value="A3">Cadre A3</option></select>' +
    '<label class="small" id="st-optl" style="display:none;align-items:center;justify-content:space-between;gap:8px">Finition du cadre<select id="st-opt" class="f" style="width:auto"></select></label>' +
    '<div id="st-magz" style="display:none;text-align:center"><img id="st-mag" alt="Aperçu de l\'affiche" style="width:70%;max-width:260px;border-radius:6px;box-shadow:0 4px 14px rgba(0,0,0,.25);-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;pointer-events:none"><span class="mut xs" style="display:block">Aperçu de l\'affiche « CLOC\'ARENA MAG » (imprimée en grand format, encadrée).</span></div>' +
    '<label class="small">Un mot pour le club (facultatif)<textarea class="f" id="st-note" rows="2" maxlength="300"></textarea></label>' +
    '<div id="st-prix" class="stack" style="gap:2px"></div>' +
    choixPaiement('st') + '<button class="btn" id="st-cmd">Envoyer ma commande au club</button><span class="mut xs">Une fois la commande payée, le club l\'imprime et te prévient quand elle est prête. La photo est ensuite supprimée.</span></div>' +
    '<button class="btn line" id="st-go">Enregistrer sans commander (gardé 7 jours)</button>' + (R.photo_path ? '<button class="btn line" id="st-del">Retirer la photo</button>' : '') +
    '<span class="mut xs">Le palier, les chiffres et les rangs sont calculés par le club et ne se modifient pas. Le club peut retirer une photo qui ne convient pas.</span></div>', function () {
      var ap = $('st-ap');
      var maj = function () {
        $('st-photo').style.display = photo ? '' : 'none';
        $('st-z').min = png ? 0.3 : 1; if (!png && R.zoom < 1) R.zoom = 1;
        $('st-z').value = R.zoom; $('st-ok').checked = !!R.accord;
        tousLes('[data-stfond]').forEach(function (b) { b.classList.toggle('on', b.dataset.stfond === (R.fond || '')); });
        tousLes('[data-stcase]').forEach(function (b) { b.classList.toggle('on', R.cases.indexOf(b.dataset.stcase) >= 0); });
      };
      var dessin = function () {
        clearTimeout(attente);
        attente = setTimeout(function () {
          var n = ++tour;
          window.carteApercu(d, c, { zoom: R.zoom, dx: R.dx, dy: R.dy, fond: R.fond, cases: R.cases }, photo).then(function (u) { if (n === tour) ap.src = u; });
        }, 120);
      };
      photoCarte(R.photo_path).then(function (ph) { photo = ph; maj(); dessin(); });
      maj();
      $('st-f').onchange = function () {
        var fi = this.files && this.files[0]; if (!fi) return;
        preparerPhotoCarte(fi).then(function (r) { nouvelle = r.blob; png = r.png; photo = r.img; R.zoom = 1; R.dx = 0; R.dy = 0; R.accord = false; if (!png) R.fond = ''; else if (!R.fond) R.fond = 'arene'; maj(); dessin(); })
          .catch(function () { toast('Photo illisible'); });
      };
      $('st-z').oninput = function () { R.zoom = +this.value; dessin(); };
      $('st-ok').onchange = function () { R.accord = this.checked; };
      tousLes('[data-stfond]').forEach(function (b) { b.onclick = function () { R.fond = b.dataset.stfond; maj(); dessin(); }; });
      tousLes('[data-stcase]').forEach(function (b) {
        b.onclick = function () {
          var k = b.dataset.stcase, i = R.cases.indexOf(k);
          if (i >= 0) { if (R.cases.length === 1) return toast('Garde au moins une case'); R.cases.splice(i, 1); }
          else { if (R.cases.length >= 4) return toast('4 cases maximum'); R.cases.push(k); R.cases.sort(function (a, z) { return possibles.indexOf(a) - possibles.indexOf(z); }); }
          maj(); dessin();
        };
      });
      // glisser la photo : 220 px à l'écran = 1060 px sur la carte
      var g = null;
      ap.onpointerdown = function (e) { if (!photo) return; g = { x: e.clientX, y: e.clientY, dx: R.dx, dy: R.dy }; ap.setPointerCapture(e.pointerId); };
      ap.onpointermove = function (e) { if (!g) return; var k = 1060 / ap.getBoundingClientRect().width; R.dx = g.dx + (e.clientX - g.x) * k; R.dy = g.dy + (e.clientY - g.y) * k; dessin(); };
      ap.onpointerup = ap.onpointercancel = function () { g = null; };
      // prix calculé par le club (Boutique et ardoise + promos en cours)
      var nDevis = 0;
      var devis = function () {
        var n = ++nDevis, z = $('st-prix'); if (!z) return;
        q(sb.rpc('arena_cartes_devis', { p_items: [{ carte: c.cle, qte: +$('st-qte').value, mot: $('st-mot').checked }], p_affiche: $('st-aff').checked ? $('st-affs').value : null, p_option: $('st-aff').checked && $('st-opt').value ? $('st-opt').value : null })).then(function (dv) {
          if (n !== nDevis || !dv) return;
          var eur = function (x) { return String((+x).toFixed(2)).replace('.', ',') + ' €'; };
          // options proposées seulement si leur article est « En vente » dans la boutique du club
          var of = dv.offre || {}, ok = function (k) { return of[k] && of[k].actif; };
          $('st-motl').style.display = ok('mot_coach') ? '' : 'none';
          if (!ok('mot_coach') && $('st-mot').checked) { $('st-mot').checked = false; $('st-motinfo').style.display = 'none'; return devis(); }
          $('st-motp').textContent = ok('mot_coach') ? (+of.mot_coach.prix > 0 ? '+' + eur(of.mot_coach.prix) : 'offert') : '';
          $('st-affl').style.display = ok('affiche_a4') || ok('affiche_a3') ? '' : 'none';
          tousLes('#st-affs option').forEach(function (o) { var k = 'affiche_' + o.value.toLowerCase(); o.hidden = o.disabled = !ok(k); if (ok(k)) o.textContent = 'Cadre ' + o.value + ' · ' + eur(of[k].prix); });
          // finitions du cadre : options actives de l'article Cadre choisi (gérées dans Boutique et ardoise)
          var opts = $('st-aff').checked && ok('affiche_' + $('st-affs').value.toLowerCase()) ? (of['affiche_' + $('st-affs').value.toLowerCase()].options || []) : [];
          var cle = opts.map(function (o) { return o.id; }).join(',');
          if ($('st-opt').dataset.cle !== cle) {
            var av = $('st-opt').value; $('st-opt').dataset.cle = cle;
            $('st-opt').innerHTML = opts.map(function (o) { return '<option value="' + o.id + '">' + esc(o.libelle) + (+o.supplement > 0 ? ' (+' + eur(o.supplement) + ')' : '') + '</option>'; }).join('');
            if (opts.some(function (o) { return o.id === av; })) $('st-opt').value = av;
            $('st-optl').style.display = opts.length ? 'flex' : 'none';
            if (opts.length && $('st-opt').value !== av) return devis();
          }
          if ($('st-aff').checked && !ok('affiche_' + $('st-affs').value.toLowerCase())) { var autre = ok('affiche_a4') ? 'A4' : ok('affiche_a3') ? 'A3' : ''; if (autre) $('st-affs').value = autre; else { $('st-aff').checked = false; $('st-affs').style.display = 'none'; } return devis(); }
          majPaiement('st', 'st-cmd', dv);
          z.innerHTML = (dv.lignes || []).map(function (l) {
            return '<div class="small" style="display:flex;justify-content:space-between;gap:8px"><span>' + (l.qte > 1 ? l.qte + ' × ' : '') + esc(l.nom) + (l.promo ? ' <span class="badge" style="background:#e07b00;color:#fff">' + esc(l.promo) + '</span>' : '') + (l.option ? ' · ' + esc(l.option) : '') + '</span><span>' + (l.dispo ? eur(l.montant) : '<span class="mut xs">tarif bientôt</span>') + '</span></div>' +
              (l.offertes > 0 ? '<span class="xs" style="color:#1f9d55">dont ' + l.offertes + ' offerte' + (l.offertes > 1 ? 's' : '') + '</span>' : '');
          }).join('') + '<div style="display:flex;justify-content:space-between;gap:8px;border-top:1px solid var(--line);padding-top:4px;margin-top:2px"><b>Total</b><b>' + (dv.complet ? eur(dv.total) : 'Tarif bientôt disponible') + '</b></div>' +
            '<span class="mut xs">' + (dv.complet ? '' : 'Le club fixe bientôt le tarif : tu peux déjà commander, le prix te sera indiqué.') + '</span>';
        }).catch(function () { z.innerHTML = ''; });
      };
      devis();
      $('st-qte').onchange = devis; $('st-affs').onchange = devis; $('st-opt').onchange = devis;
      $('st-mot').onchange = function () { $('st-motinfo').style.display = this.checked ? '' : 'none'; devis(); };
      var magFait = false;
      $('st-aff').onchange = function () {
        $('st-affs').style.display = this.checked ? '' : 'none'; $('st-magz').style.display = this.checked ? '' : 'none'; devis();
        if (this.checked && !magFait && window.magApercu) { magFait = true; window.magApercu(d).then(function (u) { $('st-mag').src = u; }).catch(function () { $('st-magz').innerHTML = '<span class="mut xs">Aperçu de l\'affiche indisponible.</span>'; }); }
      };
      var sauver = function () {
        if (S.apercu) { toast('Aperçu : rien n\'est enregistré'); return Promise.reject(new Error('accord')); }
        if (photo && !R.accord) { toast('Coche l\'accord pour la photo'); return Promise.reject(new Error('accord')); }
        var envoi = nouvelle ? (function () {
          var chemin = pid + '/' + c.cle + '-' + Date.now() + (png ? '.png' : '.jpg');
          return sb.storage.from('cartes').upload(chemin, nouvelle, { contentType: png ? 'image/png' : 'image/jpeg' }).then(function (r) { if (r.error) throw r.error; return chemin; });
        })() : Promise.resolve(R.photo_path);
        return envoi.then(function (chemin) {
          var ligne = { personne_id: pid, carte: c.cle, photo_path: photo ? chemin : null, zoom: Math.round(R.zoom * 100) / 100, dx: Math.round(R.dx), dy: Math.round(R.dy), fond: R.fond || '', cases: R.cases, accord: !!(photo && R.accord), maj_le: new Date().toISOString() };
          return q(sb.from('arena_cartes_perso').upsert(ligne, { onConflict: 'personne_id,carte' })).then(function () { nouvelle = null; R.photo_path = ligne.photo_path; return ligne; });
        });
      };
      $('st-go').onclick = function () {
        var bt = this; bt.disabled = true;
        sauver().then(function (ligne) { fermerModale(); toast('Carte enregistrée pour 7 jours'); fini(ligne); })
          .catch(function (e) { if (!e || e.message !== 'accord') toast('Enregistrement impossible, réessaie'); bt.disabled = false; });
      };
      $('st-cmd').onclick = function () {
        var bt = this, choix = paiementChoisi('st'); bt.disabled = true;
        sauver().then(function (ligne) {
          var item = { carte: c.cle, titre: c.titre, photo_path: ligne.photo_path, zoom: ligne.zoom, dx: ligne.dx, dy: ligne.dy, fond: ligne.fond, cases: ligne.cases, qte: +$('st-qte').value, mot: $('st-mot').checked };
          if (panierOuvert()) return Pan.ajouterCarte(pid, [item], $('st-aff').checked ? $('st-affs').value : null, $('st-aff').checked && $('st-opt').value ? $('st-opt').value : null, $('st-note').value.trim(), c.titre).then(function () { return [ligne, null]; }, function () { throw new Error('accord'); });
          return q(sb.from('arena_cartes_commandes').insert({ personne_id: pid, paiement: choix, items: [item], affiche: $('st-aff').checked ? $('st-affs').value : null, affiche_option: $('st-aff').checked && $('st-opt').value ? $('st-opt').value : null, note: $('st-note').value.trim() || null }).select('id, total').single()).then(function (cm) { return [ligne, cm]; });
        }).then(function (x) { if (!x[1]) { fini(x[0]); return; } fermerModale(); fini(x[0], true); commandeEnvoyee(x[1], choix, pid); })
          .catch(function (e) { if (!e || e.message !== 'accord') toast('Commande impossible, réessaie'); bt.disabled = false; });
      };
      if ($('st-del')) $('st-del').onclick = function () { photo = null; nouvelle = null; R.photo_path = null; R.accord = false; R.zoom = 1; R.dx = 0; R.dy = 0; maj(); dessin(); this.remove(); };
    });
}
function pageJoueur(id, section) {
  var retour = '<a class="back" href="#/club" data-retour style="color:#fff">' + ic('back', 20, '#fff') + 'Retour</a>';
  if (!estAdherent()) return '<div class="pagehead wrap">' + backLink('#/club', 'Retour') + '</div><main>' + carteReservee('Fiche réservée aux adhérents du club') + '</main>';
  setTimeout(function () {
    q(sb.rpc('profil_joueur', { p: id })).then(function (f) {
      if (!f) throw new Error('vide');
      var c = nivClubCouleur(f.niveau_club), clair = c.fg === '#fff';
      var balle = balleNiveau(f.niveau_club, f.age);
      var h = '<div class="darkhead jhead' + (balle ? ' avecballe' : '') + '" style="--c:' + c.bg + ';--fg:' + c.fg + '">' + (balle ? '<img class="jball" src="balles/' + balle + '.webp" alt="">' : '') + '<div class="wrap">' + retour.replace(/#fff/g, clair ? '#fff' : c.fg) +
        '<div class="hero-row" style="margin-top:6px">' + (f.famille ? '<button type="button" class="javatar" id="jr-photo" aria-label="Changer la photo de profil">' : '<span class="javatar">') +
          '<b style="color:' + (clair ? c.bg : '#3a2f00') + '">' + esc(f.prenom.charAt(0) + (f.initiale || '')) + '</b><img id="jr-img" alt="" hidden>' + (f.famille ? '<span class="jcam">' + ic('cam', 14, '#fff') + '</span></button>' : '</span>') +
        '<div><h1 style="font-size:26px;line-height:1.1">' + esc(nomCourt(f)) + '</h1><div class="small" style="opacity:.92">' + [ageTxt(f.age), f.niveau_club || 'Niveau à définir'].filter(Boolean).map(esc).join(' · ') + '</div></div></div></div></div><main>';
      // les cartes en premier, bien visibles (demande de Dorian du 07/12)
      h += '<section class="card stack" id="jr-cartes" style="gap:10px" hidden></section>';
      // Niveau club + classement FFT
      var fft = f.classement_fft || f.meilleur_classement_fft || f.niveau_fft;
      h += '<section class="card stack" style="gap:10px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="eyebrow">Niveau au club</span>' + nivClubBadge(f.niveau_club) + '</div>' +
        (nivClubDetail(f.niveau_club) ? '<span class="small">' + esc(nivClubDetail(f.niveau_club)) + '</span>' : '') +
        '<span class="mut xs">Fixé par la direction sportive, selon le barème du club.</span>';
      if (f.famille) {
        if (f.demande && f.demande.statut === 'attente') h += '<div class="small" style="background:var(--soft);border-radius:12px;padding:10px 12px">' + ic('cal', 16) + ' Demande envoyée le ' + esc(fmtCourt(new Date(f.demande.created_at))) + ' : passer en <b>' + esc(f.demande.niveau_demande) + '</b>. En attente de réponse de la direction sportive.</div>';
        else h += '<button class="btn line" id="jr-dem">Demander un changement de niveau</button>' + (f.demande && f.demande.statut === 'refusee' ? '<span class="mut xs">Dernière demande non retenue' + (f.demande.reponse ? ' : ' + esc(f.demande.reponse) : '') + '.</span>' : '');
      }
      h += '</section>';
      if (fft) h += '<section class="card stack" style="gap:8px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="eyebrow">' + (f.niveau_fft ? 'Niveau et classement FFT' : 'Classement FFT') + '</span>' + (f.niveau_fft ? '<span class="badge" style="background:' + (NIV[f.niveau_fft] || { bg: '#667068' }).bg + ';color:' + (NIV[f.niveau_fft] || { fg: '#fff' }).fg + '">Niveau FFT ' + esc(f.niveau_fft) + '</span>' : '') + '</div><div class="grid2"><div class="stat"><b>' + esc(f.classement_fft || '—') + '</b><span class="mut xs">actuel</span></div><div class="stat"><b>' + esc(f.meilleur_classement_fft || f.classement_fft || '—') + '</b><span class="mut xs">meilleur</span></div></div></section>';
      // Un bloc par circuit CLOC'ARENA (Tweener, Masters, Versus) où le joueur a joué
      (f.circuits || []).forEach(function (ci) { h += blocCircuit(ci); });
      h += '<p class="mut xs" style="text-align:center">Fiche visible par les adhérents connectés.</p></main>';
      $('app').innerHTML = h;
      var r = document.querySelector('[data-retour]'); if (r && history.length > 1) r.onclick = function (e) { e.preventDefault(); history.back(); };
      if ($('jr-dem')) $('jr-dem').onclick = function () { demanderNiveau(f); };
      if ($('jr-photo')) $('jr-photo').onclick = function () { changerPhoto(f); };
      afficherPhoto(f.photo_path, $('jr-img'));
      blocCartes(id, section === 'cartes');
      q(sb.rpc('masters_titres', { p: id })).then(function (t) {
        var m = document.querySelector('#app main'); if (!m || !(t || []).length) return;
        m.insertAdjacentHTML('afterbegin', '<section class="card" style="display:flex;gap:12px;align-items:center;background:linear-gradient(135deg,#102f4a,#2f5b7d);color:#fff"><span style="font-size:30px">🏆</span><span class="stack" style="gap:2px">' + t.map(function (x) { return '<b>' + esc(typeof x === 'string' ? x : (x.masters_titres || '')) + '</b>'; }).join('') + '</span></section>');
      }).catch(function () { });
    }).catch(function () {
      $('app').innerHTML = '<div class="pagehead wrap">' + backLink('#/club', 'Retour') + '</div><main><section class="card empty">Fiche introuvable.</section></main>';
    });
  });
  return '<div style="padding:40px 16px"><div class="skel"></div></div>';
}
// Photo de profil : rangée dans un espace privé de la base, lue avec un lien temporaire (adhérents connectés seulement)
var PHOTOS = {};
function afficherPhoto(chemin, img) {
  if (!chemin || !img) return;
  var poser = function (u) { if (!u) return; img.src = u; img.hidden = false; };
  if (PHOTOS[chemin]) return poser(PHOTOS[chemin]);
  sb.storage.from('photos').createSignedUrl(chemin, 3600).then(function (r) { if (r && r.data) { PHOTOS[chemin] = r.data.signedUrl; poser(PHOTOS[chemin]); } }).catch(function () { });
}
function photoCarree(fichier) {
  return new Promise(function (ok, ko) {
    var img = new Image(), url = URL.createObjectURL(fichier);
    img.onload = function () {
      var t = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 480;
      c.getContext('2d').drawImage(img, (img.width - t) / 2, (img.height - t) / 2, t, t, 0, 0, 480, 480); URL.revokeObjectURL(url);
      c.toBlob(function (b) { b ? ok(b) : ko(new Error('photo')); }, 'image/jpeg', 0.85);
    };
    img.onerror = function () { ko(new Error('photo')); };
    img.src = url;
  });
}
function changerPhoto(f) {
  var blob = null;
  modale('<div class="stack" style="gap:12px"><b style="font-size:18px">Photo de ' + esc(f.prenom) + '</b>' +
    '<div style="display:flex;justify-content:center"><span class="javatar grand"><b>' + esc(f.prenom.charAt(0) + (f.initiale || '')) + '</b><img id="ph-ap" alt="" hidden></span></div>' +
    '<label class="btn line">Choisir une photo<input type="file" accept="image/*" id="ph-f" hidden></label>' +
    '<label class="check"><input type="checkbox" id="ph-ok"><span class="small">' + (f.age != null && f.age < 18 ? 'Je suis son parent et j\'accepte' : 'J\'accepte') + ' que cette photo soit visible des adhérents connectés à l\'appli. Je peux la retirer quand je veux.</span></label>' +
    '<button class="btn" id="ph-go" disabled>Enregistrer la photo</button>' + (f.photo_path ? '<button class="btn line" id="ph-del">Retirer la photo</button>' : '') +
    '<span class="mut xs">Une photo de visage, cadrée au centre. Le club peut retirer une photo qui ne convient pas.</span></div>', function () {
      afficherPhoto(f.photo_path, $('ph-ap'));
      var maj = function () { $('ph-go').disabled = !(blob && $('ph-ok').checked); };
      $('ph-ok').onchange = maj;
      $('ph-f').onchange = function () {
        var fi = this.files && this.files[0]; if (!fi) return;
        photoCarree(fi).then(function (b) { blob = b; $('ph-ap').src = URL.createObjectURL(b); $('ph-ap').hidden = false; maj(); }).catch(function () { toast('Photo illisible'); });
      };
      $('ph-go').onclick = function () {
        this.disabled = true;
        var chemin = f.id + '/' + Date.now() + '.jpg';
        sb.storage.from('photos').upload(chemin, blob, { contentType: 'image/jpeg' }).then(function (r) { if (r.error) throw r.error; return q(sb.rpc('photo_definir', { p: f.id, chemin: chemin })); })
          .then(function () { fermerModale(); toast('Photo enregistrée'); render(); }).catch(function () { toast('Envoi impossible, réessaie'); $('ph-go').disabled = false; });
      };
      if ($('ph-del')) $('ph-del').onclick = function () {
        if (!confirm('Retirer la photo de ' + f.prenom + ' ?')) return;
        q(sb.rpc('photo_definir', { p: f.id, chemin: null })).then(function () { fermerModale(); toast('Photo retirée'); render(); }).catch(function () { toast('Action impossible'); });
      };
    });
}
// Demande de changement de niveau : la famille propose, la direction sportive accepte ou refuse dans la gestion
function demanderNiveau(f) {
  var opts = BAREME.map(function (g) { return '<optgroup label="' + g[0] + '">' + g[1].map(function (n) { return '<option' + (n === f.niveau_club ? ' disabled' : '') + ' value="' + n + '">' + n + (nivClubDetail(n) ? ' · ' + nivClubDetail(n) : '') + (n === f.niveau_club ? ' (actuel)' : '') + '</option>'; }).join('') + '</optgroup>'; }).join('');
  modale('<div class="stack" style="gap:12px"><b style="font-size:18px">Changer le niveau de ' + esc(f.prenom) + '</b>' +
    '<span class="mut small">Niveau actuel : <b>' + esc(f.niveau_club || 'à définir') + '</b>. La direction sportive étudie la demande et te répond dans l\'appli.</span>' +
    '<label class="f">Niveau demandé<select class="f" id="jd-n"><option value="">Choisir…</option>' + opts + '</select></label>' +
    '<label class="f">Pourquoi ? <span class="mut" style="font-weight:400">(facultatif)</span><textarea class="f" id="jd-m" maxlength="400" placeholder="Ex. résultats en tournoi, nouveau classement FFT…"></textarea></label>' +
    '<button class="btn" id="jd-go">Envoyer la demande</button></div>', function () {
      $('jd-go').onclick = function () {
        var n = $('jd-n').value; if (!n) return toast('Choisis un niveau');
        this.disabled = true;
        q(sb.rpc('niveau_demander', { p: f.id, niveau: n, message: $('jd-m').value.trim() || null })).then(function () { fermerModale(); toast('Demande envoyée à la direction sportive'); render(); })
          .catch(function () { toast('Envoi impossible, réessaie'); $('jd-go').disabled = false; });
      };
    });
}

// ---------- Club ----------
function pageClub(sous) {
  if (sous) S.clubTab = sous;
  if (S.clubTab === 'competitions') S.clubTab = 'actus'; // l'ancien sous-onglet Compét. est remplacé par le bloc Compétitions, toujours visible
  var h = '<div class="pagehead wrap"><h1>Vie du club</h1></div><main>' +
    '<div class="seg">' + [['actus', 'Actus'], ['evenements', 'Événements'], ['annonces', 'Annonces'], ['infos', 'Infos']].map(function (t) {
      return '<button data-ctab="' + t[0] + '" class="' + (S.clubTab === t[0] ? 'on' : '') + '">' + t[1] + '</button>';
    }).join('') + '</div>' + blocCompetitions() + '<div id="club-main" style="display:flex;flex-direction:column;gap:12px"></div></main>';
  setTimeout(function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-ctab]'), function (b) { b.onclick = function () { go('#/club/' + b.dataset.ctab); }; });
    var box = $('club-main');
    if (S.clubTab === 'actus') box.innerHTML = clubActus();
    else if (S.clubTab === 'evenements') box.innerHTML = clubEvenements();
    else if (S.clubTab === 'infos') { box.innerHTML = clubInfos(); remplirPresence(); }
    else clubAnnonces(box);
  });
  return h;
}
// Bloc Compétitions du Club (le phare du club) : grande case CLOC'ARENA vers la page des circuits, raccourcis Tweener / Masters / Versus,
// puis le tournoi interne de double aligné dessous
function blocCompetitions() {
  var rangs = '';
  if (S.user && S.pers.length && S.classement) {
    var ids = S.classement.map(function (c) { return c.personne_id; });
    rangs = S.pers.filter(function (p) { return p.niveau_arena; }).map(function (p) { var i = ids.indexOf(p.id); return i >= 0 ? esc(p.prenom) + ' <b>' + (i + 1) + (i ? 'e' : 'er') + '</b>' : null; }).filter(Boolean).join(' · ');
  }
  var circuit = function (lien, nom, fond, bientot) { if (typeof bientot === 'string') bientot = circuitEnPrep(bientot); return '<a class="cmp-c" href="' + lien + '" style="background:' + fond + '"><b>' + nom + '</b>' + (bientot ? '<span>Bientôt</span>' : '<span>En cours</span>') + '</a>'; };
  return '<section class="cmp">' +
    '<div class="cmp-arena"><span class="cmp-lignes" aria-hidden="true"></span>' +
      '<a class="cmp-main" href="#/arena"><span class="cmp-k">LE CIRCUIT PHARE DU CLUB</span><span class="cmp-t">CLOC\'ARENA</span>' +
      '<span class="cmp-x">' + (rangs ? 'Au classement : ' + rangs : 'Classements, défis et résultats') + '</span><span class="cmp-go">Entrer dans l\'arène →</span></a>' +
      '<div class="cmp-cs">' + circuit('#/arena/tweener', 'Tweener', 'linear-gradient(135deg,#5b3a86,#c62f2f)', false) + circuit('#/arena/masters', 'Masters', 'linear-gradient(135deg,#1d4a6e,#3b6f96)', 'masters') + circuit('#/arena/versus', 'Versus', VERSUS_FOND, 'versus') + '</div></div>' +
    '<a class="cmp-double" href="#/double"><span class="cmp-di">' + ic('trophy', 24, '#fff') + '</span><span class="stack" style="gap:2px;flex:1;min-width:0"><b>Tournoi interne de double</b><span class="small" style="opacity:.9">Poules, dispos, réservations et scores</span></span><span aria-hidden="true" style="font-size:20px">→</span></a>' +
    '</section>';
}
function imgActu(a) { var img = safeUrl(a.image_url); return img && !/drive\.google\.com\/file/.test(img) ? img : ''; }
// Carte courte : titre, début du texte, et un appel à ouvrir l'actu en entier
function carteActu(a, sur) {
  var img = imgActu(a);
  return '<a class="card stack" href="#/actu/' + a.id + '" style="gap:6px;text-decoration:none;color:var(--tx)">' +
    (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" style="width:100%;max-height:180px;object-fit:cover;border-radius:12px" onerror="this.remove()">' : '') +
    '<span class="eyebrow">' + (sur ? esc(sur) + ' · ' : '') + esc(fmtCourt(new Date(a.publie_le))) + (a.epingle ? ' · 📌' : '') + '</span>' +
    '<b class="disp" style="font-size:22px;line-height:1.1">' + esc(a.titre) + '</b>' +
    (a.texte ? '<span class="mut small clamp2">' + esc(String(a.texte).replace(/\s+/g, ' ')) + '</span>' : '') +
    '<span style="font-weight:600;color:var(--ac);margin-top:2px">Voir les infos →</span></a>';
}
// Actus : l'actu épinglée en premier, puis « À ne pas manquer » (rempli tout seul : fête, inscriptions ouvertes), puis les autres actus
function aNePasManquer() {
  var now = new Date(), l = [];
  (S.fetes || []).filter(function (f) { return f.actif && new Date(f.fin || f.debut) > now; }).forEach(function (f) {
    if (feteConcerne(f)) l.push({ d: new Date(f.debut), lien: '#/noel', k: f.inscription_ouverte ? 'Réponse attendue' : 'Fête du club', t: f.titre + ' · ' + fmtJour(new Date(f.debut)).toLowerCase(),
      s: f.inscription_ouverte ? 'Dis-nous si tu viens' : 'Toutes les infos' });
    if (f.tombola_ouverte) l.push({ d: new Date(f.debut), lien: '#/noel/tombola', k: 'Tombola', t: '🎟️ Tickets en vente jusqu\'au ' + fmtCourt(new Date(f.debut)), s: texteFormules(f) + ' · lots remis même si tu n\'es pas là au tirage' });
  });
  (S.evts || []).filter(function (e) { return e.type !== 'seance' && inscOuverte(e); }).forEach(function (e) {
    l.push({ d: new Date(e.debut), lien: '#/evenement/' + e.id, k: 'Inscriptions ouvertes', t: e.titre, s: fmtJour(new Date(e.debut)) + (e.lieu ? ' · ' + e.lieu : '') });
  });
  return l.sort(function (a, b) { return a.d - b.d; });
}
function carteAuto(x) {
  return '<a class="card stack" href="' + x.lien + '" style="gap:4px;text-decoration:none;color:inherit;border-left:4px solid var(--ac)"><span class="eyebrow" style="color:var(--ac)">' + esc(x.k) + '</span><b>' + esc(x.t) + '</b><span class="mut small">' + esc(x.s) + '</span></a>';
}
function clubActus() {
  var l = S.pubs || [], auto = aNePasManquer();
  var ep = l.filter(function (a) { return a.epingle; }), autres = l.filter(function (a) { return !a.epingle; });
  if (!l.length && !auto.length) return '<section class="card empty">Pas d\'actu pour le moment.</section>' + suivre();
  return ep.map(function (a) { return carteActu(a, 'À la une'); }).join('') +
    (auto.length ? '<div class="dayhead">À ne pas manquer</div>' + auto.map(carteAuto).join('') : '') +
    (autres.length ? '<div class="dayhead">Dernières actus</div>' + autres.map(function (a) { return carteActu(a); }).join('') : '') + suivre();
}
// Texte d'une actu : paragraphes et listes numérotées (1️⃣, 2️⃣…) chacun sur sa ligne (page Actu et message important de l'accueil)
function parasTexte(t) {
  var texte = String(t || '').replace(/\s*([0-9]\uFE0F?\u20E3)/g, '\n$1').replace(/^\n+/, '');
  return texte.split(/\n{2,}/).filter(function (p) { return p.trim(); }).map(function (p) { return '<p style="margin:0 0 12px;white-space:pre-line">' + esc(p.trim()) + '</p>'; }).join('');
}
function pageActu(id) {
  var a = (S.pubs || []).filter(function (x) { return x.id === id; })[0];
  if (!a && !RECH['actu:' + id]) {
    // Actu publiée pendant que l'appli était déjà ouverte : on recharge les actus avant de conclure
    RECH['actu:' + id] = 1;
    chargerPublic().then(function () { if (location.hash === '#/actu/' + id) render(); }).catch(function () { });
    return '<div class="pagehead">' + backLink('#/club/actus', 'Vie du club') + '</div><main><section class="card empty">Chargement de l\'actu…</section></main>';
  }
  if (!a) return '<div class="pagehead">' + backLink('#/club/actus', 'Vie du club') + '</div><main><section class="card empty">Cette actu n\'est plus en ligne.</section></main>';
  var img = imgActu(a), link = safeUrl(a.lien);
  var paras = parasTexte(a.texte);
  return '<div class="darkhead"><div class="wrap">' + backLink('#/club/actus', 'Vie du club', true) +
    '<div class="kicker" style="margin-top:8px">' + esc(fmtJour(new Date(a.publie_le)).toUpperCase()) + '</div><h1 style="margin-top:6px">' + esc(a.titre) + '</h1></div></div><main>' +
    (img ? '<img src="' + esc(img) + '" alt="" style="width:100%;border-radius:16px" onerror="this.remove()">' : '') +
    (paras ? '<section class="card" style="font-size:16px;line-height:1.6">' + paras + '</section>' : '') +
    (link ? '<a class="btn" href="' + esc(link) + '" target="_blank" rel="noopener">Ouvrir le lien</a>' : '') + '</main>';
}
function suivre() {
  return '<section class="card stack" style="gap:10px"><b>Suivez-nous</b><span class="mut small">Photos, moments forts et performances des joueurs.</span><div class="grid2"><a class="btn line" href="' + INSTAGRAM_URL + '" target="_blank" rel="noopener">Instagram</a><a class="btn line" href="' + FACEBOOK_URL + '" target="_blank" rel="noopener">Facebook</a></div></section>';
}
// Événements : tout ce qui se passe au club, rempli tout seul (fêtes et tombola, stages et animations, vacances sans cours)
function clubEvenements() {
  var now = new Date(), lim = new Date(); lim.setMonth(lim.getMonth() + 4);
  if (!S.pauses) {
    q(sb.from('periodes_sans_cours').select('debut, fin, libelle')).catch(function () { return []; }).then(function (p) { S.pauses = p || []; if ($('club-main') && S.clubTab === 'evenements') $('club-main').innerHTML = clubEvenements(); });
    return '<div class="skel"></div>';
  }
  var it = [];
  (S.fetes || []).filter(function (f) { return f.actif && new Date(f.fin || f.debut) >= now; }).forEach(function (f) {
    var d = new Date(f.debut);
    if (feteConcerne(f)) it.push({ d: d, h: '<a class="ev" href="#/noel"><div class="datebox"><span>' + esc(d.toLocaleDateString('fr-FR', { month: 'short' })) + '</span><b>' + d.getDate() + '</b></div><div class="stack" style="flex:1;min-width:0"><b>' + esc(f.titre) + '</b><span class="mut small">' + fmtH(d) + (f.fin ? ' – ' + fmtH(new Date(f.fin)) : '') + ' · au club</span>' +
      (f.inscription_ouverte ? '<span><span class="badge" style="background:var(--ok);color:#fff">Réponds dans l\'appli</span></span>' : '') + '</div></a>' });
    // La tombola a sa propre ligne : on peut prendre des tickets dès maintenant, jusqu'au tirage
    if (f.tombola_ouverte) it.push({ d: now, h: '<a class="ev" href="#/noel/tombola"><div class="datebox" style="background:var(--sun);color:#12304a"><span>' + esc(d.toLocaleDateString('fr-FR', { month: 'short' })) + '</span><b style="color:#12304a">' + d.getDate() + '</b></div><div class="stack" style="flex:1;min-width:0"><b>🎟️ Tombola · ' + esc(f.titre) + '</b>' +
      '<span class="mut small">' + texteFormules(f) + ' · tirage le ' + esc(fmtJour(d).toLowerCase()) + ', lots remis même aux absents</span><span><span class="badge" style="background:var(--ok);color:#fff">Tickets en vente jusqu\'au ' + d.getDate() + '</span></span></div></a>' });
  });
  var pagesEnLigne = (S.fetes || []).filter(function (f) { return f.actif; }).map(function (f) { return f.edition; });
  (S.evts || []).filter(function (e) { return e.type !== 'seance' && e.statut !== 'annule' && new Date(e.fin || e.debut) >= now && !(e.fete_edition && pagesEnLigne.indexOf(e.fete_edition) >= 0); }).forEach(function (e) {
    var d = new Date(e.debut);
    it.push({ d: d, h: '<a class="ev" href="#/evenement/' + e.id + '"><div class="datebox"><span>' + esc(d.toLocaleDateString('fr-FR', { month: 'short' })) + '</span><b>' + d.getDate() + '</b></div><div class="stack" style="flex:1;min-width:0"><b>' + esc(e.titre) + '</b><span class="mut small">' + [fmtH(d), e.lieu].filter(Boolean).map(esc).join(' · ') + '</span>' +
      (e.inscription_ouverte ? '<span><span class="badge" style="background:var(--ok);color:#fff">Inscriptions ouvertes</span></span>' : '') + '</div></a>' });
  });
  // séances CLOC'ARENA : pas ici (déjà dans l'agenda de chaque joueur et la carte Mon CLOC'ARENA)
  S.pauses.filter(function (p) { var f = new Date(p.fin + 'T23:59:00'); return f >= now && new Date(p.debut) <= lim; }).forEach(function (p) {
    var d = new Date(p.debut + 'T12:00:00'), f = new Date(p.fin + 'T12:00:00'), un = p.debut === p.fin;
    it.push({ d: d, h: '<div class="ev off" style="cursor:default"><div class="datebox" style="background:var(--soft);color:var(--mut);box-shadow:none"><span>' + esc(d.toLocaleDateString('fr-FR', { month: 'short' })) + '</span><b style="color:var(--mut)">' + d.getDate() + '</b></div><div class="stack" style="flex:1;min-width:0"><b>' + esc(p.libelle) + '</b><span class="mut small">Pas de cours collectifs' + (un ? '' : ' du ' + esc(fmtCourt(d)) + ' au ' + esc(fmtCourt(f))) + '</span></div></div>' });
  });
  it = it.filter(function (x) { return x.d <= lim || x.d < now; }).sort(function (a, b) { return a.d - b.d; });
  if (!it.length) return '<section class="card empty">Pas d\'événement annoncé pour le moment.</section>';
  var mois = '';
  return it.map(function (x) { var m = x.d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); var t = m !== mois ? '<div class="dayhead">' + esc(m.charAt(0).toUpperCase() + m.slice(1)) + '</div>' : ''; mois = m; return t + x.h; }).join('') +
    '<p class="mut xs" style="text-align:center">Fêtes, stages, animations et vacances s\'ajoutent ici tout seuls.</p>';
}
function clubEvenementsAncien() {
  var now = new Date();
  var l = (S.evts || []).filter(function (e) { return e.type !== 'seance'; });
  var avenir = l.filter(function (e) { return new Date(e.fin || e.debut) >= now; }), passes = l.filter(function (e) { return new Date(e.fin || e.debut) < now; }).reverse().slice(0, 6);
  if (!l.length) return '<section class="card empty">Pas d\'événement annoncé pour le moment.</section>';
  var carte = function (e, passe) {
    var d = new Date(e.debut);
    return '<a class="ev' + (passe ? ' off' : '') + '" href="#/evenement/' + e.id + '"><div class="datebox"><span>' + esc(d.toLocaleDateString('fr-FR', { month: 'short' })) + '</span><b>' + d.getDate() + '</b></div><div class="stack" style="flex:1;min-width:0">' +
      '<b>' + esc(e.titre) + '</b><span class="mut small">' + [fmtH(d), e.lieu].filter(Boolean).map(esc).join(' · ') + '</span>' +
      (e.inscription_ouverte && !passe ? '<span><span class="badge" style="background:var(--ok);color:#fff">Inscriptions ouvertes</span></span>' : '') + '</div></a>';
  };
  return (avenir.length ? '<div class="dayhead">À venir</div>' + avenir.map(function (e) { return carte(e, false); }).join('') : '') +
    (passes.length ? '<div class="dayhead">Passés</div>' + passes.map(function (e) { return carte(e, true); }).join('') : '');
}
function horairesTexte(t) {
  var J = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'], H = HORAIRES[t] || {};
  var l = [1, 2, 3, 4, 5, 6, 7].filter(function (j) { return H[j] && H[j].length; });
  if (!l.length) return '<b>Fermé pour le moment</b>';
  var f = function (x) { return x.replace(/^0/, '').replace(':', 'h').replace('h00', 'h'); };
  return l.map(function (j) { return '<span class="small"><b>' + J[j] + '</b> · ' + H[j].map(function (c) { return f(c[0]) + ' – ' + f(c[1]); }).join(' et ') + '</span>'; }).join('');
}
function clubInfos() {
  return '<section class="card stack" style="gap:6px"><span class="eyebrow">Le club</span><b style="font-size:17px">CLOCA Tennis</b><span class="mut">' + esc(reg('club_adresse', '81 rue de Saint-Germain, 78260 Achères')) + '</span>' +
    '<a class="btn" style="margin-top:6px" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(reg('club_adresse', '81 rue de Saint-Germain, 78260 Achères')) + '">' + ic('pin', 18, '#fff') + 'Itinéraire</a></section>' +
    '<div id="presence"></div><section class="card stack" style="gap:6px"><span class="eyebrow">Club house</span>' + horairesTexte('clubhouse') + '<a class="btn ghost" href="tel:' + esc(String(reg('club_tel', '01 39 11 69 47')).replace(/\s/g, '')) + '">' + esc(reg('club_tel', '01 39 11 69 47')) + '</a></section>' +
    '<section class="card stack" style="gap:6px"><span class="eyebrow">Coordinateur sportif</span><b>' + esc(reg('coord_nom', 'Dorian')) + '</b><a class="btn" target="_blank" rel="noopener" href="https://wa.me/' + WA_CLUB + '">WhatsApp</a>' +
    '<div class="grid2"><a class="btn line" href="tel:+' + WA_CLUB + '">Appeler</a><a class="btn line" href="sms:+' + WA_CLUB + '">SMS</a></div></section>' +
    '<section class="card stack" style="gap:6px"><span class="eyebrow">Installer l\'appli</span><span class="small"><b>iPhone</b> : dans Safari, bouton Partager, puis « Sur l\'écran d\'accueil ».<br><b>Android</b> : dans Chrome, menu ⋮, puis « Installer l\'application ». Sur Samsung (Internet) : menu ≡, « Ajouter la page à », « Installer en tant qu\'application Web ».</span></section>' +
    suivre() + '<p class="mut xs" style="text-align:center"><a href="confidentialite.html" style="color:var(--mut)">Politique de confidentialité</a></p>';
}
// Petites annonces : recherche de partenaire et matériel à vendre, validées par le club.
// L'auteur choisit lui-même comment on le contacte (messages dans l'appli, numéro, WhatsApp) : les adhérents se mettent
// en relation directement. Numéro visible seulement des adhérents connectés et tant que l'annonce est en ligne (règle en base).
var AN = { liste: null, type: 'partenaire', form: null, f: {}, contacts: {} };
function photoUrl(p) { return p ? SUPA_URL + '/storage/v1/object/public/annonces/' + p.split('/').map(encodeURIComponent).join('/') : ''; }
// Compte jeune (mineur avec son propre téléphone) : ni message privé, ni numéro, ni WhatsApp
function estCompteJeune() { return !!S.jeune; } // fixé par la base (suis_compte_jeune), chargé avec les annonces
function annonceDirecte(a) { return !!(a.contact_appli || a.contact_tel || a.contact_wa); }
function chargerAnnonces() {
  var jeune = S.user && S.jeune == null ? q(sb.rpc('suis_compte_jeune')).then(function (j) { S.jeune = !!j; }).catch(function () { S.jeune = false; }) : Promise.resolve();
  return jeune.then(function () { return Promise.all([
    q(sb.from('annonces').select('id, num, type, created_at, cree_par, prenom, titre, niveau, dispo, prix, description, image_path, images, statut, expire_le, contact_appli, contact_tel, contact_wa, personne_id').in('statut', ['attente', 'publiee']).order('created_at', { ascending: false })),
    S.user && !estCompteJeune() ? q(sb.rpc('annonces_contacts')).catch(function () { return []; }) : Promise.resolve([]),
    // Mini fiche du joueur concerné par une recherche de partenaire (adhérents connectés seulement)
    S.user ? q(sb.rpc('annonces_joueurs')).catch(function () { return []; }) : Promise.resolve([])
  ]); }).then(function (r) {
    AN.liste = r[0] || []; AN.contacts = {};
    (r[1] || []).forEach(function (c) { AN.contacts[c.annonce_id] = c; });
    var js = {}; (Array.isArray(r[2]) ? r[2] : []).forEach(function (j) { js[j.annonce_id] = j; });
    AN.liste.forEach(function (a) { if (js[a.id]) a.joueur = js[a.id]; });
    return AN.liste;
  });
}
function moyensTexte(a) {
  var m = [];
  if (a.contact_appli) m.push('messages dans l\'appli'); if (a.contact_tel) m.push('numéro affiché'); if (a.contact_wa) m.push('WhatsApp');
  return m.length ? m.join(' · ') : 'mise en relation par le club';
}
function blocContact(a) {
  var c = AN.contacts[a.id] || {}, qui = a.type === 'partenaire' ? a.prenom : c.prenom || 'le vendeur';
  if (!S.user) return '<a class="btn line" href="#/profil">Connecte-toi pour contacter ' + esc(qui) + '</a>';
  if (estCompteJeune()) return '<div class="small" style="background:var(--soft);border-radius:12px;padding:10px 12px">' + ic('lock', 16) + ' <b>Compte jeune</b> : pour contacter ' + esc(qui) + ', demande à un parent depuis son compte.</div>';
  if (!annonceDirecte(a)) {
    var wa = function (t) { return 'https://wa.me/' + WA_CLUB + '?text=' + encodeURIComponent(t); };
    return '<a class="btn" target="_blank" rel="noopener" href="' + esc(wa(a.type === 'vente' ? 'Bonjour, je suis intéressé(e) par l\'annonce n°' + a.num + ' : ' + a.titre + '. Pouvez-vous me mettre en relation ?' : 'Bonjour, je suis intéressé(e) par la demande de partenaire n°' + a.num + ' (' + a.prenom + ', ' + a.niveau + '). Pouvez-vous nous mettre en relation ?')) + '">Me mettre en relation</a>';
  }
  var tel = c.tel && telWa(c.tel), h = '<div class="stack" style="gap:8px;margin-top:2px">';
  if (a.contact_appli) h += '<button class="btn" data-anmsg="' + a.id + '">' + ic('chat', 18, '#fff') + 'Envoyer un message</button>';
  var bas = [];
  if (a.contact_tel && tel) bas.push('<a class="btn line" href="tel:+' + tel + '">' + ic('phone', 17) + 'Appeler</a>');
  if (a.contact_wa && tel) bas.push('<a class="btn line" target="_blank" rel="noopener" href="https://wa.me/' + tel + '?text=' + encodeURIComponent('Bonjour, je te contacte pour ton annonce n°' + a.num + (a.titre ? ' (' + a.titre + ')' : '') + ' sur l\'appli CLOCA Tennis.') + '">' + ic('wa', 17) + 'WhatsApp</a>');
  if (bas.length) h += bas.length > 1 ? '<div class="grid2">' + bas.join('') + '</div>' : bas[0];
  if (a.contact_tel && c.tel) h += '<span class="small" style="text-align:center">' + ic('phone', 14, 'var(--mut)') + ' ' + esc(qui.charAt(0).toUpperCase() + qui.slice(1)) + ' : <b>' + esc(c.tel) + '</b></span>';
  return h + '</div>';
}
function carteAnnonce(a, opts) {
  var h = '<section class="card stack" style="gap:6px">', c = AN.contacts[a.id] || {};
  if (a.type === 'vente') {
    var imgs = (a.images && a.images.length ? a.images : a.image_path ? [a.image_path] : []);
    if (imgs.length) h += carrousel(imgs);
    h += '<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><b>' + esc(a.titre) + '</b>' + (a.prix ? '<span class="badge" style="background:var(--ac);color:#fff">' + esc(a.prix) + '</span>' : '') + '</div>' +
      (a.description ? '<span class="mut small" style="white-space:pre-line">' + esc(a.description) + '</span>' : '');
  } else {
    var j = a.joueur; // fiche liée (profil_joueur) : rempli par la base quand l'annonce est faite pour un membre de la famille
    h += j ? '<a href="#/joueur/' + a.personne_id + '" style="display:flex;justify-content:space-between;align-items:center;gap:8px;text-decoration:none;color:inherit"><span class="stack" style="gap:2px"><b>' + esc(j.prenom + (j.initiale ? ' ' + j.initiale + '.' : '')) + '</b><span class="mut xs">' + [ageTxt(j.age), j.classement_fft ? 'FFT ' + j.classement_fft : ''].filter(Boolean).map(esc).join(' · ') + '</span></span><span style="display:flex;gap:6px;align-items:center">' + nivClubBadge(j.niveau_club) + ic('next', 16, 'var(--mut)') + '</span></a>'
      : '<div style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(a.prenom) + '</b>' + (NIV[a.niveau] ? niveauBadge(a.niveau) : '<span class="badge" style="background:var(--soft);color:var(--tx)">' + esc(a.niveau) + '</span>') + '</div>';
    h += '<span class="mut small">' + esc(a.dispo) + '</span>' + (a.description ? '<span class="small" style="white-space:pre-line">' + esc(a.description) + '</span>' : '');
  }
  h += '<span class="mut xs">Annonce n°' + a.num + ' · ' + esc(fmtCourt(new Date(a.created_at))) + (a.type === 'vente' && c.prenom ? ' · ' + esc(c.prenom) : '') + '</span>';
  if (opts.statut) h += '<span><span class="badge" style="background:' + (a.statut === 'attente' ? 'var(--soft)' : 'var(--ok)') + ';color:' + (a.statut === 'attente' ? 'var(--tx)' : '#fff') + '">' + (a.statut === 'attente' ? 'En attente de validation' : 'Publiée jusqu\'au ' + esc(fmtCourt(new Date(a.expire_le + 'T12:00:00')))) + '</span></span>' +
    '<span class="xs mut">On te contacte par : ' + esc(moyensTexte(a)) + '</span>';
  if (opts.contact) h += blocContact(a);
  if (opts.retirer) h += '<button class="btn line" data-anstat="' + a.id + '|close">Retirer mon annonce</button>';
  return h + '</section>';
}
function clubAnnonces(box) {
  if (AN.form) return formAnnonce(box);
  box.innerHTML = '<div class="skel"></div>';
  chargerAnnonces().then(function (l) {
    var moi = S.user && !S.apercu ? S.user.id : null; // validation et gestion : espace gestion
    var pub = l.filter(function (a) { return a.statut === 'publiee' && a.type === AN.type; });
    var h = '';
    var mes = moi ? l.filter(function (a) { return a.cree_par === moi; }) : [];
    if (mes.length) h += '<div class="dayhead">Mes annonces</div>' + mes.map(function (a) { return carteAnnonce(a, { statut: true, retirer: true }); }).join('');
    h += '<div class="chips" style="margin-top:6px"><button class="chip ' + (AN.type === 'partenaire' ? 'on' : '') + '" data-antype="partenaire">Recherche de partenaire</button><button class="chip ' + (AN.type === 'vente' ? 'on' : '') + '" data-antype="vente">Matériel à vendre</button></div>';
    h += pub.length ? pub.map(function (a) { return carteAnnonce(a, { contact: a.cree_par !== moi }); }).join('')
      : '<section class="card empty">' + (AN.type === 'vente' ? 'Aucun article à vendre pour le moment.' : 'Aucune demande pour le moment. Sois le premier à en déposer une !') + '</section>';
    h += '<button class="btn" id="an-new">' + (AN.type === 'vente' ? 'Vendre du matériel' : 'Déposer une demande de partenaire') + '</button>' +
      '<p class="mut xs" style="text-align:center">Tu contactes directement l\'auteur, par les moyens qu\'il a choisis. Un problème ? Bouton « Signaler » dans la conversation. Les annonces restent en ligne ' + (reg('annonces_duree') || 60) + ' jours.</p>';
    box.innerHTML = h;
    Array.prototype.forEach.call(box.querySelectorAll('[data-antype]'), function (b) { b.onclick = function () { AN.type = b.dataset.antype; clubAnnonces(box); }; });
    $('an-new').onclick = function () { if (!S.user) return go('#/profil'); AN.form = AN.type; AN.f = {}; clubAnnonces(box); };
    Array.prototype.forEach.call(box.querySelectorAll('[data-anstat]'), function (b) {
      b.onclick = function () {
        var x = b.dataset.anstat.split('|');
        if (x[1] === 'close' && !confirm('Retirer cette annonce ? Ton numéro ne sera plus affiché.')) return;
        q(sb.from('annonces').update({ statut: x[1] }).eq('id', x[0])).then(function () { toast('Annonce retirée'); clubAnnonces(box); }).catch(function () { toast('Action impossible'); });
      };
    });
    // Message privé : la base crée (ou retrouve) la conversation entre l'acheteur et l'auteur, liée à l'annonce
    Array.prototype.forEach.call(box.querySelectorAll('[data-anmsg]'), function (b) {
      b.onclick = function () {
        b.disabled = true;
        q(sb.rpc('annonce_discussion', { p_annonce: b.dataset.anmsg })).then(function (id) {
          return chargerDiscussions().then(function () { go('#/discussion/' + id); });
        }).catch(function () { b.disabled = false; toast('Conversation impossible pour le moment'); });
      };
    });
  }).catch(function () { box.innerHTML = '<section class="card empty">Impossible de charger les annonces pour le moment.</section>'; });
}
// Photos d'une annonce : on fait défiler du doigt (ou avec les flèches sur ordinateur)
function carrousel(imgs) {
  return '<div class="carou"><div class="car-l">' + imgs.map(function (p, i) { return '<img src="' + esc(photoUrl(p)) + '" alt="Photo ' + (i + 1) + '" loading="lazy">'; }).join('') + '</div>' +
    (imgs.length > 1 ? '<button class="car-b g" data-car="-1" aria-label="Photo précédente">‹</button><button class="car-b d" data-car="1" aria-label="Photo suivante">›</button>' +
      '<span class="car-n">1 / ' + imgs.length + '</span><div class="car-dots">' + imgs.map(function (p, i) { return '<span class="' + (i ? '' : 'on') + '"></span>'; }).join('') + '</div>' : '') + '</div>';
}
document.addEventListener('scroll', function (e) {
  var l = e.target; if (!l.classList || !l.classList.contains('car-l')) return;
  var c = l.parentNode, i = Math.round(l.scrollLeft / l.clientWidth), n = l.children.length;
  var t = c.querySelector('.car-n'); if (t) t.textContent = (i + 1) + ' / ' + n;
  Array.prototype.forEach.call(c.querySelectorAll('.car-dots span'), function (d, k) { d.className = k === i ? 'on' : ''; });
}, true);
document.addEventListener('click', function (e) {
  var az = e.target.closest && e.target.closest('[data-affzoom]');
  if (az) { e.preventDefault(); zoomAffiche(az.dataset.affzoom, az.dataset.afftitre); return; }
  var b = e.target.closest && e.target.closest('[data-car]'); if (!b) return;
  var l = b.parentNode.querySelector('.car-l'); l.scrollBy({ left: +b.dataset.car * l.clientWidth, behavior: 'smooth' });
});
function reduirePhoto(fichier) {
  return new Promise(function (ok, ko) {
    var img = new Image(), url = URL.createObjectURL(fichier);
    img.onload = function () {
      var r = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(function (b) { b ? ok(b) : ko(new Error('photo')); }, 'image/jpeg', 0.82);
    };
    img.onerror = function () { ko(new Error('photo')); };
    img.src = url;
  });
}
// Réglages de contact retenus par compte (pré-remplissent la prochaine annonce, comme le mémo du cordage)
function chargerPrefsAnnonce() {
  if (!S.user) return Promise.resolve(null);
  return q(sb.from('annonce_prefs').select('contact_appli, contact_tel, contact_wa, tel').eq('user_id', S.user.id).maybeSingle()).catch(function () { return null; });
}
// Recherche de partenaire : on choisit pour qui (soi ou un enfant) ; la fiche joueur donne prénom, âge et niveau club.
// « Quelqu'un d'autre » garde l'ancienne saisie libre (prénom + niveau).
function quiAnnonce(F) {
  var pers = (S.pers || []).filter(function (p) { return p.foyer_id || S.pers.length === 1; });
  if (F.qui == null) F.qui = pers.length ? pers[0].id : '';
  var p = pers.filter(function (x) { return x.id === F.qui; })[0];
  var h = pers.length ? '<label class="f">Pour qui ?<select class="f" id="an-qui">' + pers.map(function (x) { return '<option value="' + x.id + '"' + (x.id === F.qui ? ' selected' : '') + '>' + esc(x.prenom) + (S.compte && S.compte.personne_id === x.id ? ' (moi)' : '') + '</option>'; }).join('') + '<option value=""' + (!F.qui ? ' selected' : '') + '>Quelqu\'un d\'autre</option></select></label>' : '';
  if (p) return h + '<div class="f stack" style="gap:6px;background:var(--soft);border-radius:14px;padding:12px 14px"><span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:15px">' + esc(p.prenom + ' ' + p.nom.charAt(0) + '.') + '</b>' + nivClubBadge(p.niveau_club) + '</span>' +
    '<span class="mut xs" style="font-weight:400">Les adhérents verront sa fiche joueur (âge, niveau, classement FFT, CLOC\'ARENA). Le niveau est celui fixé par l\'équipe.</span></div>';
  return h + '<label class="f">Prénom<input class="f" data-anf="prenom" maxlength="40" autocomplete="given-name" value="' + esc(F.prenom || '') + '"></label>' +
    '<label class="f">Niveau<select class="f" data-anf="niveau"><option value="">Choisir…</option>' + NIVEAUX.concat(['Adulte / autre']).map(function (n) { return '<option' + (F.niveau === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>';
}
function formAnnonce(box) {
  var v = AN.form === 'vente', F = AN.f, jeune = estCompteJeune();
  if (!F._init) {
    F._init = true; F.appli = !jeune; F.tel = false; F.wa = false;
    chargerPrefsAnnonce().then(function (m) {
      if (!m || jeune || AN.form === null) return;
      F.appli = !!m.contact_appli; F.tel = !!m.contact_tel; F.wa = !!m.contact_wa; F.contact = F.contact || m.tel || ''; F.memo = true;
      formAnnonce(box);
    });
  }
  var champ = function (k, label, attrs, ta) { return '<label class="f">' + label + (ta ? '<textarea class="f" data-anf="' + k + '" ' + attrs + '>' + esc(F[k] || '') + '</textarea>' : '<input class="f" data-anf="' + k + '" ' + attrs + ' value="' + esc(F[k] || '') + '">') + '</label>'; };
  var caseC = function (id, k, titre, aide) { return '<label class="check" style="min-height:0;padding:4px 0"><input type="checkbox" id="' + id + '"' + (F[k] ? ' checked' : '') + '><span><b>' + titre + '</b><br><span class="mut xs">' + aide + '</span></span></label>'; };
  var numero = F.tel || F.wa;
  var moyens = jeune
    ? '<div class="f" id="an-moyens"><b style="font-size:15px">Comment te contacter ?</b><span class="small" style="background:var(--soft);border-radius:12px;padding:10px 12px;font-weight:400">' + ic('lock', 16) + ' <b>Compte jeune</b> : ton numéro n\'est jamais affiché et personne ne peut t\'écrire en privé. Le club fait la mise en relation avec tes parents.</span></div>'
    : '<div class="f stack" id="an-moyens" style="gap:2px;border:1px solid var(--bd);border-radius:14px;padding:12px 14px"><b style="font-size:15px">Comment veux-tu être contacté ?</b><span class="mut xs" style="font-weight:400;margin-bottom:4px">Les adhérents connectés te contactent directement, sans passer par le club.</span>' +
      caseC('an-appli', 'appli', 'Messages dans l\'appli', 'Recommandé : ton numéro reste caché.') +
      caseC('an-tel', 'tel', 'Afficher mon numéro', 'Bouton « Appeler » sous l\'annonce.') +
      caseC('an-wa', 'wa', 'Bouton WhatsApp', 'Créé à partir de ton numéro, rien d\'autre à faire.') +
      (numero ? champ('contact', 'Mon numéro <span class="mut" style="font-weight:400">(visible des adhérents connectés tant que l\'annonce est en ligne)</span>', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="40" placeholder="06 12 34 56 78"') : '') +
      '<label class="check" style="min-height:0;padding:8px 0 0;border-top:1px solid var(--bd);margin-top:6px"><input type="checkbox" id="an-memo"' + (F.memo ? ' checked' : '') + '><span class="small">Retenir ces choix pour mes prochaines annonces</span></label></div>';
  box.innerHTML = '<section class="card stack" style="gap:12px"><b style="font-size:17px">' + (v ? 'Vendre du matériel' : 'Chercher un partenaire') + '</b>' +
    (v ? champ('titre', 'Quoi ?', 'maxlength="80" placeholder="Ex. Raquette Babolat Pure Drive 26"') + champ('prix', 'Prix', 'maxlength="30" placeholder="Ex. 40 €"') +
      champ('description', 'Description (facultatif)', 'maxlength="600" placeholder="État, taille, tension…"', true) +
      '<div class="f">Photos (facultatif, jusqu\'à 6)<div id="an-ph" class="an-ph"></div><label class="btn line" style="margin-top:6px">+ Ajouter des photos<input type="file" accept="image/*" multiple id="an-photo" hidden></label></div>'
      : quiAnnonce(F) +
      champ('dispo', 'Mes disponibilités', 'maxlength="140" placeholder="Ex. mercredi après-midi, samedi matin"') +
      champ('description', 'Message (facultatif)', 'maxlength="600" placeholder="Ex. je cherche quelqu\'un pour m\'entraîner"', true)) +
    moyens +
    '<label class="check"><input type="checkbox" id="an-ok"' + (F.ok ? ' checked' : '') + '><span>J\'accepte que mon annonce soit publiée dans l\'appli après validation par le club' + (jeune ? '.' : ', et que les adhérents connectés me contactent par les moyens cochés. Je peux retirer l\'annonce à tout moment : mon numéro disparaît avec elle.') + '</span></label>' +
    '<button class="btn" id="an-go">Envoyer</button><button class="btn line" id="an-back">Annuler</button></section>';
  Array.prototype.forEach.call(box.querySelectorAll('[data-anf]'), function (i) { i.oninput = i.onchange = function () { F[i.dataset.anf] = i.value; }; });
  if ($('an-qui')) $('an-qui').onchange = function () { F.qui = this.value; formAnnonce(box); };
  // Cocher « numéro » ou « WhatsApp » fait apparaître le champ du numéro
  [['an-appli', 'appli'], ['an-tel', 'tel'], ['an-wa', 'wa'], ['an-memo', 'memo'], ['an-ok', 'ok']].forEach(function (x) {
    if ($(x[0])) $(x[0]).onchange = function () { var avant = F.tel || F.wa; F[x[1]] = this.checked; if ((F.tel || F.wa) !== avant) { formAnnonce(box); if ($('an-moyens')) $('an-moyens').scrollIntoView({ block: 'nearest' }); } };
  });
  AN.photos = AN.photos || [];
  var majPhotos = function () {
    if (!$('an-ph')) return;
    $('an-ph').innerHTML = AN.photos.map(function (f, i) { return '<span class="th"><img src="' + URL.createObjectURL(f) + '" alt=""><button type="button" data-phx="' + i + '" aria-label="Retirer la photo">×</button></span>'; }).join('');
    Array.prototype.forEach.call($('an-ph').querySelectorAll('[data-phx]'), function (b) { b.onclick = function () { AN.photos.splice(+b.dataset.phx, 1); majPhotos(); }; });
  };
  if ($('an-photo')) $('an-photo').onchange = function () {
    var l = Array.prototype.slice.call(this.files || []);
    if (AN.photos.length + l.length > 6) toast('6 photos maximum');
    AN.photos = AN.photos.concat(l).slice(0, 6); this.value = ''; majPhotos();
  };
  majPhotos();
  $('an-back').onclick = function () { AN.form = null; AN.photos = []; clubAnnonces(box); };
  $('an-go').onclick = function () {
    var t = function (k) { return String(F[k] || '').trim(); };
    if (v && !t('titre')) return toast('Indique ce que tu vends');
    var qui = !v && F.qui ? S.pers.filter(function (x) { return x.id === F.qui; })[0] : null;
    if (qui) { F.prenom = qui.prenom; F.niveau = qui.niveau_club || qui.niveau_arena || 'Adulte / autre'; }
    if (!v && (!t('prenom') || !t('niveau') || !t('dispo'))) return toast(qui ? 'Indique tes disponibilités' : 'Prénom, niveau et disponibilités sont nécessaires');
    if (!jeune && !F.appli && !F.tel && !F.wa) return toast('Choisis au moins un moyen d\'être contacté');
    if ((F.tel || F.wa) && !telWa(t('contact'))) return toast('Vérifie le numéro de téléphone');
    if (!$('an-ok').checked) return toast('Coche la case d\'accord');
    var moyens = { contact_appli: !jeune && !!F.appli, contact_tel: !jeune && !!F.tel, contact_wa: !jeune && !!F.wa, contact: (F.tel || F.wa) && !jeune ? t('contact') : null };
    var row = Object.assign(v ? { type: 'vente', titre: t('titre'), prix: t('prix') || null, description: t('description') || null }
      : { type: 'partenaire', prenom: t('prenom'), niveau: t('niveau'), dispo: t('dispo'), description: t('description') || null, personne_id: qui ? qui.id : null }, moyens);
    $('an-go').disabled = true;
    // Mémo : enregistré si la case est cochée, oublié si elle est décochée
    var memo = jeune ? Promise.resolve() : F.memo
      ? q(sb.from('annonce_prefs').upsert({ user_id: S.user.id, contact_appli: moyens.contact_appli, contact_tel: moyens.contact_tel, contact_wa: moyens.contact_wa, tel: moyens.contact })).catch(function () { })
      : q(sb.from('annonce_prefs').delete().eq('user_id', S.user.id)).catch(function () { });
    var chemins = [], base = Date.now();
    var photo = (v ? AN.photos : []).reduce(function (pr, f, i) {
      return pr.then(function () { return reduirePhoto(f); }).then(function (blob) {
        var chemin = S.user.id + '/' + base + '-' + i + '.jpg';
        return sb.storage.from('annonces').upload(chemin, blob, { contentType: 'image/jpeg' }).then(function (r) { if (r.error) throw r.error; chemins.push(chemin); });
      });
    }, Promise.resolve()).then(function () { if (chemins.length) { row.images = chemins; row.image_path = chemins[0]; } });
    Promise.all([photo, memo]).then(function () { return q(sb.from('annonces').insert(row)); }).then(function () {
      AN.form = null; AN.photos = []; AN.type = row.type;
      toast(S.isStaff ? 'Annonce publiée' : 'Merci ! Ton annonce sera visible après validation par le club.');
      clubAnnonces(box);
    }).catch(function () { toast('Envoi impossible, réessaie'); $('an-go').disabled = false; });
  };
}

// ---------- Événement ----------
function pageEvenement(id) {
  var e = (S.evts || []).filter(function (x) { return x.id === id; })[0];
  if (e && e.fete_edition && (S.fetes || []).some(function (f) { return f.edition === e.fete_edition; })) return pageFete(e.fete_edition);
  if (!e) return '<div class="pagehead">' + backLink('#/club/evenements', 'Vie du club') + '</div><main><section class="card empty">Événement introuvable.</section></main>';
  var d = new Date(e.debut), fin = e.fin ? new Date(e.fin) : null;
  var multi = fin && isoJour(fin) !== isoJour(d);
  var h = '<div class="darkhead"><div class="wrap">' + backLink(e.type === 'seance' ? '#/agenda' : '#/club/evenements', e.type === 'seance' ? 'Mon agenda' : 'Vie du club', true) +
    '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">' + evGroupes(e).gs.map(groupeBadge).join('') + (e.statut === 'annule' ? '<span class="badge" style="background:var(--ko);color:#fff">Annulé</span>' : '') + '</div>' +
    '<h1 style="margin-top:8px">' + esc(e.titre) + '</h1><div class="stack small" style="gap:4px;margin-top:10px;color:#dbe4ec">' +
    '<span>' + (multi ? 'Du ' + esc(fmtJour(d).toLowerCase()) + ' au ' + esc(fmtJour(fin).toLowerCase()) : esc(fmtJour(d))) + ' · ' + fmtH(d) + (fin ? ' – ' + fmtH(fin) : '') + '</span>' +
    (e.lieu ? '<span>' + esc(e.lieu) + '</span>' : '') + (e.encadrant ? '<span>Encadré par ' + esc(e.encadrant) + '</span>' : '') + '</div></div></div><main>';
  if (e.affiche_url) h += blocAffiche(e.affiche_url, 'Affiche ' + e.titre, 'Affiche : ' + e.titre + ', ' + fmtJour(d));
  if (e.places_max) h += '<section class="card stack" style="gap:8px" id="places"><span class="mut small">Chargement des places…</span></section>';
  if (e.description || e.objectif) h += '<section class="card stack" style="gap:6px"><span class="eyebrow">Au programme</span><span style="white-space:pre-line">' + esc(e.description || e.objectif) + '</span></section>';
  if (e.prix_euros) h += '<section class="card"><span class="mut small">Tarif : <b style="color:var(--tx)">' + esc(String(e.prix_euros).replace('.', ',')) + ' €</b> · paiement au club house</span></section>';
  if (e.inscription_ouverte && e.statut !== 'annule') {
    if (!S.user) h += '<section class="card stack" style="gap:10px"><b>Inscriptions ouvertes</b><span class="mut small">Connecte-toi pour inscrire ta famille.</span><a class="btn" href="#/profil">Me connecter</a></section>';
    else if (eligibles(e).length) h += '<section class="card stack" style="gap:10px" id="insc"><span class="mut small">Chargement…</span></section>';
    else if (S.pers.length) h += '<section class="card"><span class="mut small">Inscription réservée aux joueurs des niveaux concernés' + (evGroupes(e).gs.length ? ' : ' + evGroupes(e).gs.map(function (g) { return esc(String(g.nom).replace("CLOC'ARENA ", '')); }).join(', ') : '') + '.</span></section>';
  }
  if (peutRepondre(e) && eligibles(e).length) h += '<section class="card stack" style="gap:8px"><span class="eyebrow">Ta présence</span><span class="mut small">Préviens le coach à l\'avance : ça l\'aide à préparer la séance.</span>' + boutonsPart(e, eligibles(e)) + '</section>';
  if (!S.apercu && (S.isStaff || evGroupes(e).ids.some(function (g) { return S.gere.indexOf(g) >= 0; }))) h += '<section class="card stack" style="gap:8px" id="coach-vue"><span class="eyebrow">Pour les coachs</span><span class="mut small">Chargement…</span></section>';
  h += '<button class="btn line" id="ics-evt">' + ic('dl', 18) + 'Ajouter à mon agenda</button></main>';
  setTimeout(function () {
    $('ics-evt').onclick = function () { telechargerIcs([{ id: e.id, d: d, f: fin, titre: e.titre, lieu: e.lieu, statut: e.statut, qui: [] }], 'cloca-tennis.ics'); };
    if (e.places_max) q(sb.rpc('nb_inscrits', { evt: e.id })).then(function (n) {
      var reste = Math.max(0, e.places_max - n);
      $('places').innerHTML = '<div style="display:flex;justify-content:space-between"><b>' + n + ' inscrit' + (n > 1 ? 's' : '') + ' sur ' + e.places_max + '</b><b style="color:var(--ac)">' + (reste ? reste + ' place' + (reste > 1 ? 's' : '') + ' restante' + (reste > 1 ? 's' : '') : 'Complet · liste d\'attente') + '</b></div>' +
        '<div style="height:8px;border-radius:4px;background:var(--soft);overflow:hidden"><div style="height:8px;width:' + Math.min(100, Math.round(n / e.places_max * 100)) + '%;background:var(--ac)"></div></div>';
    }).catch(function () { $('places').remove(); });
    if ($('insc')) blocInscription(e);
    lierPart();
    if ($('coach-vue')) vueCoach(e);
    if (e.inscription_ouverte) q(sb.rpc('places_niveaux', { evts: [e.id] })).then(function (l) {
      if (!l || !l.length || !$('places') && !$('insc')) return;
      var html = '<div class="stack" style="gap:4px">' + l.map(function (x) {
        var g = evGroupes(e).gs[evGroupes(e).ids.indexOf(x.groupe_id)], r = Math.max(0, x.places - x.n);
        return '<div style="display:flex;justify-content:space-between" class="small"><span>' + (g ? groupeBadge(g) : 'Niveau') + '</span><b style="color:' + (r ? 'var(--ok)' : 'var(--ac)') + '">' + x.n + '/' + x.places + (r ? ' · ' + r + ' place' + (r > 1 ? 's' : '') : ' · complet') + '</b></div>';
      }).join('') + '</div>';
      var box = $('places');
      if (box) box.insertAdjacentHTML('beforeend', html); else $('insc').insertAdjacentHTML('beforebegin', '<section class="card stack" style="gap:6px"><span class="eyebrow">Places par niveau</span>' + html + '</section>');
    }).catch(function () { });
  });
  return h;
}
function blocInscription(e) {
  var box = $('insc');
  q(sb.from('inscriptions').select('personne_id, statut, paye').eq('evenement_id', e.id)).then(function (ins) {
    var choix = {};
    var dessiner = function () {
      var h = '<span class="eyebrow">Qui inscrire ?</span>';
      eligibles(e).forEach(function (p) {
        var i = ins.filter(function (x) { return x.personne_id === p.id; })[0];
        if (i) h += '<div class="pick"><span class="dot" style="background:' + S.couleur[p.id] + '"></span>' + esc(p.prenom) + '<span class="small" style="margin-left:auto;color:var(--ok)">' + (i.statut === 'attente' ? 'liste d\'attente' : i.statut === 'annule' ? 'annulé' : 'inscrit' + (i.paye ? ' · payé' : '')) + '</span>' +
          (!i.paye ? '<button class="chip" data-desins="' + p.id + '">Annuler</button>' : '') + '</div>';
        else if (blocage(e, p)) h += '<div class="pick" style="cursor:default"><span class="dot" style="background:' + S.couleur[p.id] + '"></span>' + esc(p.prenom) + '<span class="small mut" style="margin-left:auto;text-align:right">' + esc(blocage(e, p)) + '</span></div>';
        else h += '<label class="pick ' + (choix[p.id] ? 'on' : '') + '"><input type="checkbox" data-ins="' + p.id + '" ' + (choix[p.id] ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:var(--ac)">' + esc(p.prenom) + '</label>';
      });
      var n = Object.keys(choix).filter(function (k) { return choix[k]; }).length;
      h += '<button class="btn" id="ins-go" ' + (n ? '' : 'disabled') + '>' + (n ? 'Inscrire ' + S.pers.filter(function (p) { return choix[p.id]; }).map(function (p) { return p.prenom; }).join(' et ') : 'Choisis qui inscrire') + '</button>';
      box.innerHTML = h;
      Array.prototype.forEach.call(box.querySelectorAll('[data-ins]'), function (c) { c.onchange = function () { choix[c.dataset.ins] = c.checked; dessiner(); }; });
      Array.prototype.forEach.call(box.querySelectorAll('[data-desins]'), function (b) {
        b.onclick = function () {
          q(sb.from('inscriptions').delete().eq('evenement_id', e.id).eq('personne_id', b.dataset.desins)).then(function () { toast('Inscription annulée'); return chargerAgenda(); }).then(render).catch(function () { toast('Annulation impossible'); });
        };
      });
      $('ins-go').onclick = function () {
        var rows = Object.keys(choix).filter(function (k) { return choix[k]; }).map(function (k) { return { evenement_id: e.id, personne_id: k, created_by: S.user.id }; });
        $('ins-go').disabled = true;
        q(sb.from('inscriptions').insert(rows)).then(function () { toast('Inscription enregistrée'); return chargerAgenda(); }).then(render).catch(function () { toast('Inscription impossible pour le moment'); $('ins-go').disabled = false; });
      };
    };
    dessiner();
  }).catch(function () { box.innerHTML = '<span class="mut small">Impossible de charger les inscriptions.</span>'; });
}

// Vue coach d'une séance : qui vient, qui est absent, qui n'a pas répondu (ou les inscrits)
function vueCoach(e) {
  var box = $('coach-vue'), ids = evGroupes(e).ids;
  Promise.all([
    ids.length ? q(sb.from('groupe_membres').select('personne_id, personnes(prenom, nom)').in('groupe_id', ids)).catch(function () { return []; }) : Promise.resolve([]),
    q(sb.from('participations').select('personne_id, reponse').eq('evenement_id', e.id)).catch(function () { return []; }),
    q(sb.from('inscriptions').select('personne_id, statut, personnes(prenom, nom)').eq('evenement_id', e.id)).catch(function () { return []; })
  ]).then(function (r) {
    var nom = function (p) { return p ? esc(p.prenom + ' ' + (p.nom || '').charAt(0) + '.') : '?'; };
    var h = '<span class="eyebrow">Pour les coachs</span>';
    if (e.inscription_ouverte) {
      var ins = r[2].filter(function (i) { return i.statut === 'inscrit'; }), att = r[2].filter(function (i) { return i.statut === 'attente'; });
      h += '<b>' + ins.length + ' inscrit' + (ins.length > 1 ? 's' : '') + '</b><span class="small">' + (ins.map(function (i) { return nom(i.personnes); }).join(', ') || '—') + '</span>' +
        (att.length ? '<span class="small mut">Liste d\'attente : ' + att.map(function (i) { return nom(i.personnes); }).join(', ') + '</span>' : '');
    } else {
      var vus = {}, mb = r[0].filter(function (m) { if (vus[m.personne_id]) return false; vus[m.personne_id] = 1; return true; });
      var rep = {}; r[1].forEach(function (x) { rep[x.personne_id] = x.reponse; });
      var oui = mb.filter(function (m) { return rep[m.personne_id] === 'oui'; }), non = mb.filter(function (m) { return rep[m.personne_id] === 'non'; }), sans = mb.filter(function (m) { return !rep[m.personne_id]; });
      h += '<div style="display:flex;gap:14px;flex-wrap:wrap"><b style="color:var(--ok)">✓ ' + oui.length + ' présent' + (oui.length > 1 ? 's' : '') + '</b><b style="color:var(--ko)">✗ ' + non.length + ' absent' + (non.length > 1 ? 's' : '') + '</b></div>' +
        (oui.length ? '<span class="small"><b>Présents :</b> ' + oui.map(function (m) { return nom(m.personnes); }).join(', ') + '</span>' : '') +
        (non.length ? '<span class="small"><b>Absents :</b> ' + non.map(function (m) { return nom(m.personnes); }).join(', ') + '</span>' : '') +
        (sans.length ? '<details class="small mut"><summary style="cursor:pointer">' + sans.length + ' sans réponse ▾</summary><div style="margin-top:4px">' + sans.map(function (m) { return nom(m.personnes); }).join(', ') + '</div></details>' : '');
    }
    box.innerHTML = h;
  });
}

// ---------- Coachs : nom de coach du compte, groupes, notes, missions ----------
function nomCoachCompte() { return (S.compte && S.compte.nom_coach && !S.apercu) ? S.compte.nom_coach : ''; }
function voitGroupe(gid) {
  if (S.apercu) return false;
  if (S.isDir || S.isStaff || S.gere.indexOf(gid) >= 0) return true;
  var nc = nomCoachCompte();
  return !!nc && ((AG && AG.creneaux) || []).some(function (cr) { return cr.groupe_id === gid && encadrePar(cr.encadrant, nc); });
}
function lierAbsenceCours() {
  var maj = function () { return chargerAgenda().then(render); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-absc]'), function (b) {
    b.onclick = function (ev) {
      ev.preventDefault(); ev.stopPropagation(); var x = b.dataset.absc.split('|'); b.disabled = true;
      q(sb.from('absences_cours').insert({ creneau_id: x[0], jour: x[1], personne_id: x[2] })).then(function () { toast('Absence signalée au coach'); return maj(); })
        .catch(function () { toast('Trop tard : le cours a commencé, préviens le coach directement'); b.disabled = false; });
    };
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-absx]'), function (b) {
    b.onclick = function (ev) {
      ev.preventDefault(); ev.stopPropagation(); var x = b.dataset.absx.split('|');
      q(sb.from('absences_cours').delete().eq('creneau_id', x[0]).eq('jour', x[1]).eq('personne_id', x[2])).then(function () { toast('Absence annulée'); return maj(); }).catch(function () { toast('Action impossible'); });
    };
  });
}
function lierAbsenceNg() {
  Array.prototype.forEach.call(document.querySelectorAll('[data-ngabs]'), function (b) {
    b.onclick = function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      var x = b.dataset.ngabs.split('|'), carte = b.parentNode;
      if (carte.querySelector('.ngabs-f')) return;
      b.insertAdjacentHTML('afterend', '<span class="ngabs-f stack" style="gap:6px"><input class="f" placeholder="Motif (facultatif) : malade, sortie scolaire…" maxlength="120"><span style="display:flex;gap:6px"><button class="chip on">Prévenir le club</button><button class="chip">Annuler</button></span></span>');
      var f = carte.querySelector('.ngabs-f'), btns = f.querySelectorAll('button');
      f.onclick = function (e) { e.preventDefault(); e.stopPropagation(); };
      btns[1].onclick = function (e) { e.preventDefault(); e.stopPropagation(); f.remove(); };
      btns[0].onclick = function (e) {
        e.preventDefault(); e.stopPropagation(); btns[0].disabled = true;
        q(sb.from('nextgen_absences').insert({ nextgen_id: x[0], jour: x[1], motif: f.querySelector('input').value.trim() || null }).select('id').single()).then(function (r) {
          sb.functions.invoke('notifier', { body: { mode: 'absence_ng', absence_id: r.id } }).catch(function () { });
          toast('Absence envoyée à la direction'); return chargerAgenda();
        }).then(render).catch(function () { toast('Envoi impossible pour le moment'); btns[0].disabled = false; });
      };
    };
  });
}
// Le double interne : l'appli du tournoi, affichée dans l'appli du club
var DOUBLE_URL = 'https://script.google.com/macros/s/AKfycbw7UgI_ieHq-AXgELH6NHJQVoDMVsF9VK_fxK7oEPGuBGvq1Omye5CNNjZJy5m8j40/exec';
// ---------- Double interne : poules, classement, matchs, dispos et scores ----------
var DB2 = null;
var JOURS_D = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'], MOMENTS = ['Matin', 'Après-midi', 'Soir'];
function chargerDouble(force) {
  if (DB2 && !force) return Promise.resolve(DB2);
  return Promise.all([
    q(sb.from('double_equipes').select('*').order('categorie').order('poule').order('numero')),
    q(sb.from('double_dispos').select('*')),
    q(sb.from('double_resultats').select('*').order('date')),
    q(sb.from('double_reservations').select('*').order('cree_le', { ascending: false })).catch(function () { return []; })
  ]).then(function (r) { DB2 = { eq: r[0] || [], dispos: r[1] || [], res: r[2] || [], resa: r[3] || [] }; return DB2; });
}
// ---------- Réservation d'un terrain pour un match du double ----------
function creneauResa(x) {
  var j = new Date(x.jour + 'T12:00:00'), h = String(x.heure).slice(0, 5).split(':'), hd = +h[0], md = h[1];
  var hh = function (H) { return H + 'h' + (md !== '00' ? md : ''); };
  return j.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + hh(hd) + '–' + hh(hd + 2) + ' · ' + x.terrain;
}
function resasDuMatch(a, b) { return (DB2.resa || []).filter(function (x) { return (x.equipe_a === a.id && x.equipe_b === b.id) || (x.equipe_a === b.id && x.equipe_b === a.id); }); }
function blocResa(a, b) {
  var l = resasDuMatch(a, b), act = l.filter(function (x) { return x.statut === 'confirmee' || x.statut === 'demande'; })[0];
  if (act && act.statut === 'confirmee') return '<div class="resa ok">' + ic('check', 16) + '<span><b>Terrain réservé</b><br>' + esc(creneauResa(act)) + '</span></div>';
  if (act) return '<div class="resa att"><span><b>⏳ Demande envoyée au club</b><br>' + esc(creneauResa(act)) + '</span>' + (S.user && act.cree_par === S.user.id ? '<button class="chip" data-resa-x="' + act.id + '">Annuler</button>' : '') + '</div>';
  var ref = l.filter(function (x) { return x.statut === 'refusee'; })[0];
  return (ref ? '<span class="xs" style="color:var(--ko)">Demande du ' + esc(creneauResa(ref)) + ' refusée' + (ref.motif ? ' : ' + esc(ref.motif) : '') + '</span>' : '') +
    (S.user ? '<button class="btn line" style="min-height:40px" data-resa="' + a.id + '|' + b.id + '">' + ic('cal', 18) + ' Demander une réservation</button>' : '');
}
function formResa(a, b, box) {
  if (!a || !b) return;
  if (S.apercu) return toast('Aperçu : rien n\'est envoyé');
  var terrains = (S.reglages && Array.isArray(S.reglages.terrains_double) && S.reglages.terrains_double.length) ? S.reglages.terrains_double : ['Couvert 1', 'Couvert 2', 'Terre 3', 'Terre 4', 'Quick 5', 'Quick 6', 'Quick 7'];
  var joueurs = [[a.id, 1, a.joueur1], [a.id, 2, a.joueur2], [b.id, 1, b.joueur1], [b.id, 2, b.joueur2]].filter(function (x) { return x[2]; });
  var moiEq = localStorageGet('dbl-eq') || '', moiJ = localStorageGet('dbl-j') || '1';
  // Créneaux du club : toujours à la demi-heure (8h30, 9h30… 20h30, fin max 22h30), comme le paramétrage des terrains
  var heures = []; for (var H = 8; H <= 20; H++) heures.push((H < 10 ? '0' : '') + H + ':30');
  var demain = new Date(); var iso = isoJour(demain);
  modale('<div class="stack" style="gap:12px"><h2 style="margin:0;font-size:21px">Demander une réservation</h2>' +
    '<span class="small"><b>' + esc(nomEq(a)) + '</b><br><span class="mut">contre</span> <b>' + esc(nomEq(b)) + '</b></span>' +
    '<span class="mut small">Créneau de 2 heures, toujours à la demi-heure (8h30, 9h30, 10h30…). Mettez-vous d\'accord à 4 avant d\'envoyer : le club réserve le terrain et vous prévient par notification.</span>' +
    '<label class="f">Jour<input class="f" type="date" id="rs-j" min="' + iso + '"></label>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="f">Début<select class="f" id="rs-h">' + heures.map(function (h) { return '<option' + (h === '10:30' ? ' selected' : '') + '>' + h + '</option>'; }).join('') + '</select></label><label class="f">Fin<input class="f" id="rs-f" disabled></label></div>' +
    '<label class="f">Terrain<select class="f" id="rs-t">' + terrains.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select></label>' +
    '<label class="f">Je suis<select class="f" id="rs-m"><option value="">Choisir…</option>' + joueurs.map(function (x) { var v = x[0] + '|' + x[1]; return '<option value="' + esc(v) + '"' + (x[0] === moiEq && String(x[1]) === moiJ ? ' selected' : '') + '>' + esc(x[2]) + '</option>'; }).join('') + '</select></label>' +
    '<label class="f">Un mot pour le club (facultatif)<input class="f" id="rs-n" maxlength="300" placeholder="Ex. sinon 11h30 possible"></label>' +
    '<label style="display:flex;gap:10px;align-items:flex-start" class="small"><input type="checkbox" id="rs-ok" style="width:20px;height:20px;flex:none;margin-top:1px"> Les 4 joueurs sont d\'accord sur ce jour, cette heure et ce terrain.</label>' +
    '<button class="btn" id="rs-go">Envoyer la demande</button></div>', function () {
    var fin = function () { var h = $('rs-h').value.split(':'); $('rs-f').value = (+h[0] + 2) + ':' + h[1]; };
    $('rs-h').onchange = fin; fin();
    $('rs-go').onclick = function () {
      var j = $('rs-j').value, me = $('rs-m').value;
      if (!j) return toast('Choisis le jour');
      if (j < isoJour(new Date())) return toast('Ce jour est déjà passé');
      if (!me) return toast('Indique qui tu es');
      if (!$('rs-ok').checked) return toast('Mettez-vous d\'accord à 4 avant d\'envoyer');
      var mm = me.split('|'), nomMoi = (joueurs.filter(function (x) { return x[0] + '|' + x[1] === me; })[0] || [])[2] || null;
      localStorageSet('dbl-eq', mm[0]); localStorageSet('dbl-j', mm[1]);
      $('rs-go').disabled = true; $('rs-go').textContent = 'Envoi…';
      q(sb.from('double_reservations').insert({ equipe_a: a.id, equipe_b: b.id, jour: j, heure: $('rs-h').value, terrain: $('rs-t').value, note: $('rs-n').value.trim() || null, demandeur: nomMoi, cree_par: S.user.id }).select('id').single()).then(function (r) {
        sb.functions.invoke('notifier', { body: { mode: 'resa_double', reservation_id: r.id } }).catch(function () { });
        fermerModale(); toast('Demande envoyée au club 👍');
        return chargerDouble(true).then(function () { remplirDouble(box); });
      }).catch(function () { toast('Envoi impossible, réessaie'); $('rs-go').disabled = false; $('rs-go').textContent = 'Envoyer la demande'; });
    };
  });
}
function nomEq(e) { return e ? e.joueur1 + (e.joueur2 ? ' / ' + e.joueur2 : '') : '?'; }
function lireSets(score) { return String(score || '').trim().split(/\s+/).filter(Boolean).map(function (s) { var m = s.split('-'); return [+m[0], +m[1]]; }); }
function classementPoule(cat, poule) {
  var eqs = DB2.eq.filter(function (e) { return e.categorie === cat && e.poule === poule; });
  var t = {}; eqs.forEach(function (e) { t[e.id] = { e: e, j: 0, v: 0, d: 0, pts: 0, sets: 0, jeux: 0 }; });
  DB2.res.filter(function (r) { return r.statut === 'validé' && r.categorie === cat && r.poule === poule; }).forEach(function (r) {
    var g = t[r.gagnant], p = t[r.perdant]; if (!g || !p) return;
    g.j++; p.j++; g.v++; p.d++; g.pts += 2; p.pts += r.forfait ? 0 : 1;
    if (!r.forfait) lireSets(r.score).forEach(function (s, i, all) {
      var tb = i === 2 && all.length === 3 && Math.max(s[0], s[1]) >= 10;
      if (s[0] > s[1]) { g.sets++; p.sets--; } else { g.sets--; p.sets++; }
      if (!tb) { g.jeux += s[0] - s[1]; p.jeux += s[1] - s[0]; }
    });
  });
  return Object.keys(t).map(function (k) { return t[k]; }).sort(function (a, b) { return b.pts - a.pts || b.sets - a.sets || b.jeux - a.jeux || a.e.numero - b.e.numero; });
}
// Ordre des matchs conseillé (tourniquet, une équipe exempte si nombre impair)
function ordreMatchs(eqs) {
  var l = eqs.slice(); if (l.length % 2) l.push(null);
  var n = l.length, tours = [];
  for (var t = 0; t < n - 1; t++) {
    var m = [];
    for (var i = 0; i < n / 2; i++) { var a = l[i], b = l[n - 1 - i]; if (a && b) m.push([a, b]); }
    tours.push(m); l.splice(1, 0, l.pop());
  }
  return tours;
}
function disposDe(eq) { return DB2.dispos.filter(function (d) { return d.equipe_id === eq.id; }); }
function creneauxCommuns(e1, e2) {
  // Un créneau n'est « en commun » que si les 4 joueurs ont donné leurs dispos et sont tous libres
  var ds = disposDe(e1).concat(disposDe(e2)), manquants = [];
  [e1, e2].forEach(function (e) { [1, 2].forEach(function (j) { var nom = j === 1 ? e.joueur1 : e.joueur2; if (nom && !disposDe(e).some(function (d) { return d.joueur === j; })) manquants.push(nom); }); });
  var ok = [];
  if (ds.length) for (var k = 0; k < 21; k++) if (ds.every(function (d) { return d.creneaux.charAt(k) === '1'; })) ok.push(k);
  return { ok: manquants.length ? [] : ok, possibles: manquants.length === 1 ? ok : [], manque: manquants.length, manquants: manquants };
}
function scoreValide(sets, forfait) {
  if (forfait) return { ok: true, score: 'forfait' };
  var s = sets.filter(function (x) { return x[0] !== '' && x[1] !== '' && x[0] != null; }).map(function (x) { return [+x[0], +x[1]]; });
  if (s.length < 2) return { ok: false, msg: 'Il faut au moins 2 sets' };
  var setOk = function (a, b) { var hi = Math.max(a, b), lo = Math.min(a, b); return (hi === 6 && lo <= 4) || (hi === 7 && (lo === 5 || lo === 6)); };
  var g = 0;
  for (var i = 0; i < s.length; i++) {
    var a = s[i][0], b = s[i][1];
    if (i === 2) { if (!(Math.max(a, b) >= 10 && Math.abs(a - b) >= 2) && !setOk(a, b)) return { ok: false, msg: 'Super tie-break : 10 points et 2 d\'écart (ex. 10-7)' }; }
    else if (!setOk(a, b)) return { ok: false, msg: 'Set ' + (i + 1) + ' impossible (ex. 6-4, 7-5, 7-6)' };
    if (a > b) g++;
  }
  if (s.length === 2 && g !== 2) return { ok: false, msg: 'À 1 set partout, ajoute le super tie-break' };
  if (s.length === 3 && g !== 2) return { ok: false, msg: 'Les scores sont côté équipe gagnante : elle doit gagner 2 sets' };
  return { ok: true, score: s.map(function (x) { return x[0] + '-' + x[1]; }).join(' ') };
}
function pageDouble() {
  var D = S.dbl = S.dbl || { tab: 'classement', cat: 'Hommes', poule: 1 };
  if (D.tab === 'orga') D.tab = 'classement';
  var tabs = [['classement', 'Classement', 'trophy'], ['matchs', 'Matchs', 'racket'], ['dispos', 'Mes dispos', 'cal'], ['score', 'Envoyer un score', 'check']];
  // La gestion du tournoi (scores à valider, équipes, réservations) se fait uniquement dans l'espace gestion → Double interne.
  setTimeout(function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-dtab]'), function (b) { b.onclick = function () { D.tab = b.dataset.dtab; render(); }; });
    var box = $('dbl-main');
    if (!S.user) { box.innerHTML = '<section class="card stack" style="gap:10px"><b>Connecte-toi pour suivre le double interne</b><a class="btn" href="#/profil">Me connecter</a></section>'; return; }
    chargerDouble().then(function () { remplirDouble(box); }).catch(function () { box.innerHTML = '<section class="card empty">Impossible de charger le tournoi pour le moment.</section>'; });
  });
  return '<div class="darkhead"><div class="wrap">' + backLink('#/accueil', 'Accueil', true) + '<div class="kicker" style="margin-top:8px">TOURNOI INTERNE · SAISON 2026-2027</div><h1>Double interne</h1>' +
    '<div class="cases">' + tabs.map(function (t) { return '<button data-dtab="' + t[0] + '" class="' + (D.tab === t[0] ? 'on' : '') + '">' + ic(t[2], 20) + '<span>' + t[1] + '</span></button>'; }).join('') + '</div></div></div><main id="dbl-main"><div class="skel"></div></main>';
}
function choixPoule(D) {
  var cats = ['Dames', 'Hommes', 'Mixte'].filter(function (c) { return DB2.eq.some(function (e) { return e.categorie === c; }); });
  if (cats.indexOf(D.cat) < 0) D.cat = cats[0];
  var poules = []; DB2.eq.forEach(function (e) { if (e.categorie === D.cat && poules.indexOf(e.poule) < 0) poules.push(e.poule); }); poules.sort(function (a, b) { return a - b; });
  if (poules.indexOf(D.poule) < 0) D.poule = poules[0];
  return '<div class="tuiles t3">' + cats.map(function (c) { var n = DB2.eq.filter(function (e) { return e.categorie === c; }).length; return '<button class="' + (D.cat === c ? 'on' : '') + '" data-dcat="' + c + '"><b>' + c + '</b><span>' + n + ' équipes</span></button>'; }).join('') + '</div>' +
    '<div class="tuiles tp">' + poules.map(function (p) { return '<button class="' + (D.poule === p ? 'on' : '') + '" data-dpoule="' + p + '"><span>Poule</span><b>' + p + '</b></button>'; }).join('') + '</div>';
}
function remplirDouble(box) {
  var D = S.dbl;
  if (!DB2.eq.length) { box.innerHTML = '<section class="card empty">Les poules ne sont pas encore en ligne dans l\'appli du club.<br>En attendant, utilise l\'appli du tournoi.<br><br><a class="btn line" href="' + DOUBLE_URL + '" target="_blank" rel="noopener">Ouvrir l\'appli du tournoi</a></section>'; return; }
  var h = '', apres = function () { };
  if (D.tab === 'classement' || D.tab === 'matchs') {
    h += choixPoule(D);
    if (D.tab === 'classement') {
      var cl = classementPoule(D.cat, D.poule);
      h += '<section class="card tight"><div class="eyebrow" style="padding:12px 0 6px">' + esc(D.cat) + ' · Poule ' + D.poule + '</div><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr class="mut xs" style="text-align:right"><th style="text-align:left;padding:6px 4px">#</th><th style="text-align:left">Équipe</th><th>J</th><th>V</th><th>D</th><th>Sets</th><th>Jeux</th><th>Pts</th></tr></thead><tbody>' +
        cl.map(function (x, i) { return '<tr style="border-top:1px solid var(--line);text-align:right"><td style="text-align:left;padding:8px 4px"><b>' + (i + 1) + '</b></td><td style="text-align:left">' + esc(nomEq(x.e)) + '</td><td>' + x.j + '</td><td>' + x.v + '</td><td>' + x.d + '</td><td>' + (x.sets > 0 ? '+' : '') + x.sets + '</td><td>' + (x.jeux > 0 ? '+' : '') + x.jeux + '</td><td><b>' + x.pts + '</b></td></tr>'; }).join('') +
        '</tbody></table></div></section><p class="mut xs" style="text-align:center">Victoire 2 pts · défaite 1 pt · forfait 0 pt. Égalité : différence de sets, puis de jeux.</p>';
      var att = DB2.res.filter(function (r) { return r.statut === 'en attente' && r.categorie === D.cat && r.poule === D.poule; });
      if (att.length) h += '<section class="card stack" style="gap:6px"><span class="eyebrow">En attente de validation</span>' + att.map(function (r) { return '<span class="small">' + esc(nomEq(eqDe(r.gagnant))) + ' bat ' + esc(nomEq(eqDe(r.perdant))) + ' · ' + esc(r.forfait ? 'forfait' : r.score) + '</span>'; }).join('') + '</section>';
    } else {
      var eqs = DB2.eq.filter(function (e) { return e.categorie === D.cat && e.poule === D.poule; });
      var exempt = eqs.length % 2 === 1;
      h += ordreMatchs(eqs).map(function (tour, ti) {
        var joue = eqs.filter(function (e) { return !tour.some(function (m) { return m[0] === e || m[1] === e; }); })[0];
        return '<div class="dayhead">Tour ' + (ti + 1) + (exempt && joue ? ' · exempt : ' + esc(nomEq(joue)) : '') + '</div>' + tour.map(function (m) {
          var r = DB2.res.filter(function (x) { return x.statut !== 'refusé' && ((x.gagnant === m[0].id && x.perdant === m[1].id) || (x.gagnant === m[1].id && x.perdant === m[0].id)); })[0];
          var cc = creneauxCommuns(m[0], m[1]);
          var bResa = r ? '' : blocResa(m[0], m[1]);
          return '<section class="card stack" style="gap:6px"><b class="small">' + esc(nomEq(m[0])) + '<br><span class="mut">contre</span> ' + esc(nomEq(m[1])) + '</b>' +
            (r ? '<span class="small" style="color:' + (r.statut === 'validé' ? 'var(--ok)' : 'var(--ac)') + ';font-weight:600">' + (r.statut === 'validé' ? '✓ ' : '⏳ ') + esc(nomEq(eqDe(r.gagnant)).split(' / ')[0]) + '… gagne ' + esc(r.forfait ? 'par forfait' : r.score) + (r.statut === 'validé' ? '' : ' · en attente de validation') + '</span>'
              : (cc.manque ? '<span class="xs" style="color:var(--ac);font-weight:600">En attente des dispos de : ' + esc(cc.manquants.join(', ')) + '</span>' +
                  (cc.possibles.length ? '<span class="xs mut">Possible pour ceux qui ont répondu (à confirmer) :</span><span style="display:flex;flex-wrap:wrap;gap:4px">' + cc.possibles.map(function (k) { return '<span class="badge" style="background:transparent;border:1px dashed var(--mut);color:var(--mut)">' + JOURS_D[Math.floor(k / 3)] + ' ' + MOMENTS[k % 3].toLowerCase() + '</span>'; }).join('') + '</span>' : '')
                : '<span class="xs mut">Créneaux en commun (les 4 joueurs) :</span><span style="display:flex;flex-wrap:wrap;gap:4px">' + (cc.ok.length ? cc.ok.map(function (k) { return '<span class="badge" style="background:var(--ok);color:#fff">' + JOURS_D[Math.floor(k / 3)] + ' ' + MOMENTS[k % 3].toLowerCase() + '</span>'; }).join('') : '<span class="xs mut">aucun créneau commun : à caler sur WhatsApp</span>') + '</span>')) + bResa + '</section>';
        }).join('');
      }).join('') + '<p class="mut xs" style="text-align:center">Mettez-vous d\'accord à 4 sur un jour, une heure et un terrain, puis touchez « Demander une réservation » : le club réserve et vous recevez une notification.</p>';
    }
    apres = function () {
      Array.prototype.forEach.call(box.querySelectorAll('[data-dcat]'), function (b) { b.onclick = function () { D.cat = b.dataset.dcat; D.poule = 0; remplirDouble(box); }; });
      Array.prototype.forEach.call(box.querySelectorAll('[data-dpoule]'), function (b) { b.onclick = function () { D.poule = +b.dataset.dpoule; remplirDouble(box); }; });
      Array.prototype.forEach.call(box.querySelectorAll('[data-resa]'), function (b) { b.onclick = function () { var x = b.dataset.resa.split('|'); formResa(eqDe(x[0]), eqDe(x[1]), box); }; });
      Array.prototype.forEach.call(box.querySelectorAll('[data-resa-x]'), function (b) {
        b.onclick = function () {
          if (!confirm('Annuler cette demande de réservation ?')) return;
          q(sb.from('double_reservations').update({ statut: 'annulee' }).eq('id', b.dataset.resaX)).then(function () { toast('Demande annulée'); return chargerDouble(true); }).then(function () { remplirDouble(box); }).catch(function () { toast('Annulation impossible'); });
        };
      });
    };
  } else if (D.tab === 'dispos') {
    var monEq = localStorageGet('dbl-eq') || '', monJ = +(localStorageGet('dbl-j') || 1), eq = eqDe(monEq);
    var dd = eq ? DB2.dispos.filter(function (d) { return d.equipe_id === eq.id && d.joueur === monJ; })[0] : null;
    var grille = (D.grille && D.grilleCle === monEq + monJ) ? D.grille : (dd ? dd.creneaux : '000000000000000000000');
    D.grille = grille; D.grilleCle = monEq + monJ;
    h += '<section class="card stack" style="gap:10px"><label class="f">Mon équipe<select class="f" id="dd-eq"><option value="">Choisir…</option>' + DB2.eq.map(function (e) { return '<option value="' + e.id + '"' + (e.id === monEq ? ' selected' : '') + '>' + esc(e.categorie + ' P' + e.poule + ' · ' + nomEq(e)) + '</option>'; }).join('') + '</select></label>' +
      (eq ? '<div class="grid2">' + [1, 2].filter(function (j) { return j === 1 || eq.joueur2; }).map(function (j) { return '<button class="pick' + (monJ === j ? ' on' : '') + '" data-dj="' + j + '">Je suis ' + esc(j === 1 ? eq.joueur1 : eq.joueur2) + '</button>'; }).join('') + '</div>' : '') + '</section>';
    if (eq) {
      h += '<section class="card stack" style="gap:8px"><span class="eyebrow">Quand es-tu disponible en général ?</span><span class="mut xs">Coche tes créneaux habituels, puis enregistre. Ton partenaire coche les siens de son côté.</span>' +
        '<div style="display:grid;grid-template-columns:52px repeat(3,minmax(0,1fr));gap:6px;align-items:center"><span></span>' + MOMENTS.map(function (m) { return '<span class="xs mut" style="text-align:center">' + m + '</span>'; }).join('') +
        JOURS_D.map(function (j, di) { return '<b class="small">' + j + '</b>' + [0, 1, 2].map(function (mi) { var k = di * 3 + mi, on = grille.charAt(k) === '1'; return '<button class="chip' + (on ? ' on' : '') + '" data-dk="' + k + '" style="min-height:40px;justify-content:center">' + (on ? '✓' : '') + '</button>'; }).join(''); }).join('') + '</div>' +
        '<button class="btn" id="dd-ok">Enregistrer mes dispos</button>' + (dd ? '<span class="mut xs">Dernière mise à jour : ' + esc(fmtCourt(new Date(dd.maj))) + '</span>' : '') + '</section>';
    }
    apres = function () {
      $('dd-eq').onchange = function () { localStorageSet('dbl-eq', this.value); localStorageSet('dbl-j', '1'); D.grille = null; remplirDouble(box); };
      Array.prototype.forEach.call(box.querySelectorAll('[data-dj]'), function (b) { b.onclick = function () { localStorageSet('dbl-j', b.dataset.dj); D.grille = null; remplirDouble(box); }; });
      Array.prototype.forEach.call(box.querySelectorAll('[data-dk]'), function (b) { b.onclick = function () { var k = +b.dataset.dk, g = D.grille.split(''); g[k] = g[k] === '1' ? '0' : '1'; D.grille = g.join(''); remplirDouble(box); }; });
      if ($('dd-ok')) $('dd-ok').onclick = function () {
        if (S.apercu) return toast('Aperçu : rien n\'est enregistré');
        q(sb.from('double_dispos').upsert({ equipe_id: monEq, joueur: monJ, creneaux: D.grille, maj: new Date().toISOString() })).then(function () { toast('Dispos enregistrées'); return chargerDouble(true); }).then(function () { remplirDouble(box); }).catch(function () { toast('Enregistrement impossible'); });
      };
    };
  } else if (D.tab === 'score') {
    var F = D.form = D.form || { g: '', p: '', sets: [['', ''], ['', ''], ['', '']], forfait: false };
    var g = eqDe(F.g), memes = g ? DB2.eq.filter(function (e) { return e.categorie === g.categorie && e.poule === g.poule && e.id !== g.id; }) : [];
    var v = scoreValide(F.sets, F.forfait);
    h += '<section class="card stack" style="gap:10px"><span class="mut small">Juste après le match, <b>un seul joueur</b> envoie le score. Dorian le valide, puis le classement se met à jour.</span>' +
      '<label class="f">Équipe gagnante<select class="f" id="ds-g"><option value="">Choisir…</option>' + DB2.eq.map(function (e) { return '<option value="' + e.id + '"' + (e.id === F.g ? ' selected' : '') + '>' + esc(e.categorie + ' P' + e.poule + ' · ' + nomEq(e)) + '</option>'; }).join('') + '</select></label>' +
      '<label class="f">Équipe perdante<select class="f" id="ds-p"' + (g ? '' : ' disabled') + '><option value="">Choisir…</option>' + memes.map(function (e) { return '<option value="' + e.id + '"' + (e.id === F.p ? ' selected' : '') + '>' + esc(nomEq(e)) + '</option>'; }).join('') + '</select></label>' +
      '<label class="check"><input type="checkbox" id="ds-f"' + (F.forfait ? ' checked' : '') + '><span>Victoire par forfait</span></label>' +
      (F.forfait ? '' : '<div class="f">Score, côté équipe gagnante' + [0, 1, 2].map(function (k) { return '<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><span class="small mut" style="width:96px">' + ['Set 1', 'Set 2', 'Super tie-break'][k] + '</span><input class="f" data-ds="' + k + '-0" type="number" inputmode="numeric" min="0" max="30" value="' + esc(F.sets[k][0]) + '" style="width:70px;text-align:center"><b>–</b><input class="f" data-ds="' + k + '-1" type="number" inputmode="numeric" min="0" max="30" value="' + esc(F.sets[k][1]) + '" style="width:70px;text-align:center"></div>'; }).join('') + '<span class="mut xs" style="display:block;margin-top:6px">Super tie-break seulement à 1 set partout (ex. 10-7).</span></div>') +
      '<span class="small" id="ds-v" style="font-weight:600;color:' + (v.ok ? 'var(--ok)' : 'var(--mut)') + '">' + (v.ok ? '✓ Score correct : ' + esc(v.score) : esc(v.msg || '')) + '</span>' +
      '<button class="btn" id="ds-ok">Envoyer le score</button></section>';
    apres = function () {
      $('ds-g').onchange = function () { F.g = this.value; F.p = ''; remplirDouble(box); };
      $('ds-p').onchange = function () { F.p = this.value; };
      $('ds-f').onchange = function () { F.forfait = this.checked; remplirDouble(box); };
      Array.prototype.forEach.call(box.querySelectorAll('[data-ds]'), function (i) {
        i.oninput = function () { var x = i.dataset.ds.split('-'); F.sets[+x[0]][+x[1]] = i.value; var w = scoreValide(F.sets, F.forfait); $('ds-v').textContent = w.ok ? '✓ Score correct : ' + w.score : (w.msg || ''); $('ds-v').style.color = w.ok ? 'var(--ok)' : 'var(--mut)'; };
      });
      $('ds-ok').onclick = function () {
        var gg = eqDe(F.g), pp = eqDe(F.p), w = scoreValide(F.sets, F.forfait);
        if (!gg || !pp) return toast('Choisis les deux équipes');
        if (!w.ok) return toast(w.msg);
        if (DB2.res.some(function (r) { return r.statut !== 'refusé' && ((r.gagnant === gg.id && r.perdant === pp.id) || (r.gagnant === pp.id && r.perdant === gg.id)); })) return toast('Ce match a déjà un score envoyé');
        if (S.apercu) return toast('Aperçu : rien n\'est enregistré');
        $('ds-ok').disabled = true;
        var moi = S.pers.filter(function (p) { return S.compte && p.id === S.compte.personne_id; })[0];
        q(sb.from('double_resultats').insert({ categorie: gg.categorie, poule: gg.poule, gagnant: gg.id, perdant: pp.id, score: F.forfait ? null : w.score, forfait: F.forfait, saisi_par: S.user.id, saisi_nom: moi ? moi.prenom + ' ' + moi.nom : S.user.email }))
          .then(function () { toast('Score envoyé : en attente de validation'); D.form = null; D.tab = 'classement'; D.cat = gg.categorie; D.poule = gg.poule; return chargerDouble(true); }).then(render)
          .catch(function () { toast('Envoi impossible pour le moment'); $('ds-ok').disabled = false; });
      };
    };
  } else if (D.tab === 'orga') {
    var att2 = DB2.res.filter(function (r) { return r.statut === 'en attente'; }), val = DB2.res.filter(function (r) { return r.statut === 'validé'; }).slice().reverse();
    var ligne = function (r, actions) { return '<section class="card stack" style="gap:6px"><span class="xs mut">' + esc(r.categorie + ' · Poule ' + r.poule + ' · ' + fmtCourt(new Date(r.date)) + (r.saisi_nom ? ' · envoyé par ' + r.saisi_nom : '')) + '</span><span class="small"><b>' + esc(nomEq(eqDe(r.gagnant))) + '</b> bat ' + esc(nomEq(eqDe(r.perdant))) + ' · ' + esc(r.forfait ? 'forfait' : r.score) + '</span><span style="display:flex;gap:6px;flex-wrap:wrap">' + actions + '</span></section>'; };
    h += '<div class="dayhead">À valider (' + att2.length + ')</div>' + (att2.length ? att2.map(function (r) { return ligne(r, '<button class="chip on" data-dv="' + r.id + '|validé">Valider</button><button class="chip" data-dinv="' + r.id + '">Inverser le vainqueur</button><button class="chip" data-dv="' + r.id + '|refusé">Refuser</button>'); }).join('') : '<section class="card empty">Aucun score en attente.</section>') +
      '<div class="dayhead">Validés</div>' + (val.length ? val.slice(0, 30).map(function (r) { return ligne(r, '<button class="chip" data-dv="' + r.id + '|en attente">Remettre en attente</button>'); }).join('') : '<section class="card empty">Aucun score validé.</section>') +
      '';
    apres = function () {
      Array.prototype.forEach.call(box.querySelectorAll('[data-dv]'), function (b) { b.onclick = function () { var x = b.dataset.dv.split('|'); q(sb.from('double_resultats').update({ statut: x[1], traite_le: new Date().toISOString() }).eq('id', x[0])).then(function () { toast(x[1] === 'validé' ? 'Score validé' : x[1] === 'refusé' ? 'Score refusé' : 'Remis en attente'); return chargerDouble(true); }).then(function () { remplirDouble(box); }).catch(function () { toast('Action impossible'); }); }; });
      Array.prototype.forEach.call(box.querySelectorAll('[data-dinv]'), function (b) { b.onclick = function () { var r = DB2.res.filter(function (x) { return x.id === b.dataset.dinv; })[0]; q(sb.from('double_resultats').update({ gagnant: r.perdant, perdant: r.gagnant, score: r.score ? lireSets(r.score).map(function (s) { return s[1] + '-' + s[0]; }).join(' ') : r.score }).eq('id', r.id)).then(function () { toast('Vainqueur inversé'); return chargerDouble(true); }).then(function () { remplirDouble(box); }); }; });
    };
  }
  box.innerHTML = h; apres();
}
function eqDe(id) { return (DB2 && DB2.eq || []).filter(function (e) { return e.id === id; })[0]; }

// Page d'un groupe (coachs et direction) : joueurs, Next Gen et notes
function pageGroupe(gid) {
  var cr = ((AG && AG.creneaux) || []).filter(function (c) { return c.groupe_id === gid; })[0];
  var nom = cr && cr.groupes ? cr.groupes.nom : 'Groupe';
  setTimeout(function () { remplirGroupe(gid); });
  return '<div class="pagehead wrap">' + (enModeCoach() ? backLink('#/coach', 'Mes cours') : backLink('#/agenda', 'Agenda')) + '<h1 style="font-size:26px">' + esc(String(nom).replace(/^.*?·\s*/, '')) + '</h1>' +
    (cr ? '<p class="mut small" style="margin:4px 0 0">' + esc(JOURS[cr.jour_semaine].charAt(0).toUpperCase() + JOURS[cr.jour_semaine].slice(1)) + ' ' + cr.heure_debut.slice(0, 5).replace(':', 'h') + ' – ' + cr.heure_fin.slice(0, 5).replace(':', 'h') + (cr.lieu ? ' · ' + esc(cr.lieu) : '') + (cr.encadrant ? ' · ' + esc(cr.encadrant) : '') + '</p>' : '') + '</div>' +
    '<main id="grp-main"><div class="skel"></div></main>';
}
function remplirGroupe(gid) {
  var box = $('grp-main'); if (!box) return;
  Promise.all([
    q(sb.from('groupe_membres').select('personne_id, personnes(prenom, nom, niveau_arena, date_naissance)').eq('groupe_id', gid)),
    q(sb.from('notes_coach').select('*').eq('groupe_id', gid).order('created_at', { ascending: false })).catch(function () { return []; }),
    q(sb.from('nextgen').select('grade, arrivee, depart, personnes(prenom, nom)').eq('groupe_id', gid)).catch(function () { return []; }),
    q(sb.from('absences_cours').select('jour, personne_id, creneau_id, personnes(prenom, nom), creneaux!inner(groupe_id, heure_debut)').eq('creneaux.groupe_id', gid).gte('jour', isoJour(new Date())).order('jour')).catch(function () { return []; })
  ]).then(function (r) {
    var absG = r[3] || [];
    var mb = (r[0] || []).filter(function (m) { return m.personnes; }).sort(function (a, b) { return a.personnes.prenom.localeCompare(b.personnes.prenom, 'fr'); });
    var notes = r[1] || [], ng = r[2] || [];
    var nomP = function (id) { var m = mb.filter(function (x) { return x.personne_id === id; })[0]; return m ? m.personnes.prenom + ' ' + m.personnes.nom.charAt(0) + '.' : ''; };
    var age = function (d) { if (!d) return ''; var n = new Date(d), t = new Date(); var a = t.getFullYear() - n.getFullYear() - ((t.getMonth() < n.getMonth() || (t.getMonth() === n.getMonth() && t.getDate() < n.getDate())) ? 1 : 0); return a + ' ans'; };
    var parJour = {}; absG.forEach(function (a) { (parJour[a.jour] = parJour[a.jour] || []).push(a); });
    var hAbs = '<section class="card stack" style="gap:6px"><span class="eyebrow">Absences signalées</span>' + (Object.keys(parJour).length ? Object.keys(parJour).sort().map(function (j) {
      return '<div class="small" style="padding:6px 0;border-top:1px solid var(--line)"><b>' + esc(fmtJour(new Date(j + 'T12:00:00'))) + '</b> · ' + parJour[j].length + ' absent' + (parJour[j].length > 1 ? 's' : '') + ' : ' + esc(parJour[j].map(function (a) { return a.personnes ? a.personnes.prenom + ' ' + a.personnes.nom.charAt(0) + '.' : '?'; }).join(', ')) + '</div>';
    }).join('') : '<span class="mut small">Aucune absence signalée pour les prochains cours.</span>') + '</section>';
    var notesOk = S.isDir || coachDuGroupe(gid);
    var h = hAbs + (peutEcrireGroupe(gid) ? formEcrireGroupe(gid) : '') +
      (S.apercu ? '' : '<section class="card stack" id="grp-liens-z" style="gap:10px;display:none"><span class="eyebrow">Liens de discussion</span><div id="grp-liens"></div></section>') + (!notesOk ? '' : '<section class="card stack" style="gap:10px"><span class="eyebrow">Nouvelle note</span>' +
      '<label class="f">Pour<select class="f" id="nt-p"><option value="">Tout le groupe</option>' + mb.map(function (m) { return '<option value="' + m.personne_id + '">' + esc(m.personnes.prenom + ' ' + m.personnes.nom) + '</option>'; }).join('') + '</select></label>' +
      '<label class="f">Séance du (facultatif)<input class="f" type="date" id="nt-j"></label>' +
      '<label class="f">Note<textarea class="f" id="nt-t" rows="3" maxlength="2000" placeholder="Ex. Nicolas : changement de prise en coup droit. Absent les 2 prochaines semaines."></textarea></label>' +
      '<button class="btn" id="nt-ok">Enregistrer la note</button><span class="mut xs">Visible uniquement par les coachs du groupe et la direction sportive.</span></section>');
    if (notesOk) h += '<section class="card stack" style="gap:8px"><span class="eyebrow">Notes (' + notes.length + ')</span>' + (notes.length ? notes.map(function (n) {
      return '<div class="stack" style="gap:2px;padding:8px 0;border-top:1px solid var(--line)"><span class="xs mut">' + esc(n.personne_id ? nomP(n.personne_id) : 'Tout le groupe') + (n.jour ? ' · séance du ' + esc(fmtCourt(new Date(n.jour + 'T12:00:00'))) : '') + ' · ' + esc(n.auteur_nom || '') + ', le ' + esc(fmtCourt(new Date(n.created_at))) + '</span>' +
        '<span class="small" style="white-space:pre-line">' + esc(n.texte) + '</span>' + (n.auteur === S.user.id || S.isDir ? '<button class="chip" data-ntx="' + n.id + '" style="align-self:flex-start;min-height:30px">Supprimer</button>' : '') + '</div>';
    }).join('') : '<span class="mut small">Aucune note pour le moment.</span>') + '</section>';
    if (ng.length) h += '<section class="card stack" style="gap:6px"><span class="eyebrow">Next Gen sur ce cours</span>' + ng.map(function (n) { return '<span class="small"><b>' + esc(n.personnes ? n.personnes.prenom + ' ' + n.personnes.nom : '?') + '</b> · ' + GRADES_NG[n.grade] + ' · ' + n.arrivee.slice(0, 5).replace(':', 'h') + ' – ' + n.depart.slice(0, 5).replace(':', 'h') + '</span>'; }).join('') + '</section>';
    h += '<section class="card tight"><div class="eyebrow" style="padding:12px 0 4px">Joueurs (' + mb.length + ')</div>' + mb.map(function (m) {
      var nb = notes.filter(function (n) { return n.personne_id === m.personne_id; }).length;
      return '<div class="row"><span><b>' + esc(m.personnes.prenom + ' ' + m.personnes.nom) + '</b>' + (nb ? ' <span class="badge" style="background:var(--sun);color:#12304a">' + nb + ' note' + (nb > 1 ? 's' : '') + '</span>' : '') + '</span><span class="mut small">' + [m.personnes.niveau_arena, age(m.personnes.date_naissance)].filter(Boolean).map(esc).join(' · ') +
        ' <button class="chip" data-adxp="' + m.personne_id + '" hidden style="min-height:28px;height:28px;margin-left:6px">Infos</button></span></div>';
    }).join('') + '</section>';
    box.innerHTML = h;
    lierEcrireGroupe(gid);
    if ($('grp-liens')) LiensGroupe.editer($('grp-liens'), gid, { zone: $('grp-liens-z'), sb: sb, q: q, esc: esc, toast: toast, apres: chargerLiensGroupes });
    // Infos ADOC des joueurs : bouton visible seulement pour les rôles autorisés (Rôles et accès) ; la base filtre aussi
    if (window.ADOC_FICHE) q(sb.rpc('adoc_droits')).then(function (d) {
      if (!d || !d.voir || !d.voir.length) return;
      Array.prototype.forEach.call(box.querySelectorAll('[data-adxp]'), function (b) {
        b.hidden = false;
        b.onclick = function () {
          var m = mb.filter(function (x) { return x.personne_id === b.dataset.adxp; })[0];
          modale('<h2 style="margin:0 0 6px;font-size:20px">' + esc(m ? m.personnes.prenom + ' ' + m.personnes.nom : 'Joueur') + '</h2><div id="adx-box"><div class="skel"></div></div>', function () {
            window.ADOC_FICHE($('adx-box'), b.dataset.adxp, { sb: sb, q: q, esc: esc, toast: toast });
          });
        };
      });
    }).catch(function () { });
    if ($('nt-ok')) $('nt-ok').onclick = function () {
      var t = $('nt-t').value.trim(); if (!t) return toast('Écris ta note');
      $('nt-ok').disabled = true;
      q(sb.from('notes_coach').insert({ groupe_id: gid, personne_id: $('nt-p').value || null, jour: $('nt-j').value || null, texte: t, auteur_nom: nomCoachCompte() || (S.isDir ? 'Direction' : S.user.email) })).then(function () { toast('Note enregistrée'); remplirGroupe(gid); })
        .catch(function () { toast('Enregistrement impossible'); $('nt-ok').disabled = false; });
    };
    Array.prototype.forEach.call(box.querySelectorAll('[data-ntx]'), function (b) { b.onclick = function () { q(sb.from('notes_coach').delete().eq('id', b.dataset.ntx)).then(function () { toast('Note supprimée'); remplirGroupe(gid); }); }; });
  }).catch(function () { box.innerHTML = '<section class="card empty">Ce groupe n\'est visible que par ses coachs et la direction.</section>'; });
}
function remplirMissions() {
  var box = $('missions'); if (!box) return;
  q(sb.from('coach_missions').select('*').order('faite_le', { nullsFirst: true }).order('echeance', { nullsFirst: false }).order('created_at', { ascending: false })).then(function (l) {
    l = l || [];
    box.innerHTML = l.length ? l.map(function (x) {
      var retard = !x.faite_le && x.echeance && x.echeance < isoJour(new Date());
      return '<section class="card stack" style="gap:8px;' + (x.faite_le ? 'opacity:.6' : '') + '"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><b>' + esc(x.titre) + '</b>' + (x.faite_le ? '<span class="badge" style="background:var(--ok);color:#fff">Faite</span>' : x.echeance ? '<span class="badge" style="background:' + (retard ? 'var(--ko)' : 'var(--sun)') + ';color:' + (retard ? '#fff' : '#12304a') + '">Avant le ' + esc(fmtCourt(new Date(x.echeance + 'T12:00:00'))) + '</span>' : '') + '</div>' +
        (x.texte ? '<span class="small" style="white-space:pre-line">' + esc(x.texte) + '</span>' : '') + (x.image_url ? '<a href="' + esc(x.image_url) + '" target="_blank" rel="noopener"><img src="' + esc(x.image_url) + '" alt="Pièce jointe de la mission" style="width:100%;border-radius:12px"></a>' : '') +
        (x.lien ? '<a class="btn line" href="' + esc(x.lien) + '" target="_blank" rel="noopener">Ouvrir le lien</a>' : '') +
        '<button class="btn ' + (x.faite_le ? 'line' : '') + '" data-mfait="' + x.id + '|' + (x.faite_le ? '0' : '1') + '">' + (x.faite_le ? 'Remettre à faire' : '✓ C\'est fait') + '</button></section>';
    }).join('') : '<section class="card empty">Aucune mission pour le moment.</section>';
    Array.prototype.forEach.call(box.querySelectorAll('[data-mfait]'), function (b) {
      b.onclick = function () { var x = b.dataset.mfait.split('|'); q(sb.rpc('mission_faite', { m: x[0], fait: x[1] === '1' })).then(function () { toast(x[1] === '1' ? 'Mission faite, merci !' : 'Mission remise à faire'); remplirMissions(); }).catch(function () { toast('Action impossible'); }); };
    });
  }).catch(function () { box.innerHTML = '<section class="card empty">Impossible de charger les missions.</section>'; });
}
function resumeCoach() {
  var el = $('coach-resume'); if (!el) return;
  q(sb.from('coach_missions').select('id').is('faite_le', null)).then(function (l) { if (l && l.length && $('coach-resume')) $('coach-resume').innerHTML = '<b style="color:var(--ac)">' + l.length + ' mission' + (l.length > 1 ? 's' : '') + ' à faire</b>'; }).catch(function () { });
}
// Réseaux sociaux : publications mises en avant par le club
var RESEAUX = { instagram: 'https://www.instagram.com/cloc.acheres.tennis', facebook: 'https://www.facebook.com/ClocaTennis/' };
function remplirReseaux() {
  var box = $('reseaux'); if (!box) return;
  var R = accueilCfg().reseaux; RESEAUX = { instagram: lienSur(R.instagram) || RESEAUX.instagram, facebook: lienSur(R.facebook) || RESEAUX.facebook };
  var boutons = '<div class="grid2"><a class="btn" href="' + RESEAUX.instagram + '" target="_blank" rel="noopener" style="background:linear-gradient(45deg,#f09433,#dc2743,#bc1888)">Instagram</a><a class="btn" href="' + RESEAUX.facebook + '" target="_blank" rel="noopener" style="background:#1877f2">Facebook</a></div>';
  var dessiner = function (l) {
    box.innerHTML = '<section class="card stack" style="gap:10px"><span class="eyebrow">Suivez le club</span>' + (l.length ? '<div style="display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:4px">' + l.map(function (x) {
      return '<a href="' + esc(x.lien) + '" target="_blank" rel="noopener" style="flex:0 0 ' + (l.length > 1 ? '78%' : '100%') + ';scroll-snap-align:start;text-decoration:none;color:inherit" class="stack">' + (x.image_url ? '<img src="' + esc(x.image_url) + '" alt="' + esc(x.legende || 'Publication du club') + '" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px">' : '') + '<span class="small" style="margin-top:6px"><b>' + (x.plateforme === 'facebook' ? 'Facebook' : x.plateforme === 'instagram' ? 'Instagram' : 'À voir') + '</b>' + (x.legende ? ' · ' + esc(x.legende) : '') + '</span></a>';
    }).join('') + '</div>' : '<span class="mut small">Photos, résultats et coulisses du club.</span>') + boutons + '</section>';
  };
  q(sb.from('mises_en_avant').select('*').eq('actif', true).order('ordre').order('created_at', { ascending: false }).limit(6)).then(dessiner).catch(function () { dessiner([]); });
}
// Profil d'un cordage : graphique en toile (0 à 100 sur 6 critères)
var AXES_CORDAGE = [['puissance', 'Puissance'], ['controle', 'Contrôle'], ['confort', 'Confort'], ['effet', 'Prise d\'effet'], ['tension', 'Tenue de tension'], ['durabilite', 'Durabilité']];
var COUL_CORDAGE = ['#c4602f', '#1f9e94'];
function aProfil(c) { return !!(c && c.profil && AXES_CORDAGE.every(function (a) { return c.profil[a[0]] != null; })); }
function radarCordage(liste) {
  var R = 100, pt = function (i, v) { var ang = (-90 + i * 60) * Math.PI / 180; return [Math.cos(ang) * R * v / 100, Math.sin(ang) * R * v / 100]; };
  var poly = function (v) { return AXES_CORDAGE.map(function (a, i) { var p = pt(i, typeof v === 'number' ? v : (+((v || {})[a[0]]) || 0)); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); };
  var h = '<svg viewBox="-185 -150 370 300" role="img" aria-label="Profil du cordage" style="width:100%;max-width:' + (liste.length > 1 ? 420 : 320) + 'px;display:block;margin:0 auto">';
  [20, 40, 60, 80, 100].forEach(function (r) { h += '<polygon points="' + poly(r) + '" fill="none" stroke="var(--line)" stroke-width="1"/>'; });
  AXES_CORDAGE.forEach(function (a, i) { var p = pt(i, 100); h += '<line x1="0" y1="0" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="var(--line)" stroke-width="1"/>'; });
  [40, 80].forEach(function (r) { h += '<text x="3" y="' + (-R * r / 100 + 4) + '" font-size="9" fill="var(--mut)">' + r + '</text>'; });
  liste.forEach(function (c, k) {
    var col = COUL_CORDAGE[k % 2];
    h += '<polygon points="' + poly(c.profil) + '" fill="' + col + '" fill-opacity="0.13" stroke="' + col + '" stroke-width="2.2" stroke-linejoin="round"/>';
    AXES_CORDAGE.forEach(function (a, i) { var v = +c.profil[a[0]]; if (isNaN(v)) return; var p = pt(i, v); h += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5" fill="' + col + '" stroke="#fff" stroke-width="1.5"><title>' + esc(c.nom + ' · ' + a[1] + ' : ' + v) + '</title></circle>'; });
  });
  AXES_CORDAGE.forEach(function (a, i) {
    var p = pt(i, 116), anc = Math.abs(p[0]) < 5 ? 'middle' : p[0] > 0 ? 'start' : 'end';
    var lignes = a[1] === 'Tenue de tension' ? ['Tenue de', 'tension'] : [a[1]];
    if (liste.length === 1 && liste[0].profil[a[0]] != null) lignes.push(String(liste[0].profil[a[0]]));
    var y0 = p[1] + (p[1] > 10 ? 12 : p[1] < -10 ? -4 - 13 * (lignes.length - 1) : 4 - 6.5 * (lignes.length - 1));
    h += '<text text-anchor="' + anc + '" font-size="12" font-weight="600" fill="var(--tx)">' + lignes.map(function (l, k) {
      var val = liste.length === 1 && k === lignes.length - 1 && /^\d+$/.test(l);
      return '<tspan x="' + p[0].toFixed(1) + '" y="' + (y0 + k * 13).toFixed(1) + '"' + (val ? ' fill="' + COUL_CORDAGE[0] + '" font-weight="700"' : '') + '>' + esc(l) + '</tspan>';
    }).join('') + '</text>';
  });
  h += '</svg>';
  if (liste.length > 1) h += '<div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap">' + liste.map(function (c, k) { return '<span class="small" style="display:inline-flex;gap:6px;align-items:center"><span class="dot" style="background:' + COUL_CORDAGE[k % 2] + '"></span><b>' + esc(c.nom) + '</b></span>'; }).join('') + '</div>';
  return h;
}
// Guide des cordages
function pageGuideCordage() {
  setTimeout(function () {
    chargerCordage().then(function () {
      var box = $('guide-c'); if (!box) return;
      var actifs = C.cordages.filter(function (c) { return c.actif; }), avec = actifs.filter(aProfil);
      var cmp = $('guide-cmp');
      if (cmp && avec.length >= 2) {
        var A = S.cmpCord || [avec[0].id, avec[1].id];
        var dessinerCmp = function () {
          var la = avec.filter(function (c) { return c.id === A[0]; })[0] || avec[0], lb = avec.filter(function (c) { return c.id === A[1]; })[0] || avec[1];
          var opts = function (sel) { return avec.map(function (c) { return '<option value="' + c.id + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.nom) + '</option>'; }).join(''); };
          cmp.innerHTML = '<section class="card stack" style="gap:10px"><span class="eyebrow">Comparer deux cordages</span>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><select class="f" id="cmp-a" style="border-left:4px solid ' + COUL_CORDAGE[0] + '">' + opts(la.id) + '</select><select class="f" id="cmp-b" style="border-left:4px solid ' + COUL_CORDAGE[1] + '">' + opts(lb.id) + '</select></div>' +
            radarCordage(la.id === lb.id ? [la] : [la, lb]) + '<span class="mut xs" style="text-align:center">Notes de 0 à 100 données par le club. Touche un point pour voir sa valeur.</span></section>';
          $('cmp-a').onchange = $('cmp-b').onchange = function () { A = S.cmpCord = [$('cmp-a').value, $('cmp-b').value]; dessinerCmp(); };
        };
        dessinerCmp();
      }
      box.innerHTML = actifs.map(function (c) {
        return '<section class="card stack" style="gap:8px"><div style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(c.nom) + '</b><b>' + euros(c.prix) + '</b></div>' +
          (aProfil(c) ? radarCordage([c]) : '') +
          (c.description ? '<span class="small">' + esc(c.description) + '</span>' : '') +
          (c.pour_qui ? '<span class="small"><b>Pour qui :</b> ' + esc(c.pour_qui) + '</span>' : '') +
          (c.sensation ? '<span class="small"><b>Sensations :</b> ' + esc(c.sensation) + '</span>' : '') + '</section>';
      }).join('') || '<section class="card empty">Aucun cordage proposé pour le moment.</section>';
    }).catch(function () { });
  });
  return '<div class="pagehead wrap">' + backLink('#/cordage/deposer', 'Cordage') + '<h1>Quel cordage choisir ?</h1></div><main>' +
    '<section class="card stack" style="gap:6px"><b>En bref</b><span class="small">• <b>Tu débutes ou tu joues de temps en temps</b> : un synthétique.<br>• <b>Tu veux du confort, ou tu as mal au coude ou à l\'épaule</b> : un multifilament.<br>• <b>Tu frappes fort, tu mets beaucoup d\'effet ou tu casses souvent</b> : un monofilament (polyester), plutôt pour les joueurs confirmés.</span></section>' +
    '<div id="guide-cmp"></div><div class="dayhead">Les cordages du club</div><div id="guide-c" class="stack" style="gap:12px"><div class="skel"></div></div>' +
    '<div class="dayhead">Bon à savoir</div><section class="card stack" style="gap:6px"><span class="small"><b>Quand recorder ?</b> Un repère simple : autant de fois par an que tu joues de fois par semaine. Un cordage qui ne casse pas perd quand même sa tension et ses sensations.</span>' +
    '<span class="small"><b>La tension :</b> plus elle est basse, plus la raquette est puissante et confortable ; plus elle est haute, plus elle contrôle. Pas d\'idée ? Mets « comme d\'habitude » ou demande conseil à Skander ou à ton coach.</span>' +
    '<span class="small"><b>Jeunes joueurs :</b> un synthétique ou un multifilament, à tension modérée. Le polyester est trop rigide pour un bras qui grandit.</span></section>' +
    '<a class="btn" href="#/cordage/deposer">Déposer ma raquette</a></main>';
}

// ---------- Inscriptions : tout ce qui est ouvert, au même endroit ----------
function pageInscriptions() {
  var l = (S.evts || []).filter(inscOuverte).sort(function (a, b) { return new Date(a.debut) - new Date(b.debut); });
  var perso = S.user && S.pers.length;
  var pourMoi = perso ? l.filter(function (e) { return eligibles(e).length; }) : l.filter(function (e) { return !evGroupes(e).ids.length; });
  var h = '<div class="pagehead wrap">' + backLink('#/accueil', 'Accueil') + '<h1>Inscriptions</h1><p class="mut small" style="margin:4px 0 0">Places limitées : l\'inscription garantit ta place. Au-delà, liste d\'attente, avec une place attribuée automatiquement si quelqu\'un se désiste.</p></div><main>';
  h += carteFeteAccueil();
  if (!S.user) h += '<section class="card stack" style="gap:10px"><b>Connecte-toi pour t\'inscrire</b><span class="mut small">Tu verras les séances et stages ouverts pour ta famille.</span><a class="btn" href="#/profil">Me connecter</a></section>';
  else if (!S.pers.length) h += '<section class="card"><span class="mut small">Ton adresse n\'est rattachée à aucun adhérent : contacte le club pour t\'inscrire.</span></section>';
  if (perso) {
    var mes = pourMoi.filter(function (e) { return eligibles(e).some(function (p) { return monInsc(e, p); }); });
    if (mes.length) h += '<div class="dayhead">Mes inscriptions</div>' + mes.map(function (e) { return carteInsc(e); }).join('');
    var reste = pourMoi.filter(function (e) { return mes.indexOf(e) < 0; });
    h += '<div class="dayhead">Ouvertes pour ' + (S.pers.length > 1 ? 'ta famille' : 'toi') + '</div>' + (reste.length ? reste.map(function (e) { return carteInsc(e); }).join('') : '<section class="card empty">Rien d\'autre d\'ouvert pour le moment.</section>');
  } else if (pourMoi.length) h += '<div class="dayhead">Stages et événements ouverts</div>' + pourMoi.map(function (e) { return carteInsc(e); }).join('');
  h += '</main>';
  setTimeout(function () {
    var ids = pourMoi.map(function (e) { return e.id; });
    if (ids.length) q(sb.rpc('nb_inscrits_liste', { evts: ids })).then(function (r) {
      (r || []).forEach(function (x) {
        var e = l.filter(function (y) { return y.id === x.evenement_id; })[0], box = document.querySelector('[data-pl="' + x.evenement_id + '"]');
        if (!e || !box || !e.places_max) return;
        var rest = Math.max(0, e.places_max - x.n);
        box.innerHTML = rest ? '<b style="color:var(--ok)">' + rest + ' place' + (rest > 1 ? 's' : '') + ' sur ' + e.places_max + '</b>' : '<b style="color:var(--ac)">Complet · liste d\'attente</b>';
        if (!rest) Array.prototype.forEach.call(document.querySelectorAll('[data-qins^="in|' + e.id + '|"]'), function (b) { b.textContent = 'Liste d\'attente'; });
      });
    }).catch(function () { });
    if (ids.length) q(sb.rpc('places_niveaux', { evts: ids })).then(function (r) {
      var par = {};
      (r || []).forEach(function (x) { (par[x.evenement_id] = par[x.evenement_id] || []).push(x); });
      Object.keys(par).forEach(function (id) {
        var e = l.filter(function (y) { return y.id === id; })[0], box = document.querySelector('[data-pl="' + id + '"]'); if (!e || !box) return;
        var nl = box.querySelector('.mut'); if (nl) nl.remove();
        box.insertAdjacentHTML('beforeend', '<span style="display:flex;gap:10px;flex-wrap:wrap;margin-top:2px">' + par[id].map(function (x) {
          var g = evGroupes(e).gs[evGroupes(e).ids.indexOf(x.groupe_id)], rr = Math.max(0, x.places - x.n);
          return '<span class="xs"><b>' + esc(g ? String(g.nom).replace("CLOC'ARENA ", '') : 'Niveau') + '</b> ' + (rr ? rr + ' place' + (rr > 1 ? 's' : '') : '<b style="color:var(--ac)">complet</b>') + '</span>';
        }).join('') + '</span>');
        par[id].forEach(function (x) {
          if (x.n < x.places) return;
          Array.prototype.forEach.call(document.querySelectorAll('[data-qins^="in|' + id + '|"]'), function (b) { if (b.dataset.qins.split('|')[3].split(',').indexOf(x.groupe_id) >= 0) b.textContent = 'Liste d\'attente'; });
        });
      });
    }).catch(function () { });
    Array.prototype.forEach.call(document.querySelectorAll('[data-qins]'), function (b) {
      b.onclick = function (ev) {
        ev.preventDefault(); b.disabled = true;
        var x = b.dataset.qins.split('|');
        var op = x[0] === 'in' ? sb.from('inscriptions').insert({ evenement_id: x[1], personne_id: x[2], created_by: S.user.id }) : sb.from('inscriptions').delete().eq('evenement_id', x[1]).eq('personne_id', x[2]);
        q(op).then(function () { toast(x[0] === 'in' ? 'Inscription enregistrée' : 'Inscription annulée'); return chargerAgenda(); }).then(render)
          .catch(function () { toast('Action impossible pour le moment'); b.disabled = false; });
      };
    });
  });
  return h;
}
function carteInsc(e) {
  var d = new Date(e.debut), fin = e.fin ? new Date(e.fin) : null, gs = evGroupes(e).gs;
  var h = '<section class="card stack" style="gap:10px"><a href="#/evenement/' + e.id + '" style="display:flex;gap:12px;text-decoration:none;color:inherit"><div class="datebox"><span>' + esc(d.toLocaleDateString('fr-FR', { weekday: 'short' })) + '</span><b>' + d.getDate() + '</b></div>' +
    '<div class="stack" style="flex:1;min-width:0;gap:2px"><b>' + esc(e.titre) + '</b><span class="mut small">' + esc(fmtJour(d)) + ' · ' + fmtH(d) + (fin ? ' – ' + fmtH(fin) : '') + (e.lieu ? ' · ' + esc(e.lieu) : '') + '</span>' +
    (gs.length ? '<span>' + gs.map(groupeBadge).join(' ') + '</span>' : '') + '<span class="small" data-pl="' + e.id + '">' + (e.places_max ? '' : '<span class="mut">Places non limitées</span>') + '</span></div></a>';
  if (S.user && S.pers.length) eligibles(e).forEach(function (p) {
    var i = monInsc(e, p);
    h += '<div class="pick" style="cursor:default"><span class="dot" style="background:' + S.couleur[p.id] + '"></span>' + esc(p.prenom) +
      (i ? '<span class="small" style="margin-left:auto;color:' + (i.statut === 'attente' ? 'var(--ac)' : 'var(--ok)') + '">' + (i.statut === 'attente' ? 'Liste d\'attente' : 'Inscrit') + '</span>' + (!i.paye ? '<button class="chip" data-qins="out|' + e.id + '|' + p.id + '">Annuler</button>' : '')
        : blocage(e, p) ? '<span class="xs mut" style="margin-left:auto;text-align:right;max-width:60%">' + esc(blocage(e, p)) + '</span>'
        : '<button class="chip on" style="margin-left:auto" data-qins="in|' + e.id + '|' + p.id + '|' + evGroupes(e).ids.filter(function (g) { return (S.groupesDe[g] || []).indexOf(p) >= 0; }).join(',') + '">Inscrire</button>') + '</div>';
  });
  return h + '</section>';
}

// ---------- Profil et connexion ----------
// ---------- Profil : une ligne claire par personne (niveau une seule fois, créneaux lisibles) ----------
var JOURS_ORDRE = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
function creneauCourt(nom) {
  var t = String(nom || ''), quand = t.split(' · ')[0], ter = (t.match(/\(([^)]*)\)\s*$/) || [])[1];
  return quand + (ter ? ' · ' + ter : '');
}
function blocPersonneProfil(p) {
  var gs = (p.groupe_membres || []).map(function (g) { return g.groupes; }).filter(function (g) { return g && g.type !== 'profil'; });
  var cren = gs.filter(function (g) { return g.type === 'creneau'; }).sort(function (a, b) {
    var ja = JOURS_ORDRE.indexOf(String(a.nom).split(' ')[0].toLowerCase()), jb = JOURS_ORDRE.indexOf(String(b.nom).split(' ')[0].toLowerCase());
    return (ja < 0 ? 9 : ja) - (jb < 0 ? 9 : jb) || String(a.nom).localeCompare(String(b.nom));
  });
  var tags = [];
  if (gs.some(function (g) { return g.type === 'niveau'; })) tags.push('CLOC\'ARENA');
  gs.forEach(function (g) { if ((g.type === 'activite' || g.type === 'autre' || (g.type === 'cours' && !cren.length)) && tags.indexOf(g.nom) < 0) tags.push(g.nom); });
  return '<div class="stack pf-p">' +
    '<span class="pf-h"><span class="dot" style="background:' + S.couleur[p.id] + '"></span><b>' + esc(p.prenom + ' ' + p.nom) + '</b>' + (p.niveau_club ? nivClubBadge(p.niveau_club) : '') + '</span>' +
    (cren.length ? '<span class="stack pf-cr">' + cren.map(function (c) { return '<span>' + ic('cal', 15) + esc(creneauCourt(c.nom)) + '</span>'; }).join('') + '</span>' : '') +
    (tags.length ? '<span class="pf-tags">' + tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</span>' : '') +
    (function () {
      var j = (S.jeunesComptes || []).filter(function (x) { return x.personne_id === p.id; })[0];
      return j ? '<label class="check pf-jeune"><input type="checkbox" data-jmsg="' + p.id + '"' + (j.je_recois ? ' checked' : '') + '><span class="small">Je vois tous les messages de ' + esc(p.prenom) + '<span class="xs mut" style="display:block">' + esc(p.prenom) + ' a son propre compte. Coché : tu reçois en copie (lecture seule) ses conversations privées, celles qu\'on lui envoie comme celles qu\'il lance. Ce choix ne concerne que toi.</span></span></label>' : '';
    })() +
    // un seul bouton bien visible : fiche joueur + cartes (demande de Dorian du 07/12)
    '<a href="#/joueur/' + p.id + '" class="btn line pf-cartes">' + (p.niveau_arena ? 'Profil &amp; cartes' : 'Fiche joueur') + ' de ' + esc(p.prenom) + ' →</a></div>';
}
// Une seule carte « Réglages et aide » au lieu de 4 blocs séparés (installer, notifications, aide, mon accueil)
function ligneReglage(icone, titre, droite, href) {
  var tete = '<span class="pf-ic">' + ic(icone, 19) + '</span><span class="stack" style="gap:1px;flex:1;min-width:0"><b class="small">' + titre + '</b>' + droite + '</span>';
  return href ? '<a class="pf-r" href="' + href + '">' + tete + '<span class="mut" aria-hidden="true">›</span></a>' : '<div class="pf-r">' + tete + '</div>';
}
function carteReglagesProfil() {
  var ok = function (t) { return '<span class="xs" style="color:var(--ok)">✓ ' + t + '</span>'; }, mut = function (t) { return '<span class="xs mut">' + t + '</span>'; };
  var notif;
  if (pushPossible() && Notification.permission === 'granted' && localStorageGet('cloca-push') === S.user.id) notif = ok('Activées sur cet appareil');
  else if (estIos() && !estInstallee()) notif = mut('Installe d\'abord l\'appli (ligne du dessous), puis ouvre-la depuis son icône.');
  else if (!pushPossible()) notif = mut('Pas disponibles sur ce navigateur : le club te prévient par WhatsApp.');
  else if (Notification.permission === 'denied') notif = mut('Bloquées dans les réglages du navigateur. Le guide explique comment les débloquer.');
  else notif = '<span><button class="btn navy" id="push-on" style="min-height:36px;padding:0 14px;margin-top:4px">Activer les notifications</button></span>';
  var inst = estInstallee() ? ok('Installée sur cet appareil')
    : INSTALL ? '<span><button class="btn navy" id="install-go" style="min-height:36px;padding:0 14px;margin-top:4px">Installer CLOCA Tennis</button></span>'
    : mut(estIos() ? 'Dans Safari : Partager, puis « Sur l\'écran d\'accueil ».' : 'Menu ⋮ du navigateur : « Installer l\'application ».');
  return '<section class="card tight"><div class="eyebrow" style="padding:12px 0 4px">Réglages et aide</div>' +
    ligneReglage('home', 'Mon accueil', mut('Choisir mes raccourcis (ou le crayon ✏️ sur l\'accueil)'), '#/profil/accueil') +
    ligneReglage('bell', 'Notifications', notif) +
    ligneReglage('dl', 'Appli sur ce téléphone', inst) +
    ligneReglage('alert', 'Aide et guide pas à pas', mut('Installer, se connecter, activer les notifications'), '#/aide') + '</section>';
}
// Compte connecté mais relié à aucune fiche (adresse absente de la liste ADOC) : une seule carte, qui disparaît dès que la direction relie le compte
function carteCompteARelier() {
  var c = S.compte || {}, nomDonne = !!c.identite_le;
  if (c.foyer_id || c.personne_id) return '<section class="card stack" style="gap:6px"><b>Aucun adhérent sur ce compte</b><span class="mut small">Ton compte est bien relié, mais aucune fiche n\'y est rattachée pour le moment. Préviens le club : <a href="mailto:contact@clocatennis.fr">contact@clocatennis.fr</a>.</span></section>';
  return '<section class="card stack" style="gap:8px;border-left:4px solid var(--ac)"><span class="eyebrow">Compte pas encore relié</span>' +
    '<span class="small">Ton adresse <b>' + esc(S.user.email) + '</b> n\'est pas dans la liste des adhérents du club. ' + (nomDonne ? 'Le club a reçu tes informations et va relier ton compte à ta famille.' : 'Indique ton nom : le club reliera ton compte à ta famille.') + '</span>' +
    (nomDonne ? '<span class="mut small">' + esc(c.prenom_declare + ' ' + c.nom_declare) + (c.enfants_declares ? ' · enfants : ' + esc(c.enfants_declares) : '') + '</span>' : '') +
    '<button class="btn' + (nomDonne ? ' line' : '') + '" id="pr-id">' + (nomDonne ? 'Modifier mes informations' : 'Indiquer mon nom') + '</button>' +
    '<span class="xs mut">Cette carte disparaît dès que ton compte est relié.</span></section>';
}
function pageProfil() {
  var h = '<div class="pagehead wrap"><h1>' + (S.user ? 'Mon profil' : 'Connexion') + '</h1></div><main>';
  if (!S.user) {
    h += '<section class="card stack" style="gap:12px"><span class="mut small">Entre l\'adresse mail que tu as donnée au club. Tu recevras un code, sans mot de passe à retenir.</span>';
    if (S.loginStep === 1) h += '<label class="f">Adresse mail<input class="f" id="lg-mail" type="email" autocomplete="email" inputmode="email" placeholder="prenom.nom@exemple.fr" value="' + esc(S.loginEmail) + '"></label><button class="btn" id="lg-send">Recevoir mon code</button>';
    else h += '<label class="f">Code reçu par mail<input class="f" id="lg-code" inputmode="numeric" autocomplete="one-time-code" placeholder="123456"></label><button class="btn" id="lg-ok">Me connecter</button><button class="btn line" id="lg-back">Changer d\'adresse</button>';
    h += '<p class="mut small" id="lg-msg" style="margin:0">' + (S.loginStep === 2 ? 'Un mail vient de partir vers ' + esc(S.loginEmail) + '. Il arrive en moins d\'une minute : regarde aussi dans les spams ou l\'onglet Promotions. Tape le code à 6 chiffres ci-dessus.' : '') + '</p></section>' +
      '<section class="card stack" style="gap:8px"><b>Besoin d\'aide ?</b><span class="mut small">Installer l\'appli, se connecter, activer les notifications : on te montre où appuyer.</span><a class="btn line" href="#/aide">Voir le guide pas à pas</a><span class="mut xs">Le code n\'arrive pas, ou un autre souci ? Écris à <a href="mailto:contact@clocatennis.fr?subject=Appli%20CLOCA%20Tennis%20%3A%20probl%C3%A8me%20de%20connexion">contact@clocatennis.fr</a></span></section></main>';
    setTimeout(lierLogin);
    return h;
  }
  if (S.pers.length) {
    h += '<section class="card tight"><div class="eyebrow" style="padding:12px 0 4px">' + (S.pers.length > 1 ? 'Ma famille' : 'Ma fiche') + '</div>' + S.pers.map(blocPersonneProfil).join('') + '</section>';
  } else if (!S.isStaff) h += carteCompteARelier();
  if (S.roles.length) h += '<section class="card stack" style="gap:8px"><span class="eyebrow">Mes responsabilités</span><span>' + S.roles.map(function (r) { return { direction: 'Direction sportive', bureau: 'Bureau', accueil: 'Accueil', enseignant: 'Coach des cours', coach: 'Coach d\'un groupe', responsable: 'Responsable', cordeur: 'Cordeur' }[r.role]; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(', ') + '</span>' +
    (S.isStaff || estCordeur() ? '<a class="btn navy" href="gestion/">' + ic('tool', 18, '#fff') + 'Espace gestion</a>' : '') +
    (estCoach() && !S.isDir ? '<a class="btn ghost" href="#/coach">Mon espace coach</a>' : '') +
'</section>';
  if (S.isDir && !S.apercu && window.CLOCASimu) h += '<section class="card stack" style="gap:10px"><span class="eyebrow">Se connecter en tant que</span><span class="mut small">Pour aider ou tester : tu deviens vraiment le compte choisi (parent, jeune, coach, bureau…), avec tout ce qu\'il a sur son téléphone, et tu peux agir à sa place. Rien n\'est marqué comme lu chez la personne, et elle reste connectée. Un bandeau te permet de revenir à ton compte.</span><button class="btn navy" id="simu-go">👤 Choisir un compte</button></section>';
  // « Voir l'appli comme une famille » remplacé par « Se connecter en tant que » (23/11/2026)
  if (S.apercu) return h + '</main>'; // aperçu : ni réglages, ni adresse, ni déconnexion du compte de la direction
  h += carteReglagesProfil();
  h += '<section class="card stack" style="gap:10px"><span class="eyebrow">Ton avis compte</span><span class="mut small">L\'appli est en version bêta : une idée, un souci ? Ton message part directement au club.</span>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn line" id="rt-idee">💡 Boîte à idées</button><button class="btn line" id="rt-bug">🐞 Signaler un bug</button></div></section>';
  h += '<section class="card stack" style="gap:10px"><span class="stack" style="gap:2px"><span class="eyebrow">Connecté avec</span><span style="overflow-wrap:anywhere">' + esc(S.user.email) + '</span></span><button class="btn line" id="logout">Se déconnecter</button></section>' +
    '<p class="mut xs" style="text-align:center"><a href="confidentialite.html" style="color:var(--mut)">Politique de confidentialité</a> · version ' + VERSION_APPLI + '</p></main>';
  setTimeout(function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-jmsg]'), function (c) {
      c.onchange = function () {
        var pid = c.dataset.jmsg, recevoir = c.checked; c.disabled = true;
        q(sb.rpc('parent_messages_regler', { p_personne: pid, p_recevoir: recevoir })).then(function () {
          (S.jeunesComptes || []).forEach(function (x) { if (x.personne_id === pid) x.je_recois = recevoir; }); c.disabled = false;
          toast(recevoir ? 'Tu vois de nouveau ses messages' : 'Tu ne vois plus ses messages');
          chargerDiscussions();
        }).catch(function () { c.checked = !c.checked; c.disabled = false; toast('Réglage impossible'); });
      };
    });
  });
  setTimeout(function () { if ($('pr-id')) $('pr-id').onclick = function () { modale(formIdentite(true), function () { lierIdentite(function () { fermerModale(); render(); }); }); }; lierPush(); lierInstaller(); lierApercu(); if ($('simu-go')) $('simu-go').onclick = function () { window.CLOCASimu.ouvrirChoix(); }; $('rt-idee').onclick = function () { ouvrirRetour('idee'); }; $('rt-bug').onclick = function () { ouvrirRetour('bug'); }; $('logout').onclick = function () { oublierPush().then(function () { return sb.auth.signOut(); }).then(function () { S.user = null; chargerUtilisateur().then(function () { go('#/accueil'); }); }); }; });
  return h;
}
function apercu(foyer, nom) {
  if (!foyer && S.apercu && S.apercu.ids) return window.Apercu.quitter('gestion/' + location.search);
  S.apercu = foyer ? { foyer: foyer, nom: nom } : null; S.sel = 'all'; S.agTab = null; AG = null;
  chargerUtilisateur().then(chargerAgenda).then(chargerMessages).then(chargerNotifs).then(chargerPochettes).then(function () { toast(foyer ? 'Aperçu : ' + nom : 'Retour à ton compte'); go('#/accueil'); render(); });
}
function lierApercu() {
  if (!$('ap-q')) return;
  var nomFoyer = function (p) { return 'Famille ' + p.nom.charAt(0) + p.nom.slice(1).toLowerCase(); };
  var t;
  $('ap-q').oninput = function () {
    clearTimeout(t); var v = this.value.trim(); if (v.length < 2) { $('ap-r').innerHTML = ''; return; }
    t = setTimeout(function () {
      q(sb.from('personnes').select('id, prenom, nom, foyer_id, niveau_arena').not('foyer_id', 'is', null).eq('actif', true).or('nom.ilike.%' + v.replace(/[%,()]/g, '') + '%,prenom.ilike.%' + v.replace(/[%,()]/g, '') + '%').order('nom').limit(8)).then(function (l) {
        $('ap-r').innerHTML = l.length ? l.map(function (p) { return '<button class="pick" data-ap="' + p.foyer_id + '" data-apn="' + esc(nomFoyer(p)) + '">' + esc(p.prenom + ' ' + p.nom) + (p.niveau_arena ? ' <span class="mut small">· ' + esc(p.niveau_arena) + '</span>' : '') + '</button>'; }).join('') : '<span class="mut small">Aucun adhérent trouvé.</span>';
        Array.prototype.forEach.call(document.querySelectorAll('[data-ap]'), function (b) { b.onclick = function () { apercu(b.dataset.ap, b.dataset.apn); }; });
      }).catch(function () { $('ap-r').innerHTML = '<span class="mut small">Recherche impossible.</span>'; });
    }, 250);
  };
  $('ap-h').onclick = function () {
    q(sb.from('personnes').select('foyer_id, nom').not('foyer_id', 'is', null).eq('actif', true).limit(1000)).then(function (l) {
      l = l.filter(function (p) { return p.foyer_id; });
      if (!l.length) return toast('Aucune famille');
      var p = l[Math.floor(Math.random() * l.length)]; apercu(p.foyer_id, nomFoyer(p));
    });
  };
}
function lierLogin() {
  var msg = function (t, err) { $('lg-msg').textContent = t; $('lg-msg').style.color = err ? 'var(--ko)' : 'var(--mut)'; };
  if ($('lg-send')) {
    var envoyer = function () {
      var m = ($('lg-mail').value || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) return msg('Vérifie ton adresse mail.', true);
      $('lg-send').disabled = true; msg('Envoi en cours…');
      sb.auth.signInWithOtp({ email: m, options: { emailRedirectTo: location.origin + location.pathname } }).then(function (r) {
        $('lg-send').disabled = false;
        if (r.error) return msg(r.error.status === 429 ? 'Trop de demandes d\'affilée : attends quelques minutes, ou utilise le dernier mail reçu.' : 'L\'envoi a échoué. Réessaie dans un instant.', true);
        S.loginEmail = m; S.loginStep = 2; render();
      });
    };
    $('lg-send').onclick = envoyer;
    $('lg-mail').onkeydown = function (e) { if (e.key === 'Enter') envoyer(); };
  }
  if ($('lg-ok')) {
    var valider = function () {
      var c = ($('lg-code').value || '').replace(/\s/g, '');
      if (!/^\d{6,10}$/.test(c)) return msg('Le code contient uniquement des chiffres.', true);
      $('lg-ok').disabled = true; msg('Vérification…');
      sb.auth.verifyOtp({ email: S.loginEmail, token: c, type: 'email' }).then(function (r) {
        $('lg-ok').disabled = false;
        if (r.error) return msg('Code incorrect ou expiré. Redemande un code si besoin.', true);
        S.loginStep = 1;
      });
    };
    $('lg-ok').onclick = valider;
    $('lg-code').onkeydown = function (e) { if (e.key === 'Enter') valider(); };
    $('lg-back').onclick = function () { S.loginStep = 1; render(); };
  }
}

// ---------- Gestion ----------
var G = { joueurs: null, form: null };
function pageSaisieArena() {
  if (!S.user || !(S.isStaff || S.gere.length)) return '<div class="pagehead wrap"><h1>Saisie CLOC\'ARENA</h1></div><main><section class="card empty">Espace réservé à l\'équipe du club.</section></main>';
  var h = '<div class="darkhead"><div class="wrap">' + backLink('#/coach', 'Espace coach', true) + '<div class="kicker" style="margin-top:8px">SAISIE CLOC\'ARENA</div><h1>CLOC\'ARENA</h1>' +
    '<div class="seg" style="margin-top:14px">' + [['saisir', 'Saisir'], ['valider', 'À valider'], ['recents', 'Récents'], ['niveaux', 'Niveaux']].map(function (t) {
      return '<button data-gtab="' + t[0] + '" class="' + (S.gesTab === t[0] ? 'on' : '') + '">' + t[1] + '</button>';
    }).join('') + '</div></div></div><main id="ges-main"><div class="skel"></div></main>';
  setTimeout(function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-gtab]'), function (b) { b.onclick = function () { S.gesTab = b.dataset.gtab; render(); }; });
    Promise.all([chargerJoueurs(), chargerFormats()]).then(function () {
      if (S.gesTab === 'saisir') gesSaisir(); else if (S.gesTab === 'valider') gesListe('propose'); else if (S.gesTab === 'niveaux') gesNiveaux(); else gesListe('valide');
    }).catch(function () { $('ges-main').innerHTML = '<section class="card empty">Impossible de charger les joueurs.</section>'; });
  });
  return h;
}
function chargerJoueurs() {
  if (G.joueurs) return Promise.resolve(G.joueurs);
  return q(sb.from('personnes').select('id, prenom, nom, niveau_arena, sexe').not('arena_id', 'is', null).eq('actif', true).order('prenom')).then(function (l) { G.joueurs = l || []; return G.joueurs; });
}
function chargerFormats() {
  if (S.formats) return Promise.resolve(S.formats);
  return q(sb.from('arena_formats').select('*').order('ordre')).then(function (l) { S.formats = l || []; return S.formats; });
}
function lireScore(txt) {
  var sets = String(txt || '').trim().split(/[\s,;/]+/).filter(Boolean), a = 0, b = 0, ok = sets.length > 0;
  sets.forEach(function (s) { var m = s.match(/^(\d{1,2})-(\d{1,2})$/); if (!m || m[1] === m[2]) { ok = false; return; } if (+m[1] > +m[2]) a++; else b++; });
  if (!ok || a === b) return null;
  return { score: sets.join(' '), vainqueur: a > b ? 1 : 2 };
}
function gesSaisir() {
  var box = $('ges-main');
  if (!G.form) G.form = { date: isoJour(new Date()), format: 'FLASH MATCH', niv: [], e1: ['', ''], e2: ['', ''], inv: {}, score: '' };
  var F = G.form, fmt = S.formats.filter(function (x) { return x.code === F.format; })[0] || S.formats[0], dbl = fmt && fmt.double;
  var liste = G.joueurs.filter(function (j) { return !F.niv.length || F.niv.indexOf(j.niveau_arena) >= 0; });
  var options = function (val) {
    return '<option value="">Choisir…</option>' + liste.map(function (j) { return '<option value="' + j.id + '"' + (j.id === val ? ' selected' : '') + '>' + esc(j.prenom + ' ' + j.nom) + (F.niv.length === 1 ? '' : ' · ' + esc(j.niveau_arena || '')) + '</option>'; }).join('');
  };
  var ligne = function (eq, k) {
    var v = F['e' + eq][k];
    return '<div style="display:flex;gap:8px;align-items:center"><select class="f" data-j="' + eq + '-' + k + '" aria-label="Joueur ' + (k + 1) + ' équipe ' + eq + '">' + options(v) + '</select>' +
      '<label class="xs" style="display:flex;flex-direction:column;align-items:center;gap:2px;flex:none;width:52px;color:var(--mut)"><input type="checkbox" data-inv="' + eq + '-' + k + '" ' + (F.inv[eq + '-' + k] ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:var(--ac)">invité</label></div>';
  };
  var lu = lireScore(F.score);
  var nomEq = function (eq) { return (dbl ? [0, 1] : [0]).map(function (k) { var j = G.joueurs.filter(function (x) { return x.id === F['e' + eq][k]; })[0]; return j ? j.prenom : '?'; }).join(' / '); };
  box.innerHTML = '<section class="card stack" style="gap:10px"><label class="f">Date<input class="f" type="date" id="g-date" value="' + F.date + '"></label>' +
    '<span class="eyebrow">Format</span><div class="chips" style="flex-wrap:wrap">' + S.formats.map(function (x) { return '<button class="chip ' + (x.code === F.format ? 'on' : '') + '" data-fmt="' + esc(x.code) + '">' + esc(x.libelle) + ' · ' + (+x.points_victoire) + '/' + (+x.points_defaite) + '</button>'; }).join('') + '</div></section>' +
    '<section class="card stack" style="gap:10px"><span class="eyebrow">Joueurs</span><div class="chips"><button class="chip ' + (!F.niv.length ? 'on' : '') + '" data-gniv="">Tous niveaux</button>' + NIVEAUX.map(function (n) { return '<button class="chip ' + (F.niv.indexOf(n) >= 0 ? 'on' : '') + '" data-gniv="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
    '<span class="mut xs">Clique sur plusieurs niveaux pour un regroupement (ex. Violet + Rouge).</span>' +
    '<b class="small">' + (dbl ? 'Équipe 1' : 'Joueur 1') + '</b>' + ligne(1, 0) + (dbl ? ligne(1, 1) : '') +
    '<b class="small">' + (dbl ? 'Équipe 2' : 'Joueur 2') + '</b>' + ligne(2, 0) + (dbl ? ligne(2, 1) : '') +
    '<div class="f">Score, côté ' + (dbl ? 'équipe 1' : 'joueur 1') + ' à gauche' + [0, 1, 2].map(function (k) {
      var v = (F.sets || [])[k] || ['', ''];
      return '<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><span class="small mut" style="width:96px">' + ['Set 1 / match', 'Set 2', 'Set 3 / super TB'][k] + '</span><input class="f" data-set="' + k + '-0" type="number" inputmode="numeric" min="0" max="20" value="' + esc(v[0]) + '" style="width:70px;text-align:center"><b>–</b><input class="f" data-set="' + k + '-1" type="number" inputmode="numeric" min="0" max="20" value="' + esc(v[1]) + '" style="width:70px;text-align:center"></div>';
    }).join('') + '</div><input type="hidden" id="g-score" value="' + esc(F.score) + '"></label>' +
    '<p class="small" style="margin:0;color:' + (lu ? 'var(--ok)' : 'var(--mut)') + '" id="g-prev">' + (lu ? '🏆 ' + esc(nomEq(lu.vainqueur)) + ' gagne ' + esc(scorePour(lu.score, lu.vainqueur)) : 'Tape le score pour voir le vainqueur.') + '</p>' +
    '<button class="btn" id="g-save">' + (S.isDir ? 'Enregistrer et valider' : 'Proposer ce score') + '</button>' +
    (S.isDir ? '' : '<p class="mut xs" style="margin:0">Le score sera ajouté au classement après validation par la direction sportive.</p>') + '</section>';
  $('g-date').onchange = function () { F.date = this.value; };
  Array.prototype.forEach.call(box.querySelectorAll('[data-fmt]'), function (b) { b.onclick = function () { F.format = b.dataset.fmt; gesSaisir(); }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-gniv]'), function (b) { b.onclick = function () { var n = b.dataset.gniv, i = F.niv.indexOf(n); if (!n) F.niv = []; else if (i >= 0) F.niv.splice(i, 1); else F.niv.push(n); gesSaisir(); }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-j]'), function (s) { s.onchange = function () { var x = s.dataset.j.split('-'); F['e' + x[0]][+x[1]] = s.value; gesSaisir(); }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-inv]'), function (c) { c.onchange = function () { F.inv[c.dataset.inv] = c.checked; }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-set]'), function (i) {
    i.oninput = function () {
      F.sets = [0, 1, 2].map(function (k) { return [box.querySelector('[data-set="' + k + '-0"]').value, box.querySelector('[data-set="' + k + '-1"]').value]; });
      F.score = F.sets.filter(function (x) { return x[0] !== '' && x[1] !== ''; }).map(function (x) { return (+x[0]) + '-' + (+x[1]); }).join(' ');
      $('g-score').oninput.call({ value: F.score });
    };
  });
  $('g-score').oninput = function () {
    F.score = this.value; var l2 = lireScore(F.score);
    $('g-prev').style.color = l2 ? 'var(--ok)' : 'var(--mut)';
    $('g-prev').textContent = l2 ? '🏆 ' + nomEq(l2.vainqueur) + ' gagne ' + scorePour(l2.score, l2.vainqueur) : 'Tape le score pour voir le vainqueur.';
  };
  $('g-save').onclick = function () { enregistrerMatch(dbl); };
}
function enregistrerMatch(dbl) {
  var F = G.form, ks = dbl ? [0, 1] : [0];
  var j1 = ks.map(function (k) { return F.e1[k]; }), j2 = ks.map(function (k) { return F.e2[k]; });
  var tous = j1.concat(j2);
  if (tous.some(function (x) { return !x; })) return toast('Choisis tous les joueurs');
  if (tous.filter(function (x, i) { return tous.indexOf(x) !== i; }).length) return toast('Un joueur apparaît deux fois');
  var lu = lireScore(F.score); if (!lu) return toast('Score invalide, exemple : 7-4');
  $('g-save').disabled = true;
  var match;
  q(sb.from('arena_matchs').insert({ date_match: F.date, format: F.format, score: lu.score, vainqueur: lu.vainqueur, statut: 'propose', propose_par: S.user.id }).select().single())
    .then(function (m) {
      match = m;
      var rows = [];
      ks.forEach(function (k) { rows.push({ match_id: m.id, personne_id: F.e1[k], equipe: 1, invite: !!F.inv['1-' + k] }); rows.push({ match_id: m.id, personne_id: F.e2[k], equipe: 2, invite: !!F.inv['2-' + k] }); });
      return q(sb.from('arena_match_joueurs').insert(rows));
    })
    .then(function () { return S.isDir ? q(sb.from('arena_matchs').update({ statut: 'valide', valide_par: S.user.id }).eq('id', match.id)) : null; })
    .then(function () {
      toast(S.isDir ? 'Match enregistré, classement mis à jour' : 'Score proposé à la direction sportive');
      S.classement = null; G.form.e1 = ['', '']; G.form.e2 = ['', '']; G.form.inv = {}; G.form.score = ''; G.form.sets = []; gesSaisir();
    })
    .catch(function () {
      if (match) sb.from('arena_matchs').delete().eq('id', match.id);
      toast('Enregistrement impossible, réessaie'); $('g-save').disabled = false;
    });
}
function gesNiveaux() {
  var box = $('ges-main');
  var h = '<p class="mut small" style="margin:0">Le niveau fixé ici est celui du joueur dans CLOC\'ARENA : classement par niveau, séances dans son agenda, notifications.</p>';
  NIVEAUX.forEach(function (n) {
    var l = G.joueurs.filter(function (j) { return j.niveau_arena === n; }); if (!l.length) return;
    h += '<div class="dayhead">' + niveauBadge(n) + ' <span class="mut small">' + l.length + ' joueur' + (l.length > 1 ? 's' : '') + '</span></div><section class="card tight">' + l.map(function (j) {
      return '<div class="row"><b class="small">' + esc(j.prenom + ' ' + j.nom) + '</b><select class="f" data-niv="' + j.id + '" style="width:auto;min-height:40px">' + NIVEAUX.map(function (x) { return '<option' + (x === n ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>';
    }).join('') + '</section>';
  });
  box.innerHTML = h;
  Array.prototype.forEach.call(box.querySelectorAll('[data-niv]'), function (sel) {
    sel.onchange = function () {
      var j = G.joueurs.filter(function (x) { return x.id === sel.dataset.niv; })[0], n = sel.value;
      if (!confirm('Passer ' + j.prenom + ' en ' + n + ' ?')) { sel.value = j.niveau_arena; return; }
      q(sb.rpc('changer_niveau', { p: j.id, niveau: n })).then(function () { j.niveau_arena = n; S.classement = null; toast(j.prenom + ' passe en ' + n); gesNiveaux(); })
        .catch(function () { sel.value = j.niveau_arena; toast('Changement impossible : seuls la direction et le coach du groupe peuvent le faire'); });
    };
  });
}
function gesListe(statut) {
  var box = $('ges-main');
  var req = sb.from('arena_matchs').select('id, date_match, format, score, vainqueur, statut, legacy_id, arena_match_joueurs(equipe, invite, personnes(prenom, nom))').eq('statut', statut).order('date_match', { ascending: false }).order('created_at', { ascending: false }).limit(statut === 'propose' ? 100 : 25);
  q(req).then(function (l) {
    if (!l.length) { box.innerHTML = '<section class="card empty">' + (statut === 'propose' ? 'Aucun score en attente.' : 'Aucun match récent.') + '</section>'; return; }
    box.innerHTML = '<section class="card tight">' + l.map(function (m) {
      var eq = function (n) { return m.arena_match_joueurs.filter(function (j) { return j.equipe === n; }).map(function (j) { return initiale(j.personnes) + (j.invite ? ' (invité)' : ''); }).join(' / '); };
      var g = m.vainqueur === 1 ? eq(1) : eq(2), p = m.vainqueur === 1 ? eq(2) : eq(1);
      var actions = statut === 'propose' && S.isDir ? '<div style="display:flex;gap:6px"><button class="chip" data-ref="' + m.id + '" aria-label="Refuser">Refuser</button><button class="chip on" data-val="' + m.id + '">Valider</button></div>'
        : (statut === 'valide' && S.isDir && !m.legacy_id ? '<button class="chip" data-ann="' + m.id + '">Annuler</button>' : '');
      return '<div class="row"><div class="stack" style="min-width:0"><span class="small"><b>' + esc(g) + '</b> <span class="mut">bat</span> ' + esc(p) + '</span><span class="mut xs">' + esc(fmtCourt(new Date(m.date_match + 'T12:00:00'))) + ' · ' + esc(m.format.toLowerCase()) + ' · ' + esc(scorePour(m.score, m.vainqueur)) + '</span></div>' + actions + '</div>';
    }).join('') + '</section>' + (statut === 'valide' ? '<p class="mut xs" style="text-align:center">Les matchs importés du classeur Google ne peuvent pas être annulés ici.</p>' : '');
    var maj = function (id, st, msg) {
      q(sb.from('arena_matchs').update({ statut: st, valide_par: S.user.id }).eq('id', id)).then(function () { toast(msg); S.classement = null; gesListe(statut); }).catch(function () { toast('Action impossible'); });
    };
    Array.prototype.forEach.call(box.querySelectorAll('[data-val]'), function (b) { b.onclick = function () { maj(b.dataset.val, 'valide', 'Score validé'); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-ref]'), function (b) { b.onclick = function () { maj(b.dataset.ref, 'refuse', 'Score refusé'); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-ann]'), function (b) { b.onclick = function () { if (confirm('Annuler ce match ? Les points seront retirés du classement.')) maj(b.dataset.ann, 'refuse', 'Match annulé'); }; });
  }).catch(function () { box.innerHTML = '<section class="card empty">Impossible de charger les matchs.</section>'; });
}

// ---------- Cordage ----------
var VAPID_PUBLIC = 'BMmaOXjktnfundELUQ-Cme51cT_QYxRu43l2dw8ges6gkNZkjsXFouJn61Z2Ln3bdlyTF6znQ_Hg9iFHBP1yBwU';
var C = null; // {file, dem, cordages, tarifs}
var CF = null; // brouillon du formulaire de dépôt
function euros(n) { return n == null ? '' : String(+n).replace('.', ',') + ' €'; }
function telWa(t) {
  var d = String(t || '').replace(/[^\d+]/g, '');
  if (d.indexOf('+') === 0) d = d.slice(1); else if (d.indexOf('00') === 0) d = d.slice(2); else if (/^0\d{9}$/.test(d)) d = '33' + d.slice(1);
  return d.length >= 10 ? d : '';
}
function chargerCordage() {
  if (!S.user) return Promise.resolve(C = null);
  return Promise.all([
    q(sb.rpc('cordage_file')),
    q(sb.from('cordage_demandes').select('*, cordages(nom)').in('statut', ['attente', 'fini', 'recupere']).order('created_at')),
    q(sb.from('cordages').select('*').order('ordre').order('nom')),
    q(sb.from('cordage_tarifs').select('*')),
    q(sb.from('cordage_memos').select('*')).catch(function () { return []; })
  ]).then(function (r) { C = { file: r[0] || [], dem: r[1] || [], cordages: r[2] || [], tarifs: r[3] || [], memos: r[4] || [] }; return C; });
}
// Réglages de cordage mémorisés (case « Enregistrer pour mes prochaines demandes »)
function memoCordage(pid) { return pid && C && C.memos ? C.memos.filter(function (m) { return m.personne_id === pid; })[0] || null : null; }
function appliquerMemoCordage(F, pid) {
  var m = memoCordage(pid); if (!m) { F.memo = false; F.memoNom = ''; return false; }
  var g = m.reglages || {}, actifs = C.cordages.filter(function (c) { return c.actif; });
  F.raquette = g.raquette || ''; F.fourni = g.fourni === 'joueur' ? 'joueur' : 'club';
  F.cordage = g.cordage && actifs.some(function (c) { return c.id === g.cordage; }) ? g.cordage : '';
  F.perso = g.perso || ''; F.tension = g.tension || ''; F.note = g.note || '';
  var p = S.pers.filter(function (x) { return x.id === pid; })[0];
  F.memo = true; F.memoNom = p ? p.prenom : ''; F.memoPerdu = g.fourni !== 'joueur' && !!g.cordage && !F.cordage;
  return true;
}
function estCordeur() { return S.roles.some(function (x) { return (x.role === 'cordeur' || x.role === 'direction') && !x.groupe_id; }); }
function aMoi(d) { return (!S.apercu && d.cree_par === S.user.id) || S.pers.some(function (p) { return p.id === d.personne_id; }); }
function tarifPose() { var t = C && C.tarifs.filter(function (x) { return x.code === 'pose'; })[0]; return t ? +t.prix : null; }
function resumeCordage() {
  if (!cordageOuvert()) return 'Bientôt disponible';
  if (!C) return 'Déposer une raquette';
  var mien = C.file.filter(function (x) { return x.a_moi; });
  var prete = mien.filter(function (x) { return x.statut === 'fini'; })[0];
  if (prete) return '<b style="color:var(--ok)">Ta raquette est prête !</b>';
  var att = mien.filter(function (x) { return x.statut === 'attente'; })[0];
  if (att) return 'En attente · ' + att.rang + (att.rang === 1 ? 're' : 'e') + ' dans la file';
  if (estCordeur()) { var n = C.file.filter(function (x) { return x.statut === 'attente'; }).length; return n + ' raquette' + (n > 1 ? 's' : '') + ' à corder'; }
  return 'Déposer une raquette';
}

function pageCordage(sous) {
  if (!cordageOuvert()) return '<div class="darkhead"><div class="wrap">' + backLink('#/accueil', 'Accueil', true) + '<div class="kicker" style="margin-top:4px">ATELIER CORDAGE</div><h1>Cordage</h1></div></div><main>' +
    '<section class="card stack" style="gap:10px;text-align:center"><span style="font-size:42px">🎾</span><b style="font-size:19px">Bientôt disponible</b><span class="small">Le dépôt de raquette via l\'appli arrive très bientôt : tu pourras choisir ton cordage, voir le prix et être prévenu quand ta raquette est prête.</span><span class="mut small">En attendant, dépose ta raquette au club house, avec une étiquette à ton nom.</span></section></main>';
  if (sous) S.cordTab = sous;
  var cordeur = false; // l'atelier se gère dans « Mon espace cordeur » ; ici, la vue de tout le monde
  var tabsC = [['deposer', 'Déposer'], ['attente', 'En attente'], ['pretes', 'Prêtes']];

  if (S.cordTab === 'reglages') { location.href = 'gestion/#/cordage'; return ''; }
  if (!S.cordTab) S.cordTab = 'deposer';
  var h = '<div class="darkhead"><div class="wrap">' + backLink('#/accueil', 'Accueil', true) + '<div class="kicker" style="margin-top:4px">ATELIER CORDAGE' + (cordeur ? ' · CORDEUR' : '') + '</div><h1>Cordage</h1>' +
    '<div class="seg" style="margin-top:14px">' + tabsC.map(function (t) {
      var n = C ? C.file.filter(function (x) { return x.statut === (t[0] === 'attente' ? 'attente' : 'fini'); }).length : 0;
      return '<button style="white-space:nowrap" data-cotab="' + t[0] + '" class="' + (S.cordTab === t[0] ? 'on' : '') + '">' + t[1] + ((t[0] === 'attente' || t[0] === 'pretes') && n ? ' · ' + n : '') + '</button>';
    }).join('') + '</div></div></div><main id="cord-main"><div class="skel"></div></main>';
  setTimeout(function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-cotab]'), function (b) { b.onclick = function () { go('#/cordage/' + b.dataset.cotab); }; });
    var box = $('cord-main');
    if (!S.user) { box.innerHTML = '<section class="card stack" style="gap:10px"><b>Connecte-toi pour déposer ta raquette</b><span class="mut small">Tu suis ensuite où elle en est, et tu es prévenu dès qu\'elle est cordée.</span><a class="btn" href="#/profil">Me connecter</a></section>'; return; }
    chargerCordage().then(function () {
      if (S.cordTab === 'deposer') cordDeposer(box);
      else if (S.cordTab === 'attente') cordListe(box, 'attente');
      else if (S.cordTab === 'pretes') cordListe(box, 'fini');
      else cordReglages(box);
    }).catch(function () { box.innerHTML = '<section class="card empty">Impossible de charger le cordage pour le moment.</section>'; });
  });
  return h;
}

function cordDeposer(box) {
  var cordeur = estCordeur();
  if (!S.pers.length && !cordeur) { box.innerHTML = '<section class="card empty">Ton adresse n\'est rattachée à aucun adhérent. Contacte le club.</section>'; return; }
  if (!CF) {
    CF = { qui: S.pers.length === 1 ? S.pers[0].id : '', autre: false, autreNom: '', nomExt: '', raquette: '', fourni: 'club', cordage: '', perso: '', tension: '', avant: '', note: '', memo: false };
    if (CF.qui) appliquerMemoCordage(CF, CF.qui);
  }
  var F = CF, actifs = C.cordages.filter(function (c) { return c.actif; });
  var prix = F.fourni === 'club' ? (actifs.filter(function (c) { return c.id === F.cordage; })[0] || {}).prix : tarifPose();
  var pick = function (attr, val, on, label, extra) { return '<button type="button" class="pick' + (on ? ' on' : '') + '" data-' + attr + '="' + esc(val) + '" style="width:100%;text-align:left;background:' + (on ? 'var(--sun)' : 'var(--card)') + '"><span style="flex:1">' + label + '</span>' + (extra || '') + '</button>'; };
  var histo = C.dem.filter(function (d) { return aMoi(d) && d.statut === 'recupere'; }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).slice(0, 5);
  var h = infosAtelier() + '<div id="presence"></div>' +
    (histo.length ? '<section class="card tight"><div class="eyebrow" style="padding:12px 0 4px">Mes derniers cordages</div>' + histo.map(function (d) {
      return '<div class="row"><div class="stack" style="min-width:0"><b class="small">' + esc(d.nom.split(' ')[0]) + ' · ' + esc(fmtCourt(new Date(d.recupere_le || d.fini_le || d.created_at))) + '</b><span class="mut xs">' +
        esc(d.fourni_par === 'club' ? (d.cordages ? d.cordages.nom : 'Cordage du club') : (d.cordage_perso || 'Cordage perso')) + (d.tension ? ' · ' + esc(d.tension) : '') + (d.raquette ? ' · ' + esc(d.raquette) : '') + ' · ' + euros(d.prix) + '</span></div>' +
        '<button class="chip" data-crefaire="' + d.id + '" style="flex:none">Refaire le même</button></div>';
    }).join('') + '</section>' : '') +
    '<section class="card stack" style="gap:10px"><span class="eyebrow">Pour qui ?</span>' +
    (F.autre ? '' : S.pers.map(function (p) { return pick('cqui', p.id, F.qui === p.id, '<span class="dot" style="background:' + S.couleur[p.id] + ';margin-right:8px"></span>' + esc(p.prenom + ' ' + p.nom)); }).join('')) +
    (S.pers.length ? '<label class="check"><input type="checkbox" id="cf-autre"' + (F.autre ? ' checked' : '') + '><span>Je dépose la raquette pour une autre personne</span></label>' +
      (F.autre ? '<label class="f">Nom et prénom de la personne<input class="f" data-cf="autreNom" value="' + esc(F.autreNom) + '" maxlength="80" placeholder="Prénom Nom" autocomplete="off"></label><span class="mut xs">C\'est toi qui es prévenu quand la raquette est prête, et toi qui la récupères.</span>' : '') : '') +
    (cordeur ? pick('cqui', 'ext', F.qui === 'ext' || !!F.adh, 'Autre joueur (saisi par le cordeur)') +
      (F.adh ? '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--soft);border-radius:10px;padding:10px 12px"><span style="flex:1;min-width:0">✓ <b>' + esc(F.adh.nom) + '</b><span class="mut xs" style="display:block">Adhérent : il est prévenu dans l\'appli quand sa raquette est prête</span></span><button type="button" class="chip" id="cf-adhx">Changer</button></div>'
        : F.qui === 'ext' ? '<label class="f">Nom du joueur<input class="f" id="cf-ext" data-cf="nomExt" value="' + esc(F.nomExt) + '" placeholder="Tape le prénom ou le nom" autocomplete="off"></label><div id="cf-res" style="display:flex;flex-wrap:wrap;gap:6px"></div>' +
          '<span class="mut xs">Dès 2 lettres, les adhérents s\'affichent : touche le bon. Personne dans la liste ? Laisse le nom tapé (joueur hors club).</span>' : '') : '') +
    '<label class="f">Raquette (facultatif)<input class="f" data-cf="raquette" value="' + esc(F.raquette) + '" placeholder="Ex. Babolat Pure Drive bleue"></label></section>' +
    (F.memo && F.memoNom && !F.autre && F.qui !== 'ext' ? '<div class="small" style="background:var(--soft);border-left:4px solid var(--ok, #2e7d32);border-radius:10px;padding:10px 12px">✓ Réglages enregistrés de ' + esc(F.memoNom) + ' remplis automatiquement. Vérifie et dépose.' + (F.memoPerdu ? ' Le cordage habituel n\'est plus proposé : choisis-en un autre.' : '') + '</div>' : '') +
    '<section class="card stack" style="gap:10px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="eyebrow">Cordage</span><a class="small" href="#/cordage/guide" style="font-weight:600">Quel cordage choisir ? →</a></div><div class="grid2">' +
    pick('cfour', 'club', F.fourni === 'club', 'Fourni par le club') + pick('cfour', 'joueur', F.fourni === 'joueur', 'J\'apporte le mien') + '</div>' +
    (F.fourni === 'club'
      ? (actifs.length ? actifs.map(function (c) { return pick('ccord', c.id, F.cordage === c.id, esc(c.nom) + (c.pour_qui ? '<span class="mut xs" style="display:block;font-weight:400">' + esc(c.pour_qui) + '</span>' : ''), '<b>' + euros(c.prix) + '</b>'); }).join('') : '<span class="mut small">Aucun cordage du club disponible pour le moment.</span>')
      : '<label class="f">Quel cordage ?<input class="f" data-cf="perso" value="' + esc(F.perso) + '" placeholder="Ex. Luxilon Alu Power 1.25"></label><span class="mut xs">Pense à le laisser avec la raquette. Pose seule : ' + euros(tarifPose()) + '.</span>') +
    '<label class="f">Tension (facultatif)<input class="f" data-cf="tension" value="' + esc(F.tension) + '" placeholder="Ex. 24 kg / 23 kg, ou « comme d\'habitude »"></label></section>' +
    '<section class="card stack" style="gap:10px"><label class="f">J\'en ai besoin pour (facultatif)<input class="f" type="date" data-cf="avant" min="' + isoJour(new Date()) + '" value="' + esc(F.avant) + '"></label>' +
    '<div class="small" style="background:var(--soft);border-left:4px solid var(--ac);border-radius:10px;padding:10px 12px">⚠️ ' + esc(reg('cordage_dispo_msg', 'Cette date est indicative : le cordage se fait selon la disponibilité du cordeur. Nous ne pouvons pas garantir qu\'elle sera prête à temps.')) + '</div>' +
    '<div class="small" style="background:var(--soft);border-radius:10px;padding:10px 12px">Tu recevras une notification dans l\'appli dès que ta raquette est prête 🎾</div>' +
    '<label class="f">Un mot pour le cordeur (facultatif)<textarea class="f" data-cf="note" placeholder="Ex. garder le même grip">' + esc(F.note) + '</textarea></label></section>' +
    '<section class="card stack" style="gap:10px"><div style="display:flex;justify-content:space-between;align-items:center"><span>Prix</span><b class="disp" style="font-size:28px">' + (prix != null ? euros(prix) : '—') + '</b></div>' +
    '<span class="mut xs">À régler au club house en récupérant la raquette.</span>' +
    (F.qui && F.qui !== 'ext' && !F.autre && !F.adh ? '<label class="check"><input type="checkbox" id="cf-memo"' + (F.memo ? ' checked' : '') + '><span>Enregistrer ces réglages pour mes prochaines demandes<span class="mut xs" style="display:block">Raquette, cordage, tension et mot au cordeur seront remplis tout seuls la prochaine fois.</span></span></label>' : '') +
    '<button class="btn" id="cf-go">Déposer ma raquette</button></section>';
  box.innerHTML = h;
  Array.prototype.forEach.call(box.querySelectorAll('[data-cf]'), function (i) { i.oninput = function () { F[i.dataset.cf] = i.value; }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-cqui]'), function (b) { b.onclick = function () { if (F.adh && b.dataset.cqui === 'ext') return; if (F.qui !== b.dataset.cqui) { F.adh = null; F.qui = b.dataset.cqui; if (F.qui !== 'ext') appliquerMemoCordage(F, F.qui); else F.memo = false; } cordDeposer(box); }; });
  // Cordeur : recherche d'un adhérent pendant la saisie du nom (liste à toucher)
  if ($('cf-adhx')) $('cf-adhx').onclick = function () { F.adh = null; F.qui = 'ext'; F.nomExt = ''; cordDeposer(box); if ($('cf-ext')) $('cf-ext').focus(); };
  if ($('cf-ext')) {
    var cfT = null, cfQ = '';
    var cfRes = function (l, t) {
      var r = $('cf-res'); if (!r || t !== cfQ) return;
      r.innerHTML = (l || []).map(function (p, i) { return '<button type="button" class="chip" data-cadh="' + i + '" style="min-height:40px">' + esc(p.prenom + ' ' + p.nom) + (p.age != null ? ' · ' + p.age + ' ans' : '') + '</button>'; }).join('') ||
        (t.length >= 2 ? '<span class="mut xs">Aucun adhérent trouvé : le nom tapé sera gardé.</span>' : '');
      Array.prototype.forEach.call(r.querySelectorAll('[data-cadh]'), function (b) {
        b.onclick = function () { var p = l[+b.dataset.cadh]; F.adh = { id: p.id, nom: p.prenom + ' ' + p.nom }; F.qui = p.id; F.nomExt = ''; F.memo = false; cordDeposer(box); };
      });
    };
    $('cf-ext').addEventListener('input', function () {
      var t = this.value.trim(); cfQ = t; clearTimeout(cfT);
      if (t.length < 2) { cfRes([], t); return; }
      cfT = setTimeout(function () { q(sb.rpc('cordage_chercher', { p_q: t })).then(function (l) { cfRes(l, t); }).catch(function () { }); }, 250);
    });
    if (F.nomExt.trim().length >= 2) $('cf-ext').dispatchEvent(new Event('input'));
  }
  if ($('cf-memo')) $('cf-memo').onchange = function () { F.memo = this.checked; };
  if ($('cf-autre')) $('cf-autre').onchange = function () { F.autre = this.checked; if (F.autre && F.adh) { F.adh = null; F.qui = ''; } if (F.autre && (!F.qui || F.qui === 'ext')) F.qui = S.pers[0].id; cordDeposer(box); };
  Array.prototype.forEach.call(box.querySelectorAll('[data-crefaire]'), function (b) {
    b.onclick = function () {
      var d = C.dem.filter(function (x) { return x.id === b.dataset.crefaire; })[0]; if (!d) return;
      var encore = d.cordage_id && actifs.some(function (c) { return c.id === d.cordage_id; });
      CF = { qui: d.personne_id || (cordeur ? 'ext' : ''), adh: d.personne_id && cordeur && !S.pers.some(function (p) { return p.id === d.personne_id; }) ? { id: d.personne_id, nom: d.nom } : null, nomExt: d.personne_id ? '' : d.nom, raquette: d.raquette || '', fourni: d.fourni_par, cordage: encore ? d.cordage_id : '', perso: d.cordage_perso || '',
        tension: d.tension || '', avant: '', note: '' };
      cordDeposer(box); window.scrollTo(0, document.querySelector('[data-cfour]').getBoundingClientRect().top + window.scrollY - 120);
      toast(d.fourni_par === 'club' && !encore ? 'Ce cordage n\'est plus proposé : choisis-en un autre' : 'Formulaire rempli comme la dernière fois');
    };
  });
  remplirPresence();
  Array.prototype.forEach.call(box.querySelectorAll('[data-cfour]'), function (b) { b.onclick = function () { F.fourni = b.dataset.cfour; cordDeposer(box); }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-ccord]'), function (b) { b.onclick = function () { F.cordage = b.dataset.ccord; cordDeposer(box); }; });
  $('cf-go').onclick = function () {
    if (F.autre) { if (!F.autreNom.trim() || F.autreNom.trim().indexOf(' ') < 0) return toast('Indique le nom et le prénom de la personne'); if (!F.qui || F.qui === 'ext') F.qui = S.pers[0].id; }
    if (!F.qui) return toast('Choisis pour qui');
    if (F.qui === 'ext' && !F.nomExt.trim()) return toast('Indique le nom du joueur');
    if (F.fourni === 'club' && !F.cordage) return toast('Choisis un cordage');
    if (F.fourni === 'joueur' && !F.perso.trim()) return toast('Indique ton cordage');
    var row = {
      personne_id: F.qui === 'ext' ? null : F.qui, nom: F.qui === 'ext' ? F.nomExt.trim() : F.autre ? F.autreNom.trim() : '-', pour_tiers: !!F.autre && F.qui !== 'ext', raquette: F.raquette.trim() || null,
      fourni_par: F.fourni, cordage_id: F.fourni === 'club' ? F.cordage : null, cordage_perso: F.fourni === 'joueur' ? F.perso.trim() : null,
      tension: F.tension.trim() || null, besoin_avant: F.avant || null, note: F.note.trim() || null
    };
    $('cf-go').disabled = true;
    var memoPid = F.qui !== 'ext' && !F.autre ? F.qui : null, garder = !!F.memo, avait = !!memoCordage(memoPid);
    var reglages = { raquette: row.raquette || '', fourni: F.fourni, cordage: row.cordage_id || '', perso: row.cordage_perso || '', tension: row.tension || '', note: row.note || '' };
    q(sb.from('cordage_demandes').insert(row)).then(function () {
      CF = null;
      if (!memoPid) return;
      var m = garder ? sb.from('cordage_memos').upsert({ personne_id: memoPid, reglages: reglages, maj_le: new Date().toISOString() }, { onConflict: 'user_id,personne_id' })
        : avait ? sb.from('cordage_memos').delete().eq('personne_id', memoPid) : null;
      return m ? q(m).catch(function () { toast('Demande enregistrée, mais les réglages n\'ont pas pu être mémorisés'); }) : null;
    }).then(function () {
      return chargerCordage();
    }).then(function () {
      var att = C.file.filter(function (x) { return x.a_moi && x.statut === 'attente'; }).slice(-1)[0];
      box.innerHTML = '<section class="card stack" style="gap:10px;text-align:center"><span style="font-size:40px">🎾</span><b style="font-size:18px">Demande enregistrée</b>' +
        '<span class="mut">Laisse maintenant ta raquette au club house, avec une étiquette à ton nom.' + (att ? ' Tu es ' + att.rang + (att.rang === 1 ? 'r' : '') + 'e dans la file.' : '') + '</span></section>' +
        blocPush() + '<a class="btn line" href="#/cordage/attente">Voir la file d\'attente</a>';
      lierPush();
    }).catch(function () { toast('Envoi impossible, réessaie'); $('cf-go').disabled = false; });
  };
}

function cordListe(box, statut) {
  var cordeur = false, now = debutJour(new Date()); // gestion de l'atelier : « Mon espace cordeur »
  var h = '';
  if (cordeur) {
    var l = C.dem.filter(function (d) { return statut === 'attente' ? d.statut === 'attente' : (d.statut === 'fini' || (d.statut === 'recupere' && !d.paye)); });
    if (statut === 'attente') l.sort(function (a, b) { return (a.besoin_avant || '9999') < (b.besoin_avant || '9999') ? -1 : (a.besoin_avant || '9999') > (b.besoin_avant || '9999') ? 1 : (a.created_at < b.created_at ? -1 : 1); });
    if (!l.length) h += '<section class="card empty">' + (statut === 'attente' ? 'Aucune raquette en attente. 👌' : 'Aucune raquette à récupérer ou à régler.') + '</section>';
    h += l.map(function (d) {
      var urgent = d.besoin_avant && (new Date(d.besoin_avant + 'T12:00:00') - now) < 3 * 864e5;
      var wa = telWa(d.telephone);
      var info = [
        d.raquette ? esc(d.raquette) : '',
        d.fourni_par === 'club' ? 'Cordage club : ' + esc(d.cordages ? d.cordages.nom : '?') : 'Cordage perso : ' + esc(d.cordage_perso || '?'),
        d.tension ? 'Tension : ' + esc(d.tension) : ''
      ].filter(Boolean).join('<br>');
      var etat = statut === 'attente'
        ? (d.besoin_avant ? '<span class="badge" style="background:' + (urgent ? 'var(--ko)' : 'var(--soft)') + ';color:' + (urgent ? '#fff' : 'var(--tx)') + '">Pour le ' + esc(fmtCourt(new Date(d.besoin_avant + 'T12:00:00'))) + '</span>' : '')
        : '<span class="badge" style="background:' + (d.statut === 'recupere' ? 'var(--soft)' : 'var(--ok)') + ';color:' + (d.statut === 'recupere' ? 'var(--tx)' : '#fff') + '">' + (d.statut === 'recupere' ? 'Récupérée' : 'À récupérer') + '</span> <span class="badge" style="background:' + (d.paye ? 'var(--soft)' : 'var(--ac)') + ';color:' + (d.paye ? 'var(--tx)' : '#fff') + '">' + (d.paye ? 'Réglée' : 'À régler') + '</span>';
      var msg = 'Bonjour ! C\'est le club CLOCA Tennis 🎾 La raquette de ' + d.nom.split(' ')[0] + ' est cordée et t\'attend au club house' + (d.prix != null ? ' (' + euros(d.prix) + ')' : '') + '. À bientôt !';
      var actions = statut === 'attente'
        ? '<div class="grid2"><button class="btn line" data-csup="' + d.id + '">Supprimer</button><button class="btn" data-cfini="' + d.id + '">Prête ✓</button></div>'
        : '<div class="grid2">' + (d.statut === 'fini' ? '<button class="btn line" data-crec="' + d.id + '">Récupérée</button>' : '<span></span>') + (!d.paye ? '<button class="btn navy" data-cpaye="' + d.id + '">Réglée</button>' : '') + '</div>' +
          '<div class="grid2">' + (wa ? '<a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/' + wa + '?text=' + encodeURIComponent(msg) + '">WhatsApp</a>' : '<span></span>') +
          (d.personne_id ? '<button class="btn ghost" data-cnotif="' + d.id + '">' + (d.notifie_le ? 'Renvoyer la notif' : 'Envoyer la notif') + '</button>' : '') + '</div>';
      return '<section class="card stack" style="gap:8px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div class="stack"><b style="font-size:16px">' + esc(d.nom) + '</b><span class="mut xs">Déposée le ' + esc(fmtCourt(new Date(d.created_at))) + (d.fini_le ? ' · prête le ' + esc(fmtCourt(new Date(d.fini_le))) : '') + (d.notifie_le ? ' · notifiée' : '') + '</span></div><b class="disp" style="font-size:22px">' + euros(d.prix) + '</b></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' + etat + '</div><span class="small">' + info + '</span>' +
        (d.note ? '<span class="small" style="background:var(--soft);border-radius:10px;padding:8px 10px">' + esc(d.note) + '</span>' : '') +
        (d.telephone ? '<a class="small" href="tel:' + esc(d.telephone.replace(/\s/g, '')) + '" style="font-weight:600">' + esc(d.telephone) + '</a>' : '') + actions + '</section>';
    }).join('');
  } else {
    var mes = C.dem.filter(function (d) { return aMoi(d) && (statut === 'attente' ? d.statut === 'attente' : (d.statut === 'fini' || (d.statut === 'recupere' && !d.paye))); });
    mes.forEach(function (d) {
      var f = C.file.filter(function (x) { return x.id === d.id; })[0];
      h += '<section class="card stack" style="gap:8px;border:2px solid ' + (statut === 'attente' ? 'var(--ac)' : 'var(--ok)') + '"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:16px">' + esc(d.nom) + '</b><b class="disp" style="font-size:22px">' + euros(d.prix) + '</b></div>' +
        '<span class="small">' + (statut === 'attente' ? (f ? '<b>' + f.rang + (f.rang === 1 ? 're' : 'e') + ' dans la file</b> · ' : '') + 'déposée le ' + esc(fmtCourt(new Date(d.created_at))) : (d.statut === 'fini' ? '<b style="color:var(--ok)">Prête, elle t\'attend au club house</b>' : 'Récupérée') + (!d.paye ? ' · reste à régler' : '')) + (d.paye ? ' · <b style="color:var(--ok)">déjà réglée</b>' : '') + '</span>' +
        '<span class="mut small">' + (d.fourni_par === 'club' ? esc(d.cordages ? d.cordages.nom : 'Cordage du club') : esc(d.cordage_perso || 'Cordage perso')) + (d.tension ? ' · ' + esc(d.tension) : '') + '</span>' +
        (statut === 'attente' && !d.paye ? '<button class="btn line" data-csup="' + d.id + '">Annuler ma demande</button>' : '') + '</section>';
    });
    if (statut === 'attente' && mes.length) h += blocPush(true);
    var file = C.file.filter(function (x) { return x.statut === statut; });
    h += '<div class="dayhead">' + (statut === 'attente' ? 'File d\'attente du club' : 'Raquettes prêtes au club house') + '</div>';
    h += file.length ? '<section class="card tight">' + file.map(function (x) {
      return '<div class="rk' + (x.a_moi ? ' me' : '') + '" style="grid-template-columns:34px minmax(0,1fr) auto"><span>' + x.rang + '</span><span>' + esc(x.joueur) + (x.a_moi ? ' <span class="xs" style="color:#6f43a0">· toi</span>' : '') + '</span><span class="mut xs">' +
        (statut === 'attente' ? (x.besoin_avant ? 'pour le ' + esc(fmtCourt(new Date(x.besoin_avant + 'T12:00:00'))) : 'déposée le ' + esc(fmtCourt(new Date(x.depose_le)))) : 'prête le ' + esc(fmtCourt(new Date(x.fini_le || x.depose_le)))) + '</span></div>';
    }).join('') + '</section>' : '<section class="card empty">' + (statut === 'attente' ? 'Aucune raquette en attente.' : 'Aucune raquette prête pour le moment.') + '</section>';
    if (statut === 'attente') h += '<a class="btn" href="#/cordage/deposer">Déposer une raquette</a>';
  }
  box.innerHTML = h;
  lierPush();
  var maj = function (id, champs, msg) {
    return q(sb.from('cordage_demandes').update(champs).eq('id', id)).then(function () { toast(msg); return chargerCordage(); }).then(function () { render(); }).catch(function () { toast('Action impossible'); });
  };
  var notifier = function (id) {
    return sb.functions.invoke('cordage-notifier', { body: { demande_id: id } }).then(function (r) {
      var d = r.data || {};
      if (r.error || d.erreur) toast('Notification non envoyée');
      else if (d.envoyes) toast('Notification envoyée sur ' + d.envoyes + ' appareil' + (d.envoyes > 1 ? 's' : ''));
      else toast('Pas de notif possible (' + (d.raison || 'non activées') + ') : utilise WhatsApp');
    }).catch(function () { toast('Notification non envoyée'); });
  };
  Array.prototype.forEach.call(box.querySelectorAll('[data-cfini]'), function (b) {
    b.onclick = function () {
      b.disabled = true; var id = b.dataset.cfini;
      q(sb.from('cordage_demandes').update({ statut: 'fini' }).eq('id', id)).then(function () {
        var d = C.dem.filter(function (x) { return x.id === id; })[0];
        return d && d.personne_id ? notifier(id) : toast('Raquette prête. Préviens le joueur par WhatsApp.');
      }).then(chargerCordage).then(function () { go('#/cordage/pretes'); }).catch(function () { toast('Action impossible'); b.disabled = false; });
    };
  });
  Array.prototype.forEach.call(box.querySelectorAll('[data-crec]'), function (b) { b.onclick = function () { maj(b.dataset.crec, { statut: 'recupere' }, 'Raquette récupérée'); }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-cpaye]'), function (b) { b.onclick = function () { maj(b.dataset.cpaye, { paye: true }, 'Paiement noté'); }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-cnotif]'), function (b) { b.onclick = function () { b.disabled = true; notifier(b.dataset.cnotif).then(chargerCordage).then(render); }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-csup]'), function (b) {
    b.onclick = function () {
      if (!confirm(cordeur ? 'Supprimer cette demande ?' : 'Annuler ta demande de cordage ?')) return;
      q(sb.from('cordage_demandes').delete().eq('id', b.dataset.csup)).then(function () { toast(cordeur ? 'Demande supprimée' : 'Demande annulée'); return chargerCordage(); }).then(render).catch(function () { toast('Action impossible'); });
    };
  });
}

function cordReglages(box) {
  var h = '<section class="card stack" style="gap:10px"><span class="eyebrow">Barème</span>' +
    '<label class="f">Pose seule (cordage apporté par le joueur), en €<div style="display:flex;gap:8px"><input class="f" id="cr-pose" inputmode="decimal" value="' + esc(String(tarifPose() == null ? '' : tarifPose()).replace('.', ',')) + '"><button class="btn" id="cr-pose-ok" style="width:auto">OK</button></div></label></section>' +
    '<section class="card stack" style="gap:10px"><span class="eyebrow">Cordages du club (pose comprise)</span>' +
    C.cordages.map(function (c) {
      return '<div class="stack" style="gap:6px;padding-bottom:10px;border-bottom:1px solid var(--line)"><input class="f" data-cnom="' + c.id + '" value="' + esc(c.nom) + '" aria-label="Nom du cordage">' +
        '<div style="display:flex;gap:8px;align-items:center"><input class="f" data-cprix="' + c.id + '" inputmode="decimal" value="' + esc(String(+c.prix).replace('.', ',')) + '" aria-label="Prix" style="width:110px"><span>€</span>' +
        '<label class="check" style="margin-left:auto"><input type="checkbox" data-cact="' + c.id + '"' + (c.actif ? ' checked' : '') + '>Proposé</label></div>' +
        '<textarea class="f" data-cdesc="' + c.id + '" rows="2" placeholder="Ce que c\'est (guide des cordages)">' + esc(c.description) + '</textarea>' +
        '<textarea class="f" data-cpq="' + c.id + '" rows="2" placeholder="Pour qui ?">' + esc(c.pour_qui) + '</textarea>' +
        '<textarea class="f" data-csen="' + c.id + '" rows="2" placeholder="Sensations, conseils">' + esc(c.sensation) + '</textarea>' +
        '<details' + (aProfil(c) ? '' : '') + '><summary class="small" style="cursor:pointer;font-weight:600">Profil (graphique) : notes de 0 à 100</summary><div class="stack" style="gap:6px;margin-top:8px">' +
        AXES_CORDAGE.map(function (a) { var v = c.profil && c.profil[a[0]] != null ? c.profil[a[0]] : ''; return '<label class="small" style="display:grid;grid-template-columns:120px 1fr 44px;gap:8px;align-items:center">' + a[1] + '<input type="range" min="0" max="100" step="1" data-cpf="' + c.id + '|' + a[0] + '" value="' + (v === '' ? 50 : v) + '"' + (v === '' ? ' data-vide="1"' : '') + '><b data-cpfv="' + c.id + '|' + a[0] + '">' + (v === '' ? '–' : v) + '</b></label>'; }).join('') +
        '<span class="mut xs">Laisse « – » si tu n\'as pas de note : le graphique n\'apparaît que quand les 6 sont remplies.</span></div></details>' +
        '<button class="btn line" data-csave="' + c.id + '">Enregistrer</button></div>';
    }).join('') +
    '<b class="small">Ajouter un cordage</b><input class="f" id="cr-nom" placeholder="Ex. Tecnifibre X-One Biphase 1.30"><div style="display:flex;gap:8px"><input class="f" id="cr-prix" inputmode="decimal" placeholder="Prix en €"><button class="btn" id="cr-add" style="width:auto">Ajouter</button></div></section>';
  if (S.isDir) h += '<section class="card stack" style="gap:10px" id="cr-cordeurs"><span class="eyebrow">Cordeurs</span><span class="mut small">Chargement…</span></section>';
  box.innerHTML = h;
  var num = function (v) { var n = parseFloat(String(v).replace(',', '.')); return isNaN(n) || n < 0 ? null : n; };
  var apres = function (msg) { toast(msg); chargerCordage().then(function () { cordReglages(box); }); };
  $('cr-pose-ok').onclick = function () {
    var n = num($('cr-pose').value); if (n == null) return toast('Prix invalide');
    q(sb.from('cordage_tarifs').update({ prix: n }).eq('code', 'pose')).then(function () { apres('Tarif enregistré'); }).catch(function () { toast('Action impossible'); });
  };
  Array.prototype.forEach.call(box.querySelectorAll('[data-cpf]'), function (r) { r.oninput = function () { delete r.dataset.vide; box.querySelector('[data-cpfv="' + r.dataset.cpf + '"]').textContent = r.value; }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-csave]'), function (b) {
    b.onclick = function () {
      var id = b.dataset.csave, n = num(box.querySelector('[data-cprix="' + id + '"]').value), nom = box.querySelector('[data-cnom="' + id + '"]').value.trim();
      if (n == null || !nom) return toast('Nom ou prix invalide');
      var tx = function (a) { var v = box.querySelector('[data-' + a + '="' + id + '"]').value.trim(); return v || null; };
      var pf = {}, nbv = 0; AXES_CORDAGE.forEach(function (a) { var r = box.querySelector('[data-cpf="' + id + '|' + a[0] + '"]'); if (r && !r.dataset.vide) { pf[a[0]] = +r.value; nbv++; } });
      q(sb.from('cordages').update({ nom: nom, prix: n, actif: box.querySelector('[data-cact="' + id + '"]').checked, description: tx('cdesc'), pour_qui: tx('cpq'), sensation: tx('csen'), profil: nbv === AXES_CORDAGE.length ? pf : (nbv ? pf : null) }).eq('id', id)).then(function () { apres('Cordage enregistré'); }).catch(function () { toast('Action impossible'); });
    };
  });
  $('cr-add').onclick = function () {
    var n = num($('cr-prix').value), nom = $('cr-nom').value.trim();
    if (n == null || !nom) return toast('Indique un nom et un prix');
    q(sb.from('cordages').insert({ nom: nom, prix: n, ordre: C.cordages.length + 1 })).then(function () { apres('Cordage ajouté'); }).catch(function () { toast('Action impossible'); });
  };
  if (S.isDir) {
    var dessiner = function () {
      q(sb.rpc('cordeurs_liste')).then(function (l) {
        $('cr-cordeurs').innerHTML = '<span class="eyebrow">Cordeurs</span><span class="mut small">Ils voient toutes les demandes et préviennent les joueurs. La direction sportive a aussi ces droits.</span>' +
          (l.length ? l.map(function (c) { return '<div class="row"><span class="small">' + esc(c.email) + '</span><button class="chip" data-cret="' + c.user_id + '">Retirer</button></div>'; }).join('') : '<span class="small">Aucun cordeur pour l\'instant.</span>') +
          '<label class="f">Adresse mail du cordeur<input class="f" id="cr-mail" type="email" placeholder="Il doit s\'être connecté une fois à l\'appli"></label><button class="btn navy" id="cr-addc">Ajouter comme cordeur</button>';
        Array.prototype.forEach.call(document.querySelectorAll('[data-cret]'), function (b) { b.onclick = function () { q(sb.rpc('cordeur_retirer', { u: b.dataset.cret })).then(function () { toast('Cordeur retiré'); dessiner(); }); }; });
        $('cr-addc').onclick = function () {
          var m = $('cr-mail').value.trim(); if (!m) return;
          q(sb.rpc('cordeur_ajouter', { mail: m })).then(function (r) {
            if (r === 'inconnu') toast('Cette personne doit d\'abord se connecter une fois à l\'appli'); else { toast('Cordeur ajouté'); dessiner(); }
          }).catch(function () { toast('Action impossible'); });
        };
      }).catch(function () { $('cr-cordeurs').innerHTML = '<span class="mut small">Impossible de charger les cordeurs.</span>'; });
    };
    dessiner();
  }
}

// Notifications push sur cet appareil
function pushPossible() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
function estIos() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }
function estInstallee() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
// Installation de l'appli (Android / Chrome) : la notification affiche alors « CLOCA Tennis » au lieu de l'adresse du site
var INSTALL = null;
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); INSTALL = e; });
function blocInstaller() {
  if (estInstallee()) return '<section class="card"><span class="small" style="color:var(--ok)">✓ L\'appli est installée sur cet appareil.</span></section>';
  if (!INSTALL) return '<section class="card stack" style="gap:6px"><b>Installer l\'appli sur ce téléphone</b><span class="mut small">' + (estIos() ? 'Dans Safari : bouton Partager, puis « Sur l\'écran d\'accueil ».' : 'Dans le menu ⋮ du navigateur : « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ». Si l\'option n\'apparaît pas, l\'appli est sûrement déjà installée : cherche l\'icône CLOCA Tennis.') + '</span></section>';
  return '<section class="card stack" style="gap:8px"><b>Installer l\'appli sur ce téléphone</b><span class="mut small">Elle s\'ouvre comme une vraie appli, et les notifications s\'affichent au nom de « CLOCA Tennis ».</span><button class="btn navy" id="install-go">Installer CLOCA Tennis</button></section>';
}
function lierInstaller() {
  var b = $('install-go'); if (!b) return;
  b.onclick = function () { INSTALL.prompt(); INSTALL.userChoice.then(function (r) { INSTALL = null; if (r.outcome === 'accepted') toast('Appli installée'); render(); }); };
}
function blocPush(compact) {
  if (!S.user) return '';
  if (pushPossible() && Notification.permission === 'granted' && localStorageGet('cloca-push') === S.user.id) return compact ? '' : '<section class="card"><span class="small" style="color:var(--ok)">✓ Les notifications sont activées sur cet appareil.</span></section>';
  if (estIos() && !estInstallee()) return '<section class="card stack" style="gap:6px"><b>Être prévenu sur ton iPhone</b><span class="mut small">Installe d\'abord l\'appli : dans Safari, bouton Partager, puis « Sur l\'écran d\'accueil ». Ouvre-la depuis l\'icône et active les notifications. Sinon, le club te préviendra par WhatsApp.</span></section>';
  if (!pushPossible()) return '<section class="card"><span class="mut small">Ce navigateur ne gère pas les notifications : le club te préviendra par WhatsApp.</span></section>';
  if (Notification.permission === 'denied') return '<section class="card"><span class="mut small">Les notifications sont bloquées pour l\'appli dans les réglages de ton navigateur. Le club te préviendra par WhatsApp.</span></section>';
  return '<section class="card stack" style="gap:8px"><b>Être prévenu dès que c\'est prêt</b><span class="mut small">Active les notifications sur ce téléphone.</span><button class="btn navy" id="push-on">Activer les notifications</button></section>';
}
function localStorageGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function localStorageSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
function b64u(s) { var p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
// Promesse qui échoue au lieu d'attendre sans fin (service worker qui ne démarre pas, réseau coupé…)
function pushDelai(p, ms, motif) { return Promise.race([p, new Promise(function (_, ko) { setTimeout(function () { ko(new Error(motif)); }, ms); })]); }
// Pendant que le navigateur attend la réponse à sa demande d'autorisation (sur ordinateur, elle s'affiche près de la barre d'adresse, parfois juste une cloche)
function aideAutorisation() { return estIos() ? 'Touche <b>« Autoriser »</b> dans la fenêtre qui vient de s\'ouvrir.' : 'Regarde <b>en haut à gauche</b> de ton navigateur, à côté de l\'adresse : une petite fenêtre (ou une <b>cloche</b>) te demande l\'autorisation. Clique sur <b>« Autoriser »</b>.'; }
function messageEchecPush(e) {
  var m = e && e.message;
  if (m === 'refus') return 'Tu n\'as pas autorisé les notifications. Pour changer d\'avis : clique sur le <b>cadenas</b> à gauche de l\'adresse → <b>Notifications</b> → <b>Autoriser</b>, puis réessaie.';
  if (m === 'sw') return 'L\'appli n\'a pas pu se préparer sur cet appareil. Recharge la page, puis réessaie.';
  return 'Activation impossible sur cet appareil (navigation privée ou navigateur trop ancien ?). Essaie avec Chrome, Edge ou l\'appli installée.';
}
function swEnregistrer() { return navigator.serviceWorker.register('sw.js', { scope: './' }); }
function activerPush() {
  return Notification.requestPermission().then(function (perm) {
    if (perm !== 'granted') throw new Error('refus');
    return swEnregistrer().then(function () { return pushDelai(navigator.serviceWorker.ready, 15000, 'sw'); });
  }).then(function (reg) {
    return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID_PUBLIC) }); });
  }).then(function (sub) {
    var j = sub.toJSON();
    return q(sb.rpc('push_enregistrer', { endpoint: j.endpoint, p256dh: j.keys.p256dh, cle: j.keys.auth, appareil: navigator.userAgent }));
  }).then(function () { localStorageSet('cloca-push', S.user.id); });
}
function oublierPush() {
  if (!pushPossible() || !navigator.serviceWorker.controller) return Promise.resolve();
  return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
    localStorageSet('cloca-push', '');
    return sub ? sb.from('push_abonnements').delete().eq('endpoint', sub.endpoint) : null;
  }).catch(function () { });
}
function lierPush() {
  var b = $('push-on'); if (!b) return;
  b.onclick = function () {
    var fini = false, info = document.createElement('span'); info.className = 'small'; info.style.display = 'none'; b.parentNode.insertBefore(info, b.nextSibling);
    var dire = function (h) { info.innerHTML = h; info.style.display = ''; };
    b.disabled = true;
    setTimeout(function () { if (!fini && Notification.permission === 'default') dire(aideAutorisation()); }, 1200);
    activerPush().then(function () { fini = true; toast('Notifications activées'); b.parentNode.innerHTML = '<span class="small" style="color:var(--ok)">✓ Les notifications sont activées sur cet appareil.</span>'; })
      .catch(function (e) { fini = true; b.disabled = false; dire(messageEchecPush(e)); });
  };
}

// ---------- Présence au club (rouge / orange / vert) ----------
var PRES = null, PRES_T = 0, PAUSES = null;
// Vacances, trêve, jours fériés : pas de cours, donc personne au club par défaut
function pauseDu(j) { var iso = isoJour(j); return (PAUSES || []).filter(function (v) { return iso >= v.debut && iso <= v.fin; }).sort(function (a, b) { return (b.fin > b.debut) - (a.fin > a.debut); })[0] || null; }
var ETATS = {
  ouvert: { c: '#1f8a4c', t: 'Club house ouvert', d: 'Quelqu\'un est à l\'accueil pour te rendre ta raquette.' },
  coach: { c: '#d9822b', t: 'Un coach est au club', d: 'Il est sur le terrain : pas toujours disponible pour rendre une raquette.' },
  ferme: { c: '#c62f2f', t: 'Club house fermé', d: 'Personne n\'est présent pour le moment.' }
};
function chargerPresence(force) {
  if (!force && PRES && Date.now() - PRES_T < 60e3) return Promise.resolve(PRES);
  return Promise.all([
    q(sb.from('club_presence').select('etat, jusqua, message, maj_le').eq('id', 1).maybeSingle()),
    PAUSES ? Promise.resolve(PAUSES) : q(sb.from('periodes_sans_cours').select('debut, fin, libelle')).catch(function () { return []; })
  ]).then(function (r) { PRES = r[0]; PAUSES = r[1] || []; PRES_T = Date.now(); return PRES; });
}
// Horaires habituels (jour : 1 = lundi … 7 = dimanche)
var HORAIRES = {
  clubhouse: { 3: [['09:30', '12:00'], ['14:00', '16:30']], 6: [['09:30', '12:00'], ['14:00', '16:30']] },
  coach: { 1: [['17:30', '22:45']], 2: [['17:30', '22:45']], 3: [['09:00', '21:00']], 4: [['17:30', '22:15']], 5: [['17:30', '22:45']], 6: [['09:00', '16:00']] }
};
var MOIS_P = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
var JOURS = ['', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
function aHeure(j, hm) { var x = new Date(j), t = hm.split(':'); x.setHours(+t[0], +t[1], 0, 0); return x; }
function creneauEnCours(type, now) {
  now = now || new Date(); var js = now.getDay() || 7;
  if (pauseDu(now)) return null;
  var l = (HORAIRES[type][js] || []).map(function (c) { return { debut: aHeure(now, c[0]), fin: aHeure(now, c[1]) }; });
  return l.filter(function (c) { return now >= c.debut && now < c.fin; })[0] || null;
}
function prochainCreneau(type) {
  var now = new Date();
  for (var k = 0; k < 60; k++) {
    var j = new Date(now); j.setDate(j.getDate() + k); var js = j.getDay() || 7;
    if (pauseDu(j)) continue;
    var c = (HORAIRES[type][js] || []).map(function (x) { return aHeure(j, x[0]); }).filter(function (d) { return d > now; })[0];
    if (c) return c;
  }
  return null;
}
function quandTexte(d) {
  var auj = debutJour(new Date()), dj = debutJour(d), n = Math.round((dj - auj) / 864e5);
  return (n === 0 ? 'aujourd\'hui' : n === 1 ? 'demain' : JOURS[d.getDay() || 7] + (n > 6 ? ' ' + d.getDate() + ' ' + MOIS_P[d.getMonth()] : '')) + ' à ' + fmtH(d);
}
// Ce qu'on affiche : la mise à jour manuelle tant qu'elle court, sinon les horaires des cours
function etatAffiche(p) {
  var now = new Date();
  if (p && p.jusqua && new Date(p.jusqua) > now) return { etat: p.etat, fin: new Date(p.jusqua), manuel: true, message: p.message };
  var c = creneauEnCours('coach');
  if (c) return { etat: 'coach', fin: c.fin, auto: true };
  return { etat: 'ferme', prochain: prochainCreneau('coach'), pause: pauseDu(now) };
}
function estEquipe() { return S.user && S.roles.length > 0; }
function remplirPresence() {
  var box = $('presence'); if (!box || !sb) return;
  chargerPresence().then(function (p) {
    if (!$('presence')) return;
    var A = etatAffiche(p), E = ETATS[A.etat], ch = creneauEnCours('clubhouse');
    var h = '<section class="card stack" style="gap:6px"><div style="display:flex;gap:10px;align-items:center"><span class="dot" style="width:14px;height:14px;background:' + E.c + ';box-shadow:0 0 0 4px ' + E.c + '33"></span>' +
      '<b>' + E.t + (A.fin ? ' jusqu\'à ' + fmtH(A.fin) : '') + '</b></div>' +
      '<span class="mut small">' + (A.pause ? esc(A.pause.libelle) + ' : pas de cours collectifs.' + (A.prochain ? ' Reprise ' + quandTexte(A.prochain) + '.' : '') : E.d + (A.etat === 'ferme' && A.prochain ? ' Prochain créneau : ' + quandTexte(A.prochain) + '.' : '')) + '</span>' +
      (A.message ? '<span class="small">' + esc(A.message) + '</span>' : '') +
      (A.etat === 'coach' && ch ? '<span class="mut xs">Le club house ouvre normalement à cette heure : l\'accueil le confirmera ici.</span>' : '') +
      (A.manuel && p.maj_le ? '<span class="mut xs">Mis à jour à ' + fmtH(new Date(p.maj_le)) + '</span>' : A.auto ? '<span class="mut xs">D\'après les horaires des cours</span>' : '');
    if (estEquipe()) {
      var finCh = ch ? ch.fin : new Date(Date.now() + 2 * 3600e3);
      h += A.etat === 'ouvert' && A.manuel
        ? '<button class="btn line" id="pres-fermer" style="margin-top:4px">Je ferme le club house</button>'
        : '<button class="btn" id="pres-ouvrir" style="margin-top:4px;background:#1f8a4c">J\'ouvre le club house' + (ch ? ' jusqu\'à ' + fmtH(ch.fin) : '') + '</button>';
      h += '<button class="btn ghost" id="pres-edit">Autre mise à jour</button>';
    }
    // Accueil : une tuile carrée (état + heure) ; un appui affiche le détail et, pour l'équipe, les boutons
    var det = $('presence-det');
    if (det) {
      var court = { ouvert: 'Ouvert', coach: 'Coach au club', ferme: 'Fermé' }[A.etat];
      var sous = A.pause ? esc(A.pause.libelle) : A.fin ? 'jusqu\'à ' + fmtH(A.fin) : A.etat === 'ferme' && A.prochain ? 'Ouvre ' + esc(quandTexte(A.prochain)) : '';
      if (box.classList.contains('acc-ch')) {
        // Accueil : petite case (25 % de la rangée), même esprit que les raccourcis ; un appui ouvre le détail
        var mot = { ouvert: 'Ouvert', coach: 'Coach', ferme: 'Fermé' }[A.etat];
        var bas = A.pause ? esc(A.pause.libelle) : A.fin ? 'jusqu\'à ' + fmtH(A.fin) : A.etat === 'ferme' && A.prochain ? 'Ouvre ' + esc(quandCourt(A.prochain)) : '';
        box.innerHTML = '<button class="tile acc-ch-t" id="pres-tile" aria-expanded="' + (S.presDet ? 'true' : 'false') + '" aria-label="Club house : ' + E.t + '"><span class="acc-lab mut">Club house</span>' +
          '<span style="display:flex;align-items:center;gap:6px;min-width:0"><span class="dot" style="width:9px;height:9px;flex:none;background:' + E.c + ';box-shadow:0 0 0 3px ' + E.c + '33"></span><b style="color:' + E.c + '">' + mot + '</b></span>' + (bas ? '<span class="mut xs">' + bas + '</span>' : '') + '</button>';
        det.innerHTML = S.presDet ? h + '</section>' : '';
        $('pres-tile').onclick = function () { S.presDet = !S.presDet; remplirPresence(); };
      } else {
      box.innerHTML = '<button class="tile tile-top" id="pres-tile" aria-expanded="' + (S.presDet ? 'true' : 'false') + '"><span style="display:flex;align-items:center;gap:8px"><span class="dot" style="width:12px;height:12px;flex:none;background:' + E.c + ';box-shadow:0 0 0 4px ' + E.c + '33"></span><span class="xs mut" style="text-transform:uppercase;letter-spacing:.6px;font-weight:600">Club house</span></span>' +
        '<b style="font-size:19px;color:' + E.c + '">' + court + '</b><span class="mut small">' + (sous || (estEquipe() ? 'Appuie pour mettre à jour' : 'Appuie pour le détail')) + '</span></button>';
      det.innerHTML = S.presDet ? h + '</section>' : '';
      $('pres-tile').onclick = function () { S.presDet = !S.presDet; remplirPresence(); };
      }
    } else box.innerHTML = h + '</section>';
    var maj = function (row, msg) { q(sb.from('club_presence').update(row).eq('id', 1)).then(function () { toast(msg); return chargerPresence(true); }).then(remplirPresence).catch(function () { toast('Mise à jour impossible'); }); };
    if ($('pres-ouvrir')) $('pres-ouvrir').onclick = function () { if (!ch) finCh.setMinutes(Math.ceil(finCh.getMinutes() / 15) * 15, 0, 0); maj({ etat: 'ouvert', jusqua: finCh.toISOString(), message: null }, 'Club house ouvert'); };
    if ($('pres-fermer')) $('pres-fermer').onclick = function () { maj({ etat: 'ferme', jusqua: null, message: null }, 'Club house fermé'); };
    if ($('pres-edit')) $('pres-edit').onclick = function () { editerPresence($('presence-det') || box, p, A.etat); };
  }).catch(function () { box.innerHTML = ''; });
}
function editerPresence(box, p, e) {
  var choix = e, fin = new Date(Date.now() + 2 * 3600e3); fin.setMinutes(Math.ceil(fin.getMinutes() / 15) * 15, 0, 0);
  var heure = p && p.jusqua && new Date(p.jusqua) > new Date() ? fmtH(new Date(p.jusqua)).replace('h', ':') : ('0' + fin.getHours()).slice(-2) + ':' + ('0' + fin.getMinutes()).slice(-2);
  var dessiner = function () {
    box.innerHTML = '<section class="card stack" style="gap:10px"><b>Qui est au club ?</b>' + ['ouvert', 'coach', 'ferme'].map(function (k) {
      return '<button type="button" class="pick' + (choix === k ? ' on' : '') + '" data-pres="' + k + '" style="width:100%;text-align:left;background:' + (choix === k ? 'var(--sun)' : 'var(--card)') + '"><span class="dot" style="background:' + ETATS[k].c + ';margin-right:10px"></span>' + ETATS[k].t + '</button>';
    }).join('') +
      '<label class="f">Jusqu\'à<input class="f" type="time" id="pres-h" value="' + heure + '" step="900"></label>' +
      (choix !== 'ferme' ? '<label class="f">Message (facultatif)<input class="f" id="pres-m" maxlength="120" value="' + esc(p && p.message || '') + '" placeholder="Ex. raquettes à récupérer au bureau"></label>' : '<span class="mut xs">Exemple : cours annulé, personne au club jusqu\'à l\'heure indiquée.</span>') +
      '<button class="btn line" id="pres-auto">Revenir aux horaires habituels</button>' +
      '<div class="grid2"><button class="btn line" id="pres-annul">Annuler</button><button class="btn" id="pres-ok">Enregistrer</button></div></section>';
    Array.prototype.forEach.call(box.querySelectorAll('[data-pres]'), function (b) { b.onclick = function () { heure = $('pres-h').value; choix = b.dataset.pres; dessiner(); }; });
    var envoyer = function (row, msg) { q(sb.from('club_presence').update(row).eq('id', 1)).then(function () { toast(msg); return chargerPresence(true); }).then(remplirPresence).catch(function () { toast('Mise à jour impossible'); }); };
    $('pres-annul').onclick = remplirPresence;
    $('pres-auto').onclick = function () { envoyer({ etat: 'ferme', jusqua: null, message: null }, 'Horaires habituels rétablis'); };
    $('pres-ok').onclick = function () {
      var hm = ($('pres-h').value || '').split(':'); if (hm.length < 2) return toast('Indique jusqu\'à quelle heure');
      var j = new Date(); j.setHours(+hm[0], +hm[1], 0, 0); if (j <= new Date()) return toast('L\'heure doit être après maintenant');
      envoyer({ etat: choix, jusqua: j.toISOString(), message: choix !== 'ferme' ? (($('pres-m').value || '').trim() || null) : null }, 'Présence mise à jour');
    };
  };
  dessiner();
}
function infosAtelier() {
  return '<section class="card stack" style="gap:8px"><span class="eyebrow">Atelier cordage du club</span>' +
    '<div class="row" style="padding:6px 0;border:0"><span class="mut small">Cordeur officiel</span><b class="small">' + esc(reg('cordage_cordeur', 'Skander')) + '</b></div>' +
    '<div class="row" style="padding:6px 0"><span class="mut small">Paiement</span><b class="small">' + esc(reg('cordage_paiement', 'En espèces, au retrait')) + '</b></div>' +
    '<span class="mut xs">' + esc(reg('cordage_consigne', 'Remplis le formulaire, laisse ta raquette au club house avec une étiquette à ton nom : tu es prévenu dès qu\'elle est cordée.')) + '</span></section>';
}


// ---------- Messagerie : messages du club, des coachs, actus et séances ----------
// ===== Cloche : notifications du compte (messages du club, fils, questionnaires, cordage, double…) =====
// Chaque envoi est gardé par la base (table notifications) ; la pastille compte ce qui n'est pas encore ouvert.
// Une notification passe en « lue » quand on la touche, ou quand on ouvre la page vers laquelle elle mène.
function chargerNotifs() {
  if (!S.user || S.apercu) { S.notifs = []; return Promise.resolve(); }
  return q(sb.from('notifications').select('id, titre, texte, url, nb, lu_le, created_at').order('created_at', { ascending: false }).limit(80))
    .then(function (l) {
      // Une notification déjà lue sur ce téléphone reste lue, même si l'enregistrement n'est pas encore arrivé dans la base
      var lues = {}; (S.notifs || []).forEach(function (n) { if (n.lu_le) lues[n.id] = n.lu_le; });
      S.notifs = (l || []).map(function (n) { if (!n.lu_le && lues[n.id]) n.lu_le = lues[n.id]; return n; });
      majCloche();
      notifsLuesPage(); // ouverte depuis une notification du téléphone : la page affichée lit ses notifications
    }).catch(function () { S.notifs = S.notifs || []; });
}
function notifsNonLues() { return (S.notifs || []).filter(function (n) { return !n.lu_le; }); }
function pastilleCloche(n) { return n ? '<span class="nb">' + (n > 99 ? '99+' : n) + '</span>' : ''; }
function majCloche() {
  var n = notifsNonLues().length;
  Array.prototype.forEach.call(document.querySelectorAll('.bell'), function (b) {
    var p = b.querySelector('.nb'); if (p) p.remove();
    if (n) b.insertAdjacentHTML('beforeend', pastilleCloche(n));
    b.setAttribute('aria-label', 'Notifications' + (n ? ', ' + n + ' non lue' + (n > 1 ? 's' : '') : ''));
    b.classList.toggle('sonne', n > 0);
  });
}
// La cloche prend la place de la balle dans l'en-tête de la page (accueil et en-têtes marine)
function poserCloche() {
  if (!S.user || S.apercu) return;
  var page = document.body.getAttribute('data-page');
  var h = document.querySelector('#app .hero, #app .darkhead' + (page === 'discussion' || page === 'message' ? '' : ', #app .pagehead'));
  if (!h || h.querySelector('.bell')) return;
  h.classList.add('a-cloche');
  h.insertAdjacentHTML('beforeend', '<a class="bell" href="#/notifs"><img src="cloche.png" alt="" width="44" height="46"></a>');
  majCloche();
}
// Ouvrir une page = lire les notifications qui y mènent
function notifsLuesPage() {
  if (!S.user || S.apercu) return;
  var ici = '/app/' + (location.hash || '#/accueil');
  var ids = notifsNonLues().filter(function (n) { return n.url === ici; }).map(function (n) { return n.id; });
  if (ids.length) notifsLire(ids);
}
function notifsLire(ids, tout) {
  var t = new Date().toISOString();
  (S.notifs || []).forEach(function (n) { if (!n.lu_le && (tout || ids.indexOf(n.id) >= 0)) n.lu_le = t; });
  majCloche();
  return q(sb.rpc('notifs_lues', tout ? { tout: true } : { ids: ids })).catch(function () { });
}
function iconeNotif(u) {
  return /#\/discussion\//.test(u) ? 'chat' : /#\/message\//.test(u) ? 'mail' : /#\/questionnaire\//.test(u) ? 'check' : /cordage/.test(u) ? 'racket' : /double/.test(u) ? 'trophy' : /\/gestion\//.test(u) ? 'tool' : 'bell';
}
function quandNotif(d) {
  var j = new Date(d), min = Math.round((Date.now() - j) / 60000);
  if (min < 1) return 'À l\'instant';
  if (min < 60) return 'Il y a ' + min + ' min';
  return quandMsg(d);
}
function ligneNotif(n) {
  var nl = !n.lu_le, txt = n.texte;
  if (n.nb > 1 && /#\/discussion\//.test(n.url)) txt = n.nb + ' nouveaux messages · ' + txt;
  return '<button class="row notif' + (nl ? ' nl' : '') + '" data-notif="' + esc(n.id) + '">' +
    '<span class="notif-ic">' + ic(iconeNotif(n.url), 20, '#fff') + '</span>' +
    '<span class="stack" style="flex:1;gap:2px;min-width:0;text-align:left"><span style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b class="notif-t">' + esc(n.titre) + '</b><span class="xs notif-q">' + esc(quandNotif(n.created_at)) + '</span></span>' +
    '<span class="small notif-x">' + esc(txt) + '</span></span>' + (nl ? '<span class="notif-pt" aria-label="Non lue"></span>' : '') + '</button>';
}
function pageNotifs() {
  var h = '<div class="darkhead"><div class="wrap">' + backLink('#/accueil', 'Accueil', true) + '<div class="kicker" style="margin-top:8px">MON COMPTE</div><h1>Notifications</h1></div></div><main>';
  if (!S.user) return h + '<section class="card empty">Connecte-toi pour voir tes notifications.</section></main>';
  var l = S.notifs || [], nl = l.filter(function (n) { return !n.lu_le; }), lu = l.filter(function (n) { return n.lu_le; });
  if (!l.length) return h + '<section class="card empty">Rien pour le moment. Messages du club, discussions, questionnaires, raquette prête… tout ce qui concerne ton compte arrivera ici.</section></main>';
  if (nl.length) h += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div class="sect" style="margin:0">Nouvelles · ' + nl.length + '</div><button class="btn ghost" id="notifs-tout" style="width:auto;padding:6px 12px">Tout marquer comme lu</button></div>' +
    '<section class="card list notifs">' + nl.map(ligneNotif).join('') + '</section>';
  if (lu.length) h += '<div class="sect">Déjà vues</div><section class="card list notifs">' + lu.map(ligneNotif).join('') + '</section>';
  return h + '<p class="mut xs" style="text-align:center">Les notifications sont gardées 3 mois.</p></main>';
}
function lierNotifs() {
  var t = $('notifs-tout');
  if (t) t.onclick = function () { notifsLire([], true); render(); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-notif]'), function (b) {
    b.onclick = function () {
      var n = (S.notifs || []).filter(function (x) { return x.id === b.dataset.notif; })[0];
      if (!n) return;
      var u = n.url || '/app/', lu = n.lu_le ? Promise.resolve() : notifsLire([n.id]);
      if (u.indexOf('/app/#') === 0) return go(u.slice(5));
      // Autre page (ex. espace gestion) : on attend que le « lu » soit enregistré avant de quitter l'appli (1,5 s maximum)
      Promise.race([lu, new Promise(function (r) { setTimeout(r, 1500); })]).then(function () { location.href = u; });
    };
  });
}

function chargerMessages() {
  S.msgs = [];
  if (!S.user || (S.apercu && S.apercu.ids)) return Promise.resolve(); // jamais connecté : aucun message reçu dans l'appli
  var champs = 'user_id, pour, lu_le, messages(id, created_at, auteur, expediteur, titre, texte, lien, repondre_a, repondre_libelle, repondre_mode, repondre_user, source, evenement_id)';
  // En aperçu, la direction voit les messages reçus par les comptes de cette famille (sans les marquer comme lus)
  var req = S.apercu ? q(sb.rpc('comptes_liste')).then(function (l) {
      var ids = (l || []).filter(function (c) { return c.foyer_id === S.apercu.foyer; }).map(function (c) { return c.user_id; });
      return ids.length ? q(sb.from('message_destinataires').select(champs).in('user_id', ids).limit(300)) : [];
    }) : q(sb.from('message_destinataires').select(champs).eq('user_id', S.user.id).limit(300));
  return req.then(function (l) {
      var vu = {};
      S.msgs = (l || []).filter(function (x) { if (!x.messages || vu[x.messages.id]) return false; vu[x.messages.id] = 1; return true; }).sort(function (a, b) { return a.messages.created_at < b.messages.created_at ? 1 : -1; });
    })
    .catch(function () { S.msgs = []; });
}
function nonLus() { return (S.msgs || []).filter(function (x) { return !x.lu_le; }); }
function totalNonLus() { return nonLus().length + discNonLus(); }
function cloche() {
  return ''; // remplacée par l'onglet Messages
  if (!S.user) return '';
  var n = nonLus().length;
  return '<a href="#/messages" class="cloche" aria-label="Messages' + (n ? ', ' + n + ' non lu' + (n > 1 ? 's' : '') : '') + '">' + ic('bell', 24, '#fff') + (n ? '<span class="nb">' + (n > 9 ? '9+' : n) + '</span>' : '') + '</a>';
}
function quandMsg(d) {
  var t = new Date(), j = new Date(d);
  if (j.toDateString() === t.toDateString()) return fmtH(j);
  var hier = new Date(); hier.setDate(hier.getDate() - 1);
  if (j.toDateString() === hier.toDateString()) return 'Hier';
  return fmtCourt(j);
}
// Onglet Messages : un filtre par usage. « Annonces » en premier (messages du club : remplace le WhatsApp Annonces),
// puis un filtre par catégorie de fils (CLOC'ARENA, Next Gen, Interclub, Double interne…), puis « Privés » (petites annonces).
// Seuls les filtres où la personne a quelque chose apparaissent ; chaque filtre affiche ses non-lus.
var MSGF = 'annonces';
var RECH = {}; // pages déjà rechargées une fois (message ou actu arrivés après l'ouverture de l'appli)
// « Club » réunit les fils de la vie sportive du club (CLOC'ARENA Tweener / Masters / Versus, CLOCA Next Gen…) : chacun ne voit que les siens
var MSG_ORDRE = ['annonces', 'club', 'Interclub'];
var MSG_NOM = { annonces: 'Annonces', club: 'Club', prives: 'Privés' };
var MSG_CLUB = ['CLOC\'ARENA', 'CLOCA Next Gen', 'Double interne', 'Club'];
function msgCat(d) { return d.type === 'prive' ? 'prives' : d.type === 'annonce' ? 'annonces' : MSG_CLUB.indexOf(d.categorie) >= 0 || !d.categorie ? 'club' : d.categorie === 'Interclubs' ? 'Interclub' : d.categorie; }
function ligneMsgClub(x) {
  var m = x.messages, nl = !x.lu_le;
  return '<a class="row" href="#/message/' + m.id + '" style="text-decoration:none;color:inherit;gap:12px;align-items:flex-start">' +
    '<span style="width:44px;height:44px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;background:var(--navy)">' + ic('bell', 20, '#fff') + '</span>' +
    '<span class="stack" style="flex:1;gap:2px;min-width:0"><span style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(m.expediteur) + '</b><span class="xs" style="flex:none;color:' + (nl ? 'var(--ac)' : 'var(--mut)') + '">' + esc(quandMsg(m.created_at)) + '</span></span>' +
    '<span style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;' + (nl ? 'font-weight:700' : 'color:var(--mut)') + '">' + esc(m.titre) + (x.pour ? ' · pour ' + esc(x.pour) : '') + '</span>' +
    (nl ? '<span class="badge" style="background:var(--ac);color:#fff;min-width:22px;justify-content:center;flex:none">1</span>' : '') + '</span></span></a>';
}
// ---------- Messages privés lancés par l'équipe (bouton + dans Messages) ----------
// Qui peut lancer : rôles cochés dans Gestion → Rôles et accès, ou tous les adhérents si « ouvert à tous » est coché (vérifié par la base).
function chargerPrive() {
  S.peutPrive = false; S.jeunesComptes = [];
  if (!S.user || S.apercu) return Promise.resolve();
  var l = [];
  S.acces = [];
  l.push(q(sb.rpc('peux_lancer_prive')).then(function (r) { S.peutPrive = r === true; }).catch(function () { }));
  if (S.roles.length || nomCoachCompte()) {
    l.push(q(sb.rpc('mes_acces')).then(function (r) { S.acces = r || []; }).catch(function () { S.acces = S.isDir ? ['*'] : []; }));
  }
  if (S.pers.some(function (p) { return p.profil === 'jeune'; })) l.push(q(sb.rpc('mes_jeunes_comptes')).then(function (r) { S.jeunesComptes = r || []; }).catch(function () { }));
  return Promise.all(l);
}
function quiRecoit(d) {
  if (!d.mineur) return 'Arrive à ' + esc(d.prenom);
  if (d.compte_jeune && !d.parents) return 'Arrive à ' + esc(d.prenom) + ' sur son compte (ses parents ne reçoivent pas ses messages)';
  return 'Arrive ' + (d.parents > 1 ? 'aux parents' : 'au parent') + (d.compte_jeune ? ' et à ' + esc(d.prenom) + ' sur son compte' : '');
}
// Droits réglés dans Gestion → Rôles et accès (la base vérifie la même chose)
function aAcces(mod) { return S.isDir || (S.acces || []).indexOf('*') >= 0 || (S.acces || []).indexOf(mod) >= 0; }
function coachDuGroupe(gid) {
  var nc = nomCoachCompte();
  return S.gere.indexOf(gid) >= 0 || (!!nc && ((AG && AG.creneaux) || []).some(function (c) { return c.groupe_id === gid && encadrePar(c.encadrant || '', nc); }));
}
function peutEcrireGroupe(gid) { return !S.apercu && (aAcces('ecrire_groupes') || coachDuGroupe(gid)); }
function nouveauMessage(choisi) {
  var E = { res: [], choisi: choisi || null, t: 0, q: '' };
  var ligneRes = function (d, i) {
    var dest = !d.comptes ? 'Pas encore de compte dans l\'appli' : quiRecoit(d);
    return '<button class="pick" data-dst="' + i + '"' + (d.comptes ? '' : ' disabled') + ' style="width:100%;text-align:left;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 12px;height:auto' + (d.comptes ? '' : ';opacity:.55') + '">' +
      '<b>' + esc(d.prenom + ' ' + d.nom) + '</b><span class="xs mut">' + [d.age != null ? d.age + ' ans' : '', d.niveau || ''].filter(Boolean).map(esc).join(' · ') + (d.age != null || d.niveau ? ' · ' : '') + dest + '</span></button>';
  };
  var dessiner = function () {
    var box = $('nm-corps'); if (!box) return;
    if (E.choisi) {
      var d = E.choisi;
      box.innerHTML = '<div class="card stack" style="gap:2px;padding:10px 12px;background:var(--soft)"><b>' + esc(d.prenom + ' ' + d.nom) + '</b><span class="xs mut">' + quiRecoit(d) + '</span></div>' +
        '<label class="f">Ton message<textarea class="f" id="nm-t" rows="5" maxlength="2000" placeholder="Bonjour…"></textarea></label>' +
        '<span class="xs mut">Conversation privée : la personne peut te répondre. La direction ne la lit que si quelqu\'un la signale.</span>' +
        '<div class="grid2"><button class="btn line" id="nm-back">Changer</button><button class="btn" id="nm-go">Envoyer</button></div>';
      $('nm-back').onclick = function () { E.choisi = null; dessiner(); };
      $('nm-t').focus();
      $('nm-go').onclick = function () {
        var t = $('nm-t').value.trim(); if (!t) return toast('Écris ton message');
        var b = this; b.disabled = true;
        q(sb.rpc('message_prive_nouveau', { p_personne: d.id, p_texte: t })).then(function (r) {
          sb.functions.invoke('discussion-notifier', { body: { message_id: r.message_id } }).catch(function () { });
          fermerModale(); toast('Message envoyé');
          return chargerDiscussions().then(function () { go('#/discussion/' + r.discussion_id); });
        }).catch(function (e) {
          b.disabled = false; var m = String(e && e.message || '');
          toast(m.indexOf('aucun compte') >= 0 ? 'Cette personne n\'a pas de compte dans l\'appli' : m.indexOf('non autorisé') >= 0 ? 'Tu n\'as pas l\'accès aux messages privés' : 'Envoi impossible, réessaie');
        });
      };
      return;
    }
    box.innerHTML = '<input class="f" id="nm-q" placeholder="Nom ou prénom d\'un adhérent" autocomplete="off" value="' + esc(E.q) + '"><div id="nm-r" class="stack" style="gap:6px;max-height:50vh;overflow:auto">' +
      (E.q.length < 2 ? '<span class="xs mut">Tape au moins 2 lettres.</span>' : E.res.length ? E.res.map(ligneRes).join('') : '<span class="xs mut">Personne trouvé.</span>') + '</div>';
    var inp = $('nm-q'); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
    inp.oninput = function () {
      E.q = inp.value.trim(); clearTimeout(E.t);
      E.t = setTimeout(function () {
        if (E.q.length < 2) { E.res = []; return majRes(); }
        var cherche = E.q;
        q(sb.rpc('destinataires_chercher', { p_q: cherche })).then(function (l) { if (cherche === E.q) { E.res = l || []; majRes(); } }).catch(function () { toast('Recherche impossible'); });
      }, 250);
    };
    lierRes();
  };
  var majRes = function () { var r = $('nm-r'); if (!r) return; r.innerHTML = E.q.length < 2 ? '<span class="xs mut">Tape au moins 2 lettres.</span>' : E.res.length ? E.res.map(ligneRes).join('') : '<span class="xs mut">Personne trouvé.</span>'; lierRes(); };
  var lierRes = function () { Array.prototype.forEach.call(document.querySelectorAll('[data-dst]'), function (b) { b.onclick = function () { E.choisi = E.res[+b.dataset.dst]; dessiner(); }; }); };
  modale('<div class="stack" style="gap:12px"><h2 style="margin:0;font-size:21px">Nouveau message</h2><div id="nm-corps" class="stack" style="gap:10px"></div></div>', dessiner);
}
// Bouton « Contacter » de l'atelier cordage (gestion) : ouvre la conversation privée déjà en cours avec la personne,
// sinon la fenêtre « Nouveau message » avec la personne déjà choisie (la discussion s'ouvre après l'envoi)
function pageContacter(pid, nom) {
  var h = '<div class="pagehead wrap">' + backLink('#/messages', 'Messages') + '<h1 style="font-size:26px">Contacter</h1></div><main>';
  if (!S.user) return h + '<section class="card empty">Connecte-toi pour envoyer un message.</section></main>';
  if (!S.peutPrive) return h + '<section class="card empty">Tu n\'as pas l\'accès aux messages privés.</section></main>';
  nom = nom ? decodeURIComponent(nom) : '';
  var vers = function (x) { location.replace('#/' + x); };
  setTimeout(function () {
    q(sb.from('discussions').select('id').eq('type', 'prive').eq('source', 'equipe').eq('personne_id', pid).eq('created_by', S.user.id).eq('archive', false).limit(1)).then(function (l) {
      if (l && l[0]) return vers('discussion/' + l[0].id);
      return (nom.length >= 2 ? q(sb.rpc('destinataires_chercher', { p_q: nom })) : Promise.resolve([])).then(function (r) {
        var d = (r || []).filter(function (x) { return x.id === pid; })[0];
        vers('messages');
        if (d && !d.comptes) return toast(d.prenom + ' n\'a pas de compte dans l\'appli : passe par WhatsApp ou mail');
        setTimeout(function () { nouveauMessage(d || null); }, 50);
      });
    }).catch(function () { vers('messages'); toast('Impossible d\'ouvrir la conversation'); });
  });
  return h + '<section class="card empty">Ouverture de la conversation…</section></main>';
}
function pageMessages() {
  var h = '<div class="pagehead wrap"><h1>Messages</h1></div><main>';
  if (!S.user) return h + '<section class="card empty">Connecte-toi pour voir tes messages.</section></main>';
  var club = S.msgs || [], discs = S.discs || [], par = { annonces: [] }, nb = { annonces: nonLus().length };
  club.forEach(function (x) { par.annonces.push({ t: x.messages.created_at, h: ligneMsgClub(x) }); });
  discs.forEach(function (d) {
    if (d.type === 'prive' && !d.dernier_le) return; // conversation ouverte mais encore vide : elle apparaît au premier message
    var c = msgCat(d);
    (par[c] = par[c] || []).push({ t: d.dernier_le || '', h: discLigne(d, false) });
    nb[c] = (nb[c] || 0) + (d.muet ? 0 : d.non_lus || 0);
  });
  // Les 4 filtres sont toujours affichés, même vides
  ['club', 'Interclub', 'prives'].forEach(function (c) { par[c] = par[c] || []; });
  var cats = Object.keys(par).sort(function (a, b) {
    var ia = a === 'prives' ? 98 : MSG_ORDRE.indexOf(a), ib = b === 'prives' ? 98 : MSG_ORDRE.indexOf(b);
    return (ia < 0 ? 50 : ia) - (ib < 0 ? 50 : ib) || a.localeCompare(b);
  });
  if (cats.indexOf(MSGF) < 0) MSGF = 'annonces';
  var items = (par[MSGF] || []).sort(function (a, b) { return a.t < b.t ? 1 : -1; });
  // Une seule ligne, de gauche à droite (même style que les sous-onglets de Club)
  // Pastille des non-lus en haut à droite de chaque filtre : le texte garde toute la place
  h += '<div class="seg msgseg">' + cats.map(function (c) {
    return '<button class="' + (MSGF === c ? 'on' : '') + '" data-msgf="' + esc(c) + '">' + esc(MSG_NOM[c] || c) + (nb[c] ? '<span class="msgnb">' + (nb[c] > 99 ? '99+' : nb[c]) + '</span>' : '') + '</button>';
  }).join('') + '</div>';
  if (MSGF === 'annonces' && nonLus().length > 1) h += '<button class="chip" id="msg-tout" style="align-self:flex-end">Tout marquer comme lu</button>';
  if (S.peutPrive && !S.apercu) h += '<button class="fab" id="msg-new" aria-label="Nouveau message" title="Nouveau message">' + ic('plus', 26, '#fff') + '<span>Nouveau message</span></button>';
  var liensG = MSGF === 'club' ? carteLiensGroupes(S.liensGrp) : ''; // liens externes des groupes, en haut du filtre « Club »
  h += liensG;
  h += items.length ? '<section class="card tight">' + items.map(function (i) { return i.h; }).join('') + '</section>'
    : liensG ? '' : '<section class="card empty">' + (({ annonces: 'Aucune annonce du club pour le moment. Les infos du club et des coachs arriveront ici, avec une notification.', club: 'Rien pour le moment. Les discussions CLOC\'ARENA et Next Gen dont tu fais partie arriveront ici.', Interclub: 'Rien pour le moment. Les discussions de ton équipe d\'interclub arriveront ici.', prives: S.peutPrive && !S.apercu ? 'Aucune conversation. Touche « Nouveau message » pour écrire à un adhérent du club.' : 'Aucune conversation. Touche « Envoyer un message » sous une petite annonce pour en démarrer une.' })[MSGF] || 'Rien pour le moment.') + '</section>';
  h += '</main>';
  setTimeout(function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-msgf]'), function (b) { b.onclick = function () { MSGF = b.dataset.msgf; render(); }; });
    if ($('msg-new')) $('msg-new').onclick = function () { nouveauMessage(); };
    lierLiensGroupes();
    if ($('msg-tout')) $('msg-tout').onclick = function () {
      var ids = nonLus().map(function (x) { return x.messages.id; });
      q(sb.rpc('messages_lus', { ids: ids })).then(function () { nonLus().forEach(function (x) { x.lu_le = new Date().toISOString(); }); render(); });
    };
  });
  return h;
}
function pageMessage(id) {
  var x = (S.msgs || []).filter(function (y) { return y.messages.id === id; })[0];
  var h = '<div class="pagehead wrap">' + backLink('#/messages', 'Messages') + '</div><main>';
  if (!x && S.user && !S.apercu && !RECH['msg:' + id]) {
    // Message arrivé pendant que l'appli était déjà ouverte (clic sur la notification) : on recharge la messagerie avant de conclure
    RECH['msg:' + id] = 1;
    chargerMessages().then(function () { if (location.hash === '#/message/' + id) render(); });
    return h + '<section class="card empty">Chargement du message…</section></main>';
  }
  if (!x) return h + '<section class="card empty">Message introuvable. Il a peut-être été retiré par le club.</section></main>';
  var m = x.messages;
  if (!x.lu_le && !S.apercu) { x.lu_le = new Date().toISOString(); q(sb.rpc('messages_lus', { ids: [m.id] })).catch(function () { }); }
  var d = new Date(m.created_at);
  h += '<section class="card stack" style="gap:12px"><span class="xs mut">' + esc(m.expediteur) + ' · ' + esc(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })) + ' à ' + fmtH(d) + '</span>' +
    '<h1 style="font-size:22px;margin:0">' + esc(m.titre) + '</h1>' +
    (x.pour ? '<span class="badge" style="align-self:flex-start;background:var(--ac);color:#fff">Pour ' + esc(x.pour) + '</span>' : '') +
    '<div class="small" style="white-space:pre-line;line-height:1.55">' + esc(m.texte) + '</div>' +
    (m.lien ? '<a class="btn ghost" href="' + esc(m.lien) + '">Voir le détail</a>' : '') + '</section>';
  var sujet = 'Re : ' + m.titre, corps = '\n\n\n— En réponse au message « ' + m.titre + ' » (' + m.expediteur + ', ' + fmtCourt(d) + ')' + (x.pour ? ' · concernant ' + x.pour : '');
  var mail = m.repondre_a ? '<a class="small" href="mailto:' + esc(m.repondre_a) + '?subject=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(corps) + '" style="color:var(--mut)">ou répondre par mail (' + esc(m.repondre_a) + ')</a>' : '';
  // Message lié à un événement qui demande Présent / Absent : on répond avec les boutons, pas par message
  var evM = m.evenement_id ? (S.evts || []).filter(function (e) { return e.id === m.evenement_id; })[0] : null;
  if (evM && peutRepondre(evM) && eligibles(evM).length && !S.apercu) {
    h += '<section class="card stack" style="gap:10px"><span class="eyebrow">Tu viens ?</span><span class="mut small">Pas besoin d\'écrire : indique simplement ta présence ici, le club la voit tout de suite.</span>' + boutonsPart(evM, eligibles(evM)) + '</section>';
    setTimeout(lierPart);
  } else if (evM) {
    h += '<section class="card"><span class="mut small">Pas besoin de répondre à ce message : toutes les infos sont dans l\'agenda.</span></section>';
  } else if (m.repondre_mode === 'aucun') {
    // message d'info : pas de réponse
  } else if (m.repondre_mode === 'prive' && (m.repondre_user || m.auteur) === S.user.id) {
    h += '<section class="card"><span class="mut small">Les réponses à ce message t\'arrivent en privé (Messages → Privés).</span></section>';
  } else if (m.repondre_mode === 'prive' && (m.repondre_user || m.auteur) && !S.apercu) {
    // Réponse en privé dans l'appli : un bouton ouvre directement la conversation avec la personne choisie à l'envoi
    var nomR = m.repondre_libelle || String(m.expediteur || '').split(' · ')[0];
    h += '<section class="card stack" style="gap:10px"><span class="eyebrow">Répondre</span><span class="mut small">Une question ? Écris directement à <b>' + esc(nomR) + '</b>, en privé dans l\'appli.</span>' +
      '<button class="btn" id="rp-ouvrir">' + ic('send', 18, '#fff') + ' Écrire à ' + esc(nomR) + '</button></section>';
    setTimeout(function () {
      if (!$('rp-ouvrir')) return;
      $('rp-ouvrir').onclick = function () {
        var b = this; b.disabled = true;
        q(sb.rpc('message_ouvrir_reponse', { p_message: m.id })).then(function (did) {
          DISC_REP[did] = m.titre;
          return chargerDiscussions().then(function () { go('#/discussion/' + did); });
        }).catch(function () { b.disabled = false; toast('Impossible d\'ouvrir la conversation, réessaie'); });
      };
    });
  } else if (!m.repondre_mode && m.auteur && m.auteur !== S.user.id && !S.apercu) {
    var qui = String(m.expediteur || '').split(' · ')[0];
    h += '<section class="card stack" style="gap:8px"><span class="eyebrow">Répondre à ' + esc(qui) + '</span><span class="mut small">Ta réponse arrive directement à ' + esc(qui) + ', dans une conversation privée (Messages → Privés).</span>' +
      '<textarea class="f" id="rp-t" rows="3" maxlength="2000" placeholder="Ta réponse…"></textarea><button class="btn" id="rp-go">' + ic('send', 18, '#fff') + ' Envoyer ma réponse</button>' + mail + '</section>';
    setTimeout(function () {
      if (!$('rp-go')) return;
      $('rp-go').onclick = function () {
        var t = $('rp-t').value.trim(); if (!t) return toast('Écris ta réponse');
        var b = this; b.disabled = true;
        q(sb.rpc('message_repondre', { p_message: m.id, p_texte: t })).then(function (r) {
          sb.functions.invoke('discussion-notifier', { body: { message_id: r.message_id } }).catch(function () { });
          toast('Réponse envoyée');
          return chargerDiscussions().then(function () { go('#/discussion/' + r.discussion_id); });
        }).catch(function () { b.disabled = false; toast('Envoi impossible, réessaie'); });
      };
    });
  } else if (m.repondre_a && m.repondre_mode !== 'prive') {
    h += '<section class="card stack" style="gap:8px"><span class="eyebrow">Répondre</span><span class="mut small">Ta réponse part par mail à <b>' + esc(m.repondre_libelle || m.repondre_a) + '</b>.</span>' +
      '<a class="btn" href="mailto:' + esc(m.repondre_a) + '?subject=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(corps) + '">' + ic('mail', 20, '#fff') + ' Répondre par mail</a></section>';
  }
  return h + '</main>';
}
// Coach (ou direction) : écrire à tout un groupe, jamais à un enfant seul
function formEcrireGroupe(gid, nomGroupe) {
  return '<section class="card stack" style="gap:10px"><span class="eyebrow">Écrire au groupe</span>' +
    '<span class="mut xs">Le message arrive dans la messagerie des familles du groupe, avec une notification, signé de ton nom. Les familles te répondent directement dans l\'appli (Messages → Privés).</span>' +
    '<label class="f">Objet<input class="f" id="eg-t" maxlength="120" placeholder="Ex. Séance de samedi en extérieur"></label>' +
    '<label class="f">Message<textarea class="f" id="eg-x" rows="4" maxlength="4000" placeholder="Ex. Pensez à prendre une gourde et une tenue chaude."></textarea></label>' +
    '<button class="btn" id="eg-ok">Envoyer au groupe</button></section>';
}
function lierEcrireGroupe(gid) {
  if (!$('eg-ok')) return;
  $('eg-ok').onclick = function () {
    var t = $('eg-t').value.trim(), x = $('eg-x').value.trim();
    if (!t || !x) return toast('Écris un objet et un message');
    if (S.apercu) return toast('Aperçu : rien n\'est envoyé');
    $('eg-ok').disabled = true;
    q(sb.rpc('envoyer_message', { p_titre: t, p_texte: x, p_cible: 'groupes', p_groupes: [gid] })).then(function (r) {
      sb.functions.invoke('notifier', { body: { mode: 'message', message_id: r.id } }).catch(function () { });
      toast('Message envoyé à ' + r.destinataires + ' famille' + (r.destinataires > 1 ? 's' : ''));
      $('eg-t').value = ''; $('eg-x').value = ''; $('eg-ok').disabled = false;
    }).catch(function (e) { toast(e && e.message ? e.message : 'Envoi impossible'); $('eg-ok').disabled = false; });
  };
}

// ---------- Guide pas à pas : installer l'appli, se connecter, s'y retrouver ----------
function estAndroid() { return /android/i.test(navigator.userAgent); }
// Navigateur « Internet » de Samsung (souvent par défaut sur les Galaxy) : menus différents de Chrome
function estSamsung() { return /SamsungBrowser/i.test(navigator.userAgent); }
function estMobile() { return estIos() || estAndroid(); }
function navInterne() { return /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|musical_ly|TikTok/i.test(navigator.userAgent) || (estAndroid() && /; wv\)/.test(navigator.userAgent)); }
function iosHorsSafari() { return estIos() && /CriOS|FxiOS|EdgiOS|OPiOS/i.test(navigator.userAgent); }
var URL_APPLI = 'https://clocatennis.fr/app/';
// Petites maquettes dessinées pour montrer où appuyer
function maquette(t) {
  var o = '#b4532a', cadre = function (h, c) { return '<svg viewBox="0 0 260 ' + h + '" width="100%" style="max-width:300px;display:block;margin:0 auto;pointer-events:none;user-select:none;-webkit-user-select:none" role="img" aria-hidden="true"><rect x="1" y="1" width="258" height="' + (h - 2) + '" rx="16" fill="#f4f6f8" stroke="#c9d3dc" stroke-width="2"/>' + c + '</svg>'; };
  var halo = function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + o + '" stroke-width="3.5"/><circle cx="' + x + '" cy="' + y + '" r="' + (r + 7) + '" fill="none" stroke="' + o + '" stroke-opacity=".35" stroke-width="3"/>'; };
  var txt = function (x, y, s, w, c, a) { return '<text x="' + x + '" y="' + y + '" font-family="system-ui,sans-serif" font-size="' + (w || 13) + '" fill="' + (c || '#12304a') + '"' + (a ? ' text-anchor="' + a + '"' : '') + '>' + s + '</text>'; };
  if (t === 'ios-partager') return cadre(170, '<rect x="14" y="16" width="232" height="70" rx="10" fill="#fff"/>' + txt(130, 56, 'clocatennis.fr/app', 14, '#5d6b78', 'middle') +
    '<rect x="1" y="104" width="258" height="64" fill="#fff"/><rect x="18" y="114" width="224" height="30" rx="9" fill="#e9edf1"/>' + txt(130, 134, 'clocatennis.fr', 12, '#5d6b78', 'middle') +
    '<g stroke="#2f6fd6" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M40 156l-6 0"/><path d="M80 150h0"/>' +
    '<path d="M124 154v-14M118 146l6-6 6 6"/><path d="M117 150v8h14v-8"/></g>' + halo(124, 151, 15) +
    txt(130, 98, '1. Touche ce bouton, en bas de Safari', 12.5, o, 'middle'));
  if (t === 'ios-ecran') return cadre(190, '<rect x="14" y="14" width="232" height="162" rx="12" fill="#fff"/>' +
    ['Copier', 'Ajouter à la liste de lecture', 'Ajouter un signet', 'Sur l\'écran d\'accueil', 'Imprimer'].map(function (l, i) {
      var y = 44 + i * 30, on = i === 3;
      return (on ? '<rect x="20" y="' + (y - 20) + '" width="220" height="28" rx="7" fill="#fbe3d8" stroke="' + o + '" stroke-width="2.5"/>' : '<line x1="24" y1="' + (y + 9) + '" x2="236" y2="' + (y + 9) + '" stroke="#eef1f4"/>') +
        txt(30, y, l, 13, on ? o : '#12304a') + (on ? '<rect x="212" y="' + (y - 14) + '" width="16" height="16" rx="4" fill="none" stroke="' + o + '" stroke-width="2"/><path d="M220 ' + (y - 10) + 'v8M216 ' + (y - 6) + 'h8" stroke="' + o + '" stroke-width="2"/>' : '');
    }).join(''));
  if (t === 'ios-ajouter') return cadre(150, '<rect x="14" y="14" width="232" height="122" rx="12" fill="#fff"/>' + txt(30, 40, 'Annuler', 13, '#2f6fd6') + txt(130, 40, 'Écran d\'accueil', 13, '#12304a', 'middle') +
    '<rect x="196" y="24" width="44" height="24" rx="7" fill="#fbe3d8" stroke="' + o + '" stroke-width="2.5"/>' + txt(218, 41, 'Ajouter', 12, o, 'middle') +
    '<image href="' + LOGO + '" x="30" y="64" width="52" height="52"/>' + txt(96, 86, 'CLOCA Tennis', 15) + txt(96, 106, 'clocatennis.fr', 12, '#5d6b78'));
  if (t === 'icone') return cadre(150, [0, 1, 2, 3].map(function (i) { return '<rect x="' + (28 + i * 56) + '" y="22" width="40" height="40" rx="10" fill="#d6dee6"/>'; }).join('') +
    '<rect x="28" y="80" width="40" height="40" rx="10" fill="#d6dee6"/><rect x="84" y="80" width="40" height="40" rx="10" fill="#fff"/><image href="' + LOGO + '" x="86" y="82" width="36" height="36"/>' + halo(104, 100, 26) + txt(104, 140, 'CLOCA Tennis', 11, o, 'middle'));
  if (t === 'android-menu') return cadre(190, '<rect x="14" y="14" width="232" height="30" rx="9" fill="#fff"/>' + txt(26, 34, 'clocatennis.fr/app', 12, '#5d6b78') +
    '<g fill="#12304a"><circle cx="234" cy="22" r="2.3"/><circle cx="234" cy="29" r="2.3"/><circle cx="234" cy="36" r="2.3"/></g>' + halo(234, 29, 11) +
    '<rect x="96" y="54" width="150" height="124" rx="10" fill="#fff" stroke="#d6dee6"/>' + ['Nouvel onglet', 'Favoris', 'Historique', 'Installer l\'application'].map(function (l, i) {
      var y = 78 + i * 28, on = i === 3; return (on ? '<rect x="100" y="' + (y - 18) + '" width="142" height="26" rx="6" fill="#fbe3d8" stroke="' + o + '" stroke-width="2.5"/>' : '') + txt(110, y, l, 12, on ? o : '#12304a');
    }).join('') + txt(20, 176, 'ou « Ajouter à l\'écran d\'accueil »', 11, '#5d6b78'));
  if (t === 'samsung-menu') return cadre(230, '<rect x="14" y="14" width="232" height="148" rx="12" fill="#fff"/>' + txt(26, 38, 'Ajouter la page à', 12.5, '#5d6b78') +
    ['Favoris', 'Accès rapide', 'Écran d\'accueil', 'Installer en tant qu\'appli Web'].map(function (l, i) {
      var y = 64 + i * 26, on = i === 3; return (on ? '<rect x="20" y="' + (y - 18) + '" width="220" height="26" rx="6" fill="#fbe3d8" stroke="' + o + '" stroke-width="2.5"/>' : '') + txt(30, y, l, 12.5, on ? o : '#12304a');
    }).join('') +
    '<rect x="1" y="176" width="258" height="52" fill="#fff"/><g stroke="#12304a" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M26 202l-6-6 6-6M62 190l6 6-6 6"/><path d="M104 204v-9l9-7 9 7v9z"/><path d="M226 194h14M226 200h14M226 206h14"/></g>' + halo(233, 200, 15) +
    txt(130, 172, '↑ puis ce choix  ·  d\'abord le menu ≡ ↓', 11, o, 'middle'));
  if (t === 'connexion') return cadre(170, '<rect x="14" y="14" width="232" height="142" rx="12" fill="#fff"/>' + txt(28, 38, 'Adresse mail', 12, '#5d6b78') +
    '<rect x="28" y="46" width="204" height="30" rx="8" fill="#f4f6f8" stroke="#c9d3dc"/>' + txt(38, 66, 'prenom.nom<tspan>&#64;</tspan><tspan>gmail</tspan><tspan>.com</tspan>', 12) + '<rect x="28" y="86" width="204" height="32" rx="9" fill="' + o + '"/>' + txt(130, 107, 'Recevoir mon code', 13, '#fff', 'middle') +
    txt(28, 140, 'Code reçu par mail :', 12, '#5d6b78') + '<g font-family="system-ui" font-size="16" font-weight="700" fill="#12304a">' + '482915'.split('').map(function (c, i) { return '<rect x="' + (150 + i * 14) + '" y="126" width="12" height="20" rx="3" fill="#fbe3d8"/><text x="' + (156 + i * 14) + '" y="141" text-anchor="middle" font-size="12">' + c + '</text>'; }).join('') + '</g>');
  if (t === 'notifs') return cadre(130, '<rect x="14" y="20" width="232" height="56" rx="12" fill="#fff" stroke="#d6dee6"/><image href="' + LOGO + '" x="24" y="30" width="36" height="36"/>' + txt(70, 44, 'CLOCA Tennis · Coach Florian', 12, '#12304a') + txt(70, 62, 'Pour Enora : séance en extérieur…', 11.5, '#5d6b78') +
    '<rect x="70" y="90" width="120" height="30" rx="9" fill="' + o + '"/>' + txt(130, 110, 'Autoriser', 13, '#fff', 'middle'));
  return '';
}
function etapesGuide() {
  var E = [], ios = estIos(), andr = estAndroid(), inst = estInstallee();
  E.push({ t: 'Bienvenue dans l\'appli du club 🎾', x: 'En 2 minutes, on t\'explique comment l\'installer sur ton téléphone, te connecter et t\'y retrouver. Tu pourras revoir ce guide à tout moment dans <b>Profil → Aide</b>.', img: '<img src="' + LOGO + '" alt="" style="width:96px;height:96px;border-radius:50%;background:#fff;display:block;margin:6px auto">' });
  if (navInterne() || iosHorsSafari()) E.push({ t: 'Ouvre la page dans ' + (ios ? 'Safari' : 'Chrome'), x: (ios ? 'Sur iPhone, l\'installation ne marche que depuis <b>Safari</b>.' : 'Tu es dans le navigateur d\'une autre appli (Instagram, Facebook…).') + ' Copie le lien ci-dessous, ouvre <b>' + (ios ? 'Safari' : 'Chrome') + '</b> et colle-le dans la barre d\'adresse.' + (navInterne() ? ' Ou touche <b>⋯</b> en haut, puis « Ouvrir dans le navigateur ».' : ''), btn: ['copier', 'Copier le lien de l\'appli'] });
  if (estMobile() && !inst) {
    if (ios) {
      E.push({ t: 'Installer · étape 1 sur 3', x: 'Dans <b>Safari</b>, touche le bouton <b>Partager</b> : le carré avec une flèche vers le haut, en bas de l\'écran (ou en haut à droite sur iPad).', img: maquette('ios-partager') });
      E.push({ t: 'Installer · étape 2 sur 3', x: 'Fais défiler la liste vers le bas et touche <b>« Sur l\'écran d\'accueil »</b>. Si tu ne la vois pas, touche « Modifier les actions » tout en bas pour l\'ajouter.', img: maquette('ios-ecran') });
      E.push({ t: 'Installer · étape 3 sur 3', x: 'Touche <b>« Ajouter »</b> en haut à droite. L\'icône CLOCA Tennis apparaît sur ton écran d\'accueil, comme une vraie appli.', img: maquette('ios-ajouter') });
    } else {
      if (estSamsung() && !INSTALL) E.push({ t: 'Installer l\'appli', x: 'Tu utilises <b>Internet Samsung</b>. Touche le <b>menu ≡</b> en bas à droite, puis <b>« Ajouter la page à »</b>, puis <b>« Installer en tant qu\'application Web »</b>. Si tu vois une petite icône <b>⬇</b> dans la barre d\'adresse, tu peux aussi la toucher.', img: maquette('samsung-menu') });
      else E.push({ t: 'Installer l\'appli', x: INSTALL ? 'Touche le bouton ci-dessous, puis <b>« Installer »</b>. L\'icône CLOCA Tennis apparaît sur ton écran d\'accueil.' : 'Dans <b>Chrome</b>, touche les <b>3 petits points ⋮</b> en haut à droite, puis <b>« Installer l\'application »</b> (ou « Ajouter à l\'écran d\'accueil »), et confirme.', img: INSTALL ? '' : maquette('android-menu'), btn: INSTALL ? ['installer', 'Installer CLOCA Tennis'] : null });
    }
    E.push({ t: 'Ouvre l\'appli depuis son icône', x: 'Ferme ' + (ios ? 'Safari' : 'le navigateur') + ' et ouvre <b>CLOCA Tennis</b> depuis ton écran d\'accueil. ' + (ios ? 'C\'est indispensable sur iPhone pour recevoir les notifications.' : 'Elle s\'ouvre en plein écran, comme une vraie appli.'), img: maquette('icone') });
  } else if (!estMobile()) E.push({ t: 'Sur ordinateur', x: 'Tu peux utiliser l\'appli directement ici, rien à installer. Pour l\'avoir sur ton téléphone, ouvre <b>clocatennis.fr/app</b> dessus et relance ce guide.' });
  E.push({ t: 'Se connecter', x: 'Va dans <b>Profil</b> et tape <b>l\'adresse mail que tu as donnée au club</b> à l\'inscription. Tu reçois un <b>code à 6 chiffres</b> par mail (pas de mot de passe). Il arrive en moins d\'une minute : regarde aussi dans les <b>spams</b> ou l\'onglet <b>Promotions</b>.', img: maquette('connexion'), btn: S.user ? null : ['connexion', 'Me connecter maintenant'] });
  E.push({ t: 'Activer les notifications', x: 'Cours annulé, message du coach, inscriptions ouvertes : tu es prévenu tout de suite. Une fois connecté, va dans <b>Profil</b> et touche <b>« Activer les notifications »</b>, puis <b>« Autoriser »</b>.' + (ios && !inst ? ' Sur iPhone, ça marche seulement depuis l\'icône installée.' : ''), img: maquette('notifs') });
  E.push({ t: 'Ce que tu trouves dans l\'appli', x: '<div class="stack" style="gap:8px;text-align:left">' + [['home', 'Accueil', 'le prochain rendez-vous, les actus, qui est au club'], ['cal', 'Agenda', 'les cours et séances de toute la famille'], ['bell', 'Messages', 'la cloche 🔔 en haut : les messages du club et des coachs'], ['check', 'Inscriptions', 'stages, CLOC\'ARENA et événements'], ['user', 'Profil', 'ta famille, les notifications et ce guide']].map(function (x) { return '<div style="display:flex;gap:10px;align-items:center">' + ic(x[0], 22, '#b4532a') + '<span class="small"><b>' + x[1] + '</b> : ' + x[2] + '</span></div>'; }).join('') + '</div>' });
  E.push({ t: 'C\'est tout ! 👏', x: 'Une question ? Écris au club depuis <b>Profil</b> ou demande à l\'accueil du club house. Tu retrouves ce guide dans <b>Profil → Aide</b>.' });
  return E;
}
// ---------- Boîte à idées et signalement de bug ----------
var CAT_RETOUR = {
  idee: ['L\'appli', 'Cours et entraînements', 'CLOC\'ARENA', 'Stages et événements', 'Vie du club et club house', 'Autre'],
  bug: ['Connexion ou code', 'Notifications', 'Agenda et cours', 'CLOC\'ARENA', 'Inscriptions', 'Messages', 'Affichage', 'Autre']
};
function ouvrirRetour(type) {
  var c = S.compte || {}, moi = (S.pers || []).filter(function (p) { return p.id === c.personne_id; })[0];
  var pr = moi ? moi.prenom : c.prenom_declare || '', nm = moi ? moi.nom : c.nom_declare || '';
  var bug = type === 'bug';
  modale('<div class="stack" style="gap:12px"><h2 style="margin:0;font-size:21px">' + (bug ? '🐞 Signaler un bug' : '💡 Boîte à idées') + '</h2>' +
    '<span class="mut small">' + (bug ? 'Dis-nous ce qui ne marche pas : où tu étais, ce que tu as touché, ce qui s\'est passé. On corrige au plus vite.' : 'Une envie, une amélioration, une idée pour le club ou pour l\'appli ? Le club lit tout.') + '</span>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="f">Prénom<input class="f" id="rt-p" autocomplete="given-name" maxlength="60" value="' + esc(pr) + '"></label><label class="f">Nom<input class="f" id="rt-n" autocomplete="family-name" maxlength="60" value="' + esc(nm) + '"></label></div>' +
    '<label class="f">Catégorie<select class="f" id="rt-c"><option value="">Choisir…</option>' + CAT_RETOUR[type].map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select></label>' +
    '<label class="f">' + (bug ? 'Que s\'est-il passé ?' : 'Ton idée') + '<textarea class="f" id="rt-t" rows="5" maxlength="3000" placeholder="' + (bug ? 'Ex. Quand je touche « Absent à ce cours », rien ne se passe.' : 'Ex. Pouvoir voir la météo du court dans l\'agenda.') + '"></textarea></label>' +
    '<span class="mut xs">Envoyé au club avec ton adresse ' + esc(S.user ? S.user.email : '') + ', pour qu\'on puisse te répondre.</span>' +
    '<button class="btn" id="rt-ok">Envoyer</button></div>', function () {
    $('rt-ok').onclick = function () {
      var p = $('rt-p').value.trim(), n = $('rt-n').value.trim(), cat = $('rt-c').value, t = $('rt-t').value.trim();
      if (!p || !n) return toast('Indique ton prénom et ton nom');
      if (!cat) return toast('Choisis une catégorie');
      if (t.length < 3) return toast(bug ? 'Décris le problème' : 'Écris ton idée');
      $('rt-ok').disabled = true; $('rt-ok').textContent = 'Envoi…';
      var ctx = 'Version ' + VERSION_APPLI + ' · ' + (estInstallee() ? 'appli installée' : 'navigateur') + ' · ' + navigator.userAgent.replace(/\s+/g, ' ').slice(0, 300);
      q(sb.from('retours').insert({ type: type, categorie: cat, texte: t, prenom: p, nom: n.toUpperCase(), email: S.user ? S.user.email : null, contexte: ctx, user_id: S.user.id }).select('id').single()).then(function (r) {
        sb.functions.invoke('retour', { body: { retour_id: r.id } }).catch(function () { });
        fermerModale(); toast(bug ? 'Merci, le bug est signalé 🙏' : 'Merci pour ton idée 💡');
      }).catch(function () { toast('Envoi impossible, réessaie'); $('rt-ok').disabled = false; $('rt-ok').textContent = 'Envoyer'; });
    };
  });
}
function modale(html, lier, fermable) {
  fermerModale();
  var d = document.createElement('div'); d.className = 'modal-f'; d.id = 'modale';
  d.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + (fermable === false ? '' : '<button class="modal-x" id="modal-x" aria-label="Fermer">×</button>') + html + '</div>';
  document.body.appendChild(d); document.body.style.overflow = 'hidden';
  if ($('modal-x')) $('modal-x').onclick = fermerModale;
  if (lier) lier(d);
}
function fermerModale() { var d = $('modale'); if (d) d.remove(); document.body.style.overflow = ''; }
function ouvrirGuide(i) {
  var E = etapesGuide(); i = Math.max(0, Math.min(i || 0, E.length - 1)); var e = E[i];
  localStorageSet('cloca-guide-vu', '1');
  modale('<div class="stack" style="gap:14px;text-align:center"><div class="guide-pts">' + E.map(function (x, k) { return '<span class="' + (k === i ? 'on' : k < i ? 'fait' : '') + '"></span>'; }).join('') + '</div>' +
    '<h2 style="margin:0;font-size:21px">' + e.t + '</h2>' + (e.img || '') + '<div class="small" style="line-height:1.55">' + e.x + '</div>' +
    (e.btn ? '<button class="btn navy" id="g-act">' + e.btn[1] + '</button>' : '') +
    '<div style="display:flex;gap:8px">' + (i ? '<button class="btn line" id="g-prec" style="flex:1">Précédent</button>' : '') + '<button class="btn" id="g-suiv" style="flex:2">' + (i === E.length - 1 ? 'Terminer' : 'Suivant') + '</button></div>' +
    '<span class="mut xs">' + (i + 1) + ' / ' + E.length + '</span></div>', function () {
    if ($('g-prec')) $('g-prec').onclick = function () { ouvrirGuide(i - 1); };
    $('g-suiv').onclick = function () { if (i === E.length - 1) fermerModale(); else ouvrirGuide(i + 1); };
    if ($('g-act')) $('g-act').onclick = function () {
      if (e.btn[0] === 'copier') { var ok = function () { toast('Lien copié : colle-le dans ' + (estIos() ? 'Safari' : 'Chrome')); }; if (navigator.clipboard) navigator.clipboard.writeText(URL_APPLI).then(ok, function () { prompt('Copie ce lien :', URL_APPLI); }); else prompt('Copie ce lien :', URL_APPLI); }
      else if (e.btn[0] === 'installer' && INSTALL) { INSTALL.prompt(); INSTALL.userChoice.then(function (r) { INSTALL = null; if (r.outcome === 'accepted') toast('Appli installée'); ouvrirGuide(i + 1); }); }
      else if (e.btn[0] === 'connexion') { fermerModale(); go('#/profil'); }
    };
  });
}
// Après la connexion : qui es-tu ? Le club peut ainsi rattacher le compte à la bonne famille.
function formIdentite(depuisProfil) {
  var c = S.compte || {};
  return '<div class="stack" style="gap:12px"><h2 style="margin:0;font-size:21px">' + (depuisProfil ? 'Qui es-tu ?' : 'Faisons connaissance 👋') + '</h2>' +
    '<span class="mut small">Ton adresse mail ne dit pas toujours qui tu es. Indique ton nom : le club pourra relier ton compte à ta famille et à tes enfants.</span>' +
    '<div class="row2" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="f">Prénom<input class="f" id="id-p" autocomplete="given-name" maxlength="60" value="' + esc(c.prenom_declare) + '"></label><label class="f">Nom<input class="f" id="id-n" autocomplete="family-name" maxlength="60" value="' + esc(c.nom_declare) + '"></label></div>' +
    '<label class="f">Tu es…<select class="f" id="id-q">' + [['', 'Choisir…'], ['parent', 'Parent d\'un ou plusieurs adhérents'], ['adherent', 'Adhérent (je joue au club)'], ['les_deux', 'Les deux'], ['coach', 'Coach du club'], ['autre', 'Autre (bureau, bénévole…)']].map(function (x) { return '<option value="' + x[0] + '"' + (c.qualite_declaree === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
    '<label class="f" id="id-el">Prénom et nom de tes enfants inscrits au club<input class="f" id="id-e" maxlength="200" placeholder="Ex. Enora et Mila Martin" value="' + esc(c.enfants_declares) + '"></label>' +
    '<button class="btn" id="id-ok">Enregistrer</button>' + (depuisProfil ? '' : '<button class="btn line" id="id-later">Plus tard</button>') + '</div>';
}
function lierIdentite(apres) {
  var maj = function () { var v = $('id-q').value; $('id-el').style.display = v === 'parent' || v === 'les_deux' || v === '' ? '' : 'none'; };
  $('id-q').onchange = maj; maj();
  if ($('id-later')) $('id-later').onclick = function () { try { sessionStorage.setItem('cloca-identite-plus-tard', '1'); } catch (e) { } fermerModale(); };
  $('id-ok').onclick = function () {
    var p = $('id-p').value.trim(), n = $('id-n').value.trim(); if (!p || !n) return toast('Indique ton prénom et ton nom');
    if (S.apercu) return toast('Aperçu : rien n\'est enregistré');
    $('id-ok').disabled = true;
    q(sb.rpc('declarer_identite', { p_prenom: p, p_nom: n, p_enfants: $('id-e').value.trim() || null, p_qualite: $('id-q').value || null })).then(function () {
      S.compte = Object.assign(S.compte || {}, { prenom_declare: p, nom_declare: n.toUpperCase(), enfants_declares: $('id-e').value.trim() || null, qualite_declaree: $('id-q').value || null, identite_le: new Date().toISOString() });
      toast('Merci ' + p + ' !'); if (apres) apres();
    }).catch(function () { toast('Enregistrement impossible'); $('id-ok').disabled = false; });
  };
}
// Pousser les notifications : à chaque ouverture de l'appli (une fois par session), tant qu'elles ne sont pas actives sur l'appareil.
// Autorisation déjà donnée mais appareil pas enregistré pour ce compte : on l'enregistre sans rien demander.
function popupNotifs() {
  if (S.apercu || !S.user || (window.CLOCASimu && window.CLOCASimu.actif())) return false;
  var actif = pushPossible() && Notification.permission === 'granted' && localStorageGet('cloca-push') === S.user.id;
  if (actif) return false;
  if (pushPossible() && Notification.permission === 'granted') { activerPush().catch(function () { }); return false; }
  var tete = '<div class="stack" style="gap:12px;text-align:center"><img src="cloche.png" alt="" style="width:88px;height:88px;margin:0 auto;object-fit:contain;filter:drop-shadow(0 6px 10px rgba(0,0,0,.25))">' +
    '<h2 style="margin:0;font-size:22px">Ne loupe aucune info du club</h2>' +
    '<span class="small">Cours annulé, message du coach, résultats CLOC\'ARENA, raquette prête, inscriptions qui ouvrent : sois prévenu tout de suite sur ton téléphone.</span>';
  var plusTard = '<button class="btn line" id="pn-non">Plus tard</button></div>';
  var non = function () { $('pn-non').onclick = fermerModale; };
  var montrer = function (h, lier) { modale(h, lier); return true; };
  if (estIos() && !estInstallee()) return montrer(tete +
    '<div class="small" style="background:var(--soft);border-radius:12px;padding:10px 12px;text-align:left">Sur iPhone, les notifications marchent seulement avec l\'appli installée : dans <b>Safari</b>, bouton <b>Partager</b>, puis <b>« Sur l\'écran d\'accueil »</b>. Ouvre ensuite l\'appli depuis son icône.</div>' +
    '<button class="btn" id="pn-guide">Me montrer comment</button>' + plusTard, function () { non(); $('pn-guide').onclick = function () { ouvrirGuide(0); }; });
  if (!pushPossible()) return false;
  if (Notification.permission === 'denied') return montrer(tete +
    '<div class="small" style="background:var(--soft);border-radius:12px;padding:10px 12px;text-align:left">Les notifications sont <b>bloquées</b> sur ce téléphone. Pour les débloquer :<br>' +
    (estIos() ? '<b>Réglages</b> → <b>Notifications</b> → <b>CLOCA Tennis</b> → <b>Autoriser les notifications</b>.' : estSamsung() ? 'touche le <b>cadenas</b> à gauche de l\'adresse → <b>Autorisations</b> → <b>Notifications</b> → <b>Autoriser</b> (ou menu ≡ → <b>Paramètres</b> → <b>Sites et téléchargements</b> → <b>Notifications</b>). Si l\'appli est installée : appui long sur son icône → <b>Infos sur l\'appli</b> → <b>Notifications</b>.' : 'dans Chrome, touche le <b>cadenas</b> (ou ⋮ → <b>Infos sur le site</b>) → <b>Notifications</b> → <b>Autoriser</b>. Si l\'appli est installée : appui long sur son icône → <b>Infos sur l\'appli</b> → <b>Notifications</b>.') + '</div>' +
    '<button class="btn" id="pn-ok">C\'est fait</button>' + plusTard, function () { non(); $('pn-ok').onclick = function () { fermerModale(); if (Notification.permission === 'granted') activerPush().then(function () { toast('Notifications activées'); }).catch(function () { }); }; });
  return montrer(tete + '<div class="small" id="pn-info" style="display:none;background:var(--soft);border-radius:12px;padding:10px 12px;text-align:left"></div>' +
    '<button class="btn" id="pn-go">' + ic('bell', 18, '#fff') + 'Activer les notifications</button>' + plusTard, function () {
    non();
    $('pn-go').onclick = function () {
      var b = this, info = $('pn-info'), fini = false; b.disabled = true;
      var dire = function (h) { if ($('pn-info')) { info.innerHTML = h; info.style.display = ''; } };
      setTimeout(function () { if (!fini && Notification.permission === 'default') dire(aideAutorisation()); }, 1200);
      activerPush().then(function () { fini = true; fermerModale(); toast('Notifications activées 🎾'); })
        .catch(function (e) { fini = true; b.disabled = false; dire(messageEchecPush(e)); });
    };
  });
}
// Ce qui s'ouvre tout seul, une fois, au bon moment
function guidesAuto() {
  if (S.apercu || $('modale')) return;
  var ss = function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, ssSet = function (k) { try { sessionStorage.setItem(k, '1'); } catch (e) { } };
  var inconnu = S.compte && !S.compte.foyer_id && !S.compte.personne_id && !S.isStaff && !S.roles.length;
  if (S.user && inconnu && !S.compte.identite_le && !ss('cloca-identite-plus-tard')) return modale(formIdentite(false), function () { lierIdentite(fermerModale); }, false);
  if (!S.user && !localStorageGet('cloca-guide-vu')) return modale('<div class="stack" style="gap:14px;text-align:center"><img src="' + LOGO + '" alt="" style="width:84px;height:84px;border-radius:50%;background:#fff;margin:0 auto"><h2 style="margin:0;font-size:22px">Bienvenue dans l\'appli du club !</h2>' +
    '<span class="small">Laisse-toi guider : en 2 minutes, l\'appli est sur ton téléphone et tu es connecté.</span><button class="btn" id="w-go">C\'est parti, guide-moi</button><button class="btn line" id="w-non">Je sais déjà faire</button></div>', function () {
    $('w-go').onclick = function () { ouvrirGuide(0); };
    $('w-non').onclick = function () { localStorageSet('cloca-guide-vu', '1'); fermerModale(); };
  });
  if (S.user && !ss('cloca-notif-pop') && popupNotifs()) { ssSet('cloca-notif-pop'); return; }
  if (!S.user && estInstallee() && !ss('cloca-rappel-cnx')) { ssSet('cloca-rappel-cnx'); return modale('<div class="stack" style="gap:14px;text-align:center"><h2 style="margin:0;font-size:21px">Tu n\'es pas encore connecté</h2><span class="small">Connecte-toi avec l\'adresse mail donnée au club pour voir ton agenda, tes messages et tes inscriptions. Un code arrive par mail, sans mot de passe.</span>' + maquette('connexion') +
    '<button class="btn" id="r-go">Me connecter</button><button class="btn line" id="r-aide">Voir le guide</button></div>', function () { $('r-go').onclick = function () { fermerModale(); go('#/profil'); }; $('r-aide').onclick = function () { ouvrirGuide(0); }; }); }
}
function pageAide() {
  var h = '<div class="pagehead wrap">' + backLink('#/profil', 'Profil') + '<h1 style="font-size:26px">Aide</h1></div><main>' +
    '<section class="card stack" style="gap:10px"><b>Le guide pas à pas</b><span class="mut small">Installer l\'appli, se connecter, activer les notifications : on te montre où appuyer, écran par écran.</span><button class="btn" id="aide-go">Lancer le guide</button></section>';
  var bloc = function (titre, etapes, img) { return '<details class="card"><summary style="cursor:pointer;font-weight:700;list-style:none;display:flex;justify-content:space-between;gap:8px">' + titre + '<span class="mut">▾</span></summary><div class="stack" style="gap:10px;margin-top:12px">' + (img || '') + '<ol class="small" style="margin:0;padding-left:20px;line-height:1.6">' + etapes.map(function (e) { return '<li>' + e + '</li>'; }).join('') + '</ol></div></details>'; };
  h += bloc('Installer sur iPhone', ['Ouvre <b>clocatennis.fr/app</b> dans <b>Safari</b> (pas depuis WhatsApp ou Instagram : copie le lien dans Safari).', 'Touche le bouton <b>Partager</b> (carré avec une flèche), en bas.', 'Choisis <b>« Sur l\'écran d\'accueil »</b>, puis <b>« Ajouter »</b>.', 'Ouvre l\'appli depuis l\'icône <b>CLOCA Tennis</b>.'], maquette('ios-partager'));
  h += bloc('Installer sur Android', ['Ouvre <b>clocatennis.fr/app</b> dans <b>Chrome</b>.', 'Touche les <b>3 points ⋮</b> en haut à droite.', 'Choisis <b>« Installer l\'application »</b> ou <b>« Ajouter à l\'écran d\'accueil »</b>.', 'Ouvre l\'appli depuis l\'icône <b>CLOCA Tennis</b>.'], maquette('android-menu'));
  h += bloc('Installer sur Samsung (navigateur « Internet »)', ['Ouvre <b>clocatennis.fr/app</b> dans <b>Internet Samsung</b> (ou dans Chrome, voir au-dessus).', 'Touche le <b>menu ≡</b> en bas à droite.', 'Choisis <b>« Ajouter la page à »</b>, puis <b>« Installer en tant qu\'application Web »</b>.', 'Ouvre l\'appli depuis l\'icône <b>CLOCA Tennis</b>.'], maquette('samsung-menu'));
  h += bloc('Se connecter', ['Va dans <b>Profil</b>.', 'Tape l\'adresse mail donnée au club à l\'inscription.', 'Ouvre le mail reçu et tape le <b>code à 6 chiffres</b> dans l\'appli.', 'Pas de mail ? Regarde dans les <b>spams</b> ou <b>Promotions</b>, attends une minute, puis redemande un code.'], maquette('connexion'));
  h += bloc('Activer les notifications', ['Ouvre l\'appli <b>depuis son icône</b> (obligatoire sur iPhone).', 'Va dans <b>Profil</b> → <b>Activer les notifications</b>.', 'Touche <b>« Autoriser »</b>.'], maquette('notifs'));
  h += bloc('Mon adresse n\'est pas reconnue', ['Vérifie que c\'est bien l\'adresse donnée au club à l\'inscription.', 'Dans <b>Profil</b>, touche <b>« Indiquer mon nom »</b> (prénom, nom, enfants) : le club reliera ton compte à ta famille.', 'Sinon, demande à l\'accueil du club house.']);
  var faq = accueilCfg().faq;
  if (faq.length) h += '<div class="eyebrow" style="margin-top:6px">Questions fréquentes</div>' + faq.map(function (x) { return '<details class="card"><summary style="cursor:pointer;font-weight:700;list-style:none;display:flex;justify-content:space-between;gap:8px">' + esc(x.q) + '<span class="mut">▾</span></summary><p class="small" style="margin:12px 0 0;line-height:1.6;white-space:pre-line">' + esc(x.r || '') + '</p></details>'; }).join('');
  h += '</main>';
  setTimeout(function () { if ($('aide-go')) $('aide-go').onclick = function () { ouvrirGuide(0); }; });
  return h;
}

// ---------- Espaces par rôle : chacun voit seulement ce qui le concerne ----------
function aRole(r) { return S.roles.some(function (x) { return x.role === r && !x.groupe_id; }); }
function estCoach() { return !!nomCoachCompte() || S.gere.length > 0 || S.isDir; }
function estCordeurSeul() { return aRole('cordeur') || S.isDir; }
function estBureau() { return aRole('bureau') || S.isDir; }
function aDesEspaces() { return !S.apercu && (S.isStaff || (estCoach() && !peutModeCoach()) || estCordeurSeul() || estBureau()); }
// Bascule Adhérent / Espace coach (sous « Bonjour Prénom ») : chaque coach est aussi adhérent, on sépare les deux.
// Pas pour la direction : son compte et l'espace coach sont différents.
function peutModeCoach() { return !!S.user && !S.apercu && !S.isDir && (!!nomCoachCompte() || S.gere.length > 0); }
function enModeCoach() { return S.mode === 'coach' && peutModeCoach(); }
function changerMode(m) {
  S.mode = m === 'coach' ? 'coach' : ''; localStorageSet('cloca-mode', S.mode && S.user ? S.user.id : '');
  if (S.mode) CO.jour = 0;
  go(S.mode ? '#/coach' : '#/accueil');
}
function selMode() {
  if (!peutModeCoach()) return '';
  var c = enModeCoach();
  return '<div class="mode-sw" role="group" aria-label="Choisir mon espace"><button data-mode="" class="' + (c ? '' : 'on') + '"' + (c ? '' : ' aria-pressed="true"') + '>' + ic('user', 18) + 'Adhérent</button>' +
    '<button data-mode="coach" class="' + (c ? 'on' : '') + '"' + (c ? ' aria-pressed="true"' : '') + '>' + ic('cal', 18) + 'Espace coach</button></div>';
}
function lierMode() {
  Array.prototype.forEach.call(document.querySelectorAll('[data-mode]'), function (b) { b.onclick = function () { if (b.classList.contains('on')) return; changerMode(b.dataset.mode); }; });
}
function pageEspaces() {
  if (!S.user || !aDesEspaces()) return '<div class="pagehead wrap"><h1>Gestion</h1></div><main><section class="card empty">Espace réservé à l\'équipe du club.</section></main>';
  var carte = function (href, icone, titre, texte, id, ext) {
    return '<a class="card stack" href="' + href + '"' + (ext ? '' : '') + ' style="gap:4px;text-decoration:none;color:inherit;display:flex;flex-direction:row;align-items:center;gap:14px"><span style="width:46px;height:46px;border-radius:14px;background:var(--sun);color:var(--ac);display:flex;align-items:center;justify-content:center;flex:none">' + ic(icone, 24, 'var(--ac)') + '</span><span class="stack" style="gap:2px;flex:1"><b style="font-size:16px">' + titre + '</b><span class="mut small"' + (id ? ' id="' + id + '"' : '') + '>' + texte + '</span></span><span class="mut">›</span></a>';
  };
  var h = '<div class="darkhead"><div class="wrap"><div class="kicker">GESTION' + (S.isDir ? ' · DIRECTION SPORTIVE' : '') + '</div><h1>Mes espaces</h1></div></div><main>';
  if (S.isStaff || estCordeurSeul()) h += carte('gestion/', 'tool', 'Espace gestion', S.isStaff ? 'Tout se gère ici : adhérents, messagerie, événements, CLOC\'ARENA, cordage, annonces, réglages…' : 'Atelier cordage : raquettes à corder, prêtes, paiements, historique', 'esp-ges');
  if (estCoach()) h += carte('#/coach', 'cal', 'Mon espace coach', 'Mes cours du jour, les absents, mes séances et événements', 'esp-coach');
  h += carte('#/profil', 'user', 'Mon profil et déconnexion', esc(S.user.email));
  setTimeout(function () {
    if ($('esp-coach')) { var c = coursDuJour(new Date()); if (c.length) $('esp-coach').innerHTML = '<b style="color:var(--tx)">' + c.length + ' cours aujourd\'hui</b>' + (function () { var n = c.reduce(function (s, x) { return s + absentsDe(x.cr.id, x.iso).length; }, 0); return n ? ' · <b style="color:var(--ko)">' + n + ' absent' + (n > 1 ? 's' : '') + '</b>' : ''; })(); }
    if ($('esp-cord')) chargerCordage().then(function () { var n = C.dem.filter(function (d) { return d.statut === 'attente'; }).length, r = C.dem.filter(function (d) { return d.statut !== 'attente' && !d.paye; }).length; if ($('esp-cord')) $('esp-cord').innerHTML = (n ? '<b style="color:var(--ac)">' + n + ' à corder</b>' : 'Rien à corder') + (r ? ' · ' + r + ' à régler' : ''); }).catch(function () { });
  });
  return h + '</main>';
}
function coursDuJour(j) {
  var nc = nomCoachCompte(), iso = isoJour(j), js = j.getDay() === 0 ? 7 : j.getDay();
  if ((AG && AG.pauses || []).some(function (v) { return iso >= v.debut && iso <= v.fin; })) return [];
  return ((AG && AG.creneaux) || []).filter(function (cr) {
    return cr.jour_semaine === js && (!cr.du || iso >= cr.du) && (!cr.au || iso <= cr.au) && ((nc && encadrePar(cr.encadrant, nc)) || S.gere.indexOf(cr.groupe_id) >= 0);
  }).sort(function (a, b) { return a.heure_debut < b.heure_debut ? -1 : 1; }).map(function (cr) { return { cr: cr, iso: iso }; });
}
function absentsDe(crid, iso) { return ((AG && AG.abs) || []).filter(function (x) { return x.creneau_id === crid && x.jour === iso; }); }
function evtsDuCoach(du, au) {
  var nc = nomCoachCompte(), mesG = {};
  ((AG && AG.creneaux) || []).forEach(function (cr) { if (nc && encadrePar(cr.encadrant, nc)) mesG[cr.groupe_id] = 1; });
  S.gere.forEach(function (g) { mesG[g] = 1; });
  return (S.evts || []).filter(function (e) {
    var d = new Date(e.debut); if (d < du || d >= au || e.statut === 'annule') return false;
    return (nc && encadrePar(e.encadrant, nc)) || evGroupes(e).ids.some(function (g) { return mesG[g]; }) || (S.isDir && /arena/i.test(e.titre));
  }).sort(function (a, b) { return a.debut < b.debut ? -1 : 1; });
}
var CO = { jour: 0, tab: 'jour' };
function pageCoach() {
  var nc = nomCoachCompte();
  var tabs = [['jour', 'Mes cours', 'cal'], ['evts', 'Séances et événements', 'trophy']].concat([['missions', 'Missions', 'check'], ['groupes', 'Mes groupes', 'user'], ['equipes', 'Par équipes', 'people']]);
  var titres = { jour: 'Mes cours', evts: 'Séances et événements', missions: 'Missions', groupes: 'Mes groupes', equipes: 'Rencontres par équipes' };
  var h = enModeCoach()
    ? '<div class="hero coach-mode"><div class="wrap"><div class="hero-row"><img class="logo" src="' + LOGO + '" alt="Logo CLOCA Tennis">' +
      '<div style="flex:1"><div class="hello">Espace coach</div><div class="hello-name">' + esc(nomAffiche() || nc) + '</div></div>' + cloche() + '</div>' +
      selMode() + '</div></div><main id="co-main">' + (CO.tab === 'jour' ? '' : '<h2 class="co-titre">' + titres[CO.tab] + '</h2>')
    : '<div class="darkhead"><div class="wrap">' + backLink('#/gestion', 'Mes espaces', true) + '<div class="kicker" style="margin-top:8px">ESPACE COACH' + (nc ? ' · ' + esc(nc.toUpperCase()) : '') + '</div><h1>Mon espace coach</h1>' +
    '<div class="cases">' + tabs.map(function (t) { return '<button data-cot="' + t[0] + '" class="' + (CO.tab === t[0] ? 'on' : '') + '">' + ic(t[2], 20) + '<span>' + t[1] + '</span></button>'; }).join('') + '</div></div></div><main id="co-main">';
  if (CO.tab === 'jour') {
    h += cartePochettesAccueil(); // un coach arrive ici, pas sur l'accueil
    var j = new Date(); j.setHours(12, 0, 0, 0); j.setDate(j.getDate() + CO.jour);
    var c = coursDuJour(j), ev = evtsDuCoach(debutJour(j), new Date(debutJour(j).getTime() + 864e5));
    h += '<div style="display:flex;justify-content:space-between;align-items:center"><button class="back" id="cj-p" style="width:44px;justify-content:center" aria-label="Jour précédent">' + ic('back', 20) + '</button><b>' + (CO.jour === 0 ? 'Aujourd\'hui' : CO.jour === 1 ? 'Demain' : CO.jour === -1 ? 'Hier' : '') + ' ' + esc(fmtJour(j)) + '</b><button class="back" id="cj-n" style="width:44px;justify-content:center;transform:scaleX(-1)" aria-label="Jour suivant">' + ic('back', 20) + '</button></div>';
    if (!c.length && !ev.length) h += '<section class="card empty">' + ((AG && AG.pauses || []).some(function (v) { var i = isoJour(j); return i >= v.debut && i <= v.fin; }) ? 'Pas de cours ce jour-là (vacances).' : 'Aucun cours ni séance ce jour-là.') + '</section>';
    h += c.map(function (x) {
      var ab = absentsDe(x.cr.id, x.iso), cr = x.cr;
      return '<a class="ev" href="#/groupe/' + cr.groupe_id + '"><span class="bar" style="background:var(--navy)"></span><div class="stack" style="flex:1"><div style="display:flex;justify-content:space-between;gap:8px"><b class="t">' + esc(cr.groupes ? String(cr.groupes.nom).replace(/^.*?·\s*/, '') : 'Cours') + '</b>' +
        (ab.length ? '<span class="badge" style="background:var(--ko);color:#fff">' + ab.length + ' absent' + (ab.length > 1 ? 's' : '') + '</span>' : '<span class="badge" style="background:var(--soft);color:var(--mut)">0 absent</span>') + '</div>' +
        '<span class="mut small">' + cr.heure_debut.slice(0, 5).replace(':', 'h') + ' – ' + cr.heure_fin.slice(0, 5).replace(':', 'h') + (cr.lieu ? ' · ' + esc(cr.lieu) : '') + '</span>' +
        (ab.length ? '<span class="small" style="color:var(--ko)">' + esc(ab.map(function (a) { return a.personnes ? a.personnes.prenom + ' ' + a.personnes.nom.charAt(0) + '.' : '?'; }).join(', ')) + '</span>' : '') + '</div></a>';
    }).join('');
    if (ev.length) h += '<div class="dayhead">Séances et événements</div>' + ev.map(carteEvtCoach).join('');
  } else if (CO.tab === 'evts') {
    var du = debutJour(new Date()), au = new Date(du.getTime() + 35 * 864e5), l = evtsDuCoach(du, au);
    h += '<a class="ev" href="#/coach/challenge"><span class="bar" style="background:#7c3ce6"></span><div class="stack" style="flex:1"><b class="t">🏆 Challenge Week</b><span class="mut small">Présents, équipes par niveau et saisie des défis en direct</span></div><span class="mut">›</span></a>';
    h += '<a class="ev" href="#/coach/defi"><span class="bar" style="background:#14427a"></span><div class="stack" style="flex:1"><b class="t">⚔️ Tournoi Défi</b><span class="mut small">Rencontres entre niveaux avec bonus et malus, tirage, écran du club</span></div><span class="mut">›</span></a>';
    h += '<a class="ev" href="#/coach/equipes"><span class="bar" style="background:var(--ac)"></span><div class="stack" style="flex:1"><b class="t">Rencontres par équipes</b><span class="mut small">Format Coupe Davis : compositions, scores, classement, bonus capitaine</span></div><span class="mut">›</span></a>';
    h += l.length ? l.map(carteEvtCoach).join('') : '<section class="card empty">Aucune séance ni événement à encadrer dans les 5 prochaines semaines.</section>';
  } else if (CO.tab === 'missions') h += '<div id="missions"><div class="skel"></div></div>';
  else if (CO.tab === 'equipes') h += '<div id="eq-liste"><div class="skel"></div></div>';
  else {
    var mesGroupes = [];
    ((AG && AG.creneaux) || []).forEach(function (cr) { if ((nc && encadrePar(cr.encadrant, nc)) || S.gere.indexOf(cr.groupe_id) >= 0) mesGroupes.push(cr); });
    mesGroupes.sort(function (a, b) { return a.jour_semaine - b.jour_semaine || (a.heure_debut < b.heure_debut ? -1 : 1); });
    h += mesGroupes.length ? mesGroupes.map(function (cr) {
      return '<a class="ev" href="#/groupe/' + cr.groupe_id + '"><span class="bar" style="background:var(--navy)"></span><div class="stack" style="flex:1"><b class="t">' + esc(cr.groupes ? String(cr.groupes.nom).replace(/^.*?·\s*/, '') : 'Groupe') + '</b><span class="mut small">' + esc(JOURS[cr.jour_semaine]) + ' ' + cr.heure_debut.slice(0, 5).replace(':', 'h') + ' – ' + cr.heure_fin.slice(0, 5).replace(':', 'h') + (cr.lieu ? ' · ' + esc(cr.lieu) : '') + '</span></div></a>';
    }).join('') : '<section class="card empty">' + (nc ? 'Aucun cours avec ton prénom (' + esc(nc) + ') dans les créneaux.' : 'La direction doit indiquer ton prénom de coach dans l\'Équipe du club.') + '</section>';
  }
  setTimeout(function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-cot]'), function (b) { b.onclick = function () { CO.tab = b.dataset.cot; go('#/coach/' + b.dataset.cot); }; });
    if ($('cj-p')) { $('cj-p').onclick = function () { CO.jour--; render(); }; $('cj-n').onclick = function () { CO.jour++; render(); }; }
    lierPochettes();
    if (CO.tab === 'missions') remplirMissions();
    if (CO.tab === 'equipes') eqListe();
    remplirComptesEvt();
  });
  return h + '</main>';
}
// ---------- Challenge Week : espace coach (présents, équipes, saisie) — même module que la gestion (gestion/challenge.js) ----------
function pageCoachChallenge() {
  setTimeout(function () {
    var box = $('chw-box'); if (!box) return;
    if (!window.arChallenge || !window.ChallengeMoteur) { box.innerHTML = '<section class="card empty">Module indisponible : recharge la page.</section>'; return; }
    window.arChallenge(box, { coach: true, sb: sb, q: q, esc: esc, toast: toast, $: $,
      all: function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); },
      chargerPers: function () { return q(sb.rpc('challenge_joueurs', { p_evenement: null })); } });
  });
  return '<div class="darkhead" style="background:linear-gradient(135deg,#5b3a86,#7c3ce6)"><div class="wrap">' + backLink('#/coach/evts', 'Séances et événements', true) + '<div class="kicker" style="margin-top:8px">ESPACE COACH · CLOC\'ARENA TWEENER</div><h1>Challenge Week</h1></div></div><main><div id="chw-box"><div class="skel"></div></div></main>';
}
// ---------- Tournoi Défi : espace coach — même module que la gestion (gestion/defi.js) ----------
function pageCoachDefi(id) {
  setTimeout(function () {
    var box = $('dfi-box'); if (!box) return;
    if (!window.gsDefi || !window.DefiMoteur) { box.innerHTML = '<section class="card empty">Module indisponible : recharge la page.</section>'; return; }
    window.gsDefi(box, { coach: true, direction: !!S.isDir, sb: sb, q: q, esc: esc, toast: toast, $: $, id: id || null });
  });
  return '<div class="darkhead" style="background:linear-gradient(135deg,#14427a,#1a4f8f)"><div class="wrap">' + backLink('#/coach/evts', 'Séances et événements', true) + '<div class="kicker" style="margin-top:8px">ESPACE COACH</div><h1>Tournoi Défi</h1></div></div><main><div id="dfi-box"><div class="skel"></div></div></main>';
}
// ---------- Rencontres par équipes (format Coupe Davis) : espace coach ----------
// 4 équipes, 5 tours : 3 tours de poule (chacun contre chacun), demi-finales 1er–4e et 2e–3e, puis finale et match pour la 3e place.
// À chaque tour, une rencontre = Double 1, Double 2 et Simple joués en même temps. Le capitaine change à chaque tour ;
// s'il gagne son match, toute son équipe gagne 2 points de bonus CLOC'ARENA (récap à reporter dans la gestion).
// Au sifflet, le jeu en cours est annulé ; à égalité de jeux, un point décisif départage.
var EQ = { c: null, vue: '0', timer: null, save: null, ouvert: {}, siffle: false, form: null };
var EQ_M = [['d1', 'Double 1'], ['d2', 'Double 2'], ['s', 'Simple']];
var EQ_POULE = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
var EQ_TOURS = ['Tour 1', 'Tour 2', 'Tour 3', 'Demi-finales', 'Finales'];
function eqCompoVide() { return { cap: '', d1: ['', ''], d2: ['', ''], s: '' }; }
function eqRencontre(a, b) { return { a: a, b: b, compo: { a: eqCompoVide(), b: eqCompoVide() }, sc: { d1: { a: '', b: '', pd: '' }, d2: { a: '', b: '', pd: '' }, s: { a: '', b: '', pd: '' } } }; }
function eqToursInit() { return EQ_POULE.map(function (t) { return { rencontres: t.map(function (p) { return eqRencontre(p[0], p[1]); }) }; }).concat([{ rencontres: [] }, { rencontres: [] }]); }
function eqNormaliser(t) { t = Array.isArray(t) && t.length ? t : eqToursInit(); while (t.length < 5) t.push({ rencontres: [] }); return t; }
function eqNomEq(c, i) { var e = c.equipes[i]; return e ? (e.nom || 'Équipe ' + (i + 1)) : '?'; }
function eqVal(v) { return v !== '' && v != null; }
function eqGagnant(m) { if (!m || !eqVal(m.a) || !eqVal(m.b)) return null; var a = +m.a, b = +m.b; return a > b ? 'a' : b > a ? 'b' : (m.pd || null); }
function eqRes(r) {
  var o = { a: 0, b: 0, ja: 0, jb: 0, fini: true, v: null };
  EQ_M.forEach(function (x) { var m = r.sc[x[0]], g = eqGagnant(m); if (g) o[g]++; else o.fini = false; if (eqVal(m.a)) o.ja += +m.a; if (eqVal(m.b)) o.jb += +m.b; });
  o.v = o.a >= 2 ? 'a' : o.b >= 2 ? 'b' : null;
  return o;
}
function eqJoueursDe(cp) { return [cp.d1[0], cp.d1[1], cp.d2[0], cp.d2[1], cp.s].filter(Boolean); }
function eqMatchDe(cp, nom) { if (!nom) return null; if (cp.d1.indexOf(nom) >= 0) return 'd1'; if (cp.d2.indexOf(nom) >= 0) return 'd2'; if (cp.s === nom) return 's'; return null; }
function eqBonusCap(r, s) { var cp = r.compo[s], m = eqMatchDe(cp, cp.cap); return !!(m && eqGagnant(r.sc[m]) === s); }
function eqPour(c, i, fn) { c.tours.forEach(function (t, ti) { t.rencontres.forEach(function (r) { if (r.a === i) fn(r, 'a', ti); else if (r.b === i) fn(r, 'b', ti); }); }); }
// Classement de la poule (tours 1 à 3) : matchs gagnés, puis différence de jeux, puis jeux gagnés
function eqPoule(c) {
  var L = c.equipes.map(function (e, i) { return { i: i, j: 0, rg: 0, mg: 0, jp: 0, jc: 0 }; }), fini = true;
  c.tours.slice(0, 3).forEach(function (t) { t.rencontres.forEach(function (r) {
    var o = eqRes(r), A = L[r.a], B = L[r.b]; if (!o.fini) fini = false; if (!A || !B) return;
    A.mg += o.a; B.mg += o.b; A.jp += o.ja; A.jc += o.jb; B.jp += o.jb; B.jc += o.ja;
    if (o.fini) { A.j++; B.j++; } if (o.v === 'a') A.rg++; else if (o.v === 'b') B.rg++;
  }); });
  L.sort(function (x, y) { return y.mg - x.mg || (y.jp - y.jc) - (x.jp - x.jc) || y.jp - x.jp || x.i - y.i; });
  return { L: L, fini: fini };
}
function eqVainqueurs(r) { var o = eqRes(r); return o.v ? { g: r[o.v], p: r[o.v === 'a' ? 'b' : 'a'] } : null; }
function eqFinal(c) {
  var R = c.tours[4].rencontres; if (R.length < 2) return null;
  var f = eqVainqueurs(R[0]), p = eqVainqueurs(R[1]); return f && p ? [f.g, f.p, p.g, p.p] : null;
}
// Génération automatique pour une équipe de 5 : chacun fait 1 simple et est capitaine 1 fois,
// et chaque paire de double ne joue ensemble qu'une seule fois sur les 5 tours (les 10 paires possibles).
function eqMelange(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function eqPlan(J) {
  var p = eqMelange(J.slice(0, 5)), k = Math.floor(Math.random() * 5);
  return [0, 1, 2, 3, 4].map(function (t) {
    var r = function (i) { return p[(t + i) % 5]; }, A = [r(1), r(4)], B = [r(2), r(3)], inv = Math.random() < 0.5;
    return { cap: p[(t + k) % 5], d1: inv ? B : A, d2: inv ? A : B, s: r(0) };
  });
}
function eqCopie(o) { return JSON.parse(JSON.stringify(o)); }
function eqCompoFaite(cp) { return !!(cp.cap || eqJoueursDe(cp).length); }
// Remplit les compositions des tours déjà créés ; demi-finales et finales reprennent le plan quand on les lance
function eqGenerer(c, idx) {
  var faits = [], impossibles = [];
  idx.forEach(function (i) {
    var J = (c.equipes[i] || {}).joueurs || [];
    if (J.length !== 5) { impossibles.push(eqNomEq(c, i) + ' (' + J.length + ' joueurs)'); return; }
    var plan = eqPlan(J); c.equipes[i].plan = plan;
    eqPour(c, i, function (r, s, ti) { r.compo[s] = eqCopie(plan[ti]); });
    faits.push(i);
  });
  return { faits: faits, impossibles: impossibles };
}
function eqPreremplir(c, ti) { c.tours[ti].rencontres.forEach(function (r) { ['a', 'b'].forEach(function (s) { var pl = (c.equipes[r[s]] || {}).plan; if (pl && pl[ti]) r.compo[s] = eqCopie(pl[ti]); }); }); }
function eqLancerGeneration(c, idx) {
  var deja = false; idx.forEach(function (i) { eqPour(c, i, function (r, s) { if (eqCompoFaite(r.compo[s])) deja = true; }); });
  if (deja && !confirm('Des compositions sont déjà remplies. Les remplacer par une génération automatique ?')) return;
  var g = eqGenerer(c, idx);
  if (g.impossibles.length) toast('Génération impossible pour ' + g.impossibles.join(', ') + ' : il faut 5 joueurs');
  if (g.faits.length) { toast('Compositions générées : tu peux tout modifier'); eqSauver(true, true); eqDessiner(); }
}
function eqTourActuel(c) { for (var i = 0; i < 5; i++) { var R = c.tours[i].rencontres; if (!R.length || R.some(function (r) { return !eqRes(r).fini; })) return i; } return 4; }
// Ce qu'un joueur a déjà fait sur les autres tours : capitaine, simple
function eqDejaFait(c, i, ti) {
  var cap = {}, sim = {};
  eqPour(c, i, function (r, s, t2) { if (t2 === ti) return; var x = r.compo[s]; if (x.cap) cap[x.cap] = t2; if (x.s) sim[x.s] = t2; });
  return { cap: cap, sim: sim };
}
function eqAlertes(c, ti, r, s) {
  var cp = r.compo[s], al = [], js = eqJoueursDe(cp), d = eqDejaFait(c, r[s], ti);
  js.forEach(function (n, k) { var t = n + ' est placé deux fois'; if (js.indexOf(n) !== k && al.indexOf(t) < 0) al.push(t); });
  if (cp.cap && js.length === 5 && js.indexOf(cp.cap) < 0) al.push('Le capitaine ' + cp.cap + ' n\'est placé dans aucun match');
  if (cp.cap && d.cap[cp.cap] != null) al.push(cp.cap + ' a déjà été capitaine (' + EQ_TOURS[d.cap[cp.cap]] + ')');
  if (cp.s && d.sim[cp.s] != null) al.push(cp.s + ' a déjà joué son simple (' + EQ_TOURS[d.sim[cp.s]] + ')');
  return al;
}

// ----- Barème (paramétrable par rencontre, modèles réutilisables) et envoi au classement CLOC'ARENA Tweener -----
var EQ_BAREME = { simple: [2, 1], double: [2, 1], participation: 1, capitaine: 2, rencontre: 1, podium: [5, 3, 2, 1] };
function eqB(c) {
  var b = (c && c.bareme) || {}, o = {};
  Object.keys(EQ_BAREME).forEach(function (k) { o[k] = b[k] != null ? b[k] : EQ_BAREME[k]; });
  return o;
}
function eqNomsMatch(r, s, k) { return (k === 's' ? [r.compo[s].s] : r.compo[s][k] || []).filter(Boolean); }
// Points de chaque joueur selon le barème : matchs, participation, capitaine gagnant, rencontre gagnée, classement final
function eqCalc(c, B) {
  B = B || eqB(c);
  var J = {}, manque = [], matchs = [];
  var fiche = function (n) { return J[n] = J[n] || { tot: 0, m: 0, part: 0, cap: 0, renc: 0, pod: 0, eq: null }; };
  var ajout = function (n, k, v) { if (!n || !v) return; var x = fiche(n); x[k] += +v; x.tot += +v; };
  c.equipes.forEach(function (e, i) { (e.joueurs || []).forEach(function (n) { fiche(n).eq = i; ajout(n, 'part', B.participation); }); });
  c.tours.forEach(function (t, ti) {
    t.rencontres.forEach(function (r) {
      var o = eqRes(r);
      EQ_M.forEach(function (x) {
        var m = r.sc[x[0]], g = eqGagnant(m), pv = x[0] === 's' ? B.simple : B.double, la = eqNomsMatch(r, 'a', x[0]), lb = eqNomsMatch(r, 'b', x[0]);
        [la, lb].forEach(function (l, k) { l.forEach(function (n) { if (fiche(n).eq == null) fiche(n).eq = k ? r.b : r.a; }); });
        if (!g) { if (eqVal(m.a) || eqVal(m.b)) manque.push(EQ_TOURS[ti] + ' · ' + eqNomEq(c, r.a) + ' – ' + eqNomEq(c, r.b) + ' · ' + x[1] + (eqVal(m.a) && eqVal(m.b) ? ' : égalité sans point décisif' : ' : score incomplet')); return; }
        (g === 'a' ? la : lb).forEach(function (n) { ajout(n, 'm', pv[0]); });
        (g === 'a' ? lb : la).forEach(function (n) { ajout(n, 'm', pv[1]); });
        matchs.push({ format: x[0] === 's' ? 'FLASH MATCH' : 'DOUBLE', score: m.a + '-' + m.b + (+m.a === +m.b ? ' (point décisif)' : ''), vainqueur: g === 'a' ? 1 : 2, a: la, b: lb, pv: +pv[0], pd: +pv[1], motif: c.titre + ' · ' + EQ_TOURS[ti] + ' · ' + x[1] });
      });
      ['a', 'b'].forEach(function (s) { if (eqBonusCap(r, s)) (c.equipes[r[s]].joueurs || []).forEach(function (n) { ajout(n, 'cap', B.capitaine); }); });
      if (o.v) (c.equipes[r[o.v]].joueurs || []).forEach(function (n) { ajout(n, 'renc', B.rencontre); });
    });
  });
  var F = eqFinal(c);
  if (F) F.forEach(function (i, k) { (c.equipes[i].joueurs || []).forEach(function (n) { ajout(n, 'pod', (B.podium || [])[k] || 0); }); });
  return { J: J, manque: manque, matchs: matchs, F: F };
}
function eqResumeBareme(B) {
  return 'Simple ' + B.simple[0] + '/' + B.simple[1] + ' · double ' + B.double[0] + '/' + B.double[1] + ' · participation +' + B.participation + ' · capitaine gagnant +' + B.capitaine + ' (toute l\'équipe) · rencontre gagnée +' + B.rencontre + ' · classement final ' + (B.podium || []).map(function (p) { return '+' + p; }).join(' / ');
}
function eqVueBareme(c) {
  var B = eqB(c), fige = !!c.envoye_le, champ = function (id, v, lab) { return '<label class="f" style="flex:1;min-width:0">' + lab + '<input class="f" type="number" inputmode="decimal" min="0" max="50" step="0.5" id="' + id + '" value="' + esc(v) + '"' + (fige ? ' disabled' : '') + ' style="text-align:center"></label>'; };
  var ligne = function (html) { return '<div style="display:flex;gap:8px">' + html + '</div>'; };
  var C = eqCalc(c, B), v = Object.keys(C.J).map(function (n) { return C.J[n].tot; });
  var moy = v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length * 10) / 10 : 0;
  return '<section class="card stack" style="gap:10px"><b style="font-size:17px">Barème des points CLOC\'ARENA</b>' +
    (fige ? '<span class="small" style="color:var(--ko);font-weight:600">Points déjà envoyés au classement : pour changer le barème, annule d\'abord l\'envoi (onglet Points).</span>' : '<span class="mut small">Modifiable jusqu\'à l\'envoi au classement. Les points sont recalculés tout de suite.</span>') +
    '<span class="eyebrow">Simple</span>' + ligne(champ('eqb-s0', B.simple[0], 'Gagné') + champ('eqb-s1', B.simple[1], 'Perdu')) +
    '<span class="eyebrow">Double (par joueur)</span>' + ligne(champ('eqb-d0', B.double[0], 'Gagné') + champ('eqb-d1', B.double[1], 'Perdu')) +
    '<span class="eyebrow">Bonus (pour chaque joueur concerné)</span>' + ligne(champ('eqb-part', B.participation, 'Participation') + champ('eqb-cap', B.capitaine, 'Capitaine gagnant') + champ('eqb-renc', B.rencontre, 'Rencontre gagnée')) +
    '<span class="eyebrow">Classement final</span>' + ligne([0, 1, 2, 3].map(function (k) { return champ('eqb-p' + k, (B.podium || [])[k] || 0, ['1er', '2e', '3e', '4e'][k]); }).join('')) +
    '<span class="small" style="background:var(--soft);padding:8px 10px;border-radius:10px">Avec ce barème : <b>' + moy + ' pts</b> en moyenne par joueur' + (v.length ? ', de ' + Math.min.apply(null, v) + ' à ' + Math.max.apply(null, v) : '') + (C.F ? '' : ' (classement final pas encore connu)') + '.</span>' +
    (fige ? '' : '<button class="btn" id="eqb-ok">Enregistrer le barème</button>') + '</section>' +
    '<section class="card stack" style="gap:8px"><b>Modèles de barème</b><span class="mut small">Pour reprendre le même barème sur une autre date ou un autre format.</span><div id="eqb-modeles"><div class="skel"></div></div>' +
    (fige ? '' : '<button class="btn line" id="eqb-save">Enregistrer ce barème comme modèle</button>') + '</section>';
}
function eqLireBareme() {
  var n = function (id) { var v = parseFloat(String($(id).value).replace(',', '.')); return isNaN(v) || v < 0 ? 0 : Math.min(50, v); };
  return { simple: [n('eqb-s0'), n('eqb-s1')], double: [n('eqb-d0'), n('eqb-d1')], participation: n('eqb-part'), capitaine: n('eqb-cap'), rencontre: n('eqb-renc'), podium: [n('eqb-p0'), n('eqb-p1'), n('eqb-p2'), n('eqb-p3')] };
}
function eqLierBareme(c) {
  var box = $('eqb-modeles');
  if (box) q(sb.from('coupes_baremes').select('id, nom, bareme').order('nom')).then(function (l) {
    l = l || [];
    box.innerHTML = l.length ? l.map(function (m) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--bd)"><div class="stack" style="gap:0;min-width:0"><b class="small">' + esc(m.nom) + '</b><span class="mut xs">' + esc(eqResumeBareme(eqB({ bareme: m.bareme }))) + '</span></div>' + (c.envoye_le ? '' : '<button class="chip" data-eqmod="' + m.id + '">Appliquer</button>') + '</div>'; }).join('') : '<span class="mut small">Aucun modèle enregistré.</span>';
    Array.prototype.forEach.call(box.querySelectorAll('[data-eqmod]'), function (b) {
      b.onclick = function () { var m = l.filter(function (x) { return x.id === b.dataset.eqmod; })[0]; if (!m) return; c.bareme = eqB({ bareme: m.bareme }); q(sb.from('coupes_equipes').update({ bareme: c.bareme }).eq('id', c.id)).then(function () { toast('Barème « ' + m.nom + ' » appliqué'); eqDessiner(); }).catch(function () { toast('Enregistrement impossible'); }); };
    });
  }).catch(function () { box.innerHTML = '<span class="mut small">Modèles indisponibles.</span>'; });
  Array.prototype.forEach.call(document.querySelectorAll('[id^="eqb-"]'), function (i) { if (i.tagName === 'INPUT') i.onchange = function () { c.bareme = eqLireBareme(); eqRedessiner(); }; });
  if ($('eqb-ok')) $('eqb-ok').onclick = function () { c.bareme = eqLireBareme(); q(sb.from('coupes_equipes').update({ bareme: c.bareme }).eq('id', c.id)).then(function () { toast('Barème enregistré'); eqDessiner(); }).catch(function () { toast('Enregistrement impossible'); }); };
  if ($('eqb-save')) $('eqb-save').onclick = function () {
    var nom = prompt('Nom du modèle (ex. « Rencontres par équipes jeunes ») :'); if (!nom || !nom.trim()) return;
    var b = eqLireBareme(); c.bareme = b;
    q(sb.from('coupes_baremes').upsert({ nom: nom.trim(), bareme: b }, { onConflict: 'nom' })).then(function () { toast('Modèle enregistré'); eqDessiner(); }).catch(function () { toast('Enregistrement impossible'); });
  };
}
// Rapprochement automatique d'un prénom (« Louis G. ») avec une fiche : seulement s'il n'y a qu'une possibilité
function eqNorm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
function eqCandidats(nom, pers) {
  var t = eqNorm(nom).split(' '), pre = t[0], ini = t[1] || '';
  return pers.filter(function (p) { return eqNorm(p.prenom).split(' ')[0] === pre && (!ini || eqNorm(p.nom).indexOf(ini) === 0); });
}
function eqVuePoints(c) {
  var B = eqB(c), C = eqCalc(c, B), noms = Object.keys(C.J).sort(function (a, b) { return C.J[b].tot - C.J[a].tot || a.localeCompare(b); });
  var h = '<section class="card stack" style="gap:6px"><b>Points CLOC\'ARENA de la rencontre</b><span class="mut small">' + esc(eqResumeBareme(B)) + '</span><button class="chip" data-eqv="bareme" style="align-self:flex-start">Modifier le barème</button></section>';
  if (C.manque.length) h += '<section class="card stack" style="gap:4px;border-color:var(--ko)"><b style="color:var(--ko)">À compléter avant l\'envoi</b>' + C.manque.map(function (m) { return '<span class="small">⚠ ' + esc(m) + '</span>'; }).join('') + '<span class="mut xs">Ouvre le tour concerné pour saisir le score ou le point décisif.</span></section>';
  if (!C.F) h += '<section class="card"><span class="small">Le classement final n\'est pas encore connu : les points de classement (' + (B.podium || []).join(' / ') + ') seront ajoutés après les finales.</span></section>';
  h += '<section class="card" style="padding:8px 10px"><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:15px"><thead><tr><th style="text-align:left;padding:6px 4px;font-size:12px;color:var(--mut)">Joueur</th><th style="text-align:right;padding:6px 4px;font-size:12px;color:var(--mut)">Matchs</th><th style="text-align:right;padding:6px 4px;font-size:12px;color:var(--mut)">Bonus</th><th style="text-align:right;padding:6px 4px;font-size:12px;color:var(--mut)">Total</th></tr></thead><tbody>' +
    noms.map(function (n) {
      var x = C.J[n], det = ['participation ' + x.part, 'capitaine ' + x.cap, 'rencontres ' + x.renc, 'classement ' + x.pod].join(' · ');
      return '<tr style="border-top:1px solid var(--bd)"><td style="padding:6px 4px">' + esc(n) + '<div class="mut xs">' + esc(x.eq != null ? eqNomEq(c, x.eq) : '') + ' · ' + esc(det) + '</div></td><td style="text-align:right;padding:6px 4px">' + x.m + '</td><td style="text-align:right;padding:6px 4px">' + (x.part + x.cap + x.renc + x.pod) + '</td><td style="text-align:right;padding:6px 4px"><b>' + x.tot + '</b></td></tr>';
    }).join('') + '</tbody></table></div></section>';
  if (!S.isDir) return h + '<section class="card"><span class="mut small">Seule la direction sportive envoie les points au classement CLOC\'ARENA.</span></section>';
  if (c.envoye_le) return h + '<section class="card stack" style="gap:8px;border-color:var(--ok)"><b style="color:var(--ok)">✓ Envoyé au classement CLOC\'ARENA Tweener</b><span class="small">Le ' + esc(fmtJour(new Date(c.envoye_le))) + '. Matchs visibles dans l\'historique et sur les fiches des joueurs.</span><button class="btn line" id="eqp-annuler">Annuler l\'envoi</button><span class="mut xs">Annuler retire tous les points et matchs envoyés ; tu pourras corriger puis renvoyer.</span></section>';
  return h + '<section class="card stack" style="gap:8px"><b>Envoyer au classement CLOC\'ARENA Tweener</b><span class="mut small">Relie chaque joueur à sa fiche. Un joueur laissé sur « Invité » ne marque pas de points (ses adversaires gardent les leurs).</span><div id="eqp-liens" class="stack" style="gap:6px"><div class="skel"></div></div>' +
    '<button class="btn" id="eqp-envoyer"' + (C.manque.length ? ' disabled' : '') + '>Envoyer au classement</button>' + (C.manque.length ? '<span class="mut xs">Complète d\'abord les matchs signalés plus haut.</span>' : '') + '</section>';
}
function eqLierPoints(c) {
  var box = $('eqp-liens');
  if (box) {
    var go = function (pers) {
      var C = eqCalc(c), noms = Object.keys(C.J).sort(), L = c.liens || (c.liens = {}), modif = false;
      noms.forEach(function (n) { if (L[n] === undefined) { var k = eqCandidats(n, pers); if (k.length === 1) { L[n] = k[0].id; modif = true; } } });
      if (modif) q(sb.from('coupes_equipes').update({ liens: L }).eq('id', c.id)).catch(function () { });
      box.innerHTML = noms.map(function (n) {
        var k = eqCandidats(n, pers), ids = k.map(function (p) { return p.id; }), lab = function (p) { return esc(p.prenom + ' ' + p.nom + (p.niveau_arena ? ' · ' + p.niveau_arena : '')); };
        return '<div style="display:grid;grid-template-columns:90px 1fr;gap:8px;align-items:center"><b class="small">' + esc(n) + (k.length > 1 && !L[n] ? ' <span style="color:var(--ko)">?</span>' : '') + '</b><select class="f" data-eqlien="' + esc(n) + '" style="min-height:42px;font-size:15px"><option value="">Invité (pas de points)</option>' +
          (k.length ? '<optgroup label="Même prénom">' + k.map(function (p) { return '<option value="' + p.id + '"' + (L[n] === p.id ? ' selected' : '') + '>' + lab(p) + '</option>'; }).join('') + '</optgroup>' : '') +
          '<optgroup label="Tous les joueurs CLOC\'ARENA">' + pers.filter(function (p) { return ids.indexOf(p.id) < 0; }).map(function (p) { return '<option value="' + p.id + '"' + (L[n] === p.id ? ' selected' : '') + '>' + lab(p) + '</option>'; }).join('') + '</optgroup></select></div>';
      }).join('');
      Array.prototype.forEach.call(box.querySelectorAll('[data-eqlien]'), function (s) { s.onchange = function () { L[s.dataset.eqlien] = s.value || null; q(sb.from('coupes_equipes').update({ liens: L }).eq('id', c.id)).catch(function () { toast('Lien non enregistré'); }); }; });
    };
    if (EQ.pers) go(EQ.pers);
    else q(sb.from('personnes').select('id, prenom, nom, niveau_arena').eq('actif', true).eq('demo', false).not('arena_id', 'is', null).order('prenom').order('nom')).then(function (l) { EQ.pers = l || []; go(EQ.pers); }).catch(function () { box.innerHTML = '<span class="mut small">Liste des joueurs indisponible.</span>'; });
  }
  if ($('eqp-envoyer')) $('eqp-envoyer').onclick = function () {
    var B = eqB(c), C = eqCalc(c, B), L = c.liens || {}, sans = Object.keys(C.J).filter(function (n) { return !L[n]; });
    var pids = Object.keys(C.J).map(function (n) { return L[n]; }).filter(Boolean);
    if (pids.filter(function (p, i) { return pids.indexOf(p) !== i; }).length) return toast('Une même fiche est reliée à deux joueurs');
    if (!confirm('Envoyer les points au classement CLOC\'ARENA Tweener ?\n\n' + (Object.keys(C.J).length - sans.length) + ' joueurs, ' + C.matchs.length + ' matchs.' + (sans.length ? '\nSans points (invités) : ' + sans.join(', ') : '') + (C.F ? '' : '\nAttention : classement final pas encore connu, pas de points de classement.'))) return;
    var data = { liens: L, participations: [], bonus: [], matchs: [] };
    C.matchs.forEach(function (m) {
      var j = []; m.a.forEach(function (n) { if (L[n]) j.push({ p: L[n], e: 1 }); }); m.b.forEach(function (n) { if (L[n]) j.push({ p: L[n], e: 2 }); });
      if (j.length) data.matchs.push({ format: m.format, score: m.score, vainqueur: m.vainqueur, pv: m.pv, pd: m.pd, motif: m.motif, joueurs: j });
    });
    Object.keys(C.J).forEach(function (n) {
      var x = C.J[n], p = L[n]; if (!p) return;
      if (B.participation >= 1) data.participations.push(p);
      var bon = x.cap + x.renc + x.pod + (B.participation >= 1 ? B.participation - 1 : B.participation);
      if (bon) data.bonus.push({ p: p, points: bon, motif: 'Rencontres par équipes · ' + c.titre + ' : capitaine +' + x.cap + ', rencontres +' + x.renc + ', classement +' + x.pod });
    });
    var b = this; b.disabled = true;
    q(sb.rpc('coupe_envoyer', { p_id: c.id, p_data: data })).then(function (r) { toast('Envoyé : ' + r.matchs + ' matchs, ' + r.bonus + ' bonus, ' + r.participations + ' participations'); eqCharger(c.id); })
      .catch(function (e) { b.disabled = false; toast('Envoi impossible' + (e && e.message ? ' : ' + e.message : '')); });
  };
  if ($('eqp-annuler')) $('eqp-annuler').onclick = function () {
    if (!confirm('Retirer du classement tous les points et matchs envoyés pour cette rencontre ?')) return;
    var b = this; b.disabled = true;
    q(sb.rpc('coupe_annuler_envoi', { p_id: c.id })).then(function () { toast('Envoi annulé'); eqCharger(c.id); }).catch(function () { b.disabled = false; toast('Action impossible'); });
  };
}
// ----- Liste (onglet de l'espace coach) -----
function eqListe() {
  var box = $('eq-liste'); if (!box) return;
  if (EQ.form === 'nouveau') { box.innerHTML = eqForm(null); eqLierForm(null); return; }
  q(sb.from('coupes_equipes').select('id, titre, jour, equipes, archive').eq('archive', false).order('jour', { ascending: false }).order('cree_le', { ascending: false })).then(function (l) {
    l = l || [];
    box.innerHTML = '<section class="card stack" style="gap:8px"><span class="small">4 équipes, 5 tours : poule, demi-finales et finales. Double 1, Double 2 et Simple en même temps, capitaine différent à chaque tour, bonus pour l\'équipe quand le capitaine gagne son match. Barème des points CLOC\'ARENA réglable dans chaque rencontre.</span>' +
      '<button class="btn" id="eq-nouveau">' + ic('plus', 18) + 'Créer une rencontre par équipes</button></section>' +
      (l.length ? l.map(function (c) {
        return '<a class="ev" href="#/equipes/' + c.id + '"><span class="bar" style="background:var(--ac)"></span><div class="stack" style="flex:1"><b class="t">' + esc(c.titre) + '</b><span class="mut small">' + (c.jour ? esc(fmtJour(new Date(c.jour + 'T12:00:00'))) + ' · ' : '') + (c.equipes || []).length + ' équipes</span></div></a>';
      }).join('') : '<section class="card empty">Aucune rencontre par équipes pour le moment.</section>');
    if ($('eq-nouveau')) $('eq-nouveau').onclick = function () { EQ.form = 'nouveau'; eqListe(); };
  }).catch(function () { box.innerHTML = '<section class="card empty">Impossible de charger les rencontres par équipes.</section>'; });
}
// Création ou modification : titre, date, durée d'un tour, 4 équipes (un joueur par ligne)
function eqForm(c) {
  var dem = new Date(); dem.setDate(dem.getDate() + 1);
  var eqs = c ? c.equipes : [0, 1, 2, 3].map(function (i) { return { nom: 'Équipe ' + (i + 1), joueurs: [] }; });
  return '<section class="card stack" style="gap:12px"><b style="font-size:17px">' + (c ? 'Modifier les équipes' : 'Nouvelle rencontre par équipes') + '</b>' +
    '<label class="f">Titre<input class="f" id="eqf-titre" value="' + esc(c ? c.titre : 'Rencontres par équipes') + '"></label>' +
    '<div class="grid2" style="gap:10px"><label class="f">Date<input class="f" type="date" id="eqf-jour" value="' + esc(c ? c.jour || '' : isoJour(dem)) + '"></label>' +
    '<label class="f">Minutes par tour<input class="f" type="number" inputmode="numeric" min="1" max="60" id="eqf-duree" value="' + esc(c ? c.duree || 10 : 10) + '"></label></div>' +
    eqs.map(function (e, i) {
      return '<div class="stack" style="gap:6px;padding:10px;border:1px solid var(--bd);border-radius:12px"><label class="f">Nom de l\'équipe<input class="f" id="eqf-n' + i + '" value="' + esc(e.nom) + '"></label>' +
        '<label class="f">Joueurs (un par ligne, 5 conseillés)<textarea class="f" id="eqf-j' + i + '" rows="5" placeholder="Prénom">' + esc((e.joueurs || []).join('\n')) + '</textarea></label></div>';
    }).join('') +
    (c ? '<span class="mut xs">Renommer un joueur ne met pas à jour les compositions déjà faites.</span>' : '<span class="mut xs">Les rencontres des 3 tours de poule sont créées tout de suite. Demi-finales et finales se lancent ensuite d\'un bouton, selon le classement.</span>') +
    '<div class="grid2" style="gap:10px"><button class="btn line" id="eqf-annuler">Annuler</button><button class="btn" id="eqf-ok">' + (c ? 'Enregistrer' : 'Créer') + '</button></div></section>';
}
function eqLierForm(c) {
  $('eqf-annuler').onclick = function () { EQ.form = null; if (c) eqDessiner(); else eqListe(); };
  $('eqf-ok').onclick = function () {
    var eqs = [0, 1, 2, 3].map(function (i) {
      var j = $('eqf-j' + i).value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      return { nom: $('eqf-n' + i).value.trim() || 'Équipe ' + (i + 1), joueurs: j.filter(function (x, k) { return j.indexOf(x) === k; }) };
    });
    var court = eqs.filter(function (e) { return e.joueurs.length < 5; });
    if (court.length && !confirm(court.map(function (e) { return e.nom + ' : ' + e.joueurs.length + ' joueur' + (e.joueurs.length > 1 ? 's' : ''); }).join('\n') + '\n\nIl faut 5 joueurs par équipe pour jouer D1, D2 et Simple en même temps. Continuer quand même ?')) return;
    var v = { titre: $('eqf-titre').value.trim() || 'Rencontres par équipes', jour: $('eqf-jour').value || null, duree: Math.max(1, Math.min(60, +$('eqf-duree').value || 10)), equipes: eqs };
    $('eqf-ok').disabled = true;
    if (c) {
      Object.keys(v).forEach(function (k) { c[k] = v[k]; });
      q(sb.from('coupes_equipes').update(v).eq('id', c.id)).then(function () { toast('Équipes enregistrées'); EQ.form = null; eqEntete(); eqDessiner(); })
        .catch(function () { toast('Enregistrement impossible'); $('eqf-ok').disabled = false; });
    } else {
      v.tours = eqToursInit(); v.bareme = eqB(null);
      q(sb.from('coupes_equipes').insert(v).select('id').single()).then(function (r) { EQ.form = null; toast('Rencontre créée'); go('#/equipes/' + r.id); })
        .catch(function () { toast('Création impossible'); $('eqf-ok').disabled = false; });
    }
  };
}

// ----- Page d'une rencontre par équipes -----
function pageEquipes(id) {
  if (!S.user || !estCoach()) return '<div class="pagehead wrap"><h1>Rencontres par équipes</h1></div><main><section class="card empty">Réservé aux coachs et à la direction sportive.</section></main>';
  var deja = EQ.c && EQ.c.id === id;
  setTimeout(function () { eqCharger(id); });
  return '<div class="darkhead"><div class="wrap">' + backLink('#/coach/equipes', 'Rencontres par équipes', true) + '<div class="kicker" style="margin-top:8px">FORMAT COUPE DAVIS</div><h1 id="eq-titre">' + esc(deja ? EQ.c.titre : 'Chargement…') + '</h1><div class="small" id="eq-sous" style="opacity:.85"></div></div></div><main id="eq-main"><div class="skel"></div></main>';
}
function eqCharger(id) {
  q(sb.from('coupes_equipes').select('*').eq('id', id).maybeSingle()).then(function (c) {
    if (!$('eq-main')) return;
    if (!c) { $('eq-main').innerHTML = '<section class="card empty">Rencontre introuvable.</section>'; return; }
    var nouveau = !EQ.c || EQ.c.id !== c.id;
    c.tours = eqNormaliser(c.tours); c.equipes = c.equipes || []; EQ.c = c;
    if (nouveau) { EQ.vue = String(eqTourActuel(c)); EQ.ouvert = {}; EQ.form = null; }
    eqEntete(); eqDessiner();
  }).catch(function () { if ($('eq-main')) $('eq-main').innerHTML = '<section class="card empty">Impossible de charger la rencontre.</section>'; });
}
function eqEntete() {
  var c = EQ.c; if (!c) return;
  if ($('eq-titre')) $('eq-titre').textContent = c.titre;
  if ($('eq-sous')) $('eq-sous').textContent = (c.jour ? fmtJour(new Date(c.jour + 'T12:00:00')) + ' · ' : '') + c.equipes.length + ' équipes · tours de ' + (c.duree || 10) + ' min';
}
function eqSauver(vite, equipes) {
  clearTimeout(EQ.save); var c = EQ.c; if (!c) return;
  var v = equipes ? { tours: c.tours, equipes: c.equipes } : { tours: c.tours };
  var f = function () { q(sb.from('coupes_equipes').update(v).eq('id', c.id)).catch(function () { toast('Score non enregistré : vérifie ta connexion'); }); };
  if (vite) f(); else EQ.save = setTimeout(f, 600);
}
function eqDessiner() {
  var box = $('eq-main'), c = EQ.c; if (!box || !c) return;
  if (EQ.form === 'modifier') { box.innerHTML = eqForm(c); eqLierForm(c); return; }
  var vues = [['0', 'Tour 1'], ['1', 'Tour 2'], ['2', 'Tour 3'], ['3', 'Demis'], ['4', 'Finales'], ['cl', 'Classement'], ['pts', 'Points'], ['bareme', 'Barème'], ['eq', 'Équipes'], ['tv', 'Écran TV']];
  var h = '<div class="chips" style="flex-wrap:wrap">' + vues.map(function (v) { return '<button class="chip ' + (EQ.vue === v[0] ? 'on' : '') + '" data-eqv="' + v[0] + '">' + v[1] + '</button>'; }).join('') + '</div>';
  if (/^\d$/.test(EQ.vue)) h += eqChronoHtml() + eqVueTour(c, +EQ.vue);
  else if (EQ.vue === 'cl') h += eqVueClassement(c);
  else if (EQ.vue === 'pts') h += eqVuePoints(c);
  else if (EQ.vue === 'bareme') h += eqVueBareme(c);
  else if (EQ.vue === 'tv') h += eqVueTv(c);
  else h += eqVueEquipes(c);
  if (c.envoye_le && /^\d$/.test(EQ.vue)) h = h.replace('<h2 class="co-titre"', '<section class="card" style="border-color:var(--ok)"><span class="small"><b>Points déjà envoyés au classement.</b> Une modification ici ne change plus le classement : annule l\'envoi (onglet Points), corrige, puis renvoie.</span></section><h2 class="co-titre"');
  box.innerHTML = h; eqLier(); eqTick();
  if (EQ.vue === 'bareme') eqLierBareme(c);
  if (EQ.vue === 'pts') eqLierPoints(c);
}
// Redessiner sans perdre la case où le coach vient de toucher, ni la position dans la page
function eqRedessiner() {
  setTimeout(function () {
    var a = document.activeElement, k = a && a.dataset ? (a.dataset.eqs || a.dataset.eqk) : null, y = window.scrollY;
    eqDessiner(); window.scrollTo(0, y);
    if (k) { var n = document.querySelector('[data-eqs="' + k + '"],[data-eqk="' + k + '"]'); if (n) n.focus(); }
  }, 0);
}
function eqVueTour(c, ti) {
  var t = c.tours[ti], h = '<h2 class="co-titre" style="margin-bottom:0">' + EQ_TOURS[ti] + '</h2>';
  if (ti === 3 && !t.rencontres.length) {
    var P = eqPoule(c);
    return h + '<section class="card stack" style="gap:10px"><span class="small">' + (P.fini ? 'La poule est terminée. Demi-finales : <b>' + esc(eqNomEq(c, P.L[0].i)) + ' – ' + esc(eqNomEq(c, P.L[3].i)) + '</b> et <b>' + esc(eqNomEq(c, P.L[1].i)) + ' – ' + esc(eqNomEq(c, P.L[2].i)) + '</b>.' : 'Les demi-finales se lancent quand les 3 tours de poule sont terminés (1er – 4e et 2e – 3e).') + '</span>' +
      eqTableauPoule(c) + '<button class="btn' + (P.fini ? '' : ' line') + '" id="eq-demis">Lancer les demi-finales</button></section>';
  }
  if (ti === 4 && !t.rencontres.length) {
    var D = c.tours[3].rencontres, ok = D.length === 2 && eqVainqueurs(D[0]) && eqVainqueurs(D[1]);
    return h + '<section class="card stack" style="gap:10px"><span class="small">' + (ok ? 'Finale : <b>' + esc(eqNomEq(c, eqVainqueurs(D[0]).g)) + ' – ' + esc(eqNomEq(c, eqVainqueurs(D[1]).g)) + '</b>. Match pour la 3e place : <b>' + esc(eqNomEq(c, eqVainqueurs(D[0]).p)) + ' – ' + esc(eqNomEq(c, eqVainqueurs(D[1]).p)) + '</b>.' : 'La finale et le match pour la 3e place se lancent quand les deux demi-finales ont un vainqueur.') + '</span>' +
      (ok ? '<button class="btn" id="eq-finales">Lancer les finales</button>' : '') + '</section>';
  }
  h += '<section class="card" style="display:flex;gap:10px;align-items:center;justify-content:space-between"><span class="small">Compositions faites par les capitaines, ou générées par l\'appli puis modifiables.</span><button class="btn line" id="eq-gen" style="width:auto;flex:none;padding:0 14px">Générer</button></section>';
  h += t.rencontres.map(function (r, ri) { return eqCarteRencontre(c, ti, ri); }).join('');
  var F = ti === 4 && eqFinal(c);
  if (F) h += eqPodium(c, F);
  return h;
}
function eqPodium(c, F) {
  return '<section class="card stack" style="gap:6px;background:var(--sun)"><span class="eyebrow">Classement final</span>' + F.map(function (i, k) { return '<span style="font-size:' + (k ? 15 : 18) + 'px">' + ['🥇', '🥈', '🥉', '4e'][k] + ' <b>' + esc(eqNomEq(c, i)) + '</b></span>'; }).join('') + '</section>';
}
function eqCarteRencontre(c, ti, ri) {
  var r = c.tours[ti].rencontres[ri], o = eqRes(r), na = eqNomEq(c, r.a), nb = eqNomEq(c, r.b), cle = ti + '|' + ri;
  var titre = ti === 3 ? (ri === 0 ? 'Demi-finale 1 · 1er – 4e' : 'Demi-finale 2 · 2e – 3e') : ti === 4 ? (ri === 0 ? 'Finale' : 'Match pour la 3e place') : 'Rencontre ' + (ri ? 'B' : 'A');
  var complet = ['a', 'b'].every(function (s) { var cp = r.compo[s]; return cp.cap && eqJoueursDe(cp).length === 5 && !eqAlertes(c, ti, r, s).length; });
  var ouvert = EQ.ouvert[cle] != null ? EQ.ouvert[cle] : !complet;
  var h = '<section class="card stack" style="gap:10px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="eyebrow">' + titre + '</span>' +
    (o.v ? '<span class="badge" style="background:var(--ok);color:#fff">' + esc(o.v === 'a' ? na : nb) + ' gagne ' + Math.max(o.a, o.b) + '-' + Math.min(o.a, o.b) + '</span>' : '<span class="badge" style="background:var(--soft);color:var(--mut)">' + o.a + ' – ' + o.b + '</span>') + '</div>' +
    '<div style="display:flex;justify-content:space-between;gap:8px;font-weight:800;font-size:17px"><span>' + esc(na) + '</span><span class="mut" style="font-weight:600">vs</span><span style="text-align:right">' + esc(nb) + '</span></div>' +
    '<details data-eqo="' + cle + '"' + (ouvert ? ' open' : '') + '><summary style="font-weight:700;cursor:pointer;padding:6px 0">Compositions des capitaines ' + (complet ? '<span style="color:var(--ok)">✓</span>' : '<span style="color:var(--ko)">à compléter</span>') + '</summary>' +
    '<div class="stack" style="gap:10px;margin-top:6px">' + eqCompoForm(c, ti, ri, 'a') + eqCompoForm(c, ti, ri, 'b') + '</div></details>' +
    EQ_M.map(function (x) { return eqLigneMatch(c, ti, ri, x); }).join('') +
    '<div class="small stack" style="gap:2px;padding-top:8px;border-top:1px solid var(--bd)">' + ['a', 'b'].map(function (s) {
      var cp = r.compo[s]; if (!cp.cap) return '<span class="mut"><b>' + esc(eqNomEq(c, r[s])) + '</b> · capitaine pas encore choisi</span>';
      var m = eqMatchDe(cp, cp.cap), g = m && eqGagnant(r.sc[m]);
      return '<span><b>' + esc(eqNomEq(c, r[s])) + '</b> · capitaine ' + esc(cp.cap) + ' : ' + (!m ? '<span class="mut">pas placé</span>' : !g ? '<span class="mut">match en cours</span>' : g === s ? '<b style="color:var(--ok)">gagné, +' + eqB(c).capitaine + ' pts CLOC\'ARENA pour chaque joueur de l\'équipe</b>' : '<span class="mut">perdu, pas de bonus</span>') + '</span>';
    }).join('') + '</div></section>';
  return h;
}
function eqSel(val, opts, key, lab) {
  return '<select class="f" data-eqk="' + key + '" aria-label="' + esc(lab) + '" style="min-height:42px;padding:6px 8px;font-size:15px;flex:1;min-width:0"><option value="">—</option>' + opts.map(function (o) { return '<option' + (o === val ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') +
    (val && opts.indexOf(val) < 0 ? '<option selected>' + esc(val) + '</option>' : '') + '</select>';
}
function eqCompoForm(c, ti, ri, s) {
  var r = c.tours[ti].rencontres[ri], cp = r.compo[s], J = (c.equipes[r[s]] || {}).joueurs || [], k = ti + '|' + ri + '|' + s + '|', nom = eqNomEq(c, r[s]);
  var al = eqAlertes(c, ti, r, s), d = eqDejaFait(c, r[s], ti);
  var resteCap = J.filter(function (n) { return d.cap[n] == null; }), resteSim = J.filter(function (n) { return d.sim[n] == null; });
  var lig = function (lab, html) { return '<div style="display:grid;grid-template-columns:78px 1fr;gap:6px;align-items:center"><span class="small" style="font-weight:700">' + lab + '</span><div style="display:flex;gap:6px;min-width:0">' + html + '</div></div>'; };
  return '<div class="stack" style="gap:6px;padding:10px;border:1px solid var(--bd);border-radius:12px"><b>' + esc(nom) + '</b>' +
    lig('Capitaine', eqSel(cp.cap, J, k + 'cap', 'Capitaine ' + nom)) +
    lig('Double 1', eqSel(cp.d1[0], J, k + 'd1|0', 'Double 1 joueur 1 ' + nom) + eqSel(cp.d1[1], J, k + 'd1|1', 'Double 1 joueur 2 ' + nom)) +
    lig('Double 2', eqSel(cp.d2[0], J, k + 'd2|0', 'Double 2 joueur 1 ' + nom) + eqSel(cp.d2[1], J, k + 'd2|1', 'Double 2 joueur 2 ' + nom)) +
    lig('Simple', eqSel(cp.s, J, k + 's', 'Simple ' + nom)) +
    '<span class="mut xs">Pas encore capitaine : ' + (resteCap.length ? esc(resteCap.join(', ')) : 'tout le monde l\'a été') + '<br>Pas encore de simple : ' + (resteSim.length ? esc(resteSim.join(', ')) : 'tout le monde l\'a joué') + '</span>' +
    (al.length ? '<div class="small" style="color:var(--ko);font-weight:600">⚠ ' + al.map(esc).join('<br>⚠ ') + '</div>' : '') + '</div>';
}
function eqLigneMatch(c, ti, ri, x) {
  var r = c.tours[ti].rencontres[ri], m = r.sc[x[0]], g = eqGagnant(m), k = ti + '|' + ri + '|' + x[0] + '|';
  var noms = function (s) {
    var cp = r.compo[s], l = (x[0] === 's' ? [cp.s] : cp[x[0]]).filter(Boolean);
    return l.length ? l.map(function (n) { return esc(n) + (n === cp.cap ? ' <b title="Capitaine" style="color:var(--ac)">(C)</b>' : ''); }).join(' / ') : '<span class="mut">à placer</span>';
  };
  var inp = function (s) { return '<input class="f" type="number" inputmode="numeric" min="0" max="99" data-eqs="' + k + s + '" value="' + esc(m[s]) + '" aria-label="Jeux ' + esc(eqNomEq(c, r[s])) + ' ' + x[1] + '" style="width:54px;min-height:44px;text-align:center;font-weight:800;font-size:20px;padding:4px' + (g === s ? ';border-color:var(--ok);background:#e5f4e4' : '') + '">'; };
  var egal = eqVal(m.a) && eqVal(m.b) && +m.a === +m.b;
  return '<div class="stack" style="gap:6px;padding-top:8px;border-top:1px solid var(--bd)"><span class="eyebrow">' + x[1] + '</span>' +
    '<div style="display:grid;grid-template-columns:1fr auto auto auto 1fr;gap:6px;align-items:center"><span class="small"' + (g === 'a' ? ' style="font-weight:800"' : '') + '>' + noms('a') + '</span>' + inp('a') + '<span class="mut">–</span>' + inp('b') + '<span class="small" style="text-align:right' + (g === 'b' ? ';font-weight:800' : '') + '">' + noms('b') + '</span></div>' +
    (egal ? '<div class="small" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><b style="color:' + (m.pd ? 'var(--tx)' : 'var(--ko)') + '">Égalité, point décisif gagné par :</b>' + ['a', 'b'].map(function (s) { return '<button class="chip ' + (m.pd === s ? 'on' : '') + '" data-eqpd="' + k + s + '">' + esc(eqNomEq(c, r[s])) + '</button>'; }).join('') + '</div>' : '') + '</div>';
}
function eqTableauPoule(c) {
  var P = eqPoule(c), th = 'style="text-align:right;padding:6px 4px;font-size:12px;color:var(--mut)"', td = 'style="text-align:right;padding:6px 4px"';
  return '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:15px"><thead><tr><th style="text-align:left;padding:6px 4px;font-size:12px;color:var(--mut)">Équipe</th><th ' + th + '>Matchs gagnés</th><th ' + th + '>Jeux</th><th ' + th + '>Diff.</th></tr></thead><tbody>' +
    P.L.map(function (x, k) { var df = x.jp - x.jc; return '<tr style="border-top:1px solid var(--bd)"><td style="padding:6px 4px"><b>' + (k + 1) + '.</b> ' + esc(eqNomEq(c, x.i)) + '</td><td ' + td + '><b>' + x.mg + '</b></td><td ' + td + '>' + x.jp + '-' + x.jc + '</td><td ' + td + '>' + (df > 0 ? '+' : '') + df + '</td></tr>'; }).join('') +
    '</tbody></table></div>' + (P.fini ? '' : '<span class="mut xs">Classement provisoire : la poule n\'est pas terminée.</span>');
}
function eqVueClassement(c) {
  var h = '<section class="card stack" style="gap:8px"><span class="eyebrow">Poule · tours 1 à 3</span>' + eqTableauPoule(c) + '<span class="mut xs">Départage : matchs gagnés, puis différence de jeux, puis jeux gagnés.</span></section>';
  var D = c.tours[3].rencontres;
  if (D.length) h += '<section class="card stack" style="gap:6px"><span class="eyebrow">Demi-finales</span>' + D.map(function (r) { var o = eqRes(r); return '<span>' + esc(eqNomEq(c, r.a)) + ' <b>' + o.a + ' – ' + o.b + '</b> ' + esc(eqNomEq(c, r.b)) + (o.v ? '' : ' <span class="mut">(en cours)</span>') + '</span>'; }).join('') + '</section>';
  var F = eqFinal(c); if (F) h += eqPodium(c, F);
  return h;
}
// Écran TV du club : la page ecran-equipes.html affiche le tour en cours, le chrono et le classement en direct
function eqVueTv(c) {
  var lien = location.origin + '/tv/?c=' + (c.code || '');
  return '<section class="card stack" style="gap:10px;text-align:center"><span class="eyebrow">Code de l\'écran TV</span><b style="font-family:var(--disp,inherit);font-size:56px;letter-spacing:.15em;line-height:1">' + esc(c.code || '------') + '</b>' +
    '<span class="small">Sur la télé du club, ouvre le navigateur et va sur <b>clocatennis.fr/tv</b>, puis tape ce code. La télé le garde en mémoire.</span>' +
    '<span class="mut xs">L\'écran montre le tour en cours avec les compositions et les scores, le chrono quand il est lancé, et le classement. Il se met à jour tout seul toutes les 3 secondes.</span>' +
    '<a class="btn line" href="' + esc(lien) + '" target="_blank" rel="noopener">Ouvrir l\'écran sur cet appareil</a></section>';
}
function eqVueEquipes(c) {
  var h = c.equipes.map(function (e, i) {
    var cap = {}, sim = {};
    eqPour(c, i, function (r, s, ti) { var x = r.compo[s]; if (x.cap) (cap[x.cap] = cap[x.cap] || []).push(ti < 3 ? 'T' + (ti + 1) : ti === 3 ? 'Demi' : 'Finale'); if (x.s) (sim[x.s] = sim[x.s] || []).push(ti < 3 ? 'T' + (ti + 1) : ti === 3 ? 'Demi' : 'Finale'); });
    return '<section class="card stack" style="gap:6px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:17px">' + esc(eqNomEq(c, i)) + '</b><button class="chip" data-eqgen="' + i + '">Générer ses compositions</button></div><table style="width:100%;border-collapse:collapse;font-size:15px"><thead><tr><th style="text-align:left;font-size:12px;color:var(--mut);padding:4px">Joueur</th><th style="text-align:left;font-size:12px;color:var(--mut);padding:4px">Capitaine</th><th style="text-align:left;font-size:12px;color:var(--mut);padding:4px">Simple</th></tr></thead><tbody>' +
      (e.joueurs || []).map(function (n) { return '<tr style="border-top:1px solid var(--bd)"><td style="padding:6px 4px">' + esc(n) + '</td><td style="padding:6px 4px">' + (cap[n] ? esc(cap[n].join(', ')) : '<span class="mut">—</span>') + '</td><td style="padding:6px 4px">' + (sim[n] ? esc(sim[n].join(', ')) : '<span class="mut">—</span>') + '</td></tr>'; }).join('') +
      '</tbody></table></section>';
  }).join('');
  return h + '<div class="grid2" style="gap:10px"><button class="btn line" id="eq-modif">Modifier les équipes</button><button class="btn line" id="eq-arch">Archiver</button></div>';
}
// Minuterie côté serveur : à la fin, notification qui sonne et vibre même téléphone verrouillé ou appli fermée.
// Relancer remplace la précédente ; Stop l'annule.
function eqMinuterie(c, fin) {
  if (!S.user) return;
  var cle = 'coupe:' + c.id, t = EQ_TOURS[+EQ.vue] || 'Tour';
  q(sb.from('coupes_equipes').update({ chrono_fin: fin ? new Date(fin).toISOString() : null, chrono_tour: fin && /^\d$/.test(EQ.vue) ? +EQ.vue : null }).eq('id', c.id)).catch(function () { });
  q(sb.from('minuteries').update({ statut: 'annule' }).eq('cle', cle).eq('statut', 'attente')).catch(function () { }).then(function () {
    if (!fin) return;
    return q(sb.from('minuteries').insert({ fin_le: new Date(fin).toISOString(), titre: '⏱ Coup de sifflet !', texte: t + ' terminé · ' + c.titre + ' · le jeu en cours est annulé', url: '/app/#/equipes/' + c.id, cle: cle }))
      .catch(function () { toast('Minuterie non programmée : garde l\'appli ouverte'); });
  });
}
function eqSonnerieOk() { return pushPossible() && Notification.permission === 'granted' && localStorageGet('cloca-push') === (S.user && S.user.id); }
function eqSonnerieHtml() {
  if (eqSonnerieOk()) return '<span class="xs" style="color:var(--ok);font-weight:600">🔔 Ça sonne aussi téléphone verrouillé ou appli fermée</span>';
  if (estIos() && !estInstallee()) return '<span class="mut xs">Pour que ça sonne appli fermée : installe l\'appli sur l\'écran d\'accueil (Safari › Partager › Sur l\'écran d\'accueil).</span>';
  if (!pushPossible() || Notification.permission === 'denied') return '<span class="mut xs">Notifications bloquées sur ce téléphone : garde l\'appli ouverte pour entendre le sifflet.</span>';
  return '<button class="chip" id="eq-push" style="align-self:flex-start">🔔 Activer la sonnerie appli fermée</button>';
}
// Chrono du tour (gardé sur le téléphone : il continue si on change de page)
function eqChronoFin() { return +(localStorageGet('eq-chrono-' + EQ.c.id) || 0); }
function eqChronoHtml() {
  return '<section class="card stack" style="gap:8px;position:sticky;top:8px;z-index:5"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px"><div class="stack" style="gap:0;min-width:0"><span class="eyebrow">Chrono du tour</span><b id="eq-chrono" style="font-size:32px;font-variant-numeric:tabular-nums;line-height:1.1">--:--</b><span class="mut xs">Au sifflet, le jeu en cours est annulé</span></div>' +
    '<div style="display:flex;gap:6px;flex:none"><button class="btn" id="eq-go" style="width:auto;padding:0 16px">Lancer</button><button class="btn line" id="eq-stop" style="width:auto;padding:0 14px">Stop</button></div></div>' +
    '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span class="small" style="font-weight:700">Durée</span><button class="chip" data-eqmin="-1" aria-label="Une minute de moins" style="padding:6px 12px;min-width:0">−</button><b style="min-width:50px;text-align:center">' + (EQ.c.duree || 10) + ' min</b><button class="chip" data-eqmin="1" aria-label="Une minute de plus" style="padding:6px 12px;min-width:0">+</button>' +
    [10, 12, 15].map(function (m) { return '<button class="chip ' + ((EQ.c.duree || 10) === m ? 'on' : '') + '" data-eqminv="' + m + '" style="padding:6px 10px;min-width:0">' + m + '</button>'; }).join('') + '</div>' + eqSonnerieHtml() + '</section>';
}
function eqBip() {
  try {
    var A = EQ.ac || (EQ.ac = new (window.AudioContext || window.webkitAudioContext)());
    [0, 0.5, 1].forEach(function (t, i) { var o = A.createOscillator(), g = A.createGain(); o.frequency.value = 1800; o.connect(g); g.connect(A.destination); g.gain.value = 0.2; o.start(A.currentTime + t); o.stop(A.currentTime + t + (i === 2 ? 0.8 : 0.3)); });
  } catch (e) { }
}
function eqTick() {
  if (!EQ.timer) EQ.timer = setInterval(eqTick, 500); // une seule horloge pour toute l'appli, qui ne fait rien hors de la page
  var el = $('eq-chrono'); if (!el || !EQ.c) return;
  var fin = eqChronoFin(), mm = function (s) { return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + (s % 60)).slice(-2); };
  if (!fin) { el.textContent = mm((EQ.c.duree || 10) * 60); el.style.color = ''; return; }
  var d = Math.ceil((fin - Date.now()) / 1000);
  if (d > 0) { el.textContent = mm(d); el.style.color = d <= 60 ? 'var(--ko)' : ''; EQ.siffle = false; return; }
  el.textContent = 'Coup de sifflet !'; el.style.color = 'var(--ko)';
  if (!EQ.siffle && d > -5) { EQ.siffle = true; try { if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 800]); } catch (e) { } eqBip(); }
}
function eqLier() {
  var c = EQ.c;
  Array.prototype.forEach.call(document.querySelectorAll('[data-eqv]'), function (b) { b.onclick = function () { EQ.vue = b.dataset.eqv; eqDessiner(); }; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-eqo]'), function (d) { d.addEventListener('toggle', function () { EQ.ouvert[d.dataset.eqo] = d.open; }); });
  Array.prototype.forEach.call(document.querySelectorAll('select[data-eqk]'), function (s) {
    s.onchange = function () {
      var x = s.dataset.eqk.split('|'), cp = c.tours[+x[0]].rencontres[+x[1]].compo[x[2]];
      if (x[4] != null) cp[x[3]][+x[4]] = s.value; else cp[x[3]] = s.value;
      EQ.ouvert[x[0] + '|' + x[1]] = true; eqSauver(true); eqRedessiner();
    };
  });
  Array.prototype.forEach.call(document.querySelectorAll('input[data-eqs]'), function (inp) {
    var maj = function () {
      var x = inp.dataset.eqs.split('|'), m = c.tours[+x[0]].rencontres[+x[1]].sc[x[2]], v = inp.value.replace(/\D/g, '').slice(0, 2);
      m[x[3]] = v; if (!(eqVal(m.a) && eqVal(m.b) && +m.a === +m.b)) m.pd = '';
    };
    inp.oninput = function () { maj(); eqSauver(); };
    inp.onchange = function () { maj(); eqSauver(true); eqRedessiner(); };
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-eqpd]'), function (b) {
    b.onclick = function () { var x = b.dataset.eqpd.split('|'); c.tours[+x[0]].rencontres[+x[1]].sc[x[2]].pd = x[3]; eqSauver(true); eqRedessiner(); };
  });
  if ($('eq-gen')) $('eq-gen').onclick = function () { eqLancerGeneration(c, c.equipes.map(function (e, i) { return i; })); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-eqgen]'), function (b) { b.onclick = function () { eqLancerGeneration(c, [+b.dataset.eqgen]); }; });
  if ($('eq-demis')) $('eq-demis').onclick = function () {
    var P = eqPoule(c); if (!P.fini && !confirm('La poule n\'est pas terminée. Lancer quand même les demi-finales avec le classement actuel ?')) return;
    c.tours[3].rencontres = [eqRencontre(P.L[0].i, P.L[3].i), eqRencontre(P.L[1].i, P.L[2].i)]; eqPreremplir(c, 3); eqSauver(true); eqDessiner();
  };
  if ($('eq-finales')) $('eq-finales').onclick = function () {
    var D = c.tours[3].rencontres, a = eqVainqueurs(D[0]), b = eqVainqueurs(D[1]); if (!a || !b) return;
    c.tours[4].rencontres = [eqRencontre(a.g, b.g), eqRencontre(a.p, b.p)]; eqPreremplir(c, 4); eqSauver(true); eqDessiner();
  };
  if ($('eq-go')) $('eq-go').onclick = function () {
    var fin = Date.now() + (c.duree || 10) * 60000;
    localStorageSet('eq-chrono-' + c.id, String(fin)); EQ.siffle = false; try { EQ.ac = EQ.ac || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } eqTick();
    eqMinuterie(c, fin);
  };
  if ($('eq-stop')) $('eq-stop').onclick = function () { localStorageSet('eq-chrono-' + c.id, ''); eqTick(); eqMinuterie(c, null); };
  var duree = function (m) {
    m = Math.max(1, Math.min(60, m)); if (m === (c.duree || 10)) return; c.duree = m;
    q(sb.from('coupes_equipes').update({ duree: m }).eq('id', c.id)).catch(function () { toast('Durée non enregistrée'); });
    eqEntete(); eqRedessiner();
  };
  Array.prototype.forEach.call(document.querySelectorAll('[data-eqmin]'), function (b) { b.onclick = function () { duree((c.duree || 10) + +b.dataset.eqmin); }; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-eqminv]'), function (b) { b.onclick = function () { duree(+b.dataset.eqminv); }; });
  if ($('eq-push')) $('eq-push').onclick = function () { var b = $('eq-push'); b.disabled = true; activerPush().then(function () { toast('Sonnerie activée sur ce téléphone'); eqDessiner(); }).catch(function (e) { b.disabled = false; toast(e && e.message === 'refus' ? 'Notifications refusées' : 'Activation impossible sur cet appareil'); }); };
  if ($('eq-modif')) $('eq-modif').onclick = function () { EQ.form = 'modifier'; eqDessiner(); window.scrollTo(0, 0); };
  if ($('eq-arch')) $('eq-arch').onclick = function () {
    if (!confirm('Archiver cette rencontre ? Elle disparaît de la liste (rien n\'est effacé).')) return;
    q(sb.from('coupes_equipes').update({ archive: true }).eq('id', c.id)).then(function () { toast('Rencontre archivée'); go('#/coach/equipes'); }).catch(function () { toast('Action impossible'); });
  };
}
// Une séance ou un événement pour le coach : présents / absents / inscrits
function carteEvtCoach(e) {
  var d = new Date(e.debut);
  return '<a class="ev" href="' + (/challenge/i.test(e.titre || '') && e.type === 'seance' ? '#/coach/challenge' : '#/evenement/' + e.id) + '"><span class="bar" style="background:' + couleurGroupes(evGroupes(e).gs) + '"></span><div class="stack" style="flex:1"><b class="t">' + esc(e.titre) + '</b>' +
    '<span class="mut small">' + esc(fmtCourt(d)) + ' · ' + fmtH(d) + (e.fin ? ' – ' + fmtH(new Date(e.fin)) : '') + (e.lieu ? ' · ' + esc(e.lieu) : '') + '</span>' +
    '<span class="small" data-cevt="' + e.id + '" data-insc="' + (e.inscription_ouverte ? 1 : 0) + '" style="font-weight:600;color:var(--mut)">…</span></div></a>';
}
function remplirComptesEvt() {
  var els = document.querySelectorAll('[data-cevt]'); if (!els.length) return;
  var ids = Array.prototype.map.call(els, function (x) { return x.dataset.cevt; });
  Promise.all([q(sb.from('participations').select('evenement_id, reponse').in('evenement_id', ids)).catch(function () { return []; }),
    q(sb.from('inscriptions').select('evenement_id, statut').in('evenement_id', ids)).catch(function () { return []; })]).then(function (r) {
    Array.prototype.forEach.call(els, function (el) {
      var id = el.dataset.cevt;
      if (el.dataset.insc === '1') { var n = (r[1] || []).filter(function (x) { return x.evenement_id === id && x.statut === 'inscrit'; }).length, at = (r[1] || []).filter(function (x) { return x.evenement_id === id && x.statut === 'attente'; }).length; el.innerHTML = '<span style="color:var(--ok)">' + n + ' inscrit' + (n > 1 ? 's' : '') + '</span>' + (at ? ' · ' + at + ' en attente' : ''); }
      else { var p = (r[0] || []).filter(function (x) { return x.evenement_id === id; }), oui = p.filter(function (x) { return x.reponse === 'oui'; }).length, non = p.filter(function (x) { return x.reponse === 'non'; }).length; el.innerHTML = '<span style="color:var(--ok)">' + oui + ' présent' + (oui > 1 ? 's' : '') + '</span> · <span style="color:var(--ko)">' + non + ' absent' + (non > 1 ? 's' : '') + '</span>'; }
    });
  });
}
// Espace cordeur : suivre les raquettes et les paiements (les prix se règlent dans la gestion, par la direction)
var CDR = { tab: 'attente' };
var MODES_PAI = { especes: 'Espèces', cb: 'Carte', cheque: 'Chèque', virement: 'Virement', autre: 'Autre' };
function pageCordeur() {
  if (!S.user || !estCordeurSeul()) return '<div class="pagehead wrap"><h1>Espace cordeur</h1></div><main><section class="card empty">Réservé aux cordeurs du club.</section></main>';
  var tabs = [['attente', 'À corder'], ['pretes', 'Prêtes'], ['regler', 'À régler'], ['histo', 'Historique']];
  var h = '<div class="darkhead"><div class="wrap">' + backLink('#/gestion', 'Mes espaces', true) + '<div class="kicker" style="margin-top:8px">ESPACE CORDEUR</div><h1>Atelier cordage</h1>' +
    '<div class="cases">' + tabs.map(function (t) { return '<button data-cdt="' + t[0] + '" class="' + (CDR.tab === t[0] ? 'on' : '') + '"><span>' + t[1] + '</span><b data-cdn="' + t[0] + '"></b></button>'; }).join('') + '</div></div></div><main id="cdr-main"><div class="skel"></div></main>';
  setTimeout(function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-cdt]'), function (b) { b.onclick = function () { CDR.tab = b.dataset.cdt; render(); }; });
    Promise.all([chargerCordage(), q(sb.from('cordage_demandes').select('*, cordages(nom)').eq('statut', 'recupere').eq('paye', true).order('paye_le', { ascending: false, nullsFirst: false }).limit(60)).catch(function () { return []; })]).then(function (r) { remplirCordeur(r[1] || []); })
      .catch(function () { $('cdr-main').innerHTML = '<section class="card empty">Impossible de charger l\'atelier.</section>'; });
  });
  return h;
}
function remplirCordeur(histo) {
  var box = $('cdr-main'); if (!box) return;
  var L = { attente: C.dem.filter(function (d) { return d.statut === 'attente'; }), pretes: C.dem.filter(function (d) { return d.statut === 'fini'; }), regler: C.dem.filter(function (d) { return d.statut === 'recupere' && !d.paye; }), histo: histo };
  ['attente', 'pretes', 'regler'].forEach(function (k) { var e = document.querySelector('[data-cdn="' + k + '"]'); if (e && L[k].length) e.textContent = L[k].length; });
  var l = L[CDR.tab];
  if (CDR.tab === 'attente') l.sort(function (a, b) { return (a.besoin_avant || '9999') < (b.besoin_avant || '9999') ? -1 : (a.besoin_avant || '9999') > (b.besoin_avant || '9999') ? 1 : (a.created_at < b.created_at ? -1 : 1); });
  var vide = { attente: 'Aucune raquette à corder. 👌', pretes: 'Aucune raquette qui attend d\'être récupérée.', regler: 'Tout est réglé.', histo: 'Aucun paiement enregistré.' };
  var now = debutJour(new Date());
  box.innerHTML = (l.length ? l.map(function (d) {
    var urgent = d.besoin_avant && (new Date(d.besoin_avant + 'T12:00:00') - now) < 3 * 864e5, wa = telWa(d.telephone);
    var info = [d.raquette ? esc(d.raquette) : '', d.fourni_par === 'club' ? 'Cordage club : ' + esc(d.cordages ? d.cordages.nom : '?') : 'Cordage perso : ' + esc(d.cordage_perso || '?'), d.tension ? 'Tension : ' + esc(d.tension) : ''].filter(Boolean).join('<br>');
    var msg = 'Bonjour ! C\'est le club CLOCA Tennis 🎾 La raquette de ' + d.nom.split(' ')[0] + ' est cordée et t\'attend au club house' + (d.prix != null && !d.paye ? ' (' + euros(d.prix) + ')' : '') + '. À bientôt !';
    var act = CDR.tab === 'attente' ? '<button class="btn" data-kfini="' + d.id + '">Raquette prête ✓ (prévenir le joueur)</button>' + (d.paye ? '' : '<button class="btn line" data-kpay="' + d.id + '">Noter le paiement</button>')
      : CDR.tab === 'pretes' ? (d.paye ? '<button class="btn navy" data-krec="' + d.id + '">Récupérée</button>' : '<div class="grid2"><button class="btn line" data-krec="' + d.id + '">Récupérée</button><button class="btn navy" data-kpay="' + d.id + '">Récupérée et payée</button></div>') +
        '<div class="grid2">' + (wa ? '<a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/' + wa + '?text=' + encodeURIComponent(msg) + '">WhatsApp</a>' : '<span></span>') + (d.personne_id ? '<button class="btn ghost" data-knotif="' + d.id + '">' + (d.notifie_le ? 'Renvoyer la notif' : 'Envoyer la notif') + '</button>' : '') + '</div>'
      : CDR.tab === 'regler' ? '<button class="btn navy" data-kpay="' + d.id + '">Noter le paiement</button>'
      : '<span class="small" style="color:var(--ok)">Payée' + (d.mode_paiement ? ' en ' + MODES_PAI[d.mode_paiement].toLowerCase() : '') + (d.paye_le ? ' le ' + esc(fmtCourt(new Date(d.paye_le))) : '') + '</span>';
    return '<section class="card stack" style="gap:8px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div class="stack"><b style="font-size:16px">' + esc(d.nom) + '</b><span class="mut xs">Déposée le ' + esc(fmtCourt(new Date(d.created_at))) + (d.fini_le ? ' · prête le ' + esc(fmtCourt(new Date(d.fini_le))) : '') + '</span></div>' + (d.prix != null ? '<b class="disp" style="font-size:22px">' + euros(d.prix) + '</b>' : '') + '</div>' +
      (CDR.tab === 'attente' && d.besoin_avant ? '<span class="badge" style="align-self:flex-start;background:' + (urgent ? 'var(--ko)' : 'var(--soft)') + ';color:' + (urgent ? '#fff' : 'var(--tx)') + '">Avant le ' + esc(fmtCourt(new Date(d.besoin_avant + 'T12:00:00'))) + '</span>' : '') +
      (d.paye && CDR.tab !== 'histo' ? '<span class="badge" style="align-self:flex-start;background:var(--ok);color:#fff">Déjà réglée</span>' : '') +
      '<span class="small">' + info + '</span>' + (d.note ? '<span class="small" style="background:var(--soft);border-radius:10px;padding:8px 10px">' + esc(d.note) + '</span>' : '') +
      (d.telephone && CDR.tab !== 'histo' ? '<a class="small" href="tel:' + esc(d.telephone.replace(/\s/g, '')) + '" style="font-weight:600">' + esc(d.telephone) + '</a>' : '') + act + '</section>';
  }).join('') : '<section class="card empty">' + vide[CDR.tab] + '</section>') + (CDR.tab === 'histo' ? '' : '<p class="mut xs" style="text-align:center">Les cordages et les prix sont réglés par la direction sportive.</p>');
  var recharger = function () { return chargerCordage().then(render); };
  var notifier = function (id) {
    return sb.functions.invoke('cordage-notifier', { body: { demande_id: id } }).then(function (r) { var x = r.data || {}; toast(r.error || x.erreur ? 'Notification non envoyée' : x.envoyes ? 'Joueur prévenu sur ' + x.envoyes + ' appareil' + (x.envoyes > 1 ? 's' : '') : 'Pas de notif possible : préviens-le par WhatsApp'); }).catch(function () { toast('Notification non envoyée'); });
  };
  Array.prototype.forEach.call(box.querySelectorAll('[data-kfini]'), function (b) { b.onclick = function () {
    b.disabled = true; var id = b.dataset.kfini, d = C.dem.filter(function (x) { return x.id === id; })[0];
    q(sb.from('cordage_demandes').update({ statut: 'fini' }).eq('id', id)).then(function () { return d && d.personne_id ? notifier(id) : toast('Raquette prête : préviens le joueur par WhatsApp'); }).then(function () { CDR.tab = 'pretes'; return recharger(); }).catch(function () { toast('Action impossible'); b.disabled = false; });
  }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-krec]'), function (b) { b.onclick = function () { var d = C.dem.filter(function (x) { return x.id === b.dataset.krec; })[0]; q(sb.from('cordage_demandes').update({ statut: 'recupere' }).eq('id', b.dataset.krec)).then(function () { toast(d && d.paye ? 'Récupérée, déjà réglée' : 'Récupérée : le paiement reste à noter (onglet À régler)'); return recharger(); }); }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-knotif]'), function (b) { b.onclick = function () { b.disabled = true; notifier(b.dataset.knotif).then(recharger); }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-kpay]'), function (b) { b.onclick = function () {
    var id = b.dataset.kpay, d = C.dem.filter(function (x) { return x.id === id; })[0];
    modale('<div class="stack" style="gap:12px"><h2 style="margin:0;font-size:20px">Paiement · ' + esc(d.nom) + '</h2>' + (d.prix != null ? '<b class="disp" style="font-size:26px">' + euros(d.prix) + '</b>' : '') +
      '<label class="f">Payé par<div class="chips" id="kp-m">' + Object.keys(MODES_PAI).map(function (k, i) { return '<button class="chip' + (i ? '' : ' on') + '" data-m="' + k + '">' + MODES_PAI[k] + '</button>'; }).join('') + '</div></label>' +
      '<label class="f">Le<input class="f" type="date" id="kp-d" value="' + isoJour(new Date()) + '"></label><button class="btn" id="kp-ok">Enregistrer le paiement</button></div>', function (r) {
      var mode = 'especes';
      Array.prototype.forEach.call(r.querySelectorAll('[data-m]'), function (c) { c.onclick = function () { mode = c.dataset.m; Array.prototype.forEach.call(r.querySelectorAll('[data-m]'), function (x) { x.classList.toggle('on', x === c); }); }; });
      $('kp-ok').onclick = function () {
        $('kp-ok').disabled = true; var j = $('kp-d').value || isoJour(new Date());
        q(sb.from('cordage_demandes').update(Object.assign(d.statut === 'attente' ? {} : { statut: 'recupere' }, { paye: true, mode_paiement: mode, paye_le: new Date(j + 'T' + (j === isoJour(new Date()) ? new Date().toTimeString().slice(0, 8) : '12:00:00')).toISOString() })).eq('id', id))
          .then(function () { fermerModale(); toast('Paiement noté'); return recharger(); }).catch(function () { toast('Action impossible'); $('kp-ok').disabled = false; });
      };
    });
  }; });
}
// Espace bureau : les chiffres clés (à enrichir)
function pageBureau() {
  if (!S.user || !estBureau()) return '<div class="pagehead wrap"><h1>Espace bureau</h1></div><main><section class="card empty">Réservé aux membres du bureau.</section></main>';
  setTimeout(remplirBureau);
  return '<div class="darkhead"><div class="wrap">' + backLink('#/gestion', 'Mes espaces', true) + '<div class="kicker" style="margin-top:8px">ESPACE BUREAU</div><h1>Le club en chiffres</h1></div></div><main id="bur-main"><div class="skel"></div></main>';
}
function remplirBureau() {
  var box = $('bur-main'); if (!box) return;
  var nb = function (p) { return p.then(function (r) { if (r.error) throw r.error; return r.count || 0; }).catch(function () { return null; }); };
  var dans30 = new Date(Date.now() + 30 * 864e5).toISOString();
  Promise.all([
    nb(sb.from('personnes').select('id', { count: 'exact', head: true }).eq('actif', true).eq('demo', false)),
    nb(sb.from('personnes').select('id', { count: 'exact', head: true }).eq('actif', true).eq('demo', false).eq('profil', 'jeune')),
    nb(sb.from('personnes').select('id', { count: 'exact', head: true }).eq('actif', true).eq('demo', false).eq('cotisation_a_jour', false)),
    nb(sb.from('comptes').select('user_id', { count: 'exact', head: true })),
    q(sb.from('boutique_ventes').select('total').eq('paye', false)).catch(function () { return null; }),
    q(sb.from('evenements').select('id, titre, debut, inscription_ouverte, places_max').gte('debut', new Date().toISOString()).lte('debut', dans30).neq('statut', 'annule').order('debut').limit(8)).catch(function () { return []; })
  ]).then(function (r) {
    var k = function (v, l, c) { return '<section class="card stack" style="gap:2px;text-align:center"><b class="disp" style="font-size:30px;color:' + (c || 'var(--tx)') + '">' + (v == null ? '–' : v) + '</b><span class="mut small">' + l + '</span></section>'; };
    var ardoise = r[4] ? r[4].reduce(function (s, x) { return s + (+x.total); }, 0) : null;
    box.innerHTML = '<div class="grid2">' + k(r[0], 'adhérents') + k(r[1], 'jeunes') + k(r[2], 'cotisations pas à jour', 'var(--ko)') + k(r[3], 'comptes dans l\'appli') + k(ardoise == null ? null : euros(ardoise), 'à encaisser (boutique)', 'var(--ac)') + '</div>' +
      '<div class="dayhead">Les 30 prochains jours</div>' + ((r[5] || []).length ? (r[5] || []).map(function (e) { var d = new Date(e.debut); return '<a class="ev" href="#/evenement/' + e.id + '"><span class="bar" style="background:var(--navy)"></span><div class="stack" style="flex:1"><b class="t">' + esc(e.titre) + '</b><span class="mut small">' + esc(fmtCourt(d)) + ' · ' + fmtH(d) + (e.inscription_ouverte ? ' · sur inscription' : '') + '</span></div></a>'; }).join('') : '<section class="card empty">Rien de prévu.</section>') +
      (S.isStaff ? '<a class="btn navy" href="gestion/">' + ic('tool', 18, '#fff') + 'Espace gestion complet</a>' : '');
  });
}

// ---------- Fêtes du club (Noël…) : page publique, présence, invitation, tombola ----------
// Visible par tout le monde, avec ou sans compte. Le téléphone garde un « jeton » pour retrouver sa réponse.
function feteActive() {
  var now = Date.now();
  // La fête des familles d'abord (celle de la tombola) ; une page « adultes » (apéro…) passe par les annonces à la une
  return (S.fetes || []).filter(function (f) { return f.actif && new Date(f.fin || f.debut).getTime() > now - 2 * 864e5; }).sort(function (x, y) { return (feteAdultes(x) ? 1 : 0) - (feteAdultes(y) ? 1 : 0); })[0] || null;
}
function feteImg(u) { return !u ? '' : /^https?:\/\//i.test(u) ? u : u.replace(/^\/?/, ''); }
// Affiches d'une fête : [{ url, titre, place }] (place : haut, tombola, flyer, autre) ; avant la liste, l'affiche et le flyer seuls
function affichesFete(f) {
  if (f && Array.isArray(f.affiches) && f.affiches.length) return f.affiches.filter(function (a) { return a && a.url; });
  var l = [];
  if (f && f.affiche_url) l.push({ url: f.affiche_url, titre: 'Affiche', place: 'haut' });
  if (f && f.flyer_url) l.push({ url: f.flyer_url, titre: 'Flyer d\'invitation', place: 'flyer' });
  return l;
}
function affichesA(f, place) { return affichesFete(f).filter(function (a) { return a.place === place; }); }
function slugAff(t) { return String(t || 'affiche').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'affiche'; }
// Lien « Télécharger » : les images du dossier public Supabase sont servies en pièce jointe (?download=), les autres avec l'attribut download
function lienTelechargement(u, nom) {
  var url = feteImg(u), ext = (url.split('?')[0].match(/\.(jpe?g|png|webp)$/i) || [, 'jpg'])[1].toLowerCase(), fichier = slugAff(nom) + '.' + ext;
  if (/\/storage\/v1\/object\/public\//.test(url)) return '<a class="btn ghost aff-dl" href="' + esc(url + (url.indexOf('?') < 0 ? '?' : '&') + 'download=' + encodeURIComponent(fichier)) + '">' + ic('dl', 18) + 'Télécharger</a>';
  return '<a class="btn ghost aff-dl" href="' + esc(url) + '" download="' + esc(fichier) + '">' + ic('dl', 18) + 'Télécharger</a>';
}
// Une affiche : image à toucher pour l'agrandir, puis le bouton Télécharger
function blocAffiche(u, titre, alt) {
  return '<div class="aff-bloc"><button class="fete-affiche" data-affzoom="' + esc(feteImg(u)) + '" data-afftitre="' + esc(titre || 'Affiche') + '" aria-label="Agrandir l\'affiche"><img src="' + esc(feteImg(u)) + '" alt="' + esc(alt || titre || 'Affiche') + '" loading="lazy"></button>' + lienTelechargement(u, titre) + '</div>';
}
function zoomAffiche(u, titre) {
  modale('<div class="stack" style="gap:10px"><img src="' + esc(u) + '" alt="' + esc(titre || 'Affiche') + '" style="width:100%;border-radius:12px;display:block">' + lienTelechargement(u, titre) + '</div>');
}
function feteLien(f) { return location.origin + location.pathname.replace(/[^\/]*$/, '') + '#/fete/' + encodeURIComponent(f.edition); }
function feteJeton(ed) {
  var k = 'cloca-fete-' + ed, j = localStorageGet(k);
  if (!j || !/^[0-9a-f-]{36}$/i.test(j)) {
    j = window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
    localStorageSet(k, j);
  }
  return j;
}
// Tombola : formules du club (1 ticket, le carnet, puis les formules en plus réglées dans la gestion, ex. 7 pour 10 €, 15 pour 20 €).
// Le prix d'un nombre de tickets = la combinaison de formules la moins chère (même calcul que la base : prive.tombola_montant).
function formulesT(f) {
  var l = [{ nb: 1, prix: +f.prix_ticket || 0 }];
  if (+f.carnet_nb > 1) l.push({ nb: +f.carnet_nb, prix: +f.prix_carnet || 0 });
  (Array.isArray(f.formules) ? f.formules : []).forEach(function (x) { if (x && +x.nb > 1) l.push({ nb: +x.nb, prix: +x.prix || 0 }); });
  var u = {}; l.forEach(function (x) { if (!(x.nb in u) || x.prix < u[x.nb]) u[x.nb] = x.prix; });
  return Object.keys(u).map(function (k) { return { nb: +k, prix: u[k] }; }).sort(function (a, b) { return a.nb - b.nb; });
}
function prixTickets(f, n) {
  var fl = formulesT(f), b = [0];
  for (var i = 1; i <= n; i++) { b[i] = Infinity; fl.forEach(function (x) { if (x.nb <= i && b[i - x.nb] + x.prix < b[i]) b[i] = b[i - x.nb] + x.prix; }); }
  return Math.round(b[n] * 100) / 100;
}
// Plus de tickets pour le même prix ? (ex. 6 tickets = 10 € → 7 tickets = 10 €)
function mieuxTickets(f, n) { var p = prixTickets(f, n), m = 0; for (var k = n + 1; k <= n + 20; k++) if (prixTickets(f, k) <= p + 0.001) m = k; return m; }
function texteFormules(f) { return formulesT(f).map(function (x) { return x.nb === 1 ? euros(x.prix) + ' le ticket' : x.nb + ' pour ' + euros(x.prix); }).join(' · '); }
function nomFamilleDefaut() {
  if (S.pers && S.pers.length) { var n = S.pers[0].nom || ''; return 'Famille ' + n.charAt(0) + n.slice(1).toLowerCase(); }
  if (S.compte && S.compte.nom_declare) return 'Famille ' + S.compte.nom_declare;
  return '';
}

// Carte d'accueil : visible par tous tant que la fête n'est pas passée
// Une fête vise un public (école de tennis, adultes, tout le club) : on ne la montre qu'aux familles concernées.
// Visiteur non connecté ou famille pas encore reconnue : on montre (la page publique sert aussi aux invitations).
function feteConcerne(f) {
  var c = f && f.public_cible || 'tous';
  if (c === 'tous' || !S.user || !S.pers.length || S.isStaff) return true;
  return S.pers.some(function (p) { return c === 'jeunes' ? p.profil === 'jeune' : p.profil !== 'jeune'; });
}
// Animations du club dans les 30 jours qui demandent Présent / Absent (ex. Apéro de Noël des adultes) : carte à la une pour les personnes concernées
function carteAnimAccueil(sauf) {
  if (!S.user || !S.pers.length) return '';
  var now = new Date(), lim = new Date(now.getTime() + 30 * 864e5);
  return (S.evts || []).filter(function (ev) { var d = new Date(ev.debut); return ev.type === 'animation' && d > now && d < lim && peutRepondre(ev) && eligibles(ev).length && !(sauf && sauf[ev.id]); }).map(function (ev) {
    var d = new Date(ev.debut), fin = ev.fin ? new Date(ev.fin) : null, qui = eligibles(ev);
    return '<section class="card stack anim-carte" style="gap:8px;border:2px solid var(--ac)"><span class="eyebrow" style="color:var(--ac)">🥂 Rendez-vous du club</span>' +
      '<a href="#/evenement/' + esc(ev.id) + '" style="text-decoration:none;color:inherit"><b style="font-size:18px;line-height:1.2">' + esc(ev.titre) + '</b></a>' +
      '<span class="mut small">' + esc(fmtJour(d)) + ' · ' + fmtH(d) + (fin ? ' – ' + fmtH(fin) : '') + (ev.lieu ? ' · ' + esc(ev.lieu) : '') + '</span>' +
      '<span class="small">Tu viens ?</span>' + boutonsPart(ev, qui) + '</section>';
  }).join('');
}
function carteFeteAccueil(sauf) {
  var f = feteActive(); if (!f || !feteConcerne(f) || (sauf && sauf[f.edition])) return '';
  var d = new Date(f.debut), fin = f.fin ? new Date(f.fin) : null;
  var rep = localStorageGet('cloca-fete-ok-' + f.edition);
  return '<a class="card fete-carte" href="#/fete/' + esc(f.edition) + '">' +
    (f.affiche_url ? '<img src="' + esc(feteImg(f.affiche_url)) + '" alt="" loading="lazy">' : '') +
    '<div class="stack" style="gap:4px;flex:1;min-width:0"><span class="eyebrow" style="color:var(--ac)">' + (feteAdultes(f) ? '🥂 ' : '🎄 ') + esc(f.titre) + '</span>' +
    '<b style="font-size:17px;line-height:1.2">' + esc(fmtJour(d)) + '</b><span class="mut small">' + fmtH(d) + (fin ? ' – ' + fmtH(fin) : '') + (f.lieu ? ' · ' + esc(f.lieu) : '') + '</span>' +
    '<span class="badge" style="align-self:flex-start;margin-top:4px;background:' + (rep ? 'var(--ok)' : 'var(--ac)') + ';color:#fff">' + (rep ? 'Ta venue est confirmée ✅' : 'Je confirme ma venue') + '</span></div></a>';
}

function pageFete(ed) {
  var f = (S.fetes || []).filter(function (x) { return x.edition === ed; })[0] || (ed === 'noel' || !ed ? feteActive() : null);
  if (!f) return '<div class="pagehead">' + backLink('#/accueil', 'Accueil') + '</div><main><section class="card empty">Cette fête n\'est plus en ligne.</section></main>';
  var d = new Date(f.debut), fin = f.fin ? new Date(f.fin) : null, passe = new Date(f.fin || f.debut) < new Date();
  var h = '<div class="darkhead fete-head"><div class="wrap">' + backLink('#/accueil', 'Accueil', true) +
    '<div class="kicker" style="margin-top:6px">' + (feteAdultes(f) ? '🥂 Entre adhérents adultes' : '🎄 Pour toute la famille') + '</div><h1>' + esc(f.titre) + '</h1>' + (f.sous_titre ? '<div style="color:#c9d6e2;margin-top:4px">' + esc(f.sous_titre) + '</div>' : '') + '</div></div><main class="wrap">';
  affichesA(f, 'haut').forEach(function (a) { h += blocAffiche(a.url, a.titre || 'Affiche ' + f.titre, 'Affiche : ' + f.titre + ', ' + fmtJour(d)); });
  h += '<section class="card stack" style="gap:10px"><div class="rdv"><div class="datebox"><span>' + esc(d.toLocaleDateString('fr-FR', { month: 'short' })) + '</span><b>' + d.getDate() + '</b></div>' +
    '<div class="stack"><span class="disp" style="font-size:22px;line-height:1.1">' + esc(fmtJour(d)) + '</span><span class="mut small">' + fmtH(d) + (fin ? ' – ' + fmtH(fin) : '') + '</span>' +
    (f.lieu ? '<span class="mut small">' + ic('pin', 14) + ' ' + esc(f.lieu) + '</span>' : '') + '</div></div>' +
    (f.public_vise ? '<span class="small">' + ic('people', 16) + ' ' + esc(f.public_vise) + '</span>' : '') +
    (feteAdultes(f) ? '' : '<span class="small">🎁 <b>Gratuit</b> (hors espace goûter)</span>') + '<span class="mut small" id="fete-nb"></span></section>' +
    '<div id="fete-main"><section class="card"><div class="skel"></div></section></div></main>';
  setTimeout(function () { chargerFete(f, passe); });
  return h;
}

function chargerFete(f, passe) {
  var jeton = feteJeton(f.edition);
  Promise.all([
    q(sb.rpc('fete_ma_reponse', { p_edition: f.edition, p_jeton: jeton })).catch(function () { return {}; }),
    q(sb.from('tombola_lots').select('*').eq('edition', f.edition).order('rang')).catch(function () { return []; })
  ]).then(function (r) {
    if (!$('fete-main')) return;
    var R = r[0] || {}, lots = r[1] || [], P = R.participation, T = R.tickets || [];
    if (P && P.jeton && P.jeton !== jeton) localStorageSet('cloca-fete-' + f.edition, P.jeton); // compte connecté sur un autre appareil
    if (P && !P.annule) localStorageSet('cloca-fete-ok-' + f.edition, '1'); else localStorageSet('cloca-fete-ok-' + f.edition, '');
    if (R.familles && $('fete-nb')) $('fete-nb').textContent = feteAdultes(f) ? '🥂 ' + R.familles + ' adhérent' + (R.familles > 1 ? 's ont déjà confirmé leur venue' : ' a déjà confirmé sa venue') : '🎄 ' + R.familles + ' famille' + (R.familles > 1 ? 's ont déjà confirmé leur venue' : ' a déjà confirmé sa venue');
    var h = '';
    if (!passe) h += blocPresence(f, P);
    if (!feteAdultes(f)) h += blocInviter(f);
    if (f.tombola_ouverte || lots.length || T.length || affichesA(f, 'tombola').length) h += blocTombola(f, lots, T, P, passe);
    var autres = affichesA(f, 'autre');
    if (autres.length) h += '<section class="card stack" style="gap:10px"><b style="font-size:18px">Les affiches</b><div class="aff-grille">' + autres.map(function (a) {
      return '<div class="stack" style="gap:6px"><button class="fete-affiche" data-affzoom="' + esc(feteImg(a.url)) + '" data-afftitre="' + esc(a.titre || 'Affiche') + '" aria-label="Agrandir : ' + esc(a.titre || 'affiche') + '"><img src="' + esc(feteImg(a.url)) + '" alt="' + esc(a.titre || 'Affiche') + '" loading="lazy"></button>' + (a.titre ? '<span class="small" style="font-weight:600">' + esc(a.titre) + '</span>' : '') + lienTelechargement(a.url, a.titre) + '</div>';
    }).join('') + '</div></section>';
    $('fete-main').innerHTML = h;
    lierFete(f, P, T);
  });
}

// Une page réglée « Adhérents adultes » (ex. Apéro de Noël) parle aux adultes, pas aux familles
function feteAdultes(f) { return !!f && f.public_cible === 'adultes'; }
function blocPresence(f, P) {
  var adu = feteAdultes(f);
  if (P && !P.annule && !S.feteEdit) {
    return '<section class="card stack fete-ok" style="gap:10px"><b style="font-size:18px">C\'est noté, à bientôt ! 🎉</b>' +
      '<span class="small"><b>' + esc(P.nom) + '</b>' + (adu ? (P.avec_invites ? ' · avec un ou des invités' : '') : ' · ' + (P.groupe === 'plus5' ? '5 personnes ou plus' : 'moins de 5 personnes') + (P.avec_invites ? ' · avec des invités' : '')) + '</span>' +
      (P.photos ? '<span class="small">📸 Le lien des photos sera envoyé à ' + esc(P.email_photos) + '</span>' : '') +
      '<div class="grid2"><button class="btn line" id="fete-modif">Modifier</button><button class="btn line" id="fete-annul">On ne vient plus</button></div></section>';
  }
  if (!f.inscription_ouverte) return '<section class="card empty">Les confirmations sont fermées. Tu peux quand même venir : tout le monde est le bienvenu !</section>';
  var F = S.feteForm = S.feteForm || (P ? { nom: P.nom, contact: P.contact || '', groupe: P.groupe, invites: P.avec_invites, photos: P.photos, email: P.email_photos || '' } :
    { nom: adu ? (S.user && S.pers.length ? nomAffiche() : '') : nomFamilleDefaut(), contact: '', groupe: adu ? 'moins5' : '', invites: false, photos: false, email: S.user ? S.user.email : '' });
  if (adu) return '<section class="card stack" style="gap:14px" id="fete-form"><div class="stack" style="gap:4px"><b style="font-size:18px">Tu viens ?</b>' +
    '<span class="mut small">Ça nous aide à prévoir l\'apéro et les jeux.</span></div>' +
    '<label class="f">Ton nom<input class="f" id="ff-nom" maxlength="80" placeholder="Ex. Julie Martin" value="' + esc(F.nom) + '" autocomplete="name"></label>' +
    '<label class="check"><input type="checkbox" id="ff-inv"' + (F.invites ? ' checked' : '') + '><span><b>Je viens avec quelqu\'un</b><br><span class="mut">Conjoint, ami… même s\'il n\'est pas au club.</span></span></label>' +
    (S.user ? '' : '<label class="f">Téléphone ou mail <span class="mut" style="font-weight:400">(facultatif, pour te prévenir en cas de changement)</span><input class="f" id="ff-contact" maxlength="120" value="' + esc(F.contact) + '"></label>') +
    '<label class="check"><input type="checkbox" id="ff-photos"' + (F.photos ? ' checked' : '') + '><span><b>Je veux recevoir le lien des photos</b><br><span class="mut">Le club t\'envoie le lien de l\'album après la soirée.</span></span></label>' +
    '<label class="f" id="ff-mail-l"' + (F.photos ? '' : ' hidden') + '>Mail pour les photos<input class="f" id="ff-mail" type="email" maxlength="120" value="' + esc(F.email) + '" autocomplete="email"></label>' +
    '<button class="btn" id="ff-ok">Oui, je viens ! 🥂</button>' + (P ? '<button class="btn ghost" id="ff-stop">Annuler la modification</button>' : '') + '</section>';
  return '<section class="card stack" style="gap:14px" id="fete-form"><div class="stack" style="gap:4px"><b style="font-size:18px">Tu viens ?</b>' +
    '<span class="mut small">Ça nous aide à prévoir les jeux, l\'animation et le goûter. Pas besoin du nombre exact, une idée suffit.</span></div>' +
    '<label class="f">Nom de la famille<input class="f" id="ff-nom" maxlength="80" placeholder="Ex. Famille Martin" value="' + esc(F.nom) + '" autocomplete="family-name"></label>' +
    '<div class="stack" style="gap:8px"><span style="font-size:13px;font-weight:600">Vous serez combien, à peu près ?</span>' +
    '<button class="pick' + (F.groupe === 'moins5' ? ' on' : '') + '" data-fg="moins5">👨‍👩‍👧 Moins de 5 personnes</button>' +
    '<button class="pick' + (F.groupe === 'plus5' ? ' on' : '') + '" data-fg="plus5">👨‍👩‍👧‍👦👫 5 personnes ou plus</button></div>' +
    '<label class="check"><input type="checkbox" id="ff-inv"' + (F.invites ? ' checked' : '') + '><span><b>On vient avec des invités</b><br><span class="mut">Un copain, un cousin, des amis : tout le monde est le bienvenu, même s\'il n\'est pas au club !</span></span></label>' +
    (S.user ? '' : '<label class="f">Téléphone ou mail <span class="mut" style="font-weight:400">(facultatif, pour te prévenir en cas de changement)</span><input class="f" id="ff-contact" maxlength="120" value="' + esc(F.contact) + '"></label>') +
    '<label class="check"><input type="checkbox" id="ff-photos"' + (F.photos ? ' checked' : '') + '><span><b>Je veux recevoir le lien des photos</b><br><span class="mut">Le club t\'envoie le lien de l\'album après la fête.</span></span></label>' +
    '<label class="f" id="ff-mail-l"' + (F.photos ? '' : ' hidden') + '>Mail pour les photos<input class="f" id="ff-mail" type="email" maxlength="120" value="' + esc(F.email) + '" autocomplete="email"></label>' +
    '<button class="btn" id="ff-ok">Oui, on vient ! 🎄</button>' + (P ? '<button class="btn ghost" id="ff-stop">Annuler la modification</button>' : '') + '</section>';
}

function flyerFete(f) { var a = affichesA(f, 'flyer')[0] || affichesA(f, 'haut')[0]; return a ? feteImg(a.url) : feteImg(f.flyer_url || f.affiche_url); }
function blocInviter(f) {
  var img = flyerFete(f);
  return '<section class="card stack" style="gap:10px"><b style="font-size:18px">Invite tes amis 💌</b>' +
    '<span class="mut small">Envoie l\'invitation à tes copains, ta famille, tes voisins : ils reçoivent l\'image avec toutes les infos, sans passer par l\'appli.</span>' +
    '<button class="btn navy" id="fete-share">' + ic('people', 20, '#fff') + 'Envoyer l\'invitation</button>' +
    '<div class="grid2">' + (img ? '<a class="btn ghost" href="' + esc(img) + '" download="Invitation-' + esc(f.edition) + '.jpg">' + ic('dl', 18) + 'Le flyer</a>' : '') +
    '<button class="btn ghost" id="fete-copy">Copier le message</button></div><span class="mut xs">Tes invités n\'ont rien à faire : coche simplement « On vient avec des invités » dans ta réponse.</span></section>';
}

// règlement en ligne des tickets : seulement le paiement ; tickets papier et tirage au club (demande de Dorian, 08/12)
function ticketsEnLigne(f) { return !!(S.user && f.paiement_en_ligne && !f.tirage_publie && new Date(f.debut) > new Date()); }
function blocTombola(f, lots, T, P, passe) {
  var enLigne = ticketsEnLigne(f);
  var h = '<section class="card stack" style="gap:12px" id="fete-tombola"><div class="stack" style="gap:4px"><b style="font-size:18px">🎟️ Tombola</b>' +
    '<span class="small">' + formulesT(f).map(function (x) { return '<b style="white-space:nowrap">' + (x.nb === 1 ? euros(x.prix) + ' le ticket' : x.nb + ' tickets = ' + euros(x.prix)) + '</b>'; }).join(' · ') + '</span>' +
    '<span class="mut small">Tirage pendant la fête. 100 % tennis !</span></div>';
  affichesA(f, 'tombola').forEach(function (a) { h += blocAffiche(a.url, a.titre || 'Affiche tombola', a.titre || 'Affiche de la tombola'); });
  h += '<div class="stack" style="gap:6px"><span class="eyebrow">Les lots</span>' + (lots.length ? lots.map(function (l, i) {
    var gagne = f.tirage_publie && l.gagnant_nom;
    return '<div class="lot">' + (l.photo_url ? '<button class="lot-ph" data-lotimg="' + esc(l.photo_url) + '" aria-label="Voir la photo du lot"><img src="' + esc(l.photo_url) + '" alt=""></button>' : '<span class="lot-n">' + (i + 1) + '</span>') + '<div class="stack" style="flex:1;min-width:0"><b>' + esc(l.nom) + '</b>' + (l.detail ? '<span class="mut small">' + esc(l.detail) + '</span>' : '') +
      (gagne ? '<span class="small" style="color:var(--ok);font-weight:700">🎉 Gagnant : ' + esc(l.gagnant_nom) + '</span>' : '') + '</div></div>';
  }).join('') : '<span class="mut small">Les lots seront dévoilés très bientôt 🎁</span>') + '</div>';
  if (T.length) {
    h += '<div class="stack" style="gap:6px"><span class="eyebrow">Mes tickets</span>' + T.map(function (t) {
      var paye = t.statut === 'paye';
      return '<div class="lot" style="align-items:flex-start"><span class="lot-n" style="background:' + (paye ? 'var(--ok)' : 'var(--ac)') + '">' + t.nb + '</span><div class="stack" style="flex:1;min-width:0"><b>' + t.nb + ' ticket' + (t.nb > 1 ? 's' : '') + ' · ' + euros(t.montant) + '</b>' + (t.offerts ? '<span class="small" style="color:var(--ok)">dont ' + t.offerts + ' offert' + (t.offerts > 1 ? 's' : '') + ' 🎁</span>' : '') +
        (paye ? '<span class="small" style="color:var(--ok)">Payé ✅ · ' + (t.en_ligne && !t.remis ? 'tes tickets papier sont à récupérer au club house ou le jour de la fête' : 'tes tickets papier t\'ont été remis') + '</span>' : '<span class="small" style="color:var(--ac)">Réservé · à régler ' + (enLigne ? 'en ligne, ' : '') + 'au club house ou le jour de la fête</span>' + (enLigne && +t.montant > 0 ? '<button class="btn sm" data-tkpay="' + t.id + '" style="margin-top:6px;align-self:flex-start">Payer en ligne (' + euros(t.montant) + ')</button>' : '')) + '</div>' +
        (!paye ? '<button class="chip" data-tkx="' + t.id + '">Annuler</button>' : '') + '</div>';
    }).join('') + '</div>';
  }
  if (panierOuvert() && enLigne && T.some(function (t) { return t.statut === 'reserve'; })) h += '<a class="btn line" href="#/panier">Voir mes tickets dans mon panier</a>';
  if (f.tombola_ouverte && !passe) {
    var n = S.feteNb || 1;
    h += '<div class="stack" style="gap:10px;border-top:1px solid var(--line);padding-top:12px"><b>Réserver des tickets</b>' +
      '<div class="stepper"><button class="btn ghost" id="tk-moins" aria-label="Un ticket de moins">−</button><div class="stack" style="align-items:center;flex:1"><b class="disp" style="font-size:30px;line-height:1" id="tk-n">' + n + '</b><span class="mut small" id="tk-p">' + euros(prixTickets(f, n)) + '</span></div><button class="btn ghost" id="tk-plus" aria-label="Un ticket de plus">+</button></div>' +
      '<div id="tk-astuce">' + astuceTickets(f, n) + '</div>' +
      '<div class="chips" style="flex-wrap:wrap">' + formulesT(f).map(function (x) { return x.nb; }).map(function (x) { return '<button class="chip" data-tkn="' + x + '">' + x + ' ticket' + (x > 1 ? 's' : '') + ' · ' + euros(prixTickets(f, x)) + '</button>'; }).join('') + '</div>' +
      '<label class="f">Au nom de<input class="f" id="tk-nom" maxlength="80" value="' + esc((P && P.nom) || nomFamilleDefaut()) + '"></label>' +
      (S.user ? '' : '<label class="f">Téléphone <span class="mut" style="font-weight:400">(facultatif)</span><input class="f" id="tk-contact" maxlength="120" value="' + esc((P && P.contact) || '') + '"></label>') +
      (enLigne ? '<div class="stack" style="gap:6px"><b class="small">Tu paies comment ?</b><label class="check"><input type="radio" name="tk-pm" value="en_ligne" checked><span class="small"><b>En ligne, maintenant</b><span class="mut xs" style="display:block">Page sécurisée HelloAsso</span></span></label><label class="check"><input type="radio" name="tk-pm" value="club"><span class="small"><b>Au club house ou le jour de la fête</b></span></label></div>' : '') +
      '<button class="btn" id="tk-ok">Réserver mes tickets</button>' +
      '<span class="mut xs">' + (enLigne ? 'Payés en ligne, tes tickets papier sont à récupérer au club house ou le jour de la fête. Payés sur place, on te les remet tout de suite. Ton nom est noté sur chaque talon pour le tirage.' : 'Paiement au club house ou le jour de la fête : on te remet alors tes tickets papier, avec ton nom noté sur chaque talon pour le tirage.') + '</span></div>';
  }
  return h + '</section>';
}

// Coup de pouce : « Pour le même prix, prends-en 7 » (bouton qui passe directement au bon nombre)
function astuceTickets(f, n) {
  var m = mieuxTickets(f, n); if (!m) return '';
  return '<button class="tk-astuce" data-tkn="' + m + '">💡 Pour le même prix (' + euros(prixTickets(f, n)) + '), prends-en <b>' + m + '</b> : ' + (m - n) + ' ticket' + (m - n > 1 ? 's' : '') + ' offert' + (m - n > 1 ? 's' : '') + ' !</button>';
}
function erreurFete(e) {
  var m = String((e && e.message) || '');
  if (/nom manquant/.test(m)) return 'Indique le nom de la famille';
  if (/mail manquant/.test(m)) return 'Indique un mail pour recevoir les photos';
  if (/fermée|fermées/.test(m)) return 'Les réservations sont fermées';
  if (/trop de réservations/.test(m)) return 'Règle d\'abord tes tickets déjà réservés';
  return 'Envoi impossible, réessaie dans un instant';
}

function lierFete(f, P, T) {
  var jeton = feteJeton(f.edition), re = function () { chargerFete(f, false); };
  var F = S.feteForm;
  if ($('fete-modif')) $('fete-modif').onclick = function () { S.feteEdit = true; S.feteForm = null; re(); };
  if ($('fete-annul')) $('fete-annul').onclick = function () {
    if (!confirm('Tu ne viens plus à la fête ?')) return;
    q(sb.rpc('fete_annuler', { p_edition: f.edition, p_jeton: jeton })).then(function () { localStorageSet('cloca-fete-ok-' + f.edition, ''); toast('C\'est noté, dommage !'); re(); }).catch(function () { toast('Action impossible'); });
  };
  if ($('ff-stop')) $('ff-stop').onclick = function () { S.feteEdit = false; S.feteForm = null; re(); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-fg]'), function (b) {
    b.onclick = function () { F.groupe = b.dataset.fg; Array.prototype.forEach.call(document.querySelectorAll('[data-fg]'), function (x) { x.classList.toggle('on', x === b); }); };
  });
  if ($('ff-photos')) $('ff-photos').onchange = function () { $('ff-mail-l').hidden = !this.checked; };
  if ($('ff-ok')) $('ff-ok').onclick = function () {
    F.nom = $('ff-nom').value.trim(); F.invites = $('ff-inv').checked; F.photos = $('ff-photos').checked; F.email = $('ff-mail').value.trim();
    if ($('ff-contact')) F.contact = $('ff-contact').value.trim();
    if (!F.nom) { toast('Indique le nom de la famille'); $('ff-nom').focus(); return; }
    if (!F.groupe && feteAdultes(f)) F.groupe = 'moins5';
    if (!F.groupe) { toast('Choisis : moins de 5 ou 5 personnes et plus'); return; }
    if (F.photos && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(F.email)) { toast('Indique un mail valide pour les photos'); $('ff-mail').focus(); return; }
    var b = this; b.disabled = true;
    q(sb.rpc('fete_repondre', { p_edition: f.edition, p_nom: F.nom, p_contact: F.contact || null, p_groupe: F.groupe, p_invites: F.invites, p_photos: F.photos, p_email: F.photos ? F.email : null, p_jeton: jeton })).then(function (r) {
      if (r && r.jeton && r.jeton !== jeton) localStorageSet('cloca-fete-' + f.edition, r.jeton);
      if (r && r.nouveau) sb.functions.invoke('fete-notifier', { body: { type: 'presence', id: r.id } }).catch(function () { });
      localStorageSet('cloca-fete-ok-' + f.edition, '1');
      S.feteEdit = false; S.feteForm = null;
      toast(r && r.nouveau ? 'Merci, ta venue est confirmée 🎄' : 'Réponse mise à jour');
      re();
    }).catch(function (e) { b.disabled = false; toast(erreurFete(e)); });
  };
  // Invitation : partage natif (avec l'image si possible), sinon WhatsApp
  var lien = feteLien(f), d = new Date(f.debut);
  var texte = '🎄 ' + f.titre + ' du club CLOCA Tennis ! ' + fmtJour(d) + ', ' + fmtH(d) + (f.fin ? '-' + fmtH(new Date(f.fin)) : '') + ' au club CLOCA Tennis à Achères. Gratuit (hors goûter), pour les enfants et leurs familles. Viens avec nous ! 🎾';
  if ($('fete-share')) $('fete-share').onclick = function () {
    var img = flyerFete(f);
    var simple = function () {
      if (navigator.share) return navigator.share({ title: f.titre, text: texte }).catch(function () { });
      window.open('https://wa.me/?text=' + encodeURIComponent(texte), '_blank', 'noopener');
    };
    if (!img || !navigator.canShare || !window.fetch || !window.File) return simple();
    fetch(img).then(function (r) { return r.blob(); }).then(function (bl) {
      var fi = new File([bl], 'Invitation-' + f.edition + '.jpg', { type: bl.type || 'image/jpeg' });
      if (navigator.canShare({ files: [fi] })) return navigator.share({ files: [fi], title: f.titre, text: texte });
      return simple();
    }).catch(function (e) { if (!e || e.name !== 'AbortError') simple(); });
  };
  if ($('fete-copy')) $('fete-copy').onclick = function () {
    var ok = function () { toast('Message copié : colle-le dans WhatsApp ou un SMS'); };
    if (navigator.clipboard) navigator.clipboard.writeText(texte).then(ok).catch(function () { prompt('Copie ce message :', texte); });
    else prompt('Copie ce message :', texte);
  };
  Array.prototype.forEach.call(document.querySelectorAll('[data-lotimg]'), function (x) { x.onclick = function () { modale('<img src="' + esc(x.dataset.lotimg) + '" alt="Photo du lot" style="width:100%;border-radius:12px;display:block">'); }; });
  // Tombola
  var n = S.feteNb || 1, lierTkn = function () { Array.prototype.forEach.call(document.querySelectorAll('[data-tkn]'), function (b) { b.onclick = function () { n = +b.dataset.tkn; maj(); }; }); };
  var maj = function () { if ($('tk-n')) { $('tk-n').textContent = n; $('tk-p').textContent = euros(prixTickets(f, n)); $('tk-astuce').innerHTML = astuceTickets(f, n); lierTkn(); } S.feteNb = n; };
  if ($('tk-moins')) $('tk-moins').onclick = function () { n = Math.max(1, n - 1); maj(); };
  if ($('tk-plus')) $('tk-plus').onclick = function () { n = Math.min(30, n + 1); maj(); };
  lierTkn();
  if ($('tk-ok')) $('tk-ok').onclick = function () {
    var nom = $('tk-nom').value.trim(), b = this, pm = document.querySelector('input[name="tk-pm"]:checked'), choix = pm ? pm.value : 'club';
    if (!nom) { toast('Indique un nom'); $('tk-nom').focus(); return; }
    var m = mieuxTickets(f, n);
    if (m && confirm('Pour le même prix (' + euros(prixTickets(f, n)) + '), tu peux avoir ' + m + ' tickets au lieu de ' + n + '.\nPasser à ' + m + ' tickets ?')) { n = m; maj(); }
    if (!confirm('Réserver ' + n + ' ticket' + (n > 1 ? 's' : '') + ' pour ' + euros(prixTickets(f, n)) + ' ?' + (choix === 'en_ligne' ? '\nTu paies juste après, en ligne.' : '\nÀ régler au club house ou le jour de la fête.'))) return;
    b.disabled = true;
    q(sb.rpc('tombola_reserver', { p_edition: f.edition, p_nom: nom, p_contact: $('tk-contact') ? $('tk-contact').value.trim() || null : null, p_nb: n, p_jeton: jeton })).then(function (r) {
      sb.functions.invoke('fete-notifier', { body: { type: 'tombola', id: r.id } }).catch(function () { });
      S.feteNb = 1; toast('Tickets réservés 🎟️'); re(); if (Pan) Pan.rafraichir(true); if (choix === 'en_ligne' && +r.montant > 0) payerEnLigne(r.montant, { tombola_id: r.id, jeton: jeton }, re);
    }).catch(function (e) { b.disabled = false; toast(erreurFete(e)); });
  };
  Array.prototype.forEach.call(document.querySelectorAll('[data-tkx]'), function (b) {
    b.onclick = function () {
      if (!confirm('Annuler cette réservation ?')) return;
      q(sb.rpc('tombola_annuler', { p_id: b.dataset.tkx, p_jeton: jeton })).then(function () { toast('Réservation annulée'); re(); if (Pan) Pan.rafraichir(true); }).catch(function (e) { toast(/paiement en ligne/.test(String(e && e.message)) ? 'Paiement en ligne en cours : réessaie dans 15 minutes' : 'Action impossible'); });
    };
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-tkpay]'), function (b) {
    b.onclick = function () { var t = (T || []).filter(function (x) { return x.id === b.dataset.tkpay; })[0]; if (t) payerEnLigne(t.montant, { tombola_id: t.id, jeton: jeton }, re); };
  });
  // paiement lancé mais pas encore confirmé : on revérifie une fois
  (T || []).filter(function (t) { return t.a_verifier && !lierFete.verifie[t.id]; }).forEach(function (t) {
    lierFete.verifie[t.id] = 1;
    sb.functions.invoke('helloasso', { body: { action: 'verifier', tombola_id: t.id, jeton: jeton } }).then(function (r) { if (r.data && r.data.paye) { toast('Paiement reçu, merci !'); re(); } }).catch(function () { });
  });
}

lierFete.verifie = {};

// ---------- Questionnaires (créés par la direction, remplis par la famille pour l'enfant concerné) ----------
function chargerQuestionnaires() {
  if (!S.user || !S.pers.length || S.apercu) return Promise.resolve(S.qst = []);
  return q(sb.rpc('mes_questionnaires')).then(function (r) { S.qst = r || []; }).catch(function () { S.qst = []; });
}
function carteQuestionnairesAccueil() {
  var aFaire = (S.qst || []).filter(function (x) { return !x.repondu; });
  if (!aFaire.length) return '';
  var ids = aFaire.map(function (x) { return x.questionnaire_id; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
  var qui = aFaire.map(function (x) { var p = S.pers.filter(function (y) { return y.id === x.personne_id; })[0]; return p ? p.prenom : null; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
  return '<a class="card stack" href="#/questionnaire/' + ids[0] + '" style="gap:4px;text-decoration:none;color:inherit;border-left:4px solid var(--ac)"><span class="eyebrow">' + (ids.length > 1 ? ids.length + ' questionnaires à remplir' : 'Questionnaire à remplir') + '</span><b id="qst-acc-t">Réponds en 1 minute</b>' + (qui.length ? '<span class="mut small">Pour ' + esc(qui.join(', ')) + '</span>' : '') + '</a>';
}
function pageQuestionnaire(id, pour) {
  var h = '<div class="pagehead">' + backLink('#/accueil', 'Accueil') + '<h1 id="qa-t">Questionnaire</h1></div><main><div id="qa"><section class="card"><div class="skel"></div></section></div></main>';
  setTimeout(function () { chargerQuestionnaire(id, pour, true); });
  return h;
}
function chargerQuestionnaire(id, choix, frais) {
  if (!S.user) { $('qa').innerHTML = '<section class="card stack"><b>Connecte-toi pour répondre</b><a class="btn" href="#/profil">Me connecter</a></section>'; return; }
  // Ouverture depuis une notification ou un lien : la liste des questionnaires de la famille est rechargée en même temps
  // que le questionnaire (l'appli a pu rester ouverte depuis avant sa création). Tout part en parallèle : pas d'attente en plus.
  var ids = (S.pers || []).map(function (p) { return p.id; });
  Promise.all([q(sb.from('questionnaires').select('*').eq('id', id).maybeSingle()), q(sb.from('questionnaire_questions').select('*').eq('questionnaire_id', id).order('ordre')),
    ids.length ? q(sb.from('questionnaire_reponses').select('*').eq('questionnaire_id', id).in('personne_id', ids)) : Promise.resolve([]),
    frais ? chargerQuestionnaires() : Promise.resolve()]).then(function (r) {
    var Q = r[0], QQ = r[1] || [], miens = (S.qst || []).filter(function (x) { return x.questionnaire_id === id; });
    var REP = (r[2] || []).filter(function (y) { return miens.some(function (x) { return x.personne_id === y.personne_id; }); });
    if (!$('qa')) return; // la personne a quitté la page entre-temps
    if (!Q || !miens.length) {
      var ferme = Q && (!Q.ouvert || (Q.date_limite && Q.date_limite < isoJour(new Date())));
      if (Q) $('qa-t').textContent = Q.titre;
      $('qa').innerHTML = ferme || !Q
        ? '<section class="card empty">Ce questionnaire est fermé.</section>'
        : '<section class="card stack" style="gap:10px"><b>Ce questionnaire ne concerne personne sur ce compte</b><span class="small mut">Tu es connecté avec ' + esc(S.user.email || 'ce compte') + '. Il est peut-être destiné à un enfant rattaché à un autre compte de la famille : connecte-toi avec ce compte, ou écris au club.</span><a class="btn ghost" href="#/accueil">Retour à l\'accueil</a></section>';
      return;
    }
    $('qa-t').textContent = Q.titre;
    var pid = choix && miens.some(function (x) { return x.personne_id === choix; }) ? choix : (miens.filter(function (x) { return !REP.some(function (y) { return y.personne_id === x.personne_id; }); })[0] || miens[0]).personne_id;
    var rep = REP.filter(function (y) { return y.personne_id === pid; })[0], V = rep ? rep.reponses || {} : {};
    var lecture = rep && !Q.modifiable;
    var nomP = function (x) { var p = S.pers.filter(function (y) { return y.id === x; })[0]; return p ? p.prenom : ''; };
    var champ = function (qu) {
      var v = V[qu.id], n = 'qa-' + qu.id, dis = lecture ? ' disabled' : '';
      var titre = esc(qu.libelle) + (qu.obligatoire ? ' <span style="color:var(--ac)">*</span>' : '');
      if (qu.type === 'oui_non' || qu.type === 'choix' || qu.type === 'taille' || qu.type === 'multi') {
        var opts = qu.type === 'oui_non' ? ['Oui', 'Non'] : (qu.options || []);
        var sel = qu.type === 'oui_non' ? (v === true ? ['Oui'] : v === false ? ['Non'] : []) : Array.isArray(v) ? v : v ? [v] : [];
        var multi = qu.type === 'multi';
        return '<div class="stack" style="gap:8px" data-q="' + qu.id + '"><b class="small">' + titre + '</b>' + (multi ? '<span class="mut xs">Plusieurs réponses possibles</span>' : '') + '<div style="display:flex;flex-wrap:wrap;gap:8px">' + opts.map(function (o) {
          var on = sel.indexOf(o) >= 0;
          return '<label class="chip' + (on ? ' on' : '') + '" style="display:inline-flex;align-items:center;cursor:pointer"><input type="' + (multi ? 'checkbox' : 'radio') + '" name="' + n + '" value="' + esc(o) + '"' + (on ? ' checked' : '') + dis + ' style="display:none">' + esc(o) + '</label>';
        }).join('') + '</div></div>';
      }
      if (qu.type === 'texte_long') return '<label class="f" data-q="' + qu.id + '"><span>' + titre + '</span><textarea class="f" name="' + n + '" rows="3" maxlength="2000"' + dis + '>' + esc(v || '') + '</textarea></label>';
      var t = qu.type === 'nombre' ? 'number' : qu.type === 'date' ? 'date' : 'text';
      return '<label class="f" data-q="' + qu.id + '"><span>' + titre + '</span><input class="f" type="' + t + '" name="' + n + '" maxlength="300" value="' + esc(v == null ? '' : v) + '"' + dis + '></label>';
    };
    $('qa').innerHTML = (miens.length > 1 ? '<div class="chips" style="margin-bottom:12px">' + miens.map(function (x) { var fait = REP.some(function (y) { return y.personne_id === x.personne_id; }); return '<button class="chip' + (x.personne_id === pid ? ' on' : '') + '" data-qap="' + x.personne_id + '">' + esc(nomP(x.personne_id)) + (fait ? ' ✓' : '') + '</button>'; }).join('') + '</div>' : '') +
      '<section class="card stack" style="gap:16px">' + (Q.intro ? '<p class="small" style="margin:0;white-space:pre-line">' + esc(Q.intro) + '</p>' : '') +
      '<span class="eyebrow">Pour ' + esc(nomP(pid)) + (Q.date_limite ? ' · avant le ' + esc(new Date(Q.date_limite + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })) : '') + '</span>' +
      (rep ? '<div class="small" style="color:var(--ok, #2e7d32)">✓ Réponse envoyée le ' + esc(new Date(rep.maj_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })) + (Q.modifiable ? '. Tu peux la modifier.' : '.') + '</div>' : '') +
      QQ.map(champ).join('') +
      (lecture ? '' : '<button class="btn" id="qa-ok">' + (rep ? 'Mettre à jour ma réponse' : 'Envoyer ma réponse') + '</button>') + '</section>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-qap]'), function (b) { b.onclick = function () { chargerQuestionnaire(id, b.dataset.qap); }; });
    Array.prototype.forEach.call(document.querySelectorAll('#qa label.chip input'), function (i) {
      i.onchange = function () { Array.prototype.forEach.call(document.querySelectorAll('#qa input[name="' + i.name + '"]'), function (x) { x.parentNode.classList.toggle('on', x.checked); }); };
    });
    if (!$('qa-ok')) return;
    $('qa-ok').onclick = function () {
      var out = {}, manque = null;
      QQ.forEach(function (qu) {
        var n = 'qa-' + qu.id, v;
        if (['oui_non', 'choix', 'taille', 'multi'].indexOf(qu.type) >= 0) {
          var c = Array.prototype.map.call(document.querySelectorAll('#qa input[name="' + n + '"]:checked'), function (x) { return x.value; });
          v = qu.type === 'multi' ? c : qu.type === 'oui_non' ? (c[0] === 'Oui' ? true : c[0] === 'Non' ? false : null) : (c[0] || null);
        } else {
          var el = document.querySelector('#qa [name="' + n + '"]'); v = el ? el.value.trim() : '';
          if (qu.type === 'nombre' && v !== '') v = +v;
        }
        var vide = v == null || v === '' || (Array.isArray(v) && !v.length);
        if (vide && qu.obligatoire && !manque) manque = qu;
        if (!vide) out[qu.id] = v;
      });
      if (manque) { toast('Réponds à : ' + manque.libelle); var z = document.querySelector('[data-q="' + manque.id + '"]'); if (z) z.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      $('qa-ok').disabled = true;
      q(sb.from('questionnaire_reponses').upsert({ questionnaire_id: id, personne_id: pid, reponses: out }, { onConflict: 'questionnaire_id,personne_id' })).then(function () {
        (S.qst || []).forEach(function (x) { if (x.questionnaire_id === id && x.personne_id === pid) x.repondu = true; });
        var suivant = miens.filter(function (x) { return x.personne_id !== pid && !x.repondu; })[0];
        // Un autre membre de la famille doit encore répondre : on enchaîne ; sinon retour à l'accueil
        if (suivant) { toast('Merci, réponse enregistrée'); chargerQuestionnaire(id, suivant.personne_id); }
        else { toast('Merci, réponse enregistrée ✓'); location.hash = '#/accueil'; }
      }).catch(function (e) { $('qa-ok').disabled = false; toast(e && /row-level|policy/i.test(e.message || '') ? 'Ce questionnaire est fermé' : 'Envoi impossible pour le moment'); });
    };
  }).catch(function () { $('qa').innerHTML = '<section class="card empty">Impossible de charger le questionnaire.</section>'; });
}

// ---------- Routeur ----------
// ---------- Discussions : un fil par groupe (remplace les groupes WhatsApp) ----------
// Les droits (qui lit, qui écrit) sont appliqués par la base. Un fil « hors ligne » (réglé dans la gestion) n'apparaît dans l'appli pour personne, direction comprise.
var DISC = { id: null, msgs: [], canal: null, tout: false, luT: null };
var DISC_REP = {}; // conversation ouverte avec « Écrire à … » : le premier message rappelle à quel message du club on répond
// Liens vers les discussions externes des groupes (WhatsApp…), ajoutés par la direction ou les coachs (22/12/2026)
function chargerLiensGroupes() {
  if (!S.user || S.apercu) { S.liensGrp = []; return Promise.resolve(); }
  return q(sb.rpc('mes_liens_groupes')).then(function (l) { S.liensGrp = l || []; }).catch(function () { S.liensGrp = []; });
}
function carteLiensGroupes(l) {
  if (!l || !l.length) return '';
  return '<section class="card tight"><div class="eyebrow" style="padding:12px 0 4px">Groupes de discussion</div>' + l.map(function (x) {
    return '<button class="row" data-lien-grp="' + x.id + '" style="width:100%;background:none;border:0;font:inherit;color:inherit;text-align:left;cursor:pointer;gap:12px">' +
      '<span style="width:44px;height:44px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;background:var(--navy)">' + ic('chat', 20, '#fff') + '</span>' +
      '<span class="stack" style="flex:1;gap:2px;min-width:0"><b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.nom) + '</b><span class="small mut" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.groupe) + ' · ' + esc(LiensGroupe.service(x.adresse).nom) + (x.pour === 'encadrement' ? ' · coachs' : '') + '</span></span>' + ic('next', 18, 'var(--mut)') + '</button>';
  }).join('') + '</section>';
}
function lierLiensGroupes() {
  Array.prototype.forEach.call(document.querySelectorAll('[data-lien-grp]'), function (b) {
    b.onclick = function () {
      var x = (S.liensGrp || []).filter(function (y) { return y.id === b.dataset.lienGrp; })[0]; if (!x) return;
      var s = LiensGroupe.service(x.adresse);
      modale('<div class="stack" style="gap:12px"><h2 style="margin:0;font-size:20px;padding-right:30px">' + esc(x.nom) + '</h2>' +
        '<span class="small">Tu quittes l\'appli du club pour ouvrir <b>' + esc(s.nom) + '</b>.</span>' +
        (s.numeros ? '<div class="card small" style="background:var(--soft);border-color:var(--soft)">Dans un groupe ' + esc(s.nom) + ', ton numéro de téléphone est visible des autres membres.</div>' : '') +
        '<a class="btn" id="lg-go" href="' + esc(x.adresse) + '" target="_blank" rel="noopener noreferrer">Ouvrir ' + esc(s.nom) + '</a><button class="btn line" id="lg-x">Annuler</button></div>', function () {
        $('lg-x').onclick = fermerModale;
        $('lg-go').onclick = function () { setTimeout(fermerModale, 50); };
      });
    };
  });
}
function chargerDiscussions() {
  S.discs = []; S.discsHors = [];
  if (!S.user || S.apercu) return Promise.resolve();
  // Fils archivés masqués (double interne, anciens fils…) ; une conversation privée bloquée reste visible de ses deux membres
  return q(sb.rpc('mes_discussions')).then(function (l) { l = l || []; S.discs = l.filter(function (d) { return d.type === 'prive' || (!d.archive && d.ouvert); }); S.discsHors = l.filter(function (d) { return d.type !== 'prive' && !d.archive && !d.ouvert; }); }).catch(function () { S.discs = []; });
}
function discNonLus() { return (S.discs || []).reduce(function (s, d) { return s + (d.muet ? 0 : d.non_lus || 0); }, 0); }
function discCouleur(t) { var h = 0; String(t || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 360; }); return 'hsl(' + h + ',45%,42%)'; }
// Discussion éphémère : c'est le fil entier qui se ferme à la date choisie par la direction (archivé ou supprimé), pas les messages
function discFin(d, long) {
  var j = new Date(d.expire_le);
  return long ? j.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : j.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}
function discAvatar(d, taille) {
  if (d.expire_le) {
    var tt = taille || 44, b = Math.max(17, Math.round(tt * 0.46));
    return '<span style="position:relative;flex:none;display:inline-flex" title="Discussion éphémère">' + discAvatar(Object.assign({}, d, { expire_le: null }), tt) +
      '<span style="position:absolute;right:-3px;bottom:-3px;width:' + b + 'px;height:' + b + 'px;border-radius:50%;background:var(--bg);display:flex;align-items:center;justify-content:center">' + ic('eph', Math.round(b * 0.86), 'var(--tx)') + '</span></span>';
  }
  var t = taille || 44, txt = d.type === 'annonce' ? '📣' : esc(String(d.nom).replace(/^[^A-Za-zÀ-ÿ0-9]+/, '').charAt(0).toUpperCase());
  return '<span style="width:' + t + 'px;height:' + t + 'px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:' + Math.round(t * 0.42) + 'px;color:#fff;background:' + (d.type === 'annonce' ? 'var(--ac)' : d.couleur || discCouleur(d.nom)) + '">' + txt + '</span>';
}
function discQuand(d) {
  var j = new Date(d), n = new Date();
  if (isoJour(j) === isoJour(n)) return fmtH(j);
  var hier = new Date(); hier.setDate(hier.getDate() - 1);
  if (isoJour(j) === isoJour(hier)) return 'Hier';
  return (n - j) < 6 * 864e5 ? j.toLocaleDateString('fr-FR', { weekday: 'short' }) : fmtCourt(j);
}
function discTexte(t) {
  return esc(t).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g, '<a href="$1" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">$1</a>');
}
function tuileDiscussions() {
  var l = S.discs || [];
  if (!l.length) return '';
  var n = discNonLus(), test = l.every(function (d) { return !d.ouvert; });
  return '<a class="tile tile-top" href="#/discussions" aria-label="Discussions' + (n ? ', ' + n + ' message' + (n > 1 ? 's' : '') + ' non lu' + (n > 1 ? 's' : '') : '') + '"><span style="display:flex;align-items:center;gap:8px">' + ic('chat', 18) + '<span class="xs mut" style="text-transform:uppercase;letter-spacing:.6px;font-weight:600">Discussions' + (test ? ' · test' : '') + '</span></span>' +
    '<b style="font-size:19px">' + (n ? n + ' non lu' + (n > 1 ? 's' : '') : 'Mes groupes') + '</b><span class="mut small">' + l.length + ' fil' + (l.length > 1 ? 's' : '') + '</span>' +
    (n ? '<span class="bulle" aria-hidden="true">' + (n > 99 ? '99+' : n) + '</span>' : '') + '</a>';
}
function carteDiscussionsAccueil() {
  var l = S.discs || [];
  if (!l.length) return '';
  var n = discNonLus(), test = l.every(function (d) { return !d.ouvert; });
  return '<a class="card stack" href="#/discussions" style="gap:4px;text-decoration:none;color:inherit' + (n ? ';border-left:4px solid var(--ac)' : '') + '"><span class="eyebrow">Discussions' + (test ? ' · en test' : '') + '</span>' +
    '<b>' + (n ? n + ' nouveau' + (n > 1 ? 'x' : '') + ' message' + (n > 1 ? 's' : '') : 'Tes groupes du club') + '</b>' +
    '<span class="mut small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(l.slice(0, 3).map(function (d) { return d.nom; }).join(' · ')) + (l.length > 3 ? '…' : '') + '</span></a>';
}
// Liste des fils regroupés par catégorie (dossiers repliables). Une catégorie avec un seul fil s'affiche directement.
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
var DISC_OUV = (function () { try { return JSON.parse(localStorage.getItem('disc_ouverts') || '{}'); } catch (e) { return {}; } })();
function discLigne(d, dansDossier) {
  var n = d.muet ? 0 : d.non_lus, nom = d.nom;
  // Dans le dossier « Double interne », « Double interne · Dames poule 1 » devient « Dames poule 1 »
  if (dansDossier && d.categorie && nom.indexOf(d.categorie + ' · ') === 0) nom = nom.slice(d.categorie.length + 3);
  return '<a class="row" href="#/discussion/' + d.id + '" style="text-decoration:none;color:inherit;gap:12px' + (dansDossier ? ';padding-left:14px' : '') + '">' + discAvatar(Object.assign({}, d, { nom: nom }), dansDossier ? 36 : 44) +
    '<span class="stack" style="flex:1;gap:2px;min-width:0"><span style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(nom) + '</b>' +
    '<span class="xs" style="flex:none;color:' + (n ? 'var(--ac)' : 'var(--mut)') + '">' + (d.dernier_le ? esc(discQuand(d.dernier_le)) : '') + '</span></span>' +
    '<span style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="small mut" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;' + (n ? 'font-weight:600;color:var(--tx)' : '') + '">' +
    (d.dernier_texte ? esc(d.dernier_auteur + ' : ' + d.dernier_texte) : (d.description ? esc(d.description) : 'Pas encore de message')) + '</span>' +
    '<span style="display:flex;gap:6px;align-items:center;flex:none">' + (!d.ouvert ? '<span class="badge" style="background:var(--soft);color:var(--mut)">Test</span>' : '') + (d.muet ? ic('mute', 16, 'var(--mut)') : '') +
    (n ? '<span class="badge" style="background:var(--ac);color:#fff;min-width:22px;justify-content:center">' + (n > 99 ? '99+' : n) + '</span>' : '') + '</span></span></span></a>';
}
function discListeHtml() {
  var l = S.discs || [];
  if (!l.length) return '<section class="card empty">Aucune discussion pour le moment. Les groupes du club arriveront ici.</section>';
  var cats = [], par = {};
  l.forEach(function (d) { var c = d.categorie || 'Autres'; if (!par[c]) { par[c] = []; cats.push(c); } par[c].push(d); });
  var recherche = l.length > 10 ? '<input class="f" id="disc-q" type="search" placeholder="Chercher une discussion" aria-label="Chercher une discussion" style="margin-bottom:2px">' : '';
  return recherche + '<section class="card tight" id="disc-box">' + cats.map(function (c) {
    var fils = par[c];
    if (fils.length === 1) return discLigne(fils[0], false);
    var n = fils.reduce(function (s, d) { return s + (d.muet ? 0 : d.non_lus || 0); }, 0);
    var der = fils.filter(function (d) { return d.dernier_le; }).sort(function (a, b) { return a.dernier_le < b.dernier_le ? 1 : -1; })[0];
    var ouvert = !!DISC_OUV[c];
    return '<div class="dossier" data-cat="' + esc(c) + '"><button class="row dos-tete" data-dos="' + esc(c) + '" aria-expanded="' + ouvert + '" style="width:100%;background:none;border:0;font:inherit;color:inherit;text-align:left;cursor:pointer;gap:12px">' +
      discAvatar({ nom: c, couleur: fils[0].couleur, type: fils.every(function (d) { return d.type === 'annonce'; }) ? 'annonce' : 'groupe' }) +
      '<span class="stack" style="flex:1;gap:2px;min-width:0"><span style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(c) + '</b>' +
      '<span class="xs" style="flex:none;color:' + (n ? 'var(--ac)' : 'var(--mut)') + '">' + (der ? esc(discQuand(der.dernier_le)) : '') + '</span></span>' +
      '<span style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="small mut" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + fils.length + ' discussions' + (der ? ' · ' + esc(der.dernier_auteur + ' : ' + der.dernier_texte) : '') + '</span>' +
      '<span style="display:flex;gap:6px;align-items:center;flex:none">' + (n ? '<span class="badge" style="background:var(--ac);color:#fff;min-width:22px;justify-content:center">' + (n > 99 ? '99+' : n) + '</span>' : '') +
      '<span class="dos-fl" style="display:inline-flex;transition:transform .2s;transform:rotate(' + (ouvert ? 90 : 0) + 'deg)">' + ic('next', 18, 'var(--mut)') + '</span></span></span></span></button>' +
      '<div class="dos-fils"' + (ouvert ? '' : ' hidden') + ' style="border-left:3px solid var(--soft);margin-left:20px">' + fils.map(function (d) { return discLigne(d, true); }).join('') + '</div></div>';
  }).join('') + '</section>';
}
function lierListeDisc() {
  var box = $('disc-box'); if (!box) return;
  Array.prototype.forEach.call(box.querySelectorAll('[data-dos]'), function (b) {
    b.onclick = function () {
      var c = b.dataset.dos, ouv = !DISC_OUV[c];
      if (ouv) DISC_OUV[c] = 1; else delete DISC_OUV[c];
      try { localStorage.setItem('disc_ouverts', JSON.stringify(DISC_OUV)); } catch (e) { }
      b.setAttribute('aria-expanded', ouv); b.nextElementSibling.hidden = !ouv;
      b.querySelector('.dos-fl').style.transform = 'rotate(' + (ouv ? 90 : 0) + 'deg)';
    };
  });
  // Recherche : ouvre les dossiers et ne garde que les fils dont le nom correspond
  if ($('disc-q')) $('disc-q').oninput = function () {
    var t = norm(this.value).trim(), mots = t.split(/\s+/);
    var colle = function (txt) { txt = norm(txt); return mots.every(function (m) { return txt.indexOf(m) >= 0; }); };
    Array.prototype.forEach.call(box.querySelectorAll('.dossier'), function (dos) {
      var vus = 0;
      Array.prototype.forEach.call(dos.querySelectorAll('.dos-fils > a'), function (a) { var ok = !t || colle(a.textContent + ' ' + dos.dataset.cat); a.hidden = !ok; if (ok) vus++; });
      dos.hidden = !!t && !vus;
      dos.querySelector('.dos-fils').hidden = t ? false : !DISC_OUV[dos.dataset.cat];
    });
    Array.prototype.forEach.call(box.querySelectorAll(':scope > a.row'), function (a) { a.hidden = !!t && !colle(a.textContent); });
  };
}
function pageDiscussions() {
  var h = '<div class="pagehead wrap">' + backLink('#/accueil', 'Accueil') + '<h1 style="font-size:26px">Discussions</h1><p class="mut small" style="margin:4px 0 0">Tes groupes du club : annonces, CLOC\'ARENA, poules, équipes…</p></div><main>';
  if (!S.user) return h + '<section class="card empty">Connecte-toi pour voir tes discussions.</section></main>';
  setTimeout(function () { lierListeDisc(); chargerDiscussions().then(function () { if ($('disc-l') && !($('disc-q') && $('disc-q').value)) { $('disc-l').innerHTML = discListeHtml(); lierListeDisc(); } tabs(); }); });
  return h + '<div id="disc-l" class="stack" style="gap:12px">' + discListeHtml() + '</div></main>';
}
function pageDiscussion(id) {
  // un fil hors ligne n'est jamais listé, mais la direction peut l'ouvrir depuis la gestion (« Voir le fil ») pour le préparer
  var trouve = function () { return (S.discs || []).concat(S.discsHors || []).filter(function (x) { return x.id === id; })[0]; };
  var d = trouve();
  if (!S.user) return '<div class="pagehead wrap">' + backLink('#/messages', 'Messages') + '</div><main><section class="card empty">Connecte-toi pour voir cette discussion.</section></main>';
  if (!d) {
    // Arrivée directe (notification) : on recharge la liste avant d'afficher
    setTimeout(function () { chargerDiscussions().then(function () { if (trouve()) render(); else if ($('disc-fil')) $('disc-fil').innerHTML = '<section class="card empty">Cette discussion n\'existe plus ou ne te concerne pas.</section>'; }); });
    return '<div class="pagehead wrap">' + backLink('#/messages', 'Messages') + '</div><main><div id="disc-fil"><div class="card empty">Chargement…</div></div></main>';
  }
  var prive = d.type === 'prive';
  var h = '<div class="pagehead wrap" style="display:flex;align-items:center;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--bd);position:sticky;top:0;z-index:18;background:var(--bg)">' +
    '<a class="back" href="#/messages" aria-label="Retour aux messages" style="color:var(--tx);margin:0">' + ic('back', 22) + '</a>' + discAvatar(d, 38) +
    '<span class="stack"' + (prive ? '' : ' id="disc-infos" role="button" tabindex="0" aria-label="Voir les infos et les membres du fil"') + ' style="flex:1;min-width:0;gap:0' + (prive ? '' : ';cursor:pointer') + '"><b style="font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(d.nom) + '</b><span class="xs mut" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
    (prive ? (d.annonce_id ? esc(d.annonce_titre || 'Annonce n°' + d.annonce_num) : 'Conversation privée') : d.membres + ' membre' + (d.membres > 1 ? 's' : '')) + (d.expire_le ? ' · se ferme le ' + esc(discFin(d)) : '') + (d.muet ? ' · notifications coupées' : '') + '</span></span>' +
    '<button class="chip" id="disc-muet" aria-label="' + (d.muet ? 'Réactiver les notifications' : 'Couper les notifications') + '" title="' + (d.muet ? 'Réactiver les notifications' : 'Couper les notifications') + '">' + ic(d.muet ? 'bell' : 'mute', 18) + '</button>' +
    (prive ? '<button class="chip" id="disc-signal" style="color:var(--ac);border-color:var(--ac)">' + ic('flag', 16) + 'Signaler</button>' : '') +
    (d.expire_le && !d.admin ? '<button class="chip" id="disc-quitter" aria-label="Quitter la discussion" title="Quitter la discussion">' + ic('sortie', 18) + '</button>' : '') + '</div><main style="gap:0">';
  // Bulle grise en haut du fil, comme WhatsApp
  if (d.expire_le) {
    var reste = new Date(d.expire_le) - new Date();
    h += '<div class="small" style="margin:10px auto 6px;max-width:440px;padding:8px 14px;border-radius:12px;background:var(--soft);color:var(--mut);text-align:center;line-height:1.45">' + ic('eph', 14) + ' ' +
      'Discussion éphémère' + (d.createur ? ' créée par ' + esc(d.createur) : '') + '. ' +
      (reste < 864e5 ? '<b style="color:var(--ac)">Elle se ferme ' + (reste < 0 ? 'bientôt' : 'dans moins de 24 h') + '.</b>' : 'Elle sera fermée le ' + esc(discFin(d, true)) + '.') + '</div>';
  }
  // Conversation privée liée à une petite annonce : rappel des règles et lien vers l'annonce
  if (prive) h += '<div class="card small stack" style="gap:6px;margin:10px 0 4px;background:var(--soft);border-color:var(--soft)"><span>' + ic('lock', 15) + ' Conversation privée avec <b>' + esc(d.nom) + '</b>' + (d.annonce_id ? ', à propos de son annonce' : '') + '. Reste courtois : en cas de signalement, la direction du club peut lire cette conversation.</span>' +
    (d.annonce_id ? '<a href="#/club/annonces" style="color:var(--ac);font-weight:600">Voir l\'annonce n°' + d.annonce_num + (d.annonce_prix ? ' · ' + esc(d.annonce_prix) : '') + '</a>' : '') + '</div>';
  if (!d.ouvert && d.type !== 'prive') h += '<div class="card small" style="background:var(--sun);border-color:var(--peach);color:#5a2a14;margin-bottom:10px"><b>Hors ligne</b> : ce fil n\'apparaît dans l\'appli pour personne. Tu le vois ici parce que tu l\'as ouvert depuis la gestion ; mets-le en ligne depuis Gestion → Discussions.</div>';
  if (d.description) h += '<p class="xs mut" style="text-align:center;margin:4px 0 8px">' + esc(d.description) + '</p>';
  h += '<div id="disc-fil" class="dfil"><div class="card empty">Chargement…</div></div></main>';
  if (d.peut_ecrire) h += '<form class="dcompo" id="disc-f"><textarea id="disc-t" rows="1" maxlength="2000" placeholder="Écrire un message" aria-label="Message"></textarea><button type="submit" aria-label="Envoyer">' + ic('send', 20, '#fff') + '</button></form>';
  else h += '<div class="dcompo" style="justify-content:center"><span class="small mut">' + (d.archive ? 'Cette discussion est archivée.' : 'Seule l\'équipe du club écrit dans ce fil.') + '</span></div>';
  setTimeout(function () { ouvrirFil(d); });
  return h;
}
// Signaler une conversation privée : la direction reçoit le motif et la conversation ; l'autre personne n'est pas prévenue
function signalerDiscussion(d) {
  var M = { motif: '', bloquer: false };
  var MOTIFS = [['arnaque', 'Arnaque ou demande suspecte', 'Paiement à l\'avance, lien douteux, demande de coordonnées…'], ['propos', 'Propos déplacés ou insultants', ''], ['autre', 'Autre chose', '']];
  var dessin = function () {
    modale('<div class="stack" style="gap:12px"><h2 style="margin:0;font-size:20px">' + ic('flag', 20, 'var(--ac)') + ' Signaler la conversation</h2>' +
      '<span class="small mut">La direction du club reçoit ce signalement et peut lire la conversation. L\'autre personne n\'est pas prévenue.</span>' +
      '<div class="stack" style="gap:8px">' + MOTIFS.map(function (m) {
        var on = M.motif === m[0];
        return '<button class="btn line" data-motif="' + m[0] + '" style="justify-content:flex-start;text-align:left;height:auto;padding:10px 14px;flex-direction:column;align-items:flex-start;gap:2px' + (on ? ';border:2px solid var(--ac);background:var(--sun)' : '') + '"><b>' + (on ? '● ' : '○ ') + m[1] + '</b>' + (m[2] ? '<span class="xs mut" style="font-weight:400">' + m[2] + '</span>' : '') + '</button>';
      }).join('') + '</div>' +
      '<label class="f">Précise si tu veux (facultatif)<textarea class="f" id="sig-t" rows="2" maxlength="600" placeholder="Ce qui s\'est passé">' + esc(M.detail || '') + '</textarea></label>' +
      '<label class="check" style="min-height:0"><input type="checkbox" id="sig-b"' + (M.bloquer ? ' checked' : '') + '><span class="small"><b>Bloquer ' + esc(d.nom) + '</b> : cette personne ne pourra plus m\'écrire.</span></label>' +
      '<button class="btn" id="sig-go"' + (M.motif ? '' : ' disabled style="opacity:.5"') + '>Envoyer le signalement</button><button class="btn line" id="sig-x">Annuler</button></div>', function () {
      Array.prototype.forEach.call(document.querySelectorAll('[data-motif]'), function (b) { b.onclick = function () { M.motif = b.dataset.motif; M.bloquer = $('sig-b').checked; dessin(); }; });
      $('sig-b').onchange = function () { M.bloquer = this.checked; };
      $('sig-t').oninput = function () { M.detail = this.value; };
      $('sig-x').onclick = fermerModale;
      $('sig-go').onclick = function () {
        if (!M.motif) return;
        q(sb.rpc('discussion_signaler', { p_disc: d.id, p_motif: M.motif, p_detail: $('sig-t').value.trim() || null, p_bloquer: M.bloquer })).then(function (rid) {
          if (rid) sb.functions.invoke('retour', { body: { retour_id: rid } }).catch(function () { });
          if (M.bloquer) { d.archive = true; d.peut_ecrire = false; }
          fermerModale(); toast('Merci, la direction du club a reçu ton signalement'); if (M.bloquer) render();
        }).catch(function () { toast('Envoi impossible, réessaie'); });
      };
    });
  };
  dessin();
}
function discFermerCanal() { if (DISC.canal) { try { sb.removeChannel(DISC.canal); } catch (e) { } DISC.canal = null; } DISC.id = null; }
function discMarquerLu(d) {
  clearTimeout(DISC.luT);
  DISC.luT = setTimeout(function () { q(sb.rpc('discussion_lu', { p_disc: d.id })).then(function () { d.non_lus = 0; d.lu_le = new Date().toISOString(); tabs(); }).catch(function () { }); }, 400);
}
// Infos du fil (toucher le nom en haut) : description, date de fin si éphémère, membres avec lien vers leur fiche joueur
function infosFil(d) {
  var tete = '<div style="display:flex;align-items:center;gap:12px;padding-right:30px">' + discAvatar(d, 52) + '<span class="stack" style="gap:2px;min-width:0"><b style="font-size:18px">' + esc(d.nom) + '</b>' +
    '<span class="xs mut">' + d.membres + ' membre' + (d.membres > 1 ? 's' : '') + (d.categorie ? ' · ' + esc(d.categorie) : '') + '</span></span></div>' +
    (d.description ? '<p class="small" style="margin:0">' + esc(d.description) + '</p>' : '') +
    (d.expire_le ? '<div class="small mut" style="padding:8px 12px;border-radius:12px;background:var(--soft)">' + ic('eph', 14) + ' Discussion éphémère : elle sera fermée le ' + esc(discFin(d, true)) + '.</div>' : '');
  var eqIc = window.IC && Ic && !S.apercu ? Ic.equipeDuFil(d.id) : null; // discussion d'une équipe interclubs dont je suis capitaine
  modale('<div class="stack" style="gap:12px">' + tete + (eqIc ? '<button type="button" class="btn" id="inf-aj">' + ic('plus', 18, '#fff') + ' Ajouter quelqu\'un</button><div id="inf-m"></div>' : '') + '<b class="small" style="margin-top:4px">Membres</b><div id="inf-l" class="stack" style="gap:0"><div class="small mut">Chargement…</div></div></div>');
  if (eqIc) {
    $('inf-aj').onclick = function () { fermerModale(); Ic.ajouter(eqIc, function () { q(sb.rpc('discussion_membres_liste', { p_disc: d.id })).then(function (l) { if (l && l.length) d.membres = l.length; }).catch(function () { }); }); };
    Ic.manquants(eqIc).then(function (l) {
      if (!$('inf-m') || !l.length) return;
      $('inf-m').innerHTML = '<div class="small" style="padding:10px 12px;border-radius:12px;background:var(--soft)"><b>Pas encore dans la discussion :</b> ' + l.map(function (x) { return esc(x.prenom + ' ' + x.nom) + (x.fil === 'sans_compte' ? ' (pas encore sur l\'appli)' : ''); }).join(', ') + '. Une personne entre toute seule dès sa première connexion.</div>';
    });
  }
  q(sb.rpc('discussion_membres_liste', { p_disc: d.id })).then(function (l) {
    if (!$('inf-l')) return;
    l = l || [];
    $('inf-l').innerHTML = l.length ? l.map(function (m) {
      var ini = (m.nom || '?').split(' ').map(function (x) { return x.charAt(0); }).join('').slice(0, 2).toUpperCase();
      var lien = m.personne_id && !m.moi;
      return '<' + (lien ? 'a href="#/joueur/' + m.personne_id + '" data-fiche' : 'div') + ' style="display:flex;align-items:center;gap:12px;padding:9px 2px;border-bottom:1px solid var(--bd);color:var(--tx);text-decoration:none">' +
        '<span style="width:36px;height:36px;border-radius:50%;background:var(--soft);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;flex:none">' + esc(ini) + '</span>' +
        '<span style="flex:1;min-width:0"><b style="font-size:15px">' + esc(m.nom) + '</b>' + (m.moi ? ' <span class="xs mut">(toi)</span>' : '') + '</span>' +
        (m.club ? '<span class="badge" style="background:var(--ac);color:#fff">Club</span>' : '') +
        (lien ? ic('chev', 18, 'var(--mut)') : '') + '</' + (lien ? 'a' : 'div') + '>';
    }).join('') + '<span class="xs mut" style="margin-top:10px">Touche un membre pour voir sa fiche joueur.</span>' : '<div class="small mut">Aucun membre.</div>';
    Array.prototype.forEach.call($('inf-l').querySelectorAll('[data-fiche]'), function (a) { a.onclick = function () { fermerModale(); }; });
  }).catch(function () { if ($('inf-l')) $('inf-l').innerHTML = '<div class="small mut">Liste des membres indisponible pour le moment.</div>'; });
}
function ouvrirFil(d) {
  discFermerCanal();
  DISC.id = d.id; DISC.msgs = []; DISC.tout = false;
  var champs = 'id, user_id, auteur, auteur_club, texte, supprime_le, created_at';
  var charger = function (avant) {
    var r = sb.from('discussion_messages').select(champs).eq('discussion_id', d.id).order('created_at', { ascending: false }).limit(60);
    if (avant) r = r.lt('created_at', avant);
    return q(r).then(function (l) { l = (l || []).reverse(); if (l.length < 60) DISC.tout = true; return l; });
  };
  charger().then(function (l) {
    if (DISC.id !== d.id) return;
    DISC.msgs = l; dessinerFil(d, true); discMarquerLu(d);
  }).catch(function () { if ($('disc-fil')) $('disc-fil').innerHTML = '<section class="card empty">Impossible de charger les messages.</section>'; });
  // Temps réel : nouveaux messages et messages retirés
  DISC.canal = sb.channel('disc-' + d.id).on('postgres_changes', { event: '*', schema: 'public', table: 'discussion_messages', filter: 'discussion_id=eq.' + d.id }, function (p) {
    if (DISC.id !== d.id || !p.new || !p.new.id) return;
    var i = DISC.msgs.map(function (m) { return m.id; }).indexOf(p.new.id);
    if (i >= 0) DISC.msgs[i] = p.new; else DISC.msgs.push(p.new);
    var bas = (window.innerHeight + window.scrollY) >= document.body.scrollHeight - 160;
    dessinerFil(d, bas || p.new.user_id === S.user.id);
    if (document.visibilityState === 'visible') discMarquerLu(d);
  }).subscribe();
  if ($('disc-signal')) $('disc-signal').onclick = function () { signalerDiscussion(d); };
  if ($('disc-infos')) { $('disc-infos').onclick = function () { infosFil(d); }; $('disc-infos').onkeydown = function (e) { if (e.key === 'Enter') infosFil(d); }; }
  if ($('disc-quitter')) $('disc-quitter').onclick = function () {
    if (!confirm('Quitter « ' + d.nom + ' » ?\n\nTu ne verras plus ce fil ni ses messages. La direction pourra te rajouter si besoin.')) return;
    q(sb.rpc('discussion_quitter', { p_disc: d.id })).then(function () { toast('Tu as quitté la discussion'); return chargerDiscussions(); }).then(function () { go('#/messages'); }).catch(function () { toast('Action impossible'); });
  };
  if ($('disc-muet')) $('disc-muet').onclick = function () {
    q(sb.rpc('discussion_muet', { p_disc: d.id, p_muet: !d.muet })).then(function () { d.muet = !d.muet; toast(d.muet ? 'Notifications coupées pour ce fil' : 'Notifications réactivées'); render(); }).catch(function () { toast('Action impossible'); });
  };
  var t = $('disc-t');
  if (t && DISC_REP[d.id]) { t.placeholder = 'Ta réponse à « ' + DISC_REP[d.id] + ' »…'; setTimeout(function () { t.focus(); }, 50); }
  if (t) {
    var taille = function () { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 140) + 'px'; };
    t.oninput = taille;
    // Sur ordinateur, Entrée envoie (Maj+Entrée pour aller à la ligne) ; sur téléphone, Entrée va à la ligne
    t.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && !estMobile()) { e.preventDefault(); $('disc-f').requestSubmit ? $('disc-f').requestSubmit() : $('disc-f').onsubmit(e); } };
    $('disc-f').onsubmit = function (e) {
      e.preventDefault();
      var v = t.value.trim();
      if (!v) return;
      if (DISC_REP[d.id]) v = ('↩ « ' + DISC_REP[d.id] + ' »\n' + v).slice(0, 4000);
      var btn = $('disc-f').querySelector('button'); btn.disabled = true;
      q(sb.from('discussion_messages').insert({ discussion_id: d.id, texte: v }).select(champs).single()).then(function (m) {
        delete DISC_REP[d.id];
        t.value = ''; taille(); btn.disabled = false; t.focus();
        if (DISC.msgs.map(function (x) { return x.id; }).indexOf(m.id) < 0) { DISC.msgs.push(m); dessinerFil(d, true); }
        d.dernier_texte = m.texte; d.dernier_auteur = m.auteur; d.dernier_le = m.created_at;
        sb.functions.invoke('discussion-notifier', { body: { message_id: m.id } }).catch(function () { });
      }).catch(function () { btn.disabled = false; toast('Message non envoyé'); });
    };
  }
  DISC.plus = function () {
    var premier = DISC.msgs[0];
    if (!premier) return;
    var hAvant = document.body.scrollHeight;
    charger(premier.created_at).then(function (l) { DISC.msgs = l.concat(DISC.msgs); dessinerFil(d, false); window.scrollTo(0, document.body.scrollHeight - hAvant + window.scrollY); });
  };
}
function dessinerFil(d, enBas) {
  var box = $('disc-fil');
  if (!box) return;
  var moi = S.user.id, jour = '', h = '';
  if (!DISC.tout) h += '<button class="chip" id="disc-plus" style="align-self:center;margin-bottom:6px">Voir les messages précédents</button>';
  if (!DISC.msgs.length) h += '<div class="card empty" style="margin-top:12px">Pas encore de message. ' + (d.peut_ecrire ? 'Lance la discussion !' : '') + '</div>';
  DISC.msgs.forEach(function (m, i) {
    var dt = new Date(m.created_at), j = isoJour(dt);
    if (j !== jour) { jour = j; h += '<div class="djour">' + esc(discQuand(m.created_at) === fmtH(dt) ? 'Aujourd\'hui' : fmtJour(dt)) + '</div>'; }
    var mien = m.user_id === moi, prec = DISC.msgs[i - 1];
    var suite = prec && prec.user_id === m.user_id && isoJour(new Date(prec.created_at)) === j && (dt - new Date(prec.created_at)) < 5 * 60e3;
    var retirable = !m.supprime_le && (mien || d.admin);
    h += '<div class="dmsg' + (mien ? ' moi' : '') + (suite ? ' suite' : '') + (m.supprime_le ? ' retire' : '') + '"' + (retirable ? ' data-dret="' + m.id + '" role="button" tabindex="0" title="Appuie pour retirer ce message"' : '') + '>' +
      (!mien && !suite ? '<span class="qui">' + esc(m.auteur) + (m.auteur_club ? ' <span class="club">Club</span>' : '') + '</span>' : '') +
      (m.supprime_le ? '<i>Message retiré</i>' : discTexte(m.texte)) + '<span class="h">' + fmtH(dt) + '</span></div>';
  });
  box.innerHTML = h;
  if ($('disc-plus')) $('disc-plus').onclick = function () { DISC.plus(); };
  Array.prototype.forEach.call(box.querySelectorAll('[data-dret]'), function (el) {
    el.onclick = function (e) {
      if (e.target.tagName === 'A') return;
      if (!confirm('Retirer ce message ? Il sera remplacé par « Message retiré » pour tout le monde.')) return;
      q(sb.rpc('discussion_message_retirer', { p_msg: el.dataset.dret })).then(function () {
        DISC.msgs.forEach(function (m) { if (m.id === el.dataset.dret) m.supprime_le = new Date().toISOString(); }); dessinerFil(d, false); toast('Message retiré');
      }).catch(function () { toast('Action impossible'); });
    };
  });
  if (enBas) setTimeout(function () { window.scrollTo(0, document.body.scrollHeight); }, 0);
}
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState !== 'visible' || !S.user) return;
  // Retour sur l'appli : les messages du club arrivés entre-temps apparaissent (onglet Messages, pastille)
  if (!S.apercu) chargerMessages().then(function () { var pg = document.body.getAttribute('data-page'); if (pg === 'messages' || pg === 'accueil') render(); });
  // Un questionnaire envoyé pendant que l'appli dormait apparaît sur l'accueil au retour
  if (!S.apercu) chargerQuestionnaires().then(function () { if (document.body.getAttribute('data-page') === 'accueil' && !S.accEd) render(); });
  chargerNotifs().then(function () { if (document.body.getAttribute('data-page') === 'notifs') render(); });
  var d = DISC.id && (S.discs || []).filter(function (x) { return x.id === DISC.id; })[0];
  if (d) discMarquerLu(d); else chargerDiscussions().then(function () { if (document.body.getAttribute('data-page') === 'accueil' || document.body.getAttribute('data-page') === 'discussions') render(); });
});

function render() {
  var parts = (location.hash || '#/accueil').replace(/^#\/?/, '').split('/');
  if (parts[0] !== 'discussion') discFermerCanal();
  var p = parts[0] || 'accueil', arg = parts[1];
  if (p !== 'accueil' && S.accEd) S.accEd = null; // quitter l'accueil annule une modification non terminée
  if (!(p === 'profil' && arg === 'accueil')) S.monAccEd = null;
  var html, actif = p;
  if (p === 'agenda') html = pageAgenda();
  else if (p === 'arena') actif = 'club', html = arg === 'regles' ? pageReglesArena(parts[2]) : arg === 'tweener' ? pageArena() : arg === 'challenge' ? pageChallengeWeek() : arg === 'masters' ? pageMasters() : arg === 'versus' ? pageVersus() : pageArenaAccueil();
  else if (p === 'fiche' || p === 'joueur') { html = pageJoueur(arg, parts[2]); actif = 'club'; }
  else if (p === 'club') html = pageClub(arg);
  else if (p === 'evenement') { html = pageEvenement(arg); actif = 'club'; }
  else if (p === 'fete' || p === 'noel') {
    html = pageFete(p === 'noel' ? 'noel' : arg); actif = 'accueil';
    if (p === 'noel' && arg === 'tombola') (function attendre(n) { var t = $('fete-tombola'); if (t) t.scrollIntoView({ block: 'start' }); else if (n) setTimeout(function () { attendre(n - 1); }, 200); })(20);
  }
  else if (p === 'inscriptions') { html = pageInscriptions(); actif = 'accueil'; }
  else if (p === 'actu') { html = pageActu(arg); actif = 'club'; }
  else if (p === 'profil') html = arg === 'accueil' ? pageMonAccueil() : pageProfil();
  else if (p === 'gestion') html = pageEspaces();
  else if (p === 'saisie' || p === 'cordeur' || p === 'bureau') { location.replace('gestion/#/' + ({ saisie: 'arena', cordeur: 'cordage', bureau: 'accueil' })[p]); return; }
  else if (p === 'cordage') { html = arg === 'guide' ? pageGuideCordage() : pageCordage(arg); actif = 'accueil'; }
  else if (p === 'boutique' && Btq) { html = Btq.page(arg, parts[2]); actif = 'accueil'; }
  else if (p === 'panier' && Pan) { html = Pan.page(); actif = 'accueil'; }
  else if (p === 'double') { html = pageDouble(); actif = 'accueil'; }
  else if (p === 'souvenirs' && Sv) { html = Sv.page(arg); actif = 'accueil'; }
  else if (p === 'interclubs' && Ic) { html = Ic.page(arg); actif = 'accueil'; }
  else if (p === 'groupe') { html = pageGroupe(arg); actif = enModeCoach() ? 'coach' : aDesEspaces() ? 'gestion' : 'agenda'; }
  else if (p === 'coach') {
    if (peutModeCoach() && !enModeCoach()) { S.mode = 'coach'; localStorageSet('cloca-mode', S.user.id); } // entrer dans l'espace coach = passer en mode coach
    if (arg === 'challenge') { CO.tab = 'evts'; html = pageCoachChallenge(); actif = enModeCoach() ? 'coach/evts' : 'gestion'; }
    else if (arg === 'defi') { CO.tab = 'evts'; html = pageCoachDefi(parts[2]); actif = enModeCoach() ? 'coach/evts' : 'gestion'; }
    else {
    if (enModeCoach() || arg) CO.tab = { evts: 1, groupes: 1, missions: 1, equipes: 1 }[arg] ? arg : 'jour';
    if (CO.tab !== 'equipes') EQ.form = null;
    html = pageCoach(); actif = enModeCoach() ? 'coach' + (CO.tab === 'jour' ? '' : '/' + (CO.tab === 'equipes' ? 'evts' : CO.tab)) : 'gestion';
    }
  }
  else if (p === 'equipes') { html = pageEquipes(arg); actif = enModeCoach() ? 'coach/evts' : 'gestion'; }
  else if (p === 'messages') { html = pageMessages(); actif = 'messages'; }
  else if (p === 'contacter') { html = pageContacter(arg, parts[2]); actif = 'messages'; }
  else if (p === 'discussions') { MSGF = 'club'; html = pageMessages(); actif = 'messages'; }
  else if (p === 'discussion') { html = pageDiscussion(arg); actif = 'messages'; }
  else if (p === 'aide') { html = pageAide(); actif = 'profil'; }
  else if (p === 'message') { html = pageMessage(arg); actif = 'messages'; }
  else if (p === 'questionnaire') { html = pageQuestionnaire(arg, parts[2]); actif = 'accueil'; }
  else if (p === 'notifs') { html = pageNotifs(); actif = 'accueil'; setTimeout(lierNotifs); }
  else if (enModeCoach()) { location.replace('#/coach'); return; } // en mode coach, l'accueil est l'espace coach
  else { p = 'accueil'; html = pageAccueil(); actif = 'accueil'; setTimeout(function () { lierSel(); remplirPresence(); lierPart(); lierRaccourcis(); remplirReseaux(); resumeCoach(); lierAccueilAide(); setTimeout(guidesAuto, 400); }); }
  if (S.apercu) html = '<div style="position:sticky;top:0;z-index:30;background:#7b4fa0;color:#fff;padding:10px 16px;display:flex;gap:10px;align-items:center;justify-content:space-between"><span class="small"><b>Aperçu : ' + esc(S.apercu.nom) + '</b><br>' + (S.apercu.ids ? 'Ce qu\'il y aura à la première connexion' + (S.apercu.equipe ? ', sans les écrans de coach ou de bureau' : '') : 'Tu vois l\'appli comme cette famille') + '. Rien n\'est enregistré.</span><button class="chip" id="apercu-x" style="background:#fff;color:#12304a;flex:none">Quitter</button></div>' + html;
  document.body.setAttribute('data-page', p);
  document.body.setAttribute('data-sub', arg || '');
  $('app').innerHTML = html;
  document.body.classList.toggle('mode-coach', enModeCoach());
  lierMode();
  poserCloche();
  notifsLuesPage();
  if ($('apercu-x')) $('apercu-x').onclick = function () { apercu(null); };
  tabs(actif);
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', render);
if (window.MutationObserver && $('app')) new MutationObserver(function () { if (document.querySelector('#app .dayhead.jour')) grouperJours(); }).observe($('app'), { childList: true, subtree: true });
// Passage téléphone ↔ écran large (rotation, fenêtre redimensionnée) : l'accueil se réorganise
if (MQ_LARGE) { var surLarge = function () { if (document.body.getAttribute('data-page') === 'accueil') render(); }; if (MQ_LARGE.addEventListener) MQ_LARGE.addEventListener('change', surLarge); else if (MQ_LARGE.addListener) MQ_LARGE.addListener(surLarge); }

// La pastille de la cloche se met à jour toute seule pendant que l'appli est ouverte
setInterval(function () { if (S.user && document.visibilityState === 'visible') chargerNotifs(); }, 60000);
// Boutique (boutique.js) : vitrine de l'accueil, catalogue et fiches
var Pan = window.PANIER && sb ? window.PANIER({ S: S, sb: sb, q: q, esc: esc, ic: ic, $: $, backLink: backLink, toast: toast, modale: modale, fermerModale: fermerModale, go: go, payer: payerEnLigne }) : null;
var Btq = window.BTQ && sb ? window.BTQ({ S: S, sb: sb, q: q, esc: esc, ic: ic, $: $, lienSur: lienSur, backLink: backLink, panier: Pan }) : null;
// Souvenirs du club (souvenirs.js) : dossiers de photos et vidéos, visibles seulement par les personnes concernées
var Sv = window.SOUV && sb ? window.SOUV({ S: S, sb: sb, q: q, esc: esc, ic: ic, $: $, backLink: backLink, toast: toast, render: render, modale: modale, fermerModale: fermerModale, peutGerer: function () { return !S.apercu && aAcces('souvenirs'); } }) : null;
function chargerSouvenirs() {
  if (!Sv) return Promise.resolve();
  return Sv.charger().then(function () {
    // Accueil personnalisé : le raccourci Souvenirs est ajouté une seule fois, au premier dossier ; s'il est retiré ensuite, il ne revient pas
    var m = S.monAccueil, cle = S.user && 'cloca-souv-auto-' + S.user.id;
    if (!cle || S.apercu || !Sv.nb() || localStorageGet(cle)) return;
    localStorageSet(cle, '1');
    if (!m || !Array.isArray(m.tuiles) || m.tuiles.indexOf('souvenirs') >= 0) return;
    m.tuiles.push('souvenirs');
    sb.from('compte_accueil').upsert({ user_id: S.user.id, tuiles: m.tuiles, blocs_masques: m.blocs_masques || [], maj_le: new Date().toISOString() }).then(function () { }, function () { });
  }).catch(function () { });
}
// Interclubs (interclubs.js) : équipes du club en championnat, dispos, compo, organisation, poule Ten'Up
var Ic = window.IC && sb ? window.IC({ S: S, sb: sb, q: q, esc: esc, ic: ic, $: $, backLink: backLink, toast: toast, render: render, go: go, peutGerer: function () { return !S.apercu && aAcces('interclubs'); }, peutVoir: function () { return !S.apercu && (aAcces('interclubs') || aAcces('interclubs_voir')); } }) : null;
function chargerInterclubs() {
  if (!Ic) return Promise.resolve();
  return Ic.charger().then(function () {
    // Accueil personnalisé : le raccourci Interclubs est ajouté une seule fois, quand le compte entre dans une équipe ; s'il est retiré ensuite, il ne revient pas
    var m = S.monAccueil, cle = S.user && 'cloca-ic-auto-' + S.user.id;
    if (!cle || S.apercu || !Ic.nb() || localStorageGet(cle)) return;
    localStorageSet(cle, '1');
    if (!m || !Array.isArray(m.tuiles) || m.tuiles.indexOf('interclubs') >= 0) return;
    m.tuiles.push('interclubs');
    sb.from('compte_accueil').upsert({ user_id: S.user.id, tuiles: m.tuiles, blocs_masques: m.blocs_masques || [], maj_le: new Date().toISOString() }).then(function () { }, function () { });
  }).catch(function () { });
}
function panierOuvert() { return !!(Pan && Pan.ouvert()); }
function chargerBoutique() { return Btq ? Btq.charger() : Promise.resolve(); }
// Pochettes CLOC'ARENA pas encore ouvertes par les joueurs du compte
function chargerPochettes() {
  S.poch = [];
  var ids = (S.pers || []).map(function (p) { return p.id; });
  if (!S.user || (S.apercu && !ids.length)) return Promise.resolve(); // sans fiche reliée (compte du club) : la base cherche sa carte coach
  return q(sb.rpc('arena_pochettes', { p_ids: ids })).then(function (l) { S.poch = l || []; }).catch(function () { });
}
// « Voir son appli » demandé dans la recherche « Se connecter en tant que » : la base vérifie le droit et donne les fiches
S.apercuDemande = window.Apercu ? window.Apercu.demande() : null;
function preparerApercu() {
  var d = S.apercuDemande; if (!d) return Promise.resolve();
  var non = function (t) { S.apercuDemande = null; window.Apercu.oublier(); if (t) setTimeout(function () { toast(t); }, 600); };
  if (!S.user) { non(''); return Promise.resolve(); }
  return q(sb.rpc('apercu_membre', { p_personne: d.personne })).then(function (a) {
    if (!a || !(a.personnes || []).length) return non('Aperçu impossible');
    S.apercu = { ids: a.personnes, foyer: a.foyer_id, personne: a.personne_id, nom: a.nom, equipe: a.equipe }; S.apercuDemande = null;
  }).catch(function (e) { non(e && e.message && e.message.length < 120 ? e.message : 'Aperçu impossible'); });
}
function demarrer() {
  if (!sb) { $('app').innerHTML = '<main><section class="card empty">Connexion au club impossible pour le moment. Vérifie ta connexion internet.</section></main>'; return; }
  sb.auth.getSession().then(function (r) {
    S.user = r.data && r.data.session ? r.data.session.user : null;
    return preparerApercu();
  }).then(function () {
    return Promise.all([chargerPublic(), chargerUtilisateur()]);
  }).then(filtrerApercu).then(function () { return Promise.all([chargerAgenda(), chargerClassement().catch(function () { }), chargerCordage().catch(function () { }), chargerMessages(), chargerQuestionnaires(), chargerDiscussions(), chargerLiensGroupes(), chargerMonAccueil(), chargerNotifs(), chargerPrive(), chargerBoutique(), chargerPochettes()]); })
    .then(function () { return Promise.all([chargerSouvenirs(), chargerInterclubs()]); }).then(render).catch(render);
  sb.auth.onAuthStateChange(function (ev, session) {
    if (ev === 'SIGNED_IN' && (!S.user || S.user.id !== session.user.id)) {
      if (S.apercuDemande) return; // aperçu en préparation : demarrer() charge tout
      S.user = session.user;
      chargerUtilisateur().then(chargerAgenda).then(function () { return Promise.all([chargerCordage().catch(function () { }), chargerMessages(), chargerQuestionnaires(), chargerDiscussions(), chargerLiensGroupes(), chargerNotifs(), chargerBoutique(), chargerPochettes()]); }).then(function () { return Promise.all([chargerSouvenirs(), chargerInterclubs()]); }).then(function () { go(location.hash.indexOf('profil') >= 0 ? '#/accueil' : location.hash || '#/accueil'); });
    }
  });
}
demarrer();
if ('serviceWorker' in navigator) window.addEventListener('load', function () { swEnregistrer().catch(function () { }); });
// Clic sur une notification alors que l'appli est déjà ouverte : le service worker indique la page à ouvrir
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) {
  var u = e.data && e.data.aller; if (typeof u !== 'string' || u.indexOf('/app/') !== 0) return;
  var h = u.indexOf('#') >= 0 ? u.slice(u.indexOf('#')) : '#/accueil';
  if (location.pathname.indexOf('/app/gestion') === 0 || u.indexOf('/app/gestion') === 0) { if (location.pathname + location.hash !== u) location.href = u; return; }
  if (location.hash === h) render(); else location.hash = h;
});
})();
