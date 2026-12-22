/* CLOCA Tennis — Liens de discussion des groupes (demande de Dorian du 22/12/2026)
   Même écran que Second Service. Partagé par l'appli (Messages, page d'un groupe) et la gestion (fiche d'un groupe).
   - LiensGroupe.normaliser(texte) : adresse https propre, ou '' si elle n'est pas valable
   - LiensGroupe.service(adresse)  : { nom, numeros } (numeros : les membres y voient les numéros de téléphone)
   - LiensGroupe.editer(box, groupeId, o) : liste + ajout / modification. o = { sb, q, esc, toast, zone (bloc caché, montré à qui a le droit), apres }
     La base décide qui y a droit (direction : tous les groupes ; coach : ses groupes) ; sinon la zone reste vide. */
(function (g) {
'use strict';
var SERVICES = [
  [/(^|\.)(whatsapp\.com|wa\.me)$/, 'WhatsApp', true],
  [/(^|\.)(discord\.gg|discord\.com)$/, 'Discord', false],
  [/(^|\.)(t\.me|telegram\.me|telegram\.org)$/, 'Telegram', false],
  [/(^|\.)signal\.(group|me|org)$/, 'Signal', false],
  [/(^|\.)(messenger\.com|m\.me|facebook\.com)$/, 'Messenger', false]
];
// Même règle que la base (contrainte de groupe_liens.adresse)
var VALIDE = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+([/?#][^\s<>"']*)?$/i;
function normaliser(t) {
  t = String(t || '').trim();
  if (t && !/^[a-z][a-z0-9+.-]*:/i.test(t)) t = 'https://' + t;
  t = t.replace(/^http:\/\//i, 'https://');
  return t.length <= 500 && VALIDE.test(t) ? t : '';
}
function service(adresse) {
  var h = (/^https:\/\/([^/?#]+)/i.exec(String(adresse || '')) || [])[1] || '';
  h = h.toLowerCase();
  for (var i = 0; i < SERVICES.length; i++) if (SERVICES[i][0].test(h)) return { nom: SERVICES[i][1], numeros: SERVICES[i][2] };
  return { nom: h.replace(/^www\./, ''), numeros: false };
}
function editer(box, gid, o) {
  if (!box) return;
  var q = o.q, sb = o.sb, esc = o.esc, E = { l: [], f: null };
  var un = function (s) { return box.querySelector(s); };
  var tous = function (s, f) { Array.prototype.forEach.call(box.querySelectorAll(s), f); };
  var charger = function () {
    return q(sb.from('groupe_liens').select('id, nom, adresse, pour, jeunes, actif, created_at').eq('groupe_id', gid).order('created_at')).then(function (l) { E.l = l || []; dessiner(); });
  };
  var fini = function (msg) { o.toast(msg); E.f = null; return charger().then(function () { if (o.apres) o.apres(); }); };
  var form = function (x) {
    return '<div class="stack" style="gap:10px;padding:12px;border-radius:12px;background:var(--soft)">' +
      '<label class="small stack" style="gap:4px">Lien du groupe de discussion<input class="f" data-lg="adresse" type="url" inputmode="url" autocapitalize="off" maxlength="500" placeholder="https://chat.whatsapp.com/…" value="' + esc(x.adresse || '') + '"></label>' +
      '<label class="small stack" style="gap:4px">Nom affiché<input class="f" data-lg="nom" maxlength="60" placeholder="Ex. WhatsApp des parents" value="' + esc(x.nom || '') + '"></label>' +
      '<label class="small stack" style="gap:4px">Qui le voit<select class="f" data-lg="pour"><option value="membres">Les familles et joueurs du groupe</option><option value="encadrement"' + (x.pour === 'encadrement' ? ' selected' : '') + '>Les coachs du groupe et la direction</option></select></label>' +
      '<label class="small" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-lg="jeunes"' + (x.jeunes ? ' checked' : '') + ' style="margin-top:3px"><span>Visible aussi par les jeunes qui ont leur propre compte<br><span class="mut xs">Décoché : seuls leurs parents le voient.</span></span></label>' +
      '<label class="small" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-lg="actif"' + (x.actif === false ? '' : ' checked') + '>Visible dans l\'appli</label>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" data-lg="ok">Enregistrer le lien</button><button type="button" class="btn line" data-lg="annuler">Annuler</button>' +
      (x.id ? '<button type="button" class="btn line" data-lg="suppr" style="color:var(--ko)">Supprimer</button>' : '') + '</div></div>';
  };
  var dessiner = function () {
    box.innerHTML = '<div class="stack" style="gap:8px">' + (E.l.length ? E.l.map(function (x) {
      if (E.f && E.f.id === x.id) return form(x);
      return '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--bd)"><span style="min-width:0"><b>' + esc(x.nom) + '</b><br><span class="mut xs">' + esc(service(x.adresse).nom) + ' · ' +
        (x.pour === 'encadrement' ? 'coachs et direction' : 'familles et joueurs') + (x.jeunes ? ' · jeunes inclus' : '') + (x.actif ? '' : ' · <b>masqué</b>') + '</span></span><button type="button" class="btn sm line" data-lgm="' + x.id + '" style="flex:none;width:auto;padding:0 14px" aria-label="Modifier ' + esc(x.nom) + '">Modifier</button></div>';
    }).join('') : (E.f ? '' : '<span class="mut small">Aucun lien. Facultatif : WhatsApp, Discord, Telegram, Signal ou autre.</span>')) +
      (E.f && !E.f.id ? form(E.f) : E.f ? '' : '<button type="button" class="btn line" data-lg="plus">Ajouter un lien</button>') +
      '<span class="mut xs">Les entrées et sorties se gèrent dans le groupe externe : quelqu\'un qui quitte le club doit aussi y être retiré.</span></div>';
    tous('[data-lgm]', function (b) { b.onclick = function () { E.f = E.l.filter(function (x) { return x.id === b.dataset.lgm; })[0]; dessiner(); }; });
    if (un('[data-lg="plus"]')) un('[data-lg="plus"]').onclick = function () { E.f = {}; dessiner(); un('[data-lg="adresse"]').focus(); };
    if (!E.f) return;
    un('[data-lg="annuler"]').onclick = function () { E.f = null; dessiner(); };
    un('[data-lg="ok"]').onclick = function () {
      var b = this, a = normaliser(un('[data-lg="adresse"]').value);
      if (!a) return o.toast('Lien non valable : colle l\'adresse complète, qui commence par https://');
      var row = { adresse: a, nom: un('[data-lg="nom"]').value.trim() || service(a).nom.slice(0, 60), pour: un('[data-lg="pour"]').value, jeunes: un('[data-lg="jeunes"]').checked, actif: un('[data-lg="actif"]').checked };
      b.disabled = true;
      (E.f.id ? q(sb.from('groupe_liens').update(row).eq('id', E.f.id)) : q(sb.from('groupe_liens').insert(Object.assign({ groupe_id: gid }, row))))
        .then(function () { return fini('Lien enregistré'); }).catch(function () { b.disabled = false; o.toast('Enregistrement impossible'); });
    };
    if (un('[data-lg="suppr"]')) un('[data-lg="suppr"]').onclick = function () {
      if (!confirm('Supprimer le lien « ' + E.f.nom + ' » de l\'appli ?\n\nLe groupe externe, lui, n\'est pas supprimé.')) return;
      q(sb.from('groupe_liens').delete().eq('id', E.f.id)).then(function () { return fini('Lien supprimé'); }).catch(function () { o.toast('Suppression impossible'); });
    };
  };
  q(sb.rpc('groupe_liens_droit', { p_groupe: gid })).then(function (ok) {
    if (ok !== true) return;
    return charger().then(function () { if (o.zone) o.zone.style.display = ''; });
  }).catch(function () { });
}
g.LiensGroupe = { normaliser: normaliser, service: service, editer: editer };
})(typeof window !== 'undefined' ? window : globalThis);
