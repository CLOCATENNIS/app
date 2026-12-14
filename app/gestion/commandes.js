/* Commandes de la Boutique dans la gestion : articles commandés par les familles (go de Dorian, 08/12/2026).
   Affiché au-dessus des commandes de cartes (cartes.js), avec les mêmes étapes : à payer, à préparer, à remettre, remises, annulées.
   Les droits et les changements d'état sont vérifiés par la base. */
window.CMDA = function (o) {
  'use strict';
  var sb = o.sb, q = o.q, esc = o.esc, all = o.all, toast = o.toast, D = o.droits, dir = o.direction, C = [], L = [], K = [], sel = {};
  var MODES = { especes: 'Espèces', cb: 'Carte', cheque: 'Chèque', virement: 'Virement', autre: 'Autre' };
  var eur = function (n) { return String((+n).toFixed(2)).replace('.', ',') + ' €'; };
  var jour = function (d) { return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
  var ko = function (e) { var m = String((e && e.message) || ''); toast(/payée|autorisé|paiement|préparée|direction|imprimée/.test(m) ? 'Impossible : ' + m : 'Action impossible'); };
  var charger = function () {
    return Promise.all([q(sb.from('boutique_commandes').select('*').in('statut', ['confirmee', 'annulee']).order('confirmee_le', { ascending: false }).limit(400)), q(sb.from('boutique_lignes').select('*').order('created_at').limit(2000)),
      q(sb.from('arena_cartes_commandes').select('id, commande_id, personne_id, items, affiche, statut, total').not('commande_id', 'is', null).limit(1000))]).then(function (r) { C = r[0] || []; L = r[1] || []; K = (r[2] || []).filter(function (x) { return x.commande_id; }); });
  };
  var deC = function (c) { return L.filter(function (l) { return l.commande_id === c.id; }); }, cartesDe = function (c) { return K.filter(function (x) { return x.commande_id === c.id && x.statut !== 'annulee'; }); };
  var nbK = function (x) { return (x.items || []).reduce(function (n, i) { return n + (+i.qte || 1); }, 0); };
  var ETAT = { nouvelle: 'a_preparer', imprimee: 'prete', remise: 'remise', annulee: 'annulee' };
  // commandes à montrer pour une étape
  var liste = function (f) {
    if (f === 'attente') return C.filter(function (c) { return c.statut === 'confirmee' && !c.paye; }).reverse();
    var l = C.filter(function (c) { return (f === 'annulee' ? true : c.statut === 'confirmee' && c.paye) && deC(c).some(function (x) { return x.etat === ETAT[f]; }); });
    return f === 'nouvelle' || f === 'imprimee' ? l.reverse() : l.slice(0, 40);
  };
  var numero = function (id) { var c = C.filter(function (x) { return x.id === id; })[0]; return c ? c.numero : null; };
  var txt = function (l) { return (l.quantite > 1 ? '<b>' + l.quantite + ' ×</b> ' : '') + esc(l.libelle); };
  var tete = function (c) { return '<b>N° ' + c.numero + ' · ' + esc(c.nom) + '</b> · <b>' + eur(c.total) + '</b> ' + (c.statut === 'annulee' ? '<span class="badge">annulée</span>' : c.paye ? '<span class="badge" style="background:#1f9d55;color:#fff">' + (c.paye_mode === 'helloasso' ? 'payé en ligne' : 'payé au club · ' + String(MODES[c.paye_mode] || '').toLowerCase()) + '</span>' : '<span class="badge">paiera au club</span>') + '<span class="mut xs" style="display:block">' + jour(c.confirmee_le || c.created_at) + '</span>'; };
  var afficher = function (f, zone, apres, garder) {
    var l = liste(f), remb = C.filter(function (c) { return +c.a_rembourser > 0 && !c.rembourse_le; }), h = ''; sel = garder || {};
    if (remb.length) h += '<div class="stack" style="gap:6px;border:1px solid var(--ko);border-radius:12px;padding:10px"><b style="color:var(--ko)">À rembourser</b>' + remb.map(function (c) { return '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><span class="small">N° ' + c.numero + ' · ' + esc(c.nom) + ' · <b>' + eur(c.a_rembourser) + '</b>' + (c.paye_mode === 'helloasso' ? ' dans HelloAsso' : '') + '</span>' + (dir ? '<button class="btn sm line" data-car="' + c.id + '">Remboursement fait</button>' : '') + '</div>'; }).join('') + '</div>';
    if (l.length) {
      h += '<b class="small">' + (f === 'attente' ? 'Commandes de la Boutique' : 'Articles') + '</b>' + l.map(function (c) {
        var k = cartesDe(c), li = deC(c).filter(function (x) { return f === 'attente' || x.etat === ETAT[f]; });
        if (f === 'attente') return '<label class="check" style="align-items:flex-start"><input type="checkbox" data-cac="' + c.id + '"><span class="small">' + tete(c) + li.map(function (x) { return '<span style="display:block">' + txt(x) + '</span>'; }).join('') + k.map(function (x) { return '<span style="display:block">' + nbK(x) + ' carte' + (nbK(x) > 1 ? 's' : '') + (x.affiche ? ' + affiche ' + x.affiche : '') + ' CLOC\'ARENA' + (api.palette && api.palette.sur(x.id) ? ' <span class="badge" style="background:#2b6cb0;color:#fff">🖨️ sur la palette</span>' : '') + '</span>'; }).join('') + '</span></label>';
        var act = f === 'nouvelle' ? D.preparer || D.remettre : f === 'imprimee' ? D.remettre : false;
        return '<div class="stack" style="gap:2px;padding:6px 0;border-top:1px solid var(--bd)"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><span class="small">' + tete(c) + '</span>' + (f === 'nouvelle' && D.encaisser && c.paye_mode !== 'helloasso' ? '<button class="btn sm ghost" data-can="' + c.id + '">Pas payé ?</button>' : '') + '</div>' +
          li.map(function (x) { return act ? '<label class="check"><input type="checkbox" data-cal="' + x.id + '"><span class="small">' + txt(x) + '</span></label>' : '<span class="small">' + txt(x) + (x.etat_le ? ' <span class="mut xs">le ' + jour(x.etat_le) + '</span>' : '') + '</span>'; }).join('') + (k.length && f !== 'remise' && f !== 'annulee' ? '<span class="mut xs">Dans la même commande : des cartes CLOC\'ARENA (' + k.map(function (x) { return { nouvelle: 'à imprimer', imprimee: 'prêtes', remise: 'remises' }[x.statut]; }).join(', ') + ')</span>' : '') + '</div>';
      }).join('');
      var B = [];
      if (f === 'attente') { if (D.encaisser) B.push('<select class="f" id="ca-pm" aria-label="Payé comment ?" style="width:auto">' + Object.keys(MODES).map(function (k) { return '<option value="' + k + '">' + MODES[k] + '</option>'; }).join('') + '</select><button class="btn sm ok" data-caa="payer" disabled>Payé au club</button>'); if (D.preparer && api.palette && l.some(function (c) { return cartesDe(c).length; })) B.push('<button class="btn sm ghost" data-caa="palette" disabled>Ajouter à la palette</button>'); if (D.preparer) B.push('<button class="btn sm ghost" data-caa="retirer" disabled>Annuler la commande</button>'); }
      if (f === 'nouvelle') { if (D.preparer) B.push('<button class="btn sm ok" data-caa="prete" disabled>C\'est prêt, prévenir la famille</button>'); if (D.remettre) B.push('<button class="btn sm line" data-caa="remise" disabled>Déjà donné</button>'); if (D.preparer) B.push('<button class="btn sm ghost" data-caa="annulee" disabled>Annuler</button>'); }
      if (f === 'imprimee' && D.remettre) B.push('<button class="btn sm ok" data-caa="remise" disabled>C\'est remis</button>');
      if (B.length) h += '<div class="toolbar" style="margin:0;flex-wrap:wrap">' + B.join('') + '</div>';
    }
    zone.innerHTML = h; zone.hidden = !h;
    var boutons = function () { all('[data-caa]', zone).forEach(function (b) { b.disabled = !Object.keys(sel).length; }); };
    all('[data-cac],[data-cal]', zone).forEach(function (b) { if (sel[b.dataset.cac || b.dataset.cal]) b.checked = true; b.onchange = function () { var i = b.dataset.cac || b.dataset.cal; if (b.checked) sel[i] = 1; else delete sel[i]; boutons(); }; });
    boutons();
    var fait = function (p, m) { return p.then(function (n) { if (m) toast(m); return n; }).catch(ko).then(apres); };
    all('[data-car]', zone).forEach(function (b) { b.onclick = function () { if (confirm('Le remboursement est fait ?')) fait(q(sb.rpc('commande_remboursee', { p_id: b.dataset.car })), 'Noté'); }; });
    all('[data-can]', zone).forEach(function (b) { b.onclick = function () { nonPayee(b.dataset.can, apres); }; });
    all('[data-caa]', zone).forEach(function (b) {
      b.onclick = function () {
        var ids = Object.keys(sel), a = b.dataset.caa; if (!ids.length) return;
        // palette d'impression (14/12) : les cartes de ces commandes, même pas encore payées ; la sélection reste cochée
        if (a === 'palette') { var k = K.filter(function (x) { return sel[x.commande_id] && x.statut !== 'annulee'; }); if (!k.length) { toast('Pas de cartes dans ces commandes'); return; } api.palette.ajouter(k); afficher(f, zone, apres, sel); return; }
        if (a === 'payer') {
          var cs = C.filter(function (c) { return sel[c.id]; }), mode = zone.querySelector('#ca-pm').value, t = cs.reduce(function (n, c) { return n + +c.total; }, 0);
          if (!confirm('Noter ' + eur(t) + ' payés au club (' + MODES[mode].toLowerCase() + ') ?')) return; b.disabled = true;
          // page HelloAsso déjà ouverte : on relit d'abord, pour ne pas encaisser deux fois
          Promise.all(cs.map(function (c) { return (c.paiement_liens || []).length ? sb.functions.invoke('helloasso', { body: { action: 'verifier', panier: c.id } }).then(function (r) { return r.data && r.data.paye ? c.id : null; }).catch(function () { return null; }) : null; })).then(function (d) {
            var deja = cs.filter(function (c) { return d.indexOf(c.id) >= 0; }), reste = cs.filter(function (c) { return d.indexOf(c.id) < 0; });
            if (deja.length) alert('Déjà payé en ligne : ' + deja.map(function (c) { return 'n° ' + c.numero; }).join(', ') + '. Ne pas encaisser une deuxième fois.');
            return reste.length ? q(sb.rpc('commandes_encaisser', { p_ids: reste.map(function (c) { return c.id; }), p_mode: mode })).then(function () { toast('Paiement noté : à préparer maintenant'); }) : null;
          }).catch(ko).then(apres); return;
        }
        if (a === 'retirer') { if (confirm('Annuler ' + (ids.length > 1 ? 'ces commandes' : 'cette commande') + ' ? Les articles reviennent en stock.')) fait(q(sb.rpc('commandes_retirer', { p_ids: ids })), 'Commande annulée'); return; }
        if (a === 'annulee' && !confirm('Annuler ces articles déjà payés ? Ils reviennent en stock et le montant passe dans « À rembourser ».')) return;
        b.disabled = true; fait(q(sb.rpc('lignes_etat', { p_ids: ids, p_etat: a })), { prete: 'C\'est prêt : la famille est prévenue', remise: 'Remis', annulee: 'Annulé : à rembourser' }[a]);
      };
    });
  };
  var nonPayee = function (id, apres) { if (confirm('Paiement noté par erreur ? Toute la commande retourne dans « À payer ».')) q(sb.rpc('commande_non_payee', { p_id: id })).then(function () { toast('Commande remise dans « À payer »'); }).catch(ko).then(apres); };
  var api = { charger: charger, afficher: afficher, compte: function (f) { return liste(f).length; }, numero: numero, nonPayee: nonPayee, palette: null }; // palette : branchée par cartes.js
  return api;
};
