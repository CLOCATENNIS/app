/* Gestion de la boutique des familles : vitrine, page Boutique, rayons et fiches des articles.
   Appelé par admin.js (Boutique et ardoise). Les droits sont vérifiés par la base (module « boutique » ; ouverture : direction). */
window.BTQG = function (zone, vue, o) {
  'use strict';
  var sb = o.sb, q = o.q, esc = o.esc, $ = o.$, all = o.all, toast = o.toast, panneau = o.panneau, fermer = o.fermer, euros = o.euros;
  var R = null, ART = [], RAY = [], AR = [], VAR = [];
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
    return [['#/boutique', 'Toute la boutique']].concat(RAY.map(function (r) { return ['#/boutique/rayon/' + r.id, 'Rayon : ' + r.nom]; }), ART.filter(function (a) { return a.en_boutique && a.actif; }).map(function (a) { return ['#/boutique/article/' + a.id, 'Article : ' + a.nom]; }), [['#/cordage', 'Cordage'], ['#/inscriptions', 'Inscriptions'], ['#/club/evenements', 'Événements du club'], ['#/arena', 'CLOC\'ARENA']]);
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
    return Promise.all([q(sb.from('boutique_reglages').select('*').maybeSingle()), q(sb.from('boutique_articles').select('*').order('ordre').order('nom')), q(sb.from('boutique_rayons').select('*').order('ordre').order('nom')), q(sb.from('boutique_article_rayons').select('*')), q(sb.from('boutique_variantes').select('*').order('ordre').order('libelle'))]).then(function (r) {
      R = r[0] || { ouverte: false }; ART = r[1] || []; RAY = r[2] || []; AR = r[3] || []; VAR = r[4] || [];
      R.accueil = R.accueil || {}; R.page = R.page || {}; R.page.sections = Array.isArray(R.page.sections) ? R.page.sections : [];
    });
  };

  // ---------- vitrine ----------
  var vitrine = function () {
    var A = R.accueil, P = R.page, dir = o.direction;
    A.rayons = (A.rayons || []).filter(function (id) { return RAY.some(function (r) { return r.id === id; }); });
    zone.innerHTML = '<div class="stack" style="gap:14px"><div class="card stack"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap"><span><b>' + (R.ouverte ? 'Boutique ouverte aux familles' : 'Boutique cachée') + '</b><br><span class="mut small">' + (R.ouverte ? 'Tous les adhérents connectés la voient dans l\'appli.' : 'Seule la direction la voit dans l\'appli, pour tout préparer tranquillement.') + '</span></span>' + (dir ? '<button class="btn ' + (R.ouverte ? 'ko' : 'ok') + '" id="bg-ouv">' + (R.ouverte ? 'Cacher la boutique' : 'Ouvrir aux familles') + '</button>' : '<span class="mut xs">Ouverture : direction</span>') + '</div><a class="btn line sm" style="align-self:flex-start" href="../#/boutique" target="_blank">Voir dans l\'appli</a></div>' +
      '<div class="card stack"><b>Sur l\'accueil de l\'appli</b><span class="mut xs">Le bloc s\'affiche au-dessus de « Suivez le club ».</span><label class="l">Format<select class="f" id="bg-fo">' + opt([['banniere', 'Bannière simple'], ['produits', 'Vitrine de produits'], ['dynamique', 'Vitrine dynamique (bannière, rayons et articles)'], ['masque', 'Ne rien afficher sur l\'accueil']], A.format || 'banniere') + '</select></label>' +
      '<div class="row2"><label class="l">Titre<input class="f" id="bg-ti" maxlength="40" value="' + esc(A.titre) + '"></label><label class="l">Bouton<input class="f" id="bg-bo" maxlength="30" value="' + esc(A.bouton) + '"></label></div><label class="l">Texte<input class="f" id="bg-te" maxlength="90" value="' + esc(A.texte) + '"></label>' + champLien('acc', A.lien) + champImage('acc', A.image) +
      '<div class="l">Articles mis en avant (vitrine de produits et vitrine dynamique)' + listeArt('acc', A.articles || []) + '</div><div class="l">Rayons affichés (vitrine dynamique)<div class="chips" style="margin-top:4px">' + RAY.map(function (r) { return '<label class="c"><input type="checkbox" data-ary="' + r.id + '"' + (A.rayons.indexOf(r.id) >= 0 ? ' checked' : '') + '>' + esc(r.nom) + '</label>'; }).join('') + '</div></div><button class="btn" data-enr="accueil">Enregistrer l\'accueil</button></div>' +
      '<div class="card stack"><b>Page Boutique</b><label class="l">Titre de la page<input class="f" id="bg-pt" maxlength="30" value="' + esc(P.titre) + '"></label><label class="l">Retrait (affiché sur chaque article)<input class="f" id="bg-pr" maxlength="200" value="' + esc(P.retrait) + '"></label><label class="l">Paiement (affiché sur chaque article)<input class="f" id="bg-pp" maxlength="200" value="' + esc(P.paiement) + '"></label><label class="l">Afficher « Plus que… » à partir de<input class="f" type="number" min="0" max="99" id="bg-ps" style="width:90px" value="' + esc(P.seuil == null ? 2 : P.seuil) + '"></label>' +
      '<b class="small">Sections en haut de la page</b>' + (P.sections.map(function (s, i) {
        var T = { banniere: 'Bannière', articles: 'Sélection d\'articles', texte: 'Message' }[s.type];
        return '<div style="border:1px solid var(--bd);border-radius:12px;padding:12px" class="stack"><div style="display:flex;gap:6px;align-items:center"><b class="small" style="flex:1">' + T + '</b><label class="c"><input type="checkbox" data-sv="' + i + '"' + (s.visible !== false ? ' checked' : '') + '>Visible</label>' + fleches('sm', i, P.sections.length) + '<button type="button" class="btn sm ko" data-sx="' + i + '">Supprimer</button></div><label class="l">Titre<input class="f" data-st="' + i + '" maxlength="60" value="' + esc(s.titre) + '"></label>' +
          (s.type === 'articles' ? listeArt('s' + i, s.articles || []) : '<label class="l">Texte<textarea class="f" rows="' + (s.type === 'texte' ? 4 : 2) + '" maxlength="' + (s.type === 'texte' ? 1000 : 90) + '" data-sc="' + i + '">' + esc(s.texte) + '</textarea></label>') + (s.type === 'banniere' ? '<label class="l">Bouton<input class="f" data-sb="' + i + '" maxlength="30" value="' + esc(s.bouton) + '"></label>' + champLien('s' + i, s.lien) + champImage('s' + i, s.image) : '') + '</div>';
      }).join('') || '<span class="mut small">Aucune section : la page commence directement par les articles.</span>') + '<div class="chips"><button type="button" class="btn sm line" data-sn="banniere">+ Bannière</button><button type="button" class="btn sm line" data-sn="articles">+ Sélection d\'articles</button><button type="button" class="btn sm line" data-sn="texte">+ Message</button></div><button class="btn" data-enr="page">Enregistrer la page</button></div>' +
      '<div class="card stack"><b>Rayons</b><span class="mut xs">Un rayon peut être rangé dans un autre (sous-catégorie). Une collection regroupe des articles de plusieurs rayons, par exemple « Noël ».</span>' + RAY.map(function (r, i) {
        var enfants = RAY.some(function (x) { return x.parent_id === r.id; });
        return '<div style="border:1px solid var(--bd);border-radius:12px;padding:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input class="f" data-rn="' + r.id + '" maxlength="40" value="' + esc(r.nom) + '" aria-label="Nom du rayon" style="flex:1 1 150px"><select class="f" data-rg="' + r.id + '" aria-label="Genre" style="width:auto">' + opt([['categorie', 'Rayon'], ['collection', 'Collection']], r.genre) + '</select><select class="f" data-rp="' + r.id + '" aria-label="Rangé dans" style="width:auto"' + (enfants ? ' disabled title="Ce rayon contient déjà des sous-rayons"' : '') + '><option value="">Rayon principal</option>' + RAY.filter(function (x) { return x.id !== r.id && !x.parent_id; }).map(function (x) { return '<option value="' + x.id + '"' + (x.id === r.parent_id ? ' selected' : '') + '>Dans ' + esc(x.nom) + '</option>'; }).join('') + '</select><select class="f" data-ri="' + r.id + '" aria-label="Icône" style="width:auto">' + opt(ICONES, r.icone) + '</select><label class="c"><input type="checkbox" data-rv="' + r.id + '"' + (r.visible ? ' checked' : '') + '>Visible</label>' + fleches('rm', i, RAY.length) + '<button class="btn sm" data-rs="' + r.id + '">Enregistrer</button><button class="btn sm ko" data-rx="' + r.id + '">Supprimer</button></div>';
      }).join('') + '<div style="display:flex;gap:8px"><input class="f" id="bg-rn" maxlength="40" placeholder="Nouveau rayon, ex. Textile" style="flex:1"><button class="btn" id="bg-ra">Ajouter</button></div></div></div>';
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
    // rayons : enregistrés tout de suite ; on garde ce qui est en cours de saisie au-dessus
    var relire = function (msg) { lire(); var a = R.accueil, p = R.page; return charger().then(function () { R.accueil = a; R.page = p; vitrine(); if (msg) toast(msg); }); };
    var champ = function (k, id) { return document.querySelector('[data-' + k + '="' + id + '"]'); };
    all('[data-rs]').forEach(function (b) { b.onclick = function () { var id = b.dataset.rs, n = champ('rn', id).value.trim(); if (!n) return toast('Nom du rayon'); q(sb.from('boutique_rayons').update({ nom: n, genre: champ('rg', id).value, parent_id: champ('rp', id).value || null, icone: champ('ri', id).value, visible: champ('rv', id).checked }).eq('id', id)).then(function () { return relire('Rayon enregistré'); }).catch(ko); }; });
    all('[data-rm]').forEach(function (b) { b.onclick = function () { var x = b.dataset.rm.split('|'); if (!bouger(RAY, +x[0], +x[1])) return; Promise.all(RAY.map(function (r, i) { return q(sb.from('boutique_rayons').update({ ordre: i + 1 }).eq('id', r.id)); })).then(function () { return relire(); }).catch(ko); }; });
    all('[data-rx]').forEach(function (b) { b.onclick = function () { var id = b.dataset.rx; if (RAY.some(function (r) { return r.parent_id === id; })) return toast('Déplace d\'abord ses sous-rayons'); if (!confirm('Supprimer ce rayon ? Les articles restent dans la boutique.')) return; q(sb.from('boutique_rayons').delete().eq('id', id)).then(function () { return relire('Rayon supprimé'); }).catch(ko); }; });
    $('bg-ra').onclick = function () { var n = $('bg-rn').value.trim(); if (!n) return toast('Nom du rayon'); q(sb.from('boutique_rayons').insert({ nom: n, ordre: RAY.length + 1 })).then(function () { return relire('Rayon ajouté'); }).catch(ko); };
  };

  // ---------- fiches des articles ----------
  var catalogue = function () {
    var L = ART.filter(function (a) { return a.code !== 'mot_coach'; }), vis = L.filter(function (a) { return a.en_boutique && a.actif; }), hors = L.filter(function (a) { return !(a.en_boutique && a.actif); });
    var li = function (a, i, n) {
      var v = VAR.filter(function (x) { return x.article_id === a.id && x.actif; });
      return '<div class="it" style="display:flex;gap:10px;align-items:center"><button type="button" data-fa="' + a.id + '" style="flex:1;min-width:0;display:flex;gap:10px;align-items:center;background:none;border:0;padding:4px 0;text-align:left;cursor:pointer;font:inherit;color:inherit">' + (a.images && a.images[0] ? '<img src="' + esc(a.images[0]) + '" alt="" style="width:48px;height:48px;object-fit:cover;border-radius:8px;flex:none">' : '<span style="width:48px;height:48px;border-radius:8px;background:var(--soft);flex:none;display:flex;align-items:center;justify-content:center" class="mut xs">' + (/^(carte|affiche)/.test(a.code || '') ? 'auto' : 'photo') + '</span>') + '<span style="min-width:0"><b>' + esc(a.nom) + '</b><br><span class="mut xs">' + (a.type === 'passerelle' ? 'Lien vers l\'appli' : euros(a.prix)) + (v.length ? ' · ' + esc(v.map(function (x) { return x.libelle; }).join(', ')) : '') + (a.actif ? '' : ' · archivé') + '</span></span></button>' + (n ? fleches('am', i, n) : '') + '</div>';
    };
    zone.innerHTML = '<div class="stack" style="gap:14px"><div class="card stack"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><b>Dans la boutique (' + vis.length + ')</b><button class="btn" id="bg-na">Nouvel article</button></div><span class="mut xs">Touche un article pour changer ses photos, son texte, ses couleurs ou ses rayons. Les flèches changent l\'ordre d\'affichage.</span>' + vis.map(function (a, i) { return li(a, i, vis.length); }).join('') + '</div>' + (hors.length ? '<div class="card stack"><b>Pas dans la boutique</b><span class="mut xs">Vendus seulement au club, ou archivés.</span>' + hors.map(function (a) { return li(a); }).join('') + '</div>' : '') + '</div>';
    all('[data-fa]').forEach(function (b) { b.onclick = function () { fiche(art(b.dataset.fa)); }; });
    $('bg-na').onclick = function () { fiche(null); };
    all('[data-am]').forEach(function (b) { b.onclick = function () { var x = b.dataset.am.split('|'); if (!bouger(vis, +x[0], +x[1])) return; Promise.all(vis.map(function (a, i) { return q(sb.from('boutique_articles').update({ ordre: i + 1 }).eq('id', a.id)); })).then(charger).then(catalogue).catch(ko); }; });
  };
  var fiche = function (a) {
    var neuf = !a; a = a || { prix: 0, actif: true, en_boutique: true, type: 'produit', stock_mode: 'reel', rupture: 'bloquer', images: [] };
    var D = { images: (a.images || []).slice(), choix: VAR.filter(function (x) { return x.article_id === a.id; }).map(function (x) { return Object.assign({}, x); }) }, lies = AR.filter(function (x) { return x.article_id === a.id; }).map(function (x) { return x.rayon_id; }), ajoutees = [];
    panneau(neuf ? 'Nouvel article' : a.nom, '<div class="stack"><label class="l">Nom<input class="f" id="fa-n" maxlength="80" value="' + esc(a.nom) + '"></label>' +
      (a.code ? '<span class="mut xs">Article lié au studio des cartes CLOC\'ARENA.</span>' : '<label class="l">Genre<select class="f" id="fa-t">' + opt([['produit', 'Article à vendre'], ['service', 'Service ou prestation'], ['passerelle', 'Lien vers une autre page (cordage, stage…)']], a.type) + '</select></label>') +
      '<div id="fa-vente" class="stack"><label class="l">Prix (€)<input class="f" id="fa-p" inputmode="decimal" style="width:110px" value="' + esc(neuf ? '' : val(a.prix)) + '"></label></div><div id="fa-pass" class="stack">' + champLien('fa', a.lien) + '<label class="l">Bouton<input class="f" id="fa-b" maxlength="40" value="' + esc(a.bouton) + '"></label></div>' +
      '<label class="l">Description<textarea class="f" id="fa-d" rows="4" maxlength="2000">' + esc(a.description) + '</textarea></label><div class="l">Photos<div id="fa-ph" style="margin-top:4px"></div></div>' +
      '<div class="l">Rayons<div class="chips" style="margin-top:4px">' + (RAY.map(function (r) { return '<label class="c"><input type="checkbox" data-fr="' + r.id + '"' + (lies.indexOf(r.id) >= 0 ? ' checked' : '') + '>' + esc(r.nom) + '</label>'; }).join('') || '<span class="mut small">Aucun rayon.</span>') + '</div></div>' +
      '<div id="fa-st" class="stack"><label class="l">Stock<select class="f" id="fa-sm">' + opt(STOCKS, a.stock_mode) + '</select></label><label class="l">Quand il n\'y en a plus<select class="f" id="fa-ru">' + opt([['bloquer', 'Afficher « Épuisé »'], ['masquer', 'Cacher l\'article']], a.rupture === 'masquer' ? 'masquer' : 'bloquer') + '</select></label>' +
      (a.code ? '' : '<div style="border:1px solid var(--bd);border-radius:12px;padding:12px" class="stack"><b class="small">Choix proposés (couleur, taille…)</b><span class="mut xs">Chaque choix a son propre stock. Laisse vide s\'il n\'y en a pas. Prix vide = prix de l\'article.</span><label class="l">Nom du choix<input class="f" id="fa-cn" maxlength="30" placeholder="Ex. Couleur" value="' + esc(a.choix_nom) + '"></label><div id="fa-ch" class="stack" style="gap:6px"></div><button type="button" class="btn sm line" id="fa-ca" style="align-self:flex-start">+ Ajouter un choix</button></div>') + '</div>' +
      '<label class="c"><input type="checkbox" id="fa-e"' + (a.en_boutique ? ' checked' : '') + '>Visible dans la Boutique de l\'appli</label><label class="c"><input type="checkbox" id="fa-a"' + (a.actif ? ' checked' : '') + '>En vente (décoche pour archiver)</label><button class="btn" id="fa-ok">Enregistrer</button><span class="mut xs">Les quantités se règlent dans « Stock et articles » : arrivage ou inventaire.</span></div>', function () {
      lierLiens();
      var genre = function () { var t = $('fa-t') ? $('fa-t').value : a.type; $('fa-pass').style.display = t === 'passerelle' ? '' : 'none'; $('fa-vente').style.display = $('fa-st').style.display = t === 'passerelle' ? 'none' : ''; };
      if ($('fa-t')) $('fa-t').onchange = genre; genre();
      var photos = function () {
        $('fa-ph').innerHTML = '<div style="display:flex;gap:8px;flex-wrap:wrap">' + D.images.map(function (u, i) { return '<div style="width:96px"><img src="' + esc(u) + '" alt="Photo ' + (i + 1) + '" style="width:96px;height:96px;object-fit:cover;border-radius:10px"><div style="display:flex;gap:2px;justify-content:center">' + (i ? '<button type="button" class="btn sm ghost" data-fpm="' + i + '" aria-label="Avancer">←</button>' : '<span class="xs mut" style="padding:6px 0">1re</span>') + '<button type="button" class="btn sm ghost" data-fpx="' + i + '" aria-label="Retirer">×</button></div></div>'; }).join('') + '</div><label class="btn sm line" style="margin-top:6px">Ajouter des photos<input type="file" accept="image/*" multiple id="fa-pf" hidden></label>' + (a.code && !D.images.length ? '<br><span class="mut xs">Sans photo : un exemple de carte ou d\'affiche s\'affiche.</span>' : '');
        all('[data-fpm]').forEach(function (b) { b.onclick = function () { bouger(D.images, +b.dataset.fpm, -1); photos(); }; });
        all('[data-fpx]').forEach(function (b) { b.onclick = function () { D.images.splice(+b.dataset.fpx, 1); photos(); }; });
        $('fa-pf').onchange = function () {
          var l = Array.prototype.slice.call(this.files).slice(0, Math.max(0, 8 - D.images.length)); if (!l.length) return toast('8 photos maximum'); toast('Envoi des photos…'); $('fa-ok').disabled = true;
          Promise.all(l.map(envoyer)).then(function (u) { D.images = D.images.concat(u); ajoutees = ajoutees.concat(u); }).catch(function () { toast('Photo impossible à envoyer (JPG ou PNG)'); }).then(function () { if ($('fa-ph')) { $('fa-ok').disabled = false; photos(); } });
        };
      };
      photos();
      var lireCh = function () { D.choix.forEach(function (c, i) { var g = function (k) { return document.querySelector('[data-' + k + '="' + i + '"]'); }; if (!g('cl')) return; c.libelle = g('cl').value.trim(); c.prixT = g('cp').value; c.alT = g('cal').value; c.actif = g('cac').checked; }); };
      var choix = function () {
        if (!$('fa-ch')) return;
        $('fa-ch').innerHTML = D.choix.map(function (c, i) { return '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><input class="f" data-cl="' + i + '" maxlength="60" placeholder="Ex. Noir" aria-label="Choix" value="' + esc(c.libelle) + '" style="flex:1 1 110px"><input class="f" data-cp="' + i + '" inputmode="decimal" placeholder="Prix" aria-label="Prix" value="' + esc(c.prixT != null ? c.prixT : val(c.prix)) + '" style="width:70px"><input class="f" data-cal="' + i + '" type="number" min="0" placeholder="Alerte" aria-label="Alerte de stock" title="Alerte si le stock descend à" value="' + esc(c.alT != null ? c.alT : c.alerte == null ? '' : c.alerte) + '" style="width:78px"><label class="c"><input type="checkbox" data-cac="' + i + '"' + (c.actif === false ? '' : ' checked') + '>Proposé</label>' + fleches('cm', i, D.choix.length) + (c.id ? '<span class="xs mut">stock ' + c.stock + '</span>' : '<button type="button" class="btn sm ghost" data-cx="' + i + '" aria-label="Retirer">×</button>') + '</div>'; }).join('');
        all('[data-cm]').forEach(function (b) { b.onclick = function () { lireCh(); var x = b.dataset.cm.split('|'); bouger(D.choix, +x[0], +x[1]); choix(); }; });
        all('[data-cx]').forEach(function (b) { b.onclick = function () { lireCh(); D.choix.splice(+b.dataset.cx, 1); choix(); }; });
      };
      choix();
      if ($('fa-ca')) $('fa-ca').onclick = function () { lireCh(); if (!D.choix.length && a.stock > 0) toast('Le stock actuel (' + a.stock + ') ira sur ce premier choix'); D.choix.push({ libelle: '', actif: true }); choix(); };
      $('fa-ok').onclick = function () {
        lireCh(); var t = $('fa-t') ? $('fa-t').value : a.type, pas = t === 'passerelle', n = $('fa-n').value.trim(), pr = pas ? 0 : num($('fa-p').value), noms = D.choix.map(function (c) { return c.libelle.toLowerCase(); });
        if (!n) return toast('Nom de l\'article'); if (pr == null || pr < 0) return toast('Prix invalide');
        if (noms.some(function (x, i) { return !x || noms.indexOf(x) !== i; })) return toast('Chaque choix doit avoir un nom différent');
        if (D.choix.some(function (c) { var p = num(c.prixT); return String(c.prixT || '').trim() && (p == null || p < 0); })) return toast('Prix d\'un choix invalide');
        var row = { nom: n, prix: pr, type: t, description: $('fa-d').value.trim() || null, images: D.images, en_boutique: $('fa-e').checked, actif: $('fa-a').checked, stock_mode: pas ? 'illimite' : $('fa-sm').value, rupture: $('fa-ru').value, lien: pas ? lireLien('fa') : null, bouton: pas ? $('fa-b').value.trim() || null : null };
        if ($('fa-cn')) row.choix_nom = $('fa-cn').value.trim() || null; if (neuf) row.ordre = ART.length + 1;
        var ray = all('[data-fr]').filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.fr; }), bt = this; bt.disabled = true;
        (neuf ? q(sb.from('boutique_articles').insert(row).select('id').single()) : q(sb.from('boutique_articles').update(row).eq('id', a.id).select('id').single())).then(function (x) {
          if (!x) throw new Error(); var id = x.id; a.id = id; neuf = false; // si la suite échoue, on ne recrée pas l'article
          // un par un : le premier choix créé reprend le stock existant
          return D.choix.reduce(function (p, c, i) { return p.then(function () { var v = { libelle: c.libelle, prix: num(c.prixT), alerte: String(c.alT || '').trim() === '' ? null : parseInt(c.alT, 10), actif: c.actif !== false, ordre: i + 1 }; return c.id ? q(sb.from('boutique_variantes').update(v).eq('id', c.id)) : q(sb.from('boutique_variantes').insert(Object.assign({ article_id: id }, v)).select('id, stock').single()).then(function (y) { if (y) { c.id = y.id; c.stock = y.stock; } }); }); }, Promise.resolve()).then(function () {
            var plus = ray.filter(function (r) { return lies.indexOf(r) < 0; }), moins = lies.filter(function (r) { return ray.indexOf(r) < 0; });
            return Promise.all([plus.length ? q(sb.from('boutique_article_rayons').upsert(plus.map(function (r) { return { article_id: id, rayon_id: r }; }))) : null, moins.length ? q(sb.from('boutique_article_rayons').delete().eq('article_id', id).in('rayon_id', moins)) : null]);
          });
        }).then(function () { effacer((a.images || []).concat(ajoutees).filter(function (u) { return D.images.indexOf(u) < 0; })); toast('Article enregistré'); fermer(); return charger().then(catalogue); }).catch(function (e) { ko(e); bt.disabled = false; });
      };
    });
  };
  zone.innerHTML = '<div class="skel"></div>';
  charger().then(function () { if (vue === 'vitrine') vitrine(); else catalogue(); }).catch(function (e) { if (window.console) console.warn('boutique', e); zone.innerHTML = '<div class="card empty">Boutique impossible à charger.</div>'; });
};
