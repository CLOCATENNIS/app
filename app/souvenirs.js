/* Souvenirs du club (13/12/2026) : photos et vidéos des moments du club, visibles seulement par les personnes concernées.
   window.SOUV_OUTILS : outils partagés avec l'espace gestion (envois vers Bunny via la fonction « souvenirs », liens signés, visionneuse).
   window.SOUV(ctx) : écrans de l'appli (#/souvenirs, #/souvenirs/<dossier>), appelés par app.js.
   Les droits sont vérifiés par la base et par la fonction serveur : l'écran ne fait que montrer ce qui est permis. */
(function () {
'use strict';

var TUS = 'https://cdn.jsdelivr.net/npm/tus-js-client@4.3.1/dist/tus.min.js';
var VIDEO_MAX_OCTETS = 4e9;

// ---------- Outils ----------
function escH(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function appeler(sb, action, corps) {
  var body = corps instanceof FormData ? (corps.append('action', action), corps) : Object.assign({ action: action }, corps || {});
  return sb.functions.invoke('souvenirs', { body: body }).then(function (r) {
    if (!r.error) { if (r.data && r.data.erreur) throw new Error(r.data.erreur); return r.data || {}; }
    var c = r.error.context;
    return (c && typeof c.json === 'function' ? c.json().catch(function () { return {}; }) : Promise.resolve({})).then(function (d) {
      throw new Error((d && d.erreur) || 'Connexion impossible, réessaie dans un instant');
    });
  });
}
function estVideo(f) { return /^video\//.test(f.type || '') || /\.(mp4|mov|m4v|3gp|webm|avi|mkv)$/i.test(f.name || ''); }
function estImage(f) { return /^image\//.test(f.type || '') || /\.(jpe?g|png|heic|heif|webp|gif)$/i.test(f.name || ''); }
function chargerImage(fichier) {
  return new Promise(function (ok, ko) {
    var u = URL.createObjectURL(fichier), i = new Image();
    i.onload = function () { ok({ img: i, url: u }); };
    i.onerror = function () { URL.revokeObjectURL(u); ko(new Error(/hei[cf]$/i.test(fichier.name || '') ? 'Photo au format HEIC non lisible ici : envoie-la depuis ton téléphone ou en JPG' : 'Photo illisible')); };
    i.src = u;
  });
}
// Photo réduite en JPEG (le navigateur applique déjà le bon sens de la photo)
function versJpeg(img, max, qualite) {
  var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, r = Math.min(1, max / Math.max(w, h));
  var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * r)); c.height = Math.max(1, Math.round(h * r));
  var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
  return new Promise(function (ok, ko) { c.toBlob(function (b) { b ? ok({ blob: b, l: c.width, h: c.height }) : ko(new Error('Photo illisible')); }, 'image/jpeg', qualite); });
}
function envoyerPhoto(sb, dossier, fichier, opts) {
  opts = opts || {};
  return chargerImage(fichier).then(function (o) {
    return Promise.all([versJpeg(o.img, 2048, 0.85), versJpeg(o.img, 480, 0.78)]).then(function (r) {
      URL.revokeObjectURL(o.url);
      var fd = new FormData();
      fd.append('dossier_id', dossier); fd.append('largeur', String(r[0].l)); fd.append('hauteur', String(r[0].h));
      if (opts.legende) fd.append('legende', opts.legende);
      if (opts.couverture) fd.append('couverture', '1');
      fd.append('photo', r[0].blob, 'photo.jpg'); fd.append('vignette', r[1].blob, 'vignette.jpg');
      return appeler(sb, 'photo', fd);
    }, function (e) { URL.revokeObjectURL(o.url); throw e; });
  });
}
function dureeVideo(fichier) {
  return new Promise(function (ok) {
    var v = document.createElement('video'), u = URL.createObjectURL(fichier), fini = false;
    var fin = function (d) { if (fini) return; fini = true; URL.revokeObjectURL(u); ok(d); };
    v.preload = 'metadata'; v.muted = true;
    v.onloadedmetadata = function () { fin(isFinite(v.duration) ? v.duration : null); };
    v.onerror = function () { fin(null); };
    setTimeout(function () { fin(null); }, 8000);
    v.src = u;
  });
}
var tusPret = null;
function chargerTus() {
  if (window.tus) return Promise.resolve(window.tus);
  if (!tusPret) tusPret = new Promise(function (ok, ko) {
    var s = document.createElement('script'); s.src = TUS; s.async = true;
    s.onload = function () { window.tus ? ok(window.tus) : ko(new Error('Envoi vidéo indisponible')); };
    s.onerror = function () { tusPret = null; ko(new Error('Envoi vidéo indisponible : vérifie ta connexion')); };
    document.head.appendChild(s);
  });
  return tusPret;
}
// Vidéo : la fonction serveur crée la vidéo chez Bunny et signe l'envoi ; le fichier part directement du téléphone vers Bunny
function envoyerVideo(sb, dossier, fichier, surProgres, maxMin) {
  if (fichier.size > VIDEO_MAX_OCTETS) return Promise.reject(new Error('Vidéo trop lourde (4 Go maximum)'));
  return dureeVideo(fichier).then(function (d) {
    if (d && maxMin && d > maxMin * 60 + 5) throw new Error('Vidéo trop longue : ' + maxMin + ' min maximum');
    return Promise.all([appeler(sb, 'video', { dossier_id: dossier, taille: fichier.size, duree: d ? Math.round(d) : null }), chargerTus()]);
  }).then(function (r) {
    var t = r[0], tus = r[1];
    return new Promise(function (ok, ko) {
      var up = new tus.Upload(fichier, {
        endpoint: 'https://video.bunnycdn.com/tusupload',
        retryDelays: [0, 3000, 5000, 10000, 20000, 60000],
        chunkSize: 25 * 1024 * 1024,
        headers: { AuthorizationSignature: t.signature, AuthorizationExpire: String(t.expire), VideoId: t.video_id, LibraryId: String(t.library_id) },
        metadata: { filetype: fichier.type || 'video/mp4', title: fichier.name || 'video' },
        onProgress: function (a, b) { if (surProgres && b) surProgres(a / b); },
        onError: function () { appeler(sb, 'supprimer', { medias: [t.media_id] }).catch(function () { }); ko(new Error('Envoi de la vidéo interrompu, réessaie')); },
        onSuccess: function () { appeler(sb, 'video_ok', { media_id: t.media_id }).then(function (x) { ok({ id: t.media_id, statut: x.statut || 'traitement', video: true }); }, ko); }
      });
      up.start();
    });
  });
}
// Envoi d'une sélection (photos et vidéos mélangées), un fichier après l'autre
function televerser(sb, dossier, fichiers, opts) {
  opts = opts || {};
  var l = Array.prototype.slice.call(fichiers || []), res = { ok: 0, attente: 0, traitement: 0, erreurs: [] }, i = 0;
  var etat = function (part) { if (opts.surEtat) opts.surEtat(i, l.length, part || 0, l[i]); };
  var suivant = function () {
    if (i >= l.length) return Promise.resolve(res);
    var f = l[i]; etat(0);
    var p = estVideo(f) ? envoyerVideo(sb, dossier, f, function (x) { etat(x); }, opts.videoMaxMin)
      : estImage(f) ? envoyerPhoto(sb, dossier, f, { couverture: opts.couverture }) : Promise.reject(new Error('Ce fichier n\'est ni une photo ni une vidéo'));
    return p.then(function (r) {
      if (r.statut === 'attente') res.attente++; else if (r.statut === 'traitement') res.traitement++; else res.ok++;
    }, function (e) { res.erreurs.push((f.name || 'Fichier') + ' : ' + (e && e.message || 'erreur')); }).then(function () { i++; return suivant(); });
  };
  return suivant();
}
function resumeEnvoi(r) {
  var t = [];
  if (r.ok) t.push(r.ok + ' ajouté' + (r.ok > 1 ? 's' : ''));
  if (r.traitement) t.push(r.traitement + ' vidéo' + (r.traitement > 1 ? 's' : '') + ' en préparation');
  if (r.attente) t.push(r.attente + ' en attente de validation');
  if (r.erreurs.length) t.push(r.erreurs.length + ' échec' + (r.erreurs.length > 1 ? 's' : ''));
  return t.join(' · ') || 'Rien n\'a été envoyé';
}

// ---------- Liens signés (photos par dossier, vidéos une par une), gardés quelques heures ----------
var LIENS = { cdn: '', photos: {}, videos: {} };
function frais(x) { return x && x.exp > Date.now() / 1000 + 300; }
function assurerLiens(sb, dossiers) {
  var manque = dossiers.filter(function (d, i) { return d && dossiers.indexOf(d) === i && !frais(LIENS.photos[d]); });
  if (!manque.length) return Promise.resolve(LIENS);
  return appeler(sb, 'liens', { dossiers: manque }).then(function (r) {
    LIENS.cdn = r.cdn || LIENS.cdn;
    Object.keys(r.photos || {}).forEach(function (d) { LIENS.photos[d] = { q: r.photos[d], exp: r.expire }; });
    manque.forEach(function (d) { if (!LIENS.photos[d]) LIENS.photos[d] = { q: null, exp: (r.expire || 0) }; });
    return LIENS;
  });
}
function assurerVideos(sb, medias) {
  var manque = medias.filter(function (m, i) { return m && medias.indexOf(m) === i && !frais(LIENS.videos[m]); });
  if (!manque.length) return Promise.resolve(LIENS);
  return appeler(sb, 'lecture', { medias: manque }).then(function (r) {
    var exp = Date.now() / 1000 + 6 * 3600 - 60;
    Object.keys(r.videos || {}).forEach(function (id) { LIENS.videos[id] = Object.assign({ exp: exp }, r.videos[id]); });
    return LIENS;
  });
}
function urlPhoto(chemin, vignette) {
  if (!chemin) return '';
  var d = chemin.split('/')[0], l = LIENS.photos[d];
  if (!l || !l.q || !LIENS.cdn) return '';
  return LIENS.cdn + '/' + (vignette ? chemin.replace(/\.jpg$/, '_v.jpg') : chemin) + '?' + l.q;
}
// Remplit les images marquées data-souv="chemin" (data-souv-grand pour la photo entière) et data-souv-video="media"
function remplirImages(sb, racine) {
  racine = racine || document;
  var imgs = Array.prototype.slice.call(racine.querySelectorAll('img[data-souv]')), vids = Array.prototype.slice.call(racine.querySelectorAll('img[data-souv-video]'));
  var dossiers = imgs.map(function (i) { return i.dataset.souv.split('/')[0]; });
  var poser = function () {
    imgs.forEach(function (i) { var u = urlPhoto(i.dataset.souv, !i.hasAttribute('data-souv-grand')); if (u && i.getAttribute('src') !== u) i.src = u; });
    vids.forEach(function (i) { var v = LIENS.videos[i.dataset.souvVideo]; if (v && v.vignette && i.getAttribute('src') !== v.vignette) i.src = v.vignette; });
  };
  poser();
  return Promise.all([dossiers.length ? assurerLiens(sb, dossiers) : null, vids.length ? assurerVideos(sb, vids.map(function (i) { return i.dataset.souvVideo; })) : null])
    .then(poser).catch(function () { });
}
function dureeTxt(s) { if (!s) return ''; s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
function slug(t) { return String(t || 'souvenir').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'souvenir'; }
// Téléchargement : partage du fichier sur téléphone (Enregistrer l'image), sinon fichier téléchargé, sinon ouverture dans un onglet
function telecharger(url, nom, toast) {
  if (!url) return;
  if (toast) toast('Préparation du fichier…');
  fetch(url).then(function (r) { if (!r.ok) throw new Error(); return r.blob(); }).then(function (b) {
    var f = typeof File === 'function' ? new File([b], nom, { type: b.type || (/\.mp4$/.test(nom) ? 'video/mp4' : 'image/jpeg') }) : null;
    if (f && navigator.canShare && /iphone|ipad|ipod|android/i.test(navigator.userAgent) && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(function () { });
    var u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
  }).catch(function () { window.open(url, '_blank', 'noopener'); });
}

// ---------- Visionneuse plein écran ----------
// liste : [{ id, type, chemin, auteur_nom, legende, cree_le, peutSupprimer }] ; o : { sb, telechargement, surSupprimer(m), surRetrait(m), toast }
function visionneuse(liste, depart, o) {
  var i = Math.max(0, depart), el = document.createElement('div'), touche = null;
  el.className = 'souv-vis'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Souvenir');
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  var fermer = function () { document.removeEventListener('keydown', clavier); el.remove(); document.body.style.overflow = ''; };
  var clavier = function (e) { if (e.key === 'Escape') fermer(); else if (e.key === 'ArrowLeft') aller(-1); else if (e.key === 'ArrowRight') aller(1); };
  var aller = function (d) { var j = i + d; if (j < 0 || j >= liste.length) return; i = j; dessiner(); };
  var ico = function (p) { return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var dessiner = function () {
    var m = liste[i], v = m.type === 'video' ? LIENS.videos[m.id] : null;
    var corps = m.type === 'video'
      ? (v && v.embed ? '<div class="souv-vis-vid"><iframe src="' + escH(v.embed) + '" allow="accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture;fullscreen" allowfullscreen title="Vidéo"></iframe></div>' : '<span class="small">Chargement de la vidéo…</span>')
      : '<img data-souv="' + escH(m.chemin) + '" data-souv-grand alt="' + escH(m.legende || 'Photo') + '" draggable="false">';
    var dl = o.telechargement && (m.type === 'photo' || (v && v.mp4));
    el.innerHTML = '<div class="souv-vis-h"><button type="button" data-v="x" aria-label="Fermer">' + ico('<path d="M18 6L6 18M6 6l12 12"/>') + '</button><span class="small" style="flex:1;text-align:center">' + (i + 1) + ' / ' + liste.length + '</span>' +
      (dl ? '<button type="button" data-v="dl" aria-label="Télécharger">' + ico('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>') + '</button>' : '') +
      '<button type="button" data-v="plus" aria-label="Plus d\'options">' + ico('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>') + '</button></div>' +
      '<div class="souv-vis-c">' + corps + (i > 0 ? '<button type="button" class="souv-vis-nav souv-vis-p" data-v="p" aria-label="Précédent">‹</button>' : '') + (i < liste.length - 1 ? '<button type="button" class="souv-vis-nav souv-vis-n" data-v="n" aria-label="Suivant">›</button>' : '') + '</div>' +
      '<div class="souv-vis-b">' + (m.legende ? '<b>' + escH(m.legende) + '</b><br>' : '') + (m.auteur_nom ? 'Par ' + escH(m.auteur_nom) + ' · ' : '') + (m.cree_le ? new Date(m.cree_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '') + '</div>' +
      '<div class="souv-vis-menu" hidden>' + (m.peutSupprimer ? '<button type="button" data-v="suppr">Supprimer ce souvenir</button>' : '') + (o.surRetrait ? '<button type="button" data-v="retrait">Demander le retrait au club</button>' : '') + '<button type="button" data-v="annul">Annuler</button></div>';
    if (m.type === 'photo') { remplirImages(o.sb, el); var im = el.querySelector('img'); if (im && !o.telechargement) im.oncontextmenu = function (e) { e.preventDefault(); }; }
    else if (!v) assurerVideos(o.sb, [m.id]).then(function () { if (liste[i] === m) dessiner(); }).catch(function () { var c = el.querySelector('.souv-vis-c span'); if (c) c.textContent = 'Vidéo indisponible pour le moment'; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-v]'), function (b) {
      b.onclick = function () {
        var k = b.dataset.v, menu = el.querySelector('.souv-vis-menu');
        if (k === 'x') fermer(); else if (k === 'p') aller(-1); else if (k === 'n') aller(1);
        else if (k === 'plus') menu.hidden = !menu.hidden; else if (k === 'annul') menu.hidden = true;
        else if (k === 'dl') telecharger(m.type === 'photo' ? urlPhoto(m.chemin) : v.mp4, slug(o.titre) + '-' + (i + 1) + (m.type === 'photo' ? '.jpg' : '.mp4'), o.toast);
        else if (k === 'suppr') { if (confirm('Supprimer définitivement ce souvenir ?')) { fermer(); o.surSupprimer && o.surSupprimer(m); } }
        else if (k === 'retrait') { var motif = prompt('Pourquoi demandes-tu le retrait ? (facultatif)\nLe club est prévenu tout de suite.', ''); if (motif !== null) { menu.hidden = true; o.surRetrait && o.surRetrait(m, motif); } }
      };
    });
  };
  // balayage gauche / droite sur téléphone
  el.addEventListener('touchstart', function (e) { if (e.touches.length === 1) touche = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  el.addEventListener('touchend', function (e) {
    if (!touche || !e.changedTouches.length) return;
    var dx = e.changedTouches[0].clientX - touche.x, dy = e.changedTouches[0].clientY - touche.y; touche = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) aller(dx < 0 ? 1 : -1);
  });
  document.addEventListener('keydown', clavier);
  dessiner();
  return { fermer: fermer, index: function () { return i; } };
}

// ---------- Styles (communs à l'appli et à la gestion) ----------
(function () {
  if (document.getElementById('souv-css')) return;
  var s = document.createElement('style'); s.id = 'souv-css';
  s.textContent = '.souv-grille{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}@media(min-width:700px){.souv-grille{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(min-width:1100px){.souv-grille{grid-template-columns:repeat(5,minmax(0,1fr))}}' +
    '.souv-carte{background:var(--card);border:1px solid var(--bd);border-radius:16px;overflow:hidden;text-decoration:none;color:var(--tx);display:flex;flex-direction:column;min-width:0}' +
    'button.souv-verrou{padding:0;margin:0;font:inherit;text-align:left;cursor:pointer;width:100%}.souv-verrou{border-style:dashed}' +
    '.souv-couv{aspect-ratio:4/3;background:var(--soft);display:flex;align-items:center;justify-content:center;color:var(--mut);position:relative;overflow:hidden}.souv-couv img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.souv-couv .souv-dos{position:absolute;left:8px;top:8px;background:rgba(0,0,0,.55);color:#fff;font-size:11px;font-weight:600;border-radius:999px;padding:2px 8px}' +
    '.souv-t{padding:10px 12px 12px;display:flex;flex-direction:column;gap:2px;min-width:0}.souv-t b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.souv-medias{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;border-radius:14px;overflow:hidden}@media(min-width:700px){.souv-medias{grid-template-columns:repeat(4,minmax(0,1fr))}}@media(min-width:1100px){.souv-medias{grid-template-columns:repeat(6,minmax(0,1fr))}}' +
    '.souv-m{position:relative;aspect-ratio:1;background:var(--soft);border:0;padding:0;margin:0;cursor:pointer;overflow:hidden;display:block;width:100%;color:var(--mut)}.souv-m img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.souv-m .souv-d{position:absolute;right:5px;bottom:5px;background:rgba(0,0,0,.6);color:#fff;font-size:11px;border-radius:6px;padding:1px 6px;display:flex;gap:4px;align-items:center}' +
    '.souv-m .souv-e{position:absolute;left:5px;top:5px;font-size:10px;font-weight:700;border-radius:6px;padding:2px 6px;background:#f2cf3a;color:#3a2f00}.souv-m .souv-e.ko{background:#9b2c24;color:#fff}.souv-m .souv-e.prep{background:#174a60;color:#fff}' +
    '.souv-m .souv-vide{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:12px;padding:6px;text-align:center}' +
    '.souv-m input[type=checkbox]{position:absolute;right:6px;top:6px;width:22px;height:22px;accent-color:var(--ac)}.souv-m.sel{outline:3px solid var(--ac);outline-offset:-3px}' +
    '.souv-prog{height:8px;border-radius:4px;background:var(--soft);overflow:hidden}.souv-prog i{display:block;height:100%;background:var(--ac);width:0;transition:width .2s}' +
    '.souv-vis{position:fixed;inset:0;z-index:200;background:#000;display:flex;flex-direction:column;color:#fff}' +
    '.souv-vis-h{display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 10px 8px}' +
    '.souv-vis-h button{background:rgba(255,255,255,.14);border:0;color:#fff;border-radius:999px;min-width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}' +
    '.souv-vis-c{flex:1;display:flex;align-items:center;justify-content:center;position:relative;min-height:0;padding:0 4px}.souv-vis-c img{max-width:100%;max-height:100%;object-fit:contain;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}' +
    '.souv-vis-vid{width:100%;max-width:min(100%,calc((100vh - 150px) * 16 / 9));aspect-ratio:16/9;position:relative}.souv-vis-vid iframe{position:absolute;inset:0;width:100%;height:100%;border:0}' +
    '.souv-vis-nav{position:absolute;top:50%;transform:translateY(-50%);background:rgba(255,255,255,.16);border:0;color:#fff;width:44px;height:44px;border-radius:50%;cursor:pointer;font-size:28px;line-height:1}.souv-vis-p{left:8px}.souv-vis-n{right:8px}' +
    '.souv-vis-b{padding:8px 14px calc(14px + env(safe-area-inset-bottom,0px));font-size:13px;color:#cfd8e0;min-height:44px}' +
    '.souv-vis-menu{position:absolute;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));background:#16252f;border-radius:16px;padding:6px;display:flex;flex-direction:column;gap:4px;max-width:420px;margin:0 auto}' +
    '.souv-vis-menu button{background:none;border:0;color:#fff;text-align:left;padding:12px 14px;border-radius:10px;font:inherit;cursor:pointer;min-height:44px}.souv-vis-menu button:hover{background:rgba(255,255,255,.08)}' +
    '.souv-chemin{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:13px}.souv-chemin a{color:inherit}';
  document.head.appendChild(s);
})();

window.SOUV_OUTILS = { appeler: appeler, televerser: televerser, resumeEnvoi: resumeEnvoi, assurerLiens: assurerLiens, assurerVideos: assurerVideos, urlPhoto: urlPhoto, remplirImages: remplirImages, visionneuse: visionneuse, telecharger: telecharger, dureeTxt: dureeTxt, estVideo: estVideo, estImage: estImage, LIENS: LIENS };

// ---------- Écrans de l'appli ----------
window.SOUV = function (ctx) {
  var S = ctx.S, sb = ctx.sb, q = ctx.q, esc = ctx.esc, ic = ctx.ic, $ = ctx.$, toast = ctx.toast;
  var D = { dossiers: null, verrous: [], versVerrou: {}, resume: {}, medias: {}, droit: {}, reglages: {}, envoi: null, suivi: null };
  var CHAMPS_M = 'id, dossier_id, type, chemin, video_id, duree, largeur, hauteur, statut, auteur, auteur_nom, legende, cree_le, mp4';

  function charger() {
    D.dossiers = null; D.verrous = []; D.versVerrou = {}; D.resume = {}; D.medias = {}; D.droit = {};
    if (!S.user || !sb) { D.dossiers = []; return Promise.resolve(); }
    return Promise.all([
      q(sb.from('souvenirs_dossiers').select('id, parent_id, titre, description, publie, publie_le, expire_le, participation, validation, telechargement, couverture_media, ordre, cree_le').order('ordre').order('cree_le', { ascending: false })),
      q(sb.rpc('souv_resume')),
      q(sb.from('reglages_publics').select('valeur').eq('cle', 'souvenirs').maybeSingle()).catch(function () { return null; }),
      q(sb.rpc('souv_demandables')).catch(function () { return []; }) // dossiers fermés sur lesquels je peux demander l'accès
    ]).then(function (r) {
      D.dossiers = r[0] || []; D.verrous = Array.isArray(r[3]) ? r[3] : [];
      (r[1] || []).forEach(function (x) { D.resume[x.dossier_id] = x; });
      D.reglages = (r[2] && r[2].valeur) || {};
    }).catch(function () { D.dossiers = []; });
  }
  function dossier(id) { return (D.dossiers || []).filter(function (d) { return d.id === id; })[0] || null; }
  function enfants(id) { return (D.dossiers || []).filter(function (d) { return (d.parent_id || null) === (id || null) || (!id && d.parent_id && !dossier(d.parent_id)); }); }
  function visiblesFamille(l) { return l.filter(function (d) { return d.publie || ctx.peutGerer(); }); } // brouillons : équipe seulement
  // Nombre de dossiers à montrer sur l'accueil (le raccourci n'apparaît que s'il y a quelque chose à voir)
  function nb() { return visiblesFamille(enfants(null)).filter(function (d) { return d.publie; }).length; }
  function sousTitre() {
    var l = visiblesFamille(enfants(null)).filter(function (d) { return d.publie; });
    if (!l.length) return 'Photos et vidéos du club';
    var neuf = l.filter(function (d) { return d.publie_le && Date.now() - new Date(d.publie_le).getTime() < 7 * 86400e3; }).length;
    return neuf ? neuf + ' nouveau' + (neuf > 1 ? 'x' : '') + ' dossier' + (neuf > 1 ? 's' : '') : l.length + ' dossier' + (l.length > 1 ? 's' : '');
  }
  function total(id) {
    var r = D.resume[id] || {}, n = (r.nb_photos || 0) + (r.nb_videos || 0);
    enfants(id).forEach(function (d) { n += total(d.id); });
    return n;
  }
  function compteTxt(d) {
    var r = D.resume[d.id] || {}, l = [], sd = enfants(d.id).length;
    if (sd) l.push(sd + ' dossier' + (sd > 1 ? 's' : ''));
    if (r.nb_photos) l.push(r.nb_photos + ' photo' + (r.nb_photos > 1 ? 's' : ''));
    if (r.nb_videos) l.push(r.nb_videos + ' vidéo' + (r.nb_videos > 1 ? 's' : ''));
    return l.join(' · ') || 'Bientôt des souvenirs';
  }
  // Couverture : celle du dossier, sinon une photo d'un sous-dossier
  function couverture(id, n) {
    var r = D.resume[id]; if (r && r.couverture) return r.couverture;
    if ((n || 0) > 4) return null;
    var c = null; enfants(id).some(function (d) { c = couverture(d.id, (n || 0) + 1); return !!c; }); return c;
  }
  function carte(d) {
    var c = couverture(d.id), r = D.resume[d.id] || {};
    var badge = !d.publie ? '<span class="souv-dos" style="background:#7b4fa0">Brouillon</span>' : r.a_valider ? '<span class="souv-dos" style="background:#b4532a">' + r.a_valider + ' à valider</span>' : '';
    return '<a class="souv-carte" href="#/souvenirs/' + d.id + '"><span class="souv-couv">' + (c ? '<img data-souv="' + esc(c) + '" alt="" loading="lazy">' : ic('cam', 34)) + badge + '</span>' +
      '<span class="souv-t"><b>' + esc(d.titre) + '</b><span class="xs mut">' + compteTxt(d) + '</span></span></a>';
  }
  // ---------- Dossiers sur demande : on montre le nom et un cadenas, jamais une photo ----------
  function verrou(id) { return D.verrous.filter(function (v) { return v.dossier_id === id; })[0] || null; }
  function verrousDe(id) { return D.verrous.filter(function (v) { return (v.parent_id || null) === (id || null); }); }
  function etatVerrou(v) { return v.statut === 'attente' ? 'Demande envoyée' : v.statut === 'refusee' ? 'Demande non acceptée' : v.statut === 'retiree' ? 'Accès retiré' : 'Demander l\'accès'; }
  function carteVerrou(v) {
    return '<button type="button" class="souv-carte souv-verrou" data-verrou="' + v.dossier_id + '"><span class="souv-couv">' + ic('lock', 34) + '</span>' +
      '<span class="souv-t"><b>' + esc(v.titre) + '</b><span class="xs' + (v.statut ? ' mut' : '') + '"' + (v.statut ? '' : ' style="color:var(--ac);font-weight:700"') + '>' + etatVerrou(v) + '</span></span></button>';
  }
  function lierVerrous(racine) {
    Array.prototype.forEach.call((racine || document).querySelectorAll('[data-verrou]'), function (b) { b.onclick = function () { fenetreAcces(b.dataset.verrou); }; });
  }
  function fenetreAcces(id) {
    var v = verrou(id); if (!v) return;
    if (v.statut) {
      ctx.modale('<div class="stack" style="gap:12px"><b style="font-size:18px;padding-right:36px">' + esc(v.titre) + '</b><span class="small">' +
        (v.statut === 'attente' ? 'Ta demande est envoyée. Tu recevras une notification dès que le club aura répondu.' : 'Le club n\'a pas ouvert ce dossier à ton compte. Pour en parler, contacte le club.') +
        '</span><button class="btn line" id="sa-x">Fermer</button></div>', function () { $('sa-x').onclick = ctx.fermerModale; });
      return;
    }
    ctx.modale('<div class="stack" style="gap:12px"><b style="font-size:18px;padding-right:36px">Demander l\'accès à « ' + esc(v.titre) + ' »</b>' +
      '<span class="mut small">Ce dossier est réservé à certains groupes. Le club lit ta demande et tu reçois une notification avec la réponse.</span>' +
      '<label class="f">Pourquoi veux-tu voir ce dossier ? <span class="mut" style="font-weight:400">(facultatif)</span><textarea class="f" id="sa-m" rows="3" maxlength="300" placeholder="Ex. mon fils était présent à la fête, j\'étais bénévole…"></textarea></label>' +
      '<button class="btn" id="sa-ok">Envoyer la demande</button></div>', function () {
      $('sa-ok').onclick = function () {
        var b = this; b.disabled = true;
        q(sb.rpc('souv_demander', { p_dossier: id, p_motif: $('sa-m').value.trim() || null })).then(function (s) {
          v.statut = s || 'attente'; ctx.fermerModale(); toast(v.statut === 'attente' ? 'Demande envoyée au club' : etatVerrou(v)); ctx.render();
        }).catch(function () { b.disabled = false; toast('Envoi impossible, réessaie'); });
      };
    });
  }
  // Lien direct (mail, message) vers un dossier fermé
  function pageVerrou(v) {
    var p = dossier(v.parent_id);
    setTimeout(function () { lierVerrous($('app')); });
    return entete(v.titre, p ? '#/souvenirs/' + p.id : '#/souvenirs', p ? p.titre : 'Souvenirs') + '<main class="wrap"><section class="card stack" style="gap:10px;text-align:center;padding:26px 18px"><span>' + ic('lock', 34, 'var(--mut)') + '</span>' +
      '<b>Dossier réservé à certains groupes</b><span class="mut small">' + (v.statut === 'attente' ? 'Ta demande est envoyée. Tu recevras une notification dès que le club aura répondu.' : v.statut ? 'Le club n\'a pas ouvert ce dossier à ton compte. Pour en parler, contacte le club.' : 'Tu peux demander au club à voir ses photos et vidéos.') + '</span>' +
      (v.statut ? '' : '<button type="button" class="btn" data-verrou="' + v.dossier_id + '">Demander l\'accès</button>') + '</section></main>';
  }
  function entete(titre, retour, retourTxt, sous) {
    return '<div class="darkhead"><div class="wrap">' + ctx.backLink(retour, retourTxt, true) + '<div class="kicker" style="margin-top:6px">SOUVENIRS DU CLUB</div><h1>' + esc(titre) + '</h1>' + (sous ? '<p class="small" style="color:#c9d6e2;margin:6px 0 0">' + sous + '</p>' : '') + '</div></div>';
  }

  function pageListe() {
    if (!S.user) return entete('Souvenirs', '#/accueil', 'Accueil') + '<main class="wrap"><section class="card stack" style="gap:10px"><b>Connecte-toi pour voir les souvenirs</b><span class="mut small">Les photos et vidéos du club sont réservées aux familles concernées.</span><a class="btn" href="#/profil">Me connecter</a></section></main>';
    if (D.dossiers === null) { charger().then(function () { if (/^#\/souvenirs\/?$/.test(location.hash)) ctx.render(); }); return entete('Souvenirs', '#/accueil', 'Accueil') + '<main class="wrap"><div class="card empty mut">Chargement…</div></main>'; }
    var l = visiblesFamille(enfants(null)), vr = verrousDe(null);
    setTimeout(function () { remplirImages(sb, $('app')); lierVerrous($('app')); });
    return entete('Souvenirs', '#/accueil', 'Accueil', 'Les photos et vidéos des moments du club qui te concernent.') + '<main class="wrap">' +
      (l.length || vr.length ? '<div class="souv-grille">' + l.map(carte).join('') + vr.map(carteVerrou).join('') + '</div>' : '<section class="card stack" style="gap:6px;text-align:center;padding:26px 18px">' + ic('cam', 34, 'var(--mut)') + '<b>Pas encore de souvenirs</b><span class="mut small">Les photos et vidéos des fêtes, stages et animations apparaîtront ici dès que le club les partagera.</span></section>') +
      (ctx.peutGerer() ? '<a class="btn line" href="gestion/#/souvenirs">Gérer les souvenirs (espace gestion)</a>' : '') + '</main>';
  }

  function chargerDossier(id) {
    return Promise.all([
      q(sb.from('souvenirs_medias').select(CHAMPS_M).eq('dossier_id', id).neq('statut', 'couverture').order('cree_le')),
      q(sb.rpc('souv_mon_droit', { p_dossier: id }))
    ]).then(function (r) { D.medias[id] = r[0] || []; D.droit[id] = r[1] || {}; });
  }
  function vignette(m, i, opts) {
    opts = opts || {};
    var etat = m.statut === 'attente' ? '<span class="souv-e">À valider</span>' : m.statut === 'traitement' || m.statut === 'envoi' ? '<span class="souv-e prep">En préparation</span>' : m.statut === 'refuse' ? '<span class="souv-e ko">Refusé</span>' : '';
    var img = m.type === 'video' ? (m.statut === 'traitement' || m.statut === 'envoi' ? '<span class="souv-vide">⏳ Vidéo en préparation</span>' : '<img data-souv-video="' + m.id + '" alt="" loading="lazy">') : '<img data-souv="' + esc(m.chemin) + '" alt="" loading="lazy">';
    var duree = m.type === 'video' && m.duree && m.statut !== 'traitement' && m.statut !== 'envoi' ? '<span class="souv-d">▶ ' + dureeTxt(m.duree) + '</span>' : '';
    return '<button type="button" class="souv-m" data-' + (opts.cle || 'sm') + '="' + i + '" aria-label="' + (m.type === 'video' ? 'Vidéo' : 'Photo') + ' ' + (i + 1) + '">' + img + duree + etat + '</button>';
  }
  function suivreVideos(id) {
    clearTimeout(D.suivi);
    var enCours = (D.medias[id] || []).filter(function (m) { return m.statut === 'traitement' && (m.auteur === S.user.id || (D.droit[id] || {}).droit === 'gerer'); });
    if (!enCours.length) return;
    D.suivi = setTimeout(function () {
      if (location.hash !== '#/souvenirs/' + id) return;
      appeler(sb, 'etat', { medias: enCours.map(function (m) { return m.id; }) }).then(function (r) {
        var change = false;
        enCours.forEach(function (m) { var e = (r.etats || {})[m.id]; if (e && e !== m.statut) { m.statut = e; change = true; } });
        if (change) { chargerDossier(id).then(function () { remplirZone(id); }); charger(); } else suivreVideos(id);
      }).catch(function () { });
    }, 8000);
  }
  function remplirZone(id) {
    var z = $('souv-zone'); if (!z) return;
    var d = dossier(id), dr = D.droit[id] || {}, l = D.medias[id] || [], moi = S.user.id;
    var vus = l.filter(function (m) { return m.statut === 'publie' || (m.auteur === moi && m.statut !== 'publie'); });
    var aValider = dr.valider ? l.filter(function (m) { return m.statut === 'attente' && m.auteur !== moi; }) : [];
    var h = '';
    if (dr.droit) {
      h += '<section class="card stack" style="gap:8px"><b>' + (dr.droit === 'gerer' ? 'Ajouter des photos et vidéos' : 'Partage tes souvenirs') + '</b>' +
        '<span class="mut small">' + (dr.droit === 'gerer' ? 'Elles sont visibles tout de suite par les personnes concernées.' : dr.statut === 'attente' ? 'Ajoute tes photos et vidéos de ce moment : elles seront visibles après validation par le club.' : 'Ajoute tes photos et vidéos de ce moment : elles seront visibles par toutes les personnes concernées.') +
        (D.reglages.video_max_min && dr.droit !== 'gerer' ? ' Vidéos de ' + D.reglages.video_max_min + ' min maximum.' : '') + '</span>' +
        '<label class="btn"' + (D.envoi ? ' style="opacity:.55;pointer-events:none"' : '') + '>' + ic('plus', 18) + ' Choisir des photos ou vidéos<input type="file" id="souv-f" accept="image/*,video/*" multiple hidden></label>' +
        '<div id="souv-envoi"' + (D.envoi ? '' : ' hidden') + '></div></section>';
    }
    if (aValider.length) h += '<section class="card stack" style="gap:10px;border:2px solid var(--ac)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>À valider (' + aValider.length + ')</b><button class="btn" id="souv-tout" style="width:auto;min-height:38px">Tout valider</button></div>' +
      '<span class="mut small">Envoyés par les membres. Touche un souvenir pour le voir, puis valide ou refuse.</span><div class="souv-medias">' + aValider.map(function (m, i) { return vignette(m, i, { cle: 'sv' }); }).join('') + '</div></section>';
    h += vus.length ? '<div class="souv-medias" id="souv-grille">' + vus.map(function (m, i) { return vignette(m, i); }).join('') + '</div>'
      : enfants(id).length || verrousDe(id).length ? '' : '<section class="card stack mut small" style="text-align:center;padding:22px">Pas encore de photos ni de vidéos dans ce dossier.</section>';
    if (d && d.expire_le) h += '<p class="xs mut" style="text-align:center;margin:4px 0 0">Disponible jusqu\'au ' + new Date(d.expire_le + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + (dr.telechargement ? ' : pense à télécharger tes souvenirs préférés.' : '.') + '</p>';
    z.innerHTML = h;
    remplirImages(sb, z);
    var ouvrir = function (liste, i, valider) {
      var tel = !!dr.telechargement;
      var v = visionneuse(liste.map(function (m) { return Object.assign({ peutSupprimer: m.auteur === moi || dr.droit === 'gerer' }, m); }), i, {
        sb: sb, telechargement: tel, toast: toast, titre: d ? d.titre : 'souvenir',
        surSupprimer: function (m) { appeler(sb, 'supprimer', { medias: [m.id] }).then(function () { toast('Souvenir supprimé'); return Promise.all([chargerDossier(id), charger()]); }).then(function () { remplirZone(id); }).catch(function (e) { toast(e.message); }); },
        surRetrait: function (m, motif) { appeler(sb, 'retrait', { media_id: m.id, motif: motif }).then(function () { toast('Demande envoyée au club'); }).catch(function (e) { toast(e.message); }); }
      });
      if (valider) {
        var barre = document.createElement('div'); barre.style.cssText = 'display:flex;gap:8px;padding:0 14px 12px';
        barre.innerHTML = '<button class="btn" style="background:#1f6f4a" data-ok="1">✓ Valider</button><button class="btn" style="background:#9b2c24" data-ok="0">✗ Refuser</button>';
        var vis = document.querySelector('.souv-vis'); vis.appendChild(barre);
        Array.prototype.forEach.call(barre.querySelectorAll('[data-ok]'), function (b) {
          b.onclick = function () {
            var m = liste[v.index()];
            valider([m.id], b.dataset.ok === '1'); v.fermer();
          };
        });
      }
    };
    var valider = function (ids, ok) {
      q(sb.rpc('souv_valider', { p_medias: ids, p_ok: ok })).then(function (n) { toast(n ? (ok ? 'Validé : visible par les familles' : 'Refusé') : 'Déjà traité'); return Promise.all([chargerDossier(id), charger()]); })
        .then(function () { remplirZone(id); }).catch(function () { toast('Action impossible'); });
    };
    Array.prototype.forEach.call(z.querySelectorAll('[data-sm]'), function (b) { b.onclick = function () { ouvrir(vus, +b.dataset.sm); }; });
    Array.prototype.forEach.call(z.querySelectorAll('[data-sv]'), function (b) { b.onclick = function () { ouvrir(aValider, +b.dataset.sv, valider); }; });
    if ($('souv-tout')) $('souv-tout').onclick = function () { valider(aValider.map(function (m) { return m.id; }), true); };
    if ($('souv-f')) $('souv-f').onchange = function () {
      var f = this.files; if (!f || !f.length) return;
      D.envoi = true; remplirZone(id);
      televerser(sb, id, f, {
        videoMaxMin: dr.droit === 'gerer' ? 30 : (D.reglages.video_max_min || 3),
        surEtat: function (i, n, part) { var b = $('souv-envoi'); if (b) b.innerHTML = '<span class="small">Envoi ' + (i + 1) + ' sur ' + n + '… garde l\'appli ouverte</span><div class="souv-prog"><i style="width:' + Math.round(((i + part) / n) * 100) + '%"></i></div>'; }
      }).then(function (r) {
        D.envoi = null; toast(resumeEnvoi(r));
        if (r.erreurs.length) alert('Certains fichiers n\'ont pas pu être envoyés :\n\n' + r.erreurs.slice(0, 6).join('\n'));
        return Promise.all([chargerDossier(id), charger()]);
      }).then(function () { remplirZone(id); suivreVideos(id); });
    };
    suivreVideos(id);
  }
  function chemin(d) {
    var l = [], x = d, n = 0;
    while (x && x.parent_id && n++ < 10) { x = dossier(x.parent_id); if (x) l.unshift(x); }
    return l;
  }
  function pageDossier(id) {
    if (!S.user) return pageListe();
    if (D.dossiers === null) { charger().then(function () { if (location.hash === '#/souvenirs/' + id) ctx.render(); }); return entete('Souvenirs', '#/souvenirs', 'Souvenirs') + '<main class="wrap"><div class="card empty mut">Chargement…</div></main>'; }
    var d = dossier(id);
    if (!d && verrou(id)) return pageVerrou(verrou(id));
    // Sous-dossier rangé dans un dossier fermé (lien direct) : on propose de demander l'accès au dossier fermé
    if (!d && !(id in D.versVerrou)) {
      D.versVerrou[id] = null;
      q(sb.rpc('souv_verrou', { p_dossier: id })).then(function (v) { D.versVerrou[id] = v; if (verrou(v) && location.hash === '#/souvenirs/' + id) ctx.render(); }).catch(function () { });
    }
    if (!d && verrou(D.versVerrou[id])) return pageVerrou(verrou(D.versVerrou[id]));
    if (!d) return entete('Souvenirs', '#/souvenirs', 'Souvenirs') + '<main class="wrap"><section class="card stack" style="gap:6px"><b>Dossier introuvable</b><span class="mut small">Ce dossier n\'existe plus, ou il ne concerne pas ta famille.</span><a class="btn line" href="#/souvenirs">Voir tous les souvenirs</a></section></main>';
    var parents = chemin(d), parent = parents[parents.length - 1];
    var sd = visiblesFamille(enfants(id)), vr = verrousDe(id);
    var h = entete(d.titre, parent ? '#/souvenirs/' + parent.id : '#/souvenirs', parent ? parent.titre : 'Souvenirs', (d.description ? esc(d.description) : '') + (!d.publie ? (d.description ? '<br>' : '') + '<b>Brouillon :</b> visible seulement par l\'équipe du club.' : '')) + '<main class="wrap">';
    if (parents.length > 1) h += '<div class="souv-chemin mut"><a href="#/souvenirs">Souvenirs</a>' + parents.map(function (p) { return ' › <a href="#/souvenirs/' + p.id + '">' + esc(p.titre) + '</a>'; }).join('') + ' › <b>' + esc(d.titre) + '</b></div>';
    if (sd.length || vr.length) h += '<div class="souv-grille">' + sd.map(carte).join('') + vr.map(carteVerrou).join('') + '</div>';
    h += '<div id="souv-zone" class="stack" style="gap:12px">' + (D.medias[id] ? '' : '<div class="card empty mut">Chargement des photos…</div>') + '</div>';
    if (ctx.peutGerer()) h += '<a class="btn line" href="gestion/#/souvenirs/' + id + '">Gérer ce dossier (espace gestion)</a>';
    h += '</main>';
    setTimeout(function () {
      remplirImages(sb, $('app')); lierVerrous($('app'));
      if (D.medias[id]) remplirZone(id);
      chargerDossier(id).then(function () { if (location.hash === '#/souvenirs/' + id) remplirZone(id); }).catch(function () { var z = $('souv-zone'); if (z) z.innerHTML = '<div class="card empty mut">Impossible de charger les souvenirs. Vérifie ta connexion.</div>'; });
    });
    return h;
  }
  function page(arg) { return arg ? pageDossier(arg) : pageListe(); }
  return { charger: charger, page: page, nb: nb, sousTitre: sousTitre, total: total };
};
})();
