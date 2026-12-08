/* Panier et commandes de la Boutique, côté familles (go de Dorian, 08/12/2026).
   Tout est calculé et vérifié par la base (panier_lire, panier_article, panier_commander…) : prix, promos, stock, accord du parent.
   Articles, cartes CLOC'ARENA et tickets de tombola réservés se règlent en une seule fois. */
window.PANIER = function (o) {
  'use strict';
  var S = o.S, esc = o.esc, ic = o.ic, $ = o.$, toast = o.toast, F = { mode: 'en_ligne', sans: {}, verifie: {}, dem: {} };
  function eur(n) { n = +n; return (n % 1 ? n.toFixed(2).replace('.', ',') : String(n)) + ' €'; }
  function pl(n, t) { return n + ' ' + t + (n > 1 ? 's' : ''); }
  function tous(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function P() { return S.pan || {}; }
  function ouvert() { return !!(S.user && P().ouvert && !S.apercu); }
  function rpc(k, a) { return o.q(o.sb.rpc(k, a)).then(function (r) { S.pan = r; return r; }); }
  function msg(e) { var m = String((e && e.message) || ''); return m && m.length < 160 && !/fetch|network|JWT|function|column|permission|violates/i.test(m) ? m.charAt(0).toUpperCase() + m.slice(1) : 'Action impossible, réessaie'; }
  function charger() { S.pan = null; lu = Date.now(); return S.user ? rpc('panier_lire').catch(function () { S.pan = null; }) : Promise.resolve(); }
  function qCartes(x) { return (x.items || []).reduce(function (n, i) { return n + (+i.qte || 1); }, 0); }
  function nbDe(c) { return c ? (c.lignes || []).reduce(function (n, l) { return n + l.qte; }, 0) + (c.cartes || []).reduce(function (n, x) { return n + qCartes(x) + (x.affiche ? 1 : 0); }, 0) : 0; }
  // pastille rouge : ce qui attend d'être réglé, une ligne = 1 (5 tickets réservés ensemble = 1 ; demande de Dorian, 08/12, 11h09)
  function nb() {
    if (!ouvert()) return 0; var p = P(), c = p.panier;
    return (c && c.statut !== 'parent' ? (c.lignes || []).length + (c.cartes || []).length : 0) + (p.tickets || []).length + (p.demandes || []).length + (p.commandes || []).filter(function (x) { return x.statut === 'confirmee' && !x.paye; }).length;
  }
  function pastille() { var n = nb(); return '<span class="pan-nb" data-pan-nb' + (n ? '' : ' hidden') + ' aria-label="' + n + ' à régler dans ton panier">' + (n > 9 ? '9+' : n) + '</span>'; }
  var lu = 0;
  // remet la pastille à jour sans recharger la page (au plus toutes les 30 secondes, sauf juste après une action)
  function rafraichir(tout) {
    if (!S.user || !S.btq || S.apercu || (!tout && Date.now() - lu < 30000)) return Promise.resolve(); lu = Date.now();
    return rpc('panier_lire').then(majNb).catch(function () { });
  }
  function majNb() { tous('[data-pan-nb]').forEach(function (x) { x.outerHTML = pastille(); }); tous('[data-pan-acc]').forEach(function (x) { x.innerHTML = accueil(); }); }

  // bouton « Panier » des pages de la Boutique
  function bouton() { if (!ouvert()) return ''; var n = nb(); return '<a class="pan-b" href="#/panier" aria-label="Mon panier' + (n ? ', ' + n + ' à régler' : '') + '">' + ic('bag', 20) + '<span>Panier</span>' + pastille() + '</a>'; }
  // rappel dans le bloc Boutique de l'accueil
  function accueil() {
    if (!ouvert()) return ''; var p = P(), n = nbDe(p.panier), t = (p.tickets || []).length, d = (p.demandes || []).length, u = (p.commandes || []).filter(function (x) { return x.statut === 'confirmee' && !x.paye; }).length; if (!n && !t && !d && !u) return '';
    return '<a class="card pan-a" href="#/panier">' + ic('bag', 22) + '<span class="stack" style="flex:1"><b>' + (d ? esc(p.demandes[0].qui || 'Ton enfant') + ' te demande de valider son panier' : 'Mon panier') + '</b><span class="mut small">' + [n ? pl(n, 'article') : '', t ? pl(p.tickets.reduce(function (s, x) { return s + x.nb; }, 0), 'ticket') + ' de tombola à régler' : '', u ? pl(u, 'commande') + ' à payer' : ''].filter(Boolean).join(' · ') + '</span></span>' + ic('next', 20) + '</a>';
  }

  // ---------- ajout ----------
  function bandeau() { return P().test && ouvert() ? '<span class="btq-cache">' + ic('lock', 15) + 'Panier en test : seule la direction le voit</span>' : ''; }
  function ajoute(nom) {
    o.modale('<div class="stack" style="gap:12px"><b style="font-size:18px">Ajouté au panier</b><span class="small">' + esc(nom) + '</span><button class="btn" id="pn-voir">Voir mon panier</button><button class="btn line" id="pn-cont">Continuer</button></div>', function () {
      $('pn-voir').onclick = function () { o.fermerModale(); o.go('#/panier'); }; $('pn-cont').onclick = o.fermerModale;
    });
    tous('.pan-b').forEach(function (b) { b.outerHTML = bouton(); });
  }
  function ajouterArticle(id, choix, q, nom) { return rpc('panier_article', { p_article: id, p_variante: choix || null, p_quantite: q, p_ajouter: true }).then(function () { ajoute(nom); }).catch(function (e) { toast(msg(e)); throw e; }); }
  function ajouterCarte(pid, items, affiche, option, note, nom) { return rpc('panier_carte', { p_personne: pid, p_items: items, p_affiche: affiche || null, p_option: option || null, p_note: note || null }).then(function () { ajoute(nom); }).catch(function (e) { toast(msg(e)); throw e; }); }

  // ---------- page ----------
  function vignette(l) { return '<span class="btq-v mini">' + (/^https:\/\//.test(l.image || '') ? '<img src="' + esc(l.image) + '" alt="">' : ic('bag', 22)) + '</span>'; }
  function ligne(l, modif) {
    return '<div class="pan-l">' + vignette(l) + '<div class="stack" style="flex:1;min-width:0;gap:4px"><b>' + esc(l.nom) + '</b>' + (l.probleme ? '<span class="small" style="color:var(--ko);font-weight:600">' + esc(l.probleme) + '</span>' : '') +
      (l.promo ? '<span class="xs btq-promo">' + esc(l.promo) + (l.offertes ? ' : ' + l.offertes + ' offert' + (l.offertes > 1 ? 's' : '') : '') + '</span>' : '') +
      (modif ? '<span class="pan-q"><button type="button" data-pnq="' + l.id + '|-1" aria-label="Un de moins">−</button><b>' + l.qte + '</b><button type="button" data-pnq="' + l.id + '|1" aria-label="Un de plus"' + (l.qte >= l.max ? ' disabled' : '') + '>+</button><button type="button" class="ret" data-pnx="' + l.id + '">Retirer</button></span>' : '<span class="mut small">' + (l.qte > 1 ? l.qte + ' × ' + eur(l.pu) : '') + '</span>') + '</div><b class="pan-p">' + eur(l.montant) + '</b></div>';
  }
  function carte(x, modif) {
    var off = (x.prix || []).reduce(function (n, p) { return n + (+p.offertes || 0); }, 0);
    return '<div class="pan-l"><span class="btq-v mini nuit"><img src="boutique/carte-or.jpg" alt=""></span><div class="stack" style="flex:1;min-width:0;gap:4px"><b>Cartes de ' + esc(x.prenom) + '</b><span class="mut small">' + esc((x.items || []).map(function (i) { return (i.qte > 1 ? i.qte + ' × ' : '') + i.titre + (i.mot ? ' + mot du coach' : ''); }).concat(x.affiche ? ['affiche encadrée ' + x.affiche] : []).join(', ')) + '</span>' +
      (off ? '<span class="xs btq-promo">' + off + ' carte' + (off > 1 ? 's' : '') + ' offerte' + (off > 1 ? 's' : '') + '</span>' : '') +
      (modif ? '<span class="pan-q"><a class="ret" href="#/joueur/' + x.personne + '/cartes">Ajouter une carte</a><button type="button" class="ret" data-pnc="' + x.id + '">Retirer</button></span>' : '') + '</div><b class="pan-p">' + (x.complet === false ? 'Tarif bientôt' : eur(x.total)) + '</b></div>';
  }
  function contenu(c, modif) { return (c.lignes || []).filter(function (l) { return l.etat !== 'annulee'; }).map(function (l) { return ligne(l, modif); }).join('') + (c.cartes || []).filter(function (x) { return x.statut !== 'annulee'; }).map(function (x) { return carte(x, modif); }).join(''); }
  function tickets() { return (P().tickets || []).filter(function (t) { return !F.sans[t.id]; }); }
  function somme(l, k) { return Math.round(l.reduce(function (n, x) { return n + (+x[k] || 0); }, 0) * 100) / 100; }
  function total(a, b, fort) { return '<div class="pan-t' + (fort ? ' fort' : '') + '"><span>' + a + '</span><span>' + b + '</span></div>'; }
  var INFO = '<span class="pan-i"><b>À savoir :</b> la commande est préparée, et les cartes fabriquées, une fois le paiement fait.</span>';

  function demande(d) {
    var photo = (d.cartes || []).some(function (x) { return (x.items || []).some(function (i) { return i.photo; }); }), ko = (d.lignes || []).some(function (l) { return l.probleme; });
    return '<section class="card stack" style="gap:10px;border-color:var(--ac)"><b style="font-size:18px">' + esc(d.qui || 'Ton enfant') + ' te demande de valider son panier</b>' + contenu(d) + total('Total', eur(d.total), true) +
      (photo ? '<span class="small">En acceptant, tu autorises la photo choisie à être imprimée sur ses cartes.</span>' : '') + INFO +
      (d.en_cours ? '<span class="small"><b>Paiement en cours.</b> Si tu as fermé la page, reprends-le ici.</span>' : '') + (ko ? '<span class="small" style="color:var(--ko)">Un article n\'est plus disponible : refuse pour que ' + esc(d.qui || 'ton enfant') + ' corrige son panier.</span>' : '') +
      '<button class="btn" data-pndp="' + d.id + '"' + (ko || !(+d.total > 0) ? ' disabled' : '') + '>Accepter et payer en ligne</button><button class="btn line" data-pndc="' + d.id + '"' + (ko || d.en_cours ? ' disabled' : '') + '>Accepter, payer au club house</button><button class="btn ghost" data-pndr="' + d.id + '"' + (d.en_cours ? ' disabled' : '') + '>Refuser</button></section>';
  }
  function panier() {
    var p = P(), c = p.panier, n = nbDe(c), T = p.tickets || [];
    if (!n && !T.length) return '<section class="card empty stack" style="gap:12px;align-items:center">Ton panier est vide.' + (S.btq ? '<a class="btn" href="#/boutique">Voir la boutique</a>' : '') + '</section>';
    if (n && c.statut === 'parent') return '<section class="card stack" style="gap:10px"><b style="font-size:18px">Envoyé à tes parents</b><span class="small">Ils ont reçu une notification. Tu seras prévenu quand la commande sera prête.</span>' + contenu(c) + total('Total', eur(c.total), true) + '<button class="btn line" id="pn-mod">Modifier mon panier</button></section>';
    if (p.jeune && n && c.en_cours) return '<section class="card stack" style="gap:10px"><b style="font-size:18px">Tes parents sont en train de payer</b>' + contenu(c) + total('Total', eur(c.total), true) + '</section>';
    var club = F.mode === 'club' && n, tk = tickets(), tt = somme(tk, 'montant'), tot = (n ? +c.total : 0) + (club ? 0 : tt), ko = n && ((c.lignes || []).some(function (l) { return l.probleme; }) || (c.cartes || []).some(function (x) { return x.complet === false; }));
    var h = '<section class="card stack" style="gap:10px"><b style="font-size:18px">Mon panier</b>' + (n && c.en_cours ? '<span class="pan-i"><b>Paiement en cours.</b> Si tu as fermé la page HelloAsso, appuie sur « Payer » pour le reprendre. Pour modifier le panier, attends quelques minutes.</span>' : '') + (n ? contenu(c, !c.en_cours) : '') +
      T.map(function (t) {
        return '<label class="pan-l"><input type="checkbox" data-pnt="' + t.id + '"' + (F.sans[t.id] || club ? '' : ' checked') + (club ? ' disabled' : '') + ' aria-label="Régler ces tickets maintenant"><div class="stack" style="flex:1;min-width:0;gap:4px"><b>' + pl(t.nb, 'ticket') + ' de tombola</b><span class="mut small">' + esc(t.titre) + ' · réservé' + (t.nb > 1 ? 's' : '') + ' pour toi jusqu\'au ' + new Date(t.debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + '</span></div><b class="pan-p"' + (club ? ' style="opacity:.45"' : '') + '>' + eur(t.montant) + '</b></label>';
      }).join('') + total('Total', eur(tot), true) + '</section>';
    if (p.jeune) return h + '<section class="card stack" style="gap:10px">' + (p.parents ? '<span class="small">C\'est ton parent qui valide et qui paie. Il recevra une notification.</span><button class="btn" id="pn-dem"' + (ko ? ' disabled' : '') + '>Demander à mes parents</button>' : '<span class="small">Aucun compte parent n\'est relié au tien. Demande à tes parents de créer leur compte, ou passe au club house.</span>') + '</section>';
    return h + '<section class="card stack" style="gap:8px"><b>Tu paies comment ?</b><label class="check"><input type="radio" name="pn-m" value="en_ligne"' + (club ? '' : ' checked') + '><span class="small"><b>En ligne, maintenant</b><span class="mut xs" style="display:block">Tout en une fois, page sécurisée HelloAsso</span></span></label>' +
      (n ? '<label class="check"><input type="radio" name="pn-m" value="club"' + (club ? ' checked' : '') + (c.en_cours ? ' disabled' : '') + '><span class="small"><b>Au club house</b><span class="mut xs" style="display:block">Les articles sont mis de côté pour toi' + (T.length ? '. Les tickets restent réservés, à régler au club ou le jour de la fête' : '') + '</span></span></label>' + INFO : '') +
      (ko ? '<span class="small" style="color:var(--ko)">Corrige d\'abord les articles signalés.</span>' : '') + '<button class="btn" id="pn-ok"' + (ko || (!club && !(tot > 0) && !n) ? ' disabled' : '') + '>' + (club || !(tot > 0) ? 'Commander' + (tot > 0 ? ', je paie au club (' + eur(tot) + ')' : '') : 'Payer ' + eur(tot)) + '</button>' + (p.retrait ? '<span class="mut xs">' + esc(p.retrait) + '</span>' : '') + '</section>';
  }
  var ETAT = { a_preparer: 'en préparation', prete: 'prêt, à récupérer', remise: 'récupéré', annulee: 'annulé' }, ETATC = { nouvelle: 'en préparation', imprimee: 'prêtes, à récupérer', remise: 'récupérées', annulee: 'annulées' };
  function commande(c) {
    var tk = c.tickets || [], lib = c.statut === 'annulee' ? 'Annulée' : c.paye ? 'Payée' : 'À payer au club house', fort = function (t, x) { return /prêt/.test(x) ? '<b style="color:var(--ok)">' + x + '</b>' : '<span class="mut">' + (c.paye || c.statut === 'annulee' ? x : 'en attente du paiement') + '</span>'; };
    return '<section class="card stack" style="gap:8px"><div class="pan-t"><b>Commande n° ' + c.numero + (c.qui ? ' · ' + esc(c.qui) : '') + '</b><span class="badge" style="' + (c.statut === 'annulee' ? '' : c.paye ? 'background:#1f9d55;color:#fff' : 'background:var(--ac);color:#fff') + '">' + lib + '</span></div><span class="mut small">' + new Date(c.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ' · ' + eur(+c.total + somme(tk, 'montant')) + '</span>' +
      (c.lignes || []).map(function (l) { return '<div class="pan-t small"><span>' + (l.qte > 1 ? l.qte + ' × ' : '') + esc(l.nom) + '</span>' + fort(l, ETAT[l.etat] || '') + '</div>'; }).join('') +
      (c.cartes || []).map(function (x) { return '<div class="pan-t small"><span>' + pl(qCartes(x), 'carte') + ' de ' + esc(x.prenom) + (x.affiche ? ' + affiche ' + x.affiche : '') + '</span>' + fort(x, ETATC[x.statut] || '') + '</div>'; }).join('') +
      (c.paye ? tk.map(function (t) { return '<div class="pan-t small"><span>' + pl(t.nb, 'ticket') + ' de tombola</span><span class="mut">payé' + (t.nb > 1 ? 's' : '') + '</span></div>'; }).join('') : '') +
      (+c.a_rembourser > 0 ? '<span class="small">Remboursement prévu par le club : <b>' + eur(c.a_rembourser) + '</b></span>' : '') +
      (c.statut === 'confirmee' && !c.paye && !P().jeune ? '<button class="btn" data-pncp="' + c.id + '">Payer en ligne (' + eur(c.total) + ')</button><button class="btn ghost" data-pnca="' + c.id + '"' + (c.en_cours ? ' disabled' : '') + '>Annuler la commande</button>' : '') + '</section>';
  }
  function corps() {
    var p = P(), L = p.commandes || [], enc = L.filter(function (c) { return c.statut === 'confirmee' && (!c.paye || (c.lignes || []).some(function (l) { return l.etat === 'a_preparer' || l.etat === 'prete'; }) || (c.cartes || []).some(function (x) { return x.statut === 'nouvelle' || x.statut === 'imprimee'; })); }), fin = L.filter(function (c) { return enc.indexOf(c) < 0; });
    return bandeau() + (p.demandes || []).map(demande).join('') + (p.ouvert ? panier() : L.length ? '' : '<section class="card empty">La boutique n\'est pas encore ouverte.</section>') +
      (enc.length ? '<div class="eyebrow">Mes commandes en cours</div>' + enc.map(commande).join('') : '') + (fin.length ? '<details><summary class="small" style="cursor:pointer;min-height:44px;display:flex;align-items:center">Anciennes commandes (' + fin.length + ')</summary><div class="stack" style="gap:12px">' + fin.map(commande).join('') + '</div></details>' : '');
  }
  function maj() { var z = $('pan-z'); if (!z) return; z.innerHTML = S.pan ? corps() : '<section class="card empty">Panier indisponible. Vérifie ta connexion.</section>'; if (S.pan) lier(); }
  function page() {
    setTimeout(function () { if (!S.user || S.apercu) return; charger().then(maj); });
    return '<div class="pagehead">' + o.backLink(S.btq ? '#/boutique' : '#/accueil', S.btq ? 'Boutique' : 'Accueil') + '<h1>Mon panier</h1></div><main><div id="pan-z" class="stack" style="gap:14px"><section class="card' + (S.user && !S.apercu ? '"><div class="skel"></div>' : ' empty">' + (S.user ? 'Aperçu : le panier de la famille n\'est pas affiché.' : 'Connecte-toi pour voir ton panier.')) + '</section></div></main>';
  }
  function faire(b, k, a, ok) { b.disabled = true; return rpc(k, a).then(function () { if (ok) toast(ok); maj(); }).catch(function (e) { toast(msg(e)); charger().then(maj); }); }
  function payer(total, quoi) { o.payer(total, quoi, function () { charger().then(maj); }); }
  function lier() {
    var p = P(), c = p.panier, L = c ? c.lignes || [] : [], l1 = function (id) { return L.filter(function (l) { return l.id === id; })[0]; }, trouve = function (l, id) { return (l || []).filter(function (x) { return x.id === id; })[0]; };
    var art = function (b, l, q) { tous('[data-pnq],[data-pnx],#pn-ok').forEach(function (x) { x.disabled = true; }); faire(b, 'panier_article', { p_article: l.article, p_variante: l.variante, p_quantite: q, p_ajouter: false }); };
    tous('[data-pnq]').forEach(function (b) { b.onclick = function () { var x = b.dataset.pnq.split('|'), l = l1(x[0]); art(b, l, l.qte + +x[1]); }; });
    tous('[data-pnx]').forEach(function (b) { b.onclick = function () { art(b, l1(b.dataset.pnx), 0); }; });
    tous('[data-pnc]').forEach(function (b) { b.onclick = function () { if (confirm('Retirer ces cartes du panier ?')) faire(b, 'panier_carte_retirer', { p_id: b.dataset.pnc }); }; });
    tous('[data-pnt]').forEach(function (b) { b.onchange = function () { if (b.checked) delete F.sans[b.dataset.pnt]; else F.sans[b.dataset.pnt] = 1; maj(); }; });
    tous('input[name=pn-m]').forEach(function (b) { b.onchange = function () { F.mode = b.value; maj(); }; });
    if ($('pn-mod')) $('pn-mod').onclick = function () { var l = L[0]; if (l) faire(this, 'panier_article', { p_article: l.article, p_variante: l.variante, p_quantite: l.qte, p_ajouter: false }, 'Tu peux modifier ton panier'); else faire(this, 'panier_carte_retirer', { p_id: '00000000-0000-0000-0000-000000000000' }, 'Tu peux modifier ton panier'); };
    if ($('pn-dem')) $('pn-dem').onclick = function () { faire(this, 'panier_demander', {}, 'Demande envoyée à tes parents'); };
    if ($('pn-ok')) $('pn-ok').onclick = function () {
      var n = nbDe(c), tk = tickets(), t = n ? +c.total : 0, tt = somme(tk, 'montant');
      if ((F.mode === 'club' && n) || !(t + tt > 0)) { if (confirm('Passer la commande' + (t > 0 ? ' (' + eur(t) + ' à régler au club house)' : '') + ' ?')) faire(this, 'panier_commander', { p_commande: c.id, p_total: t }, t > 0 ? 'Commande passée : règle-la au club house' : 'Commande passée'); return; }
      payer(t + tt, { panier: c ? c.id : 'tickets', total: t, tickets: tk.map(function (x) { return x.id; }) });
    };
    tous('[data-pndp]').forEach(function (b) { b.onclick = function () { var d = trouve(p.demandes, b.dataset.pndp); payer(d.total, { panier: d.id, total: +d.total, tickets: [] }); }; });
    tous('[data-pndc]').forEach(function (b) { b.onclick = function () { var d = trouve(p.demandes, b.dataset.pndc); if (confirm('Accepter ce panier (' + eur(d.total) + ') et le régler au club house ?')) faire(b, 'panier_commander', { p_commande: d.id, p_total: +d.total }, 'Commande passée : règle-la au club house'); }; });
    tous('[data-pndr]').forEach(function (b) { b.onclick = function () { if (confirm('Refuser ce panier ? Il pourra le modifier et te redemander.')) faire(b, 'panier_refuser', { p_commande: b.dataset.pndr }, 'Panier refusé'); }; });
    tous('[data-pncp]').forEach(function (b) { b.onclick = function () { var d = trouve(p.commandes, b.dataset.pncp); payer(d.total, { panier: d.id, total: +d.total, tickets: [] }); }; });
    tous('[data-pnca]').forEach(function (b) { b.onclick = function () { if (confirm('Annuler cette commande ?')) faire(b, 'commande_annuler', { p_commande: b.dataset.pnca }, 'Commande annulée'); }; });
    // paiement lancé mais pas encore confirmé : on revérifie une fois
    [c].concat(p.demandes || [], p.commandes || []).filter(function (x) { return x && x.a_verifier && x.statut !== 'annulee' && !F.verifie[x.id]; }).forEach(function (x) {
      F.verifie[x.id] = 1;
      o.sb.functions.invoke('helloasso', { body: { action: 'verifier', panier: x.id } }).then(function (r) { if (r.data && r.data.paye) { toast('Paiement reçu, merci !'); charger().then(maj); } }).catch(function () { });
    });
  }
  return { page: page, charger: charger, ouvert: ouvert, bouton: bouton, accueil: accueil, pastille: pastille, rafraichir: rafraichir, ajouterArticle: ajouterArticle, ajouterCarte: ajouterCarte };
};
