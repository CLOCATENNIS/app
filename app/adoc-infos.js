/* CLOCA Tennis — Infos ADOC (demande de Dorian du 17/12/2026)
   Partagé par l'appli (espace coach) et la gestion.
   - window.ADOC_LIRE_TOUT(XLSX, buf) : toutes les colonnes de la feuille « Détaillé », rangées par groupe ADOC
   - window.ADOC_FICHE(box, personneId, o) : bloc « Infos ADOC » d'un joueur, limité aux groupes que la personne
     connectée a le droit de voir (la base filtre : adoc_infos_lire). o = { sb, q, esc, toast }
   Qui voit / qui modifie : Gestion › Administration › Rôles et accès (lignes « Infos ADOC »). Les familles ne voient rien. */
(function () {
'use strict';

var GROUPES = [
  ['identite', 'Identité'], ['telephones', 'Téléphones et mails'], ['coordonnees', 'Adresse'],
  ['licence', 'Licence'], ['offres', 'Offres'], ['divers', 'Divers']
];
window.ADOC_GROUPES = GROUPES;

// Groupe ADOC (ligne de titres au-dessus des en-têtes) → clé ; téléphones et mails à part
function groupeDe(titre, colonne) {
  var t = String(titre || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  var g = /identit/.test(t) ? 'identite' : /coordonn/.test(t) ? 'coordonnees' : /licence/.test(t) ? 'licence' : /offre/.test(t) ? 'offres' : 'divers';
  if (g === 'coordonnees' && /t[ée]l[ée]phone|e-?mail/i.test(colonne)) g = 'telephones';
  return g;
}
function deux(n) { return n < 10 ? '0' + n : '' + n; }
function texte(v) {
  if (v == null) return '';
  if (v instanceof Date) { var d = new Date(v.getTime() + 12 * 3600e3); return deux(d.getUTCDate()) + '/' + deux(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear(); }
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100).replace('.', ',');
  if (typeof v === 'boolean') return v ? 'Oui' : 'Non';
  return String(v).replace(/\s+/g, ' ').trim();
}
window.ADOC_LIRE_TOUT = function (XLSX, buf) {
  var wb = XLSX.read(buf, { type: 'array', cellDates: true });
  var ws = wb.Sheets['Détaillé'] || wb.Sheets[wb.SheetNames.filter(function (n) { return /d.taill/i.test(n); })[0]] || wb.Sheets[wb.SheetNames[0]];
  var rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
  var hi = -1; for (var i = 0; i < Math.min(rows.length, 6); i++) { if (rows[i].indexOf('Licence') >= 0 && rows[i].indexOf('Nom') >= 0) { hi = i; break; } }
  if (hi < 0) throw new Error('format');
  var H = rows[hi], T = hi > 0 ? rows[hi - 1] : [], titre = 'Divers', vus = {}, colonnes = [];
  H.forEach(function (h, j) {
    if (T[j]) titre = T[j];
    var nom = texte(h); if (!nom) { colonnes.push(null); return; }
    vus[nom] = (vus[nom] || 0) + 1;
    if (vus[nom] > 1) nom = nom + (vus[nom] === 2 ? ' (suite)' : ' (' + vus[nom] + ')');
    colonnes.push({ nom: nom, groupe: groupeDe(titre, nom), ordre: j });
  });
  var iLic = H.indexOf('Licence'), iNom = H.indexOf('Nom');
  var lignes = rows.slice(hi + 1).filter(function (r) { return r[iNom] && r[iLic]; }).map(function (r) {
    var infos = {};
    colonnes.forEach(function (c, j) { if (!c) return; var v = texte(r[j]); if (v) infos[c.nom] = v; });
    return { licence: String(r[iLic]).trim(), infos: infos };
  });
  return { colonnes: colonnes.filter(Boolean), lignes: lignes };
};

var STYLE = '.adx-t{font-size:12px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--mut,#667);margin:18px 0 8px}.adx{display:flex;flex-direction:column;gap:8px}.adx details{border:1px solid var(--line,#e3e8ee);border-radius:12px;padding:8px 12px;background:var(--card,#fff)}' +
  '.adx summary{cursor:pointer;font-weight:700;font-size:14px}.adx .r{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;padding:7px 0;border-top:1px solid var(--line,#eef1f4);font-size:14px}' +
  '.adx .r:first-of-type{border-top:0}.adx .k{color:var(--mut,#667);font-size:12.5px;min-width:38%}.adx .v{flex:1;text-align:right;word-break:break-word}.adx .tag{display:inline-block;font-size:11px;font-weight:600;padding:1px 7px;border-radius:8px;background:#fff1d6;color:#7a4b00;margin-left:6px}' +
  '.adx .ec{background:#fde2e2;color:#8a1c1c}.adx button.l{background:none;border:0;color:var(--ac,#1a5fb4);font-size:12.5px;font-weight:600;cursor:pointer;padding:2px 0 0}' +
  '.adx input{width:100%;font:inherit;padding:6px 8px;border:1px solid var(--bd,#cfd6de);border-radius:8px}.adx .bt{display:flex;gap:8px;justify-content:flex-end;margin-top:6px;flex-wrap:wrap}' +
  '.adx .bt button{font:inherit;font-size:13px;font-weight:600;border-radius:8px;padding:5px 10px;cursor:pointer;border:1px solid var(--bd,#cfd6de);background:#fff}.adx .bt button.p{background:var(--ac,#1a5fb4);border-color:var(--ac,#1a5fb4);color:#fff}' +
  '.adx .mu{color:var(--mut,#667);font-size:12px}';
function style() { if (document.getElementById('adx-style')) return; var s = document.createElement('style'); s.id = 'adx-style'; s.textContent = STYLE; document.head.appendChild(s); }

window.ADOC_FICHE = function (box, personneId, o) {
  if (!box) return;
  style();
  var esc = o.esc, q = o.q, sb = o.sb;
  Promise.all([q(sb.rpc('adoc_droits')), q(sb.rpc('adoc_infos_lire', { p_personne: personneId }))]).then(function (r) {
    var droits = r[0] || {}, d = r[1];
    if (!d) { box.innerHTML = ''; return; }   // aucun groupe autorisé : rien à montrer
    var infos = d.infos || [], ouvert = {};
    var dessiner = function () {
      var html = '<div class="adx-t">Infos ADOC</div><div class="adx">';
      if (!infos.length) html += '<span class="mu">' + (d.importe_le ? 'Aucune info ADOC à afficher pour ce joueur.' : 'Pas encore d\'infos ADOC : elles arrivent avec la prochaine mise à jour ADOC.') + '</span>';
      GROUPES.forEach(function (g) {
        var l = infos.filter(function (x) { return x.groupe === g[0]; }); if (!l.length) return;
        var nbEc = l.filter(function (x) { return x.ecart; }).length;
        html += '<details' + (g[0] === 'identite' || g[0] === 'telephones' || nbEc ? ' open' : '') + '><summary>' + esc(g[1]) + (nbEc ? ' <span class="tag ec">' + nbEc + ' écart' + (nbEc > 1 ? 's' : '') + '</span>' : '') + '</summary>' +
          l.map(function (x) {
            var i = infos.indexOf(x), modif = droits.modifier && !x.fiche;
            if (ouvert[i]) return '<div class="r" style="display:block"><div class="k">' + esc(x.nom) + '</div><input id="adx-in-' + i + '" value="' + esc(x.valeur || '') + '" maxlength="500">' +
              '<div class="bt"><button data-adx-no="' + i + '">Annuler</button><button class="p" data-adx-ok="' + i + '">Enregistrer</button></div></div>';
            return '<div class="r"><span class="k">' + esc(x.nom) + '</span><span class="v">' + (x.valeur ? esc(x.valeur) : '<span class="mu">—</span>') +
              (x.ecart ? '<span class="tag ec">ADOC : ' + esc(x.adoc || 'vide') + '</span>' : x.modifie ? '<span class="tag" title="Valeur d\'ADOC : ' + esc(x.adoc || 'vide') + '">modifié dans l\'appli</span>' : '') +
              (x.ecart && droits.modifier ? '<div class="bt"><button data-adx-g="' + i + '">Garder l\'appli</button><button class="p" data-adx-a="' + i + '">Prendre ADOC</button></div>' : '') +
              (modif && !x.ecart ? '<br><button class="l" data-adx-m="' + i + '">Modifier</button>' : '') + '</span></div>';
          }).join('') + '</details>';
      });
      html += '<span class="mu">' + (d.importe_le ? 'Dernière mise à jour ADOC : ' + new Date(d.importe_le).toLocaleDateString('fr-FR') + '. ' : '') + 'Visible selon les rôles réglés dans « Rôles et accès ».</span></div>';
      box.innerHTML = html;
      var tous = function (s) { return Array.prototype.slice.call(box.querySelectorAll(s)); };
      tous('[data-adx-m]').forEach(function (b) { b.onclick = function () { ouvert[b.dataset.adxM] = true; dessiner(); var f = document.getElementById('adx-in-' + b.dataset.adxM); if (f) f.focus(); }; });
      tous('[data-adx-no]').forEach(function (b) { b.onclick = function () { delete ouvert[b.dataset.adxNo]; dessiner(); }; });
      tous('[data-adx-ok]').forEach(function (b) { b.onclick = function () {
        var i = +b.dataset.adxOk, x = infos[i], v = document.getElementById('adx-in-' + i).value.trim(); b.disabled = true;
        q(sb.rpc('adoc_info_modifier', { p_personne: personneId, p_colonne: x.nom, p_valeur: v })).then(function () { o.toast('Enregistré'); window.ADOC_FICHE(box, personneId, o); })
          .catch(function () { o.toast('Enregistrement impossible'); b.disabled = false; });
      }; });
      var trancher = function (i, garder) {
        q(sb.rpc('adoc_ecart_trancher', { p_personne: personneId, p_colonne: infos[i].nom, p_garder: garder })).then(function () { o.toast(garder ? 'Valeur de l\'appli gardée' : 'Valeur d\'ADOC reprise'); window.ADOC_FICHE(box, personneId, o); })
          .catch(function () { o.toast('Enregistrement impossible'); });
      };
      tous('[data-adx-g]').forEach(function (b) { b.onclick = function () { trancher(+b.dataset.adxG, true); }; });
      tous('[data-adx-a]').forEach(function (b) { b.onclick = function () { trancher(+b.dataset.adxA, false); }; });
    };
    dessiner();
  }).catch(function () { box.innerHTML = ''; });
};
})();
