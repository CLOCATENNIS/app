/* CLOCA Tennis — moteur du Tournoi Défi (calculs purs, aucune donnée réseau).
   Partagé par la gestion / l'espace coach (gestion/defi.js) et l'écran du club (ecran-defi.html).
   La base revérifie toujours tout (supabase/tournoi-defi.sql) : ce fichier propose, la base décide. */
(function (G) {
'use strict';

var NIVEAUX = ['Blanc', 'Violet', 'Rouge', 'Orange', 'Vert', 'Jaune'];
var COULEURS = { Blanc: ['#ececee', '#19191e'], Violet: ['#7c3ce6', '#fff'], Rouge: ['#e82c38', '#fff'], Orange: ['#f58028', '#fff'], Vert: ['#18be56', '#fff'], Jaune: ['#ffdc14', '#141414'] };
var REPARTITIONS = { bonus: 'Bonus uniquement', malus: 'Malus uniquement', equilibre: 'Répartition équilibrée', aleatoire: 'Répartition aléatoire' };
var TYPES = { format: 'Formats de score', config: 'Configurations de jeu', bonus: 'Bonus', malus: 'Malus', contrainte: 'Contraintes (même niveau)', regle: 'Règles spécifiques et matériel' };
var ACTIFS = ['a_valider', 'en_cours'];

function rang(n) { return NIVEAUX.indexOf(n) + 1; }
function ecart(a, b) { return Math.abs(rang(a) - rang(b)); }
function alea(n) { return Math.floor(Math.random() * n); }
function melange(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = alea(i + 1), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
function nomCourt(p) { return p ? (p.prenom + (p.initiale ? ' ' + p.initiale + '.' : p.nom ? ' ' + String(p.nom).charAt(0).toUpperCase() + '.' : '')) : '?'; }
function codeTerrain(t) { var m = String(t || '').match(/^\s*(\S)\S*\s*(\d+)?/); return m ? m[1].toUpperCase() + (m[2] || '') : t; }
function libelleEspace(e) { return e ? (e.numero ? e.terrain + '.' + e.numero : e.terrain) : '—'; }       // « Terrain 1.1 »
function codeEspace(e) { return e ? codeTerrain(e.terrain) + (e.numero ? '.' + e.numero : '') : '—'; }   // « T1.1 »

// Réglages avec valeurs par défaut (décisions du 02/12/2026)
function reglages(r) {
  r = r || {};
  var ec = r.ecran || {};
  return {
    ecart_max: r.ecart_max == null ? 2 : +r.ecart_max,
    repartition: REPARTITIONS[r.repartition] ? r.repartition : 'equilibre',
    tirage: r.tirage === 'hasard' ? 'hasard' : 'intelligent',
    rotation: r.rotation === 'collectif' ? 'collectif' : 'continu',
    validation: r.validation === 'enseignant' ? 'enseignant' : 'auto',
    formats: r.formats || [], configs: r.configs || [], handicaps: r.handicaps || [],
    classement: r.classement !== false,
    ecran: { choix_adversaire: ec.choix_adversaire !== false, choix_format: !!ec.choix_format, choix_espace: !!ec.choix_espace, choix_handicaps: !!ec.choix_handicaps, saisie_resultat: !!ec.saisie_resultat }
  };
}
function permission(ctx, p, cle) { var v = p && p.permissions && p.permissions[cle]; return v == null ? reglages(ctx.tournoi.reglages).ecran[cle] : !!v; }

// Catalogue utilisable pour ce tournoi : éléments actifs, filtrés par les listes retenues (liste vide = tout)
function catalogue(ctx, type) {
  var R = reglages(ctx.tournoi.reglages), liste = type === 'format' ? R.formats : type === 'config' ? R.configs : (type === 'bonus' || type === 'malus' || type === 'contrainte') ? R.handicaps : [];
  return (ctx.catalogue || []).filter(function (c) { return c.type === type && c.actif !== false && !c.archive && (!liste.length || liste.indexOf(c.id) >= 0); });
}
function pourNiveau(c, n) { return !c.niveaux || !c.niveaux.length || c.niveaux.indexOf(n) >= 0; }
function configsPossibles(ctx, na, nb) { return catalogue(ctx, 'config').filter(function (c) { return pourNiveau(c, na) && pourNiveau(c, nb); }); }
// Règle de balle (11/12/2026) : une configuration « balle » (champ balle renseigné) ne se joue qu'avec la balle du joueur
// le moins avancé (Rouge + Jaune = balle rouge). Les configurations sans balle (touch tennis…) restent ouvertes à tous.
// Ne s'applique qu'aux propositions automatiques : l'enseignant peut toujours choisir une autre balle à la main.
function plusFaible(na, nb) { return rang(na) <= rang(nb) ? na : nb; }
function balleOk(c, na, nb) { return !c.balle || c.balle === plusFaible(na, nb); }
function typeConfig(c) { return c ? (c.balle ? 'balle' : c.id) : null; }   // toutes les balles = un même type de terrain

// Historique de chaque joueur dans l'ordre (type de terrain, niveau de l'adversaire, espace) pour varier les rotations
function historiques(ctx) {
  var H = {}, cat = {}, niv = {};
  (ctx.catalogue || []).forEach(function (c) { cat[c.id] = c; });
  (ctx.participants || []).forEach(function (p) { H[p.id] = []; niv[p.id] = p.niveau; });
  (ctx.rencontres || []).filter(function (r) { return r.statut !== 'annulee'; })
    .sort(function (x, y) { return String(x.debut || '').localeCompare(String(y.debut || '')); })
    .forEach(function (r) {
      var cid = r.config || (r.regles && r.regles.config && r.regles.config.id), ty = typeConfig(cat[cid]);
      [[r.a, r.b], [r.b, r.a]].forEach(function (x) {
        if (!H[x[0]]) return;
        H[x[0]].push({ type: ty, rel: Math.sign(rang(niv[x[1]]) - rang(niv[x[0]])), espace: r.espace_id });
      });
    });
  return H;
}
// 1 si les deux derniers matchs du joueur ont déjà la même valeur (max 2 d'affilée), sinon 0
function deuxDeSuite(h, cle, v) { var n = h ? h.length : 0; return n >= 2 && h[n - 1][cle] === v && h[n - 2][cle] === v ? 1 : 0; }
function dernierEspace(h) { return h && h.length ? h[h.length - 1].espace : null; }

// ----- Occupation -----
function actives(ctx) { return (ctx.rencontres || []).filter(function (r) { return ACTIFS.indexOf(r.statut) >= 0; }); }
function occupe(ctx, pid) { return actives(ctx).some(function (r) { return r.a === pid || r.b === pid; }); }
function espace(ctx, id) { return (ctx.espaces || []).filter(function (e) { return e.id === id; })[0]; }
function espaceLibre(ctx, e) {
  if (!e || e.actif === false) return false;
  return !actives(ctx).some(function (r) {
    if (r.espace_id === e.id) return true;
    var x = espace(ctx, r.espace_id);
    return x && x.terrain === e.terrain && (!e.numero || !x.numero);
  });
}
function espacesLibres(ctx, configId) {
  return (ctx.espaces || []).filter(function (e) { return espaceLibre(ctx, e) && (!configId || !e.configs || !e.configs.length || e.configs.indexOf(configId) >= 0); });
}
function participant(ctx, id) { return (ctx.participants || []).filter(function (p) { return p.id === id; })[0]; }
function disponibles(ctx) { return (ctx.participants || []).filter(function (p) { return p.statut === 'actif' && !occupe(ctx, p.id); }); }

// ----- Statistiques (matchs joués, attente, adversaires déjà rencontrés) -----
function stats(ctx) {
  var S = {};
  (ctx.participants || []).forEach(function (p) { S[p.id] = { matchs: 0, fin: 0, adv: {}, v: 0, d: 0, e: 0 }; });
  (ctx.rencontres || []).forEach(function (r) {
    if (r.statut === 'annulee') return;
    [[r.a, r.b, 1], [r.b, r.a, 2]].forEach(function (x) {
      var s = S[x[0]]; if (!s) return;
      s.matchs++; s.adv[x[1]] = (s.adv[x[1]] || 0) + 1;
      var f = r.fin ? +new Date(r.fin) : r.debut ? +new Date(r.debut) : Date.now();
      if (f > s.fin) s.fin = f;
      if (r.statut === 'terminee') { if (r.issue === 'egalite') s.e++; else if (r.vainqueur === x[2]) s.v++; else if (r.vainqueur) s.d++; }
    });
  });
  return S;
}

// ----- Répartition des handicaps : total = écart -----
function repartition(ec, mode) {
  if (!ec) return { bonus: 0, malus: 0 };
  if (mode === 'bonus') return { bonus: ec, malus: 0 };
  if (mode === 'malus') return { bonus: 0, malus: ec };
  if (mode === 'aleatoire') { var b = alea(ec + 1); return { bonus: b, malus: ec - b }; }
  return { bonus: Math.ceil(ec / 2), malus: Math.floor(ec / 2) }; // écart impair : l'unité en plus est un bonus pour le moins avancé
}
function tirerElements(liste, n) {
  var l = melange(liste), out = [];
  for (var i = 0; out.length < n && i < l.length; i++) out.push(l[i].id);
  var cumul = liste.filter(function (c) { return c.cumulable; });
  while (out.length < n && cumul.length) out.push(cumul[alea(cumul.length)].id);
  return out.length === n ? out : null;
}
// Handicaps d'une rencontre : renvoie { ha, hb } (A = joueur a, B = joueur b)
function handicaps(ctx, pa, pb, mode) {
  var ec = ecart(pa.niveau, pb.niveau);
  if (!ec) return { ha: [], hb: [] };
  var faible = rang(pa.niveau) < rang(pb.niveau) ? pa : pb, fort = faible === pa ? pb : pa;
  var B = catalogue(ctx, 'bonus').filter(function (c) { return pourNiveau(c, faible.niveau); });
  var M = catalogue(ctx, 'malus').filter(function (c) { return pourNiveau(c, fort.niveau); });
  var rp = repartition(ec, mode), bon = tirerElements(B, rp.bonus), mal = tirerElements(M, rp.malus);
  // Pas assez d'éléments d'un côté : on bascule l'unité de l'autre côté
  if (!bon || !mal) { bon = tirerElements(B, ec); mal = []; if (!bon) { bon = []; mal = tirerElements(M, ec); } }
  if (!bon || !mal) return null;
  return faible === pa ? { ha: bon, hb: mal } : { ha: mal, hb: bon };
}

// ----- Proposition d'une rencontre -----
// verrous : éléments gardés ({ a, b, espace, format, config, ha, hb, regles }) ; seuls les autres sont tirés.
function proposer(ctx, verrous, opts) {
  verrous = verrous || {}; opts = opts || {};
  var R = reglages(ctx.tournoi.reglages), S = stats(ctx), H = historiques(ctx), hasard = (opts.tirage || R.tirage) === 'hasard';
  var dispo = disponibles(ctx).filter(function (p) { return !opts.exclus || opts.exclus.indexOf(p.id) < 0; });
  var ordre = function (l) {
    l = melange(l);
    if (hasard) return l;
    return l.sort(function (x, y) {                                                                       // 1. équité : moins de matchs, attente la plus longue
      var sx = S[x.id] || {}, sy = S[y.id] || {};
      return (sx.matchs || 0) - (sy.matchs || 0) || (sx.fin || 0) - (sy.fin || 0);
    });
  };
  var espOk = function (e, c) { return !e.configs || !e.configs.length || e.configs.indexOf(c.id) >= 0; };
  var cfgOk = function (pa, pb) {
    var l = verrous.config ? catalogue(ctx, 'config').filter(function (c) { return c.id === verrous.config; })
      : configsPossibles(ctx, pa.niveau, pb.niveau).filter(function (c) { return balleOk(c, pa.niveau, pb.niveau); });
    return l.filter(function (c) { return pourNiveau(c, pa.niveau) && pourNiveau(c, pb.niveau) && (verrous.espace ? (espaceLibre(ctx, espace(ctx, verrous.espace)) && espOk(espace(ctx, verrous.espace), c)) : espacesLibres(ctx, c.id).length > 0); });
  };
  var compatibles = function (pa, pb) { return pa.id !== pb.id && ecart(pa.niveau, pb.niveau) <= R.ecart_max && cfgOk(pa, pb).length > 0; };
  // Meilleure configuration et meilleur espace pour une paire : 3. varier les terrains, 5. éviter le même espace
  var choix = function (pa, pb) {
    var cfgs = cfgOk(pa, pb), ha = H[pa.id], hb = H[pb.id];
    if (!cfgs.length) return null;
    var pT = function (c) { var ty = typeConfig(c); return deuxDeSuite(ha, 'type', ty) + deuxDeSuite(hb, 'type', ty); };
    var c = verrous.config ? cfgs[0] : hasard ? cfgs[alea(cfgs.length)] : melange(cfgs).sort(function (x, y) { return pT(x) - pT(y); })[0];
    var libres = verrous.espace ? [espace(ctx, verrous.espace)] : espacesLibres(ctx, c.id);
    var pE = function (e) { return (dernierEspace(ha) === e.id ? 1 : 0) + (dernierEspace(hb) === e.id ? 1 : 0); };
    var e = verrous.espace ? libres[0] : hasard ? libres[alea(libres.length)] : libres.slice().sort(function (x, y) { return pE(x) - pE(y) || (x.ordre || 0) - (y.ordre || 0); })[0];
    var relA = Math.sign(rang(pb.niveau) - rang(pa.niveau));
    return { config: c.id, espace: e.id, pT: pT(c), pL: deuxDeSuite(ha, 'rel', relA) + deuxDeSuite(hb, 'rel', -relA), pE: pE(e) };   // 4. varier les niveaux d'adversaire
  };
  var lesA = verrous.a ? [participant(ctx, verrous.a)].filter(Boolean) : ordre(dispo);
  if (verrous.a && (!lesA.length || occupe(ctx, verrous.a))) return { erreur: 'Ce joueur est déjà sur un match' };
  if (!espacesLibres(ctx).length) return { erreur: 'Aucun espace de jeu libre pour le moment' };
  var pa = null, pb = null, ch = null, best = null;
  // Équité « à un match près » : un joueur qui a 2 matchs de plus que le moins servi des disponibles ne passe qu'en dernier recours
  var mini = Math.min.apply(null, dispo.map(function (p) { return (S[p.id] || {}).matchs || 0; }).concat([Infinity]));
  var retard = function (p) { return ((S[p.id] || {}).matchs || 0) > mini + 1 ? 1 : 0; };
  for (var i = 0; i < lesA.length; i++) {
    var A = lesA[i];
    var lesB = verrous.b ? [participant(ctx, verrous.b)].filter(Boolean) : ordre(dispo.filter(function (p) { return p.id !== A.id; }));
    for (var j = 0; j < lesB.length; j++) {
      var B = lesB[j];
      if (occupe(ctx, B.id) || !compatibles(A, B)) continue;
      var c = choix(A, B);
      if (hasard) { best = { a: A, b: B, ch: c }; break; }
      var sa = S[A.id] || {}, sb = S[B.id] || {};
      // priorités du 11/12/2026 : nouvel adversaire, équité à un match près (l'adversaire évité passe avant : simulations 26 joueurs, revanches 6 -> 0,4 par séance), terrains, niveaux d'adversaire, espace ; puis matchs joués et attente
      var cle = [(sa.adv[B.id] || 0), retard(A) + retard(B), c.pT, c.pL, c.pE, (sa.matchs || 0) + (sb.matchs || 0), Math.max(sa.fin || 0, sb.fin || 0)];
      if (!best || compare(cle, best.cle) < 0) best = { a: A, b: B, ch: c, cle: cle };
    }
    if (best && (hasard || verrous.a)) break;
  }
  if (best) { pa = best.a; pb = best.b; ch = best.ch; }
  if (!pb) return { erreur: verrous.a ? 'Aucun adversaire compatible disponible pour ' + nomCourt(participant(ctx, verrous.a)) + ' (niveau, écart ou terrain)' : dispo.length < 2 ? 'Pas assez de joueurs disponibles' : 'Aucune rencontre possible : écart de niveau ou configurations incompatibles' };
  var config = ch.config, esp = ch.espace;
  var fmts = catalogue(ctx, 'format');
  if (!fmts.length) return { erreur: 'Aucun format de score retenu pour ce tournoi' };
  var format = verrous.format || fmts[alea(fmts.length)].id;
  var h = verrous.ha && verrous.hb ? { ha: verrous.ha, hb: verrous.hb } : handicaps(ctx, pa, pb, R.repartition);
  if (!h) return { erreur: 'Pas assez de bonus ou de malus dans le catalogue pour cet écart' };
  return { a: pa.id, b: pb.id, espace: esp, format: format, config: config, ha: h.ha, hb: h.hb, regles: verrous.regles || [], mode: opts.mode || 'auto', alerteFin: alerteFin(ctx, format) };
}
function compare(x, y) { for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; }
function alerteFin(ctx, format) {
  var f = (ctx.catalogue || []).filter(function (c) { return c.id === format; })[0], fin = ctx.tournoi.fin_prevue;
  if (!fin || !f || !f.duree) return false;
  return Date.now() + f.duree * 60000 > +new Date(fin);
}
// Rotation collective : autant de rencontres que d'espaces libres, sans joueur ni espace en double
function tour(ctx, opts) {
  var virtuel = { tournoi: ctx.tournoi, participants: ctx.participants, espaces: ctx.espaces, catalogue: ctx.catalogue, rencontres: (ctx.rencontres || []).slice() }, out = [];
  for (var n = 0; n < 40; n++) {
    var p = proposer(virtuel, {}, opts);
    if (p.erreur) break;
    out.push(p);
    virtuel.rencontres.push({ a: p.a, b: p.b, espace_id: p.espace, config: p.config, statut: 'en_cours', debut: new Date(Date.now() + n).toISOString() });
  }
  return out;
}

// Vérification locale (même logique que la base) pour un retour immédiat avant l'envoi
function verifier(ctx, p) {
  var pa = participant(ctx, p.a), pb = participant(ctx, p.b), R = reglages(ctx.tournoi.reglages);
  if (!pa || !pb) return 'Choisis deux joueurs';
  if (pa.id === pb.id) return 'Choisis deux joueurs différents';
  var ec = ecart(pa.niveau, pb.niveau);
  if (ec > R.ecart_max) return 'Écart de ' + ec + ' niveaux : le maximum de ce tournoi est ' + R.ecart_max;
  var c = (ctx.catalogue || []).filter(function (x) { return x.id === p.config; })[0];
  if (!c) return 'Choisis une configuration de jeu';
  if (!pourNiveau(c, pa.niveau) || !pourNiveau(c, pb.niveau)) return c.nom + ' n\'est pas possible pour ' + pa.niveau + ' et ' + pb.niveau;
  if (!p.format) return 'Choisis un format de score';
  if (!p.espace) return 'Choisis un espace de jeu';
  var ha = p.ha || [], hb = p.hb || [];
  if (ec === 0) { if (ha.length > 1 || hb.length > 1) return 'À niveau égal : une contrainte au maximum par joueur'; }
  else if (ha.length + hb.length !== ec) return 'Écart de ' + ec + ' : il faut exactement ' + ec + ' bonus ou malus (actuellement ' + (ha.length + hb.length) + ')';
  return '';
}

// ----- Points (même règle que la base) -----
function points(bareme, regles, victoire) {
  bareme = bareme || {};
  var f = regles && regles.format ? regles.format : {}, i = victoire ? 0 : 1, x = bareme.formats && bareme.formats[f.id];
  if (x && x[i] != null && x[i] !== '') return +x[i];
  var v = victoire ? f.points_v : f.points_d;
  if (v != null) return +v;
  if (bareme.defaut && bareme.defaut[i] != null) return +bareme.defaut[i];
  return victoire ? 2 : 1;
}
// Points d'un joueur dans une rencontre terminée : égalité = défaite pour les deux, abandon = victoire à l'adversaire, sans résultat = 0
function pointsRencontre(bareme, r, cote) {
  if (r.statut !== 'terminee' || !r.issue || r.issue === 'sans') return null;
  if (r.issue === 'egalite') return { res: 'Égalité', pts: points(bareme, r.regles, false) };
  var v = r.vainqueur === cote;
  return { res: v ? 'Victoire' : 'Défaite', pts: points(bareme, r.regles, v) };
}
function classement(ctx, bareme) {
  var S = stats(ctx), L = (ctx.participants || []).map(function (p) { return { p: p, matchs: 0, v: 0, d: 0, e: 0, pts: 0 }; }), I = {};
  L.forEach(function (x) { I[x.p.id] = x; });
  (ctx.rencontres || []).forEach(function (r) {
    if (r.statut !== 'terminee') return;
    [[r.a, 1], [r.b, 2]].forEach(function (c) {
      var x = I[c[0]]; if (!x) return;
      x.matchs++;
      var o = pointsRencontre(bareme, r, c[1]); if (!o) return;
      x.pts += o.pts; if (o.res === 'Victoire') x.v++; else if (o.res === 'Défaite') x.d++; else x.e++;
    });
  });
  return L.sort(function (a, b) { return b.pts - a.pts || b.v - a.v || b.matchs - a.matchs || rang(a.p.niveau) - rang(b.p.niveau) || String(a.p.prenom).localeCompare(b.p.prenom, 'fr'); });
}

var M = { NIVEAUX: NIVEAUX, COULEURS: COULEURS, REPARTITIONS: REPARTITIONS, TYPES: TYPES, ACTIFS: ACTIFS, rang: rang, ecart: ecart, nomCourt: nomCourt, libelleEspace: libelleEspace, codeEspace: codeEspace,
  reglages: reglages, permission: permission, catalogue: catalogue, pourNiveau: pourNiveau, configsPossibles: configsPossibles, actives: actives, occupe: occupe, espaceLibre: espaceLibre, espacesLibres: espacesLibres,
  participant: participant, disponibles: disponibles, stats: stats, historiques: historiques, balleOk: balleOk, plusFaible: plusFaible, typeConfig: typeConfig, repartition: repartition, handicaps: handicaps, proposer: proposer, tour: tour, verifier: verifier, alerteFin: alerteFin,
  points: points, pointsRencontre: pointsRencontre, classement: classement, melange: melange };
if (typeof module !== 'undefined' && module.exports) module.exports = M; else G.DefiMoteur = M;
})(typeof window !== 'undefined' ? window : this);
