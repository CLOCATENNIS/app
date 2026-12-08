/* Boutique du club, côté familles (vitrine, catalogue et fiches ; panier et commandes : panier.js).
   Tout le contenu vient de la base (boutique_catalogue) et se règle dans Gestion › Boutique et ardoise.
   Tant que la boutique est fermée, la base ne répond qu'à la direction. */
window.BTQ = function (o) {
  'use strict';
  var S = o.S, esc = o.esc, ic = o.ic, $ = o.$, F = { rayon: '', q: '', choix: {}, n: {} }, Pan = o.panier;
  var VISUELS = { carte: 'boutique/carte-or.jpg', affiche_a4: 'boutique/cadre-mag.jpg', affiche_a3: 'boutique/cadre-mag.jpg' }; // visuels par défaut (joueurs fictifs)
  var ICONES = { trophy: 1, bag: 1, racket: 1, people: 1, cal: 1, club: 1, check: 1, user: 1 };
  function cat() { var c = S.btq; return c && Array.isArray(c.articles) && (c.ouverte || !S.apercu) ? c : null; } // « Aperçu famille » : exactement comme une famille
  function eur(n) { n = +n; return (n % 1 ? n.toFixed(2).replace('.', ',') : String(n)) + ' €'; }
  function img(u) { return /^https:\/\//.test(u || '') ? u : ''; }
  function photos(a) { var l = (a.images || []).map(img).filter(Boolean); return l.length ? l : VISUELS[a.code] ? [VISUELS[a.code]] : []; }
  function lien(u) { u = o.lienSur(u); return u || '#/boutique'; }
  function cibleA(u) { return /^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''; }
  function adresse(a) { return a.type === 'passerelle' ? lien(a.lien) : '#/boutique/article/' + a.id; }
  function art(id) { var c = cat(); return c && c.articles.filter(function (a) { return a.id === id; })[0]; }
  function prix(a) {
    if (a.type === 'passerelle') return '';
    var p = (a.choix || []).length ? a.choix.map(function (x) { return +x.prix; }) : [+a.prix], mn = Math.min.apply(null, p);
    return (Math.max.apply(null, p) > mn ? '<span class="xs" style="font-family:var(--font)">dès </span>' : '') + (mn > 0 ? eur(mn) : 'Offert');
  }
  function etat(e) {
    e = e || {};
    return { stock: 'En stock', commande: 'Sur commande', precommande: 'Précommande', epuise: 'Épuisé', libre: '' }[e.e] || (e.e === 'peu' ? (e.n === 1 ? 'Dernière pièce' : 'Plus que ' + e.n) : '');
  }
  function visuel(a, cls) {
    var p = photos(a)[0], def = p && VISUELS[a.code] === p;
    return '<span class="btq-v ' + (cls || '') + (def ? ' nuit' : '') + '">' + (p ? '<img src="' + esc(p) + '" alt="" loading="lazy">' : ic('bag', 30)) + '</span>';
  }
  function carte(a, cls) {
    var info = a.promo || (a.etat && a.etat.e === 'epuise' ? 'Épuisé' : (a.choix || []).length > 1 ? a.choix.map(function (x) { return x.nom; }).join(', ') : etat(a.etat)), u = adresse(a);
    return '<a class="btq-c ' + (cls || '') + (a.etat && a.etat.e === 'epuise' ? ' fini' : '') + '" href="' + esc(u) + '"' + cibleA(u) + '>' + visuel(a) + '<span class="btq-t"><b>' + esc(a.nom) + '</b>' + (prix(a) ? '<span class="disp btq-p">' + prix(a) + '</span>' : '') + (info ? '<span class="xs ' + (a.promo ? 'btq-promo' : 'mut') + '">' + esc(info) + '</span>' : '') + '</span></a>';
  }
  function ligne(a) {
    var u = adresse(a);
    return '<a class="btq-l" href="' + esc(u) + '"' + cibleA(u) + '>' + visuel(a, 'mini') + '<b>' + esc(a.nom) + '</b><span class="disp btq-p">' + prix(a) + '</span></a>';
  }
  function passerelle(a) {
    var u = adresse(a);
    return '<a class="card btq-pass" href="' + esc(u) + '"' + cibleA(u) + '><span style="color:var(--ac);display:flex">' + ic(/cordage/.test(a.lien || '') ? 'racket' : 'bag', 26) + '</span><span class="stack" style="flex:1"><b>' + esc(a.nom) + '</b>' + (a.description ? '<span class="mut small">' + esc(a.description) + '</span>' : '') + '</span>' + ic('next', 20) + '</a>';
  }
  function banniere(b) {
    var u = lien(b.lien), im = img(b.image);
    return '<a class="btq-b" href="' + esc(u) + '"' + cibleA(u) + '>' + (im ? '<img class="plein" src="' + esc(im) + '" alt="">' : '<img class="c1" src="boutique/carte-argent.jpg" alt=""><img class="c2" src="boutique/carte-or.jpg" alt="">') +
      '<span class="btq-bt"><span class="stack"><span class="disp" style="font-size:28px;line-height:1">' + esc(b.titre) + '</span>' + (b.texte ? '<span class="small" style="color:#dbe5ed">' + esc(b.texte) + '</span>' : '') + '</span>' + (b.bouton ? '<span class="btq-go">' + esc(b.bouton) + '</span>' : '') + '</span></a>';
  }
  function choisis(ids) { return (Array.isArray(ids) ? ids : []).map(art).filter(Boolean); }
  function bandeau() { return cat() && !cat().ouverte ? '<span class="btq-cache">' + ic('lock', 15) + 'Boutique cachée : seule la direction la voit</span>' : ''; }

  // ---------- bloc de l'accueil : 3 formats ----------
  function accueil() {
    var c = cat(); if (!c) return '';
    var A = c.accueil || {}, l = choisis(A.articles), h = '';
    if (A.format === 'masque') return '';
    if (A.format === 'produits') {
      if (!l.length) return '';
      h = '<div class="btq-h"><span class="eyebrow">' + esc(A.titre || 'Boutique du club') + '</span><a class="small" href="#/boutique">Tout voir</a></div><div class="btq-def">' + l.map(function (a) { return carte(a, 'fixe'); }).join('') + '</div>';
    } else {
      h = banniere(A);
      if (A.format === 'dynamique') {
        var r = (A.rayons || []).map(function (id) { return c.rayons.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean).slice(0, 6);
        h += (r.length ? '<div class="btq-r">' + r.map(function (x) { return '<a href="#/boutique/rayon/' + x.id + '">' + ic(ICONES[x.icone] ? x.icone : 'bag', 20) + '<span>' + esc(x.nom) + '</span></a>'; }).join('') + '</div>' : '') + (l.length ? '<div class="card tight">' + l.map(ligne).join('') + '</div>' : '');
      }
    }
    if (Pan) setTimeout(function () { Pan.rafraichir(); });
    return '<section class="btq-acc">' + bandeau() + '<div class="btq-w">' + h + (Pan ? Pan.pastille() : '') + '</div><div data-pan-acc>' + (Pan ? Pan.accueil() : '') + '</div></section>';
  }

  // ---------- page Boutique ----------
  function dansRayon(a, r) {
    if (!r) return true;
    var ids = [r]; cat().rayons.forEach(function (x) { if (x.parent === r) ids.push(x.id); });
    return (a.rayons || []).some(function (x) { return ids.indexOf(x) >= 0; });
  }
  function sansAccent(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function grille() {
    var mots = sansAccent(F.q).split(/\s+/).filter(Boolean);
    var l = cat().articles.filter(function (a) { var t = sansAccent([a.nom, a.description].concat((a.choix || []).map(function (x) { return x.nom; })).join(' ')); return dansRayon(a, F.rayon) && mots.every(function (m) { return t.indexOf(m) >= 0; }); });
    var pass = l.filter(function (a) { return a.type === 'passerelle'; }), prod = l.filter(function (a) { return a.type !== 'passerelle'; });
    return (prod.length ? '<div class="btq-g">' + prod.map(function (a) { return carte(a); }).join('') + '</div>' : '') + pass.map(passerelle).join('') + (l.length ? '' : '<section class="card empty">Aucun article ne correspond.</section>');
  }
  function sections() {
    if (F.rayon || F.q) return '';
    return ((cat().page || {}).sections || []).filter(function (s) { return s && s.visible !== false; }).map(function (s) {
      if (s.type === 'banniere') return banniere(s);
      if (s.type === 'texte') return '<section class="card stack">' + (s.titre ? '<b>' + esc(s.titre) + '</b>' : '') + (s.texte ? '<span class="small" style="white-space:pre-line">' + esc(s.texte) + '</span>' : '') + '</section>';
      var l = choisis(s.articles); return l.length ? '<section><div class="btq-h"><span class="eyebrow">' + esc(s.titre) + '</span></div><div class="btq-def">' + l.map(function (a) { return carte(a, 'fixe'); }).join('') + '</div></section>' : '';
    }).join('');
  }
  function chips() {
    var c = cat(), actuel = c.rayons.filter(function (r) { return r.id === F.rayon; })[0], haut = actuel && actuel.parent ? actuel.parent : F.rayon;
    var chip = function (id, nom, on) { return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-btqr="' + id + '" aria-pressed="' + !!on + '">' + esc(nom) + '</button>'; };
    var sous = haut ? c.rayons.filter(function (r) { return r.parent === haut; }) : [];
    return '<div class="chips btq-chips">' + chip('', 'Tout', !F.rayon) + c.rayons.filter(function (r) { return !r.parent || !c.rayons.some(function (x) { return x.id === r.parent; }); }).map(function (r) { return chip(r.id, r.nom, r.id === haut); }).join('') + '</div>' +
      (sous.length ? '<div class="chips btq-chips">' + sous.map(function (r) { return chip(r.id, r.nom, r.id === F.rayon); }).join('') + '</div>' : '');
  }
  function page(sous, id) {
    var c = cat();
    if (!c) return '<div class="pagehead">' + o.backLink('#/accueil', 'Accueil') + '<h1>Boutique</h1></div><main><section class="card empty">La boutique n\'est pas encore ouverte.</section></main>';
    if (sous === 'article') return fiche(id);
    F.rayon = sous === 'rayon' && c.rayons.some(function (r) { return r.id === id; }) ? id : ''; F.q = '';
    setTimeout(lier); if (Pan) setTimeout(function () { Pan.rafraichir(); });
    return '<div class="pagehead">' + o.backLink('#/accueil', 'Accueil') + '<div class="btq-ti" style="align-items:center"><h1>' + esc((c.page || {}).titre || 'Boutique') + '</h1>' + (Pan ? Pan.bouton() : '') + '</div></div><main>' + bandeau() +
      '<label class="btq-s">' + ic('loupe', 20) + '<input type="search" id="btq-q" aria-label="Rechercher un article" placeholder="Rechercher un article" autocomplete="off"></label>' +
      '<div id="btq-ch" class="stack" style="gap:8px">' + chips() + '</div><div id="btq-se">' + sections() + '</div><div id="btq-gr">' + grille() + '</div></main>';
  }
  function maj(tout) {
    if (!$('btq-gr')) return;
    if (tout) $('btq-ch').innerHTML = chips();
    $('btq-se').innerHTML = sections(); $('btq-gr').innerHTML = grille(); lierChips();
  }
  function lierChips() { Array.prototype.forEach.call(document.querySelectorAll('[data-btqr]'), function (b) { b.onclick = function () { F.rayon = b.dataset.btqr; maj(true); try { history.replaceState(null, '', F.rayon ? '#/boutique/rayon/' + F.rayon : '#/boutique'); } catch (e) { } }; }); }
  function lier() { if ($('btq-q')) $('btq-q').oninput = function () { F.q = this.value; maj(); }; lierChips(); }

  // ---------- fiche d'un article ----------
  function fiche(id) {
    var a = art(id), c = cat();
    if (!a) return '<div class="pagehead">' + o.backLink('#/boutique', 'Boutique') + '<h1>Article</h1></div><main><section class="card empty">Cet article n\'est plus dans la boutique.</section></main>';
    var P = c.page || {}, ph = photos(a), ch = a.choix || [];
    if (ch.length && !ch.some(function (x) { return x.id === F.choix[a.id]; })) F.choix[a.id] = (ch.filter(function (x) { return x.etat.e !== 'epuise'; })[0] || ch[0]).id;
    setTimeout(function () { lierFiche(a); });
    var joueurs = (S.pers || []).filter(function (p) { return p.niveau_arena; }), u = lien(a.lien);
    var action = a.type === 'passerelle' ? '<a class="btn" href="' + esc(u) + '"' + cibleA(u) + '>' + esc(a.bouton || 'Continuer') + '</a>'
      : VISUELS[a.code] ? (joueurs.length ? joueurs.map(function (p) { return '<a class="btn" href="#/joueur/' + p.id + '/cartes">Personnaliser pour ' + esc(p.prenom) + '</a>'; }).join('') : '<span class="mut small">Réservé aux joueurs inscrits à CLOC\'ARENA Tweener.</span>')
      : Pan && Pan.ouvert() ? '<div class="pan-aj" id="btq-aj"><span class="pan-q"><button type="button" data-btqn="-1" aria-label="Un de moins">−</button><b id="btq-n">1</b><button type="button" data-btqn="1" aria-label="Un de plus">+</button></span><button class="btn" id="btq-add">Ajouter au panier</button></div>'
      : '<button class="btn" disabled>Commande en ligne bientôt disponible</button><span class="mut small">En attendant, tu peux l\'acheter au club house.</span>';
    return '<div class="pagehead" style="display:flex;justify-content:space-between;align-items:center;padding-right:76px">' + o.backLink('#/boutique', 'Boutique') + (Pan ? Pan.bouton() : '') + '</div><main class="btq-f">' + bandeau() +
      (ph.length ? '<div class="btq-ph' + (VISUELS[a.code] === ph[0] ? ' nuit' : '') + '">' + ph.map(function (x, i) { return '<img src="' + esc(x) + '" alt="' + esc(a.nom + (ph.length > 1 ? ', photo ' + (i + 1) : '')) + '">'; }).join('') + '</div>' + (ph.length > 1 ? '<span class="mut xs" style="text-align:center">Glisse pour voir les ' + ph.length + ' photos</span>' : '') : '<div class="btq-ph">' + ic('bag', 44) + '</div>') +
      '<div class="btq-ti"><h1 class="disp">' + esc(a.nom) + '</h1><span class="disp" id="btq-px"></span></div>' + (a.promo ? '<span class="btq-promo small">' + esc(a.promo) + '</span>' : '') +
      (ch.length ? '<div class="stack" style="gap:8px"><b class="small">' + esc(a.choix_nom || 'Choix') + '</b><div class="grid2">' + ch.map(function (x) { return '<button type="button" class="btq-o" data-btqc="' + x.id + '"><b>' + esc(x.nom) + '</b><span class="mut xs">' + esc(etat(x.etat)) + '</span></button>'; }).join('') + '</div></div>' : etat(a.etat) ? '<span class="small"><b>' + esc(etat(a.etat)) + '</b></span>' : '') +
      (a.description ? '<p class="small" style="margin:0;white-space:pre-line">' + esc(a.description) + '</p>' : '') +
      (a.type === 'passerelle' ? '' : '<div class="stack mut small">' + (P.retrait ? '<span>' + esc(P.retrait) + '</span>' : '') + (P.paiement ? '<span>' + esc(P.paiement) + '</span>' : '') + '</div>') + '<div class="stack" style="gap:8px">' + action + '</div></main>';
  }
  function lierFiche(a) {
    var px = $('btq-px'), L = document.querySelectorAll('[data-btqc]'); if (!px) return;
    var m = function () {
      var x = (a.choix || []).filter(function (y) { return y.id === F.choix[a.id]; })[0], n = x ? +x.prix : +a.prix;
      px.textContent = a.type === 'passerelle' ? '' : n > 0 ? eur(n) : 'Offert';
      Array.prototype.forEach.call(L, function (b) { var on = b.dataset.btqc === F.choix[a.id]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      var et = (x ? x.etat : a.etat) || {}, fini = et.e === 'epuise', mx = et.e === 'peu' ? et.n : 20, n1 = Math.max(1, Math.min(mx, F.n[a.id] || 1)); F.n[a.id] = n1;
      if ($('btq-add')) { $('btq-n').textContent = n1; $('btq-add').disabled = fini; $('btq-add').textContent = fini ? 'Épuisé' : 'Ajouter au panier'; }
    };
    Array.prototype.forEach.call(document.querySelectorAll('[data-btqn]'), function (b) { b.onclick = function () { F.n[a.id] = (F.n[a.id] || 1) + +b.dataset.btqn; m(); }; });
    if ($('btq-add')) $('btq-add').onclick = function () { var b = this, x = (a.choix || []).filter(function (y) { return y.id === F.choix[a.id]; })[0], n = F.n[a.id] || 1; b.disabled = true; Pan.ajouterArticle(a.id, x && x.id, n, (n > 1 ? n + ' × ' : '') + a.nom + (x ? ' · ' + x.nom : '')).then(function () { F.n[a.id] = 1; }, function () { }).then(m); };
    Array.prototype.forEach.call(L, function (b) { b.onclick = function () { F.choix[a.id] = b.dataset.btqc; m(); }; }); m();
  }
  // relit la boutique ; null = fermée ou compte non autorisé
  function charger() { S.btq = null; return S.user ? o.q(o.sb.rpc('boutique_catalogue')).then(function (c) { S.btq = c && c.articles ? c : null; return S.btq && Pan ? Pan.charger() : null; }).catch(function () { }) : Promise.resolve(); }
  return { accueil: accueil, page: page, charger: charger };
};
