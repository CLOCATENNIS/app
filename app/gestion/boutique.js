/* Gestion de la boutique : « Articles » (fiche complète : photos, prix, choix, stock, promo) et « Apparence » (accueil, page Boutique, catégories).
   Appelé par admin.js (Boutique et ardoise). Les droits sont vérifiés par la base (module « boutique » ; ouverture : direction). */
window.BTQG = function (zone, vue, o) {
  'use strict';
  var sb = o.sb, q = o.q, esc = o.esc, $ = o.$, all = o.all, toast = o.toast, panneau = o.panneau, fermer = o.fermer, euros = o.euros;
  var R = null, ART = [], RAY = [], AR = [], VAR = [], PRO = [], OPT = [];
  var ICONES = [['bag', 'Sac'], ['trophy', 'Trophée'], ['racket', 'Raquette'], ['people', 'Personnes'], ['cal', 'Calendrier'], ['club', 'Club'], ['check', 'Coche'], ['user', 'Personne']];
  var STOCKS = [['reel', 'Stock compté'], ['illimite', 'Illimité (service)'], ['fabrication', 'Fabriqué à la demande'], ['fournisseur', 'Commandé au fournisseur'], ['precommande', 'Précommande']];
  var num = function (x) { x = String(x == null ? '' : x).trim().replace(',', '.'); return x === '' || isNaN(+x) ? null : +x; };
  var val = function (n) { return n == null ? '' : String(+n).replace('.', ','); };
  var art = function (id) { return ART.filter(function (a) { return a.id === id; })[0]; };
  var ko = function (e) { toast(e && /direction|choix/.test(e.message || '') ? e.message : 'Enregistrement impossible'); };
  var opt = function (l, v) { return l.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === v ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); };
  var bouger = function (l, i, d) { var j = i + d; if (j < 0 || j >= l.length) return false; var t = l[i]; l[i] = l[j]; l[j] = t; return true; };
  var fleches = function (k, i, n) { return '<button type="button" class="btn sm ghost" data-' + k + '="' + i + '|-1"' + (i ? '' : ' disabled') + ' aria-label="Monter">↑</button><button type="button" class="btn sm ghost" data-' + k + '="' + i + '|1"' + (i < n - 1 ? '' : ' disabled') + ' aria-label="Descendre">↓</button>'; };
  // photo réduite (1600 px), fond blanc si elle est détourée
  var envoyer = function (f) {
    return new Promise(function (ok, non) {
      var i = new Image(), u = URL.createObjectURL(f);
      i.onload = function () { var r = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * r); c.height = Math.round(i.height * r); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(function (b) { b ? ok(b) : non(new Error('photo')); }, 'image/jpeg', 0.86); };
      i.onerror = function () { non(new Error('photo')); }; i.src = u;
    }).then(function (b) {
      var ch = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
      return sb.storage.from('boutique').upload(ch, b, { contentType: 'image/jpeg', cacheControl: '31536000' }).then(function (r) { if (r.error) throw r.error; return sb.storage.from('boutique').getPublicUrl(ch).data.publicUrl; });
    });
  };
  var effacer = function (l) { l = l.map(function (u) { var m = String(u || '').match(/\/object\/public\/boutique\/([^?]+)/); return m && decodeURIComponent(m[1]); }).filter(Boolean); if (l.length) sb.storage.from('boutique').remove(l); };
  var liens = function () {
    return [['#/boutique', 'Toute la boutique']].concat(RAY.map(function (r) { return ['#/boutique/rayon/' + r.id, 'Catégorie : ' + r.nom]; }), ART.filter(function (a) { return a.en_boutique && a.actif; }).map(function (a) { return ['#/boutique/article/' + a.id, 'Article : ' + a.nom]; }), [['#/cordage', 'Cordage'], ['#/inscriptions', 'Inscriptions'], ['#/club/evenements', 'Événements du club'], ['#/arena', 'CLOC\'ARENA']]);
  };
  var champLien = function (cle, v) {
    var l = liens(), connu = !v || l.some(function (x) { return x[0] === v; });
    return '<label class="l">Ouvre<select class="f" data-lsel="' + cle + '">' + opt(l.concat([['autre', 'Autre adresse…']]), connu ? v || '#/boutique' : 'autre') + '</select></label><input class="f" data-ltxt="' + cle + '" value="' + esc(connu ? '' : v) + '" placeholder="https://…" aria-label="Autre adresse"' + (connu ? ' style="display:none"' : '') + '>';
  };
  var lireLien = function (cle) { var s = document.querySelector('[data-lsel="' + cle + '"]').value; return s === 'autre' ? document.querySelector('[data-ltxt="' + cle + '"]').value.trim() || '#/boutique' : s; };
  var lierLiens = function () { all('[data-lsel]').forEach(function (s) { s.onchange = function () { document.querySelector('[data-ltxt="' + s.dataset.lsel + '"]').style.display = s.value === 'autre' ? '' : 'none'; }; }); };
  // liste d'articles mis en avant, dans l'ordre
  var listeArt = function (cle, ids) {
    var l = ids.filter(art);
    return '<div class="stack" style="gap:4px">' + (l.map(function (id, i) { return '<div class="it" style="display:flex;gap:6px;align-items:center"><span class="small" style="flex:1">' + esc(art(id).nom) + (art(id).en_boutique && art(id).actif ? '' : ' <span class="badge">masqué</span>') + '</span>' + fleches('la-' + cle, i, l.length) + '<button type="button" class="btn sm ghost" data-lx-' + cle + '="' + i + '" aria-label="Retirer">×</button></div>'; }).join('') || '<span class="mut small">Aucun article choisi.</span>') +
      '<select class="f" data-lp-' + cle + '="1" aria-label="Ajouter un article"><option value="">+ Ajouter un article</option>' + ART.filter(function (a) { return a.actif && a.en_boutique && l.indexOf(a.id) < 0; }).map(function (a) { return '<option value="' + a.id + '">' + esc(a.nom) + '</option>'; }).join('') + '</select></div>';
  };
  var lierArt = function (cle, obj, fini) {
    obj.articles = (obj.articles || []).filter(art);
    all('[data-la-' + cle + ']').forEach(function (b) { b.onclick = function () { var x = b.getAttribute('data-la-' + cle).split('|'); bouger(obj.articles, +x[0], +x[1]); fini(); }; });
    all('[data-lx-' + cle + ']').forEach(function (b) { b.onclick = function () { obj.articles.splice(+b.getAttribute('data-lx-' + cle), 1); fini(); }; });
    all('[data-lp-' + cle + ']').forEach(function (b) { b.onchange = function () { if (b.value) { obj.articles.push(b.value); fini(); } }; });
  };
  var champImage = function (cle, u) { return '<div class="l">Image (facultatif)<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px">' + (u ? '<img src="' + esc(u) + '" alt="" style="width:120px;height:60px;object-fit:cover;border-radius:8px">' : '<span class="mut small">Sans image : les cartes CLOC\'ARENA s\'affichent.</span>') + '<label class="btn sm line">' + (u ? 'Changer' : 'Choisir une image') + '<input type="file" accept="image/*" data-img="' + cle + '" hidden></label>' + (u ? '<button type="button" class="btn sm ghost" data-imgx="' + cle + '">Retirer</button>' : '') + '</div></div>'; };

  var charger = function () {
    return Promise.all([q(sb.from('boutique_reglages').select('*').maybeSingle()), q(sb.from('boutique_articles').select('*').order('ordre').order('nom')), q(sb.from('boutique_rayons').select('*').order('ordre').order('nom')), q(sb.from('boutique_article_rayons').select('*')), q(sb.from('boutique_variantes').select('*').order('ordre').order('libelle')), q(sb.from('boutique_promos').select('*').order('created_at', { ascending: false })), q(sb.from('boutique_options').select('*').order('ordre').order('libelle'))]).then(function (r) {
      R = r[0] || { ouverte: false }; ART = r[1] || []; RAY = r[2] || []; AR = r[3] || []; VAR = r[4] || []; PRO = r[5] || []; OPT = r[6] || [];
      R.accueil = R.accueil || {}; R.page = R.page || {}; R.page.sections = Array.isArray(R.page.sections) ? R.page.sections : [];
    });
  };

  // ---------- vitrine ----------
  var vitrine = function () {
    var A = R.accueil, P = R.page, dir = o.direction;
    A.rayons = (A.rayons || []).filter(function (id) { return RAY.some(function (r) { return r.id === id; }); });
    zone.innerHTML = '<div class="stack" style="gap:14px"><div class="card stack"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap"><span><b>' + (R.ouverte ? 'Boutique ouverte aux familles' : 'Boutique cachée') + '</b><br><span class="mut small">' + (R.ouverte ? 'Tous les adhérents connectés la voient dans l\'appli.' : 'Seule la direction la voit dans l\'appli, pour tout préparer tranquillement.') + '</span></span>' + (dir ? '<button class="btn ' + (R.ouverte ? 'ko' : 'ok') + '" id="bg-ouv">' + (R.ouverte ? 'Cacher la boutique' : 'Ouvrir aux familles') + '</button>' : '<span class="mut xs">Ouverture : direction</span>') + '</div><a class="btn line sm" style="align-self:flex-start" href="../#/boutique" target="_blank">Voir dans l\'appli</a></div>' +
      '<div class="card stack"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap"><span><b>' + (R.panier ? 'Commandes en ligne ouvertes' : 'Commandes en ligne en test') + '</b><br><span class="mut small">' + (R.panier ? (R.ouverte ? 'Les familles ont le panier et peuvent commander.' : 'Le panier s\'affichera quand la boutique sera ouverte.') : 'Toi seul vois le panier dans l\'appli. Les familles voient les articles, sans pouvoir commander (sauf les cartes, comme avant).') + '</span></span>' + (dir ? '<button class="btn ' + (R.panier ? 'ko' : 'ok') + '" id="bg-pan">' + (R.panier ? 'Fermer les commandes' : 'Ouvrir les commandes') + '</button>' : '<span class="mut xs">Ouverture : direction</span>') + '</div><a class="btn line sm" style="align-self:flex-start" href="../#/panier" target="_blank">Voir mon panier</a></div>' +
      '<div class="card stack"><b>Sur l\'accueil de l\'appli</b><span class="mut xs">Le bloc s\'affiche au-dessus de « Suivez le club ».</span><label class="l">Format<select class="f" id="bg-fo">' + opt([['banniere', 'Bannière simple'], ['produits', 'Quelques articles'], ['dynamique', 'Complet (bannière, catégories et articles)'], ['masque', 'Ne rien afficher sur l\'accueil']], A.format || 'banniere') + '</select></label>' +
      '<div class="row2"><label class="l">Titre<input class="f" id="bg-ti" maxlength="40" value="' + esc(A.titre) + '"></label><label class="l">Bouton<input class="f" id="bg-bo" maxlength="30" value="' + esc(A.bouton) + '"></label></div><label class="l">Texte<input class="f" id="bg-te" maxlength="90" value="' + esc(A.texte) + '"></label>' + champLien('acc', A.lien) + champImage('acc', A.image) +
      '<div class="l">Articles mis en avant (« Quelques articles » et « Complet »)' + listeArt('acc', A.articles || []) + '</div><div class="l">Catégories affichées (« Complet »)<div class="chips" style="margin-top:4px">' + RAY.map(function (r) { return '<label class="c"><input type="checkbox" data-ary="' + r.id + '"' + (A.rayons.indexOf(r.id) >= 0 ? ' checked' : '') + '>' + esc(r.nom) + '</label>'; }).join('') + '</div></div><button class="btn" data-enr="accueil">Enregistrer l\'accueil</button></div>' +
      '<div class="card stack"><b>Page Boutique</b><label class="l">Titre de la page<input class="f" id="bg-pt" maxlength="30" value="' + esc(P.titre) + '"></label><label class="l">Retrait (affiché sur chaque article)<input class="f" id="bg-pr" maxlength="200" value="' + esc(P.retrait) + '"></label><label class="l">Paiement (affiché sur chaque article)<input class="f" id="bg-pp" maxlength="200" value="' + esc(P.paiement) + '"></label><label class="l">Afficher « Plus que… » à partir de<input class="f" type="number" min="0" max="99" id="bg-ps" style="width:90px" value="' + esc(P.seuil == null ? 2 : P.seuil) + '"></label>' +
      '<b class="small">Sections en haut de la page</b>' + (P.sections.map(function (s, i) {
        var T = { banniere: 'Bannière', articles: 'Sélection d\'articles', texte: 'Message' }[s.type];
        return '<div style="border:1px solid var(--bd);border-radius:12px;padding:12px" class="stack"><div style="display:flex;gap:6px;align-items:center"><b class="small" style="flex:1">' + T + '</b><label class="c"><input type="checkbox" data-sv="' + i + '"' + (s.visible !== false ? ' checked' : '') + '>Visible</label>' + fleches('sm', i, P.sections.length) + '<button type="button" class="btn sm ko" data-sx="' + i + '">Supprimer</button></div><label class="l">Titre<input class="f" data-st="' + i + '" maxlength="60" value="' + esc(s.titre) + '"></label>' +
          (s.type === 'articles' ? listeArt('s' + i, s.articles || []) : '<label class="l">Texte<textarea class="f" rows="' + (s.type === 'texte' ? 4 : 2) + '" maxlength="' + (s.type === 'texte' ? 1000 : 90) + '" data-sc="' + i + '">' + esc(s.texte) + '</textarea></label>') + (s.type === 'banniere' ? '<label class="l">Bouton<input class="f" data-sb="' + i + '" maxlength="30" value="' + esc(s.bouton) + '"></label>' + champLien('s' + i, s.lien) + champImage('s' + i, s.image) : '') + '</div>';
      }).join('') || '<span class="mut small">Aucune section : la page commence directement par les articles.</span>') + '<div class="chips"><button type="button" class="btn sm line" data-sn="banniere">+ Bannière</button><button type="button" class="btn sm line" data-sn="articles">+ Sélection d\'articles</button><button type="button" class="btn sm line" data-sn="texte">+ Message</button></div><button class="btn" data-enr="page">Enregistrer la page</button></div>' +
      '<div class="card stack"><b>Catégories</b><span class="mut xs">Une catégorie peut être rangée dans une autre. Une collection regroupe des articles de plusieurs catégories, par exemple « Noël ».</span>' + RAY.map(function (r, i) {
        var enfants = RAY.some(function (x) { return x.parent_id === r.id; });
        return '<div style="border:1px solid var(--bd);border-radius:12px;padding:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input class="f" data-rn="' + r.id + '" maxlength="40" value="' + esc(r.nom) + '" aria-label="Nom de la catégorie" style="flex:1 1 150px"><select class="f" data-rg="' + r.id + '" aria-label="Genre" style="width:auto">' + opt([['categorie', 'Catégorie'], ['collection', 'Collection']], r.genre) + '</select><select class="f" data-rp="' + r.id + '" aria-label="Rangée dans" style="width:auto"' + (enfants ? ' disabled title="Cette catégorie en contient déjà d\'autres"' : '') + '><option value="">Principale</option>' + RAY.filter(function (x) { return x.id !== r.id && !x.parent_id; }).map(function (x) { return '<option value="' + x.id + '"' + (x.id === r.parent_id ? ' selected' : '') + '>Dans ' + esc(x.nom) + '</option>'; }).join('') + '</select><select class="f" data-ri="' + r.id + '" aria-label="Icône" style="width:auto">' + opt(ICONES, r.icone) + '</select><label class="c"><input type="checkbox" data-rv="' + r.id + '"' + (r.visible ? ' checked' : '') + '>Visible</label>' + fleches('rm', i, RAY.length) + '<button class="btn sm" data-rs="' + r.id + '">Enregistrer</button><button class="btn sm ko" data-rx="' + r.id + '">Supprimer</button></div>';
      }).join('') + '<div style="display:flex;gap:8px"><input class="f" id="bg-rn" maxlength="40" placeholder="Nouvelle catégorie, ex. Textile" style="flex:1"><button class="btn" id="bg-ra">Ajouter</button></div></div></div>';
    lierLiens();
    // garde ce qui est tapé quand on redessine (ajout, ordre…)
    var lire = function () {
      A.format = $('bg-fo').value; A.titre = $('bg-ti').value.trim(); A.bouton = $('bg-bo').value.trim(); A.texte = $('bg-te').value.trim(); A.lien = lireLien('acc');
      A.rayons = RAY.map(function (r) { return r.id; }).filter(function (id) { var x = document.querySelector('[data-ary="' + id + '"]'); return x && x.checked; });
      P.titre = $('bg-pt').value.trim() || 'Boutique'; P.retrait = $('bg-pr').value.trim(); P.paiement = $('bg-pp').value.trim(); P.seuil = Math.max(0, parseInt($('bg-ps').value, 10) || 0);
      P.sections.forEach(function (s, i) { var g = function (k) { var x = document.querySelector('[data-' + k + '="' + i + '"]'); return x ? x.value.trim() : ''; }; s.titre = g('st'); s.visible = document.querySelector('[data-sv="' + i + '"]').checked; if (s.type !== 'articles') s.texte = g('sc'); if (s.type === 'banniere') { s.bouton = g('sb'); s.lien = lireLien('s' + i); } });
    };
    var redessiner = function () { var y = window.scrollY; lire(); vitrine(); window.scrollTo(0, y); };
    var cible = function (c) { return c === 'acc' ? A : P.sections[+c.slice(1)]; };
    lierArt('acc', A, redessiner); P.sections.forEach(function (s, i) { if (s.type === 'articles') lierArt('s' + i, s, redessiner); });
    all('[data-img]').forEach(function (x) { x.onchange = function () { if (!x.files[0]) return; toast('Envoi de l\'image…'); envoyer(x.files[0]).then(function (u) { cible(x.dataset.img).image = u; redessiner(); toast('Image prête : pense à enregistrer'); }).catch(function () { toast('Image impossible à envoyer (JPG ou PNG)'); }); }; });
    all('[data-imgx]').forEach(function (x) { x.onclick = function () { cible(x.dataset.imgx).image = null; redessiner(); }; });
    all('[data-sm]').forEach(function (b) { b.onclick = function () { lire(); var x = b.dataset.sm.split('|'); bouger(P.sections, +x[0], +x[1]); vitrine(); }; });
    all('[data-sx]').forEach(function (b) { b.onclick = function () { if (!confirm('Supprimer cette section ?')) return; lire(); P.sections.splice(+b.dataset.sx, 1); vitrine(); }; });
    all('[data-sn]').forEach(function (b) { b.onclick = function () { lire(); P.sections.push({ type: b.dataset.sn, titre: '', texte: '', visible: true, articles: [] }); vitrine(); }; });
    all('[data-enr]').forEach(function (b) { b.onclick = function () {
      lire(); var k = b.dataset.enr, m = {}; m[k] = R[k];
      if (k === 'accueil' && !A.titre) return toast('Écris un titre');
      b.disabled = true; q(sb.from('boutique_reglages').update(m).eq('id', true).select('id')).then(function (l) { if (!l || !l.length) throw new Error(); toast('Enregistré'); }).catch(ko).then(function () { b.disabled = false; });
    }; });
    if ($('bg-ouv')) $('bg-ouv').onclick = function () {
      if (!confirm(R.ouverte ? 'Cacher la boutique ? Les familles ne la verront plus.' : 'Ouvrir la boutique à tous les adhérents connectés ?')) return;
      lire(); q(sb.from('boutique_reglages').update({ ouverte: !R.ouverte }).eq('id', true)).then(function () { R.ouverte = !R.ouverte; vitrine(); toast(R.ouverte ? 'Boutique ouverte' : 'Boutique cachée'); }).catch(ko);
    };
    if ($('bg-pan')) $('bg-pan').onclick = function () {
      if (!confirm(R.panier ? 'Fermer les commandes en ligne ? Les commandes déjà passées restent dans « Commandes ».' : 'Ouvrir le panier à toutes les familles ? Elles pourront commander et payer, en ligne ou au club.')) return;
      lire(); q(sb.from('boutique_reglages').update({ panier: !R.panier }).eq('id', true)).then(function () { R.panier = !R.panier; vitrine(); toast(R.panier ? 'Commandes en ligne ouvertes' : 'Commandes en ligne fermées'); }).catch(ko);
    };
    // rayons : enregistrés tout de suite ; on garde ce qui est en cours de saisie au-dessus
    var relire = function (msg) { lire(); var a = R.accueil, p = R.page; return charger().then(function () { R.accueil = a; R.page = p; vitrine(); if (msg) toast(msg); }); };
    var champ = function (k, id) { return document.querySelector('[data-' + k + '="' + id + '"]'); };
    all('[data-rs]').forEach(function (b) { b.onclick = function () { var id = b.dataset.rs, n = champ('rn', id).value.trim(); if (!n) return toast('Nom de la catégorie'); q(sb.from('boutique_rayons').update({ nom: n, genre: champ('rg', id).value, parent_id: champ('rp', id).value || null, icone: champ('ri', id).value, visible: champ('rv', id).checked }).eq('id', id)).then(function () { return relire('Catégorie enregistrée'); }).catch(ko); }; });
    all('[data-rm]').forEach(function (b) { b.onclick = function () { var x = b.dataset.rm.split('|'); if (!bouger(RAY, +x[0], +x[1])) return; Promise.all(RAY.map(function (r, i) { return q(sb.from('boutique_rayons').update({ ordre: i + 1 }).eq('id', r.id)); })).then(function () { return relire(); }).catch(ko); }; });
    all('[data-rx]').forEach(function (b) { b.onclick = function () { var id = b.dataset.rx; if (RAY.some(function (r) { return r.parent_id === id; })) return toast('Déplace d\'abord les catégories rangées dedans'); if (!confirm('Supprimer cette catégorie ? Les articles restent dans la boutique.')) return; q(sb.from('boutique_rayons').delete().eq('id', id)).then(function () { return relire('Catégorie supprimée'); }).catch(ko); }; });
    $('bg-ra').onclick = function () { var n = $('bg-rn').value.trim(); if (!n) return toast('Nom de la catégorie'); q(sb.from('boutique_rayons').insert({ nom: n, ordre: RAY.length + 1 })).then(function () { return relire('Catégorie ajoutée'); }).catch(ko); };
  };

  // ---------- articles : une seule liste, une seule fiche par article ----------
  var choixDe = function (a) { return VAR.filter(function (x) { return x.article_id === a.id; }); };
  var lignes = function (a) { var v = choixDe(a); return v.length ? v.filter(function (x) { return x.actif; }).map(function (x) { return { nom: x.libelle, stock: x.stock, alerte: x.alerte, id: x.id }; }) : [{ nom: '', stock: a.stock, alerte: a.alerte, id: null }]; };
  var bas = function (l) { return l.stock <= (l.alerte == null ? 0 : l.alerte); };
  var jour = o.isoJour(new Date());
  var promoDe = function (a) { return PRO.filter(function (p) { return p.article_id === a.id && p.actif && (!p.fin || p.fin >= jour); })[0] || null; };
  var libPromo = function (p) { return p.type === 'offerte' ? p.seuil + ' acheté' + (p.seuil > 1 ? 's' : '') + ' = 1 offert' : '-' + val(p.valeur) + ' % dès le ' + p.seuil + (p.seuil === 1 ? 'er' : 'e'); };
  var txtStock = function (a) {
    if (a.type === 'passerelle') return '<span class="mut">Lien vers l\'appli</span>';
    if (a.stock_mode !== 'reel') return '<span class="mut">' + { illimite: 'Stock non compté', fabrication: 'À la demande', fournisseur: 'Commandé au fournisseur', precommande: 'Précommande' }[a.stock_mode] + '</span>';
    return lignes(a).map(function (l) { return '<span style="' + (bas(l) ? 'color:var(--ko);font-weight:600' : '') + '">' + (l.nom ? esc(l.nom) + ' : ' + l.stock : l.stock > 0 ? l.stock + ' en stock' : 'Épuisé') + '</span>'; }).join(' · ');
  };
  var catalogue = function () {
    var vis = ART.filter(function (a) { return a.actif && a.en_boutique; }), club = ART.filter(function (a) { return a.actif && !a.en_boutique; }), arch = ART.filter(function (a) { return !a.actif; });
    var manque = []; ART.forEach(function (a) { if (a.actif && a.type !== 'passerelle' && a.stock_mode === 'reel') lignes(a).forEach(function (l) { if (bas(l)) manque.push(a.nom + (l.nom ? ' ' + l.nom : '') + ' (' + l.stock + ')'); }); });
    var li = function (a, i, n) {
      var p = promoDe(a);
      return '<div class="it" style="display:flex;gap:8px;align-items:center"><button type="button" data-fa="' + a.id + '" style="flex:1;min-width:0;display:flex;gap:10px;align-items:center;background:none;border:0;padding:4px 0;text-align:left;cursor:pointer;font:inherit;color:inherit">' + (a.images && a.images[0] ? '<img src="' + esc(a.images[0]) + '" alt="" loading="lazy" style="width:52px;height:52px;object-fit:cover;border-radius:8px;flex:none">' : '<span style="width:52px;height:52px;border-radius:8px;background:var(--soft);flex:none;display:flex;align-items:center;justify-content:center;text-align:center" class="mut xs">' + (/^(carte|affiche)/.test(a.code || '') ? 'photo auto' : 'sans photo') + '</span>') +
        '<span style="min-width:0;overflow-wrap:anywhere"><b>' + esc(a.nom) + '</b>' + (a.type === 'passerelle' ? '' : ' · ' + euros(a.prix)) + (p ? ' <span class="badge b-ok">' + esc(libPromo(p)) + '</span>' : '') + '<br><span class="small">' + txtStock(a) + '</span></span></button>' + (n ? fleches('am', i, n) : '') + '</div>';
    };
    zone.innerHTML = '<div class="stack" style="gap:14px"><div class="chips"><button class="btn" id="bg-na">Nouvel article</button><button class="btn line" id="bg-arr">Arrivage en stock</button></div>' +
      (manque.length ? '<div class="card small" style="border-color:var(--ko)"><b style="color:var(--ko)">Stock faible ou épuisé</b><br>' + esc(manque.join(', ')) + '</div>' : '') +
      '<div class="card stack"><b>Dans la Boutique de l\'appli (' + vis.length + ')</b><span class="mut xs">Touche un article pour tout modifier : photo, prix, couleurs, stock, promo… Les flèches changent l\'ordre d\'affichage.</span>' + (vis.map(function (a, i) { return li(a, i, vis.length); }).join('') || '<span class="mut small">Aucun article.</span>') + '</div>' +
      (club.length ? '<div class="card stack"><b>Pas affichés dans la Boutique</b><span class="mut xs">Utilisés seulement pour les ventes au club ou le studio des cartes.</span>' + club.map(function (a) { return li(a); }).join('') + '</div>' : '') +
      (arch.length ? '<details class="card"><summary style="cursor:pointer"><b>Archivés (' + arch.length + ')</b></summary><div class="stack" style="margin-top:8px">' + arch.map(function (a) { return li(a); }).join('') + '</div></details>' : '') + '</div>';
    all('[data-fa]').forEach(function (b) { b.onclick = function () { fiche(art(b.dataset.fa)); }; });
    $('bg-na').onclick = function () { fiche(null); };
    $('bg-arr').onclick = arrivage;
    all('[data-am]').forEach(function (b) { b.onclick = function () { var x = b.dataset.am.split('|'); if (!bouger(vis, +x[0], +x[1])) return; Promise.all(vis.map(function (a, i) { return q(sb.from('boutique_articles').update({ ordre: i + 1 }).eq('id', a.id)); })).then(charger).then(catalogue).catch(ko); }; });
  };
  var arrivage = function () {
    var L = []; ART.forEach(function (a) { if (a.actif && a.type !== 'passerelle' && a.stock_mode === 'reel') lignes(a).forEach(function (l) { L.push({ a: a, l: l }); }); });
    panneau('Arrivage en stock', L.length ? '<div class="stack"><label class="l">Article reçu<select class="f" id="ba-a">' + L.map(function (x, i) { return '<option value="' + i + '">' + esc(x.a.nom + (x.l.nom ? ' · ' + x.l.nom : '')) + ' (' + x.l.stock + ' en stock)</option>'; }).join('') + '</select></label><label class="l">Quantité reçue<input class="f" type="number" min="1" id="ba-q" value="1" style="width:110px"></label><label class="l">Note (facultatif)<input class="f" id="ba-no" maxlength="200" placeholder="Ex. commande Tecnifibre du 27/10"></label><button class="btn" id="ba-ok">Ajouter au stock</button><span class="mut xs">L\'article n\'existe pas encore ? Utilise « Nouvel article ».</span></div>' : '<div class="mut small">Aucun article avec un stock compté.</div>', function () {
      if ($('ba-ok')) $('ba-ok').onclick = function () {
        var x = L[+$('ba-a').value], n = parseInt($('ba-q').value, 10), b = this; if (!(n > 0)) return toast('Quantité invalide'); b.disabled = true;
        q(sb.from('boutique_mouvements').insert({ article_id: x.a.id, variante_id: x.l.id, quantite: n, motif: 'entree', note: $('ba-no').value.trim() || null })).then(function () { toast('Stock mis à jour'); fermer(); return charger().then(catalogue); }).catch(function (e) { ko(e); b.disabled = false; });
      };
    });
  };
  var fiche = function (a) {
    var neuf = !a; a = a || { prix: 0, actif: true, en_boutique: true, type: 'produit', stock_mode: 'reel', rupture: 'bloquer', images: [], stock: 0 };
    var cadre = /^affiche/.test(a.code || ''), P = neuf ? null : promoDe(a), promoChange = false, qtChange = false, ajoutees = [];
    var D = { images: (a.images || []).slice(), choix: choixDe(a).map(function (x) { return Object.assign({}, x); }), opt: OPT.filter(function (x) { return x.article_id === a.id; }).map(function (x) { return Object.assign({}, x); }), optX: [] };
    var lies = AR.filter(function (x) { return x.article_id === a.id; }).map(function (x) { return x.rayon_id; });
    var bloc = function (t, h, id) { return '<div class="stack" style="border-top:1px solid var(--bd);padding-top:12px"' + (id ? ' id="' + id + '"' : '') + '><b>' + t + '</b>' + h + '</div>'; };
    panneau(neuf ? 'Nouvel article' : a.nom, '<div class="stack"><label class="l">Nom<input class="f" id="fa-n" maxlength="80" value="' + esc(a.nom) + '"></label>' +
      (a.code ? '<span class="mut xs">Article utilisé par le studio des cartes CLOC\'ARENA : son prix et sa promo s\'y appliquent.</span>' : '<label class="l">Genre<select class="f" id="fa-t">' + opt([['produit', 'Article à vendre'], ['service', 'Service ou prestation'], ['passerelle', 'Lien vers une autre page (cordage, stage…)']], a.type) + '</select></label>') +
      '<label class="l" id="fa-vente">Prix (€)<input class="f" id="fa-p" inputmode="decimal" style="width:110px" value="' + esc(neuf ? '' : val(a.prix)) + '"></label><div id="fa-pass" class="stack">' + champLien('fa', a.lien) + '<label class="l">Bouton<input class="f" id="fa-b" maxlength="40" value="' + esc(a.bouton) + '"></label></div>' +
      '<div class="l">Photos<div id="fa-ph" style="margin-top:4px"></div></div><label class="l">Description<textarea class="f" id="fa-d" rows="4" maxlength="2000">' + esc(a.description) + '</textarea></label>' +
      '<div class="l">Catégories<div class="chips" style="margin-top:4px">' + (RAY.map(function (r) { return '<label class="c"><input type="checkbox" data-fr="' + r.id + '"' + (lies.indexOf(r.id) >= 0 ? ' checked' : '') + '>' + esc(r.nom) + '</label>'; }).join('') || '<span class="mut small">Aucune : crée-les dans l\'onglet Apparence.</span>') + '</div></div>' +
      bloc('Stock', '<label class="l">Comment<select class="f" id="fa-sm">' + opt(STOCKS, a.stock_mode) + '</select></label><div id="fa-qz" class="stack"><div class="row2" id="fa-q1"><label class="l">En stock<input class="f" type="number" id="fa-qt" value="' + (neuf ? '' : a.stock) + '" placeholder="0"></label><label class="l">M\'alerter à partir de<input class="f" type="number" min="0" id="fa-al" value="' + esc(a.alerte == null ? '' : a.alerte) + '" placeholder="0"></label></div><label class="l">Quand il n\'y en a plus<select class="f" id="fa-ru">' + opt([['bloquer', 'Afficher « Épuisé »'], ['masquer', 'Cacher l\'article']], a.rupture === 'masquer' ? 'masquer' : 'bloquer') + '</select></label></div>' +
        '<label class="l">Rangé où ?<input class="f" id="fa-em" maxlength="80" placeholder="Ex. vitrine du club house" value="' + esc(a.emplacement) + '"></label>' + (neuf ? '' : '<details id="fa-hi"><summary class="small" style="cursor:pointer">Historique du stock</summary><div id="fa-hl" class="stack" style="gap:2px;margin-top:6px"><span class="mut small">Chargement…</span></div></details>'), 'fa-st') +
      (a.code ? '' : bloc('Couleurs, tailles…', '<span class="mut xs">Chaque choix a son propre stock. Laisse vide s\'il n\'y en a pas. Prix vide = prix de l\'article.</span><div id="fa-ch" class="stack" style="gap:10px"></div><button type="button" class="btn sm line" id="fa-ca" style="align-self:flex-start">+ Ajouter un choix</button><label class="l" id="fa-cnz">Nom affiché au-dessus des choix<input class="f" id="fa-cn" maxlength="30" placeholder="Ex. Couleur" value="' + esc(a.choix_nom) + '"></label>', 'fa-cz')) +
      (cadre ? bloc('Finitions du cadre', '<span class="mut xs">Proposées aux familles dans le studio (bois, noir…), avec un supplément si besoin.</span><div id="fa-op" class="stack" style="gap:6px"></div><button type="button" class="btn sm line" id="fa-oa" style="align-self:flex-start">+ Ajouter une finition</button>') : '') +
      bloc('Promo', '<label class="l">Type<select class="f" id="fp-t">' + opt([['', 'Pas de promo'], ['offerte', 'X achetés = 1 offert'], ['remise', 'Remise en % dès le Xe']], P ? P.type : '') + '</select></label><div id="fp-z" class="stack"><div class="row2"><label class="l">X<input class="f" type="number" min="1" max="50" id="fp-s" value="' + (P ? P.seuil : 4) + '"></label><label class="l" id="fp-vl">Remise %<input class="f" inputmode="decimal" id="fp-v" value="' + esc(P ? val(P.valeur) : '') + '"></label></div><div class="row2"><label class="l">Du (facultatif)<input class="f" type="date" id="fp-d" value="' + esc(P && P.debut) + '"></label><label class="l">Au (facultatif)<input class="f" type="date" id="fp-f" value="' + esc(P && P.fin) + '"></label></div></div><span class="mut xs">Les ventes et commandes déjà passées gardent leur prix.</span>', 'fp-b') +
      bloc('Affichage', (a.code === 'mot_coach' ? '<span class="mut xs">Option du studio : ne s\'affiche pas seule dans la Boutique.</span>' : '<label class="c"><input type="checkbox" id="fa-e"' + (a.en_boutique ? ' checked' : '') + '>Visible dans la Boutique de l\'appli</label>') + '<label class="c"><input type="checkbox" id="fa-a"' + (a.actif ? ' checked' : '') + '>En vente (décoche pour archiver)</label>') + '<button class="btn" id="fa-ok">Enregistrer</button></div>', function () {
      lierLiens();
      var g = function (k, i) { return document.querySelector('[data-' + k + '="' + i + '"]'); }, voir = function (id, oui) { if ($(id)) $(id).style.display = oui ? '' : 'none'; };
      var genre = function () { return $('fa-t') ? $('fa-t').value : a.type; };
      var maj = function () {
        var pas = genre() === 'passerelle', reel = $('fa-sm').value === 'reel';
        voir('fa-pass', pas); ['fa-vente', 'fa-st', 'fa-cz', 'fp-b'].forEach(function (x) { voir(x, !pas); });
        voir('fa-qz', reel); voir('fa-q1', !D.choix.length); voir('fa-cnz', D.choix.length); all('[data-cqz]').forEach(function (x) { x.style.display = reel ? '' : 'none'; });
        voir('fp-z', $('fp-t').value); $('fp-vl').style.visibility = $('fp-t').value === 'remise' ? '' : 'hidden';
      };
      if ($('fa-t')) $('fa-t').onchange = function () { if (neuf && this.value === 'service') $('fa-sm').value = 'illimite'; maj(); };
      $('fa-sm').onchange = maj; $('fa-qt').oninput = function () { qtChange = true; };
      ['fp-t', 'fp-s', 'fp-v', 'fp-d', 'fp-f'].forEach(function (x) { $(x).oninput = $(x).onchange = function () { promoChange = true; maj(); }; });
      var photos = function () {
        $('fa-ph').innerHTML = '<div style="display:flex;gap:8px;flex-wrap:wrap">' + D.images.map(function (u, i) { return '<div style="width:96px"><img src="' + esc(u) + '" alt="Photo ' + (i + 1) + '" style="width:96px;height:96px;object-fit:cover;border-radius:10px"><div style="display:flex;gap:2px;justify-content:center">' + (i ? '<button type="button" class="btn sm ghost" data-fpm="' + i + '" aria-label="Avancer">←</button>' : '<span class="xs mut" style="padding:6px 0">1re</span>') + '<button type="button" class="btn sm ghost" data-fpx="' + i + '" aria-label="Retirer">×</button></div></div>'; }).join('') + '</div><label class="btn sm line" style="margin-top:6px">Ajouter des photos<input type="file" accept="image/*" multiple id="fa-pf" hidden></label>' + (a.code && !D.images.length ? '<br><span class="mut xs">Sans photo : un exemple s\'affiche.</span>' : '');
        all('[data-fpm]').forEach(function (b) { b.onclick = function () { bouger(D.images, +b.dataset.fpm, -1); photos(); }; });
        all('[data-fpx]').forEach(function (b) { b.onclick = function () { D.images.splice(+b.dataset.fpx, 1); photos(); }; });
        $('fa-pf').onchange = function () {
          var l = Array.prototype.slice.call(this.files).slice(0, Math.max(0, 8 - D.images.length)); if (!l.length) return toast('8 photos maximum'); toast('Envoi des photos…'); $('fa-ok').disabled = true;
          Promise.all(l.map(envoyer)).then(function (u) { D.images = D.images.concat(u); ajoutees = ajoutees.concat(u); }).catch(function () { toast('Photo impossible à envoyer (JPG ou PNG)'); }).then(function () { if ($('fa-ph')) { $('fa-ok').disabled = false; photos(); } });
        };
      };
      photos();
      var lireCh = function () { D.choix.forEach(function (c, i) { if (!g('cl', i)) return; c.libelle = g('cl', i).value.trim(); c.prixT = g('cp', i).value; c.alT = g('cal', i).value; c.qtT = g('cq', i).value; c.actif = g('cac', i).checked; }); };
      var choix = function () {
        if (!$('fa-ch')) return;
        $('fa-ch').innerHTML = D.choix.map(function (c, i) {
          return '<div style="border:1px solid var(--bd);border-radius:12px;padding:10px" class="stack"><div style="display:flex;gap:6px;align-items:center"><input class="f" data-cl="' + i + '" maxlength="60" placeholder="Ex. Noir" aria-label="Nom du choix" value="' + esc(c.libelle) + '" style="flex:1;min-width:0">' + fleches('cm', i, D.choix.length) + (c.id ? '' : '<button type="button" class="btn sm ghost" data-cx="' + i + '" aria-label="Retirer">×</button>') + '</div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end"><label class="l" data-cqz="1" style="width:84px">En stock<input class="f" type="number" data-cq="' + i + '" placeholder="0" value="' + esc(c.qtT != null ? c.qtT : c.id ? c.stock : '') + '"></label><label class="l" data-cqz="1" style="width:84px">Alerte à<input class="f" type="number" min="0" data-cal="' + i + '" placeholder="0" value="' + esc(c.alT != null ? c.alT : c.alerte == null ? '' : c.alerte) + '"></label><label class="l" style="width:84px">Prix €<input class="f" data-cp="' + i + '" inputmode="decimal" placeholder="idem" value="' + esc(c.prixT != null ? c.prixT : val(c.prix)) + '"></label><label class="c"><input type="checkbox" data-cac="' + i + '"' + (c.actif === false ? '' : ' checked') + '>Proposé</label></div></div>';
        }).join('');
        all('[data-cm]').forEach(function (b) { b.onclick = function () { lireCh(); var x = b.dataset.cm.split('|'); bouger(D.choix, +x[0], +x[1]); choix(); }; });
        all('[data-cx]').forEach(function (b) { b.onclick = function () { lireCh(); D.choix.splice(+b.dataset.cx, 1); choix(); }; });
        maj();
      };
      // le premier choix reprend la quantité de l'article
      if ($('fa-ca')) $('fa-ca').onclick = function () { lireCh(); D.choix.push({ libelle: '', actif: true, qtT: D.choix.length ? '' : $('fa-qt').value }); choix(); g('cl', D.choix.length - 1).focus(); };
      var lireOp = function () { D.opt.forEach(function (x, i) { if (!g('on', i)) return; x.libelle = g('on', i).value.trim(); x.supT = g('os', i).value; x.actif = g('oc', i).checked; }); };
      var options = function () {
        if (!$('fa-op')) return;
        $('fa-op').innerHTML = D.opt.map(function (x, i) { return '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><input class="f" data-on="' + i + '" maxlength="40" placeholder="Ex. Bois" aria-label="Finition" value="' + esc(x.libelle) + '" style="flex:1 1 120px"><label class="small" style="display:flex;align-items:center;gap:4px">+<input class="f" data-os="' + i + '" inputmode="decimal" aria-label="Supplément" value="' + esc(x.supT != null ? x.supT : val(x.supplement || 0)) + '" style="width:70px">€</label><label class="c"><input type="checkbox" data-oc="' + i + '"' + (x.actif === false ? '' : ' checked') + '>Proposée</label><button type="button" class="btn sm ghost" data-ox="' + i + '" aria-label="Supprimer">×</button></div>'; }).join('');
        all('[data-ox]').forEach(function (b) { b.onclick = function () { lireOp(); var x = D.opt.splice(+b.dataset.ox, 1)[0]; if (x.id) D.optX.push(x.id); options(); }; });
      };
      if ($('fa-oa')) $('fa-oa').onclick = function () { lireOp(); D.opt.push({ libelle: '', supplement: 0, actif: true }); options(); };
      options(); choix(); maj();
      if ($('fa-hi')) $('fa-hi').ontoggle = function () {
        if (!this.open) return;
        q(sb.from('boutique_mouvements').select('*').eq('article_id', a.id).order('created_at', { ascending: false }).limit(200)).then(function (l) {
          var M = { entree: 'Arrivage', vente: 'Vente', correction: 'Correction' }; if (!$('fa-hl')) return;
          $('fa-hl').innerHTML = (l || []).map(function (x) { var v = VAR.filter(function (y) { return y.id === x.variante_id; })[0]; return '<div class="small" style="display:flex;justify-content:space-between;gap:8px"><span>' + esc(o.fmtJ(new Date(x.created_at))) + ' · ' + (M[x.motif] || esc(x.motif)) + (v ? ' · ' + esc(v.libelle) : '') + (x.note ? ' <span class="mut xs">(' + esc(x.note) + ')</span>' : '') + '</span><b style="color:' + (x.quantite > 0 ? 'var(--ok)' : 'var(--ko)') + '">' + (x.quantite > 0 ? '+' : '') + x.quantite + '</b></div>'; }).join('') || '<span class="mut small">Aucun mouvement.</span>';
        }).catch(function () { if ($('fa-hl')) $('fa-hl').textContent = 'Historique indisponible.'; });
      };
      var entier = function (x) { x = String(x == null ? '' : x).trim(); return x === '' ? null : /^-?\d+$/.test(x) ? parseInt(x, 10) : NaN; };
      // quantité voulue : on relit le stock juste avant, pour ne pas effacer une vente faite entre-temps dans l'historique
      var regler = function (table, id, aid, vid, voulu, depart) {
        return q(sb.from(table).select('stock').eq('id', id).single()).then(function (x) { var d = voulu - x.stock; return d ? q(sb.from('boutique_mouvements').insert({ article_id: aid, variante_id: vid, quantite: d, motif: depart && d > 0 ? 'entree' : 'correction', note: depart && d > 0 ? 'Stock de départ' : null })) : null; });
      };
      $('fa-ok').onclick = function () {
        lireCh(); lireOp(); var t = genre(), pas = t === 'passerelle', n = $('fa-n').value.trim(), pr = pas ? 0 : num($('fa-p').value), reel = !pas && $('fa-sm').value === 'reel', pt = $('fp-t').value;
        var noms = D.choix.map(function (c) { return c.libelle.toLowerCase(); }), nombres = D.choix.length ? [].concat.apply([], D.choix.map(function (c) { return [c.qtT, c.alT]; })) : [$('fa-qt').value, $('fa-al').value];
        if (!n) return toast('Nom de l\'article'); if (pr == null || pr < 0) return toast('Prix invalide');
        if (noms.some(function (x, i) { return !x || noms.indexOf(x) !== i; })) return toast('Chaque choix doit avoir un nom différent');
        if (D.choix.some(function (c) { var p = num(c.prixT); return String(c.prixT || '').trim() && (p == null || p < 0); })) return toast('Prix d\'un choix invalide');
        if (reel && nombres.some(function (x) { return isNaN(entier(x)) && entier(x) !== null; })) return toast('Quantité invalide');
        if (D.opt.some(function (x) { var s = num(x.supT == null ? x.supplement : x.supT); return !x.libelle || s == null || s < 0; })) return toast('Finition : nom et supplément (0 ou plus)');
        var ps = parseInt($('fp-s').value, 10), pv = num($('fp-v').value), pd = $('fp-d').value || null, pf = $('fp-f').value || null;
        if (!pas && promoChange && pt) { if (!(ps >= 1 && ps <= 50)) return toast('Promo : X entre 1 et 50'); if (pt === 'remise' && !(pv > 0 && pv <= 100)) return toast('Promo : indique la remise en %'); if (pd && pf && pf < pd) return toast('Promo : la date de fin est avant le début'); }
        var row = { nom: n, prix: pr, type: t, description: $('fa-d').value.trim() || null, images: D.images, en_boutique: $('fa-e') ? $('fa-e').checked : a.en_boutique, actif: $('fa-a').checked, stock_mode: pas ? 'illimite' : $('fa-sm').value, rupture: $('fa-ru').value, lien: pas ? lireLien('fa') : null, bouton: pas ? $('fa-b').value.trim() || null : null, emplacement: $('fa-em').value.trim() || null, alerte: D.choix.length ? a.alerte == null ? null : a.alerte : entier($('fa-al').value) };
        if ($('fa-cn')) row.choix_nom = $('fa-cn').value.trim() || null; if (neuf) row.ordre = ART.length + 1;
        var ray = all('[data-fr]').filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.fr; }), bt = this, depart = neuf; bt.disabled = true;
        (a.id ? q(sb.from('boutique_articles').update(row).eq('id', a.id).select('id').single()) : q(sb.from('boutique_articles').insert(row).select('id').single())).then(function (x) {
          if (!x) throw new Error(); var id = a.id = x.id; // si la suite échoue, « Enregistrer » reprend sans recréer l'article
          // un par un : le premier choix créé reprend le stock et l'historique de l'article
          return D.choix.reduce(function (p, c, i) {
            return p.then(function () {
              var v = { libelle: c.libelle, prix: num(c.prixT), alerte: entier(c.alT), actif: c.actif !== false, ordre: i + 1 }, nv = !c.id, voulu = entier(c.qtT);
              return (c.id ? q(sb.from('boutique_variantes').update(v).eq('id', c.id)) : q(sb.from('boutique_variantes').insert(Object.assign({ article_id: id }, v)).select('id').single()).then(function (y) { c.id = y.id; c.stock = null; })).then(function () { return reel && voulu !== null && voulu !== c.stock ? regler('boutique_variantes', c.id, id, c.id, voulu, nv) : null; });
            });
          }, Promise.resolve()).then(function () {
            if (reel && !D.choix.length && qtChange) return regler('boutique_articles', id, id, null, entier($('fa-qt').value) || 0, depart);
          }).then(function () {
            return D.opt.reduce(function (p, x, i) { return p.then(function () { var v = { libelle: x.libelle, supplement: num(x.supT == null ? x.supplement : x.supT), actif: x.actif !== false, ordre: i + 1 }; return x.id ? q(sb.from('boutique_options').update(v).eq('id', x.id)) : q(sb.from('boutique_options').insert(Object.assign({ article_id: id }, v)).select('id').single()).then(function (y) { x.id = y.id; }); }); }, Promise.resolve()).then(function () { return D.optX.length ? q(sb.from('boutique_options').delete().in('id', D.optX)) : null; });
          }).then(function () {
            if (pas || !promoChange) return;
            var v = { type: pt, seuil: ps, valeur: pt === 'remise' ? pv : null, debut: pd, fin: pf, actif: true };
            return (P ? q(sb.from('boutique_promos').update(pt ? v : { actif: false }).eq('id', P.id)) : pt ? q(sb.from('boutique_promos').insert(Object.assign({ article_id: id }, v)).select('id').single()).then(function (y) { P = y; }) : Promise.resolve()).then(function () {
              var autres = PRO.filter(function (x) { return x.article_id === id && x.actif && (!P || x.id !== P.id); }).map(function (x) { return x.id; }); // une seule promo par article
              return autres.length ? q(sb.from('boutique_promos').update({ actif: false }).in('id', autres)) : null;
            });
          }).then(function () {
            var plus = ray.filter(function (r) { return lies.indexOf(r) < 0; }), moins = lies.filter(function (r) { return ray.indexOf(r) < 0; });
            return Promise.all([plus.length ? q(sb.from('boutique_article_rayons').upsert(plus.map(function (r) { return { article_id: id, rayon_id: r }; }))) : null, moins.length ? q(sb.from('boutique_article_rayons').delete().eq('article_id', id).in('rayon_id', moins)) : null]);
          });
        }).then(function () { effacer((a.images || []).concat(ajoutees).filter(function (u) { return D.images.indexOf(u) < 0; })); toast('Article enregistré'); fermer(); return charger().then(catalogue); }).catch(function (e) { ko(e); bt.disabled = false; });
      };
    });
  };
  zone.innerHTML = '<div class="skel"></div>';
  charger().then(function () { if (vue === 'apparence') vitrine(); else catalogue(); }).catch(function (e) { if (window.console) console.warn('boutique', e); zone.innerHTML = '<div class="card empty">Boutique impossible à charger.</div>'; });
};
