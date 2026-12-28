/* Gestion des Souvenirs du club (13/12/2026) : dossiers et sous-dossiers, qui les voit, envois, validations, réglages.
   Appelé par admin.js (module « souvenirs »). Les envois et suppressions passent par la fonction serveur (SOUV_OUTILS, ../souvenirs.js).
   Les droits sont vérifiés par la base : module « souvenirs » de Rôles et accès ; réglages : équipe du club. */
window.SOUVG = function (zone, o) {
  'use strict';
  var sb = o.sb, q = o.q, esc = o.esc, $ = o.$, all = o.all, toast = o.toast, O = window.SOUV_OUTILS;
  if (!O) { zone.innerHTML = '<div class="card empty">Module indisponible : recharge la page.</div>'; return; }
  var DOS = [], GRP = {}, RES = {}, REG = {}, MED = [], SEL = [], DEM = [];
  var VALIDEURS = [['bureau', 'Bureau'], ['enseignant', 'Enseignants'], ['coach', 'Coachs'], ['accueil', 'Accueil']];
  var DUREES = [[30, '1 mois'], [90, '3 mois'], [180, '6 mois'], [365, '1 an'], [730, '2 ans'], [0, 'Toujours (pas de suppression)']];
  var onglet = 'dossiers', envoi = false;
  if (o.id === 'demandes') { o.id = null; if (o.decide) onglet = 'demandes'; } // lien des notifications : #/souvenirs/demandes
  var regDef = function () { return Object.assign({ duree_jours: 365, participation: false, validation: true, validateurs: ['direction'], video_max_min: 3, rappel_jours: 7 }, REG); };
  var ico = function (p, t) { return '<svg width="' + (t || 18) + '" height="' + (t || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var CAM = '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>';
  var jourFr = function (iso) { return iso ? new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
  var dansJours = function (n) { var d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  var ko = function (e) { toast(e && e.message && !/JWT|fetch/i.test(e.message) ? e.message : 'Action impossible, réessaie'); };

  function charger() {
    return Promise.all([
      q(sb.from('souvenirs_dossiers').select('*').order('ordre').order('cree_le', { ascending: false })),
      q(sb.from('souvenirs_dossier_groupes').select('dossier_id, groupe_id')),
      q(sb.rpc('souv_resume')),
      q(sb.from('reglages_publics').select('valeur').eq('cle', 'souvenirs').maybeSingle()).catch(function () { return null; }),
      o.chargerGroupes().catch(function () { }),
      o.decide ? q(sb.rpc('souv_demandes_liste')).catch(function () { return []; }) : []
    ]).then(function (r) {
      DEM = Array.isArray(r[5]) ? r[5] : [];
      DOS = r[0] || []; GRP = {}; RES = {};
      (r[1] || []).forEach(function (x) { (GRP[x.dossier_id] = GRP[x.dossier_id] || []).push(x.groupe_id); });
      (r[2] || []).forEach(function (x) { RES[x.dossier_id] = x; });
      REG = (r[3] && r[3].valeur) || {};
    });
  }
  function dos(id) { return DOS.filter(function (d) { return d.id === id; })[0] || null; }
  function enfants(id) { return DOS.filter(function (d) { return (d.parent_id || null) === (id || null); }); }
  function descendants(id) { var l = []; enfants(id).forEach(function (d) { l.push(d.id); l = l.concat(descendants(d.id)); }); return l; }
  function arbre(id, prof) { var l = []; enfants(id).forEach(function (d) { l.push({ d: d, p: prof || 0 }); l = l.concat(arbre(d.id, (prof || 0) + 1)); }); return l; }
  // Dossiers repliables dans la liste : seuls les dossiers principaux sont visibles, un appui déplie les sous-dossiers.
  // Les dossiers ouverts sont retenus sur cet appareil.
  var OUV = (function () { try { return JSON.parse(localStorage.getItem('souvg-ouverts') || '[]') || []; } catch (e) { return []; } })();
  function estOuvert(id) { return OUV.indexOf(id) >= 0; }
  function ouvrirDos(ids, ouvrir) {
    ids.forEach(function (id) { var i = OUV.indexOf(id); if (ouvrir && i < 0) OUV.push(id); if (!ouvrir && i >= 0) OUV.splice(i, 1); });
    try { localStorage.setItem('souvg-ouverts', JSON.stringify(OUV)); } catch (e) { }
  }
  function arbreOuvert(id, prof) { var l = []; enfants(id).forEach(function (d) { l.push({ d: d, p: prof }); if (estOuvert(d.id)) l = l.concat(arbreOuvert(d.id, prof + 1)); }); return l; }
  function aValiderSous(id) { return descendants(id).reduce(function (s, k) { return s + ((RES[k] || {}).a_valider || 0); }, 0); }
  function chemin(d) { var l = [], x = d, n = 0; while (x && x.parent_id && n++ < 20) { x = dos(x.parent_id); if (x) l.unshift(x); } return l; }
  function nomG(id) { var g = (o.groupes() || []).filter(function (x) { return x.id === id; })[0]; return g ? String(g.nom).replace("CLOC'ARENA ", '') : '?'; }
  function cibleTxt(d) {
    if (d.cible === 'club') return 'Tout le club';
    if (d.cible === 'parent') { var p = dos(d.parent_id); return p ? 'Comme « ' + p.titre + ' »' : 'Comme le dossier parent'; }
    var g = GRP[d.id] || [];
    return g.length ? g.slice(0, 3).map(nomG).join(', ') + (g.length > 3 ? ' +' + (g.length - 3) : '') : '⚠️ Aucun groupe : personne ne le voit';
  }
  function badges(d) {
    var r = RES[d.id] || {}, b = [];
    b.push(d.publie ? '<span class="badge" style="background:#e3efe6;color:#1f6f4a">Publié' + (d.publie_le ? ' le ' + jourFr(d.publie_le.slice(0, 10)) : '') + '</span>' : '<span class="badge" style="background:#efe6f6;color:#6b3fa0">Brouillon</span>');
    b.push('<span class="badge">' + esc(cibleTxt(d)) + '</span>');
    if (d.participation) b.push('<span class="badge">Participation' + (d.validation ? ' avec validation' : ' libre') + '</span>');
    b.push(d.expire_le ? '<span class="badge">Supprimé le ' + jourFr(d.expire_le) + '</span>' : '<span class="badge">Conservé</span>');
    if (!d.demande_acces && d.cible === 'groupes') b.push('<span class="badge">Sans demande d\'accès</span>');
    if (!d.telechargement) b.push('<span class="badge">Sans téléchargement</span>');
    if (r.a_valider) b.push('<span class="badge b-ac">' + r.a_valider + ' à valider</span>');
    return b.join(' ');
  }
  function compte(d) { var r = RES[d.id] || {}; return (r.nb_photos || 0) + ' photo' + (r.nb_photos > 1 ? 's' : '') + ' · ' + (r.nb_videos || 0) + ' vidéo' + (r.nb_videos > 1 ? 's' : ''); }
  function vignetteDossier(d, t) {
    var c = (RES[d.id] || {}).couverture;
    return '<span class="souv-couv" style="width:' + t + 'px;height:' + t + 'px;aspect-ratio:auto;border-radius:12px;flex:none">' + (c ? '<img data-souv="' + esc(c) + '" alt="">' : ico(CAM, 26)) + '</span>';
  }
  function aValiderTotal() { return Object.keys(RES).reduce(function (s, k) { return s + (RES[k].a_valider || 0); }, 0); }

  // ---------- Liste des dossiers ----------
  function vueListe() {
    var n = aValiderTotal(), nd = DEM.filter(function (x) { return x.statut === 'attente'; }).length;
    var tabs = '<div class="chips" style="margin:0 0 14px"><button class="chip' + (onglet === 'dossiers' ? ' on' : '') + '" data-ong="dossiers">Dossiers</button><button class="chip' + (onglet === 'valider' ? ' on' : '') + '" data-ong="valider">À valider' + (n ? ' <span class="nb">' + n + '</span>' : '') + '</button>' +
      (o.decide ? '<button class="chip' + (onglet === 'demandes' ? ' on' : '') + '" data-ong="demandes">Demandes d\'accès' + (nd ? ' <span class="nb">' + nd + '</span>' : '') + '</button>' : '') +
      (o.direction ? '<button class="chip' + (onglet === 'reglages' ? ' on' : '') + '" data-ong="reglages">Réglages</button>' : '') + '</div>';
    if (onglet === 'reglages') return tabs + '<div id="sg-c"></div>';
    if (onglet === 'demandes') return tabs + vueDemandes();
    if (onglet === 'valider') return tabs + '<div id="sg-c"><div class="skel"></div></div>';
    var l = arbreOuvert(null, 0), plis = DOS.filter(function (d) { return enfants(d.id).length; }), toutOuvert = plis.length && plis.every(function (d) { return estOuvert(d.id); });
    return tabs + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px"><button class="btn" id="sg-new">' + ico('<path d="M12 5v14M5 12h14"/>') + ' Nouveau dossier</button>' +
      (plis.length ? '<button class="btn ghost" id="sg-tout">' + (toutOuvert ? 'Tout replier' : 'Tout déplier') + '</button>' : '') + '</div>' +
      (l.length ? '<div class="stack" style="gap:8px">' + l.map(function (x) {
        var d = x.d, n = enfants(d.id).length, ouvert = estOuvert(d.id), sousVal = n && !ouvert ? aValiderSous(d.id) : 0;
        var pli = n ? '<button class="sg-pli" data-pli="' + d.id + '" aria-expanded="' + ouvert + '" aria-label="' + (ouvert ? 'Replier' : 'Déplier') + ' « ' + esc(d.titre) + ' »" style="flex:none;width:34px;height:34px;border-radius:10px;border:1px solid var(--bd);background:' + (ouvert ? 'var(--soft)' : 'none') + ';color:inherit;cursor:pointer;display:grid;place-items:center;padding:0">' + ico('<path d="M9 6l6 6-6 6"/>', 18).replace('<svg ', '<svg style="transition:transform .15s;transform:rotate(' + (ouvert ? 90 : 0) + 'deg)" ') + '</button>' : '<span style="flex:none;width:34px"></span>';
        var titre = '<b>' + esc(d.titre) + '</b> <span class="mut xs">' + (n ? n + ' sous-dossier' + (n > 1 ? 's' : '') + ' · ' : '') + compte(d) + '</span>';
        return '<div class="card" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:10px 12px;margin-left:' + Math.min(x.p, 4) * 18 + 'px' + (x.p ? ';border-left:3px solid var(--ac)' : '') + '">' + pli + vignetteDossier(d, x.p ? 48 : 60) +
          '<div style="flex:1 1 160px;min-width:0" class="stack">' + (n ? '<button type="button" data-pli="' + d.id + '" style="background:none;border:0;padding:0;font:inherit;color:inherit;text-align:left;cursor:pointer">' + titre + '</button>' : '<a href="#/souvenirs/' + d.id + '" style="color:inherit;text-decoration:none">' + titre + '</a>') +
          '<div style="display:flex;flex-wrap:wrap;gap:4px">' + badges(d) + (sousVal ? '<span class="badge b-ac">' + sousVal + ' à valider dans les sous-dossiers</span>' : '') + '</div></div>' +
          '<div class="chips" style="flex:none;margin-left:auto"><a class="btn sm" href="#/souvenirs/' + d.id + '">Ouvrir</a><button class="btn sm ghost" data-sous="' + d.id + '" title="Créer un sous-dossier">+ Sous-dossier</button><button class="btn sm ghost" data-mod="' + d.id + '" aria-label="Modifier">✏️</button></div></div>';
      }).join('') + '</div>' : '<div class="card empty stack" style="gap:6px;text-align:center"><b>Aucun dossier pour l\'instant</b><span class="mut small">Crée un dossier par événement (Fête de Noël, Stage d\'hiver…), puis des sous-dossiers si besoin (Jeux, Tombola, Photos, Vidéos…).</span></div>');
  }
  function lierListe() {
    all('[data-ong]', zone).forEach(function (b) { b.onclick = function () { onglet = b.dataset.ong; dessiner(); }; });
    if ($('sg-new')) $('sg-new').onclick = function () { formulaire(null, null); };
    if ($('sg-tout')) $('sg-tout').onclick = function () { var l = DOS.filter(function (d) { return enfants(d.id).length; }).map(function (d) { return d.id; }); ouvrirDos(l, !l.every(estOuvert)); dessiner(); };
    // Replier un dossier replie aussi ses sous-dossiers : à la réouverture, on repart d'un niveau propre
    all('[data-pli]', zone).forEach(function (b) { b.onclick = function () { var id = b.dataset.pli; if (estOuvert(id)) ouvrirDos([id].concat(descendants(id)), false); else ouvrirDos([id], true); dessiner(); }; });
    all('[data-sous]', zone).forEach(function (b) { b.onclick = function () { formulaire(null, b.dataset.sous); }; });
    all('[data-mod]', zone).forEach(function (b) { b.onclick = function () { formulaire(dos(b.dataset.mod)); }; });
    if (onglet === 'reglages') vueReglages($('sg-c'));
    if (onglet === 'valider') vueAValider($('sg-c'));
    all('[data-dem]', zone).forEach(function (b) {
      b.onclick = function () {
        var x = b.dataset.dem.split('|'), d = DEM.filter(function (y) { return y.id === x[0]; })[0], ok = x[1] === '1';
        if (!d) return;
        if (!ok && d.statut === 'acceptee' && !confirm('Retirer à ' + d.nom + ' l\'accès au dossier « ' + d.titre + ' » ?')) return;
        b.disabled = true;
        q(sb.rpc('souv_repondre', { p_demande: d.id, p_ok: ok })).then(function (s) { toast(s === 'acceptee' ? 'Accès accordé, notification envoyée à ' + d.nom : s === 'retiree' ? 'Accès retiré' : 'Demande refusée'); tout(); }).catch(function (e) { b.disabled = false; ko(e); });
      };
    });
  }

  // ---------- Demandes d'accès (direction sportive) ----------
  function vueDemandes() {
    var att = DEM.filter(function (x) { return x.statut === 'attente'; }), acc = DEM.filter(function (x) { return x.statut === 'acceptee'; }), non = DEM.filter(function (x) { return x.statut === 'refusee' || x.statut === 'retiree'; });
    var ligne = function (x, boutons) {
      return '<div class="card" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 14px"><div class="stack" style="flex:1 1 220px;min-width:0;gap:3px">' +
        '<span><b>' + esc(x.nom) + '</b> → <a href="#/souvenirs/' + x.dossier_id + '">' + esc(x.titre) + '</a></span>' +
        (x.motif ? '<span class="small">« ' + esc(x.motif) + ' »</span>' : '<span class="small mut">Sans motif</span>') +
        '<span class="xs mut">' + (x.famille ? esc(x.famille) + (x.groupes ? ' · ' + esc(x.groupes) : ' · aucun groupe') + ' · ' : '') + (x.statut === 'attente' ? 'demandé le ' + jourFr(x.cree_le.slice(0, 10)) : (x.statut === 'acceptee' ? 'accepté le ' : x.statut === 'retiree' ? 'accès retiré le ' : 'refusé le ') + jourFr((x.traite_le || x.cree_le).slice(0, 10))) + '</span></div>' +
        '<div class="chips" style="flex:none">' + boutons + '</div></div>';
    };
    var titre = function (t, n) { return '<h3 style="margin:18px 0 8px">' + t + ' <span class="mut small">' + n + '</span></h3>'; };
    return (att.length ? '<div class="stack" style="gap:8px">' + att.map(function (x) { return ligne(x, '<button class="btn sm" data-dem="' + x.id + '|1" style="background:var(--ok)">✓ Accepter</button><button class="btn sm ghost" data-dem="' + x.id + '|0">✗ Refuser</button>'); }).join('') + '</div>'
      : '<div class="card empty mut">Aucune demande en attente. Les adhérents peuvent demander l\'accès à tous les dossiers réservés à des groupes, sauf ceux où l\'option est décochée.</div>') +
      (acc.length ? titre('Accès accordés', acc.length) + '<div class="stack" style="gap:8px">' + acc.map(function (x) { return ligne(x, '<button class="btn sm ghost" data-dem="' + x.id + '|0" style="color:var(--ko)">Retirer l\'accès</button>'); }).join('') + '</div>' : '') +
      (non.length ? titre('Refusés ou retirés', non.length) + '<div class="stack" style="gap:8px">' + non.map(function (x) { return ligne(x, '<button class="btn sm ghost" data-dem="' + x.id + '|1">Accepter finalement</button>'); }).join('') + '</div>' : '');
  }

  // ---------- Créer / modifier un dossier ----------
  function formulaire(d, parentId) {
    var R = regDef(), neuf = !d, interdits = d ? [d.id].concat(descendants(d.id)) : [];
    var v = d ? Object.assign({}, d) : { titre: '', description: '', parent_id: parentId || null, cible: parentId ? 'parent' : 'groupes', demande_acces: true, telechargement: true, participation: !!R.participation, validation: R.validation !== false, validateurs: (R.validateurs || ['direction']).slice(), expire_le: R.duree_jours ? dansJours(+R.duree_jours) : null };
    var sel = (d && GRP[d.id] || []).slice();
    var options = arbre(null).filter(function (x) { return interdits.indexOf(x.d.id) < 0; }).map(function (x) { return '<option value="' + x.d.id + '"' + (v.parent_id === x.d.id ? ' selected' : '') + '>' + '— '.repeat(x.p) + esc(x.d.titre) + '</option>'; }).join('');
    var duree = '<select class="f" id="sf-duree">' + (d ? '<option value="garder" selected>' + (d.expire_le ? 'Garder : supprimé le ' + jourFr(d.expire_le) : 'Garder : conservé') + '</option>' : '') +
      DUREES.map(function (x) { return '<option value="' + x[0] + '"' + (!d && +R.duree_jours === x[0] ? ' selected' : '') + '>' + (x[0] ? 'Supprimer dans ' + x[1] + ' (le ' + jourFr(dansJours(x[0])) + ')' : x[1]) + '</option>'; }).join('') + '<option value="date">Choisir une date…</option></select><input class="f" type="date" id="sf-date" min="' + dansJours(1) + '" hidden style="margin-top:6px">';
    var html = '<div class="stack" style="gap:14px">' +
      '<label class="l">Nom du dossier<input class="f" id="sf-titre" maxlength="80" value="' + esc(v.titre) + '" placeholder="Ex. Fête de Noël 2026, Jeux, Tombola…"></label>' +
      '<label class="l">Petit texte (facultatif)<textarea class="f" id="sf-desc" maxlength="500" rows="2" placeholder="Ex. Merci à tous les bénévoles !">' + esc(v.description || '') + '</textarea></label>' +
      '<label class="l">Rangé dans<select class="f" id="sf-parent"><option value="">Aucun : dossier principal</option>' + options + '</select></label>' +
      '<div class="stack" style="gap:6px"><b class="small">Qui voit ce dossier ?</b><div class="chips" id="sf-cible">' +
      '<label class="chip" data-cp="parent"><input type="radio" name="sf-cible" value="parent" style="display:none">Comme le dossier parent</label>' +
      '<label class="chip"><input type="radio" name="sf-cible" value="club" style="display:none">Tout le club</label>' +
      '<label class="chip"><input type="radio" name="sf-cible" value="groupes" style="display:none">Groupes choisis</label></div>' +
      '<div id="sf-grp"' + (v.cible === 'groupes' ? '' : ' hidden') + '>' + o.choixGroupes(sel, 'sf-g') +
      '<label class="check" style="margin-top:10px"><input type="checkbox" id="sf-dem"' + (v.demande_acces ? ' checked' : '') + '> Les autres adhérents peuvent demander l\'accès</label>' +
      '<span class="xs mut" style="display:block;padding-left:26px">Ils voient le nom du dossier avec un cadenas, jamais les photos. La direction sportive accepte ou refuse chaque demande. Décoche pour cacher complètement le dossier.</span></div>' +
      '<span class="xs mut">Les parents voient les dossiers de leurs enfants. Les coachs voient ceux de leurs groupes. Un sous-dossier n\'est visible que si son dossier parent l\'est aussi.</span></div>' +
      '<div class="stack" style="gap:8px"><b class="small">Options</b>' +
      '<label class="check"><input type="checkbox" id="sf-tel"' + (v.telechargement ? ' checked' : '') + '> Les familles peuvent télécharger les photos et vidéos</label>' +
      '<label class="check"><input type="checkbox" id="sf-part"' + (v.participation ? ' checked' : '') + '> Les membres peuvent ajouter leurs propres photos et vidéos</label>' +
      '<div id="sf-partz" class="stack" style="gap:6px;padding-left:26px"' + (v.participation ? '' : ' hidden') + '>' +
      '<label class="check"><input type="checkbox" id="sf-val"' + (v.validation ? ' checked' : '') + '> Validation avant publication</label>' +
      '<div id="sf-valz"' + (v.validation ? '' : ' hidden') + '><span class="xs mut">Qui valide ? La direction sportive valide toujours.</span><div class="chips" style="margin-top:4px">' + VALIDEURS.map(function (x) { var on = (v.validateurs || []).indexOf(x[0]) >= 0; return '<label class="chip' + (on ? ' on' : '') + '"><input type="checkbox" name="sf-vr" value="' + x[0] + '"' + (on ? ' checked' : '') + ' style="display:none">' + x[1] + '</label>'; }).join('') + '</div></div></div></div>' +
      '<label class="l">Conservation' + duree + '</label><span class="xs mut" style="margin-top:-8px">À la date choisie, le dossier et tous ses fichiers sont supprimés définitivement. Un rappel est envoyé ' + (R.rappel_jours || 7) + ' jours avant (à toi, et aux familles si le téléchargement est autorisé).</span>' +
      (d && d.publie ? '' : '<div class="stack" style="gap:6px;background:var(--soft);border-radius:12px;padding:10px 12px"><label class="check"><input type="checkbox" id="sf-pub"' + (neuf ? '' : '') + '> Publier maintenant</label><label class="check" id="sf-prevz" hidden style="padding-left:26px"><input type="checkbox" id="sf-prev" checked> Prévenir les personnes concernées (notification)</label><span class="xs mut">Conseil : crée le dossier, ajoute les photos, puis publie : les familles sont prévenues quand tout est prêt.</span></div>') +
      '<div class="ac-save"><button class="btn ghost" id="sf-annul">Annuler</button><button class="btn" id="sf-ok">' + (neuf ? 'Créer le dossier' : 'Enregistrer') + '</button></div></div>';
    o.panneau(neuf ? (parentId ? 'Nouveau sous-dossier' : 'Nouveau dossier') : 'Modifier « ' + d.titre + ' »', html, function (p) {
      var cible = function () { var r = p.querySelector('input[name="sf-cible"]:checked'); return r ? r.value : null; };
      var majCible = function (val) {
        var aParent = !!$('sf-parent').value;
        p.querySelector('[data-cp="parent"]').hidden = !aParent;
        if (val === 'parent' && !aParent) val = 'club';
        all('input[name="sf-cible"]', p).forEach(function (i) { i.checked = i.value === val; i.parentNode.classList.toggle('on', i.checked); });
        $('sf-grp').hidden = val !== 'groupes';
      };
      majCible(v.cible);
      all('input[name="sf-cible"]', p).forEach(function (i) { i.onchange = function () { majCible(i.value); }; });
      $('sf-parent').onchange = function () { majCible(this.value ? (cible() === 'groupes' && !$('sf-grp').querySelector('input:checked') ? 'parent' : cible()) : (cible() === 'parent' ? 'groupes' : cible())); };
      $('sf-part').onchange = function () { $('sf-partz').hidden = !this.checked; };
      $('sf-val').onchange = function () { $('sf-valz').hidden = !this.checked; };
      all('input[name="sf-vr"]', p).forEach(function (i) { i.onchange = function () { i.parentNode.classList.toggle('on', i.checked); }; });
      $('sf-duree').onchange = function () { $('sf-date').hidden = this.value !== 'date'; };
      if ($('sf-pub')) $('sf-pub').onchange = function () { $('sf-prevz').hidden = !this.checked; };
      $('sf-annul').onclick = o.fermer;
      $('sf-ok').onclick = function () {
        var b = this, titre = $('sf-titre').value.trim(), c = cible(), grp = o.lus(p, 'sf-g');
        if (!titre) return toast('Donne un nom au dossier');
        if (c === 'groupes' && !grp.length) return toast('Choisis au moins un groupe, ou « Tout le club »');
        var du = $('sf-duree').value, exp = du === 'garder' ? (d ? d.expire_le : null) : du === 'date' ? $('sf-date').value || null : +du ? dansJours(+du) : null;
        if (du === 'date' && !exp) return toast('Choisis la date de suppression');
        var val = {
          titre: titre, description: $('sf-desc').value.trim() || null, parent_id: $('sf-parent').value || null, cible: c, demande_acces: $('sf-dem').checked,
          telechargement: $('sf-tel').checked, participation: $('sf-part').checked, validation: $('sf-val').checked,
          validateurs: ['direction'].concat(o.lus(p, 'sf-vr')), expire_le: exp
        };
        var publier = $('sf-pub') && $('sf-pub').checked, prevenir = publier && $('sf-prev').checked;
        b.disabled = true;
        (d ? q(sb.from('souvenirs_dossiers').update(val).eq('id', d.id).select().single()) : q(sb.from('souvenirs_dossiers').insert(val).select().single()))
          .then(function (row) {
            return q(sb.from('souvenirs_dossier_groupes').delete().eq('dossier_id', row.id)).then(function () {
              return c === 'groupes' ? q(sb.from('souvenirs_dossier_groupes').insert(grp.map(function (g) { return { dossier_id: row.id, groupe_id: g }; }))) : null;
            }).then(function () { return publier ? q(sb.rpc('souv_publier', { p_dossier: row.id, p_prevenir: prevenir })) : null; }).then(function (n) { return { row: row, n: n }; });
          }).then(function (r) {
            o.fermer();
            toast(neuf ? 'Dossier créé' + (publier ? (prevenir ? ' et publié : ' + (r.n || 0) + ' compte' + (r.n > 1 ? 's' : '') + ' prévenu' + (r.n > 1 ? 's' : '') : ' et publié') : ' (brouillon)') : 'Dossier enregistré');
            if (r.row.parent_id) ouvrirDos(chemin(r.row).map(function (x) { return x.id; }), true); // on retrouve le nouveau sous-dossier en revenant à la liste
            if (neuf) location.hash = '#/souvenirs/' + r.row.id; else tout();
          }).catch(function (e) { b.disabled = false; ko(e); });
      };
    });
  }

  // ---------- Un dossier : envois, photos, validations ----------
  function vueDossier(id) {
    var d = dos(id);
    if (!d) return '<a class="btn sm ghost" href="#/souvenirs">← Tous les dossiers</a><div class="card empty" style="margin-top:12px">Ce dossier n\'existe plus.</div>';
    var parents = chemin(d), sd = enfants(id), att = MED.filter(function (m) { return m.statut === 'attente'; });
    var autres = MED.filter(function (m) { return m.statut !== 'attente' && m.statut !== 'couverture'; });
    var couv = MED.filter(function (m) { return m.statut === 'couverture'; })[0];
    var h = '<div class="souv-chemin mut" style="margin-bottom:10px"><a href="#/souvenirs">Souvenirs</a>' + parents.map(function (x) { return ' › <a href="#/souvenirs/' + x.id + '">' + esc(x.titre) + '</a>'; }).join('') + ' › <b>' + esc(d.titre) + '</b></div>' +
      '<div class="card stack" style="gap:10px"><div style="display:flex;gap:14px;align-items:center">' + vignetteDossier(d, 84) + '<div class="stack" style="gap:6px;min-width:0"><b style="font-size:20px">' + esc(d.titre) + '</b>' + (d.description ? '<span class="small mut">' + esc(d.description) + '</span>' : '') + '<div style="display:flex;flex-wrap:wrap;gap:4px">' + badges(d) + '</div></div></div>' +
      '<div class="chips">' +
      '<label class="btn sm"' + (envoi ? ' style="opacity:.55;pointer-events:none"' : '') + '>' + ico('<path d="M12 19V5M5 12l7-7 7 7"/>', 16) + ' Ajouter des photos et vidéos<input type="file" id="sg-f" accept="image/*,video/*" multiple hidden></label>' +
      (d.publie ? '<button class="btn sm ghost" id="sg-prev">🔔 Prévenir les familles</button>' : '<button class="btn sm" id="sg-pub" style="background:var(--ok)">Publier et prévenir</button>') +
      '<button class="btn sm ghost" id="sg-mod">✏️ Modifier</button><button class="btn sm ghost" id="sg-sous">+ Sous-dossier</button>' +
      '<label class="btn sm ghost">🖼 Image de couverture<input type="file" id="sg-couv" accept="image/*" hidden></label>' +
      '<a class="btn sm ghost" href="../#/souvenirs/' + d.id + '" target="_blank" rel="noopener">Voir dans l\'appli</a>' +
      '<button class="btn sm ghost" id="sg-suppr" style="color:var(--ko)">🗑 Supprimer</button></div>' +
      '<div id="sg-envoi"' + (envoi ? '' : ' hidden') + '></div>' +
      (couv ? '<span class="xs mut">Couverture : image choisie à part. <button class="btn sm ghost" id="sg-couvx" style="min-height:26px">Retirer</button></span>' : '') + '</div>';
    if (sd.length) h += '<h3 style="margin:18px 0 8px">Sous-dossiers</h3><div class="souv-grille">' + sd.map(function (x) {
      var c = (RES[x.id] || {}).couverture;
      return '<a class="souv-carte" href="#/souvenirs/' + x.id + '"><span class="souv-couv">' + (c ? '<img data-souv="' + esc(c) + '" alt="">' : ico(CAM, 30)) + (x.publie ? '' : '<span class="souv-dos" style="background:#7b4fa0">Brouillon</span>') + '</span><span class="souv-t"><b>' + esc(x.titre) + '</b><span class="xs mut">' + compte(x) + '</span></span></a>';
    }).join('') + '</div>';
    if (att.length) h += '<div class="card stack" style="gap:10px;margin-top:18px;border:2px solid var(--ac)"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><b>À valider (' + att.length + ')</b><span class="chips"><button class="btn sm" data-valtout="1" style="background:var(--ok)">✓ Tout valider</button><button class="btn sm ghost" data-valtout="0">✗ Tout refuser</button></span></div>' +
      '<div class="souv-medias">' + att.map(function (m) { return tuile(m, MED.indexOf(m)); }).join('') + '</div></div>';
    h += '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin:18px 0 8px;flex-wrap:wrap"><h3 style="margin:0">Photos et vidéos <span class="mut small">' + autres.length + '</span></h3><span class="chips" id="sg-selbar"></span></div>' +
      (autres.length ? '<div class="souv-medias">' + autres.map(function (m) { return tuile(m, MED.indexOf(m)); }).join('') + '</div>' : '<div class="card empty mut">Aucune photo ni vidéo pour l\'instant.</div>');
    return h;
  }
  function tuile(m, i) {
    var on = SEL.indexOf(m.id) >= 0;
    var etat = m.statut === 'attente' ? '<span class="souv-e">À valider</span>' : m.statut === 'traitement' || m.statut === 'envoi' ? '<span class="souv-e prep">En préparation</span>' : m.statut === 'refuse' ? '<span class="souv-e ko">Refusé</span>' : '';
    var img = m.type === 'video' ? (m.statut === 'traitement' || m.statut === 'envoi' ? '<span class="souv-vide">⏳ Vidéo en préparation</span>' : '<img data-souv-video="' + m.id + '" alt="" loading="lazy">') : '<img data-souv="' + esc(m.chemin) + '" alt="" loading="lazy">';
    return '<div class="souv-m' + (on ? ' sel' : '') + '" data-mi="' + i + '" role="button" tabindex="0" title="' + esc((m.auteur_nom ? 'Par ' + m.auteur_nom : '') + (m.legende ? ' · ' + m.legende : '')) + '">' + img +
      (m.type === 'video' && m.duree && m.statut !== 'traitement' && m.statut !== 'envoi' ? '<span class="souv-d">▶ ' + O.dureeTxt(m.duree) + '</span>' : '') + etat + '<input type="checkbox" data-ms="' + m.id + '"' + (on ? ' checked' : '') + ' aria-label="Sélectionner"></div>';
  }
  function majSel() {
    var b = $('sg-selbar'); if (!b) return;
    var l = MED.filter(function (m) { return SEL.indexOf(m.id) >= 0; });
    if (!l.length) { b.innerHTML = '<span class="xs mut">Coche des photos pour les supprimer ou choisir la couverture.</span>'; return; }
    b.innerHTML = '<span class="small"><b>' + l.length + '</b> sélectionné' + (l.length > 1 ? 's' : '') + '</span>' +
      (l.length === 1 && l[0].type === 'photo' && l[0].statut === 'publie' ? '<button class="btn sm ghost" id="sg-couvsel">🖼 Couverture</button>' : '') +
      (l.some(function (m) { return m.statut === 'attente'; }) ? '<button class="btn sm" id="sg-valsel" style="background:var(--ok)">✓ Valider</button>' : '') +
      '<button class="btn sm ghost" id="sg-delsel" style="color:var(--ko)">🗑 Supprimer</button><button class="btn sm ghost" id="sg-selx">Désélectionner</button>';
    if ($('sg-selx')) $('sg-selx').onclick = function () { SEL = []; redessinerDossier(); };
    if ($('sg-delsel')) $('sg-delsel').onclick = function () {
      if (!confirm('Supprimer définitivement ' + l.length + ' souvenir' + (l.length > 1 ? 's' : '') + ' ?')) return;
      O.appeler(sb, 'supprimer', { medias: l.map(function (m) { return m.id; }) }).then(function (r) { toast(r.effaces + ' supprimé' + (r.effaces > 1 ? 's' : '')); SEL = []; tout(); }).catch(ko);
    };
    if ($('sg-valsel')) $('sg-valsel').onclick = function () { valider(l.filter(function (m) { return m.statut === 'attente'; }).map(function (m) { return m.id; }), true); };
    if ($('sg-couvsel')) $('sg-couvsel').onclick = function () { q(sb.from('souvenirs_dossiers').update({ couverture_media: l[0].id }).eq('id', o.id)).then(function () { toast('Couverture choisie'); SEL = []; tout(); }).catch(ko); };
  }
  function valider(ids, ok) {
    if (!ids.length) return;
    q(sb.rpc('souv_valider', { p_medias: ids, p_ok: ok })).then(function (n) { toast(n + (ok ? ' validé' : ' refusé') + (n > 1 ? 's' : '')); SEL = []; tout(); }).catch(ko);
  }
  function chargerMedias(id) {
    return q(sb.from('souvenirs_medias').select('id, dossier_id, type, chemin, video_id, duree, statut, auteur, auteur_nom, legende, cree_le, mp4').eq('dossier_id', id).order('cree_le')).then(function (l) { MED = l || []; });
  }
  function redessinerDossier() { zone.innerHTML = vueDossier(o.id); lierDossier(o.id); }
  function lierDossier(id) {
    var d = dos(id); if (!d) return;
    O.remplirImages(sb, zone);
    majSel();
    all('[data-ms]', zone).forEach(function (c) { c.onclick = function (e) { e.stopPropagation(); }; c.onchange = function () { var k = c.dataset.ms; SEL = c.checked ? SEL.concat([k]) : SEL.filter(function (x) { return x !== k; }); c.parentNode.classList.toggle('sel', c.checked); majSel(); }; });
    all('[data-mi]', zone).forEach(function (t) {
      t.onclick = function () {
        var m = MED[+t.dataset.mi], liste = MED.filter(function (x) { return x.statut !== 'couverture' && x.statut !== 'traitement' && x.statut !== 'envoi'; });
        if (liste.indexOf(m) < 0) return toast('Vidéo en préparation chez Bunny : elle sera visible dans quelques minutes');
        O.visionneuse(liste.map(function (x) { return Object.assign({ peutSupprimer: true }, x); }), liste.indexOf(m), {
          sb: sb, telechargement: true, toast: toast, titre: d.titre,
          surSupprimer: function (x) { O.appeler(sb, 'supprimer', { medias: [x.id] }).then(function () { toast('Supprimé'); tout(); }).catch(ko); }
        });
      };
      t.onkeydown = function (e) { if (e.key === 'Enter') t.onclick(); };
    });
    all('[data-valtout]', zone).forEach(function (b) { b.onclick = function () { valider(MED.filter(function (m) { return m.statut === 'attente'; }).map(function (m) { return m.id; }), b.dataset.valtout === '1'); }; });
    $('sg-mod').onclick = function () { formulaire(d); };
    $('sg-sous').onclick = function () { formulaire(null, d.id); };
    if ($('sg-pub')) $('sg-pub').onclick = function () {
      var vide = !MED.length && !enfants(id).length;
      if (vide && !confirm('Ce dossier est encore vide. Le publier quand même ?')) return;
      q(sb.rpc('souv_publier', { p_dossier: id, p_prevenir: true })).then(function (n) { toast('Publié : ' + n + ' compte' + (n > 1 ? 's' : '') + ' prévenu' + (n > 1 ? 's' : '')); tout(); }).catch(ko);
    };
    if ($('sg-prev')) $('sg-prev').onclick = function () {
      if (!confirm('Envoyer une notification aux personnes concernées : « ' + d.titre + ' : les photos et vidéos sont en ligne » ?')) return;
      q(sb.rpc('souv_publier', { p_dossier: id, p_prevenir: true })).then(function (n) { toast(n + ' compte' + (n > 1 ? 's' : '') + ' prévenu' + (n > 1 ? 's' : '')); }).catch(ko);
    };
    $('sg-suppr').onclick = function () {
      var n = descendants(id).length, f = MED.length;
      if (!confirm('Supprimer définitivement « ' + d.titre + ' »' + (n ? ', ses ' + n + ' sous-dossier' + (n > 1 ? 's' : '') : '') + ' et toutes ses photos et vidéos' + (f ? ' (' + f + ' ici)' : '') + ' ?\n\nCette action ne peut pas être annulée.')) return;
      O.appeler(sb, 'supprimer', { dossier_id: id }).then(function () { toast('Dossier supprimé'); location.hash = d.parent_id ? '#/souvenirs/' + d.parent_id : '#/souvenirs'; }).catch(ko);
    };
    if ($('sg-couvx')) $('sg-couvx').onclick = function () {
      var c = MED.filter(function (m) { return m.statut === 'couverture'; });
      O.appeler(sb, 'supprimer', { medias: c.map(function (m) { return m.id; }) }).then(function () { toast('Couverture retirée'); tout(); }).catch(ko);
    };
    var envoyer = function (f, couverture) {
      if (!f || !f.length) return;
      envoi = true; redessinerDossier();
      O.televerser(sb, id, f, {
        couverture: couverture, videoMaxMin: 30,
        surEtat: function (i, n, part) { var b = $('sg-envoi'); if (b) b.innerHTML = '<span class="small">Envoi ' + (i + 1) + ' sur ' + n + '… garde cette page ouverte</span><div class="souv-prog"><i style="width:' + Math.round(((i + part) / n) * 100) + '%"></i></div>'; }
      }).then(function (r) {
        envoi = false; toast(couverture ? (r.erreurs.length ? 'Couverture non envoyée' : 'Couverture mise à jour') : O.resumeEnvoi(r));
        if (r.erreurs.length) alert('Certains fichiers n\'ont pas pu être envoyés :\n\n' + r.erreurs.slice(0, 8).join('\n'));
        tout();
      });
    };
    $('sg-f').onchange = function () { envoyer(this.files, false); };
    $('sg-couv').onchange = function () { envoyer(this.files, true); };
    // vidéos en préparation : on regarde où en est Bunny toutes les 10 secondes tant que la page est ouverte
    var prep = MED.filter(function (m) { return m.statut === 'traitement'; });
    if (prep.length) setTimeout(function () {
      if (location.hash !== '#/souvenirs/' + id || !$('sg-f')) return;
      O.appeler(sb, 'etat', { medias: prep.map(function (m) { return m.id; }) }).then(function (r) {
        if (prep.some(function (m) { return (r.etats || {})[m.id] && r.etats[m.id] !== 'traitement'; })) tout(); else lierDossier(id);
      }).catch(function () { });
    }, 10000);
  }

  // ---------- À valider (tous dossiers) ----------
  function vueAValider(box) {
    q(sb.from('souvenirs_medias').select('id, dossier_id, type, chemin, video_id, duree, statut, auteur_nom, legende, cree_le').eq('statut', 'attente').order('cree_le')).then(function (l) {
      MED = l || [];
      if (!MED.length) { box.innerHTML = '<div class="card empty mut">Rien à valider pour l\'instant. Les envois des membres arrivent ici quand un dossier demande une validation.</div>'; return; }
      var par = {}; MED.forEach(function (m) { (par[m.dossier_id] = par[m.dossier_id] || []).push(m); });
      box.innerHTML = Object.keys(par).map(function (k) {
        var d = dos(k);
        return '<div class="card stack" style="gap:10px;margin-bottom:12px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><a href="#/souvenirs/' + k + '"><b>' + esc(d ? d.titre : 'Dossier') + '</b></a><span class="chips"><button class="btn sm" data-vd="' + k + '|1" style="background:var(--ok)">✓ Tout valider</button><button class="btn sm ghost" data-vd="' + k + '|0">✗ Tout refuser</button></span></div>' +
          '<div class="souv-medias">' + par[k].map(function (m) { return tuile(m, MED.indexOf(m)); }).join('') + '</div></div>';
      }).join('') + '<div class="chips" id="sg-selbar" style="position:sticky;bottom:0;background:var(--bg);padding:10px 0"></div>';
      O.remplirImages(sb, box);
      all('[data-vd]', box).forEach(function (b) { b.onclick = function () { var x = b.dataset.vd.split('|'); valider(par[x[0]].map(function (m) { return m.id; }), x[1] === '1'); }; });
      all('[data-ms]', box).forEach(function (c) { c.onclick = function (e) { e.stopPropagation(); }; c.onchange = function () { var k = c.dataset.ms; SEL = c.checked ? SEL.concat([k]) : SEL.filter(function (x) { return x !== k; }); c.parentNode.classList.toggle('sel', c.checked); majSel(); }; });
      all('[data-mi]', box).forEach(function (t) {
        t.onclick = function () {
          var m = MED[+t.dataset.mi], liste = par[m.dossier_id];
          var v = O.visionneuse(liste, liste.indexOf(m), { sb: sb, telechargement: true, toast: toast, titre: 'souvenir' });
          var barre = document.createElement('div'); barre.style.cssText = 'display:flex;gap:8px;padding:0 14px 12px';
          barre.innerHTML = '<button class="btn" style="background:#1f6f4a" data-ok="1">✓ Valider</button><button class="btn" style="background:#9b2c24" data-ok="0">✗ Refuser</button>';
          document.querySelector('.souv-vis').appendChild(barre);
          all('[data-ok]', barre).forEach(function (b) { b.onclick = function () { var x = liste[v.index()]; v.fermer(); valider([x.id], b.dataset.ok === '1'); }; });
        };
      });
      majSel();
    }).catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger les envois à valider.</div>'; });
  }

  // ---------- Réglages du module ----------
  function vueReglages(box) {
    var R = regDef();
    box.innerHTML = '<div class="card stack" style="gap:14px;max-width:640px">' +
      '<span class="small mut">Valeurs proposées à la création d\'un dossier (chaque dossier peut ensuite être réglé à part).</span>' +
      '<label class="l">Conservation par défaut<select class="f" id="sr-duree">' + DUREES.map(function (x) { return '<option value="' + x[0] + '"' + (+R.duree_jours === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="check"><input type="checkbox" id="sr-part"' + (R.participation ? ' checked' : '') + '> Participation des membres cochée par défaut</label>' +
      '<label class="check"><input type="checkbox" id="sr-val"' + (R.validation !== false ? ' checked' : '') + '> Validation avant publication cochée par défaut</label>' +
      '<div><span class="small">Qui valide par défaut (en plus de la direction sportive)</span><div class="chips" style="margin-top:6px">' + VALIDEURS.map(function (x) { var on = (R.validateurs || []).indexOf(x[0]) >= 0; return '<label class="chip' + (on ? ' on' : '') + '"><input type="checkbox" name="sr-vr" value="' + x[0] + '"' + (on ? ' checked' : '') + ' style="display:none">' + x[1] + '</label>'; }).join('') + '</div></div>' +
      '<div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="l">Durée max. d\'une vidéo envoyée par un membre (minutes)<input class="f" type="number" min="1" max="30" id="sr-vmax" value="' + (+R.video_max_min || 3) + '"></label>' +
      '<label class="l">Rappel avant suppression (jours)<input class="f" type="number" min="1" max="30" id="sr-rap" value="' + (+R.rappel_jours || 7) + '"></label></div>' +
      '<span class="xs mut">L\'équipe du club peut envoyer des vidéos jusqu\'à 30 minutes. Photos : réduites automatiquement à l\'envoi (environ 0,4 Mo chacune). Vidéos : converties par Bunny pour être lues sur tous les téléphones.</span>' +
      '<div class="ac-save"><span></span><button class="btn" id="sr-ok">Enregistrer les réglages</button></div></div>';
    all('input[name="sr-vr"]', box).forEach(function (i) { i.onchange = function () { i.parentNode.classList.toggle('on', i.checked); }; });
    $('sr-ok').onclick = function () {
      var b = this, v = {
        duree_jours: +$('sr-duree').value, participation: $('sr-part').checked, validation: $('sr-val').checked,
        validateurs: ['direction'].concat(o.lus(box, 'sr-vr')), video_max_min: Math.min(30, Math.max(1, Math.round(+$('sr-vmax').value || 3))), rappel_jours: Math.min(30, Math.max(1, Math.round(+$('sr-rap').value || 7)))
      };
      b.disabled = true;
      q(sb.from('reglages_publics').upsert({ cle: 'souvenirs', valeur: v, maj_le: new Date().toISOString() })).then(function () { REG = v; b.disabled = false; toast('Réglages enregistrés'); }).catch(function (e) { b.disabled = false; ko(e); });
    };
  }

  // ---------- Affichage ----------
  function dessiner() {
    if (o.id) { if (dos(o.id)) ouvrirDos(chemin(dos(o.id)).map(function (x) { return x.id; }), true); zone.innerHTML = vueDossier(o.id); lierDossier(o.id); return; }
    zone.innerHTML = vueListe(); O.remplirImages(sb, zone); lierListe();
  }
  function tout() {
    return charger().then(function () { return o.id ? chargerMedias(o.id) : null; }).then(dessiner).catch(function () { zone.innerHTML = '<div class="card empty">Impossible de charger les souvenirs. Vérifie ta connexion.</div>'; });
  }
  zone.innerHTML = '<div class="skel"></div>';
  tout();
};
