// Cartes joueurs CLOC'ARENA Tweener (Gestion → CLOC'ARENA → Tweener → Cartes joueurs)
// Carte à collectionner 63 x 88 mm : trame du niveau (filles ou garçons) + photo + stats du joueur.
// Stats et rangs du jour, meilleur classement et sa date : rpc arena_tweener_carte (historique arena_tweener_hist).
// admin.js passe ses outils (sb, q, chargerPers…) à window.arCartes(box, outils).
(function () {
'use strict';
var sb, q, chargerPers, esc, all, toast, $;
// Affiche MAG : photo du joueur en suspens (décision de Dorian, 07/12/2026, rendu à retravailler). true = la remettre.
var PHOTO_MAG = false;
var W = 1060, H = 1484; // taille des trames (cartes/recto-<niveau>-<f|g>.jpg)
var NIV = ['Blanc', 'Violet', 'Rouge', 'Orange', 'Vert', 'Jaune'];
var Z = { // zones mesurées sur les trames
  meilleur: [113, 129, 326, 297], meilleurDate: [113, 408, 325, 469],
  photo: [373, 96, 940, 683, 38], nom: [86, 724, 974, 840],
  ligne1: { y: 870, h: 106, x0: 66, w: 222, gap: 14, part: 0.47 },
  ligne2: { y: 990, h: 128, x0: 66, w: 300.67, gap: 14, part: 0.36 },
  date: [640, 1366, 812, 1418], logo: [838, 1246, 987, 1402]
};
// ---------- Réglages du module (cartes V2 du 05/12/2026) ----------
// Tout ce qui est propre au club ou à la saison est ici : c'est la seule partie à adapter
// pour reprendre le module ailleurs (Second Service). Décisions : Notion, « Cahier des évolutions ».
var CFG = {
  circuit: 'CLOC\'ARENA TWEENER', edition: 'ÉDITION 2026-2027', saison: '2026-2027',
  // contour = palier (rareté) ; l'intérieur garde la couleur du niveau. lueur : halo intérieur en mode « écran »
  paliers: [
    { id: 'commune', nom: 'Commune' }, { id: 'bronze', nom: 'Bronze' }, { id: 'argent', nom: 'Argent' }, { id: 'or', nom: 'Or' },
    { id: 'diamant', nom: 'Diamant', lueur: true }, { id: 'legendaire', nom: 'Légendaire', lueur: true }, { id: 'evenement', nom: 'Événement', lueur: true }
  ],
  // cases de stats au choix (1 à 4), libellé au-dessus du chiffre
  stats: [
    { id: 'matchs', lib: 'MATCHS' }, { id: 'victoires', lib: 'VICTOIRES' }, { id: 'points', lib: 'POINTS' }, { id: 'pct', lib: '% VICTOIRES' },
    { id: 'part', lib: 'PART.' }, { id: 'prog', lib: 'PROGRESSION' }, { id: 'mois', lib: 'CE MOIS' },
    { id: 'serie', lib: 'SÉRIE' }, { id: 'record', lib: 'RECORD' }
  ],
  statsDefaut: ['matchs', 'victoires', 'points', 'pct'],
  evenements: { passage_niveau: 'Passage de niveau', tournoi_gagne: 'Tournoi gagné', finaliste: 'Finaliste', stage: 'Stage', equipe: 'Victoire par équipe', animation: 'Animation du club', exploit: 'Exploit libre' }
};
var MOIS_C = ['JANV.', 'FÉVR.', 'MARS', 'AVR.', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEPT.', 'OCT.', 'NOV.', 'DÉC.'];
function moisAn(iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? MOIS_C[parseInt(p[1], 10) - 1] + ' ' + p[0] : String(iso); }
var C = { joueur: null, d: null, par: null, pal: null, photo: null, zoom: 1, dx: 0, dy: 0, planche: [], img: {}, mode: 'carte', pz: {}, fond: 'arene', teinte: true, fonds: {} };
var S = {}, M = {}, V = { coachOn: false, coachTxt: '', coachSig: '' };
// Fonds derrière le joueur détouré (cartes et affiche MAG). Images néons blanc / bleu, teintées à la couleur du niveau.
// Pour en ajouter un : déposer l'image dans cartes/fonds/ (format 4:5) et l'ajouter ici.
var FONDS = [
  { id: 'arene', nom: 'Arène', src: 'cartes/fonds/arene.jpg?v=1' },
  { id: 'electrique', nom: 'Électrique', src: 'cartes/fonds/electrique.jpg?v=1' },
  { id: 'court', nom: 'Court central', src: 'cartes/fonds/court.jpg?v=1' },
  { id: 'tunnel', nom: 'Tunnel', src: 'cartes/fonds/tunnel.jpg?v=1' },
  { id: 'tribunes', nom: 'Tribunes', src: 'cartes/fonds/tribunes.jpg?v=1' },
  { id: 'rayons', nom: 'Rayons légende', src: 'cartes/fonds/rayons.jpg?v=1' }
];

// les chemins des images sont relatifs au dossier gestion ; l'appli des familles fixe window.CARTES_BASE = 'gestion/'
var BASE = window.CARTES_BASE || '';
function img(src) {
  if (BASE && !/^(data:|blob:|https?:|\/)/.test(src)) src = BASE + src;
  if (C.img[src]) return C.img[src];
  C.img[src] = new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { delete C.img[src]; ko(); }; i.src = src; });
  return C.img[src];
}
function polices() {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  // écriture du mot du coach (verso) : Comic Relief, chargée seulement ici
  if (!document.getElementById('police-coach')) { var l = document.createElement('link'); l.id = 'police-coach'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Comic+Relief:wght@400;700&display=swap'; document.head.appendChild(l); }
  return Promise.all(['italic 900 40px Inter', 'italic 800 40px Inter', '700 36px "Comic Relief"'].map(function (f) { return document.fonts.load(f).catch(function () { }); }));
}
// trames V2 (05/12) : sans les libellés MAT / VIC… imprimés, les cases sont dessinées par le générateur
function trame() { return 'cartes/recto-' + String(S.niveau || 'Rouge').toLowerCase() + '-' + (S.sexe === 'F' ? 'f' : 'g') + '.jpg?v=2'; }
function infoPalier(id) { return CFG.paliers.filter(function (p) { return p.id === id; })[0] || CFG.paliers[0]; }
function cadrePalier() {
  var p = infoPalier(S.palier || 'commune');
  return Promise.all([img('cartes/cadres/' + p.id + '.png?v=1').catch(function () { return null; }), p.lueur ? img('cartes/cadres/' + p.id + '-lueur.png?v=1').catch(function () { return null; }) : null]);
}
// valeur affichée d'une case de stats
function valeurStat(id) {
  if (id === 'pct') { var t = nombre(S.pct); return t === '' || t === '–' ? t : t + '%'; }
  if (id === 'prog') { var n = parseInt(S.prog, 10); return isNaN(n) ? '' : n > 0 ? '+' + n : String(n); }
  if (id === 'part') return nombre(S.part);
  if (id === 'mois') { var m = parseInt(S.mois, 10); return isNaN(m) ? '' : m > 0 ? '+' + m : '0'; }
  if (id === 'record') { var r = nombre(S.record); return r === '' ? '' : r + ' pts'; }
  return nombre(S[id]);
}
// 1 à 4 cases centrées : 4 = alignées sur la largeur, 3 = mêmes largeurs que la ligne des rangs, 1 ou 2 = centrées
function casesStats(c) {
  var ids = (S.cases && S.cases.length ? S.cases : CFG.statsDefaut).slice(0, 4), n = ids.length, gap = 14, y = 870, h = 106;
  var w = n >= 3 ? (W - 132 - gap * (n - 1)) / n : 300, x0 = n >= 3 ? 66 : (W - (w * n + gap * (n - 1))) / 2;
  ids.forEach(function (id, i) {
    var st = CFG.stats.filter(function (s) { return s.id === id; })[0]; if (!st) return;
    var x = x0 + i * (w + gap);
    rond(c, x, y, w, h, 20); c.fillStyle = '#0b1426'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#d6a957'; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'italic 800 25px Inter'; c.fillStyle = '#e8c27a'; c.fillText(st.lib, x + w / 2, y + 28);
    var v = valeurStat(id); if (v !== '') texte(c, v, x + w / 2, y + 72, 900, 52, w - 24, '#fff', true);
  });
}
// ruban de la carte Événement (titre de l'événement), sur le bas de la photo
function ruban(c, txt) {
  txt = String(txt || '').toUpperCase().trim(); if (!txt) return;
  c.save(); var taille = 30; do { c.font = 'italic 900 ' + taille + 'px Inter'; taille -= 1; } while (c.measureText(txt).width > 470 && taille > 18);
  var tw = Math.min(560, c.measureText(txt).width + 84), x = 656 - tw / 2, y = 618;
  c.shadowColor = '#00e5ff'; c.shadowBlur = 24; rond(c, x, y, tw, 54, 27);
  var g = c.createLinearGradient(x, 0, x + tw, 0); g.addColorStop(0, '#00c8e6'); g.addColorStop(0.5, '#7ff6ff'); g.addColorStop(1, '#00c8e6'); c.fillStyle = g; c.fill();
  c.shadowBlur = 0; c.fillStyle = '#02232b'; c.textAlign = 'center'; c.textBaseline = 'middle';
  var bx = x + 36, by = y + 27; c.beginPath(); c.moveTo(bx + 6, by - 20); c.lineTo(bx - 8, by + 3); c.lineTo(bx + 1, by + 3); c.lineTo(bx - 5, by + 21); c.lineTo(bx + 10, by - 4); c.lineTo(bx + 1, by - 4); c.closePath(); c.fill();
  c.fillText(txt, x + tw / 2 + 14, y + 29); c.restore();
}
function dateFr(iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso); }
function joliPrenom(t) { return String(t || '').split('-').map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1).toLowerCase(); }).join('-'); }
function nombre(v) { if (v === '' || v === null || v === undefined) return ''; var n = Number(String(v).replace(',', '.')); if (isNaN(n)) return String(v); return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10).replace('.', ','); }

// ---------- dessin ----------
function rond(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function texte(c, t, cx, cy, poids, taille, maxw, couleur, ombre) {
  do { c.font = 'italic ' + poids + ' ' + taille + 'px Inter'; taille -= 1; } while (c.measureText(t).width > maxw && taille > 10);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = couleur;
  if (ombre) { c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 10; c.shadowOffsetY = 3; c.fillText(t, cx, cy); c.restore(); }
  else c.fillText(t, cx, cy);
}
// « 1er » / « 1re » / « 12e » : le nombre en grand, le suffixe en exposant
function rang(c, n, cx, cy, taille, maxw) {
  n = parseInt(n, 10);
  if (!n) { texte(c, '–', cx, cy, 900, taille, maxw, '#fff', true); return; }
  var suf = n === 1 ? (S.sexe === 'F' ? 're' : 'er') : 'e', b = String(n), wb, ws;
  do {
    c.font = 'italic 900 ' + taille + 'px Inter'; wb = c.measureText(b).width;
    c.font = 'italic 900 ' + Math.round(taille * 0.46) + 'px Inter'; ws = c.measureText(suf).width;
    taille -= 1;
  } while (wb + ws + 4 > maxw && taille > 12);
  taille += 1;
  var x = cx - (wb + ws + 4) / 2;
  c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 10; c.shadowOffsetY = 3; c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.font = 'italic 900 ' + taille + 'px Inter'; c.fillText(b, x, cy);
  c.font = 'italic 900 ' + Math.round(taille * 0.46) + 'px Inter'; c.fillText(suf, x + wb + 4, cy - taille * 0.24);
  c.restore();
}
// Fond choisi, teinté à la couleur du niveau (mis en cache) ; null si « Aucun »
function fondPret() {
  var f = FONDS.filter(function (x) { return x.id === C.fond; })[0];
  if (!f) return Promise.resolve(null);
  var niv = S.niveau || 'Rouge', cle = f.id + '|' + (C.teinte ? niv : '-');
  if (C.fonds[cle]) return Promise.resolve(C.fonds[cle]);
  return img(f.src).then(function (i) {
    var t = document.createElement('canvas'); t.width = i.width; t.height = i.height;
    var c = t.getContext('2d'); c.drawImage(i, 0, 0);
    if (C.teinte) {
      // « hue » garde la lumière des néons et prend la couleur du niveau ; Blanc : néons argentés
      c.globalCompositeOperation = niv === 'Blanc' ? 'saturation' : 'hue';
      c.fillStyle = niv === 'Blanc' ? '#808080' : (MACC[niv] || MACC.Rouge); c.fillRect(0, 0, t.width, t.height);
      if (niv === 'Blanc') { c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, 0, t.width, t.height); }
      c.globalCompositeOperation = 'source-over';
    }
    C.fonds[cle] = t; return t;
  }).catch(function () { return null; });
}
// Image « cover » dans une zone ; py = position verticale du recadrage (0 haut, 1 bas)
function couvrir(c, im, x, y, w, h, py) {
  var sc = Math.max(w / im.width, h / im.height), iw = im.width * sc, ih = im.height * sc;
  c.drawImage(im, x + (w - iw) / 2, y + (h - ih) * (py === undefined ? 0.5 : py), iw, ih);
}
function cadrePhoto() { return cadre(Z.photo); }
// réduction par moitiés successives : une grande photo de téléphone (4000 px) ramenée à la taille de la carte reste nette
// (une réduction d'un seul coup donne un rendu granuleux sur certains navigateurs). Résultat gardé en cache.
var cacheReduit = typeof WeakMap === 'function' ? new WeakMap() : null;
function photoNette(im, w, h) {
  var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
  if (!iw || iw <= w * 2 || ih <= h * 2) return im;
  var cle = Math.round(w / 32), m = cacheReduit && cacheReduit.get(im);
  if (m && m[cle]) return m[cle];
  var src = im, sw = iw, sh = ih;
  while (sw / 2 >= w * 1.5 && sh / 2 >= h * 1.5) {
    var t = document.createElement('canvas'); t.width = Math.round(sw / 2); t.height = Math.round(sh / 2);
    var x = t.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, t.width, t.height);
    src = t; sw = t.width; sh = t.height;
  }
  if (cacheReduit) { m = m || {}; m[cle] = src; cacheReduit.set(im, m); }
  return src;
}
function cadre(z) {
  var bw = z[2] - z[0], bh = z[3] - z[1], p = C.photo;
  if (!p) return null;
  var base = Math.max(bw / p.width, bh / p.height), sc = base * C.zoom, w = p.width * sc, h = p.height * sc;
  var maxX = Math.max(0, (w - bw) / 2), maxY = Math.max(0, (h - bh) / 2);
  // avec un fond, le joueur détouré peut être réduit et placé librement (pieds sur le sol)
  if (C.fond) { maxX = Math.max(maxX, (bw + w) * 0.4); maxY = Math.max(maxY, (bh + h) * 0.4); }
  C.dx = Math.max(-maxX, Math.min(maxX, C.dx)); C.dy = Math.max(-maxY, Math.min(maxY, C.dy));
  return { x: z[0] + (bw - w) / 2 + C.dx, y: z[1] + (bh - h) / 2 + C.dy, w: w, h: h };
}
// ---------- carte coach (07/12) : colonne de gauche, cases libres, rôles ; jamais de classement FFT ----------
function saisonsCoach() { var n = new Date(), deb = n.getMonth() >= 8 ? n.getFullYear() : n.getFullYear() - 1, d = parseInt(S.depuis, 10); return d > 1950 && d <= deb ? deb - d + 1 : 0; }
function panneau(c, x, y, w, h) {
  rond(c, x, y, w, h, 26); var g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#0d1a33'); g.addColorStop(1, '#060d1c'); c.fillStyle = g; c.fill();
  c.lineWidth = 4; c.strokeStyle = '#d6a957'; c.stroke();
}
function coachGauche(c) {
  var x = 98, y = 116, w = 242, h = 590, cx = x + w / 2, n = saisonsCoach();
  panneau(c, x, y, w, h);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  texte(c, 'COACH', cx, y + 62, 900, 54, w - 30, '#e8c27a', true);
  c.fillStyle = 'rgba(214,169,87,.55)'; c.fillRect(x + 40, y + 108, w - 80, 3);
  if (n) {
    texte(c, String(n), cx, y + 215, 900, 150, w - 40, '#fff', true);
    texte(c, n > 1 ? 'SAISONS' : 'SAISON', cx, y + 318, 800, 34, w - 30, '#e8c27a', false);
    texte(c, 'AU CLUB', cx, y + 358, 800, 34, w - 30, '#e8c27a', false);
    c.fillStyle = 'rgba(214,169,87,.55)'; c.fillRect(x + 40, y + 410, w - 80, 3);
    texte(c, 'DEPUIS', cx, y + 462, 800, 28, w - 30, 'rgba(255,255,255,.75)', false);
    texte(c, String(parseInt(S.depuis, 10)), cx, y + 520, 900, 62, w - 30, '#fff', true);
  } else {
    texte(c, 'CLOCA', cx, y + 260, 900, 56, w - 30, '#fff', true);
    texte(c, 'TENNIS', cx, y + 330, 900, 56, w - 30, '#fff', true);
  }
}
function casesCoach(c) {
  var l = (S.ccases || []).filter(function (k) { return k && String(k.val || '').trim(); }).slice(0, 4), n = l.length, gap = 14, y = 870, h = 106;
  if (!n) return;
  var w = n >= 3 ? (W - 132 - gap * (n - 1)) / n : 300, x0 = n >= 3 ? 66 : (W - (w * n + gap * (n - 1))) / 2;
  l.forEach(function (k, i) {
    var x = x0 + i * (w + gap);
    rond(c, x, y, w, h, 20); c.fillStyle = '#0b1426'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#d6a957'; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    texte(c, String(k.lib || '').toUpperCase(), x + w / 2, y + 28, 800, 25, w - 20, '#e8c27a', false);
    texte(c, String(k.val), x + w / 2, y + 72, 900, 46, w - 24, '#fff', true);
  });
}
function rolesCoach(c) {
  var x = 66, y = 990, w = W - 132, h = 128;
  panneau(c, x, y, w, h);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = 'italic 800 24px Inter'; c.fillStyle = '#e8c27a'; c.fillText('RÔLES AU CLUB', W / 2, y + 26);
  var t = String(S.roles || '').trim() || 'Enseignant au CLOCA Tennis';
  // les rôles séparés par « · » ou un retour à la ligne restent entiers d'une ligne à l'autre
  var segs = t.split(/\s*[·\n]\s*/).filter(Boolean);
  var couper = function (maxw) { var l = [], cur = ''; segs.forEach(function (g) { var e = cur ? cur + ' · ' + g : g; if (c.measureText(e).width > maxw && cur) { l.push(cur); cur = g; } else cur = e; }); if (cur) l.push(cur); return l.some(function (x) { return c.measureText(x).width > maxw; }) ? lignes(c, segs.join(' · '), maxw) : l; };
  var sz = 40, L; do { c.font = 'italic 800 ' + sz + 'px Inter'; L = couper(w - 60); sz -= 2; } while ((L.length > 2 || L.length * sz * 1.2 > h - 50) && sz > 20);
  sz += 2; c.font = 'italic 800 ' + sz + 'px Inter'; c.fillStyle = '#fff'; L = L.slice(0, 2);
  var lh = sz * 1.18, top = y + 50 + ((h - 56) - L.length * lh) / 2 + lh / 2;
  L.forEach(function (li, i) { c.fillText(li, W / 2, top + i * lh); });
}
// k : 1 = taille d'impression (1060 x 1484), 2 = image HD pour partager ou afficher en grand
function dessiner(cv, k) {
  k = k || 1;
  var bal = String(S.niveau || 'Rouge').toLowerCase();
  return Promise.all([img(trame()), img('../logo.png').catch(function () { return null; }), polices(), fondPret(), cadrePalier(), C.photo ? null : img('../balles/hd/' + bal + '.webp?v=1').catch(function () { return img('../balles/' + bal + '.webp').catch(function () { return null; }); })]).then(function (r) {
    cv.width = W * k; cv.height = H * k;
    var c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(r[0], 0, 0, W, H);
    // fond puis photo
    var f = cadrePhoto(), z = Z.photo;
    // sans photo : la mascotte du niveau prend la place (décision du 05/12)
    var masc = !f && r[5];
    if (f || r[3] || masc) {
      c.save(); rond(c, z[0], z[1], z[2] - z[0], z[3] - z[1], z[4]); c.clip();
      if (r[3]) couvrir(c, r[3], z[0], z[1], z[2] - z[0], z[3] - z[1], 0.55);
      if (f) c.drawImage(photoNette(C.photo, f.w * k, f.h * k), f.x, f.y, f.w, f.h);
      else if (masc) {
        var zw = z[2] - z[0], zh = z[3] - z[1], mh = zh * 0.68, mw = mh * masc.width / masc.height;
        if (mw > zw * 0.82) { mw = zw * 0.82; mh = mw * masc.height / masc.width; }
        c.shadowColor = MACC[S.niveau] || MACC.Rouge; c.shadowBlur = 40;
        c.drawImage(masc, z[0] + (zw - mw) / 2, z[1] + zh * 0.55 - mh / 2, mw, mh);
      }
      c.restore();
    }
    if (S.coach) coachGauche(c);
    // meilleur classement et sa date
    var m = Z.meilleur, md = Z.meilleurDate;
    if (S.meilleur && !S.coach) rang(c, S.meilleur, (m[0] + m[2]) / 2, (m[1] + m[3]) / 2 + 4, 120, m[2] - m[0] - 24);
    if (S.meilleurDate && !S.coach) texte(c, S.meilleurDate, (md[0] + md[2]) / 2, (md[1] + md[3]) / 2 + 1, 800, 36, md[2] - md[0] - 20, '#fff', true);
    // prénom NOM dans le bandeau
    var n = Z.nom, nom = (joliPrenom(S.prenom) + ' ' + String(S.nom || '').toUpperCase()).trim();
    if (nom) texte(c, nom, (n[0] + n[2]) / 2, (n[1] + n[3]) / 2 + 2, 900, 76, n[2] - n[0] - 40, (S.niveau === 'Jaune' || S.niveau === 'Blanc') ? '#0e1726' : '#fff', !(S.niveau === 'Jaune' || S.niveau === 'Blanc'));
    // ligne 1 : 1 à 4 cases au choix (libellé au-dessus, chiffre en dessous)
    if (S.coach) { casesCoach(c); rolesCoach(c); } else casesStats(c);
    // ligne 2 : rangs général, niveau, filles / garçons
    var L2 = Z.ligne2;
    if (!S.coach) [S.rangGeneral, S.rangNiveau, S.rangSexe].forEach(function (v, i) {
      var x0 = L2.x0 + i * (L2.w + L2.gap), zw = L2.w * L2.part;
      if (v !== '' && v !== null && v !== undefined) rang(c, v, x0 + zw / 2 + 2, L2.y + L2.h / 2 + 4, 60, zw - 16);
    });
    // date de la carte
    var d = Z.date;
    // la trame dit « CARTE DU » (dates au jour) : recouvert par une pastille unique, les dates sont au mois depuis le 05/12
    if (S.dateCarte) {
      rond(c, 518, d[1], d[2] - 518, d[3] - d[1], 16); c.fillStyle = '#0b1426'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#d6a957'; c.stroke();
      texte(c, 'CARTE', 578, (d[1] + d[3]) / 2 + 1, 800, 26, 100, '#e8c27a', false);
      texte(c, S.dateCarte, 720, (d[1] + d[3]) / 2 + 1, 800, 30, 172, '#fff', false);
    }
    // logo du club (fichier officiel de l'appli, tel quel)
    if (r[1]) { var lz = Z.logo, bw = lz[2] - lz[0], bh = lz[3] - lz[1], sc = Math.min(bw / r[1].width, bh / r[1].height), lw = r[1].width * sc, lh = r[1].height * sc; c.drawImage(r[1], lz[0] + (bw - lw) / 2, lz[1] + (bh - lh) / 2, lw, lh); }
    // carte Événement : ruban avec le titre
    if (S.palier === 'evenement') ruban(c, S.ruban);
    else if (S.coach && S.fonction) ruban(c, S.fonction);
    // contour du palier (+ halo intérieur pour Diamant, Légendaire, Événement)
    var cp = r[4] || [];
    if (cp[1]) { c.save(); c.globalCompositeOperation = 'screen'; c.drawImage(cp[1], 0, 0, W, H); c.restore(); }
    if (cp[0]) c.drawImage(cp[0], 0, 0, W, H);
    return cv;
  });
}

// ---------- verso commun : logo, édition, option « mot du coach » ----------
// palier : contour identique au recto (décision du 07/12, 16h34 : recto et verso doivent avoir exactement le même bord à la découpe)
// mot : { coachOn, coachTxt, coachSig } ; sans ce paramètre, celui de l'onglet Verso
function dessinerVerso(cv, palier, mot) {
  var mo = mot || V;
  var pal = infoPalier(palier || (S && S.palier) || 'or').id;
  return Promise.all([img('cartes/verso.jpg?v=2'), img('../logo.png').catch(function () { return null; }), polices(), img('cartes/cadres/' + pal + '.png?v=1').catch(function () { return null; })]).then(function (r) {
    cv.width = W; cv.height = H;
    var c = cv.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(r[0], 0, 0, W, H);
    if (r[1]) { var s = 262; c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 24; c.drawImage(r[1], 530 - s / 2, 193 - s / 2, s, s); c.restore(); }
    var x = 100, y = 1030, w = W - 200, h = 232;
    rond(c, x, y, w, h, 28); c.fillStyle = '#071226'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#d6a957'; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    var txt = mo.coachOn && String(mo.coachTxt || '').trim();
    if (!txt) {
      texte(c, CFG.circuit, W / 2, y + 90, 900, 50, w - 80, '#e8c27a', false);
      texte(c, CFG.edition, W / 2, y + 156, 800, 38, w - 80, '#fff', false);
    } else {
      c.font = 'italic 800 26px Inter'; c.fillStyle = '#e8c27a'; c.fillText('LE MOT DU COACH', W / 2, y + 40);
      // le texte rétrécit jusqu'à tenir entre le titre et la signature, sans jamais les toucher
      var sz = 37, L, libre = h - 124; do { sz -= 1; c.font = '700 ' + sz + 'px "Comic Relief", Inter'; L = lignes(c, '«\u00a0' + txt + '\u00a0»', w - 80); } while (L.length * sz * 1.25 > libre && sz > 14);
      c.fillStyle = '#fff';
      var lh = sz * 1.25, top = y + 60 + (libre - L.length * lh) / 2 + lh / 2;
      L.forEach(function (l, i) { c.fillText(l, W / 2, top + i * lh); });
      c.textAlign = 'left'; c.font = 'italic 800 22px Inter'; c.fillStyle = 'rgba(232,194,122,.8)'; c.fillText(CFG.edition, x + 40, y + h - 36);
      var sig = String(mo.coachSig || '').trim(); if (sig) { c.textAlign = 'right'; c.font = 'italic 700 30px Inter'; c.fillStyle = '#e8c27a'; c.fillText('— ' + sig, x + w - 40, y + h - 36); }
    }
    if (r[3]) c.drawImage(r[3], 0, 0, W, H);
    return cv;
  });
}

// ---------- CLOC'ARENA MAG : affiche couverture de magazine (A4 ou A3, même proportion) ----------
var MW = 2480, MH = 3508, SAFE = 177; // A4 à 300 dpi ; 1,5 cm de marge pour les cadres avec passe-partout
var MACC = { Blanc: '#e9eef6', Violet: '#a35cff', Rouge: '#f0313f', Orange: '#ff8a1f', Vert: '#2ed15a', Jaune: '#e4f53a' };
// affiche MAG, mascotte par niveau : [centre x, centre y, hauteur], sans photo puis avec polaroïd
var MASC_MAG = {Blanc: [[1820, 1900, 1320], [1660, 1980, 1600]], Violet: [[1840, 1690, 620], [1700, 1540, 760]], Rouge: [[1740, 1780, 1080], [1700, 1780, 1120]], Orange: [[1580, 1700, 920], [1540, 1700, 920]], Vert: [[1860, 1700, 1040], [1700, 1740, 1280]], Jaune: [[1820, 1740, 1240], [1740, 1820, 1360]]};
function sombreSur(niv) { return niv === 'Blanc' || niv === 'Jaune' || niv === 'Vert' || niv === 'Orange'; }
function ordinal(n) { n = parseInt(n, 10); if (!n) return ''; return n === 1 ? (S.sexe === 'F' ? '1re' : '1er') : n + 'e'; }
function police(poids, taille) { return 'italic ' + poids + ' ' + Math.round(taille) + 'px Inter'; }
function ajuste(c, t, poids, taille, maxw) { do { c.font = police(poids, taille); taille -= 2; } while (c.measureText(t).width > maxw && taille > 20); return taille + 2; }
function lignes(c, t, maxw) {
  var mots = String(t || '').split(/[^\S\u00a0]+/), l = [], cur = '';
  mots.forEach(function (m) { var e = cur ? cur + ' ' + m : m; if (c.measureText(e).width > maxw && cur) { l.push(cur); cur = m; } else cur = e; });
  if (cur) l.push(cur); return l;
}
function ombre(c, on, flou) { if (on) { c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = flou || 24; c.shadowOffsetY = 6; } else { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; } }
// « 1re », « 12e » : nombre + exposant ; autre texte : tel quel. Renvoie la largeur.
function ecrireOrd(c, t, x, y, taille, couleur) {
  var m = /^(\d+)(er|re|e)$/.exec(String(t).trim()); c.fillStyle = couleur; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  c.font = police(900, taille);
  if (!m) { c.fillText(t, x, y); return c.measureText(t).width; }
  c.fillText(m[1], x, y); var w = c.measureText(m[1]).width;
  c.font = police(900, taille * 0.45); c.fillText(m[2], x + w + taille * 0.04, y - taille * 0.42);
  return w + taille * 0.04 + c.measureText(m[2]).width;
}
function codeBarre(c, x, y, w, h, graine) {
  var g = 0; for (var i = 0; i < graine.length; i++) g = (g * 31 + graine.charCodeAt(i)) >>> 0;
  c.fillStyle = '#fff'; c.fillRect(x, y, w, h); c.fillStyle = '#0b0f1e';
  var cx = x + 18;
  while (cx < x + w - 18) { g = (g * 1103515245 + 12345) >>> 0; var bw = 3 + (g % 4) * 3; c.fillRect(cx, y + 14, bw, h - 64); cx += bw + 4 + ((g >> 8) % 3) * 3; }
}
function courbe(c, x, y, w, h, serie, acc) {
  rond(c, x, y, w, h, 34); c.fillStyle = 'rgba(6,10,24,.78)'; c.fill(); c.lineWidth = 5; c.strokeStyle = acc; c.stroke();
  c.font = police(900, 58); c.fillStyle = acc; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillText('SA PROGRESSION', x + 44, y + 92);
  c.font = police(700, 38); c.fillStyle = '#c9d1dc'; c.fillText('Rang dans son niveau, journée après journée', x + 44, y + 142);
  var pts = (serie || []).filter(function (r) { return r.rang_niveau; });
  if (pts.length < 2) { c.font = police(700, 44); c.fillStyle = '#c9d1dc'; c.fillText('La courbe arrive après quelques journées', x + 44, y + h / 2 + 40); return; }
  var px = x + 110, py = y + 190, pw = w - 170, ph = h - 280, max = Math.max(3, Math.max.apply(null, pts.map(function (r) { return r.rang_niveau; })));
  var X = function (i) { return px + pw * i / (pts.length - 1); }, Y = function (r) { return py + ph * (r - 1) / (max - 1); };
  c.setLineDash([10, 14]); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(px, Y(1)); c.lineTo(px + pw, Y(1)); c.stroke(); c.setLineDash([]);
  c.font = police(800, 36); c.fillStyle = '#c9d1dc'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(ordinal(1), px - 22, Y(1)); c.fillText(max + 'e', px - 22, Y(max));
  c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = acc; c.beginPath();
  pts.forEach(function (r, i) { if (i) c.lineTo(X(i), Y(r.rang_niveau)); else c.moveTo(X(i), Y(r.rang_niveau)); }); c.stroke();
  var best = 0; pts.forEach(function (r, i) { if (r.rang_niveau <= pts[best].rang_niveau) best = i; });
  c.beginPath(); c.arc(X(best), Y(pts[best].rang_niveau), 26, 0, 7); c.fillStyle = acc; c.fill(); c.lineWidth = 6; c.strokeStyle = '#fff'; c.stroke();
  c.beginPath(); c.arc(X(pts.length - 1), Y(pts[pts.length - 1].rang_niveau), 16, 0, 7); c.fillStyle = '#fff'; c.fill();
  c.font = police(700, 34); c.fillStyle = '#c9d1dc'; c.textBaseline = 'alphabetic';
  c.textAlign = 'left'; c.fillText(dateFr(pts[0].jour).slice(0, 5), px, y + h - 40);
  c.textAlign = 'right'; c.fillText(dateFr(pts[pts.length - 1].jour).slice(0, 5), px + pw, y + h - 40);
}
// mélange de deux couleurs #rrggbb (t : part de la seconde)
function melange(a, b, t) { var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), m = function (d) { return Math.round(((x >> d) & 255) * (1 - t) + ((y >> d) & 255) * t); }; return 'rgb(' + m(16) + ',' + m(8) + ',' + m(0) + ')'; }
// texte en relief : tranche sombre, contour, face en dégradé. peindre(mode) écrit le texte avec fillText ou strokeText
function relief(c, peindre, prof, trait, face, tranche) {
  c.lineJoin = 'round'; c.lineWidth = trait; c.strokeStyle = tranche; c.fillStyle = tranche;
  for (var e = prof; e >= 0; e--) { c.save(); c.translate(e * 0.55, e); peindre('strokeText'); c.restore(); }
  c.fillStyle = face; peindre('fillText');
}
// texte posé sur un arc de cercle centré en 0,0 (bas : lu par le dessous)
function arc(c, t, r, bas, mode, esp) {
  var l = String(t).split(''), w = l.map(function (x) { return c.measureText(x).width + (esp || 0); }), tot = w.reduce(function (a, b) { return a + b; }, 0) - (esp || 0), p = -tot / 2;
  l.forEach(function (x, i) { var m = p + (w[i] - (esp || 0)) / 2, an = m / r; c.save(); c.rotate(bas ? -an : an); c.textAlign = 'center'; c[mode](x, 0, bas ? r : -r); c.restore(); p += w[i]; });
}
// médaille du rang (dessin ChatGPT du 07/12, centre transparent) : dôme à la couleur du niveau + textes en relief
function medaille(c, im, niv, acc) {
  var k = 600 / 1171, R = 450 * k, g; // image 1254 px, disque central de rayon 450 centré en 613,619
  c.save(); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 50; c.shadowOffsetY = 22; c.fillStyle = '#2a1a04'; c.beginPath(); c.arc(0, 0, 285, 0, 7); c.fill(); c.restore();
  g = c.createRadialGradient(-R * 0.25, -R * 0.35, 10, 0, 0, R); g.addColorStop(0, melange(acc, '#ffffff', 0.22)); g.addColorStop(0.5, acc); g.addColorStop(1, melange(acc, '#000000', 0.45));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R + 4, 0, 7); c.fill();
  if (im) c.drawImage(im, -613 * k, -619 * k, 1254 * k, 1254 * k);
  var clair = niv === 'Blanc' || niv === 'Jaune', tr = clair ? '#0b1426' : melange(acc, '#000000', 0.78);
  var face = function (h, b) { var f = c.createLinearGradient(0, h, 0, b); f.addColorStop(0, '#ffffff'); f.addColorStop(0.48, '#fff8e0'); f.addColorStop(0.52, '#f3cf6b'); f.addColorStop(1, '#fff1bd'); return f; };
  var o = /^(\d+)(er|re|e)$/.exec(ordinal(S.rangNiveau)), t = o[1].length > 2 ? 165 : o[1].length > 1 ? 205 : 230, w0, w1;
  c.textBaseline = 'alphabetic';
  c.font = police(900, 52); relief(c, function (m) { arc(c, 'RANG', 158, false, m, 6); }, 5, 9, '#fff', tr);
  c.font = police(900, t); w0 = c.measureText(o[1]).width; c.font = police(900, t * 0.42); w1 = c.measureText(o[2]).width;
  var x = -(w0 + w1 + 6) / 2 - 4, y = t * 0.36 - 18;
  c.textAlign = 'left';
  relief(c, function (m) { c.textAlign = 'left'; c.font = police(900, t); c[m](o[1], x, y); c.font = police(900, t * 0.42); c[m](o[2], x + w0 + 6, y - t * 0.4); }, 14, 14, face(y - t * 0.73, y), tr);
  c.textAlign = 'center'; c.font = police(900, 54); relief(c, function (m) { c.textAlign = 'center'; c[m](niv.toUpperCase(), 0, 130); }, 6, 10, '#fff', tr);
  c.font = police(800, 37); relief(c, function (m) { arc(c, S.dateCarte || '', 206, true, m, 2); }, 2, 8, '#fff', tr);
}
// k : échelle de sortie (0,5 pour l'aperçu, 1 = A4 300 dpi, 1,38 = A3 ≈ 290 dpi, limite des téléphones)
function dessinerMag(cv, k) {
  k = k || 1;
  var niv = S.niveau || 'Rouge', acc = MACC[niv] || MACC.Rouge, surAcc = sombreSur(niv) ? '#0b0f1e' : '#fff';
  // mascottes HD (2000 px) pour l'impression, petite version de l'appli en secours
  var bal = niv.toLowerCase();
  return Promise.all([img('../balles/hd/' + bal + '.webp?v=1').catch(function () { return img('../balles/' + bal + '.webp').catch(function () { return null; }); }), img('../logo.png').catch(function () { return null; }), polices(), fondPret(), img('cartes/medaille-rang.webp?v=1').catch(function () { return null; })]).then(function (r) {
    cv.width = Math.round(MW * k); cv.height = Math.round(MH * k);
    var c = cv.getContext('2d'), masc = r[0], logo = r[1], g;
    c.scale(k, k); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    // fond : image choisie (pleine page) ou dégradés d'origine
    c.fillStyle = '#060a18'; c.fillRect(0, 0, MW, MH);
    if (r[3]) couvrir(c, r[3], 0, 0, MW, MH, 0.5);
    else {
      g = c.createRadialGradient(MW * 0.72, MH * 0.42, 60, MW * 0.72, MH * 0.42, MW * 0.9); g.addColorStop(0, affRgba(acc, 0.55)); g.addColorStop(1, 'rgba(6,10,24,0)'); c.fillStyle = g; c.fillRect(0, 0, MW, MH);
      g = c.createRadialGradient(0, MH, 60, 0, MH, MW); g.addColorStop(0, 'rgba(40,70,160,.45)'); g.addColorStop(1, 'rgba(6,10,24,0)'); c.fillStyle = g; c.fillRect(0, 0, MW, MH);
    }
    var avecPhoto = PHOTO_MAG && C.photo && M.photoOn !== false, pleine = avecPhoto && M.style === 'photo', polaroid = avecPhoto && !pleine;
    // polaroïd à droite de la courbe pour laisser voir la mascotte ; s'il y a un mot du coach à cet endroit, il reste plus haut
    var polaBas = polaroid && !(M.coachOn && String(M.coachTxt || '').trim());
    var f = pleine ? cadre([0, 0, MW, MH]) : null;
    if (f) c.drawImage(C.photo, f.x, f.y, f.w, f.h);
    else if (masc) {
      // place de chaque mascotte calculée pour ne jamais toucher la médaille du rang (bras compris)
      var pm = (MASC_MAG[niv] || MASC_MAG.Rouge)[polaroid && !polaBas ? 1 : 0], mcx = pm[0], mcy = pm[1], mh = pm[2], mw = mh * masc.width / masc.height;
      c.save(); c.shadowColor = acc; c.shadowBlur = 120; c.drawImage(masc, mcx - mw / 2, mcy - mh / 2, mw, mh); c.restore();
    }
    // voiles pour la lisibilité des textes
    g = c.createLinearGradient(0, 0, 0, 1150); g.addColorStop(0, 'rgba(4,7,18,.92)'); g.addColorStop(1, 'rgba(4,7,18,0)'); c.fillStyle = g; c.fillRect(0, 0, MW, 1150);
    g = c.createLinearGradient(0, MH - 1650, 0, MH); g.addColorStop(0, 'rgba(4,7,18,0)'); g.addColorStop(0.45, 'rgba(4,7,18,.78)'); g.addColorStop(1, 'rgba(4,7,18,.97)'); c.fillStyle = g; c.fillRect(0, MH - 1650, MW, 1650);
    c.save(); c.scale(1, 1.5); g = c.createRadialGradient(0, 1550 / 1.5, 50, 0, 1550 / 1.5, 1500); g.addColorStop(0, 'rgba(4,7,18,.68)'); g.addColorStop(1, 'rgba(4,7,18,0)'); c.fillStyle = g; c.fillRect(0, 0, 1600, MH / 1.5); c.restore();
    // bandeau du haut
    c.textBaseline = 'alphabetic'; ombre(c, false);
    c.font = police(800, 54); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(String(M.numero || '').toUpperCase(), SAFE, SAFE + 60);
    c.textAlign = 'right'; c.fillText('SAISON 2026-2027 · CLOCA TENNIS ACHÈRES', MW - SAFE, SAFE + 60);
    c.fillStyle = acc; c.fillRect(SAFE, SAFE + 92, MW - 2 * SAFE, 8);
    // titre du magazine
    var tt = 'CLOC\'ARENA', ts = ajuste(c, tt, 900, 460, MW - 2 * SAFE + 30);
    c.save(); ombre(c, true, 30); c.font = police(900, ts); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(tt, SAFE - 14, SAFE + 120 + ts * 0.76); c.restore();
    var yMag = SAFE + 150 + ts * 0.76;
    c.font = police(900, 150); var wm = c.measureText('MAG').width + 90;
    rond(c, MW - SAFE - wm, yMag, wm, 190, 26); c.fillStyle = acc; c.fill();
    c.fillStyle = surAcc; c.textAlign = 'center'; c.fillText('MAG', MW - SAFE - wm / 2, yMag + 152);
    c.font = police(800, 64); c.fillStyle = '#fff'; c.textAlign = 'right'; c.fillText('ÉDITION TWEENER', MW - SAFE - wm - 36, yMag + 122);
    // pastille : rang du jour dans son niveau
    if (S.rangNiveau) {
      c.save(); c.translate(MW - SAFE - 241, 1025); c.rotate(-0.07); c.scale(0.783, 0.783); medaille(c, r[4], niv, acc); c.restore();
    }
    // titres de la une (colonne de gauche)
    var x = SAFE, y = yMag + 420, maxw = 1300;
    c.save(); ombre(c, true, 20);
    c.shadowColor = 'transparent'; c.font = police(900, 50); var wu = c.measureText('À LA UNE').width + 56;
    c.save(); c.translate(x, y - 40); c.rotate(-0.04); rond(c, 0, 0, wu, 78, 14); c.fillStyle = '#ffd400'; c.fill(); c.fillStyle = '#0b0f1e'; c.textAlign = 'left'; c.fillText('À LA UNE', 28, 58); c.restore();
    y += 60; ombre(c, true, 20);
    if (M.h1a) { var w = ecrireOrd(c, M.h1a, x, y + 230, 300, acc); if (M.h1c) { c.font = police(900, 92); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(M.h1c.toUpperCase(), x + w + 50, y + 225); } y += 250; }
    if (M.h1b) { c.font = police(900, 84); c.fillStyle = '#fff'; c.textAlign = 'left'; lignes(c, M.h1b.toUpperCase(), maxw).forEach(function (l) { c.fillText(l, x, y + 80); y += 92; }); y += 30; }
    c.shadowColor = 'transparent'; c.fillStyle = acc; c.fillRect(x, y, 180, 14); y += 50; ombre(c, true, 20);
    [[M.h2a, M.h2b, 150, '#fff'], [M.h3a, M.h3b, 92, acc], [M.h4a, M.h4b, 92, acc]].forEach(function (t) {
      if (!t[0] && !t[1]) return;
      if (t[0]) { c.font = police(900, ajuste(c, t[0].toUpperCase(), 900, t[2], maxw)); c.fillStyle = t[3]; c.fillText(t[0].toUpperCase(), x, y + t[2] * 0.8); y += t[2] * 0.95; }
      if (t[1]) { c.font = police(700, 58); c.fillStyle = '#fff'; lignes(c, t[1], maxw).forEach(function (l) { c.fillText(l, x, y + 52); y += 66; }); }
      y += 44;
    });
    c.restore();
    // photo du joueur en polaroïd (la mascotte reste en couverture)
    if (polaroid) {
      var pw = 540, ph = 650, ins = 30, zp = pw - 2 * ins;
      c.save(); c.translate(2000, polaBas ? 2375 : 1790); c.rotate(0.07);
      ombre(c, true, 50); c.fillStyle = '#fbfaf6'; c.fillRect(-pw / 2, -ph / 2, pw, ph); ombre(c, false);
      var fp = cadre([0, 0, zp, zp]);
      c.save(); c.beginPath(); c.rect(-pw / 2 + ins, -ph / 2 + ins, zp, zp); c.clip(); if (r[3]) couvrir(c, r[3], -pw / 2 + ins, -ph / 2 + ins, zp, zp, 0.55); c.drawImage(C.photo, -pw / 2 + ins + fp.x, -ph / 2 + ins + fp.y, fp.w, fp.h); c.restore();
      var lg = String(M.legende || '').trim();
      if (lg) { c.font = police(800, ajuste(c, lg, 800, 50, zp - 10)); c.fillStyle = '#0b0f1e'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(lg, 0, ph / 2 - 40); }
      c.save(); c.translate(0, -ph / 2 + 6); c.rotate(-0.09); c.fillStyle = 'rgba(255,212,0,.78)'; c.fillRect(-120, -34, 240, 68); c.restore();
      c.restore();
    }
    // progression + mot du coach
    var yb = Math.max(y + 20, 2140), hb = 2590 - yb;
    if (hb > 360) {
      var coach = M.coachOn && String(M.coachTxt || '').trim();
      courbe(c, SAFE, yb, coach ? 1150 : 1400, hb, (C.par && C.par.serie) || [], acc);
      if (coach) {
        var bx = SAFE + 1190, bw = MW - SAFE - bx;
        rond(c, bx, yb, bw, hb, 34); c.fillStyle = 'rgba(6,10,24,.78)'; c.fill();
        c.font = police(900, 52); c.fillStyle = acc; c.textAlign = 'left'; c.fillText('« LE MOT DU COACH »', bx + 44, yb + 92);
        var tl, tz = 60; do { c.font = police(700, tz); tl = lignes(c, coach, bw - 100); tz -= 2; } while (tl.length * tz * 1.3 > hb - 260 && tz > 34);
        c.fillStyle = '#fff'; tl.forEach(function (l, i) { c.fillText(l, bx + 44, yb + 190 + i * tz * 1.3); });
        if (M.coachSig) { c.font = police(800, 48); c.fillStyle = acc; c.textAlign = 'right'; c.fillText('— ' + M.coachSig, bx + bw - 44, yb + hb - 44); }
      }
    }
    // mascotte (quand la photo prend la page) + nom
    if (f && masc) { var mh2 = 470, mw2 = mh2 * masc.width / masc.height; if (mw2 > 640) { mw2 = 640; mh2 = mw2 * masc.height / masc.width; } c.save(); c.shadowColor = acc; c.shadowBlur = 60; c.drawImage(masc, MW - SAFE - mw2, 3080 - mh2, mw2, mh2); c.restore(); }
    c.save(); ombre(c, true, 26); c.textAlign = 'left';
    var pre = joliPrenom(S.prenom), nom = String(S.nom || '').toUpperCase(), nmax = f && masc ? 1500 : MW - 2 * SAFE;
    c.font = police(800, 130); c.fillStyle = acc; c.fillText(pre, SAFE, 2820);
    var ns = ajuste(c, nom, 900, 270, nmax); c.font = police(900, ns); c.fillStyle = '#fff'; c.fillText(nom, SAFE - 8, 2830 + ns * 0.82);
    c.restore();
    // pied de page : logo, slogan, code-barres
    var fy = MH - SAFE - 160;
    if (logo) { var lh = 160, lw = lh * logo.width / logo.height; c.save(); c.beginPath(); c.arc(SAFE + lh / 2, fy + lh / 2, lh / 2 + 8, 0, 7); c.fillStyle = '#fff'; c.fill(); c.restore(); c.drawImage(logo, SAFE + (lh - Math.min(lw, lh)) / 2, fy, Math.min(lw, lh), lh * Math.min(lw, lh) / lw); }
    c.font = police(900, 76); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('VAMOS HR', MW / 2, fy + 108);
    c.font = police(900, 40); c.fillStyle = '#ffd400'; c.textAlign = 'right'; c.fillText('EXEMPLAIRE UNIQUE', MW - SAFE, fy - 22);
    codeBarre(c, MW - SAFE - 470, fy, 470, 160, pre + nom);
    c.font = police(800, 32); c.fillStyle = '#0b0f1e'; c.textAlign = 'center'; c.fillText('STATS · ' + (S.dateCarte || ''), MW - SAFE - 235, fy + 146);
    return cv;
  });
}
function affRgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
// Titres de la une proposés à partir des stats (tous modifiables)
function titresMag() {
  var d = C.d || {}, p = C.par || {}, mn = d.meilleur_niveau, niv = (S.niveau || '').toUpperCase();
  M.h1a = mn && mn.rang ? ordinal(mn.rang) : S.rangNiveau ? ordinal(S.rangNiveau) : '';
  M.h1b = mn && mn.rang || S.rangNiveau ? 'du classement ' + (S.niveau || '') : '';
  M.h1c = mn && mn.rang ? 'le ' + dateFr(mn.jour).slice(0, 5) : '';
  var v = parseInt(S.victoires, 10) || 0, m = parseInt(S.matchs, 10) || 0;
  M.h2a = v ? v + (v > 1 ? ' victoires' : ' victoire') : m ? m + ' matchs joués' : '';
  M.h2b = v && m ? 'en ' + m + ' matchs · ' + S.pct + ' % de victoires' : '';
  var sr = p.meilleure_serie || 0;
  M.h3a = sr >= 2 ? 'Série de feu' : ''; M.h3b = sr >= 2 ? sr + ' victoires d\'affilée' : '';
  var j = p.meilleure_journee;
  M.h4a = j && j.points ? 'Journée record' : ''; M.h4b = j && j.points ? '+' + nombre(j.points) + ' points le ' + dateFr(j.jour).slice(0, 5) : '';
  if (niv && !M.h1a) M.h1a = niv;
  M.legende = joliPrenom(S.prenom) + ' en action !';
}
var MOIS = ['JANVIER', 'FÉVRIER', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUILLET', 'AOÛT', 'SEPTEMBRE', 'OCTOBRE', 'NOVEMBRE', 'DÉCEMBRE'];

// ---------- export ----------
function blob(cv, type, qual) { return new Promise(function (ok) { cv.toBlob(ok, type || 'image/png', qual); }); }
function telecharger(b, nom) { var u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = nom; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
function jsPDF() {
  if (window.jspdf) return Promise.resolve(window.jspdf.jsPDF);
  return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'; s.onload = function () { ok(window.jspdf.jsPDF); }; s.onerror = ko; document.head.appendChild(s); });
}
function nomFichier(ext) { return ('Carte_' + joliPrenom(S.prenom) + '_' + String(S.nom || '').toUpperCase()).replace(/[^A-Za-z0-9À-ÿ_-]+/g, '_') + '.' + ext; }
// Planche A4 : 9 cartes (taille selon les réglages d'impression), traits de coupe aux coins
// traits de coupe pour une grille de cartes séparées par une bande blanche (décision du 07/12, 15h59)
function traitsCoupe(doc, xs, ys, top, bas, gauche, droite) {
  doc.setDrawColor(120); doc.setLineWidth(0.2);
  xs.forEach(function (x) { doc.line(x, top - 6, x, top - 1.5); doc.line(x, bas + 1.5, x, bas + 6); });
  ys.forEach(function (y) { doc.line(gauche - 6, y, gauche - 1.5, y); doc.line(droite + 1.5, y, droite + 6, y); });
}
var GAP = 4; // bande blanche de 4 mm entre les cartes : on coupe dedans, sans entamer les cartes
// ---------- réglages d'impression (retour de Dorian du 10/12) ----------
// l : largeur imprimée de la carte (la hauteur suit, proportions 63 x 88). Décision de Dorian (10/12, 12h03) :
// carte imprimée en 59 x 82, pochette 65 x 95 (3 mm de soudure sur les côtés, environ 6 mm en haut et en bas).
// dx, dy : décalage du verso mesuré avec la feuille test (+ = à droite / vers le bas, vu côté recto).
// Gardé sur cet appareil (chaque imprimante a son propre décalage).
var TAILLES = [[59, 'Pochette 65 × 95 : carte 59 × 82 mm'], [63, 'Taille réelle 63 × 88 mm (pochette 75 × 105, recoupée en 69 × 95)']];
function lireImp() { var r = { l: 59, dx: 0, dy: 0 }; try { var o = JSON.parse(localStorage.getItem('cloca_impression') || '{}'); ['l', 'dx', 'dy'].forEach(function (k) { if (isFinite(+o[k]) && o[k] !== '' && o[k] != null) r[k] = +o[k]; }); } catch (e) {} if (r.l < 50 || r.l > 63) r.l = 59; r.dx = Math.max(-8, Math.min(8, r.dx)); r.dy = Math.max(-8, Math.min(8, r.dy)); return r; }
function ecrireImp(r) { try { localStorage.setItem('cloca_impression', JSON.stringify(r)); } catch (e) {} }
// géométrie de la planche A4 (3 x 3), centrée
function grille() {
  var I = lireImp(), cw = I.l, ch = Math.round(I.l * 88 / 63 * 10) / 10, x0 = (210 - 3 * cw - 2 * GAP) / 2, y0 = (297 - 3 * ch - 2 * GAP) / 2, xs = [], ys = [];
  for (var a = 0; a < 3; a++) { xs.push(x0 + a * (cw + GAP)); xs.push(x0 + a * (cw + GAP) + cw); ys.push(y0 + a * (ch + GAP)); ys.push(y0 + a * (ch + GAP) + ch); }
  return { I: I, cw: cw, ch: ch, x0: x0, y0: y0, xs: xs, ys: ys, bas: y0 + 3 * ch + 2 * GAP, droite: x0 + 3 * cw + 2 * GAP };
}
// en « retourner sur le bord long », le point (x, y) du verso tombe derrière (210 - x, y) du recto.
// Si la feuille test montre le verso décalé de dx vers la droite (vu côté recto), on le dessine dx plus loin dans son propre repère.
// planche recto verso (décision de Dorian du 07/12, 16h14) : une seule carte imprimée des deux côtés de la feuille.
// Page impaire : 9 versos (colonnes inversées) ; page paire : leurs 9 rectos pour tomber pile derrière
// (impression recto verso, « retourner sur le bord long »). Bande blanche de 4 mm pour couper.
function pdfPaires(paires) {
  return jsPDF().then(function (PDF) {
    var G = grille(), cw = G.cw, ch = G.ch, x0 = G.x0, y0 = G.y0, vx = G.I.dx, vy = -G.I.dy;
    var doc = new PDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    for (var f = 0; f < paires.length; f += 9) {
      var lot = paires.slice(f, f + 9);
      if (f) doc.addPage('a4', 'portrait');
      // page 1 : les versos (colonnes inversées) ; page 2 : les rectos (demande de Dorian, 16h19)
      lot.forEach(function (p, i) { if (p.v) doc.addImage(p.v, 'JPEG', x0 + (2 - i % 3) * (cw + GAP) + vx, y0 + Math.floor(i / 3) * (ch + GAP) + vy, cw, ch); });
      doc.setFontSize(7); doc.setTextColor(120); doc.text('VERSO · recto verso, retourner sur le bord long · échelle 100 % · ' + cw + ' x ' + ch + ' mm' + (vx || vy ? ' · décalage ' + G.I.dx + ' / ' + G.I.dy : ''), 105, 293, { align: 'center' });
      doc.addPage('a4', 'portrait');
      lot.forEach(function (p, i) { doc.addImage(p.r, 'JPEG', x0 + (i % 3) * (cw + GAP), y0 + Math.floor(i / 3) * (ch + GAP), cw, ch); });
      traitsCoupe(doc, G.xs, G.ys, y0, G.bas, x0, G.droite);
      doc.setFontSize(7); doc.setTextColor(120); doc.text('RECTO', 105, 293, { align: 'center' });
    }
    doc.save('Planche_cartes_recto_verso.pdf');
  });
}
function pdfPlanche(cartes) {
  return jsPDF().then(function (PDF) {
    var G = grille(), cw = G.cw, ch = G.ch, x0 = G.x0, y0 = G.y0;
    var doc = new PDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    cartes.forEach(function (u, k) {
      var i = k % 9; if (k && !i) doc.addPage('a4', 'portrait');
      doc.addImage(u, 'JPEG', x0 + (i % 3) * (cw + GAP), y0 + Math.floor(i / 3) * (ch + GAP), cw, ch);
      if (i === 8 || k === cartes.length - 1) traitsCoupe(doc, G.xs, G.ys, y0, G.bas, x0, G.droite);
    });
    doc.save('Planche_cartes_Tweener.pdf');
  });
}
// feuille test recto verso : page 1 (verso) = une croix noire au centre de chaque carte ;
// page 2 (recto) = les cadres des cartes et une règle graduée en mm autour de chaque centre.
// On imprime en recto verso, on regarde le recto devant une fenêtre et on lit où tombe la croix du verso.
function pdfTestRV() {
  return jsPDF().then(function (PDF) {
    var G = grille(), cw = G.cw, ch = G.ch, x0 = G.x0, y0 = G.y0, vx = G.I.dx, vy = -G.I.dy;
    var doc = new PDF({ unit: 'mm', format: 'a4', orientation: 'portrait' }), centres = [];
    for (var i = 0; i < 9; i++) centres.push([x0 + (i % 3) * (cw + GAP) + cw / 2, y0 + Math.floor(i / 3) * (ch + GAP) + ch / 2]);
    // verso
    doc.setDrawColor(0); doc.setLineWidth(0.5);
    centres.forEach(function (c) { var x = 210 - c[0] + vx, y = c[1] + vy; doc.line(x - 12, y, x + 12, y); doc.line(x, y - 12, x, y + 12); });
    doc.setFontSize(9); doc.setTextColor(80); doc.text('VERSO de la feuille test', 105, 290, { align: 'center' });
    // recto
    doc.addPage('a4', 'portrait');
    doc.setDrawColor(170); doc.setLineWidth(0.2);
    for (var k = 0; k < 9; k++) doc.rect(x0 + (k % 3) * (cw + GAP), y0 + Math.floor(k / 3) * (ch + GAP), cw, ch);
    doc.setDrawColor(220, 30, 30); doc.setTextColor(220, 30, 30); doc.setFontSize(5);
    centres.forEach(function (c) {
      var x = c[0], y = c[1];
      doc.setLineWidth(0.15); doc.line(x - 10, y, x + 10, y); doc.line(x, y - 10, x, y + 10);
      for (var m = -10; m <= 10; m++) {
        var t = m % 5 ? 1 : 2; if (!m) continue;
        doc.line(x + m, y - t, x + m, y + t); doc.line(x - t, y + m, x + t, y + m);
        if (!(m % 5)) { doc.text((m > 0 ? '+' : '') + m, x + m, y - 3, { align: 'center' }); doc.text((m > 0 ? '+' : '') + m, x + 3.2, y + m + 0.6); }
      }
    });
    doc.setTextColor(40); doc.setFontSize(9);
    doc.text('RECTO de la feuille test · imprimer en recto verso, retourner sur le bord long, échelle 100 %', 105, y0 - 9, { align: 'center' });
    doc.text('Regarde ce côté devant une fenêtre : lis où tombe le centre de la croix noire sur la règle rouge.', 105, G.bas + 8, { align: 'center' });
    doc.text('Horizontal : + si elle est à droite. Vertical : + si elle est en bas. Note les deux valeurs dans « Réglages d\'impression ».', 105, G.bas + 13, { align: 'center' });
    doc.setFontSize(7); doc.setTextColor(120); doc.text('Carte ' + cw + ' x ' + ch + ' mm · décalage déjà appliqué : ' + G.I.dx + ' / ' + G.I.dy + ' mm', 105, 290, { align: 'center' });
    doc.save('Feuille_test_recto_verso.pdf');
  });
}
// fenêtre des réglages d'impression
function ouvrirReglagesImp() {
  var I = lireImp(), fond = document.createElement('div');
  fond.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
  fond.innerHTML = '<div class="card stack" style="max-width:440px;width:100%;max-height:90vh;overflow:auto">' +
    '<b>Réglages d\'impression des cartes</b>' +
    '<label class="l">Taille imprimée<select class="f" id="imp-l">' + TAILLES.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === I.l ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
    '<span class="mut xs">Il faut au moins 3 mm de plastique soudé tout autour. Pochette 65 × 95 : carte 59 × 82, bien centrée (3 mm sur les côtés, 6 mm en haut et en bas). Une carte de 63 mm n\'y laisse que 1 mm sur les côtés : ça se décolle.</span>' +
    '<div class="sect" style="margin-top:6px">Décalage du verso</div>' +
    '<span class="mut xs">1. Imprime la feuille test en recto verso (bord long, échelle 100 %). 2. Regarde le recto devant une fenêtre. 3. Note où tombe le centre de la croix noire sur la règle rouge.</span>' +
    '<div style="display:flex;gap:8px"><label class="l" style="flex:1">Horizontal (mm, + = à droite)<input class="f" id="imp-dx" type="number" step="0.5" min="-8" max="8" value="' + I.dx + '"></label>' +
    '<label class="l" style="flex:1">Vertical (mm, + = en bas)<input class="f" id="imp-dy" type="number" step="0.5" min="-8" max="8" value="' + I.dy + '"></label></div>' +
    '<span class="mut xs">Si tu refais la feuille test après réglage, la croix doit tomber sur 0. Si elle est encore décalée, ajoute la nouvelle valeur à l\'ancienne. Réglage gardé sur cet appareil.</span>' +
    '<div class="toolbar" style="margin:0;flex-wrap:wrap"><button class="btn sm ghost" id="imp-test">Feuille test (PDF)</button><button class="btn sm ok" id="imp-ok">Enregistrer</button><button class="btn sm ghost" id="imp-x">Fermer</button></div></div>';
  document.body.appendChild(fond);
  var q = function (id) { return fond.querySelector('#' + id); };
  var lire = function () { return { l: +q('imp-l').value, dx: +q('imp-dx').value || 0, dy: +q('imp-dy').value || 0 }; };
  var fermer = function () { fond.remove(); };
  fond.onclick = function (e) { if (e.target === fond) fermer(); };
  q('imp-x').onclick = fermer;
  q('imp-ok').onclick = function () { ecrireImp(lire()); var r = lireImp(); toast('Impression : ' + r.l + ' mm de large, verso ' + r.dx + ' / ' + r.dy + ' mm'); fermer(); };
  q('imp-test').onclick = function () { ecrireImp(lire()); pdfTestRV().catch(function () { toast('PDF impossible'); }); };
}

// ---------- page ----------
var CMD_MODES = { especes: 'Espèces', cb: 'Carte', cheque: 'Chèque', virement: 'Virement', autre: 'Autre' };
var CMD_ETATS = [['attente', 'À payer'], ['nouvelle', 'À préparer'], ['imprimee', 'À remettre'], ['remise', 'Remises'], ['annulee', 'Annulées'], ['palette', '🖨️ Palette']];
// palette d'impression (demande de Dorian, 14/12) : commandes de cartes mises de côté pour la prochaine planche, payées ou non.
// Gardée sur l'appareil, comme les réglages d'impression. Une commande quitte la palette toute seule quand elle avance :
// imprimée (si elle a été ajoutée avant l'impression), remise ou annulée.
var PAL_CLE = 'cloca_palette';
function lirePal() { try { var l = JSON.parse(localStorage.getItem(PAL_CLE) || '[]'); return Array.isArray(l) ? l.filter(function (x) { return x && typeof x.id === 'string'; }) : []; } catch (e) { return []; } }
function ecrirePal(l) { try { localStorage.setItem(PAL_CLE, JSON.stringify(l)); } catch (e) {} }
function surPal(id) { return lirePal().some(function (x) { return x.id === id; }); }
function ajouterPal(l) { var p = lirePal(), n = 0; l.forEach(function (c) { if (!p.some(function (x) { return x.id === c.id; })) { p.push({ id: c.id, de: c.statut }); n++; } }); ecrirePal(p); return n; }
function retirerPal(ids) { ecrirePal(lirePal().filter(function (x) { return ids.indexOf(x.id) < 0; })); }
// carte par carte (demande de Dorian, 18/12) : dans la palette, chaque carte d'une commande se coche ou se décoche
// (ex. carte coach déjà imprimée). Les cartes décochées sont notées avec la commande : sans = numéros des lignes items.
function sansPal(id) { var x = lirePal().filter(function (y) { return y.id === id; })[0]; return x && Array.isArray(x.sans) ? x.sans : []; }
function basculerPal(id, k, garder) {
  ecrirePal(lirePal().map(function (x) {
    if (x.id !== id) return x;
    var l = (Array.isArray(x.sans) ? x.sans : []).filter(function (n) { return n !== k; }); if (!garder) l.push(k);
    return Object.assign({}, x, { sans: l });
  }));
}
// cartes libres (demande de Dorian, 14/12, 12h38) : cartes faites dans le générateur du service Cartes, sans commande.
// Recto et verso gardés en image sur l'appareil, avec la palette.
var LIB = { db: null }, NLIB = 0;
function libDb() {
  return LIB.db || (LIB.db = new Promise(function (ok, ko) {
    var r = indexedDB.open('cloca_palette', 1);
    r.onupgradeneeded = function () { r.result.createObjectStore('cartes', { keyPath: 'id' }); };
    r.onsuccess = function () { ok(r.result); }; r.onerror = function () { LIB.db = null; ko(r.error); };
  }));
}
function libOp(mode, fn) { return libDb().then(function (db) { return new Promise(function (ok, ko) { var tx = db.transaction('cartes', mode), res = fn(tx.objectStore('cartes')); tx.oncomplete = function () { ok(res && res.result); }; tx.onerror = tx.onabort = function () { ko(tx.error); }; }); }); }
function lirePalLib() { return libOp('readonly', function (s) { return s.getAll(); }).then(function (l) { return (l || []).sort(function (a, b) { return a.le - b.le; }); }).catch(function () { return []; }); }
function ajouterPalLib(c) { return libOp('readwrite', function (s) { s.put(c); }); }
function retirerPalLib(ids) { return ids.length ? libOp('readwrite', function (s) { ids.forEach(function (i) { s.delete(i); }); }) : Promise.resolve(); }
function palFinie(x, c) { return !c || c.statut === 'remise' || c.statut === 'annulee' || (c.statut === 'imprimee' && x.de !== 'imprimee'); }
function champ(id, label, type, extra) {
  return '<label class="l">' + label + '<input id="' + id + '" type="' + (type || 'text') + '"' + (extra || '') + '></label>';
}
// cmd : onglet « Commandes » de la Boutique (mêmes commandes, studio fermé tant qu'on n'ouvre pas une affiche)
function arCartesPage(box, cmd) {
  box.innerHTML = '<div class="card"><div class="skel" style="height:120px"></div></div>';
  // commandes : les noms des joueurs concernés suffisent, même sans accès aux fiches des adhérents
  Promise.all([chargerPers(), cmd ? q(sb.rpc('arena_cartes_joueurs')).catch(function () { return []; }) : []]).then(function (rp) {
    var pers = (rp[0] || []).slice(), A = cmd && cmd.articles, D = cmd ? cmd.droits : { encaisser: true, preparer: true, remettre: true };
    (rp[1] || []).forEach(function (x) { if (!pers.some(function (p) { return p.id === x.id; })) pers.push(Object.assign({ arena_id: true, actif: true }, x)); });
    var J = (pers || []).filter(function (p) { return p.arena_id && p.actif !== false; }).sort(function (a, b) { return (a.prenom + a.nom).localeCompare(b.prenom + b.nom, 'fr'); });
    box.innerHTML =
      '<div class="card stack" style="margin-bottom:12px"' + (cmd ? ' hidden' : '') + '><b>Cartes CLOC\'ARENA</b>' +
      '<span class="small mut">Choisis un joueur : le palier (contour de la carte) et les stats se remplissent tout seuls. Bronze à Diamant : stats du jour de l\'exploit ; Commune : stats du jour. Tout reste modifiable avant l\'export.<br>' +
      '<b>Carte</b> imprimée en 59 x 82 mm pour une pochette 65 x 95 (image, PDF taille réelle ou planche A4 de 9 cartes) · <b>Affiche MAG</b> couverture de magazine à encadrer, en A4 ou A3.</span>' +
      '</div>' +
      (cmd ? '' : '<a class="card" href="#/boutique/commandes" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;color:inherit;text-decoration:none"><span><b>Commandes des familles</b><br><span class="small mut" id="cmd-n">Rangées dans Boutique et ardoise</span></span><b aria-hidden="true">→</b></a>') +
      '<div class="card stack" id="cmd-z" style="margin-bottom:12px">' + (cmd ? '' : '<b>🖨️ Palette d\'impression</b><span class="small mut">Les cartes faites ici avec « Ajouter à la palette » et les commandes mises de côté dans Boutique et ardoise, sur une même planche. Gardée sur cet appareil.</span>') + '<div class="chips" style="margin:0"' + (cmd ? '' : ' hidden') + '>' + CMD_ETATS.map(function (x, i) { return '<button type="button" class="chip' + (i === 1 ? ' on' : '') + '" data-cmdf="' + x[0] + '">' + x[1] + '<span data-cmdn="' + x[0] + '"></span></button>'; }).join('') + '</div><input type="hidden" id="cmd-f" value="' + (cmd ? 'nouvelle' : 'palette') + '"><div id="cmd-a" class="stack" style="gap:8px" hidden></div><b class="small" id="cmd-t2" hidden>Cartes CLOC\'ARENA</b><div id="cmd-pr" class="stack" style="gap:4px" hidden></div>' +
      '<div id="cmd-l" class="stack" style="gap:6px"><span class="mut small">Chargement…</span></div>' +
      '<div class="toolbar" id="cmd-t" style="margin:0;flex-wrap:wrap"><select class="f" id="cmd-pm" aria-label="Payé comment ?" style="width:auto">' + Object.keys(CMD_MODES).map(function (k) { return '<option value="' + k + '">' + CMD_MODES[k] + '</option>'; }).join('') + '</select><button class="btn sm ok" id="cmd-pay" disabled>Payé au club</button><button class="btn sm" id="cmd-rec" disabled>Planche recto verso (PDF)</button><button class="btn sm ghost" id="cmd-ver" disabled>Versos seuls (PDF)</button><button class="btn sm ghost" id="cmd-imp" type="button">Réglages d\'impression</button><button class="btn sm ghost" id="cmd-padd" disabled>Ajouter à la palette</button><button class="btn sm ghost" id="cmd-pvide">Vider la palette</button><button class="btn sm ok" id="cmd-ok" disabled>C\'est imprimé</button><button class="btn sm ok" id="cmd-rem" disabled>C\'est remis</button><button class="btn sm ghost" id="cmd-ann" disabled>Annuler la commande</button></div>' +
      '<span class="mut xs" id="cmd-aide"></span></div>' +
      '<div id="ca-studio"' + (cmd ? ' hidden' : '') + '>' +
      '<div class="card stack" style="margin-bottom:12px">' +
      '<div class="chips" style="margin:0"><button class="chip on" data-caqui="joueur">Joueurs</button><button class="chip" data-caqui="coach">Coachs</button></div>' +
      '<label class="l"><span id="ca-jql">Joueur</span><input class="f" id="ca-jq" autocomplete="off" placeholder="Tape le début du prénom ou du nom…"></label><div id="ca-jl" class="stack" style="gap:2px"></div>' +
      '<select id="ca-j" hidden><option value="">Choisir un joueur…</option>' + J.map(function (p) { return '<option value="' + p.id + '">' + esc(joliPrenom(p.prenom) + ' ' + String(p.nom || '').toUpperCase()) + (p.niveau_arena ? ' · ' + esc(p.niveau_arena) : '') + '</option>'; }).join('') + '</select></div>' +
      '<div id="ca-z" style="display:none">' +
      '<div class="card stack" id="ca-coll" style="margin-bottom:12px;display:none"><b id="ca-colt">Cartes disponibles</b>' +
      '<span class="mut xs">Touche une carte pour l\'ouvrir et la modifier avant l\'export.</span>' +
      '<div id="ca-colz" style="display:flex;gap:12px;flex-wrap:wrap"></div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start">' +
      '<div class="card stack" style="flex:0 1 330px;align-items:center"><div class="chips" style="justify-content:center;margin:0"><button class="chip on" data-camode="carte">Carte</button><button class="chip" data-camode="verso">Verso</button><button class="chip" data-camode="mag">Affiche MAG</button></div><canvas id="ca-cv" style="width:100%;max-width:300px;height:auto;border-radius:12px;touch-action:none;cursor:grab;box-shadow:0 6px 24px rgba(0,0,0,.25)"></canvas>' +
      '<span class="mut xs" id="ca-aide">Ajoute une photo, puis fais-la glisser sur la carte pour la placer.</span>' +
      '<div class="toolbar" style="margin:0;flex-wrap:wrap;justify-content:center"><button class="btn sm" id="ca-png">Image HD</button><button class="btn sm ghost" id="ca-pdf">PDF carte</button><button class="btn sm ghost" id="ca-sh">Partager</button><button class="btn sm ghost" id="ca-ouv">Voir l\'ouverture</button></div>' +
      '<div class="toolbar" id="ca-plr" style="margin:0;flex-wrap:wrap;justify-content:center"><button class="btn sm" id="ca-add">Ajouter à la palette</button><button class="btn sm ghost" id="ca-pl">Voir la palette</button><button class="btn sm ghost" id="ca-imp" type="button">Réglages d\'impression</button></div></div>' +
      '<div class="card stack" style="flex:1 1 320px">' +
      '<div id="ca-palf"><div class="sect">Palier de la carte</div>' +
      '<label class="l">Palier (contour)<select id="ca-palier">' + CFG.paliers.map(function (p) { return '<option value="' + p.id + '">' + esc(p.nom) + '</option>'; }).join('') + '</select></label>' +
      '<span class="mut xs" id="ca-palnote"></span>' +
      '<div id="ca-evz" style="display:none;margin-top:8px"><label class="l">Événement du joueur<select id="ca-ev"></select></label>' +
      '<div class="row3"><label class="l">Type<select id="ca-evtype">' + Object.keys(CFG.evenements).map(function (k) { return '<option value="' + k + '">' + esc(CFG.evenements[k]) + '</option>'; }).join('') + '</select></label>' +
      champ('ca-evtitre', 'Titre (sur le ruban)', 'text', ' maxlength="40" placeholder="Ex. Passage niveau Orange"') + champ('ca-evjour', 'Date', 'date') + '</div>' +
      '<div class="toolbar" style="margin:0"><button class="btn sm ghost" id="ca-evsave">Enregistrer l\'événement</button></div>' +
      '<span class="mut xs">Enregistré, l\'événement reste dans la collection du joueur.</span></div></div>' +
      '<div id="ca-versof" style="display:none"><div class="sect">Verso</div><span class="mut xs">Le même verso pour toutes les cartes. En option, le mot du coach (édition spéciale).</span>' +
      '<label class="c"><input type="checkbox" id="ca-vcon"> Ajouter le mot du coach</label>' +
      '<div id="ca-vcz" style="display:none"><label class="l">Mot du coach (2 ou 3 phrases, 260 caractères max)<textarea class="f" id="ca-vtx" rows="3" maxlength="260" placeholder="Ex. Quelle progression cette saison ! Continue comme ça, je suis fier de toi."></textarea></label>' + champ('ca-vsig', 'Signature', 'text', ' placeholder="Ex. David, coach"') + '</div></div>' +
      '<div id="ca-commun">' +
      '<div id="ca-photoz"><div class="sect">Photo</div>' +
      '<div class="toolbar" style="margin:0;flex-wrap:wrap"><button class="btn sm ghost" id="ca-pp" style="display:none">Photo du profil</button><label class="btn sm ghost" style="cursor:pointer">Prendre ou choisir une photo<input id="ca-f" type="file" accept="image/*" style="display:none"></label><button class="btn sm ghost" id="ca-px" style="display:none">Retirer</button></div>' +
      '<label class="l" id="ca-zl" style="display:none">Zoom<input id="ca-zoom" type="range" min="1" max="3" step="0.01" value="1"></label></div>' +
      '<div class="sect">Fond derrière le joueur</div>' +
      '<div class="chips" id="ca-fonds" style="margin:0"><button class="chip on" data-cafond="">Aucun</button>' + FONDS.map(function (f) { return '<button class="chip" data-cafond="' + f.id + '">' + esc(f.nom) + '</button>'; }).join('') + '</div>' +
      '<label class="c" id="ca-tl" style="display:none"><input type="checkbox" id="ca-teinte" checked> Néons à la couleur du niveau</label>' +
      '<span class="mut xs" id="ca-fondaide">Pour une photo détourée (sans fond). Avec un fond, tu peux dézoomer et descendre le joueur pour poser ses pieds sur le sol.</span>' +
      '<div class="sect">Joueur</div>' +
      '<div class="row3">' + champ('ca-prenom', 'Prénom') + champ('ca-nom', 'Nom') +
      '<label class="l">Niveau<select id="ca-niveau">' + NIV.map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select></label>' +
      '<label class="l">Carte<select id="ca-sexe"><option value="F">Filles</option><option value="M">Garçons</option></select></label></div>' +
      '<div id="ca-jstats"><div class="sect">Meilleur classement</div>' +
      '<div class="row3"><label class="l">Classement<select id="ca-mtype"><option value="niveau">Dans son niveau</option><option value="general">Général</option><option value="sexe">Filles / garçons</option></select></label>' +
      champ('ca-meilleur', 'Rang', 'number', ' min="1" inputmode="numeric"') + champ('ca-mdate', 'Date', 'text', ' placeholder="Ex. NOV. 2026"') + '</div>' +
      '<div class="sect">Stats</div>' +
      '<span class="mut xs">Cases affichées sur la carte : choisis-en de 1 à 4.</span>' +
      '<div class="chips" id="ca-cases" style="margin:0">' + CFG.stats.map(function (s) { return '<button class="chip" data-cacase="' + s.id + '">' + esc(s.lib) + '</button>'; }).join('') + '</div>' +
      '<div class="row3">' + champ('ca-matchs', 'Matchs', 'number', ' min="0" inputmode="numeric"') + champ('ca-victoires', 'Victoires', 'number', ' min="0" inputmode="numeric"') + champ('ca-points', 'Points', 'text', ' inputmode="decimal"') + champ('ca-pct', '% victoires', 'text', ' inputmode="numeric"') +
      champ('ca-part', 'Participations', 'number', ' min="0" inputmode="numeric"') + champ('ca-prog', 'Progression (places regagnées)', 'number', ' min="0" inputmode="numeric"') + champ('ca-mois', 'Places gagnées ce mois', 'number', ' inputmode="numeric"') +
      champ('ca-serie', 'Meilleure série de victoires', 'number', ' min="0" inputmode="numeric"') + champ('ca-record', 'Record de points en une journée', 'text', ' inputmode="decimal"') + '</div>' +
      '<div class="sect">Rangs</div>' +
      '<div class="row3">' + champ('ca-rg', 'Général', 'number', ' min="1" inputmode="numeric"') + champ('ca-rn', 'Niveau', 'number', ' min="1" inputmode="numeric"') + champ('ca-rs', '<span id="ca-rsl">Filles</span>', 'number', ' min="1" inputmode="numeric"') + '</div>' +
      '</div>' +
      '<div id="ca-coachf" style="display:none"><div class="sect">Coach</div>' +
      '<div class="row3">' + champ('ca-cfn', 'Fonction (ruban sur la photo)', 'text', ' maxlength="34" placeholder="Ex. Enseignant DE"') + champ('ca-cdep', 'Au club depuis (année)', 'number', ' min="1950" max="2100" inputmode="numeric" placeholder="Ex. 2014"') + '</div>' +
      '<span class="mut xs" id="ca-csais"></span>' +
      '<div class="sect">Cases (1 à 4)</div><span class="mut xs">Titre au-dessus, valeur en dessous. Une case sans valeur n\'apparaît pas. Pas de classement FFT.</span>' +
      [0, 1, 2, 3].map(function (i) { return '<div class="row3">' + champ('ca-ccl' + i, 'Titre ' + (i + 1), 'text', ' maxlength="14"') + champ('ca-ccv' + i, 'Valeur ' + (i + 1), 'text', ' maxlength="18"') + '</div>'; }).join('') +
      '<label class="l">Rôles et responsabilités au club (2 lignes max)<textarea class="f" id="ca-cro" rows="2" maxlength="120" placeholder="Ex. Responsable école de tennis · Capitaine équipe 1"></textarea></label>' +
      '<div class="toolbar" style="margin:0"><button class="btn sm" id="ca-csave">Enregistrer comme carte de référence</button></div><span class="mut xs" id="ca-cref"></span>' +
      '</div>' +
      champ('ca-date', 'Date de la carte', 'text', ' placeholder="Ex. NOV. 2026"') +
      '</div>' +
      '<div id="ca-magf" style="display:none"><div class="sect">Affiche MAG</div>' +
      '<div class="row3"><label class="l">Format du PDF<select id="ca-fmt"><option value="A4">A4 (21 x 29,7 cm)</option><option value="A3">A3 (29,7 x 42 cm)</option></select></label>' + champ('ca-num', 'Numéro (en haut à gauche)') + '</div>' +
      '<div class="sect">Options</div><div' + (PHOTO_MAG ? '' : ' style="display:none"') + '><label class="c"><input type="checkbox" id="ca-pon" checked> Mettre la photo du joueur <span class="mut xs">(décoché : la mascotte seule en couverture)</span></label>' +
      '<div class="row3" id="ca-pz"><label class="l">Place de la photo<select id="ca-style"><option value="mascotte">Mascotte en couverture + photo en polaroïd</option><option value="photo">Photo en pleine page</option></select></label>' + champ('ca-leg', 'Légende du polaroïd') + '</div></div>' +
      '<label class="c" style="margin-top:6px"><input type="checkbox" id="ca-con"> Ajouter le mot du coach</label>' +
      '<div id="ca-cz" style="display:none"><label class="l">Mot du coach (220 caractères max)<textarea class="f" id="ca-ctx" rows="3" maxlength="220" placeholder="Ex. Une saison pleine d\'envie : tu ne lâches rien et ça se voit sur le court !"></textarea></label>' + champ('ca-csig', 'Signature', 'text', ' placeholder="Ex. David, ton coach"') + '</div>' +
      '<div class="sect">Titres de la une <button class="btn sm ghost" id="ca-retitre" style="margin-left:8px">Reproposer</button></div>' +
      '<div class="row3">' + champ('ca-h1a', 'Gros titre') + champ('ca-h1c', 'À côté (date)') + champ('ca-h1b', 'Sous le gros titre') + '</div>' +
      '<div class="row3">' + champ('ca-h2a', 'Titre 2') + champ('ca-h2b', 'Détail 2') + '</div>' +
      '<div class="row3">' + champ('ca-h3a', 'Titre 3') + champ('ca-h3b', 'Détail 3') + '</div>' +
      '<div class="row3">' + champ('ca-h4a', 'Titre 4') + champ('ca-h4b', 'Détail 4') + '</div>' +
      '<span class="mut xs">Sans photo, la mascotte du niveau prend la couverture. 1,5 cm restent libres sur les bords pour les cadres avec passe-partout.</span></div>' +
      '<span class="mut xs" id="ca-note"></span>' +
      '</div></div></div></div>';

    var cv = $('ca-cv'), enCours = null;
    var rendu = function () {
      if (enCours) { enCours.encore = true; return; }
      enCours = {};
      (C.mode === 'mag' ? dessinerMag(cv, 0.5) : C.mode === 'verso' ? dessinerVerso(cv) : dessiner(cv)).catch(function () { toast('Dessin impossible'); }).then(function () { var e = enCours; enCours = null; if (e && e.encore) rendu(); });
    };
    var lier = function (id, cle, apres) { var el = $(id); el.oninput = el.onchange = function () { S[cle] = el.value; if (apres) apres(); rendu(); }; };
    var remplir = function () {
      $('ca-prenom').value = S.prenom || ''; $('ca-nom').value = S.nom || ''; $('ca-niveau').value = S.niveau || 'Rouge'; $('ca-sexe').value = S.sexe === 'F' ? 'F' : 'M';
      $('ca-meilleur').value = S.meilleur || ''; $('ca-mdate').value = S.meilleurDate || '';
      $('ca-matchs').value = S.matchs; $('ca-victoires').value = S.victoires; $('ca-points').value = nombre(S.points); $('ca-pct').value = S.pct;
      $('ca-rg').value = S.rangGeneral || ''; $('ca-rn').value = S.rangNiveau || ''; $('ca-rs').value = S.rangSexe || ''; $('ca-date').value = S.dateCarte || '';
      $('ca-rsl').textContent = S.sexe === 'F' ? 'Filles' : 'Garçons';
      ['part', 'prog', 'mois', 'serie', 'record'].forEach(function (k) { $('ca-' + k).value = S[k] === undefined || S[k] === null ? '' : S[k]; });
      $('ca-palier').value = S.palier || 'commune'; majCases();
    };
    // cases de stats : 1 à 4 au choix
    // « Progression » et « Ce mois » ne sont proposés que s'ils sont positifs
    var majCases = function () {
      var ok = { prog: parseInt(S.prog, 10) > 0, mois: parseInt(S.mois, 10) > 0 };
      S.cases = (S.cases || []).filter(function (k) { return ok[k] !== false; }); if (!S.cases.length) S.cases = CFG.statsDefaut.slice();
      all('[data-cacase]', box).forEach(function (b) { var k = b.dataset.cacase; b.classList.toggle('on', S.cases.indexOf(k) >= 0); b.style.display = ok[k] === false ? 'none' : ''; });
    };
    all('[data-cacase]', box).forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.cacase, l = (S.cases || []).slice(), i = l.indexOf(k);
        if (i >= 0) { if (l.length === 1) { toast('Garde au moins une case'); return; } l.splice(i, 1); }
        else { if (l.length >= 4) { toast('4 cases maximum : retires-en une d\'abord'); return; } l.push(k); l.sort(function (a, c) { return CFG.stats.map(function (x) { return x.id; }).indexOf(a) - CFG.stats.map(function (x) { return x.id; }).indexOf(c); }); }
        S.cases = l; majCases(); rendu();
      };
    });
    // stats d'une source : jour de l'exploit (Bronze à Diamant) ou aujourd'hui (Commune, Légendaire, Événement)
    var appliquerStats = function (src) {
      src = src || {};
      S.matchs = src.matchs || 0; S.victoires = src.victoires || 0; S.points = src.points || 0;
      S.rangGeneral = src.rang_general || ''; S.rangNiveau = src.rang_niveau || ''; S.rangSexe = src.rang_sexe || '';
      S.part = src.participations === undefined ? '' : src.participations; S.prog = src.progression === undefined ? null : src.progression;
      S.mois = src.mois === undefined ? null : src.mois; S.serie = src.serie === undefined ? '' : src.serie; S.record = src.record === undefined ? '' : src.record;
      pct();
    };
    var appliquerPalier = function () {
      var pal = C.pal, ex = pal && pal.exploit, auto = pal ? pal.palier : 'commune', exploitTier = ['bronze', 'argent', 'or', 'diamant'].indexOf(S.palier) >= 0;
      if (exploitTier && ex && auto === S.palier) {
        appliquerStats(pal.stats_exploit);
        $('ca-mtype').value = ex.classement; S.meilleur = ex.rang; S.meilleurDate = moisAn(ex.jour); S.dateCarte = moisAn(ex.jour);
      } else {
        appliquerStats(pal ? pal.stats_jour : { matchs: C.d.matchs, victoires: C.d.victoires, points: C.d.points, rang_general: C.d.rang_general, rang_niveau: C.d.rang_niveau, rang_sexe: C.d.rang_sexe });
        $('ca-mtype').value = 'niveau'; meilleur(); S.dateCarte = S.palier === 'legendaire' ? CFG.saison : moisAn((pal && pal.stats_jour && pal.stats_jour.jour) || C.d.jour || new Date().toISOString());
      }
      remplir(); $('ca-mdate').value = S.meilleurDate || '';
      // note : ce que l'appli a calculé
      var nm = infoPalier(auto).nom, txt;
      if (!pal) txt = 'Calcul automatique du palier pas encore disponible : choisis le palier à la main.';
      else if (!ex) txt = 'Calculé automatiquement : ' + nm + ' (pas encore de place dans un top 10 avec au moins un match joué).';
      else txt = 'Calculé automatiquement : ' + nm + ' (' + ordinal(ex.rang) + ' ' + (ex.classement === 'sexe' ? (S.sexe === 'F' ? 'des filles' : 'des garçons') : ex.classement === 'niveau' ? 'du niveau ' + (ex.niveau || '') : 'du général') + ', ' + moisAn(ex.jour).toLowerCase() + ').';
      if (S.palier !== auto && exploitTier) txt += ' Palier changé à la main : stats du jour.';
      $('ca-palnote').textContent = txt;
      $('ca-evz').style.display = S.palier === 'evenement' ? '' : 'none';
      if (S.palier === 'evenement') remplirEv();
    };
    // cartes Événement : liste du joueur, création
    var remplirEv = function () {
      var evs = (C.pal && C.pal.evenements) || [];
      $('ca-ev').innerHTML = evs.map(function (e, i) { return '<option value="' + i + '">' + esc(e.titre + ' · ' + moisAn(e.jour).toLowerCase()) + '</option>'; }).join('') + '<option value="nouveau">Nouvel événement…</option>';
      if (evs.length) { $('ca-ev').value = '0'; choisirEv(); } else { $('ca-ev').value = 'nouveau'; choisirEv(); }
    };
    var choisirEv = function () {
      var v = $('ca-ev').value, e = v === 'nouveau' ? null : ((C.pal && C.pal.evenements) || [])[+v];
      $('ca-evsave').style.display = e ? 'none' : '';
      $('ca-evtype').disabled = !!e; $('ca-evjour').disabled = !!e;
      if (e) { $('ca-evtype').value = e.type; $('ca-evtitre').value = e.titre; $('ca-evjour').value = e.jour; S.ruban = e.titre; S.dateCarte = moisAn(e.jour); }
      else { $('ca-evtitre').value = ''; S.ruban = ''; $('ca-evtype').value = 'passage_niveau'; $('ca-evjour').value = new Date().toISOString().slice(0, 10); S.dateCarte = moisAn($('ca-evjour').value); }
      $('ca-date').value = S.dateCarte || ''; rendu();
    };
    var meilleur = function () {
      var d = C.d || {}, m = d['meilleur_' + $('ca-mtype').value];
      S.meilleur = m && m.rang ? m.rang : ''; S.meilleurDate = m && m.jour ? moisAn(m.jour) : '';
      $('ca-meilleur').value = S.meilleur; $('ca-mdate').value = S.meilleurDate;
    };
    var pct = function () { var m = parseInt(S.matchs, 10), v = parseInt(S.victoires, 10); S.pct = m > 0 && v >= 0 ? String(Math.round(v * 100 / m)) : '–'; $('ca-pct').value = S.pct; };
    var majPhoto = function () {
      var a = !!C.photo, ou = C.mode === 'mag' ? 'l\'affiche' : 'la carte'; $('ca-zl').style.display = a ? '' : 'none'; $('ca-px').style.display = a ? '' : 'none';
      $('ca-aide').textContent = a ? 'Fais glisser la photo sur ' + ou + ' pour la placer, et zoome si besoin.' : 'Ajoute une photo, puis fais-la glisser sur ' + ou + ' pour la placer.';
      // Photo trop petite pour une impression nette : on prévient (pleine page A4 ≈ 1700 px, polaroïd ≈ 500 px, carte ≈ 600 px)
      if (a) {
        var cote = Math.min(C.photo.naturalWidth || C.photo.width, C.photo.naturalHeight || C.photo.height);
        var besoin = C.mode !== 'mag' ? 600 : M.photoOn === false ? 0 : M.style === 'photo' ? 1700 : 500;
        if (besoin && cote < besoin) $('ca-aide').textContent = '⚠️ Photo un peu petite (' + cote + ' px) : elle risque d\'être floue à l\'impression. Prends-la plutôt directement avec le téléphone, en pleine résolution.';
      }
    };
    var chargerPhoto = function (src) { return img(src).then(function (i) { C.photo = i; C.zoom = 1; C.dx = 0; C.dy = 0; C.pz = {}; $('ca-zoom').value = 1; majPhoto(); rendu(); }); };
    var chargerPalier = function (id) { return q(sb.rpc('arena_tweener_palier', { p: id })).catch(function () { return null; }); };

    // ---------- commandes des familles (décisions du 07/12) ----------
    var CMD = { liste: [], sel: {}, ouv: {}, br: {}, pal: {}, lib: [], libSel: {} }; // ouv : mots du coach dépliés ; br : textes pas encore enregistrés ; pal : contours déjà calculés
    var nomJ = function (pid) { var p = J.filter(function (x) { return x.id === pid; })[0]; return p ? joliPrenom(p.prenom) + ' ' + String(p.nom || '').toUpperCase() : 'Joueur'; };
    // personnalisations de plus de 7 jours sans commande : photo et réglages effacés
    var purger = function () {
      return q(sb.rpc('arena_cartes_perimees')).then(function (l) {
        l = l || []; var ch = l.map(function (x) { return x.photo_path; }).filter(Boolean);
        return Promise.resolve(ch.length ? sb.storage.from('cartes').remove(ch) : null).then(function () {
          return Promise.all(l.map(function (x) { return q(sb.from('arena_cartes_perso').delete().eq('personne_id', x.personne_id).eq('carte', x.carte)); }));
        });
      }).catch(function () { });
    };
    var majBoutonsCmd = function () {
      var f = $('cmd-f').value, nl = f === 'palette' ? libChoisies().length : 0, n = Object.keys(CMD.sel).length;
      $('cmd-rec').disabled = $('cmd-ver').disabled = !(n + nl) || f === 'annulee';
      $('cmd-ok').disabled = $('cmd-ann').disabled = $('cmd-pay').disabled = $('cmd-rem').disabled = $('cmd-padd').disabled = !n;
      if (f === 'palette') $('cmd-ok').disabled = !(n + nl);
      // seuls les boutons utiles à l'étape, et autorisés dans Rôles et accès (la base vérifie aussi)
      var vide = !CMD.liste.length && !(f === 'palette' && (CMD.lib || []).length), voir = function (id, oui) { $(id).style.display = oui && !vide ? '' : 'none'; };
      voir('cmd-pm', D.encaisser && f === 'attente'); voir('cmd-pay', D.encaisser && f === 'attente');
      // réimpression possible depuis « À remettre » (demande de Dorian, 11/12) : planche et versos, sans changer le statut
      ['cmd-rec', 'cmd-ver'].forEach(function (x) { voir(x, D.preparer && (f === 'nouvelle' || f === 'imprimee' || f === 'palette')); });
      voir('cmd-ok', D.preparer && (f === 'nouvelle' || f === 'palette'));
      voir('cmd-padd', D.preparer && (f === 'attente' || f === 'nouvelle' || f === 'imprimee')); voir('cmd-pvide', D.preparer && f === 'palette');
      voir('cmd-ann', D.preparer && (f === 'nouvelle' || f === 'attente')); voir('cmd-rem', D.remettre && f === 'imprimee');
      $('cmd-aide').textContent = vide ? '' : f === 'palette' ? 'Commandes mises de côté et cartes libres pour la prochaine planche, gardées sur cet appareil. Décoche ce que tu gardes pour plus tard, ou seulement une carte d\'une commande (ex. carte coach déjà faite), puis « Planche recto verso ». « C\'est imprimé » retire aussi de la palette les cartes libres cochées. Une commande pas encore payée peut être imprimée, mais « C\'est imprimé » attend son paiement. Une commande quitte la palette toute seule une fois imprimée, remise ou annulée.' : f === 'attente' ? 'Pas encore payées : rien à imprimer pour l\'instant. Un paiement en ligne est reconnu tout seul. Si la famille paie au club, coche sa commande, choisis comment, puis « Payé au club » : elle passe dans « À préparer ».'
        : f === 'nouvelle' && D.preparer ? 'Toutes payées. Coche les commandes à imprimer : 9 cartes par feuille, en recto verso (retourner sur le bord long), avec une bande blanche pour couper. Une fois « C\'est imprimé », la famille est prévenue et la commande passe dans « À remettre ». Les photos des familles sont gardées jusqu\'à « C\'est remis ».'
        : f === 'imprimee' ? (D.remettre ? 'Coche ce que tu viens de donner, puis « C\'est remis ». ' : '') + (D.preparer ? 'Besoin de réimprimer ? Coche les commandes puis « Planche recto verso » : rien ne change dans la commande. Les photos sont supprimées seulement à « C\'est remis ».' : '') : '';
    };
    // ---------- mot du coach : écrit dans la commande, avec le verso en direct (demande de Dorian, 07/12, 23h20) ----------
    // enregistré dans la ligne de la commande : items[k].mot_txt et items[k].mot_sig
    var MOT_MAX = 260;
    var motsDe = function (c) { return c.items.map(function (it, k) { return { it: it, k: k, cle: c.id + ':' + k }; }).filter(function (m) { return m.it.mot; }); };
    var etatMots = function (n, reste) { return !reste ? 'écrit' : n > 1 ? reste + ' à écrire' : 'à écrire'; };
    var motActuel = function (m) { return CMD.br[m.cle] || { txt: m.it.mot_txt || '', sig: m.it.mot_sig || '' }; };
    // contour du verso = celui du recto ; null si la carte n'existe plus
    var jourCmd = function (c) { return c && c.created_at ? new Date(c.created_at).toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' }) : null; };
    var palierItem = function (c, it) {
      if (/^coach:/.test(it.carte)) return coachsVente().then(function (lc) { var r = lc.filter(function (x) { return 'coach:' + x.personne_id === it.carte; })[0]; return r ? r.palier || 'or' : null; });
      var pid = c.personne_id;
      var j = jourCmd(c), cle = pid + '|' + (j || ''); // une carte commandée avant une clôture garde son édition
      if (!CMD.pal[cle]) { CMD.pal[cle] = q(sb.rpc('arena_tweener_palier', { p: pid, p_jour: j })); CMD.pal[cle].catch(function () { delete CMD.pal[cle]; }); }
      return CMD.pal[cle].then(function (d) { d = d || {}; return it.carte === 'palier' ? d.palier || 'commune' : (d.evenements || []).some(function (e) { return e.id === it.carte; }) ? 'evenement' : null; });
    };
    var ouvrirMot = function (id, oui) {
      var c = CMD.liste.filter(function (x) { return x.id === id; })[0], z = box.querySelector('[data-motz="' + id + '"]'), b = box.querySelector('[data-motb="' + id + '"]'); if (!c || !z) return;
      if (oui) CMD.ouv[id] = 1; else delete CMD.ouv[id];
      z.hidden = !oui; b.setAttribute('aria-expanded', String(!!oui)); b.querySelector('[data-motf]').style.transform = 'rotate(' + (oui ? 180 : 0) + 'deg)';
      if (oui) { remplirMot(c); var t = z.querySelector('textarea'); if (t) t.focus(); }
    };
    // verso en grand, pleine définition ; un toucher ou Échap referme
    var agrandir = function (toile) {
      var d = document.createElement('dialog'), i = new Image();
      d.setAttribute('aria-label', 'Verso en grand'); d.style.cssText = 'padding:0;border:0;background:none;margin:auto;max-width:none;max-height:none;overflow:visible';
      i.alt = 'Verso de la carte avec le mot du coach. Toucher pour fermer.'; i.src = toile.toDataURL('image/png');
      i.style.cssText = 'display:block;width:min(94vw,' + W + 'px,calc(94vh * ' + W + ' / ' + H + '));border-radius:18px;cursor:zoom-out';
      d.appendChild(i); d.onclick = function () { d.close(); }; d.onclose = function () { d.remove(); };
      document.body.appendChild(d); d.showModal();
    };
    var remplirMot = function (c) {
      var z = box.querySelector('[data-motz="' + c.id + '"]'), l = motsDe(c);
      z.innerHTML = l.map(function (m) {
        var a = motActuel(m);
        return '<div data-motc="' + m.k + '" style="display:flex;flex-wrap:wrap;gap:14px;margin-top:8px;padding:12px;border:1px solid var(--bd);border-radius:12px">' +
          '<div class="stack" style="flex:1 1 260px;min-width:0;gap:8px"><b class="small">' + esc(m.it.titre || 'Carte') + ' de ' + esc(nomJ(c.personne_id)) + '</b>' +
          '<label class="l">Ton mot<textarea class="f" data-mt maxlength="' + MOT_MAX + '" rows="5" style="min-height:130px;font-size:16px;font-weight:400;color:var(--tx)" placeholder="Ex. : Quelle progression depuis septembre ! Continue comme ça.">' + esc(a.txt) + '</textarea></label><span class="mut xs" data-mn></span>' +
          '<label class="l">Signature<input class="f" data-ms maxlength="40" style="font-size:16px;font-weight:400;color:var(--tx)" placeholder="Ex. : David, coach" value="' + esc(a.sig) + '"></label>' +
          '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button type="button" class="btn sm" data-mok>Enregistrer</button><span class="mut xs" data-mi role="status"></span></div></div>' +
          '<div style="flex:0 1 360px;min-width:0;margin:0 auto"><button type="button" data-mz aria-label="Agrandir le verso" style="display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in"><canvas data-mv style="width:100%;aspect-ratio:' + W + '/' + H + ';display:block;border-radius:14px;background:#0b1426"></canvas></button><span class="mut xs" style="display:block;text-align:center;margin-top:6px">Touche la carte pour l\'agrandir</span></div></div>';
      }).join('');
      l.forEach(function (m) {
        var b = z.querySelector('[data-motc="' + m.k + '"]'), t = b.querySelector('[data-mt]'), s = b.querySelector('[data-ms]'), ok = b.querySelector('[data-mok]'), info = b.querySelector('[data-mi]'), cv = b.querySelector('[data-mv]'), minut, num = 0, plein = null;
        // dessiné à part puis recopié : pas de clignotement, et seul le dernier texte tapé s'affiche
        var apercu = function () {
          var n = ++num;
          palierItem(c, m.it).catch(function () { return null; }).then(function (pal) { return dessinerVerso(document.createElement('canvas'), pal || 'commune', { coachOn: true, coachTxt: t.value, coachSig: s.value }); })
            .then(function (tmp) { if (n !== num) return;
              // image à la taille exacte de l'écran : nette, y compris sur téléphone
              plein = tmp; var lw = Math.min(W, Math.round((cv.clientWidth || 360) * Math.max(2, window.devicePixelRatio || 1)));
              cv.width = lw; cv.height = Math.round(lw * H / W);
              var x = cv.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(tmp, 0, 0, cv.width, cv.height);
            }).catch(function () { if (n === num) info.textContent = 'Aperçu indisponible'; });
        };
        var etat = function () {
          var br = CMD.br[m.cle];
          b.querySelector('[data-mn]').textContent = t.value.length + ' / ' + MOT_MAX + ' caractères' + (t.value.length > 150 ? ' · au-delà de 150, ça s\'imprime en très petit' : '');
          ok.disabled = !br; info.textContent = br ? 'Pas encore enregistré' : m.it.mot_txt ? 'Enregistré' : '';
        };
        t.oninput = s.oninput = function () {
          if (t.value.trim() === (m.it.mot_txt || '') && s.value.trim() === (m.it.mot_sig || '')) delete CMD.br[m.cle]; else CMD.br[m.cle] = { txt: t.value, sig: s.value };
          etat(); clearTimeout(minut); minut = setTimeout(apercu, 150);
        };
        ok.onclick = function () {
          ok.disabled = true; info.textContent = 'Enregistrement…';
          enregistrerMots(c).then(function () { toast('Mot du coach enregistré'); }).catch(function () { toast('Enregistrement impossible : ton texte est toujours là, réessaie'); }).then(function () { if (b.isConnected) etat(); });
        };
        b.querySelector('[data-mz]').onclick = function () { if (plein) agrandir(plein); };
        b._etat = etat; etat(); apercu();
      });
    };
    // enregistre tous les textes en attente d'une commande ; relit d'abord la ligne pour ne pas écraser le mot d'un collègue
    var enregistrerMots = function (c) {
      var l = motsDe(c).filter(function (m) { return CMD.br[m.cle]; }); if (!l.length) return Promise.resolve();
      var envoi = l.map(function (m) { return { m: m, br: CMD.br[m.cle] }; });
      return q(sb.from('arena_cartes_commandes').select('items').eq('id', c.id)).then(function (r) {
        if (!r || !r[0]) throw new Error('commande retirée');
        var items = r[0].items;
        envoi.forEach(function (e) { items[e.m.k] = Object.assign({}, items[e.m.k], { mot_txt: e.br.txt.trim().slice(0, MOT_MAX), mot_sig: e.br.sig.trim().slice(0, 40) }); });
        return q(sb.from('arena_cartes_commandes').update({ items: items }).eq('id', c.id).select('id')).then(function (u) {
          if (!u || !u.length) throw new Error('non enregistré');
          envoi.forEach(function (e) { e.m.it.mot_txt = items[e.m.k].mot_txt; e.m.it.mot_sig = items[e.m.k].mot_sig; if (CMD.br[e.m.cle] === e.br) delete CMD.br[e.m.cle]; });
          var n = motsDe(c), reste = n.filter(function (m) { return !m.it.mot_txt; }).length, p = box.querySelector('[data-mote="' + c.id + '"]');
          if (p) { p.textContent = etatMots(n.length, reste); p.style.background = reste ? '#b85c00' : '#1f7a45'; }
          all('[data-motz="' + c.id + '"] [data-motc]', box).forEach(function (b) { if (b._etat) b._etat(); });
        });
      });
    };
    // avant d'imprimer : enregistre ce qui est tapé, puis prévient s'il manque des mots. Renvoie false pour arrêter.
    var motsPrets = function () {
      var l = choisies();
      return Promise.all(l.map(enregistrerMots)).then(function () {
        var m = l.filter(function (c) { var g = aImprimer(c); return motsDe(c).some(function (x) { return !x.it.mot_txt && g.indexOf(x.it) >= 0; }); });
        if (!m.length || confirm('Mot du coach pas encore écrit pour : ' + m.map(function (c) { return nomJ(c.personne_id); }).join(', ') + '.\n\nOK : imprimer quand même, avec le verso normal.\nAnnuler : écrire le mot d\'abord.')) return true;
        ouvrirMot(m[0].id, true); return false;
      }, function () { toast('Mot du coach non enregistré : impression arrêtée, réessaie'); return false; });
    };
    var versoItem = function (it, pal) { return dessinerVerso(document.createElement('canvas'), pal, it && it.mot && it.mot_txt ? { coachOn: true, coachTxt: it.mot_txt, coachSig: it.mot_sig } : { coachOn: false }).then(function (t) { return t.toDataURL('image/jpeg', 0.95); }); };
    var koCmd = function (e) { toast(/pas encore payée|non autorisé|payée en ligne|déjà imprimée|font partie/.test(String(e && e.message)) ? 'Impossible : ' + e.message : 'Action impossible'); };
    // rien n'est fabriqué avant le paiement (décision de Dorian, 08/12)
    var prete = function (c) { return c.paye || (!(+c.total > 0) && (c.detail_prix || {}).complet); };
    var recapPal = function () {
      var z = $('cmd-pr'), f = $('cmd-f').value; if (!z) return;
      z.hidden = !(f === 'palette' && (CMD.liste.length || libChoisies().length || (CMD.lib || []).length)); if (z.hidden) { z.innerHTML = ''; return; }
      var s = choisies(), n = s.reduce(function (t, c) { return t + nbImpr(c); }, 0) + libChoisies().length, fe = Math.ceil(n / 9), li = n ? (9 - n % 9) % 9 : 0, np = s.filter(function (c) { return !prete(c); }).length, af = {};
      s.forEach(function (c) { if (!c.affiche) return; var o = ((c.detail_prix || {}).lignes || []).filter(function (x) { return x.option; })[0], k = c.affiche + (o ? ' (' + o.option + ')' : ''); af[k] = (af[k] || 0) + 1; });
      z.innerHTML = '<b class="small">' + n + ' carte' + (n > 1 ? 's' : '') + ' cochée' + (n > 1 ? 's' : '') + ' · ' + fe + ' feuille' + (fe > 1 ? 's' : '') + (li ? ' · ' + li + ' place' + (li > 1 ? 's' : '') + ' libre' + (li > 1 ? 's' : '') + ' sur la dernière' : '') + '</b>' +
        (np ? '<span class="small" style="color:#b85c00">⚠️ ' + np + ' commande' + (np > 1 ? 's' : '') + ' pas encore payée' + (np > 1 ? 's' : '') + '</span>' : '') +
        (Object.keys(af).length ? '<span class="small">Affiches MAG à faire : ' + Object.keys(af).map(function (k) { return af[k] + ' × ' + esc(k); }).join(', ') + '</span>' : '');
    };
    // ---------- recadrer la photo d'une carte commandée (demande de Dorian, 16/12) ----------
    // le cadrage est enregistré dans la commande (items[k].zoom / dx / dy) : planche, versos et réimpressions l'utilisent.
    // La version de la famille (arena_cartes_perso) n'est pas touchée.
    var recadrer = function (c, k) {
      var it = c.items[k]; if (!it) return;
      toast('Ouverture de la carte…');
      Promise.all([donneesJoueur(c.personne_id, jourCmd(c)), imageCarte(it.photo_path)]).then(function (r) {
        var d = r[0], ph = r[1], nouvelle = null;
        var ki = it.carte === 'palier' ? -1 : (d.evenements || []).map(function (e) { return e.id; }).indexOf(it.carte);
        if (it.carte !== 'palier' && ki < 0) { toast('Événement de la carte introuvable'); return; }
        var carte = it.carte === 'palier' ? { type: 'palier' } : { type: 'ev', index: ki };
        var z = { cases: it.cases, fond: it.fond, zoom: ph ? +it.zoom || 1 : 1, dx: ph ? +it.dx || 0 : 0, dy: ph ? +it.dy || 0 : 0 };
        var depart = { zoom: z.zoom, dx: z.dx, dy: z.dy }, zmin = z.fond ? 0.4 : 1;
        var dl = document.createElement('dialog');
        dl.setAttribute('aria-label', 'Photo et cadrage de la carte');
        dl.style.cssText = 'max-width:380px;width:calc(100vw - 24px);border:0;border-radius:16px;padding:16px;background:var(--bg,#fff);color:var(--tx,#111)';
        dl.innerHTML = '<div class="stack" style="gap:10px;align-items:center"><b style="align-self:flex-start">Recadrer · ' + esc(nomJ(c.personne_id)) + ' · ' + esc(it.titre || 'Carte') + '</b>' +
          '<img data-rcv alt="Aperçu de la carte" draggable="false" style="width:100%;max-width:280px;border-radius:10px;touch-action:none;cursor:grab;user-select:none;box-shadow:0 4px 18px rgba(0,0,0,.25)">' +
          '<span class="mut xs" data-rci style="align-self:flex-start">' + (ph ? 'Fais glisser la photo pour la placer, règle le zoom en dessous.' : it.photo_path ? 'La photo envoyée par la famille a été supprimée. Mets-en une autre : photo du profil ou photo de ton téléphone.' : 'Pas de photo sur cette carte. Tu peux en ajouter une.') + '</span>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;width:100%"><button type="button" class="btn sm ghost" data-rcp hidden>Photo du profil</button><label class="btn sm ghost" style="cursor:pointer">Photo du téléphone<input type="file" accept="image/*" data-rcf hidden></label></div>' +
          '<label class="l" style="width:100%">Zoom<input data-rcz type="range" min="' + zmin + '" max="3" step="0.01" value="' + Math.max(zmin, Math.min(3, z.zoom)) + '"></label>' +
          '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;width:100%"><button type="button" class="btn sm ghost" data-rcr' + (ph ? '' : ' hidden') + '>Comme la famille</button><button type="button" class="btn sm ghost" data-rcx>Annuler</button><button type="button" class="btn sm ok" data-rco>Enregistrer</button></div></div>';
        var vue = dl.querySelector('[data-rcv]'), zoom = dl.querySelector('[data-rcz]'), enCours = false, encore = false;
        z.zoom = +zoom.value;
        var dessinerVue = function () {
          if (enCours) { encore = true; return; }
          enCours = true;
          apercuCadrage(d, carte, z, nouvelle || ph).then(function (r) { vue.src = r.u; z.dx = r.dx; z.dy = r.dy; }).catch(function () { }).then(function () { enCours = false; if (encore) { encore = false; dessinerVue(); } });
        };
        var glisse = null;
        vue.onpointerdown = function (e) { if (!(nouvelle || ph)) return; glisse = { x: e.clientX, y: e.clientY, dx: z.dx, dy: z.dy }; vue.setPointerCapture(e.pointerId); vue.style.cursor = 'grabbing'; e.preventDefault(); };
        vue.onpointermove = function (e) { if (!glisse) return; var q2 = W / vue.getBoundingClientRect().width; z.dx = glisse.dx + (e.clientX - glisse.x) * q2; z.dy = glisse.dy + (e.clientY - glisse.y) * q2; dessinerVue(); };
        vue.onpointerup = vue.onpointercancel = function () { glisse = null; vue.style.cursor = 'grab'; };
        zoom.oninput = function () { z.zoom = +this.value; dessinerVue(); };
        // changer la photo (demande de Dorian, 16/12) : profil du joueur ou fichier ; envoyée dans le dossier « cartes » à l'enregistrement
        var prendre = function (im) { nouvelle = im; z.zoom = 1; z.dx = 0; z.dy = 0; zoom.value = Math.max(zmin, 1); dl.querySelector('[data-rcr]').hidden = !ph; dl.querySelector('[data-rci]').textContent = 'Nouvelle photo : fais-la glisser pour la placer, règle le zoom en dessous. Elle sera enregistrée dans la commande.'; dessinerVue(); };
        var jp = J.filter(function (x) { return x.id === c.personne_id; })[0];
        (jp && jp.photo_path ? Promise.resolve(jp.photo_path) : q(sb.from('personnes').select('photo_path').eq('id', c.personne_id).maybeSingle()).then(function (x) { return x && x.photo_path; }).catch(function () { return null; })).then(function (chemin) {
          if (!chemin) return; var bp = dl.querySelector('[data-rcp]'); bp.hidden = false;
          bp.onclick = function () { bp.disabled = true; sb.storage.from('photos').download(chemin).then(function (x) { if (x.error || !x.data) throw x.error; return img(URL.createObjectURL(x.data)); }).then(prendre).catch(function () { toast('Photo du profil introuvable'); }).then(function () { bp.disabled = false; }); };
        });
        dl.querySelector('[data-rcf]').onchange = function () { var f = this.files && this.files[0]; this.value = ''; if (f) img(URL.createObjectURL(f)).then(prendre).catch(function () { toast('Image illisible'); }); };
        dl.querySelector('[data-rcr]').onclick = function () { nouvelle = null; dl.querySelector('[data-rci]').textContent = 'Fais glisser la photo pour la placer, règle le zoom en dessous.'; z.zoom = depart.zoom; z.dx = depart.dx; z.dy = depart.dy; zoom.value = z.zoom; dessinerVue(); };
        dl.querySelector('[data-rcx]').onclick = function () { dl.close(); };
        dl.querySelector('[data-rco]').onclick = function () {
          var bt = this; bt.disabled = true;
          var r2 = function (n) { return Math.round(n * 100) / 100; };
          // on relit la commande pour ne pas écraser un mot du coach enregistré entre-temps
          var envoi = nouvelle ? photoBlob(nouvelle).then(function (b) {
            var chemin = c.personne_id + '/commande-' + Date.now() + (b.png ? '.png' : '.jpg');
            return sb.storage.from('cartes').upload(chemin, b.blob, { contentType: b.png ? 'image/png' : 'image/jpeg' }).then(function (x) { if (x.error) throw x.error; return chemin; });
          }) : Promise.resolve(null);
          if (!nouvelle && !ph) { bt.disabled = false; toast('Choisis d\'abord une photo'); return; }
          envoi.then(function (chemin) { return q(sb.from('arena_cartes_commandes').select('items').eq('id', c.id)).then(function (rr) { return { rr: rr, chemin: chemin }; }); }).then(function (o) {
            var rr = o.rr, items = rr[0].items; if (!items[k] || items[k].photo_path !== it.photo_path) throw new Error('changee');
            items[k] = Object.assign({}, items[k], { zoom: r2(z.zoom), dx: r2(z.dx), dy: r2(z.dy) }, o.chemin ? { photo_path: o.chemin } : {});
            return q(sb.from('arena_cartes_commandes').update({ items: items }).eq('id', c.id).select('id')).then(function (u) {
              if (!u || !u.length) throw new Error('refus');
              c.items[k] = items[k]; dl.close(); toast(o.chemin ? 'Photo enregistrée dans la commande : la planche l\'utilisera' : 'Carte recadrée : la planche utilisera ce cadrage'); afficherCmd();
            });
          }).catch(function () { bt.disabled = false; toast('Enregistrement impossible'); });
        };
        dl.onclose = function () { dl.remove(); };
        document.body.appendChild(dl); dl.showModal(); dessinerVue();
      }).catch(function () { toast('Carte impossible à ouvrir'); });
    };
    var afficherCmd = function () {
      var f = $('cmd-f').value, l = CMD.liste, autre = A && !$('cmd-a').hidden; $('cmd-t2').hidden = !(autre && l.length); $('cmd-l').hidden = !!(autre && !l.length);
      $('cmd-l').innerHTML = l.length ? l.map(function (c) {
        var nb = nbCartes(c), ni = f === 'palette' ? nbImpr(c) : nb, sans = f === 'palette' ? sansPal(c.id) : [], mots = D.preparer ? motsDe(c) : [], reste = mots.filter(function (m) { return !m.it.mot_txt; }).length, ouv = !!CMD.ouv[c.id];
        return '<div><div style="display:flex;gap:8px;align-items:flex-start"><label class="check" style="flex:1;align-items:flex-start"><input type="checkbox" data-cmd="' + c.id + '"><span class="small"><b>' + esc(nomJ(c.personne_id)) + '</b>' + (c.commande_id && A && A.numero(c.commande_id) ? ' · n° ' + A.numero(c.commande_id) : '') + (f !== 'palette' && surPal(c.id) ? ' <span class="badge" style="background:#2b6cb0;color:#fff">🖨️ sur la palette</span>' : f === 'palette' && c.statut === 'imprimee' ? ' <span class="badge">déjà imprimée</span>' : '') + ' · ' + (ni !== nb ? ni + ' carte' + (ni > 1 ? 's' : '') + ' sur ' + nb : nb + ' carte' + (nb > 1 ? 's' : '')) + (c.affiche ? ' + affiche ' + c.affiche + (function () { var l = ((c.detail_prix || {}).lignes || []).filter(function (x) { return x.option; })[0]; return l ? ' (' + esc(l.option) + ')' : ''; })() : '') +
          (c.total != null ? ' · <b>' + String((+c.total).toFixed(2)).replace('.', ',') + ' €</b> ' + (c.paye ? '<span class="badge" style="background:#1f9d55;color:#fff">' + (c.paye_mode && c.paye_mode !== 'helloasso' ? 'payé au club · ' + CMD_MODES[c.paye_mode].toLowerCase() : 'payé en ligne') + '</span>' : '<span class="badge">' + (c.paiement === 'club' ? 'paiera au club' : c.paiement === 'en_ligne' ? 'paiement en ligne pas terminé' : 'à payer') + '</span>') : '') +
          '<span class="mut xs" style="display:block">' + esc(c.items.map(function (i) { return (i.qte > 1 ? i.qte + ' × ' : '') + (i.titre || 'Carte'); }).join(', ')) + ' · ' + dateFr(c.created_at) + (c.note ? ' · « ' + esc(c.note) + ' »' : '') + '</span></span></label>' +
          (c.affiche && D.preparer ? '<button class="btn sm ghost" data-cmdaff="' + c.personne_id + '">Affiche</button>' : '') + (D.preparer && f !== 'remise' && f !== 'annulee' ? (function () { var ok = c.items.map(function (it, k) { return { it: it, k: k }; }).filter(function (x) { return !/^coach:/.test(x.it.carte); }); return ok.map(function (x) { return '<button class="btn sm ghost" data-cmdrc="' + c.id + ':' + x.k + '">' + (x.it.photo_path ? 'Recadrer' : 'Photo') + (ok.length > 1 ? ' · ' + esc(x.it.titre || 'carte') : '') + '</button>'; }).join(''); })() : '') + (f === 'palette' ? '<button class="btn sm ghost" data-cmdpx="' + c.id + '">Retirer</button>' : '') + (c.paye && c.statut === 'nouvelle' && c.paye_mode && c.paye_mode !== 'helloasso' && D.encaisser ? '<button class="btn sm ghost" data-cmdnp="' + c.id + '">Pas payé ?</button>' : '') + '</div>' +
          (f === 'palette' && c.items.length > 1 ? '<div style="display:flex;flex-wrap:wrap;gap:4px 14px;margin:4px 0 2px 28px">' + c.items.map(function (it, k) { return '<label class="check"><input type="checkbox" data-cmdk="' + c.id + ':' + k + '"' + (sans.indexOf(k) < 0 ? ' checked' : '') + '><span class="xs">' + (it.qte > 1 ? it.qte + ' × ' : '') + esc(it.titre || 'Carte') + '</span></label>'; }).join('') + '</div>' : '') +
          (mots.length ? '<button type="button" class="btn sm ghost" data-motb="' + c.id + '" aria-expanded="' + ouv + '" style="margin:6px 0 4px;gap:6px"><span>✍️ Mot du coach</span><span class="badge" data-mote="' + c.id + '" style="color:#fff;background:' + (reste ? '#b85c00' : '#1f7a45') + '">' + etatMots(mots.length, reste) + '</span><span data-motf style="display:inline-block;transition:transform .15s;transform:rotate(' + (ouv ? 180 : 0) + 'deg)">▾</span></button><div data-motz="' + c.id + '"' + (ouv ? '' : ' hidden') + '></div>' : '') + '</div>';
      }).join('') : '<span class="mut small">' + { palette: 'Palette vide. Coche des commandes dans « À payer », « À préparer » ou « À remettre », puis « Ajouter à la palette ».', attente: 'Aucune commande en attente de paiement.', nouvelle: 'Rien à préparer. 🎾', imprimee: 'Rien à remettre.', remise: 'Aucune commande remise.', annulee: 'Aucune commande annulée.' }[$('cmd-f').value] + '</span>';
      var lib = f === 'palette' ? CMD.lib || [] : [];
      if (lib.length) {
        var hl = '<b class="small" style="margin-top:4px">Cartes libres (sans commande)</b>' + lib.map(function (c) {
          return '<div style="display:flex;gap:8px;align-items:center"><label class="check" style="flex:1;align-items:center"><input type="checkbox" data-lib="' + c.id + '"><img src="' + c.r + '" alt="" style="width:30px;height:42px;object-fit:cover;border-radius:3px;flex:none;margin-right:6px"><span class="small"><b>' + esc(c.nom) + '</b> · ' + esc(c.titre) +
            '<span class="mut xs" style="display:block">Faite dans le service Cartes · ' + dateFr(new Date(c.le).toISOString()) + '</span></span></label><button class="btn sm ghost" data-libx="' + c.id + '">Retirer</button></div>';
        }).join('');
        if (l.length) $('cmd-l').insertAdjacentHTML('beforeend', hl); else $('cmd-l').innerHTML = hl;
      }
      all('[data-lib]', box).forEach(function (b) { b.checked = !!CMD.libSel[b.dataset.lib]; b.onchange = function () { if (b.checked) CMD.libSel[b.dataset.lib] = 1; else delete CMD.libSel[b.dataset.lib]; majBoutonsCmd(); recapPal(); }; });
      all('[data-libx]', box).forEach(function (b) { b.onclick = function () { retirerPalLib([b.dataset.libx]).then(listerCmd); }; });
      all('[data-motb]', box).forEach(function (b) { b.onclick = function () { ouvrirMot(b.dataset.motb, !CMD.ouv[b.dataset.motb]); }; });
      l.forEach(function (c) { if (CMD.ouv[c.id] && box.querySelector('[data-motz="' + c.id + '"]')) remplirMot(c); });
      all('[data-cmd]', box).forEach(function (b) { b.checked = !!CMD.sel[b.dataset.cmd]; b.onchange = function () { if (b.checked) CMD.sel[b.dataset.cmd] = 1; else delete CMD.sel[b.dataset.cmd]; majBoutonsCmd(); recapPal(); }; });
      all('[data-cmdpx]', box).forEach(function (b) { b.onclick = function () { retirerPal([b.dataset.cmdpx]); compter(); listerCmd(); }; });
      all('[data-cmdk]', box).forEach(function (b) { b.onchange = function () { var x = b.dataset.cmdk.split(':'); basculerPal(x[0], +x[1], b.checked); afficherCmd(); }; });
      recapPal();
      all('[data-cmdnp]', box).forEach(function (b) { b.onclick = function () { var g = CMD.liste.filter(function (c) { return c.id === b.dataset.cmdnp; })[0]; if (g && g.commande_id && A) return A.nonPayee(g.commande_id, chargerCmd); if (confirm('Paiement noté par erreur ? La commande retourne dans « À payer » et la vente est retirée.')) q(sb.from('arena_cartes_commandes').update({ paye: false }).eq('id', b.dataset.cmdnp)).then(function () { toast('Commande remise dans « À payer »'); chargerCmd(); }).catch(koCmd); }; });
      all('[data-cmdrc]', box).forEach(function (b) { b.onclick = function () { var x = b.dataset.cmdrc.split(':'), c = CMD.liste.filter(function (y) { return y.id === x[0]; })[0]; if (c) recadrer(c, +x[1]); }; });
      all('[data-cmdaff]', box).forEach(function (b) { b.onclick = function () { $('ca-studio').hidden = false; $('ca-j').value = b.dataset.cmdaff; var o = $('ca-j').selectedOptions[0]; if (o) $('ca-jq').value = o.textContent.replace(/ · .*/, ''); $('ca-j').onchange(); $('ca-studio').scrollIntoView({ behavior: 'smooth' }); toast('Joueur ouvert : passe sur « Affiche MAG » pour l\'exporter'); }; });
      majBoutonsCmd();
    };
    var compter = function () {
      var np = lirePal().length + NLIB, ep = box.querySelector('[data-cmdn="palette"]'); if (ep) ep.textContent = np ? ' (' + np + ')' : '';
      if (typeof majPlanche === 'function') majPlanche();
      return q(sb.from('arena_cartes_commandes').select('statut, paye, total, detail_prix, commande_id').in('statut', ['nouvelle', 'imprimee'])).then(function (l) {
        var n = function (k) { return (l || []).filter(function (x) { return (x.statut === 'nouvelle' && !prete(x) ? x.commande_id ? '' : 'attente' : x.statut) === k; }).length + (A ? A.compte(k) : 0); };
        ['attente', 'nouvelle', 'imprimee'].forEach(function (k) { var e = box.querySelector('[data-cmdn="' + k + '"]'); if (e) e.textContent = n(k) ? ' (' + n(k) + ')' : ''; });
        if ($('cmd-n')) $('cmd-n').textContent = n('attente') + ' à payer · ' + n('nouvelle') + ' à préparer · ' + n('imprimee') + ' à remettre · dans Boutique et ardoise';
      }).catch(function () { });
    };
    var chargerCmd = function () {
      if (!A) return listerCmd();
      if ($('cmd-f').value === 'palette') { if ($('cmd-a')) { $('cmd-a').innerHTML = ''; $('cmd-a').hidden = true; } return listerCmd(); }
      return A.charger().catch(function () { toast('Commandes d\'articles indisponibles'); }).then(function () { if ($('cmd-a')) { A.afficher($('cmd-f').value, $('cmd-a'), chargerCmd); return listerCmd(); } });
    };
    var listerCmd = function () {
      compter();
      var f = $('cmd-f').value;
      if (f === 'palette') {
        var p = lirePal();
        // commandes illisibles pour ce compte : on ne retire rien de la palette
        var lc = p.length ? q(sb.from('arena_cartes_commandes').select('*').in('id', p.map(function (x) { return x.id; })).order('created_at')).then(function (l) { return l || []; }).catch(function () { return null; }) : Promise.resolve([]);
        return Promise.all([lc, lirePalLib()]).then(function (r) {
          if (f !== $('cmd-f').value) return;
          var l = r[0] || [], un = function (id) { return l.filter(function (c) { return c.id === id; })[0]; }, fin = r[0] ? p.filter(function (x) { return palFinie(x, un(x.id)); }).map(function (x) { return x.id; }) : [];
          if (fin.length) retirerPal(fin);
          CMD.lib = r[1]; NLIB = CMD.lib.length; CMD.libSel = {}; CMD.lib.forEach(function (c) { CMD.libSel[c.id] = 1; });
          CMD.liste = l.filter(function (c) { return fin.indexOf(c.id) < 0; }); CMD.sel = {}; CMD.liste.forEach(function (c) { CMD.sel[c.id] = 1; }); compter(); afficherCmd(); // tout est coché au départ
        });
      }
      return q(sb.from('arena_cartes_commandes').select('*').eq('statut', f === 'attente' ? 'nouvelle' : f).order('created_at')).then(function (l) {
        if (f !== $('cmd-f').value) return;
        CMD.liste = (l || []).filter(function (c) { return f === 'attente' ? !prete(c) && !c.commande_id : f === 'nouvelle' ? prete(c) : true; }); CMD.sel = {}; afficherCmd();
      })
        .catch(function () { $('cmd-l').innerHTML = '<span class="mut small">Commandes indisponibles.</span>'; });
    };
    var nbCartes = function (c) { return c.items.reduce(function (n, i) { return n + Math.min(9, Math.max(1, +i.qte || 1)); }, 0); };
    // lignes à imprimer : dans la palette, seulement les cartes cochées
    var aImprimer = function (c) { var sans = $('cmd-f').value === 'palette' ? sansPal(c.id) : []; return c.items.filter(function (it, k) { return sans.indexOf(k) < 0; }); };
    var nbImpr = function (c) { return aImprimer(c).reduce(function (n, i) { return n + Math.min(9, Math.max(1, +i.qte || 1)); }, 0); };
    var LCV = null;
    var coachsVente = function () { return LCV ? Promise.resolve(LCV) : q(sb.rpc('arena_cartes_coachs_vente')).then(function (l) { LCV = l || []; return LCV; }).catch(function () { return []; }); };
    var choisies = function () { return CMD.liste.filter(function (c) { return CMD.sel[c.id]; }); };
    var libChoisies = function () { return $('cmd-f').value === 'palette' ? (CMD.lib || []).filter(function (c) { return CMD.libSel[c.id]; }) : []; };
    var donneesJoueur = function (pid, jour) {
      var p = J.filter(function (x) { return x.id === pid; })[0] || {};
      return Promise.all([q(sb.rpc('arena_tweener_palier', { p: pid, p_jour: jour || null })), q(sb.rpc('arena_tweener_carte', { p: pid })).catch(function () { return {}; })]).then(function (r) {
        return Object.assign({}, r[0], { prenom: p.prenom, nom: p.nom, niveau: p.niveau_arena, sexe: p.sexe, meilleur_niveau: (r[0] || {}).meilleur_niveau || (r[1] || {}).meilleur_niveau });
      });
    };
    var imageCarte = function (chemin) {
      if (!chemin) return Promise.resolve(null);
      return sb.storage.from('cartes').download(chemin).then(function (r) { if (r.error || !r.data) throw r.error; return img(URL.createObjectURL(r.data)); }).catch(function () { return null; });
    };
    all('[data-cmdf]', box).forEach(function (b) { b.onclick = function () { $('cmd-f').value = b.dataset.cmdf; all('[data-cmdf]', box).forEach(function (x) { x.classList.toggle('on', x === b); }); chargerCmd(); }; });
    // palette : des cartes pas encore payées peuvent partir à l'impression, après confirmation
    var okNonPayees = function () {
      var l = choisies().filter(function (c) { return !prete(c); });
      return !l.length || confirm('Pas encore payé : ' + l.map(function (c) { return nomJ(c.personne_id); }).join(', ') + '.\n\nImprimer quand même ?');
    };
    $('cmd-rec').onclick = function () {
      if (!okNonPayees()) return;
      this.disabled = true; motsPrets().then(function (ok) { if (ok) planche(); else majBoutonsCmd(); });
    };
    var planche = function () {
      toast('Préparation de la planche…');
      var urls = [], suite = Promise.resolve(), vBase = {}, sansPhoto = 0; // sansPhoto : photo de la famille introuvable (commandes imprimées avant le 11/12)
      // verso normal (un par contour), ou verso avec le mot du coach enregistré dans la commande
      var pousser = function (u, it, pal) {
        return (it.mot && it.mot_txt ? versoItem(it, pal) : vBase[pal] || (vBase[pal] = versoItem(null, pal))).then(function (v) {
          for (var x = Math.min(9, Math.max(1, +it.qte || 1)); x > 0; x--) urls.push({ r: u, v: v });
        });
      };
      choisies().forEach(function (c) {
        var lignes = aImprimer(c); if (!lignes.length) return;
        suite = suite.then(function () { return donneesJoueur(c.personne_id, jourCmd(c)); }).then(function (d) {
          var s2 = Promise.resolve();
          lignes.forEach(function (it) {
            if (/^coach:/.test(it.carte)) {
              s2 = s2.then(function () { return coachsVente(); }).then(function (lc) {
                var r = lc.filter(function (x) { return 'coach:' + x.personne_id === it.carte; })[0]; if (!r) return;
                return imageCarte(r.photo_path).then(function (ph) { return rendreCoach(r, ph, true); }).then(function (u) { return pousser(u, it, r.palier || 'or'); });
              });
              return;
            }
            var k = it.carte === 'palier' ? -1 : (d.evenements || []).map(function (e) { return e.id; }).indexOf(it.carte);
            if (it.carte !== 'palier' && k < 0) return;
            var carte = it.carte === 'palier' ? { type: 'palier' } : { type: 'ev', index: k };
            s2 = s2.then(function () { return imageCarte(it.photo_path); }).then(function (ph) { if (it.photo_path && !ph) sansPhoto++; return rendreCarte(d, carte, it, ph, true); }).then(function (u) { return pousser(u, it, carte.type === 'palier' ? (d.palier || 'commune') : 'evenement'); });
          });
          return s2;
        });
      });
      suite.then(function () { libChoisies().forEach(function (c) { urls.push({ r: c.r, v: c.v }); }); if (!urls.length) { toast('Aucune carte cochée'); throw new Error('vide'); } return completer(urls, pousser); }).then(function () { return pdfPaires(urls); }).then(function () { toast(urls.length + ' carte(s) : ' + Math.ceil(urls.length / 9) + ' feuille(s) à imprimer en recto verso (bord long)' + (sansPhoto ? ' · ' + sansPhoto + ' sans photo : photo de la famille déjà supprimée' : '')); })
        .catch(function (e) { if (!e || e.message !== 'vide') toast('Planche impossible'); }).then(function () { majBoutonsCmd(); });
    };
    // places vides de la dernière feuille : on peut les remplir avec des cartes enseignant (demande de Dorian, 11/12, 14h23)
    var completer = function (urls, pousser) {
      var libres = (9 - urls.length % 9) % 9; if (!libres) return Promise.resolve();
      return coachsVente().then(function (lc) {
        if (!lc.length) return;
        return new Promise(function (fin) {
          var d = document.createElement('dialog');
          d.setAttribute('aria-label', 'Compléter la planche');
          d.style.cssText = 'max-width:420px;width:calc(100vw - 32px);border:0;border-radius:16px;padding:18px;background:var(--bg,#fff);color:var(--tx,#111)';
          d.innerHTML = '<div class="stack" style="gap:10px"><b>Il reste ' + libres + ' place' + (libres > 1 ? 's' : '') + ' sur la dernière feuille</b>' +
            '<span class="mut small">Compléter avec des cartes enseignant ? Coche celles à ajouter : elles remplissent les places libres, chacune à son tour.</span>' +
            '<div class="stack" style="gap:4px">' + lc.map(function (x, i) { return '<label class="check"><input type="checkbox" data-cpl="' + i + '"><span class="small">' + esc(joliPrenom(x.prenom) + ' ' + String(x.nom || '').toUpperCase()) + (x.fonction ? ' <span class="mut xs">· ' + esc(x.fonction) + '</span>' : '') + '</span></label>'; }).join('') + '</div>' +
            '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button type="button" class="btn sm ghost" data-cplno>Laisser vide</button><button type="button" class="btn sm" data-cplok>Compléter</button></div></div>';
          var choix = null;
          d.querySelector('[data-cplno]').onclick = function () { d.close(); };
          d.querySelector('[data-cplok]').onclick = function () { choix = all('[data-cpl]', d).filter(function (b) { return b.checked; }).map(function (b) { return lc[+b.dataset.cpl]; }); d.close(); };
          d.onclose = function () { d.remove(); fin(choix); };
          document.body.appendChild(d); d.showModal();
        }).then(function (choix) {
          if (!choix || !choix.length) return;
          toast('Ajout des cartes enseignant…');
          var faits = {}, s3 = Promise.resolve();
          for (var k = 0; k < libres; k++) (function (r) {
            s3 = s3.then(function () { return faits[r.personne_id] || (faits[r.personne_id] = imageCarte(r.photo_path).then(function (ph) { return rendreCoach(r, ph, true); })); })
              .then(function (u) { return pousser(u, { qte: 1 }, r.palier || 'or'); });
          })(choix[k % choix.length]);
          return s3;
        });
      });
    };
    // mêmes cartes et même ordre que la planche, avec les mots du coach ; colonnes inversées pour le recto verso
    $('cmd-imp').onclick = ouvrirReglagesImp;
    $('cmd-ver').onclick = function () {
      if (!okNonPayees()) return;
      this.disabled = true;
      motsPrets().then(function (ok) {
        if (!ok) return;
        var l = [], suite = Promise.resolve();
        choisies().forEach(function (c) { aImprimer(c).forEach(function (it) {
          suite = suite.then(function () { return palierItem(c, it); }).then(function (pal) { return pal && versoItem(it, pal); }).then(function (u) { for (var x = u ? Math.min(9, Math.max(1, +it.qte || 1)) : 0; x > 0; x--) l.push(u); });
        }); });
        return suite.then(function () {
          libChoisies().forEach(function (c) { l.push(c.v); });
          if (!l.length) throw new Error('vide');
          while (l.length % 3) l.push(l[l.length - 1]); // rangées complètes
          return pdfPlanche(l.map(function (u, i) { return l[i - i % 3 + 2 - i % 3]; }));
        });
      }).catch(function () { toast('Planche impossible'); }).then(majBoutonsCmd);
    };
    var changerStatut = function (statut, effacer, liste) {
      var l = liste || choisies(); if (!l.length) return;
      var ch = [], lignes = [];
      l.forEach(function (c) { c.items.forEach(function (it) { if (it.photo_path) ch.push(it.photo_path); lignes.push([c.personne_id, it.carte]); }); });
      var avant = effacer ? Promise.all(lignes.map(function (x) {
        return q(sb.from('arena_cartes_perso').select('photo_path').eq('personne_id', x[0]).eq('carte', x[1])).then(function (r) { (r || []).forEach(function (y) { if (y.photo_path) ch.push(y.photo_path); }); });
      })).then(function () {
        return Promise.resolve(ch.length ? sb.storage.from('cartes').remove(ch) : null);
      }).then(function () {
        return Promise.all(lignes.map(function (x) { return q(sb.from('arena_cartes_perso').delete().eq('personne_id', x[0]).eq('carte', x[1])); }));
      }) : Promise.resolve();
      avant.then(function () {
        return q(sb.from('arena_cartes_commandes').update({ statut: statut, traitee_le: new Date().toISOString() }).in('id', l.map(function (c) { return c.id; })));
      }).then(function () { toast(effacer ? 'Remis : photos des familles supprimées' : statut === 'imprimee' ? 'Imprimé : la famille est prévenue' : 'Commandes mises à jour'); return chargerCmd(); })
        .catch(koCmd);
    };
    // décision de Dorian (11/12, 14h08) : les photos des familles sont effacées à la remise, plus à l'impression (réimpression possible avec photo)
    $('cmd-ok').onclick = function () {
      if ($('cmd-f').value !== 'palette') { if (confirm('Valider ces commandes comme imprimées ? Les familles seront prévenues que c\'est prêt.')) changerStatut('imprimee', false); return; }
      // palette : seules les commandes payées et pas encore imprimées passent en « imprimée » (la base refuse les autres)
      var l = choisies(), ok = l.filter(function (c) { return c.statut === 'nouvelle' && prete(c); }), r = l.length - ok.length, lb = libChoisies();
      if (!ok.length && !lb.length) { toast('Rien à valider : pas encore payé ou déjà imprimé'); return; }
      var dec = ok.filter(function (c) { return sansPal(c.id).length; });
      var txt = (ok.length ? 'Valider ' + (ok.length > 1 ? 'ces ' + ok.length + ' commandes' : 'cette commande') + ' comme imprimée' + (ok.length > 1 ? 's' : '') + ' ? Les familles seront prévenues que c\'est prêt.' : '') +
        (lb.length ? (ok.length ? '\n\n' : '') + lb.length + ' carte' + (lb.length > 1 ? 's libres imprimées seront retirées' : ' libre imprimée sera retirée') + ' de la palette.' : '') +
        (r ? '\n\n' + r + ' commande' + (r > 1 ? 's restent' : ' reste') + ' sur la palette (pas encore payé ou déjà imprimé).' : '') +
        (dec.length ? '\n\nAttention : des cartes décochées ne sont pas sur la planche (' + dec.map(function (c) { return nomJ(c.personne_id) + ' : ' + sansPal(c.id).map(function (k) { return (c.items[k] || {}).titre || 'carte'; }).join(', '); }).join(' · ') + '). La commande passe quand même en « imprimée ».' : '');
      if (confirm(txt)) retirerPalLib(lb.map(function (c) { return c.id; })).then(function () { if (ok.length) changerStatut('imprimee', false, ok); else listerCmd(); });
    };
    $('cmd-padd').onclick = function () { var n = ajouterPal(choisies()); toast(n ? n + ' commande' + (n > 1 ? 's' : '') + ' ajoutée' + (n > 1 ? 's' : '') + ' à la palette' : 'Déjà sur la palette'); compter(); afficherCmd(); };
    $('cmd-pvide').onclick = function () { if (confirm('Vider la palette ? Les commandes ne changent pas. Les cartes libres sont retirées.')) { ecrirePal([]); retirerPalLib((CMD.lib || []).map(function (c) { return c.id; })).then(listerCmd); } };
    if (A) A.palette = { sur: surPal, ajouter: function (l) { var n = ajouterPal(l); toast(n ? n + ' commande' + (n > 1 ? 's' : '') + ' de cartes ajoutée' + (n > 1 ? 's' : '') + ' à la palette' : 'Déjà sur la palette'); compter(); return n; } };
    $('cmd-pay').onclick = function () {
      var l = choisies(), bt = this, t = l.reduce(function (n, c) { return n + (+c.total || 0); }, 0); if (!l.length) return;
      if (!confirm('Noter ' + String(t.toFixed(2)).replace('.', ',') + ' € payés au club (' + CMD_MODES[$('cmd-pm').value].toLowerCase() + ') ?')) return;
      bt.disabled = true;
      // page HelloAsso déjà ouverte : on relit d'abord, pour ne pas encaisser deux fois
      Promise.all(l.map(function (c) { return (c.paiement_liens || []).length ? sb.functions.invoke('helloasso', { body: { action: 'verifier', commande_id: c.id } }).then(function (r) { return r.data && r.data.paye ? c.id : null; }).catch(function () { return null; }) : null; })).then(function (deja) {
        var reste = l.filter(function (c) { return deja.indexOf(c.id) < 0; });
        if (deja.some(Boolean)) alert('Déjà payé en ligne : ' + l.filter(function (c) { return deja.indexOf(c.id) >= 0; }).map(function (c) { return nomJ(c.personne_id); }).join(', ') + '. Ne pas encaisser une deuxième fois.');
        return reste.length ? q(sb.from('arena_cartes_commandes').update({ paye: true, paye_mode: $('cmd-pm').value }).in('id', reste.map(function (c) { return c.id; })).eq('paye', false).select('id')).then(function (r) { toast((r || []).length ? 'Paiement noté : à préparer maintenant' : 'Déjà payé'); }) : null;
      }).then(chargerCmd).catch(function (e) { koCmd(e); majBoutonsCmd(); });
    };
    $('cmd-rem').onclick = function () { if (confirm('Valider la remise ? Les photos des familles seront supprimées : plus de réimpression avec photo ensuite.')) changerStatut('remise', true); };
    $('cmd-ann').onclick = function () { if (confirm(choisies().some(function (c) { return c.paye; }) ? 'Attention : commande déjà payée. Si tu l\'annules, pense à rembourser la famille.\n\nAnnuler quand même ?' : 'Annuler ces commandes ?')) changerStatut('annulee', false); };
    if (!cmd) box.appendChild($('cmd-z')); // service Cartes : la palette sous le générateur
    lirePalLib().then(function (l) { NLIB = l.length; compter(); });
    purger().then(cmd ? chargerCmd : listerCmd);

    // ---------- collection du joueur : cartes déjà prêtes ----------
    // carte de palier (la meilleure, calculée) + une carte par événement enregistré
    var collection = function () {
      var l = [], pal = C.pal; if (!pal) return l;
      var ex = pal.exploit, nm = infoPalier(pal.palier).nom;
      l.push({ type: 'palier', palier: pal.palier, titre: 'Carte ' + nm, sous: ex ? ordinal(ex.rang) + ' ' + (ex.classement === 'sexe' ? (S.sexe === 'F' ? 'des filles' : 'des garçons') : ex.classement === 'niveau' ? 'du niveau ' + (ex.niveau || '') : 'du général') + ' · ' + moisAn(ex.jour).toLowerCase() : 'stats du jour' });
      (pal.evenements || []).forEach(function (e, i) { l.push({ type: 'ev', index: i, titre: e.titre, sous: (CFG.evenements[e.type] || 'Événement') + ' · ' + moisAn(e.jour).toLowerCase() }); });
      return l;
    };
    // réglages enregistrés par la famille dans le studio (photo, cadrage, fond, cases)
    var clePour = function (it) { return it.type === 'palier' ? 'palier' : (((C.pal && C.pal.evenements) || [])[it.index] || {}).id; };
    var appliquerPerso = function (it, avecPhoto) {
      var pe = (C.persos || {})[clePour(it)]; if (!pe) return;
      S.cases = casesValides(pe.cases, S); majCases(); C.fond = pe.fond || ''; majFond();
      if (avecPhoto && pe.photo_path) {
        sb.storage.from('cartes').download(pe.photo_path).then(function (r) {
          if (r.error || !r.data) throw r.error;
          return chargerPhoto(URL.createObjectURL(r.data));
        }).then(function () { C.zoom = +pe.zoom || 1; C.dx = +pe.dx || 0; C.dy = +pe.dy || 0; $('ca-zoom').value = C.zoom; rendu(); toast('Version personnalisée par la famille'); }).catch(function () { });
      }
    };
    var ouvrirSans = function (it, avecPhoto) {
      if (it.type === 'palier') { S.palier = it.palier; appliquerPalier(); }
      else { S.palier = 'evenement'; appliquerPalier(); $('ca-ev').value = String(it.index); choisirEv(); }
      appliquerPerso(it, avecPhoto);
    };
    var ouvrirCarte = function (it) {
      ouvrirSans(it, true);
      all('[data-cacol]', box).forEach(function (b, k) { b.style.outline = b.dataset.cacol === String(it.k) ? '3px solid #d6a957' : 'none'; });
      rendu();
    };
    var majCollection = function () {
      var l = collection(), zone = $('ca-colz'); zone.innerHTML = '';
      $('ca-coll').style.display = l.length ? '' : 'none'; if (!l.length) return Promise.resolve();
      $('ca-colt').textContent = l.length + (l.length > 1 ? ' cartes disponibles' : ' carte disponible');
      l.forEach(function (it, k) {
        it.k = k;
        zone.insertAdjacentHTML('beforeend', '<button type="button" data-cacol="' + k + '" style="display:flex;flex-direction:column;align-items:center;gap:4px;width:132px;padding:6px;border:0;border-radius:12px;background:transparent;cursor:pointer">' +
          '<span style="width:120px;height:168px;border-radius:8px;background:#0b1426;display:block;overflow:hidden"><img alt="" style="width:100%;height:100%;display:none"></span>' +
          '<b class="xs" style="text-align:center">' + esc(it.titre) + '</b><span class="mut xs" style="text-align:center">' + esc(it.sous) + ((C.persos || {})[clePour(it)] ? ' · version famille' : '') + '</span></button>');
      });
      all('[data-cacol]', box).forEach(function (b) { b.onclick = function () { ouvrirCarte(l[+b.dataset.cacol]); }; });
      // vignettes dessinées l'une après l'autre (même générateur), puis retour sur la première carte
      var cases = (S.cases || []).slice(), suite = Promise.resolve();
      l.forEach(function (it, k) {
        suite = suite.then(function () {
          ouvrirSans(it);
          if (!(C.persos || {})[clePour(it)]) S.cases = cases;
          var t = document.createElement('canvas'); return dessiner(t).then(function (t) {
            var v = document.createElement('canvas'); v.width = 240; v.height = 336; v.getContext('2d').drawImage(t, 0, 0, 240, 336);
            var im = zone.querySelector('[data-cacol="' + k + '"] img'); im.src = v.toDataURL('image/jpeg', 0.85); im.style.display = 'block';
          });
        });
      });
      return suite.then(function () { ouvrirCarte(l[0]); }).catch(function () { });
    };

    // ---------- cartes des coachs (demande du 07/12) : équipe du club + jeunes coachs Next Gen ----------
    var QUI = 'joueur', COACHS = [], FN = { coach: 'Coach', president: 'Président', tresorier: 'Trésorier', bureau: 'Bureau', cordeur: 'Cordeur', secretaire: 'Secrétaire' };
    var chargerCoachs = function () {
      return Promise.all([q(sb.from('equipe').select('personne_id, prenom, nom, fonctions, actif')).catch(function () { return []; }), q(sb.from('nextgen').select('personne_id, grade, libelle')).catch(function () { return []; })]).then(function (r) {
        var m = {};
        (r[0] || []).filter(function (e) { return e.actif !== false; }).forEach(function (e) {
          var p = (pers || []).filter(function (x) { return x.id === e.personne_id; })[0] || { id: e.personne_id || ('eq:' + e.prenom + e.nom), prenom: e.prenom, nom: e.nom };
          m[p.id] = Object.assign({}, p, { fonction: (e.fonctions || []).indexOf('coach') >= 0 ? 'Enseignant' : FN[(e.fonctions || [])[0]] || 'Coach' });
        });
        (r[1] || []).forEach(function (n) { if (m[n.personne_id]) return; var p = (pers || []).filter(function (x) { return x.id === n.personne_id; })[0]; if (p) m[p.id] = Object.assign({}, p, { fonction: 'Coach Next Gen' + (n.grade ? ' · ' + n.grade : '') }); });
        COACHS = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return (a.prenom + a.nom).localeCompare(b.prenom + b.nom, 'fr'); });
      });
    };
    var saisonDebut = function () { var n = new Date(); return n.getMonth() >= 8 ? n.getFullYear() : n.getFullYear() - 1; };
    var majCoachInfo = function () { var d = parseInt(S.depuis, 10); $('ca-csais').textContent = d > 1950 && d <= saisonDebut() ? (saisonDebut() - d + 1) + ' saison' + (saisonDebut() - d + 1 > 1 ? 's' : '') + ' au club (saison ' + CFG.saison + ' comprise).' : ''; };
    var remplirCoach = function () {
      $('ca-cfn').value = S.fonction || ''; $('ca-cdep').value = S.depuis || ''; $('ca-cro').value = S.roles || '';
      [0, 1, 2, 3].forEach(function (i) { var c = S.ccases[i] || {}; $('ca-ccl' + i).value = c.lib || ''; $('ca-ccv' + i).value = c.val || ''; });
      majCoachInfo();
    };
    var ouvrirCoach = function (p) {
      C.joueur = p; C.photo = null; C.d = {}; C.pal = null; C.persos = {}; majPhoto();
      S = { coach: true, prenom: p.prenom || '', nom: p.nom || '', niveau: 'Violet', sexe: p.sexe === 'F' ? 'F' : 'M', palier: 'or', fonction: p.fonction || 'Coach', depuis: '', roles: '',
        ccases: [{ lib: 'RÔLE', val: p.fonction && p.fonction.indexOf('Next Gen') >= 0 ? 'Next Gen' : (p.fonction || 'Coach') }, { lib: 'DIPLÔME', val: '' }, { lib: 'GROUPES', val: '' }, { lib: '', val: '' }],
        dateCarte: moisAn(new Date().toISOString()), ruban: '' };
      V = { coachOn: false, coachTxt: '', coachSig: '' }; $('ca-vcon').checked = false; $('ca-vcz').style.display = 'none';
      $('ca-z').style.display = ''; C.mode = 'carte'; modeAff(); remplir(); remplirCoach(); quiAff();
      $('ca-pp').style.display = p.photo_path ? '' : 'none'; $('ca-note').textContent = '';
      $('ca-cref').textContent = 'Pas encore de carte de référence pour ce coach.';
      rendu();
      if (!/^[0-9a-f-]{36}$/.test(p.id)) { $('ca-cref').textContent = 'Ce membre de l\'équipe n\'a pas de fiche adhérent : la carte ne peut pas être enregistrée.'; return; }
      // carte de référence enregistrée : une seule par coach, reprise telle quelle
      q(sb.from('arena_cartes_coachs').select('*').eq('personne_id', p.id).maybeSingle()).then(function (r) {
        if (!r || C.joueur !== p) return;
        Object.assign(S, { fonction: r.fonction || '', depuis: r.depuis ? String(r.depuis) : '', roles: r.roles || '', niveau: NIV.indexOf(r.niveau) >= 0 ? r.niveau : S.niveau, sexe: r.sexe || S.sexe, palier: r.palier || S.palier,
          ccases: [0, 1, 2, 3].map(function (i) { return (r.cases || [])[i] || { lib: '', val: '' }; }) });
        C.fond = r.fond === null || r.fond === undefined ? C.fond : r.fond;
        remplir(); remplirCoach(); majFond();
        $('ca-cref').textContent = 'Carte de référence enregistrée le ' + dateFr(r.maj_le) + '. Modifie-la puis enregistre à nouveau si besoin.';
        var suite = r.photo_path ? sb.storage.from('cartes').download(r.photo_path).then(function (x) { if (x.error || !x.data) throw x.error; return img(URL.createObjectURL(x.data)); }).then(function (im) { if (C.joueur !== p) return; C.photo = im; C.zoom = +r.zoom || 1; C.dx = +r.dx || 0; C.dy = +r.dy || 0; $('ca-zoom').value = C.zoom; majPhoto(); }).catch(function () { }) : Promise.resolve();
        return suite.then(rendu);
      }).catch(function () { });
    };
    // photo de la carte coach : réduite à 2400 px ; PNG gardé s'il a de la transparence (photo détourée)
    var photoBlob = function (im0) {
      var im = im0 || C.photo, w0 = im.naturalWidth || im.width, h0 = im.naturalHeight || im.height, k = Math.min(1, 2400 / Math.max(w0, h0));
      var cv2 = document.createElement('canvas'); cv2.width = Math.round(w0 * k); cv2.height = Math.round(h0 * k);
      var x = cv2.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(photoNette(im, cv2.width, cv2.height), 0, 0, cv2.width, cv2.height);
      var px = x.getImageData(0, 0, cv2.width, cv2.height).data, transp = false;
      for (var j = 3; j < px.length; j += 4 * 37) { if (px[j] < 240) { transp = true; break; } }
      return new Promise(function (ok) { cv2.toBlob(function (b) { ok({ blob: b, png: transp }); }, transp ? 'image/png' : 'image/jpeg', 0.92); });
    };
    $('ca-csave').onclick = function () {
      var p = C.joueur; if (!p || !S.coach) return;
      if (!/^[0-9a-f-]{36}$/.test(p.id)) { toast('Pas de fiche adhérent pour ce membre'); return; }
      if (C.photo && !confirm('Avec une photo, cette carte coach sera proposée à la vente aux familles. As-tu l\'accord du coach (et de ses parents s\'il est mineur) ?')) return;
      var bt = this; bt.disabled = true;
      q(sb.from('arena_cartes_coachs').select('photo_path').eq('personne_id', p.id).maybeSingle()).catch(function () { return null; }).then(function (av) {
        var vieux = av && av.photo_path;
        var envoi = C.photo ? photoBlob().then(function (r) {
          var chemin = 'coachs/' + p.id + '-' + Date.now() + (r.png ? '.png' : '.jpg');
          return sb.storage.from('cartes').upload(chemin, r.blob, { contentType: r.png ? 'image/png' : 'image/jpeg' }).then(function (x) { if (x.error) throw x.error; return chemin; });
        }) : Promise.resolve(null);
        return envoi.then(function (chemin) {
          var ligne = { personne_id: p.id, fonction: (S.fonction || '').slice(0, 40) || null, depuis: parseInt(S.depuis, 10) || null, roles: (S.roles || '').slice(0, 140) || null,
            cases: (S.ccases || []).filter(function (k) { return k && (k.lib || k.val); }), niveau: S.niveau, sexe: S.sexe === 'F' ? 'F' : 'M', palier: S.palier,
            photo_path: chemin, zoom: Math.round((C.zoom || 1) * 100) / 100, dx: Math.round(C.dx || 0), dy: Math.round(C.dy || 0), fond: C.fond || '', maj_le: new Date().toISOString() };
          return q(sb.from('arena_cartes_coachs').upsert(ligne, { onConflict: 'personne_id' })).then(function () { return vieux && vieux !== chemin ? sb.storage.from('cartes').remove([vieux]) : null; }).then(function () {
            $('ca-cref').textContent = 'Carte de référence enregistrée le ' + dateFr(ligne.maj_le) + '.' + (chemin ? ' Avec sa photo, elle est en vente dans la fiche joueur des familles.' : ' Sans photo, elle n\'est pas en vente.'); toast('Carte de référence enregistrée');
          });
        });
      }).catch(function () { toast('Enregistrement impossible'); }).then(function () { bt.disabled = false; });
    };
    var quiAff = function () {
      var co = QUI === 'coach';
      all('[data-caqui]', box).forEach(function (b) { b.classList.toggle('on', b.dataset.caqui === QUI); });
      $('ca-jql').textContent = co ? 'Coach' : 'Joueur';
      $('ca-jstats').style.display = co ? 'none' : ''; $('ca-coachf').style.display = co ? '' : 'none';
      $('ca-coll').style.display = co ? 'none' : $('ca-coll').style.display; $('ca-evz').style.display = co ? 'none' : $('ca-evz').style.display; $('ca-palnote').style.display = co ? 'none' : '';
      var mg = box.querySelector('[data-camode="mag"]'); if (mg) mg.style.display = co ? 'none' : '';
    };
    all('[data-caqui]', box).forEach(function (b) {
      b.onclick = function () {
        if (QUI === b.dataset.caqui) return;
        QUI = b.dataset.caqui; $('ca-jq').value = ''; $('ca-jl').innerHTML = ''; $('ca-z').style.display = 'none'; $('ca-j').value = '';
        (QUI === 'coach' && !COACHS.length ? chargerCoachs() : Promise.resolve()).then(function () { quiAff(); $('ca-jq').focus(); });
      };
    });
    lier('ca-cfn', 'fonction'); lier('ca-cro', 'roles'); lier('ca-cdep', 'depuis', majCoachInfo);
    [0, 1, 2, 3].forEach(function (i) {
      ['ccl', 'ccv'].forEach(function (k) { var el = $('ca-' + k + i); el.oninput = function () { S.ccases[i] = S.ccases[i] || {}; S.ccases[i][k === 'ccl' ? 'lib' : 'val'] = el.value; rendu(); }; });
    });
    // recherche par prénom ou nom (début d'un mot, sans accents) : liste de propositions à toucher
    var sansAcc = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    var proposer = function () {
      var t = sansAcc($('ca-jq').value.trim()), z = $('ca-jl');
      if (!t) { z.innerHTML = ''; return; }
      var liste = QUI === 'coach' ? COACHS : J;
      var l = liste.filter(function (p) { var mots = sansAcc(p.prenom + ' ' + p.nom).split(/[\s-]+/); return mots.some(function (m) { return m.indexOf(t) === 0; }) || sansAcc(p.prenom + ' ' + p.nom).indexOf(t) === 0; }).slice(0, 8);
      z.innerHTML = l.length ? l.map(function (p) { return '<button type="button" class="btn sm ghost" data-cajp="' + p.id + '" style="justify-content:flex-start;text-align:left">' + esc(joliPrenom(p.prenom) + ' ' + String(p.nom || '').toUpperCase()) + (QUI === 'coach' ? ' <span class="mut xs">· ' + esc(p.fonction) + '</span>' : p.niveau_arena ? ' <span class="mut xs">· ' + esc(p.niveau_arena) + '</span>' : '') + '</button>'; }).join('') : '<span class="mut xs">' + (QUI === 'coach' ? 'Aucun coach trouvé.' : 'Aucun joueur CLOC\'ARENA trouvé.') + '</span>';
      all('[data-cajp]', box).forEach(function (b) { b.onclick = function () {
        if (QUI === 'coach') { var co = COACHS.filter(function (x) { return x.id === b.dataset.cajp; })[0]; $('ca-jq').value = b.textContent.replace(/ · .*/, ''); z.innerHTML = ''; if (co) ouvrirCoach(co); return; }
        $('ca-j').value = b.dataset.cajp; $('ca-jq').value = b.textContent.replace(/ · .*/, ''); z.innerHTML = ''; $('ca-j').onchange(); }; });
    };
    $('ca-jq').oninput = proposer;
    $('ca-jq').onkeydown = function (e) { if (e.key === 'Enter') { var b = box.querySelector('[data-cajp]'); if (b) { e.preventDefault(); b.click(); } } };
    $('ca-j').onchange = function () {
      var id = this.value; if (!id) { $('ca-z').style.display = 'none'; return; }
      var p = J.filter(function (x) { return x.id === id; })[0] || {};
      C.joueur = p; C.photo = null; majPhoto();
      $('ca-note').textContent = 'Chargement des stats…';
      var persos = q(sb.from('arena_cartes_perso').select('*').eq('personne_id', id)).then(function (l) { var m = {}; (l || []).forEach(function (x) { m[x.carte] = x; }); return m; }).catch(function () { return {}; });
      Promise.all([q(sb.rpc('arena_tweener_carte', { p: id })), q(sb.rpc('arena_tweener_parcours', { p: id })).catch(function () { return null; }), chargerPalier(id), persos]).then(function (rr) {
        var d = rr[0]; C.d = d || {}; C.par = rr[1] || {}; C.pal = rr[2] || null; C.persos = rr[3] || {};
        var niv = C.d.niveau || p.niveau_arena;
        S = {
          prenom: p.prenom || '', nom: p.nom || '', niveau: NIV.indexOf(niv) >= 0 ? niv : 'Rouge', sexe: (C.d.sexe || p.sexe) === 'F' ? 'F' : 'M',
          matchs: C.d.matchs || 0, victoires: C.d.victoires || 0, points: C.d.points || 0,
          rangGeneral: C.d.rang_general || '', rangNiveau: C.d.rang_niveau || '', rangSexe: C.d.rang_sexe || '',
          dateCarte: moisAn(C.d.jour || new Date().toISOString()),
          palier: C.pal ? C.pal.palier : 'commune', cases: CFG.statsDefaut.slice(), ruban: ''
        };
        $('ca-z').style.display = '';
        $('ca-mtype').value = 'niveau'; remplir(); meilleur(); pct(); appliquerPalier();
        V = { coachOn: false, coachTxt: '', coachSig: '' }; $('ca-vcon').checked = false; $('ca-vcz').style.display = 'none'; $('ca-vtx').value = ''; $('ca-vsig').value = '';
        var now = new Date(); M = { photoOn: true, style: 'mascotte', format: $('ca-fmt').value || 'A4', numero: MOIS[now.getMonth()] + ' ' + now.getFullYear(), coachOn: false, coachTxt: '', coachSig: '' };
        titresMag(); remplirMag(); $('ca-con').checked = false; $('ca-cz').style.display = 'none'; $('ca-ctx').value = ''; $('ca-csig').value = '';
        $('ca-note').textContent = C.d.rang_general ? 'Classement du ' + dateFr(C.d.jour) + '. Paliers et meilleurs rangs calculés sur toutes les journées depuis la rentrée (une place compte si le joueur a joué au moins un match ce jour-là).' : 'Ce joueur n\'a pas encore de points au classement Tweener.';
        $('ca-pp').style.display = p.photo_path ? '' : 'none';
        rendu(); majCollection();
      }).catch(function () { $('ca-note').textContent = ''; toast('Stats impossibles à charger'); });
    };
    lier('ca-prenom', 'prenom'); lier('ca-nom', 'nom'); lier('ca-niveau', 'niveau');
    lier('ca-sexe', 'sexe', function () { $('ca-rsl').textContent = S.sexe === 'F' ? 'Filles' : 'Garçons'; });
    lier('ca-meilleur', 'meilleur'); lier('ca-mdate', 'meilleurDate');
    lier('ca-matchs', 'matchs', pct); lier('ca-victoires', 'victoires', pct); lier('ca-points', 'points'); lier('ca-pct', 'pct');
    lier('ca-rg', 'rangGeneral'); lier('ca-rn', 'rangNiveau'); lier('ca-rs', 'rangSexe'); lier('ca-date', 'dateCarte');
    lier('ca-part', 'part'); lier('ca-prog', 'prog', function () { majCases(); }); lier('ca-mois', 'mois', function () { majCases(); }); lier('ca-serie', 'serie'); lier('ca-record', 'record');
    $('ca-palier').onchange = function () { S.palier = this.value; if (!S.coach) appliquerPalier(); rendu(); };
    $('ca-ev').onchange = choisirEv;
    $('ca-evtitre').oninput = function () { S.ruban = this.value; rendu(); };
    $('ca-evjour').onchange = function () { S.dateCarte = moisAn(this.value); $('ca-date').value = S.dateCarte; rendu(); };
    $('ca-evsave').onclick = function () {
      var p = C.joueur, titre = $('ca-evtitre').value.trim(), jour = $('ca-evjour').value;
      if (!p || !titre || !jour) { toast('Titre et date obligatoires'); return; }
      var bt = this; bt.disabled = true;
      q(sb.from('arena_cartes_evenements').insert({ personne_id: p.id, type: $('ca-evtype').value, titre: titre, jour: jour }))
        .then(function () { return chargerPalier(p.id); })
        .then(function (pal) { if (pal) C.pal.evenements = pal.evenements; toast('Événement enregistré : il apparaît dans les cartes disponibles'); return majCollection(); })
        .catch(function () { toast('Enregistrement impossible'); })
        .then(function () { bt.disabled = false; });
    };
    // verso : mot du coach
    $('ca-vcon').onchange = function () { V.coachOn = this.checked; $('ca-vcz').style.display = this.checked ? '' : 'none'; rendu(); };
    $('ca-vtx').oninput = function () { V.coachTxt = this.value; rendu(); };
    $('ca-vsig').oninput = function () { V.coachSig = this.value; rendu(); };
    $('ca-mtype').onchange = function () { meilleur(); rendu(); };

    // Affiche MAG : champs et mode
    var remplirMag = function () { $('ca-pon').checked = M.photoOn !== false; $('ca-pz').style.display = M.photoOn !== false ? '' : 'none'; $('ca-leg').value = M.legende || ''; $('ca-style').value = M.style || 'mascotte'; ['h1a', 'h1b', 'h1c', 'h2a', 'h2b', 'h3a', 'h3b', 'h4a', 'h4b'].forEach(function (k) { $('ca-' + k).value = M[k] || ''; }); $('ca-num').value = M.numero || ''; };
    ['h1a', 'h1b', 'h1c', 'h2a', 'h2b', 'h3a', 'h3b', 'h4a', 'h4b'].forEach(function (k) { var el = $('ca-' + k); el.oninput = function () { M[k] = el.value; rendu(); }; });
    $('ca-num').oninput = function () { M.numero = this.value; rendu(); };
    $('ca-style').onchange = function () { M.style = this.value; C.zoom = 1; C.dx = 0; C.dy = 0; $('ca-zoom').value = 1; majPhoto(); rendu(); };
    $('ca-leg').oninput = function () { M.legende = this.value; rendu(); };
    $('ca-pon').onchange = function () { M.photoOn = this.checked; $('ca-pz').style.display = this.checked ? '' : 'none'; majPhoto(); rendu(); };
    $('ca-fmt').onchange = function () { M.format = this.value; };
    $('ca-retitre').onclick = function () { titresMag(); remplirMag(); rendu(); };
    $('ca-con').onchange = function () { M.coachOn = this.checked; $('ca-cz').style.display = this.checked ? '' : 'none'; rendu(); };
    $('ca-ctx').oninput = function () { M.coachTxt = this.value; rendu(); };
    $('ca-csig').oninput = function () { M.coachSig = this.value; rendu(); };
    var modeAff = function () {
      var mag = C.mode === 'mag', verso = C.mode === 'verso';
      all('[data-camode]', box).forEach(function (b) { b.classList.toggle('on', b.dataset.camode === C.mode); });
      $('ca-magf').style.display = mag ? '' : 'none'; $('ca-plr').style.display = mag ? 'none' : '';
      $('ca-palf').style.display = C.mode === 'carte' ? '' : 'none'; $('ca-versof').style.display = verso ? '' : 'none'; $('ca-commun').style.display = verso ? 'none' : '';
      var sansPhoto = mag && !PHOTO_MAG; $('ca-aide').style.display = verso || sansPhoto ? 'none' : '';
      $('ca-photoz').style.display = sansPhoto ? 'none' : ''; $('ca-fondaide').style.display = sansPhoto ? 'none' : '';
      $('ca-ouv').style.display = C.mode === 'carte' ? '' : 'none'; $('ca-pdf').textContent = mag ? 'PDF à imprimer' : verso ? 'PDF verso' : 'PDF carte';
      $('ca-zoom').value = C.zoom; majPhoto();
    };
    all('[data-camode]', box).forEach(function (b) {
      b.onclick = function () {
        if (C.mode === b.dataset.camode) return;
        C.pz[C.mode] = { zoom: C.zoom, dx: C.dx, dy: C.dy };
        C.mode = b.dataset.camode; var z = C.pz[C.mode] || { zoom: 1, dx: 0, dy: 0 }; C.zoom = z.zoom; C.dx = z.dx; C.dy = z.dy;
        modeAff(); rendu();
      };
    });

    // photo : profil (espace privé « photos »), appareil ou galerie
    $('ca-pp').onclick = function () {
      var p = C.joueur; if (!p || !p.photo_path) return;
      sb.storage.from('photos').download(p.photo_path).then(function (r) { if (r.error || !r.data) throw r.error; return chargerPhoto(URL.createObjectURL(r.data)); }).catch(function () { toast('Photo du profil introuvable'); });
    };
    $('ca-f').onchange = function () { var f = this.files && this.files[0]; if (f) chargerPhoto(URL.createObjectURL(f)).catch(function () { toast('Image illisible'); }); this.value = ''; };
    $('ca-px').onclick = function () { C.photo = null; majPhoto(); rendu(); };
    $('ca-zoom').oninput = function () { C.zoom = +this.value; rendu(); };
    // fond derrière le joueur
    var majFond = function () {
      all('[data-cafond]', box).forEach(function (b) { b.classList.toggle('on', b.dataset.cafond === C.fond); });
      $('ca-tl').style.display = C.fond ? '' : 'none';
      $('ca-zoom').min = C.fond ? '0.4' : '1';
      if (!C.fond && C.zoom < 1) { C.zoom = 1; $('ca-zoom').value = 1; }
    };
    all('[data-cafond]', box).forEach(function (b) { b.onclick = function () { C.fond = b.dataset.cafond; majFond(); rendu(); }; });
    $('ca-teinte').onchange = function () { C.teinte = this.checked; rendu(); };
    majFond();
    var glisse = null;
    cv.onpointerdown = function (e) { if (!C.photo || C.mode === 'verso' || (C.mode === 'mag' && !PHOTO_MAG)) return; glisse = { x: e.clientX, y: e.clientY, dx: C.dx, dy: C.dy }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; };
    cv.onpointermove = function (e) { if (!glisse) return; var k = (C.mode === 'mag' ? MW : W) / cv.getBoundingClientRect().width; C.dx = glisse.dx + (e.clientX - glisse.x) * k; C.dy = glisse.dy + (e.clientY - glisse.y) * k; rendu(); };
    cv.onpointerup = cv.onpointercancel = function () { glisse = null; cv.style.cursor = 'grab'; };

    // exports
    var toile = function (k) { var t = document.createElement('canvas'); return C.mode === 'mag' ? dessinerMag(t, M.format === 'A3' ? 1.38 : 1) : C.mode === 'verso' ? dessinerVerso(t) : dessiner(t, k); };
    var majPlanche = function () { if ($('ca-pl')) $('ca-pl').textContent = 'Voir la palette' + (NLIB ? ' (' + NLIB + ' carte' + (NLIB > 1 ? 's' : '') + ' libre' + (NLIB > 1 ? 's' : '') + ')' : ''); };
    $('ca-png').onclick = function () { toile(2).then(function (t) { return C.mode === 'mag' ? blob(t, 'image/jpeg', 0.97) : blob(t); }).then(function (b) { telecharger(b, C.mode === 'mag' ? nomFichier('jpg').replace('Carte_', 'MAG_') : C.mode === 'verso' ? nomFichier('png').replace('Carte_', 'Verso_') : nomFichier('png')); }); };
    $('ca-pdf').onclick = function () {
      Promise.all([toile(), jsPDF()]).then(function (r) {
        var mag = C.mode === 'mag', G = grille(), dim = mag ? (M.format === 'A3' ? [297, 420] : [210, 297]) : [G.cw, G.ch];
        var doc = new r[1]({ unit: 'mm', format: dim, orientation: 'portrait' }); doc.addImage(r[0].toDataURL('image/jpeg', 0.97), 'JPEG', 0, 0, dim[0], dim[1]);
        doc.save(mag ? nomFichier('pdf').replace('Carte_', 'MAG_' + M.format + '_') : C.mode === 'verso' ? nomFichier('pdf').replace('Carte_', 'Verso_') : nomFichier('pdf'));
      }).catch(function () { toast('PDF impossible'); });
    };
    $('ca-sh').onclick = function () {
      toile(2).then(function (t) { return blob(t, 'image/jpeg', 0.92); }).then(function (b) {
        var f = new File([b], nomFichier('jpg'), { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: C.mode === 'mag' ? 'CLOC\'ARENA MAG' : 'Carte CLOC\'ARENA Tweener' }).catch(function () { });
        telecharger(f, f.name); toast('Partage indisponible ici : image téléchargée');
      });
    };
    // démonstration : l'ouverture de pochette comme dans l'appli, avec la carte affichée (rien n'est enregistré)
    $('ca-ouv').onclick = function () {
      var petit = function (t) { var v = document.createElement('canvas'); v.width = 640; v.height = Math.round(640 * H / W); var c = v.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, v.width, v.height); return v.toDataURL('image/jpeg', 0.88); };
      var pal = S.palier || 'commune', titre = pal === 'evenement' ? S.ruban : '', pour = joliPrenom(S.prenom || '');
      var pret = window.POCHETTE ? Promise.resolve() : new Promise(function (ok, ko) { var sc = document.createElement('script'); sc.src = '../pochette.js?v=202612081600'; sc.onload = ok; sc.onerror = ko; document.head.appendChild(sc); });
      pret.then(function () {
        window.POCHETTE.ouvrir({ palier: pal, titre: titre, pour: pour, alt: 'Carte de ' + pour, logo: '../logo.png', fermee: true, legende: 'Démonstration : rien n\'est enregistré.',
          recto: dessiner(document.createElement('canvas')).then(petit), verso: dessinerVerso(document.createElement('canvas'), pal).then(petit), erreur: function () { toast('Carte indisponible'); } });
      }).catch(function () { toast('Ouverture impossible'); });
    };
    // la carte et son verso (avec le mot du coach s'il est rempli dans l'onglet Verso) vont ensemble sur la palette (14/12)
    $('ca-add').onclick = function () {
      var b = this, r = document.createElement('canvas'), v = document.createElement('canvas'); b.disabled = true;
      dessiner(r).then(function () { return dessinerVerso(v); }).then(function () {
        var nom = (joliPrenom(S.prenom || '') + ' ' + String(S.nom || '').toUpperCase()).trim() || 'Carte';
        var titre = S.palier === 'evenement' ? (S.ruban || 'Carte Événement') : S.coach ? 'Carte ' + (S.fonction || 'coach') : 'Carte ' + infoPalier(S.palier || 'commune').nom;
        return ajouterPalLib({ id: 'lib-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nom: nom, titre: titre, r: r.toDataURL('image/jpeg', 0.97), v: v.toDataURL('image/jpeg', 0.95), le: Date.now() });
      }).then(function () { NLIB++; toast('Carte ajoutée à la palette'); compter(); if ($('cmd-f').value === 'palette') listerCmd(); })
        .catch(function () { toast('Ajout impossible'); }).then(function () { b.disabled = false; });
    };
    $('ca-imp').onclick = ouvrirReglagesImp;
    $('ca-pl').onclick = function () { $('cmd-z').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    majPlanche();
  }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger les joueurs.</div>'; });
}

// ---------- aperçus pour l'appli des familles (étape 2, décision du 06/12) ----------
// Toujours en basse définition (220 px de large, JPEG) avec filigrane : la HD n'existe que dans la gestion.
function sDepuis(d, carte) {
  var pal = d || {}, ex = pal.exploit, exploitTier = ex && carte.type === 'palier' && ['bronze', 'argent', 'or', 'diamant'].indexOf(pal.palier) >= 0;
  var st = (exploitTier ? pal.stats_exploit : pal.stats_jour) || {};
  var s = {
    prenom: d.prenom, nom: d.nom, niveau: d.niveau || 'Rouge', sexe: d.sexe === 'F' ? 'F' : 'M',
    matchs: st.matchs || 0, victoires: st.victoires || 0, points: st.points || 0,
    pct: st.matchs ? Math.round((st.victoires || 0) * 100 / st.matchs) : '–',
    rangGeneral: st.rang_general || '', rangNiveau: st.rang_niveau || '', rangSexe: st.rang_sexe || '',
    part: st.participations, prog: st.progression, mois: st.mois, serie: st.serie, record: st.record,
    cases: CFG.statsDefaut.slice(), palier: carte.type === 'palier' ? pal.palier : 'evenement', ruban: ''
  };
  if (exploitTier) { s.meilleur = ex.rang; s.meilleurDate = moisAn(ex.jour); s.dateCarte = moisAn(ex.jour); }
  else { var m = d.meilleur_niveau; s.meilleur = m && m.rang ? m.rang : ''; s.meilleurDate = m && m.jour ? moisAn(m.jour) : ''; s.dateCarte = moisAn(st.jour); }
  if (carte.type === 'ev') { var e = (pal.evenements || [])[carte.index] || {}; s.ruban = e.titre || ''; s.dateCarte = moisAn(e.jour); }
  return s;
}
function filigrane(c) {
  c.save(); c.translate(W / 2, H / 2); c.rotate(-0.56); c.font = 'italic 900 64px Inter'; c.fillStyle = 'rgba(255,255,255,.30)'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (var y = -H; y < H; y += 150) for (var x = -W; x < W; x += 720) c.fillText('APERÇU · CLOCA TENNIS', x + (Math.abs(y / 150) % 2) * 360, y);
  c.restore();
}
// liste des cartes d'un joueur : carte de palier + cartes Événement
window.cartesListe = function (d) {
  if (!d || !d.palier) return [];
  var l = [{ type: 'palier', cle: 'palier', titre: 'Carte ' + infoPalier(d.palier).nom }];
  (d.evenements || []).forEach(function (e, i) { l.push({ type: 'ev', cle: e.id, index: i, titre: e.titre, jour: e.jour }); });
  return l;
};
// réglages utiles au studio des familles
window.cartesCfg = function () { return { stats: CFG.stats, statsDefaut: CFG.statsDefaut, fonds: FONDS.map(function (f) { return { id: f.id, nom: f.nom }; }) }; };
// cases autorisées : Progression et Ce mois seulement si positives
function casesValides(cases, s) {
  var ok = { prog: parseInt(s.prog, 10) > 0, mois: parseInt(s.mois, 10) > 0 };
  var l = (cases || []).filter(function (k) { return ok[k] !== false && CFG.stats.some(function (x) { return x.id === k; }); }).slice(0, 4);
  return l.length ? l : CFG.statsDefaut.slice();
}
window.cartesCasesPossibles = function (d, carte) { var s = sDepuis(d, carte); return CFG.stats.filter(function (x) { return !((x.id === 'prog' && !(parseInt(s.prog, 10) > 0)) || (x.id === 'mois' && !(parseInt(s.mois, 10) > 0))); }).map(function (x) { return x.id; }); };
var fileApercu = Promise.resolve();
// recadrage d'une carte commandée (demande de Dorian, 16/12) : petit aperçu + cadrage réellement appliqué
function apercuCadrage(d, carte, perso, photo) {
  fileApercu = fileApercu.catch(function () { }).then(function () {
    var sauveS = S, sauveC = { photo: C.photo, fond: C.fond, teinte: C.teinte, zoom: C.zoom, dx: C.dx, dy: C.dy };
    S = sDepuis(d, carte); S.cases = casesValides(perso.cases, S);
    C.fond = perso.fond === undefined ? 'arene' : perso.fond; C.teinte = true;
    C.photo = photo; C.zoom = +perso.zoom || 1; C.dx = +perso.dx || 0; C.dy = +perso.dy || 0;
    var t = document.createElement('canvas');
    return dessiner(t, 0.4).then(function (t) {
      var r = { u: t.toDataURL('image/jpeg', 0.85), dx: C.dx, dy: C.dy };
      S = sauveS; Object.assign(C, sauveC); return r;
    }, function (e) { S = sauveS; Object.assign(C, sauveC); throw e; });
  });
  return fileApercu;
}
// perso : réglages de la famille (zoom, dx, dy, fond, cases) ; photo : image déjà chargée (ou null)
// rendu d'une carte avec les réglages d'une famille : hd = true pour l'impression (gestion), sinon aperçu filigrané
function rendreCarte(d, carte, perso, photo, hd) {
  fileApercu = fileApercu.catch(function () { }).then(function () {
    var sauveS = S, sauveC = { photo: C.photo, fond: C.fond, teinte: C.teinte, zoom: C.zoom, dx: C.dx, dy: C.dy };
    S = sDepuis(d, carte); C.photo = null; C.fond = 'arene'; C.teinte = true; C.zoom = 1; C.dx = 0; C.dy = 0;
    if (perso) {
      S.cases = casesValides(perso.cases, S);
      C.fond = perso.fond === undefined ? 'arene' : perso.fond;
      if (photo) { C.photo = photo; C.zoom = +perso.zoom || 1; C.dx = +perso.dx || 0; C.dy = +perso.dy || 0; }
    }
    var t = document.createElement('canvas');
    return dessiner(t).then(function (t) {
      if (hd === true) { var u = t.toDataURL('image/jpeg', 0.95); t.width = t.height = 1; return u; }
      if (hd !== 'net') filigrane(t.getContext('2d'));
      var v = document.createElement('canvas'); v.width = 440; v.height = Math.round(440 * H / W);
      var vc = v.getContext('2d'); vc.imageSmoothingQuality = 'high'; vc.drawImage(t, 0, 0, v.width, v.height);
      t.width = t.height = 1; // la version HD n'est pas gardée
      return v.toDataURL('image/jpeg', 0.8);
    }).then(function (u) { S = sauveS; Object.assign(C, sauveC); return u; }, function (e) { S = sauveS; Object.assign(C, sauveC); throw e; });
  });
  return fileApercu;
}
// dos de la carte en petit format, pour la carte qui se retourne dans l'appli (pochette.js)
var VERSOS = {};
window.carteVerso = function (palier) {
  var k = infoPalier(palier).id;
  if (!VERSOS[k]) {
    VERSOS[k] = dessinerVerso(document.createElement('canvas'), k, { coachOn: false }).then(function (t) {
      var v = document.createElement('canvas'); v.width = 440; v.height = Math.round(440 * H / W);
      var c = v.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, v.width, v.height); t.width = t.height = 1;
      return v.toDataURL('image/jpeg', 0.8);
    }).catch(function (e) { delete VERSOS[k]; throw e; });
  }
  return VERSOS[k];
};
// net : petit format sans filigrane, seulement pour l'ouverture de pochette et la carte brillante (décision du 08/12, 12h11) ; le studio garde le filigrane
window.carteApercu = function (d, carte, perso, photo, net) { return rendreCarte(d, carte, perso, photo, net ? 'net' : false); };
// carte coach de référence (row : arena_cartes_coachs_vente) : aperçu filigrané pour l'appli, HD pour l'impression
function sCoach(r) {
  return { coach: true, prenom: r.prenom || '', nom: r.nom || '', niveau: NIV.indexOf(r.niveau) >= 0 ? r.niveau : 'Violet', sexe: r.sexe === 'F' ? 'F' : 'M', palier: r.palier || 'or',
    fonction: r.fonction || '', depuis: r.depuis ? String(r.depuis) : '', roles: r.roles || '', ccases: (r.cases || []).slice(0, 4), dateCarte: moisAn(r.maj_le || new Date().toISOString()), ruban: '' };
}
function rendreCoach(r, photo, hd) {
  fileApercu = fileApercu.catch(function () { }).then(function () {
    var sauveS = S, sauveC = { photo: C.photo, fond: C.fond, teinte: C.teinte, zoom: C.zoom, dx: C.dx, dy: C.dy };
    S = sCoach(r); C.photo = photo || null; C.fond = r.fond === null || r.fond === undefined ? 'arene' : r.fond; C.teinte = true; C.zoom = +r.zoom || 1; C.dx = +r.dx || 0; C.dy = +r.dy || 0;
    var t = document.createElement('canvas');
    return dessiner(t).then(function (t) {
      if (hd === true) { var u = t.toDataURL('image/jpeg', 0.95); t.width = t.height = 1; return u; }
      if (hd !== 'net') filigrane(t.getContext('2d'));
      var v = document.createElement('canvas'); v.width = 440; v.height = Math.round(440 * H / W);
      var vc = v.getContext('2d'); vc.imageSmoothingQuality = 'high'; vc.drawImage(t, 0, 0, v.width, v.height);
      t.width = t.height = 1;
      return v.toDataURL('image/jpeg', 0.8);
    }).then(function (u) { S = sauveS; Object.assign(C, sauveC); return u; }, function (e) { S = sauveS; Object.assign(C, sauveC); throw e; });
  });
  return fileApercu;
}
window.carteCoachApercu = function (r, photo, net) { return rendreCoach(r, photo, net ? 'net' : false); };
// aperçu de l'affiche « CLOC'ARENA MAG » pour le studio des familles (petit, filigrané) — demande du 07/12, 18h58
window.magApercu = function (d) {
  fileApercu = fileApercu.catch(function () { }).then(function () {
    var sS = S, sM = M, sC = { d: C.d, par: C.par, photo: C.photo };
    var now = new Date();
    S = sDepuis(d, { type: 'palier' }); C.d = d || {}; C.par = d.parcours || {}; C.photo = null;
    M = { photoOn: false, style: 'mascotte', format: 'A4', numero: MOIS[now.getMonth()] + ' ' + now.getFullYear(), coachOn: false, coachTxt: '', coachSig: '' };
    titresMag();
    var t = document.createElement('canvas');
    return dessinerMag(t, 0.3).then(function (t) {
      var x = t.getContext('2d'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 0.22; x.fillStyle = '#fff'; x.font = 'italic 900 ' + Math.round(t.width / 11) + 'px Inter'; x.textAlign = 'center';
      x.translate(t.width / 2, t.height / 2); x.rotate(-0.5); for (var yy = -t.height; yy < t.height; yy += t.width / 4) x.fillText('APERÇU · CLOCA TENNIS', 0, yy); x.restore();
      var u = t.toDataURL('image/jpeg', 0.8); t.width = t.height = 1; return u;
    }).then(function (u) { S = sS; M = sM; Object.assign(C, sC); return u; }, function (e) { S = sS; M = sM; Object.assign(C, sC); throw e; });
  });
  return fileApercu;
};
window.arCartes = function (box, o) {
  sb = o.sb; q = o.q; chargerPers = o.chargerPers; esc = o.esc; all = o.all; toast = o.toast; $ = o.$;
  return arCartesPage(box, o.commandes ? { droits: o.droits, articles: o.articles || null } : null);
};
})();
