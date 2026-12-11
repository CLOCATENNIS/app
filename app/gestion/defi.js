// Tournoi Défi (02/12/2026) — gestion (rubrique « Tournoi Défi ») et espace coach (#/coach/defi), même module.
// admin.js et app.js passent leurs outils (sb, q, esc, toast, $) à window.gsDefi(box, outils).
// Calculs (tirage, écart, handicaps, points) : ../defi-moteur.js. La base revérifie chaque rencontre (supabase/tournoi-defi.sql).
// Import d'un fichier de points dans Tweener : window.gsDefiImport(box, outils) (Gestion › CLOC'ARENA › Tweener).
(function () {
'use strict';
var sb, q, esc, toast, $;
var M = function () { return window.DefiMoteur; };
var O = {};             // options : coach, direction
var D = { box: null, vue: 'tournois', onglet: 'pilotage', liste: [], envois: [], cat: [], baremes: [], t: null, parts: [], esp: [], ren: [], timer: null, prop: null, filtre: null };
var TERRAINS = ['Couvert 1', 'Couvert 2', 'Terre 3', 'Terre 4', 'Quick 5', 'Quick 6', 'Quick 7'];
var CONTEXTES = { tweener: 'Arena Tweener', stage: 'Stage', animation: 'Animation', libre: 'Libre' };
var STATUTS = { brouillon: 'En préparation', en_cours: 'En cours', termine: 'Terminé' };
var XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';

var CSS = '.dfi{--g:10px}.dfi .stack{display:flex;flex-direction:column;gap:var(--g)}.dfi .rw{display:flex;gap:8px;flex-wrap:wrap;align-items:center}' +
  '.dfi .sp{justify-content:space-between}.dfi .grow{flex:1;min-width:0}.dfi .card{background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:14px}' +
  '.dfi .tabs2{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.dfi .tabs2 button{border:1px solid var(--bd);background:var(--card);color:var(--tx);border-radius:999px;padding:7px 14px;font-weight:600;cursor:pointer;font-size:14px}' +
  '.dfi .tabs2 button.on{background:var(--navy);color:#fff;border-color:var(--navy)}' +
  '.dfi .b{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:38px;padding:0 14px;border-radius:10px;border:0;background:var(--ac);color:#fff;font-weight:600;cursor:pointer;font-size:14px;white-space:nowrap;text-decoration:none}' +
  '.dfi .b.n{background:var(--navy)}.dfi .b.g{background:var(--soft);color:var(--tx)}.dfi .b.l{background:transparent;border:1px solid var(--bd);color:var(--tx)}.dfi .b.ok{background:var(--ok);color:#fff}.dfi .b.ko{background:transparent;color:var(--ko);border:1px solid var(--bd)}' +
  '.dfi .b.s{min-height:32px;padding:0 10px;font-size:13px;border-radius:8px}.dfi .b.xl{min-height:52px;font-size:17px;padding:0 20px}.dfi .b:disabled{opacity:.45;cursor:not-allowed}' +
  '.dfi input.i,.dfi select.i,.dfi textarea.i{width:100%;min-height:40px;padding:8px 10px;border:1px solid var(--bd);border-radius:10px;background:var(--card);color:var(--tx);font:inherit}' +
  '.dfi label.k{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:var(--mut)}.dfi label.c{display:flex;gap:8px;align-items:center;font-size:14px;min-height:32px;color:var(--tx);font-weight:500}' +
  '.dfi label.c input{width:18px;height:18px;accent-color:var(--ac)}.dfi .mut{color:var(--mut)}.dfi .xs{font-size:12px}.dfi .sm{font-size:13px}' +
  '.dfi .pill{display:inline-flex;align-items:center;border-radius:999px;padding:1px 9px;font-size:12px;font-weight:700;line-height:20px;white-space:nowrap}' +
  '.dfi .tag{display:inline-flex;align-items:center;gap:4px;border-radius:8px;padding:2px 8px;font-size:12.5px;font-weight:600;background:var(--soft);color:var(--tx)}' +
  '.dfi .tag.bo{background:#dff3e7;color:#14532d}.dfi .tag.ma{background:#fbe1dd;color:#7f1d1d}.dfi .tag.co{background:#e6e1f7;color:#3b2a7a}.dfi .tag button{border:0;background:none;color:inherit;cursor:pointer;font-size:14px;padding:0 0 0 2px}' +
  '.dfi .grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:12px}' +
  '.dfi .esp{border:1px solid var(--bd);border-radius:14px;padding:12px;background:var(--card);display:flex;flex-direction:column;gap:8px}.dfi .esp.libre{border-style:dashed;background:transparent}.dfi .esp.att{border-color:var(--ac)}' +
  '.dfi .esp h4{margin:0;font-family:var(--disp);font-size:22px;line-height:1}.dfi .vs{font-family:var(--disp);font-size:20px;font-weight:700;line-height:1.2}.dfi .chrono{font-variant-numeric:tabular-nums;font-weight:700}' +
  '.dfi .sect{font-size:12px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--mut);margin:14px 0 6px}' +
  '.dfi table.tb{width:100%;border-collapse:collapse;font-size:14px}.dfi table.tb th{text-align:left;font-size:12px;color:var(--mut);padding:6px;border-bottom:1px solid var(--bd)}.dfi table.tb td{padding:6px;border-bottom:1px solid var(--line)}' +
  '.dfi .r,.dfi table.tb .r{text-align:right}.dfi .vok{color:var(--ok)}.dfi .vko{color:var(--ko)}.dfi .lock{border:1px solid var(--bd);background:var(--card);border-radius:8px;min-width:34px;min-height:34px;cursor:pointer;font-size:15px}.dfi .lock.on{background:var(--navy);color:#fff;border-color:var(--navy)}' +
  '.dfi .alerte{background:var(--sun);border-radius:10px;padding:8px 10px;font-size:13px}.dfi .big{font-family:var(--disp);font-size:46px;letter-spacing:.14em;line-height:1}' +
  '.dfi-ov{position:fixed;inset:0;background:rgba(10,20,30,.55);z-index:9000;display:flex;align-items:flex-start;justify-content:center;padding:4vh 10px;overflow:auto}' +
  '.dfi-ov .dlg{background:var(--bg,#fff);color:var(--tx);border-radius:16px;max-width:680px;width:100%;padding:16px;box-shadow:0 20px 60px rgba(0,0,0,.3)}' +
  '.dfi-ov .dlg h3{margin:0 0 8px;font-family:var(--disp);font-size:26px}';

// ---------- Outils ----------
function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function err(t) { return function (e) { toast(t + (e && e.message ? ' : ' + e.message : '')); }; }
function pill(n) { var c = M().COULEURS[n] || ['#ddd', '#222']; return '<span class="pill" style="background:' + c[0] + ';color:' + c[1] + '">' + esc(n) + '</span>'; }
function iso(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function hm(t) { if (!t) return ''; var d = new Date(t); return ('0' + d.getHours()).slice(-2) + 'h' + ('0' + d.getMinutes()).slice(-2); }
function jourTxt(j) { return j ? new Date(j + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) : ''; }
function ctx() { return { tournoi: D.t, participants: D.parts, espaces: D.esp, catalogue: D.cat, rencontres: D.ren }; }
function item(id) { return D.cat.filter(function (c) { return c.id === id; })[0]; }
function part(id) { return D.parts.filter(function (p) { return p.id === id; })[0]; }
function nomP(p) { return p ? p.prenom + (p.nom ? ' ' + p.nom : '') : '?'; }
function nomCourt(p) { return M().nomCourt(p); }
function R() { return M().reglages(D.t && D.t.reglages); }
function envoiDe(id) { return D.envois.filter(function (e) { return e.cle === id || e.tournoi_id === id; })[0]; }
function copie(o) { return JSON.parse(JSON.stringify(o || null)); }
function modal(html, onOpen) {
  var ov = document.createElement('div'); ov.className = 'dfi-ov dfi';
  ov.innerHTML = '<div class="dlg" role="dialog" aria-modal="true">' + html + '</div>';
  document.body.appendChild(ov);
  var fermer = function () { ov.remove(); };
  ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-x]')) fermer(); });
  if (onOpen) onOpen(ov.firstChild, fermer);
  return fermer;
}
function chargerXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = XLSX_URL; s.onload = function () { ok(window.XLSX); }; s.onerror = ko; document.head.appendChild(s); });
}
function hTag(h, cote) {
  return (h || []).map(function (x, i) {
    var cl = x.type === 'bonus' ? 'bo' : x.type === 'malus' ? 'ma' : 'co', sg = x.type === 'bonus' ? '＋ ' : x.type === 'malus' ? '− ' : '• ';
    return '<span class="tag ' + cl + '" title="' + esc(x.description || '') + '">' + sg + esc(x.nom) + (cote ? '<button data-hx="' + cote + ':' + i + '" aria-label="Retirer">×</button>' : '') + '</span>';
  }).join(' ');
}

// ---------- Chargement ----------
function chargerBase() {
  return Promise.all([
    q(sb.from('defi_tournois').select('id, titre, jour, statut, contexte, modele, archive, cree_le, evenement_id').eq('archive', false).order('jour', { ascending: false }).order('cree_le', { ascending: false }).limit(150)),
    q(sb.from('defi_envois').select('*').order('cree_le', { ascending: false })),
    q(sb.from('defi_catalogue').select('*').order('type').order('ordre').order('nom')),
    q(sb.from('defi_baremes').select('*').order('nom'))
  ]).then(function (r) { D.liste = r[0] || []; D.envois = r[1] || []; D.cat = r[2] || []; D.baremes = r[3] || []; });
}
function chargerTournoi(id) {
  return Promise.all([
    q(sb.from('defi_tournois').select('*').eq('id', id).single()),
    q(sb.from('defi_participants').select('*').eq('tournoi_id', id).order('prenom')),
    q(sb.from('defi_espaces').select('*').eq('tournoi_id', id).order('ordre').order('terrain').order('numero')),
    q(sb.from('defi_rencontres').select('*').eq('tournoi_id', id).order('cree_le')),
    q(sb.from('defi_envois').select('*').eq('tournoi_id', id))
  ]).then(function (r) {
    D.t = r[0]; D.parts = r[1] || []; D.esp = r[2] || []; D.ren = r[3] || [];
    D.envois = D.envois.filter(function (e) { return e.tournoi_id !== id; }).concat(r[4] || []);
  });
}
function rafraichir() {
  if (!D.t) return Promise.resolve();
  return Promise.all([
    q(sb.from('defi_rencontres').select('*').eq('tournoi_id', D.t.id).order('cree_le')),
    q(sb.from('defi_participants').select('*').eq('tournoi_id', D.t.id).order('prenom'))
  ]).then(function (r) { D.ren = r[0] || []; D.parts = r[1] || []; });
}
function horloge() {
  clearInterval(D.timer);
  D.timer = setInterval(function () {
    if (!D.box || !document.body.contains(D.box)) { clearInterval(D.timer); return; }
    all('[data-depuis]', D.box).forEach(function (el) { var s = Math.max(0, Math.floor((Date.now() - +el.dataset.depuis) / 1000)); el.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); });
    D.tick = (D.tick || 0) + 1;
    if (D.vue === 'tournoi' && D.onglet === 'pilotage' && D.tick % 5 === 0 && !document.querySelector('.dfi-ov')) {
      var avant = JSON.stringify([D.ren, D.parts]);
      rafraichir().then(function () { if (JSON.stringify([D.ren, D.parts]) !== avant && !document.querySelector('.dfi-ov')) dessiner(); }).catch(function () { });
    }
  }, 1000);
}

// ---------- Point d'entrée ----------
window.gsDefi = function (box, o) {
  sb = o.sb; q = o.q; esc = o.esc; toast = o.toast; $ = o.$;
  O = { coach: !!o.coach, direction: !!o.direction, contexte: o.contexte || null };
  if (!document.getElementById('dfi-css')) { var st = document.createElement('style'); st.id = 'dfi-css'; st.textContent = CSS; document.head.appendChild(st); }
  box.classList.add('dfi'); D.box = box; D.filtre = O.contexte;
  box.innerHTML = '<div class="skel"></div>';
  chargerBase().then(function () {
    if (o.id) return chargerTournoi(o.id).then(function () { D.vue = 'tournoi'; D.onglet = D.t.statut === 'brouillon' ? 'joueurs' : 'pilotage'; });
    D.vue = 'tournois';
  }).then(function () { dessiner(); horloge(); })
    .catch(function (e) { box.innerHTML = '<div class="card">Impossible de charger le Tournoi Défi' + (e && e.message ? ' : ' + esc(e.message) : '') + '.</div>'; });
};

function dessiner() {
  var box = D.box; if (!box) return;
  if (D.vue === 'tournoi' && D.t) return vueTournoi(box);
  if (D.vue === 'catalogue') return vueCatalogue(box);
  return vueListe(box);
}

// ---------- Liste des tournois ----------
function vueListe(box) {
  var l = D.liste.filter(function (t) { return !D.filtre || t.contexte === D.filtre || t.modele; });
  var groupe = function (titre, f) {
    var x = l.filter(f);
    return x.length ? '<div class="sect">' + titre + ' · ' + x.length + '</div><div class="stack" style="--g:8px">' + x.map(function (t) {
      var e = envoiDe(t.id);
      return '<button class="card rw sp" data-ouvrir="' + t.id + '" style="text-align:left;cursor:pointer;font:inherit;color:inherit;width:100%"><span class="stack" style="--g:2px"><b>' + esc(t.titre) + '</b><span class="mut sm">' +
        (t.modele ? 'Modèle' : jourTxt(t.jour)) + ' · ' + esc(CONTEXTES[t.contexte] || '') + (e ? ' · <span class="vok">points ' + (e.mode === 'import' ? 'importés' : 'envoyés') + ' à Tweener</span>' : '') + '</span></span><span class="mut">' + (t.modele ? '' : esc(STATUTS[t.statut])) + ' ›</span></button>';
    }).join('') + '</div>' : '';
  };
  box.innerHTML = '<div class="tabs2"><button class="on">Tournois</button><button data-v="catalogue">Catalogue (bonus, malus, formats…)</button></div>' +
    '<div class="card rw sp"><span class="stack" style="--g:2px"><b>Tournoi Défi</b><span class="mut sm">Rencontres entre niveaux différents, équilibrées par des bonus et des malus. Tout se pilote ici ou sur l\'écran du club.</span></span><button class="b" id="dfi-nouv">＋ Nouveau tournoi</button></div>' +
    (l.length ? groupe('En cours', function (t) { return !t.modele && t.statut === 'en_cours'; }) + groupe('En préparation', function (t) { return !t.modele && t.statut === 'brouillon'; }) +
      groupe('Modèles', function (t) { return t.modele; }) + groupe('Terminés', function (t) { return !t.modele && t.statut === 'termine'; })
      : '<div class="card mut" style="margin-top:12px">Aucun tournoi pour le moment. Crée le premier : titre, joueurs, espaces de jeu, et c\'est parti.</div>');
  all('[data-v]', box).forEach(function (b) { b.onclick = function () { D.vue = b.dataset.v; dessiner(); }; });
  all('[data-ouvrir]', box).forEach(function (b) { b.onclick = function () { ouvrir(b.dataset.ouvrir); }; });
  $('dfi-nouv').onclick = nouveau;
}
function ouvrir(id, onglet) {
  D.box.innerHTML = '<div class="skel"></div>';
  chargerTournoi(id).then(function () { D.vue = 'tournoi'; D.onglet = onglet || (D.t.modele ? 'reglages' : D.t.statut === 'brouillon' ? 'joueurs' : 'pilotage'); dessiner(); }).catch(err('Ouverture impossible'));
}
function reglagesDefaut(ctxte) { return { ecart_max: 2, repartition: 'equilibre', tirage: 'intelligent', rotation: 'continu', validation: 'auto', formats: [], configs: [], handicaps: [], classement: true, points_tweener: ctxte === 'tweener', ecran: { choix_adversaire: true, choix_format: false, choix_espace: false, choix_handicaps: false, saisie_resultat: false } }; }
function nouveau() {
  var modeles = D.liste.filter(function (t) { return t.modele; }), passes = D.liste.filter(function (t) { return !t.modele; }).slice(0, 30);
  modal('<h3>Nouveau tournoi</h3><div class="stack">' +
    '<label class="k">Titre (libre)<input class="i" id="n-t" maxlength="80" placeholder="Ex. Défi du samedi, Touch & Flash…"></label>' +
    '<div class="rw"><label class="k grow">Date<input class="i" type="date" id="n-j" value="' + iso() + '"></label><label class="k grow">Fin prévue (facultatif)<input class="i" type="time" id="n-f"></label></div>' +
    '<label class="k">Contexte<select class="i" id="n-c">' + Object.keys(CONTEXTES).map(function (k) { return '<option value="' + k + '"' + ((D.filtre || 'tweener') === k ? ' selected' : '') + '>' + CONTEXTES[k] + '</option>'; }).join('') + '</select></label>' +
    '<label class="k">Partir de<select class="i" id="n-m"><option value="">Rien (réglages par défaut)</option>' +
    (modeles.length ? '<optgroup label="Modèles">' + modeles.map(function (t) { return '<option value="' + t.id + '">' + esc(t.titre) + '</option>'; }).join('') + '</optgroup>' : '') +
    (passes.length ? '<optgroup label="Dupliquer un tournoi">' + passes.map(function (t) { return '<option value="' + t.id + '">' + esc(t.titre) + ' · ' + jourTxt(t.jour) + '</option>'; }).join('') + '</optgroup>' : '') + '</select></label>' +
    '<label class="c"><input type="checkbox" id="n-p"> Reprendre aussi les joueurs</label>' +
    '<div class="rw sp"><button class="b l" data-x>Annuler</button><button class="b" id="n-ok">Créer</button></div></div>', function (dlg, fermer) {
    dlg.querySelector('#n-ok').onclick = function () {
      var titre = dlg.querySelector('#n-t').value.trim(); if (!titre) { toast('Donne un titre au tournoi'); return; }
      var j = dlg.querySelector('#n-j').value || iso(), f = dlg.querySelector('#n-f').value, c = dlg.querySelector('#n-c').value, src = dlg.querySelector('#n-m').value, avecJ = dlg.querySelector('#n-p').checked;
      this.disabled = true;
      creerDepuis(src, { titre: titre, jour: j, fin_prevue: f ? new Date(j + 'T' + f + ':00').toISOString() : null, contexte: c }, avecJ, false)
        .then(function (id) { fermer(); return chargerBase().then(function () { ouvrir(id, 'joueurs'); }); }).catch(err('Création impossible'));
    };
  });
}
// Création à partir d'un modèle / d'un tournoi (réglages, barème, espaces, joueurs en option), ou vierge
function creerDepuis(srcId, champs, avecJoueurs, modele) {
  var src = srcId ? Promise.all([q(sb.from('defi_tournois').select('*').eq('id', srcId).single()), q(sb.from('defi_espaces').select('*').eq('tournoi_id', srcId)), avecJoueurs ? q(sb.from('defi_participants').select('*').eq('tournoi_id', srcId)) : Promise.resolve([])]) : Promise.resolve(null);
  return src.then(function (s) {
    var bar = D.baremes[0] ? copie(D.baremes[0].bareme) : { defaut: [2, 1], formats: {}, participation: false };
    var row = Object.assign({ reglages: s ? s[0].reglages : reglagesDefaut(champs.contexte), bareme: s ? s[0].bareme : bar, modele: !!modele, statut: 'brouillon' }, champs);
    return q(sb.from('defi_tournois').insert(row).select('id').single()).then(function (t) {
      var w = [];
      if (s && s[1].length) w.push(q(sb.from('defi_espaces').insert(s[1].map(function (e) { return { tournoi_id: t.id, terrain: e.terrain, numero: e.numero, configs: e.configs, actif: e.actif, ordre: e.ordre }; }))));
      if (s && s[2].length) w.push(q(sb.from('defi_participants').insert(s[2].map(function (p) { return { tournoi_id: t.id, personne_id: p.personne_id, prenom: p.prenom, nom: p.nom, niveau: p.niveau, permissions: p.permissions }; }))));
      return Promise.all(w).then(function () { return t.id; });
    });
  });
}

// ---------- Tournoi ----------
function vueTournoi(box) {
  var t = D.t, e = envoiDe(t.id), ong = t.modele ? [['reglages', 'Réglages'], ['espaces', 'Espaces (' + D.esp.length + ')'], ['joueurs', 'Joueurs (' + D.parts.length + ')']] :
    [['pilotage', 'Pilotage'], ['joueurs', 'Joueurs (' + D.parts.filter(function (p) { return p.statut !== 'parti'; }).length + ')'], ['espaces', 'Espaces (' + D.esp.filter(function (x) { return x.actif; }).length + ')'], ['reglages', 'Réglages'], ['points', 'Points et export']];
  box.innerHTML = '<div class="rw sp" style="margin-bottom:10px"><button class="b l s" id="dfi-ret">‹ Tous les tournois</button><span class="mut sm">' + (t.modele ? 'Modèle' : esc(STATUTS[t.statut]) + ' · ' + jourTxt(t.jour)) + ' · ' + esc(CONTEXTES[t.contexte]) + (t.fin_prevue ? ' · fin ' + hm(t.fin_prevue) : '') + '</span></div>' +
    '<div class="rw sp" style="margin-bottom:10px"><h2 style="margin:0;font-family:var(--disp);font-size:30px">' + esc(t.titre) + '</h2>' + (e ? '<span class="tag bo">Points ' + (e.mode === 'import' ? 'importés' : 'envoyés') + ' à Tweener</span>' : '') + '</div>' +
    '<div class="tabs2">' + ong.map(function (o) { return '<button data-o="' + o[0] + '" class="' + (D.onglet === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div><div id="dfi-c"></div>';
  $('dfi-ret').onclick = function () { D.t = null; D.vue = 'tournois'; chargerBase().then(dessiner); };
  all('[data-o]', box).forEach(function (b) { b.onclick = function () { D.onglet = b.dataset.o; dessiner(); }; });
  if (!ong.some(function (o) { return o[0] === D.onglet; })) D.onglet = ong[0][0];
  var c = $('dfi-c');
  ({ pilotage: pilotage, joueurs: joueurs, espaces: espaces, reglages: reglagesV, points: pointsV })[D.onglet](c);
}

// ---------- Pilotage (jour J) ----------
function pilotage(c) {
  var t = D.t, X = ctx(), Rg = R(), S = M().stats(X), act = M().actives(X), dispo = M().disponibles(X);
  if (!D.parts.length || !D.esp.length) { c.innerHTML = '<div class="card">Ajoute d\'abord ' + (!D.parts.length ? 'les <b>joueurs</b>' : '') + (!D.parts.length && !D.esp.length ? ' et ' : '') + (!D.esp.length ? 'les <b>espaces de jeu</b>' : '') + '.</div>'; return; }
  var fin = t.fin_prevue ? +new Date(t.fin_prevue) : 0, reste = fin ? Math.round((fin - Date.now()) / 60000) : null;
  var file = dispo.slice().sort(function (a, b) { return S[a.id].matchs - S[b.id].matchs || S[a.id].fin - S[b.id].fin; });
  var h = (t.statut === 'termine' ? '<div class="alerte">Tournoi terminé. Tu peux encore corriger les résultats tant que les points ne sont pas envoyés.</div>' : '') +
    (reste != null && t.statut !== 'termine' ? '<div class="' + (reste <= 10 ? 'alerte' : 'mut sm') + '">' + (reste > 0 ? 'Fin prévue dans ' + reste + ' min (' + hm(t.fin_prevue) + ')' : 'Heure de fin dépassée (' + hm(t.fin_prevue) + ')') + '</div>' : '') +
    '<div class="rw" style="margin:8px 0 12px">' + (t.statut !== 'termine' ? '<button class="b xl" id="dfi-tirer">🎲 Nouvelle rencontre</button>' + (Rg.rotation === 'collectif' ? '<button class="b n xl" id="dfi-tour">Tour complet</button>' : '<button class="b l" id="dfi-tour">Tour complet</button>') +
      '<button class="b l" id="dfi-main">Composer à la main</button>' : '') + '<button class="b g" id="dfi-ecran">📺 Écran du club</button>' + (t.statut !== 'termine' ? '<button class="b ko" id="dfi-fin">Terminer le tournoi</button>' : '<button class="b l" id="dfi-rouv">Rouvrir</button>') + '</div>';
  h += '<div class="grille">' + D.esp.filter(function (e) { return e.actif; }).map(function (e) { return carteEspace(e, X); }).join('') + '</div>';
  h += '<div class="sect">Joueurs disponibles · ' + file.length + '</div><div class="rw">' + (file.length ? file.map(function (p) {
    return '<span class="tag">' + pill(p.niveau) + ' ' + esc(nomCourt(p)) + ' <span class="mut xs">' + S[p.id].matchs + ' m.</span><button data-pause="' + p.id + '" title="Mettre en pause" style="font-size:11px;text-decoration:underline">pause</button></span>';
  }).join('') : '<span class="mut sm">Tout le monde joue.</span>') + '</div>';
  var pauses = D.parts.filter(function (p) { return p.statut === 'pause'; });
  if (pauses.length) h += '<div class="sect">En pause</div><div class="rw">' + pauses.map(function (p) { return '<span class="tag">' + esc(nomCourt(p)) + '<button data-retour="' + p.id + '" title="Remettre disponible" style="font-size:11px;text-decoration:underline">reprendre</button></span>'; }).join('') + '</div>';
  var finis = D.ren.filter(function (r) { return r.statut === 'terminee'; }).slice(-12).reverse();
  if (finis.length) h += '<div class="sect">Derniers résultats</div><div class="stack" style="--g:6px">' + finis.map(function (r) {
    return '<div class="card rw sp" style="padding:10px"><span class="sm">' + esc(r.regles.noms.a) + ' – ' + esc(r.regles.noms.b) + ' · <b>' + esc(texteResultat(r)) + '</b>' + (r.score ? ' (' + esc(r.score) + ')' : '') + ' <span class="mut xs">' + esc(r.regles.format.nom) + ' · ' + hm(r.fin) + '</span></span><button class="b l s" data-res="' + r.id + '">Corriger</button></div>';
  }).join('') + '</div>';
  c.innerHTML = h;
  if ($('dfi-tirer')) $('dfi-tirer').onclick = function () { editeur(M().proposer(ctx(), {}, { mode: 'auto' }), {}); };
  if ($('dfi-main')) $('dfi-main').onclick = function () { editeur({ a: '', b: '', espace: '', format: '', config: '', ha: [], hb: [], regles: [], mode: 'manuel' }, { a: true, b: true, espace: true, format: true, config: true, ha: true, hb: true }); };
  if ($('dfi-tour')) $('dfi-tour').onclick = tourComplet;
  $('dfi-ecran').onclick = ecranCode;
  if ($('dfi-fin')) $('dfi-fin').onclick = function () {
    if (M().actives(ctx()).length && !confirm('Des matchs sont encore en cours. Terminer quand même ? (ils resteront à saisir)')) return;
    q(sb.from('defi_tournois').update({ statut: 'termine' }).eq('id', D.t.id)).then(function () { D.t.statut = 'termine'; toast('Tournoi terminé'); dessiner(); }).catch(err('Impossible'));
  };
  if ($('dfi-rouv')) $('dfi-rouv').onclick = function () { q(sb.from('defi_tournois').update({ statut: 'en_cours' }).eq('id', D.t.id)).then(function () { D.t.statut = 'en_cours'; dessiner(); }).catch(err('Impossible')); };
  all('[data-pause]', c).forEach(function (b) { b.onclick = function () { statutJoueur(b.dataset.pause, 'pause'); }; });
  all('[data-retour]', c).forEach(function (b) { b.onclick = function () { statutJoueur(b.dataset.retour, 'actif'); }; });
  all('[data-res]', c).forEach(function (b) { b.onclick = function () { resultat(b.dataset.res); }; });
  all('[data-val]', c).forEach(function (b) { b.onclick = function () { agir(b.dataset.val, 'valider'); }; });
  all('[data-ann]', c).forEach(function (b) { b.onclick = function () { if (confirm('Annuler cette rencontre ? Les joueurs redeviennent disponibles.')) agir(b.dataset.ann, 'annuler'); }; });
  all('[data-reg]', c).forEach(function (b) { b.onclick = function () { var r = D.ren.filter(function (x) { return x.id === b.dataset.reg; })[0]; if (r) editeur(depuisRencontre(r), { a: true, b: true, espace: true, format: true, config: true, ha: true, hb: true }, r); }; });
}
function texteResultat(r) {
  if (r.issue === 'egalite') return 'Égalité';
  if (r.issue === 'sans') return 'Sans résultat';
  var g = r.vainqueur === 1 ? r.regles.noms.a : r.regles.noms.b;
  return (r.issue === 'abandon' ? 'Abandon, victoire de ' : 'Victoire de ') + g;
}
function carteEspace(e, X) {
  var r = M().actives(X).filter(function (x) { return x.espace_id === e.id; })[0];
  var lab = '<div class="rw sp"><h4>' + esc(M().codeEspace(e)) + '</h4><span class="mut xs">' + esc(M().libelleEspace(e)) + '</span></div>';
  if (!r) return '<div class="esp libre">' + lab + '<span class="mut sm">' + (M().espaceLibre(X, e) ? 'Libre' : 'Bloqué : terrain entier ou espace voisin occupé') + '</span></div>';
  var g = r.regles, pa = part(r.a), pb = part(r.b);
  return '<div class="esp' + (r.statut === 'a_valider' ? ' att' : '') + '">' + lab +
    '<div class="vs">' + pill(g.niveaux.a) + ' ' + esc(nomCourt(pa) || g.noms.a) + '<br>' + pill(g.niveaux.b) + ' ' + esc(nomCourt(pb) || g.noms.b) + '</div>' +
    '<span class="sm"><b>' + esc(g.format.nom) + '</b> · ' + esc(g.config.nom) + (g.regles && g.regles.length ? ' · ' + g.regles.map(function (x) { return esc(x.nom); }).join(', ') : '') + '</span>' +
    (g.ha.length ? '<span class="sm">' + esc(g.noms.a) + ' : ' + hTag(g.ha) + '</span>' : '') + (g.hb.length ? '<span class="sm">' + esc(g.noms.b) + ' : ' + hTag(g.hb) + '</span>' : '') +
    (r.statut === 'a_valider' ? '<span class="alerte">Proposée depuis l\'écran : à valider</span><div class="rw"><button class="b ok s" data-val="' + r.id + '">Valider</button><button class="b ko s" data-ann="' + r.id + '">Refuser</button></div>' :
      '<div class="rw sp"><span class="chrono" data-depuis="' + (+new Date(r.debut || Date.now())) + '">0:00</span><span class="rw"><button class="b s" data-res="' + r.id + '">Résultat</button><button class="b l s" data-reg="' + r.id + '">Règles</button><button class="b ko s" data-ann="' + r.id + '">Annuler</button></span></div>') + '</div>';
}
function statutJoueur(id, st) { q(sb.from('defi_participants').update({ statut: st }).eq('id', id)).then(function () { return rafraichir(); }).then(dessiner).catch(err('Impossible')); }
function agir(id, action, data) { return q(sb.rpc('defi_agir', { p_id: id, p_action: action, p_data: data || null })).then(function () { return rafraichir(); }).then(dessiner).catch(err('Impossible')); }
function depuisRencontre(r) {
  var g = r.regles;
  return { a: r.a, b: r.b, espace: r.espace_id, format: g.format.id, config: g.config.id, ha: g.ha.map(function (x) { return x.id; }), hb: g.hb.map(function (x) { return x.id; }), regles: (g.regles || []).map(function (x) { return x.id; }), mode: r.mode };
}

// Éditeur de rencontre : chaque élément peut être tiré ou choisi ; un élément choisi est verrouillé (🔒) et n'est pas retiré
function editeur(prop, verrous, rencontre) {
  if (prop && prop.erreur) { toast(prop.erreur); if (!rencontre) prop = { a: '', b: '', espace: '', format: '', config: '', ha: [], hb: [], regles: [], mode: 'manuel' }; }
  var P = copie(prop), V = copie(verrous) || {}, X = ctx(), enCours = !!rencontre;
  var fermer = modal('<div id="ed"></div>');
  var dlg = document.querySelector('.dfi-ov #ed');
  var autres = function () { return enCours ? Object.assign({}, X, { rencontres: X.rencontres.filter(function (r) { return r.id !== rencontre.id; }) }) : X; };
  var dessinerEd = function () {
    var Y = autres(), pa = part(P.a), pb = part(P.b), ec = pa && pb ? M().ecart(pa.niveau, pb.niveau) : null;
    var dispo = D.parts.filter(function (p) { return p.statut === 'actif' && (!M().occupe(Y, p.id) || p.id === P.a || p.id === P.b); });
    var faible = pa && pb && ec ? (M().rang(pa.niveau) < M().rang(pb.niveau) ? 'a' : 'b') : null;
    var sel = function (k, opts, vide) { return '<div class="rw"><select class="i grow" data-f="' + k + '"><option value="">' + vide + '</option>' + opts + '</select>' + (enCours && (k === 'a' || k === 'b') ? '' : '<button class="lock' + (V[k] ? ' on' : '') + '" data-l="' + k + '" title="' + (V[k] ? 'Gardé au prochain tirage' : 'Sera retiré au prochain tirage') + '">' + (V[k] ? '🔒' : '🔓') + '</button>') + '</div>'; };
    var optP = function (cur) { return dispo.map(function (p) { return '<option value="' + p.id + '"' + (p.id === cur ? ' selected' : '') + '>' + esc(nomCourt(p)) + ' · ' + esc(p.niveau) + '</option>'; }).join(''); };
    var libres = D.esp.filter(function (e) { return e.actif && (M().espaceLibre(Y, e) || e.id === P.espace); });
    var cfgs = pa && pb ? M().configsPossibles(Y, pa.niveau, pb.niveau) : M().catalogue(Y, 'config');
    var hList = function (cote) {
      var p = cote === 'a' ? pa : pb; if (!p) return [];
      var type = ec === 0 ? 'contrainte' : faible === cote ? 'bonus' : 'malus';
      return M().catalogue(Y, type).filter(function (c) { return M().pourNiveau(c, p.niveau); });
    };
    var hSel = function (cote) {
      var cur = (P['h' + cote] || []).map(function (id) { var x = item(id); return x ? { type: x.type, nom: x.nom, description: x.description } : { type: '?', nom: '?' }; });
      var l = hList(cote), p = cote === 'a' ? pa : pb;
      return '<div class="stack" style="--g:4px"><span class="sm"><b>' + esc(p ? nomCourt(p) : 'Joueur ' + cote.toUpperCase()) + '</b> ' + (ec === null ? '' : ec === 0 ? '<span class="mut xs">contrainte facultative (1 max.)</span>' : faible === cote ? '<span class="mut xs">reçoit les bonus</span>' : '<span class="mut xs">reçoit les malus</span>') + '</span>' +
        '<div class="rw">' + hTag(cur, cote) + (l.length ? '<select class="i" data-hadd="' + cote + '" style="width:auto;min-height:32px"><option value="">＋ ajouter</option>' + l.map(function (x) { return '<option value="' + x.id + '">' + esc(x.nom) + '</option>'; }).join('') + '</select>' : '') + '</div></div>';
    };
    var rg = M().catalogue(Y, 'regle');
    var verif = pa && pb ? M().verifier(Y, P) : '';
    dlg.innerHTML = '<h3>' + (enCours ? 'Modifier les règles du match' : P.mode === 'manuel' ? 'Composer une rencontre' : 'Nouvelle rencontre') + '</h3><div class="stack">' +
      (enCours ? '<div class="alerte">Le changement est noté dans l\'historique du match.</div>' : '') +
      '<div class="rw"><label class="k grow">Joueur A' + sel('a', optP(P.a), '— Choisir —') + '</label><label class="k grow">Joueur B' + sel('b', optP(P.b), '— Choisir —') + '</label></div>' +
      (ec !== null ? '<span class="sm">' + pill(pa.niveau) + ' contre ' + pill(pb.niveau) + ' · écart <b>' + ec + '</b>' + (ec ? ' → ' + ec + ' bonus ou malus' : ' → pas de handicap automatique') + '</span>' : '') +
      '<div class="rw"><label class="k grow">Espace' + sel('espace', libres.map(function (e) { return '<option value="' + e.id + '"' + (e.id === P.espace ? ' selected' : '') + '>' + esc(M().codeEspace(e) + ' · ' + M().libelleEspace(e)) + '</option>'; }).join(''), '— Choisir —') + '</label>' +
      '<label class="k grow">Format de score' + sel('format', M().catalogue(Y, 'format').map(function (f) { return '<option value="' + f.id + '"' + (f.id === P.format ? ' selected' : '') + '>' + esc(f.nom) + '</option>'; }).join(''), '— Choisir —') + '</label></div>' +
      '<label class="k">Configuration de jeu' + sel('config', cfgs.map(function (f) { return '<option value="' + f.id + '"' + (f.id === P.config ? ' selected' : '') + '>' + esc(f.nom) + '</option>'; }).join(''), '— Choisir —') + '</label>' +
      '<div class="sect" style="margin-top:4px">Bonus et malus <button class="lock' + (V.ha ? ' on' : '') + '" data-l="h" style="margin-left:6px">' + (V.ha ? '🔒' : '🔓') + '</button></div>' +
      '<div class="rw" style="align-items:flex-start"><div class="grow">' + hSel('a') + '</div><div class="grow">' + hSel('b') + '</div></div>' +
      (rg.length ? '<label class="k">Règles spécifiques et matériel (facultatif)<div class="rw">' + rg.map(function (x) { return '<label class="c"><input type="checkbox" data-rg="' + x.id + '"' + ((P.regles || []).indexOf(x.id) >= 0 ? ' checked' : '') + '> ' + esc(x.nom) + '</label>'; }).join('') + '</div></label>' : '') +
      (P.alerteFin ? '<div class="alerte">Attention : ce format risque de dépasser l\'heure de fin du tournoi.</div>' : '') +
      (verif ? '<div class="alerte">' + esc(verif) + '</div>' : '') +
      '<div class="rw sp"><button class="b l" data-x>Fermer</button><span class="rw">' + (enCours ? '' : '<button class="b g" id="ed-rel">🎲 Relancer</button>') + '<button class="b ok" id="ed-go"' + (verif || !pa || !pb ? ' disabled' : '') + '>' + (enCours ? 'Enregistrer' : 'Lancer le match') + '</button></span></div></div>';
    all('[data-f]', dlg).forEach(function (s) {
      s.onchange = function () {
        var k = s.dataset.f; P[k] = s.value; V[k] = !!s.value;
        if (k === 'a' || k === 'b') { if (!V.ha) { var x = part(P.a), y = part(P.b); var h = x && y ? M().handicaps(autres(), x, y, R().repartition) : null; P.ha = h ? h.ha : []; P.hb = h ? h.hb : []; } if (P.config && !V.config) P.config = ''; if (!P.config) { var pa2 = part(P.a), pb2 = part(P.b); var cf = pa2 && pb2 ? M().configsPossibles(autres(), pa2.niveau, pb2.niveau) : []; if (cf.length) P.config = cf[0].id; } }
        P.alerteFin = M().alerteFin(ctx(), P.format);
        dessinerEd();
      };
    });
    all('[data-l]', dlg).forEach(function (b) { b.onclick = function () { var k = b.dataset.l; if (k === 'h') { V.ha = V.hb = !V.ha; } else V[k] = !V[k]; dessinerEd(); }; });
    all('[data-hx]', dlg).forEach(function (b) { b.onclick = function () { var v = b.dataset.hx.split(':'); P['h' + v[0]].splice(+v[1], 1); V.ha = V.hb = true; dessinerEd(); }; });
    all('[data-hadd]', dlg).forEach(function (s) { s.onchange = function () { if (!s.value) return; var k = 'h' + s.dataset.hadd; P[k] = (P[k] || []).concat([s.value]); V.ha = V.hb = true; dessinerEd(); }; });
    all('[data-rg]', dlg).forEach(function (i) { i.onchange = function () { P.regles = all('[data-rg]', dlg).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.rg; }); V.regles = true; }; });
    if ($('ed-rel')) $('ed-rel').onclick = function () {
      var ver = {}; ['a', 'b', 'espace', 'format', 'config', 'regles'].forEach(function (k) { if (V[k] && P[k] && (!Array.isArray(P[k]) || k === 'regles')) ver[k] = P[k]; });
      if (V.ha) { ver.ha = P.ha; ver.hb = P.hb; }
      var np = M().proposer(ctx(), ver, { mode: P.mode === 'manuel' ? 'manuel' : 'auto' });
      if (np.erreur) { toast(np.erreur); return; }
      np.mode = P.mode === 'manuel' ? 'manuel' : 'auto'; P = np; dessinerEd();
    };
    $('ed-go').onclick = function () {
      var b = this; b.disabled = true;
      var data = { a: P.a, b: P.b, espace: P.espace, format: P.format, config: P.config, ha: P.ha || [], hb: P.hb || [], regles: P.regles || [], mode: P.mode || 'manuel' };
      var p = enCours ? q(sb.rpc('defi_agir', { p_id: rencontre.id, p_action: 'regles', p_data: data })) : q(sb.rpc('defi_lancer', { p_tournoi: D.t.id, p: data }));
      p.then(function () { fermer(); toast(enCours ? 'Règles modifiées' : 'C\'est parti : ' + M().codeEspace(D.esp.filter(function (e) { return e.id === P.espace; })[0])); if (D.t.statut === 'brouillon') D.t.statut = 'en_cours'; return rafraichir(); })
        .then(dessiner).catch(function (e) { b.disabled = false; toast(e && e.message ? e.message : 'Lancement impossible'); rafraichir().then(function () { X = ctx(); dessinerEd(); }); });
    };
  };
  dessinerEd();
}
function tourComplet() {
  var l = M().tour(ctx(), { mode: 'auto' });
  if (!l.length) { toast(M().proposer(ctx()).erreur || 'Aucune rencontre possible'); return; }
  var fermer = modal('<div id="tc"></div>'), box = document.querySelector('.dfi-ov #tc');
  var dess = function () {
    box.innerHTML = '<h3>Tour complet · ' + l.length + ' rencontre' + (l.length > 1 ? 's' : '') + '</h3><div class="stack" style="--g:6px">' + l.map(function (p) {
      var pa = part(p.a), pb = part(p.b), e = D.esp.filter(function (x) { return x.id === p.espace; })[0];
      var hs = function (ids) { return hTag(ids.map(function (id) { return item(id) || {}; })); };
      return '<div class="card" style="padding:10px"><b>' + esc(M().codeEspace(e)) + '</b> · ' + pill(pa.niveau) + ' ' + esc(nomCourt(pa)) + ' – ' + pill(pb.niveau) + ' ' + esc(nomCourt(pb)) + '<br><span class="sm">' + esc((item(p.format) || {}).nom) + ' · ' + esc((item(p.config) || {}).nom) + '</span> ' + hs(p.ha) + ' ' + hs(p.hb) + '</div>';
    }).join('') + '</div><div class="rw sp" style="margin-top:10px"><button class="b l" data-x>Fermer</button><span class="rw"><button class="b g" id="tc-r">🎲 Relancer le tour</button><button class="b ok" id="tc-go">Lancer les ' + l.length + ' rencontres</button></span></div>';
    $('tc-r').onclick = function () { l = M().tour(ctx(), { mode: 'auto' }); dess(); };
    $('tc-go').onclick = function () {
      this.disabled = true; var ok = 0, ko = [];
      l.reduce(function (p, x) { return p.then(function () { return q(sb.rpc('defi_lancer', { p_tournoi: D.t.id, p: x })).then(function () { ok++; }).catch(function (e) { ko.push(e.message); }); }); }, Promise.resolve())
        .then(function () { fermer(); toast(ok + ' rencontre(s) lancée(s)' + (ko.length ? ' · ' + ko.length + ' refusée(s) : ' + ko[0] : '')); return rafraichir(); }).then(dessiner);
    };
  };
  dess();
}
function resultat(id) {
  var r = D.ren.filter(function (x) { return x.id === id; })[0]; if (!r) return;
  var g = r.regles, ch = { issue: r.issue || '', v: r.vainqueur || null };
  var e = envoiDe(D.t.id);
  modal('<div id="rs"></div>', function (dlg, fermer) {
    var box = dlg.querySelector('#rs');
    var opt = function (issue, v, txt) { var on = ch.issue === issue && (ch.v || null) === (v || null); return '<button class="b ' + (on ? 'n' : 'l') + '" data-is="' + issue + ':' + (v || '') + '">' + esc(txt) + '</button>'; };
    var d = function () {
      box.innerHTML = '<h3>Résultat</h3><div class="stack"><span class="sm">' + esc(g.noms.a) + ' contre ' + esc(g.noms.b) + ' · ' + esc(g.format.nom) + '</span>' +
        (e ? '<div class="alerte">Points déjà envoyés à Tweener : annule l\'envoi (onglet Points) pour corriger.</div>' : '') +
        '<div class="rw">' + opt('victoire', 1, g.noms.a + ' gagne') + opt('victoire', 2, g.noms.b + ' gagne') + '</div>' +
        '<div class="rw">' + opt('egalite', null, 'Égalité') + opt('abandon', 2, 'Abandon de ' + g.noms.a) + opt('abandon', 1, 'Abandon de ' + g.noms.b) + opt('sans', null, 'Sans résultat') + '</div>' +
        '<label class="k">Score (facultatif)<input class="i" id="rs-s" maxlength="40" value="' + esc(r.score || '') + '" placeholder="Ex. 7-5"></label>' +
        '<div class="rw sp"><button class="b l" data-x>Fermer</button><button class="b ok" id="rs-ok"' + (!ch.issue || e ? ' disabled' : '') + '>Enregistrer</button></div></div>';
      all('[data-is]', box).forEach(function (b) { b.onclick = function () { var v = b.dataset.is.split(':'); ch.issue = v[0]; ch.v = v[1] ? +v[1] : null; var s = $('rs-s').value; d(); $('rs-s').value = s; }; });
      $('rs-ok').onclick = function () {
        this.disabled = true;
        q(sb.rpc('defi_saisir', { p_id: r.id, p_issue: ch.issue, p_vainqueur: ch.v, p_score: $('rs-s').value, p_version: r.version }))
          .then(function () { fermer(); toast('Résultat enregistré'); return rafraichir(); }).then(dessiner).catch(function (x) { toast(x.message || 'Enregistrement impossible'); rafraichir().then(dessiner); fermer(); });
      };
    };
    d();
  });
}
function ecranCode() {
  q(sb.rpc('defi_code_ecran', { p_tournoi: D.t.id })).then(function (code) {
    var lien = location.origin + '/app/ecran-defi.html';
    modal('<h3>Écran du club</h3><div class="stack" style="text-align:center"><span class="sm">Sur la TV ou la tablette, ouvre <b>' + esc(lien.replace(/^https?:\/\//, '')) + '</b> et tape ce code (valable 15 minutes) :</span>' +
      '<div class="big">' + esc(code) + '</div><span class="sm">Code enseignant sur l\'écran (résultats, pauses, annulations) : <b>' + esc(D.t.pin) + '</b></span>' +
      '<span class="mut xs">L\'écran reste ensuite relié à ce tournoi. Les joueurs n\'ont rien à installer sur leur téléphone.</span>' +
      '<div class="rw" style="justify-content:center"><a class="b n" href="' + esc(lien) + '?code=' + esc(code) + '" target="_blank" rel="noopener">Ouvrir sur cet appareil</a><button class="b l" data-x>Fermer</button></div></div>');
  }).catch(err('Code impossible'));
}

// ---------- Joueurs ----------
function joueurs(c) {
  var nivs = M().NIVEAUX, enMatch = function (id) { return D.ren.some(function (r) { return (r.a === id || r.b === id) && r.statut !== 'annulee'; }); };
  c.innerHTML = '<div class="card stack"><b>Ajouter des joueurs</b><input class="i" id="j-r" placeholder="Chercher un adhérent (prénom ou nom)…" autocomplete="off"><div id="j-rr" class="stack" style="--g:4px"></div>' +
    '<div class="rw"><select class="i" id="j-niv" style="width:auto"><option value="">Ajouter tout un niveau…</option>' + nivs.map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select>' +
    (D.t.evenement_id ? '<button class="b l s" id="j-ev">Ajouter les « Je participe » de l\'événement</button>' : '') + '<button class="b l s" id="j-inv">＋ Invité</button></div>' +
    '<span class="mut xs">Le niveau d\'un joueur vaut pour ce tournoi seulement : sa fiche n\'est pas modifiée. Sans niveau de balle (adulte…), choisis-en un.</span></div>' +
    '<div class="sect">Participants · ' + D.parts.length + '</div>' +
    (D.parts.length ? '<div class="card"><table class="tb"><thead><tr><th>Joueur</th><th>Niveau</th><th>État</th><th>Écran</th><th></th></tr></thead><tbody>' +
      D.parts.slice().sort(function (a, b) { return M().rang(a.niveau) - M().rang(b.niveau) || a.prenom.localeCompare(b.prenom, 'fr'); }).map(function (p) {
        var au = p.permissions && p.permissions.choix_adversaire != null ? (p.permissions.choix_adversaire ? 'libre' : 'tirage') : '';
        return '<tr><td>' + esc(nomP(p)) + (p.personne_id ? '' : ' <span class="mut xs">invité</span>') + '</td><td><select class="i" data-jn="' + p.id + '" style="min-height:32px;width:auto">' + nivs.map(function (n) { return '<option' + (n === p.niveau ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></td>' +
          '<td><select class="i" data-js="' + p.id + '" style="min-height:32px;width:auto"><option value="actif"' + (p.statut === 'actif' ? ' selected' : '') + '>Disponible</option><option value="pause"' + (p.statut === 'pause' ? ' selected' : '') + '>En pause</option><option value="parti"' + (p.statut === 'parti' ? ' selected' : '') + '>Parti</option></select></td>' +
          '<td><select class="i" data-ja="' + p.id + '" style="min-height:32px;width:auto" title="Ce que ce joueur peut choisir sur l\'écran"><option value="">Réglage du tournoi</option><option value="libre"' + (au === 'libre' ? ' selected' : '') + '>Choisit tout</option><option value="tirage"' + (au === 'tirage' ? ' selected' : '') + '>Tirage seulement</option></select></td>' +
          '<td class="r">' + (enMatch(p.id) ? '' : '<button class="b ko s" data-jx="' + p.id + '">Retirer</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="card mut">Aucun joueur pour le moment.</div>');
  var ajouter = function (rows) {
    rows = rows.filter(function (x) { return !x.personne_id || !D.parts.some(function (p) { return p.personne_id === x.personne_id; }); });
    if (!rows.length) { toast('Déjà dans le tournoi'); return; }
    q(sb.from('defi_participants').insert(rows.map(function (x) { return Object.assign({ tournoi_id: D.t.id }, x); }))).then(function () { toast(rows.length + ' joueur(s) ajouté(s)'); return rafraichir(); }).then(dessiner).catch(err('Ajout impossible'));
  };
  var PERS = null, pers = function () { return PERS ? Promise.resolve(PERS) : q(sb.rpc('defi_joueurs', { p_evenement: D.t.evenement_id || null })).then(function (l) { PERS = l || []; return PERS; }); };
  $('j-r').oninput = function () {
    var t = this.value.trim().toLowerCase(), rr = $('j-rr');
    if (t.length < 2) { rr.innerHTML = ''; return; }
    pers().then(function (l) {
      var x = l.filter(function (p) { return !D.parts.some(function (y) { return y.personne_id === p.id; }) && (p.prenom + ' ' + p.nom).toLowerCase().indexOf(t) >= 0; }).slice(0, 8);
      rr.innerHTML = x.map(function (p) {
        return '<div class="rw"><span class="grow">' + esc(p.prenom + ' ' + p.nom) + (p.niveau_club ? ' <span class="mut xs">' + esc(p.niveau_club) + '</span>' : '') + '</span><select class="i" data-an="' + p.id + '" style="width:auto;min-height:32px"><option value="">Niveau…</option>' +
          nivs.map(function (n) { return '<option' + (n === p.niveau_arena ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select><button class="b s" data-aj="' + p.id + '">Ajouter</button></div>';
      }).join('') || '<span class="mut xs">Personne ne correspond.</span>';
      all('[data-aj]', rr).forEach(function (b) {
        b.onclick = function () {
          var p = l.filter(function (y) { return y.id === b.dataset.aj; })[0], n = rr.querySelector('[data-an="' + p.id + '"]').value;
          if (!n) { toast('Choisis un niveau pour ' + p.prenom); return; }
          ajouter([{ personne_id: p.id, prenom: p.prenom, nom: p.nom, niveau: n }]);
        };
      });
    });
  };
  $('j-niv').onchange = function () {
    var n = this.value; if (!n) return;
    pers().then(function (l) { ajouter(l.filter(function (p) { return p.niveau_arena === n; }).map(function (p) { return { personne_id: p.id, prenom: p.prenom, nom: p.nom, niveau: n }; })); });
  };
  if ($('j-ev')) $('j-ev').onclick = function () { pers().then(function (l) { var x = l.filter(function (p) { return p.oui; }); var sans = x.filter(function (p) { return !p.niveau_arena; }); ajouter(x.filter(function (p) { return p.niveau_arena; }).map(function (p) { return { personne_id: p.id, prenom: p.prenom, nom: p.nom, niveau: p.niveau_arena }; })); if (sans.length) toast(sans.length + ' sans niveau de balle : ajoute-les un par un avec un niveau'); }); };
  $('j-inv').onclick = function () {
    modal('<h3>Ajouter un invité</h3><div class="stack"><div class="rw"><label class="k grow">Prénom<input class="i" id="iv-p" maxlength="60"></label><label class="k grow">Nom<input class="i" id="iv-n" maxlength="60"></label></div>' +
      '<label class="k">Niveau pour ce tournoi<select class="i" id="iv-l">' + nivs.map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select></label><span class="mut xs">Un invité joue normalement mais ne reçoit aucun point Tweener.</span>' +
      '<div class="rw sp"><button class="b l" data-x>Annuler</button><button class="b" id="iv-ok">Ajouter</button></div></div>', function (dlg, fermer) {
      dlg.querySelector('#iv-ok').onclick = function () { var p = dlg.querySelector('#iv-p').value.trim(); if (!p) { toast('Prénom manquant'); return; } fermer(); ajouter([{ prenom: p, nom: dlg.querySelector('#iv-n').value.trim() || null, niveau: dlg.querySelector('#iv-l').value }]); };
    });
  };
  all('[data-jn]', c).forEach(function (s) { s.onchange = function () { q(sb.from('defi_participants').update({ niveau: s.value }).eq('id', s.dataset.jn)).then(function () { return rafraichir(); }).then(function () { toast('Niveau mis à jour (pour ce tournoi)'); }).catch(err('Impossible')); }; });
  all('[data-js]', c).forEach(function (s) { s.onchange = function () { statutJoueur(s.dataset.js, s.value); }; });
  all('[data-ja]', c).forEach(function (s) {
    s.onchange = function () {
      var v = s.value, perm = v ? { choix_adversaire: v === 'libre', choix_format: v === 'libre', choix_espace: v === 'libre', choix_handicaps: v === 'libre' } : {};
      q(sb.from('defi_participants').update({ permissions: perm }).eq('id', s.dataset.ja)).then(function () { return rafraichir(); }).then(function () { toast('Autonomie sur l\'écran mise à jour'); }).catch(err('Impossible'));
    };
  });
  all('[data-jx]', c).forEach(function (b) { b.onclick = function () { q(sb.from('defi_participants').delete().eq('id', b.dataset.jx)).then(function () { return rafraichir(); }).then(dessiner).catch(err('Impossible')); }; });
}

// ---------- Espaces de jeu ----------
function espaces(c) {
  var cfgs = D.cat.filter(function (x) { return x.type === 'config' && !x.archive; });
  var occ = function (id) { return D.ren.some(function (r) { return r.espace_id === id && M().ACTIFS.indexOf(r.statut) >= 0; }); };
  var terr = []; D.esp.forEach(function (e) { if (terr.indexOf(e.terrain) < 0) terr.push(e.terrain); });
  c.innerHTML = '<div class="card stack"><b>Ajouter un terrain</b><div class="rw"><input class="i grow" id="e-t" list="e-tl" placeholder="Terrain (ex. Couvert 1)"><datalist id="e-tl">' + TERRAINS.map(function (t) { return '<option value="' + esc(t) + '">'; }).join('') + '</datalist>' +
    '<select class="i" id="e-n" style="width:auto"><option value="0">Terrain entier</option>' + [2, 3, 4, 5, 6].map(function (n) { return '<option value="' + n + '">Découpé en ' + n + ' espaces</option>'; }).join('') + '</select><button class="b" id="e-ok">Ajouter</button></div>' +
    '<span class="mut xs">Chaque espace a son numéro (ex. C1-2). Un terrain entier et ses espaces ne peuvent jamais être occupés en même temps. Ce n\'est pas une réservation ADOC.</span></div>' +
    (terr.length ? terr.map(function (t) {
      return '<div class="sect">' + esc(t) + '</div><div class="stack" style="--g:6px">' + D.esp.filter(function (e) { return e.terrain === t; }).map(function (e) {
        return '<div class="card stack" style="--g:6px;padding:10px"><div class="rw sp"><b>' + esc(M().codeEspace(e)) + ' · ' + esc(M().libelleEspace(e)) + '</b><span class="rw"><label class="c"><input type="checkbox" data-ea="' + e.id + '"' + (e.actif ? ' checked' : '') + '> Utilisé</label>' +
          (occ(e.id) ? '<span class="mut xs">match en cours</span>' : '<button class="b ko s" data-ex="' + e.id + '">Supprimer</button>') + '</span></div>' +
          '<div class="rw"><span class="mut xs">Configurations possibles :</span>' + cfgs.map(function (x) { var on = !e.configs.length || e.configs.indexOf(x.id) >= 0; return '<label class="c" style="min-height:26px"><input type="checkbox" data-ec="' + e.id + ':' + x.id + '"' + (on ? ' checked' : '') + '> ' + esc(x.nom) + '</label>'; }).join('') + '</div></div>';
      }).join('') + '</div>';
    }).join('') : '<div class="card mut" style="margin-top:12px">Aucun espace de jeu. Ajoute au moins un terrain.</div>');
  $('e-ok').onclick = function () {
    var t = $('e-t').value.trim(), n = +$('e-n').value; if (!t) { toast('Indique le terrain'); return; }
    var deja = D.esp.filter(function (e) { return e.terrain === t; }).map(function (e) { return e.numero; }), rows = [];
    if (!n) { if (deja.indexOf(0) < 0) rows.push({ tournoi_id: D.t.id, terrain: t, numero: 0, ordre: D.esp.length }); }
    else for (var i = 1; i <= n; i++) if (deja.indexOf(i) < 0) rows.push({ tournoi_id: D.t.id, terrain: t, numero: i, ordre: D.esp.length + i });
    if (!rows.length) { toast('Déjà ajouté'); return; }
    q(sb.from('defi_espaces').insert(rows)).then(function () { return q(sb.from('defi_espaces').select('*').eq('tournoi_id', D.t.id).order('ordre').order('terrain').order('numero')); }).then(function (l) { D.esp = l || []; dessiner(); }).catch(err('Ajout impossible'));
  };
  var majE = function (id, champs) { return q(sb.from('defi_espaces').update(champs).eq('id', id)).then(function () { D.esp.forEach(function (e) { if (e.id === id) Object.assign(e, champs); }); }).catch(err('Impossible')); };
  all('[data-ea]', c).forEach(function (i) { i.onchange = function () { majE(i.dataset.ea, { actif: i.checked }); }; });
  all('[data-ec]', c).forEach(function (i) {
    i.onchange = function () {
      var id = i.dataset.ec.split(':')[0], l = all('[data-ec^="' + id + ':"]', c).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.ec.split(':')[1]; });
      majE(id, { configs: l.length === cfgs.length ? [] : l });
    };
  });
  all('[data-ex]', c).forEach(function (b) { b.onclick = function () { q(sb.from('defi_espaces').delete().eq('id', b.dataset.ex)).then(function () { D.esp = D.esp.filter(function (e) { return e.id !== b.dataset.ex; }); dessiner(); }).catch(err('Impossible')); }; });
}

// ---------- Réglages ----------
function reglagesV(c) {
  var t = D.t, rg = R(), brut = t.reglages || {};
  var liste = function (type, cle, txt) {
    var l = D.cat.filter(function (x) { return (Array.isArray(type) ? type.indexOf(x.type) >= 0 : x.type === type) && !x.archive && x.actif; }), sel = rg[cle] || [];
    return '<details class="card"><summary style="cursor:pointer;font-weight:600">' + txt + ' <span class="mut xs">' + (sel.length ? sel.length + ' retenu(s)' : 'tous') + '</span></summary><div class="stack" style="--g:2px;margin-top:8px">' +
      '<span class="mut xs">Rien de coché = tout le catalogue actif.</span>' + l.map(function (x) { return '<label class="c"><input type="checkbox" data-lst="' + cle + '" value="' + x.id + '"' + (sel.indexOf(x.id) >= 0 ? ' checked' : '') + '> ' + (Array.isArray(type) ? '<span class="tag ' + (x.type === 'bonus' ? 'bo' : x.type === 'malus' ? 'ma' : 'co') + '">' + x.type + '</span> ' : '') + esc(x.nom) + (x.niveaux && x.niveaux.length && x.type === 'config' ? ' <span class="mut xs">' + esc(x.niveaux.join(', ')) + '</span>' : '') + '</label>'; }).join('') + '</div></details>';
  };
  var radio = function (nom, opts, cur) { return '<div class="rw">' + Object.keys(opts).map(function (k) { return '<label class="c"><input type="radio" name="' + nom + '" value="' + k + '"' + (cur === k ? ' checked' : '') + '> ' + opts[k] + '</label>'; }).join('') + '</div>'; };
  c.innerHTML = '<div class="stack">' +
    '<div class="card stack"><b>Le tournoi</b><label class="k">Titre<input class="i" id="r-t" maxlength="80" value="' + esc(t.titre) + '"></label>' +
    '<div class="rw"><label class="k grow">Date<input class="i" type="date" id="r-j" value="' + esc(t.jour) + '"></label><label class="k grow">Fin prévue<input class="i" type="time" id="r-f" value="' + (t.fin_prevue ? hm(t.fin_prevue).replace('h', ':') : '') + '"></label>' +
    '<label class="k grow">Contexte<select class="i" id="r-c">' + Object.keys(CONTEXTES).map(function (k) { return '<option value="' + k + '"' + (t.contexte === k ? ' selected' : '') + '>' + CONTEXTES[k] + '</option>'; }).join('') + '</select></label></div>' +
    '<label class="k">Événement lié (facultatif : pour reprendre les « Je participe »)<select class="i" id="r-e"><option value="">Aucun</option></select></label></div>' +
    '<div class="card stack"><b>Niveaux et handicaps</b><label class="k">Écart de niveau maximal<select class="i" id="r-ec" style="width:auto">' + [0, 1, 2, 3, 4, 5].map(function (n) { return '<option' + (n === rg.ecart_max ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' +
    '<span class="k">Répartition des bonus et malus (total = écart de niveau)</span>' + radio('r-rp', M().REPARTITIONS, rg.repartition) +
    '<span class="mut xs">Écart impair en répartition équilibrée : l\'unité en plus est un bonus pour le moins avancé. Tu peux toujours modifier à la main avant de lancer.</span></div>' +
    '<div class="card stack"><b>Tirage et rotation</b><span class="k">Tirage</span>' + radio('r-ti', { intelligent: 'Intelligent (moins de matchs, attente, nouveaux adversaires)', hasard: 'Hasard pur parmi les possibilités' }, rg.tirage) +
    '<span class="k">Rotation</span>' + radio('r-ro', { continu: 'En continu, dès qu\'un espace se libère', collectif: 'Par tours collectifs' }, rg.rotation) + '</div>' +
    liste('format', 'formats', 'Formats de score retenus') + liste('config', 'configs', 'Configurations de jeu retenues') + liste(['bonus', 'malus', 'contrainte'], 'handicaps', 'Bonus, malus et contraintes retenus') +
    '<div class="card stack"><b>Écran du club</b><span class="mut xs">Les joueurs n\'utilisent pas leur téléphone : tout passe par l\'écran (TV ou tablette). Sur l\'écran, un joueur peut :</span>' +
    [['choix_adversaire', 'choisir son adversaire'], ['choix_format', 'choisir le format'], ['choix_espace', 'choisir l\'espace'], ['choix_handicaps', 'choisir les bonus et malus'], ['saisie_resultat', 'saisir le résultat (sinon : code enseignant)']].map(function (x) { return '<label class="c"><input type="checkbox" data-ecr="' + x[0] + '"' + (rg.ecran[x[0]] ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') +
    '<span class="k">Rencontre lancée depuis l\'écran</span>' + radio('r-va', { auto: 'Démarre tout de suite', enseignant: 'Doit être validée par l\'enseignant' }, rg.validation) +
    '<div class="rw"><span class="sm">Code enseignant sur l\'écran : <b>' + esc(t.pin) + '</b></span><button class="b l s" id="r-pin">Nouveau code</button></div></div>' +
    '<div class="card stack"><b>Points</b><label class="c"><input type="checkbox" id="r-cl"' + (rg.classement ? ' checked' : '') + '> Afficher un classement du tournoi</label>' +
    '<label class="c"><input type="checkbox" id="r-pt"' + (brut.points_tweener ? ' checked' : '') + '> Les points de ce tournoi pourront être ajoutés au classement Tweener</label><span class="mut xs">Barème, export Excel et envoi : onglet « Points et export ».</span></div>' +
    '<div class="rw sp"><span class="rw"><button class="b l" id="r-mod">' + (t.modele ? 'Créer un tournoi depuis ce modèle' : 'Enregistrer comme modèle') + '</button><button class="b l" id="r-dup">Dupliquer</button><button class="b ko" id="r-sup">' + (t.modele ? 'Supprimer le modèle' : 'Archiver') + '</button></span><button class="b ok" id="r-ok">Enregistrer les réglages</button></div></div>';
  q(sb.from('evenements').select('id, titre, debut, type').gte('debut', new Date(Date.now() - 30 * 864e5).toISOString()).lte('debut', new Date(Date.now() + 90 * 864e5).toISOString()).order('debut').limit(120)).then(function (l) {
    var s = $('r-e'); if (!s) return;
    s.innerHTML = '<option value="">Aucun</option>' + (l || []).map(function (e) { return '<option value="' + e.id + '"' + (e.id === t.evenement_id ? ' selected' : '') + '>' + esc(e.titre) + ' · ' + esc(new Date(e.debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })) + '</option>'; }).join('');
  }).catch(function () { });
  var val = function (n) { var x = c.querySelector('input[name="' + n + '"]:checked'); return x ? x.value : null; };
  $('r-ok').onclick = function () {
    var reg = Object.assign({}, brut, {
      ecart_max: +$('r-ec').value, repartition: val('r-rp'), tirage: val('r-ti'), rotation: val('r-ro'), validation: val('r-va'), classement: $('r-cl').checked, points_tweener: $('r-pt').checked,
      formats: all('[data-lst="formats"]', c).filter(function (i) { return i.checked; }).map(function (i) { return i.value; }),
      configs: all('[data-lst="configs"]', c).filter(function (i) { return i.checked; }).map(function (i) { return i.value; }),
      handicaps: all('[data-lst="handicaps"]', c).filter(function (i) { return i.checked; }).map(function (i) { return i.value; }),
      ecran: {}
    });
    all('[data-ecr]', c).forEach(function (i) { reg.ecran[i.dataset.ecr] = i.checked; });
    var j = $('r-j').value || t.jour, f = $('r-f').value;
    var champs = { titre: $('r-t').value.trim() || t.titre, jour: j, fin_prevue: f ? new Date(j + 'T' + f + ':00').toISOString() : null, contexte: $('r-c').value, evenement_id: $('r-e').value || null, reglages: reg };
    q(sb.from('defi_tournois').update(champs).eq('id', t.id)).then(function () { Object.assign(D.t, champs); toast('Réglages enregistrés'); dessiner(); }).catch(err('Enregistrement impossible'));
  };
  $('r-pin').onclick = function () { var p = ('000' + Math.floor(Math.random() * 10000)).slice(-4); q(sb.from('defi_tournois').update({ pin: p }).eq('id', t.id)).then(function () { D.t.pin = p; toast('Nouveau code enseignant : ' + p); dessiner(); }).catch(err('Impossible')); };
  $('r-mod').onclick = function () {
    var champs = t.modele ? { titre: t.titre.replace(/^Modèle\s*·\s*/, ''), jour: iso(), contexte: t.contexte } : { titre: ('Modèle · ' + t.titre).slice(0, 80), jour: t.jour, contexte: t.contexte };
    creerDepuis(t.id, champs, t.modele, !t.modele).then(function (id) { toast(t.modele ? 'Tournoi créé depuis le modèle' : 'Modèle enregistré'); return chargerBase().then(function () { ouvrir(id, t.modele ? 'joueurs' : 'reglages'); }); }).catch(err('Impossible'));
  };
  $('r-dup').onclick = function () { creerDepuis(t.id, { titre: (t.titre + ' (copie)').slice(0, 80), jour: iso(), contexte: t.contexte }, confirm('Reprendre aussi les joueurs ?'), t.modele).then(function (id) { return chargerBase().then(function () { ouvrir(id); }); }).catch(err('Impossible')); };
  $('r-sup').onclick = function () {
    if (envoiDe(t.id)) { toast('Points envoyés à Tweener : annule l\'envoi avant d\'archiver'); return; }
    if (!confirm(t.modele ? 'Supprimer ce modèle ?' : 'Archiver ce tournoi ? Il disparaît de la liste (l\'historique est gardé).')) return;
    (t.modele ? q(sb.from('defi_tournois').delete().eq('id', t.id)) : q(sb.from('defi_tournois').update({ archive: true }).eq('id', t.id)))
      .then(function () { D.t = null; D.vue = 'tournois'; return chargerBase(); }).then(dessiner).catch(err('Impossible'));
  };
}

// ---------- Points, classement, barème, export, envoi ----------
function pointsV(c) {
  var t = D.t, e = envoiDe(t.id), b = t.bareme || {}, X = ctx(), L = M().classement(X, b), rg = R();
  var fmts = D.cat.filter(function (x) { return x.type === 'format' && !x.archive; });
  var usage = {}; D.ren.forEach(function (r) { if (r.statut === 'terminee') usage[r.regles.format.id] = 1; });
  var enCours = M().actives(X).length, finis = D.ren.filter(function (r) { return r.statut === 'terminee'; }).length;
  var h = (rg.classement ? '<div class="card"><b>Classement du tournoi</b><table class="tb" style="margin-top:6px"><thead><tr><th>#</th><th>Joueur</th><th class="r">Matchs</th><th class="r">V</th><th class="r">D</th><th class="r">É</th><th class="r">Points</th></tr></thead><tbody>' +
    L.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td>' + pill(x.p.niveau) + ' ' + esc(nomP(x.p)) + (x.p.personne_id ? '' : ' <span class="mut xs">invité</span>') + '</td><td class="r">' + x.matchs + '</td><td class="r">' + x.v + '</td><td class="r">' + x.d + '</td><td class="r">' + x.e + '</td><td class="r"><b>' + x.pts + '</b></td></tr>'; }).join('') + '</tbody></table>' +
    '<span class="mut xs">Égalité = points de défaite pour les deux · abandon = victoire à l\'adversaire · sans résultat = 0.</span></div>' : '');
  h += '<div class="card stack"><b>Barème</b>' + (e ? '<div class="alerte">Barème figé : les points sont ' + (e.mode === 'import' ? 'importés' : 'envoyés') + '. Annule l\'envoi pour le modifier.</div>' : '') +
    '<table class="tb"><thead><tr><th>Format</th><th class="r">Victoire</th><th class="r">Défaite</th></tr></thead><tbody>' +
    fmts.filter(function (f) { return f.actif || usage[f.id]; }).map(function (f) { var x = (b.formats || {})[f.id] || []; return '<tr><td>' + esc(f.nom) + '</td><td class="r"><input class="i" type="number" min="0" step="0.5" style="width:80px" data-bv="' + f.id + '" value="' + esc(x[0] != null ? x[0] : f.points_v != null ? f.points_v : '') + '"' + (e ? ' disabled' : '') + '></td><td class="r"><input class="i" type="number" min="0" step="0.5" style="width:80px" data-bd="' + f.id + '" value="' + esc(x[1] != null ? x[1] : f.points_d != null ? f.points_d : '') + '"' + (e ? ' disabled' : '') + '></td></tr>'; }).join('') +
    '</tbody></table><label class="c"><input type="checkbox" id="b-pa"' + (b.participation ? ' checked' : '') + (e ? ' disabled' : '') + '> Ajouter aussi une participation Tweener à chaque joueur (à éviter si la séance est déjà comptée)</label>' +
    (e ? '' : '<div class="rw sp"><span class="rw"><select class="i" id="b-m" style="width:auto"><option value="">Appliquer un modèle de barème…</option>' + D.baremes.map(function (x) { return '<option value="' + x.id + '">' + esc(x.nom) + '</option>'; }).join('') + '</select><button class="b l s" id="b-sm">Enregistrer comme modèle</button></span><button class="b ok" id="b-ok">Enregistrer le barème</button></div>') + '</div>';
  h += '<div class="card stack"><b>Export et classement Tweener</b><span class="sm">' + finis + ' match(s) terminé(s)' + (enCours ? ' · <span class="vko">' + enCours + ' en cours</span>' : '') + '</span>' +
    '<div class="rw"><button class="b n" id="p-x">⬇ Exporter en Excel</button>' +
    (rg.points_tweener !== false && (t.reglages || {}).points_tweener ? (O.direction ? (e ? '<button class="b ko" id="p-an">Annuler l\'' + (e.mode === 'import' ? 'import' : 'envoi') + '</button>' : '<button class="b ok" id="p-env"' + (enCours || !finis ? ' disabled' : '') + '>Envoyer au classement Tweener</button>') : '<span class="mut xs">L\'envoi au classement Tweener est réservé à la direction.</span>') : '<span class="mut xs">Ce tournoi ne donne pas de points Tweener (onglet Réglages).</span>') + '</div>' +
    '<span class="mut xs">Vérifie l\'export avant d\'envoyer. Un tournoi ne peut être compté qu\'une fois (envoi ou import du fichier). L\'Excel contient aussi l\'onglet « Import Tweener » à déposer dans Gestion › CLOC\'ARENA › Tweener › Importer des points.</span></div>';
  c.innerHTML = h;
  if ($('b-ok')) $('b-ok').onclick = function () {
    var nb = Object.assign({}, b, { formats: {}, participation: $('b-pa').checked });
    all('[data-bv]', c).forEach(function (i) { var v = i.value, d = c.querySelector('[data-bd="' + i.dataset.bv + '"]').value; if (v !== '' || d !== '') nb.formats[i.dataset.bv] = [v === '' ? null : +v, d === '' ? null : +d]; });
    q(sb.from('defi_tournois').update({ bareme: nb }).eq('id', t.id)).then(function () { D.t.bareme = nb; toast('Barème enregistré'); dessiner(); }).catch(err('Impossible'));
  };
  if ($('b-m')) $('b-m').onchange = function () { var m = D.baremes.filter(function (x) { return x.id === $('b-m').value; })[0]; if (!m) return; q(sb.from('defi_tournois').update({ bareme: m.bareme }).eq('id', t.id)).then(function () { D.t.bareme = copie(m.bareme); toast('Barème « ' + m.nom + ' » appliqué'); dessiner(); }).catch(err('Impossible')); };
  if ($('b-sm')) $('b-sm').onclick = function () { var n = prompt('Nom du modèle de barème', t.titre); if (!n) return; q(sb.from('defi_baremes').insert({ nom: n.slice(0, 80), bareme: t.bareme || {} }).select('*').single()).then(function (x) { D.baremes.push(x); toast('Modèle enregistré'); dessiner(); }).catch(err('Impossible')); };
  $('p-x').onclick = exporter;
  if ($('p-env')) $('p-env').onclick = function () {
    if (!confirm('Envoyer les points de ce tournoi au classement Tweener ?')) return;
    this.disabled = true;
    q(sb.rpc('defi_envoyer', { p_tournoi: t.id })).then(function (r) { toast((r && r.matchs) + ' match(s) ajouté(s) au classement Tweener'); return chargerBase().then(function () { return chargerTournoi(t.id); }); }).then(dessiner).catch(function (x) { toast(x.message || 'Envoi impossible'); dessiner(); });
  };
  if ($('p-an')) $('p-an').onclick = function () {
    if (!confirm('Retirer du classement Tweener tous les points de ce tournoi ?')) return;
    q(sb.rpc('defi_annuler_envoi', { p_cle: e.cle })).then(function () { toast('Points retirés du classement Tweener'); return chargerBase().then(function () { return chargerTournoi(t.id); }); }).then(dessiner).catch(err('Annulation impossible'));
  };
}
function exporter() {
  var t = D.t, b = t.bareme || {}, X = ctx(), L = M().classement(X, b), fin = D.ren.filter(function (r) { return r.statut === 'terminee'; });
  var esp = function (id) { return M().codeEspace(D.esp.filter(function (e) { return e.id === id; })[0]); };
  var hs = function (l) { return (l || []).map(function (x) { return (x.type === 'bonus' ? '+ ' : x.type === 'malus' ? '- ' : '') + x.nom; }).join(', '); };
  var resT = function (r) { return texteResultat(r); };
  chargerXlsx().then(function (XLSX) {
    var wb = XLSX.utils.book_new();
    var s1 = [['Identifiant', 'Prénom', 'Nom', 'Niveau', 'Matchs', 'Victoires', 'Défaites', 'Égalités', 'Points']].concat(L.map(function (x) { return [x.p.personne_id || '(invité)', x.p.prenom, x.p.nom || '', x.p.niveau, x.matchs, x.v, x.d, x.e, x.pts]; }));
    var s2 = [['N°', 'Début', 'Fin', 'Espace', 'Joueur A', 'Niveau A', 'Joueur B', 'Niveau B', 'Format', 'Configuration', 'Handicaps A', 'Handicaps B', 'Règles', 'Résultat', 'Score', 'Points A', 'Points B']].concat(fin.map(function (r, i) {
      var g = r.regles, a = M().pointsRencontre(b, r, 1), bb = M().pointsRencontre(b, r, 2);
      return [i + 1, hm(r.debut), hm(r.fin), esp(r.espace_id), nomP(part(r.a)), g.niveaux.a, nomP(part(r.b)), g.niveaux.b, g.format.nom, g.config.nom, hs(g.ha), hs(g.hb), (g.regles || []).map(function (x) { return x.nom; }).join(', '), resT(r), r.score || '', a ? a.pts : 0, bb ? bb.pts : 0];
    }));
    var s3 = [['Clé', 'Titre', 'Date', 'N° match', 'Identifiant', 'Prénom', 'Nom', 'Côté', 'Format', 'Résultat', 'Points', 'Score', 'Vainqueur']];
    fin.forEach(function (r, i) {
      [[r.a, 1], [r.b, 2]].forEach(function (x) {
        var p = part(x[0]), o = M().pointsRencontre(b, r, x[1]);
        if (!p || !p.personne_id || !o) return;
        s3.push([t.id, t.titre, t.jour, i + 1, p.personne_id, p.prenom, p.nom || '', x[1], r.regles.format.nom, o.res, o.pts, r.score || '', r.vainqueur || '']);
      });
    });
    var s4 = [['Clé du tournoi', t.id], ['Titre', t.titre], ['Date', t.jour], ['Contexte', CONTEXTES[t.contexte]], ['Exporté le', new Date().toLocaleString('fr-FR')], ['Participation Tweener', b.participation ? 'oui' : 'non']];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s1), 'Points par joueur');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s2), 'Détail des matchs');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s3), 'Import Tweener');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s4), 'Infos');
    XLSX.writeFile(wb, 'tournoi-defi-' + t.jour + '-' + String(t.titre).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30) + '.xlsx');
  }).catch(function () { toast('Export impossible : vérifie la connexion'); });
}

// ---------- Catalogue (administrable sans code) ----------
function vueCatalogue(box) {
  var types = Object.keys(M().TYPES);
  box.innerHTML = '<div class="tabs2"><button data-v="tournois">Tournois</button><button class="on">Catalogue (bonus, malus, formats…)</button></div>' +
    '<div class="card mut sm">Ajoute, modifie ou archive à tout moment. Un élément déjà utilisé ne se supprime pas : il s\'archive, et les anciens matchs gardent son nom d\'origine. Les bonus et malus qui touchent le score sont de simples consignes affichées (pas de comptage en direct).</div>' +
    types.map(function (ty) {
      var l = D.cat.filter(function (x) { return x.type === ty; });
      return '<div class="sect rw sp"><span>' + esc(M().TYPES[ty]) + ' · ' + l.filter(function (x) { return !x.archive; }).length + '</span><button class="b s" data-add="' + ty + '">＋ Ajouter</button></div><div class="card"><table class="tb"><tbody>' +
        (l.length ? l.map(function (x) {
          return '<tr' + (x.archive || !x.actif ? ' style="opacity:.55"' : '') + '><td><b>' + esc(x.nom) + '</b>' + (x.archive ? ' <span class="mut xs">archivé</span>' : !x.actif ? ' <span class="mut xs">désactivé</span>' : '') + (x.description ? '<br><span class="mut xs">' + esc(x.description) + '</span>' : '') + '</td>' +
            '<td class="xs">' + (x.niveaux && x.niveaux.length ? x.niveaux.map(pill).join(' ') : ty === 'config' ? '<span class="mut">tous niveaux</span>' : '') + (x.effet_score ? ' <span class="tag">touche le score</span>' : '') + (x.cumulable ? ' <span class="tag">cumulable</span>' : '') +
            (ty === 'format' ? ' <span class="mut">' + (x.duree ? x.duree + ' min · ' : '') + (x.points_v != null ? x.points_v + '/' + x.points_d + ' pts' : '') + '</span>' : '') + '</td><td class="r"><button class="b l s" data-ed="' + x.id + '">Modifier</button></td></tr>';
        }).join('') : '<tr><td class="mut">Vide</td></tr>') + '</tbody></table></div>';
    }).join('');
  all('[data-v]', box).forEach(function (b) { b.onclick = function () { D.vue = b.dataset.v; dessiner(); }; });
  all('[data-add]', box).forEach(function (b) { b.onclick = function () { editerItem({ type: b.dataset.add, nom: '', description: '', niveaux: [], actif: true }); }; });
  all('[data-ed]', box).forEach(function (b) { b.onclick = function () { editerItem(item(b.dataset.ed)); }; });
}
function editerItem(x) {
  var ty = x.type, nouv = !x.id;
  modal('<h3>' + (nouv ? 'Ajouter' : 'Modifier') + ' · ' + esc(M().TYPES[ty]) + '</h3><div class="stack">' +
    '<label class="k">Nom<input class="i" id="it-n" maxlength="80" value="' + esc(x.nom) + '"></label>' +
    '<label class="k">Description (affichée aux joueurs)<textarea class="i" id="it-d" maxlength="400" rows="2">' + esc(x.description || '') + '</textarea></label>' +
    '<span class="k">' + (ty === 'config' ? 'Niveaux compatibles' : 'Réservé à certains niveaux (rien = tous)') + '</span><div class="rw">' + M().NIVEAUX.map(function (n) { return '<label class="c"><input type="checkbox" data-niv="' + n + '"' + ((x.niveaux || []).indexOf(n) >= 0 ? ' checked' : '') + '> ' + n + '</label>'; }).join('') + '</div>' +
    (ty === 'config' ? '<label class="k">Balle utilisée (rien = pas de règle de balle, ex. touch tennis)<select class="i" id="it-b"><option value="">—</option>' + ['Rouge', 'Orange', 'Vert', 'Jaune'].map(function (n) { return '<option' + (x.balle === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select><span class="mut xs">Tirage automatique : un match se joue avec la balle du joueur le moins avancé.</span></label>' : '') +
    (ty === 'format' ? '<div class="rw"><label class="k grow">Durée indicative (min)<input class="i" type="number" min="1" max="240" id="it-du" value="' + esc(x.duree || '') + '"></label><label class="k grow">Points victoire<input class="i" type="number" min="0" step="0.5" id="it-v" value="' + esc(x.points_v != null ? x.points_v : '') + '"></label><label class="k grow">Points défaite<input class="i" type="number" min="0" step="0.5" id="it-df" value="' + esc(x.points_d != null ? x.points_d : '') + '"></label></div>' : '') +
    (['bonus', 'malus', 'contrainte'].indexOf(ty) >= 0 ? '<label class="c"><input type="checkbox" id="it-e"' + (x.effet_score ? ' checked' : '') + '> Touche le score (affiché comme consigne)</label><label class="c"><input type="checkbox" id="it-c"' + (x.cumulable ? ' checked' : '') + '> Peut être donné deux fois au même joueur</label>' : '') +
    '<label class="c"><input type="checkbox" id="it-a"' + (x.actif !== false ? ' checked' : '') + '> Actif (proposé dans les tirages)</label>' +
    '<div class="rw sp"><span class="rw">' + (nouv ? '' : (x.archive ? '<button class="b l" id="it-rs">Restaurer</button>' : '<button class="b l" id="it-ar">Archiver</button>') + '<button class="b ko" id="it-sp">Supprimer</button>') + '</span><span class="rw"><button class="b l" data-x>Annuler</button><button class="b ok" id="it-ok">Enregistrer</button></span></div></div>', function (dlg, fermer) {
    var maj = function (champs, msg) { return (nouv ? q(sb.from('defi_catalogue').insert(champs)) : q(sb.from('defi_catalogue').update(champs).eq('id', x.id))).then(function () { fermer(); toast(msg); return q(sb.from('defi_catalogue').select('*').order('type').order('ordre').order('nom')); }).then(function (l) { D.cat = l || []; dessiner(); }).catch(err('Impossible')); };
    dlg.querySelector('#it-ok').onclick = function () {
      var n = dlg.querySelector('#it-n').value.trim(); if (!n) { toast('Nom manquant'); return; }
      var num = function (id) { var e = dlg.querySelector(id); return e && e.value !== '' ? +e.value : null; }, chk = function (id) { var e = dlg.querySelector(id); return !!(e && e.checked); };
      var champs = { type: ty, nom: n, description: dlg.querySelector('#it-d').value.trim() || null, niveaux: all('[data-niv]', dlg).filter(function (i) { return i.checked; }).map(function (i) { return i.dataset.niv; }), actif: chk('#it-a') };
      if (ty === 'config') champs.balle = dlg.querySelector('#it-b').value || null;
      if (ty === 'format') { champs.duree = num('#it-du'); champs.points_v = num('#it-v'); champs.points_d = num('#it-df'); }
      if (['bonus', 'malus', 'contrainte'].indexOf(ty) >= 0) { champs.effet_score = chk('#it-e'); champs.cumulable = chk('#it-c'); }
      if (nouv) champs.ordre = D.cat.filter(function (y) { return y.type === ty; }).length + 1;
      maj(champs, 'Catalogue mis à jour');
    };
    var ar = dlg.querySelector('#it-ar'), rs = dlg.querySelector('#it-rs'), sp = dlg.querySelector('#it-sp');
    if (ar) ar.onclick = function () { maj({ archive: true, actif: false }, 'Archivé'); };
    if (rs) rs.onclick = function () { maj({ archive: false, actif: true }, 'Restauré'); };
    if (sp) sp.onclick = function () { if (!confirm('Supprimer définitivement ? (impossible s\'il a déjà servi : archive-le plutôt)')) return; q(sb.from('defi_catalogue').delete().eq('id', x.id)).then(function () { fermer(); D.cat = D.cat.filter(function (y) { return y.id !== x.id; }); toast('Supprimé'); dessiner(); }).catch(function (e) { toast(e.message || 'Suppression impossible'); }); };
  });
}

// ---------- Import d'un fichier de points dans Tweener (Gestion › CLOC'ARENA › Tweener) ----------
window.gsDefiImport = function (box, o) {
  sb = o.sb; q = o.q; esc = o.esc; toast = o.toast; $ = o.$;
  if (!document.getElementById('dfi-css')) { var st = document.createElement('style'); st.id = 'dfi-css'; st.textContent = CSS; document.head.appendChild(st); }
  box.classList.add('dfi');
  var dess = function () {
    box.innerHTML = '<div class="skel"></div>';
    q(sb.from('defi_envois').select('*').order('cree_le', { ascending: false })).then(function (l) {
      box.innerHTML = '<div class="card stack"><b>Importer un fichier de points</b><span class="sm">Dépose l\'Excel exporté d\'un Tournoi Défi (onglet « Import Tweener »). Tu vois l\'aperçu avant de valider. Un même tournoi ne peut pas être compté deux fois.</span>' +
        '<input class="i" type="file" id="im-f" accept=".xlsx,.xls"><div id="im-r"></div></div>' +
        '<div class="sect">Tournois Défi déjà comptés dans Tweener</div><div class="card">' + ((l || []).length ? '<table class="tb"><tbody>' + l.map(function (e) {
          return '<tr><td><b>' + esc(e.titre || '') + '</b><br><span class="mut xs">' + jourTxt(e.jour) + ' · ' + (e.mode === 'import' ? 'fichier importé' : 'envoyé depuis le tournoi') + ' · ' + e.nb_matchs + ' match(s)</span></td><td class="r"><button class="b ko s" data-an="' + esc(e.cle) + '">Annuler</button></td></tr>';
        }).join('') + '</tbody></table>' : '<span class="mut">Aucun pour le moment.</span>') + '</div>';
      all('[data-an]', box).forEach(function (b) { b.onclick = function () { if (!confirm('Retirer ces points du classement Tweener ?')) return; q(sb.rpc('defi_annuler_envoi', { p_cle: b.dataset.an })).then(function () { toast('Points retirés'); dess(); }).catch(err('Impossible')); }; });
      $('im-f').onchange = function () { var f = this.files[0]; if (f) lire(f); };
    }).catch(function (e) { box.innerHTML = '<div class="card">Import indisponible' + (e && e.message ? ' : ' + esc(e.message) : '') + '.</div>'; });
  };
  var lire = function (f) {
    var r = $('im-r'); r.innerHTML = '<div class="skel"></div>';
    Promise.all([chargerXlsx(), f.arrayBuffer()]).then(function (x) {
      var XLSX = x[0], wb = XLSX.read(x[1], { type: 'array' }), ws = wb.Sheets['Import Tweener'];
      if (!ws) throw new Error('Onglet « Import Tweener » introuvable : utilise l\'export d\'un Tournoi Défi');
      var rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
      if (!rows.length) throw new Error('Aucune ligne de points dans le fichier');
      var cle = String(rows[0]['Clé'] || '').trim(), titre = String(rows[0]['Titre'] || 'Tournoi Défi'), jour = String(rows[0]['Date'] || '').slice(0, 10);
      if (rows.some(function (y) { return String(y['Clé']).trim() !== cle; })) throw new Error('Le fichier mélange plusieurs tournois');
      var parM = {};
      rows.forEach(function (y) {
        var n = String(y['N° match']); parM[n] = parM[n] || { format: y['Format'], score: y['Score'] || null, vainqueur: y['Vainqueur'] === '' ? null : +y['Vainqueur'], joueurs: [] };
        parM[n].joueurs.push({ p: String(y['Identifiant']).trim(), e: +y['Côté'], pts: +y['Points'] || 0, res: y['Résultat'], nom: y['Prénom'] + ' ' + y['Nom'] });
      });
      var matchs = Object.keys(parM).map(function (k) { return parM[k]; }), total = rows.reduce(function (s, y) { return s + (+y['Points'] || 0); }, 0);
      var info = wb.Sheets['Infos'] ? XLSX.utils.sheet_to_json(wb.Sheets['Infos'], { header: 1 }) : [], part = (info.filter(function (l) { return l[0] === 'Participation Tweener'; })[0] || [])[1] === 'oui';
      var joueursL = {}; rows.forEach(function (y) { var k = String(y['Identifiant']).trim(); joueursL[k] = joueursL[k] || { nom: y['Prénom'] + ' ' + y['Nom'], pts: 0, n: 0 }; joueursL[k].pts += +y['Points'] || 0; joueursL[k].n++; });
      r.innerHTML = '<div class="stack"><div class="alerte"><b>' + esc(titre) + '</b> · ' + esc(jourTxt(jour)) + ' · ' + matchs.length + ' match(s) · ' + Object.keys(joueursL).length + ' joueur(s) · ' + total + ' points</div>' +
        '<table class="tb"><thead><tr><th>Joueur</th><th class="r">Matchs</th><th class="r">Points</th></tr></thead><tbody>' + Object.keys(joueursL).map(function (k) { var j = joueursL[k]; return '<tr><td>' + esc(j.nom) + '</td><td class="r">' + j.n + '</td><td class="r">' + j.pts + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<label class="c"><input type="checkbox" id="im-pa"' + (part ? ' checked' : '') + '> Ajouter une participation Tweener à chaque joueur</label>' +
        '<div class="rw sp"><span class="mut xs">Les joueurs inconnus de l\'appli sont ignorés.</span><button class="b ok" id="im-ok">Importer dans le classement Tweener</button></div></div>';
      $('im-ok').onclick = function () {
        this.disabled = true;
        var parts = $('im-pa').checked ? Object.keys(joueursL) : [];
        q(sb.rpc('defi_importer', { p_cle: cle, p_titre: titre, p_jour: /^\d{4}-\d{2}-\d{2}$/.test(jour) ? jour : null, p_matchs: matchs.map(function (m) { return { format: m.format, score: m.score, vainqueur: m.vainqueur, joueurs: m.joueurs.map(function (j) { return { p: j.p, e: j.e, pts: j.pts, res: j.res }; }) }; }), p_participations: parts }))
          .then(function (res) { toast((res && res.matchs) + ' match(s) importé(s) dans Tweener'); dess(); }).catch(function (e) { toast(e.message || 'Import impossible'); dess(); });
      };
    }).catch(function (e) { r.innerHTML = '<div class="alerte">' + esc(e.message || 'Fichier illisible') + '</div>'; });
  };
  dess();
};
})();
