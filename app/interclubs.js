/* Interclubs (13/12/2026) : les équipes du club engagées en championnat FFT, tout au même endroit.
   window.IC_OUTILS : outils partagés avec l'espace gestion (lecture du fichier Ten'Up, import, tuto, petite fenêtre).
   window.IC(ctx) : écrans de l'appli (#/interclubs, #/interclubs/<équipe>), appelés par app.js.
   Les droits sont vérifiés par la base (supabase/interclubs.sql) : l'écran ne fait que montrer ce qui est permis. */
(function () {
'use strict';

var XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
var CLASS_ORDRE = ['NC', '40', '30/5', '30/4', '30/3', '30/2', '30/1', '30', '15/5', '15/4', '15/3', '15/2', '15/1', '15', '5/6', '4/6', '3/6', '2/6', '1/6', '0'];

// ---------- Outils ----------
function escH(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function chargerXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = XLSX_URL; s.onload = function () { ok(window.XLSX); }; s.onerror = function () { ko(new Error('Lecture des fichiers Excel indisponible : vérifie ta connexion')); }; document.head.appendChild(s); });
}
function idsLien(u) {
  u = String(u || '');
  var c = u.match(/championnat\/(\d+)/), p = u.match(/[?&]poule=(\d+)/);
  return { championnat: c ? c[1] : null, poule: p ? p[1] : null };
}
function lienValide(u) { return /^https:\/\/tenup\.fft\.fr\//.test(String(u || '').trim()); }
function isoJour(v, XLSX) {
  if (v == null || v === '') return null;
  if (typeof v === 'number' && XLSX && XLSX.SSF) { var d = XLSX.SSF.parse_date_code(v); return d ? d.y + '-' + ('0' + d.m).slice(-2) + '-' + ('0' + d.d).slice(-2) : null; }
  var m = String(v).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!m) { m = String(v).trim().match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[1] + '-' + m[2] + '-' + m[3] : null; }
  var a = m[3].length === 2 ? '20' + m[3] : m[3];
  return a + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
}
function txt(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
function sansAccent(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

// Lit l'export Ten'Up « Calendrier, résultats et classement » (un fichier = une poule)
function lireTenup(fichier) {
  return chargerXlsx().then(function (XLSX) {
    return fichier.arrayBuffer().then(function (buf) {
      var wb = XLSX.read(buf, { type: 'array' });
      var ws = wb.Sheets[wb.SheetNames[0]];
      var L = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
      var R = { titre: '', division: '', calendrier: [], classement: [], championnat: null, poule: null };
      var m = String(fichier.name || '').match(/championnat_(\d+)_poule_(\d+)/i);
      if (m) { R.championnat = m[1]; R.poule = m[2]; }
      var mode = null;
      L.forEach(function (row) {
        var a = txt(row[0]), b = txt(row[1]), al = sansAccent(a), bl = sansAccent(b);
        if (!a && !b) { mode = null; return; }
        if (al === 'journee' && /date/.test(bl)) { mode = 'cal'; return; }
        if (al === 'classement' && /equipe/.test(bl)) { mode = 'cls'; return; }
        if (mode === 'cal') {
          R.calendrier.push({ journee: parseInt(a, 10) || null, date: isoJour(row[1], XLSX), domicile: txt(row[2]), exterieur: txt(row[3]), resultat: txt(row[4]) });
          return;
        }
        if (mode === 'cls') {
          R.classement.push({ rang: parseInt(a, 10) || null, equipe: b, points: txt(row[2]), rencontres: txt(row[3]), matchs: txt(row[4]), sets: txt(row[5]), jeux: txt(row[6]) });
          return;
        }
        if (!R.division && /poule|division/i.test(a)) { R.division = a; return; }
        if (!R.titre && a && !/^calendrier/i.test(al)) R.titre = a;
      });
      if (!R.calendrier.length && !R.classement.length) throw new Error('Ce fichier ne ressemble pas à l\'export Ten\'Up « Calendrier, résultats et classement »');
      var eqs = [];
      R.classement.forEach(function (c) { if (c.equipe && eqs.indexOf(c.equipe) < 0) eqs.push(c.equipe); });
      R.calendrier.forEach(function (c) { [c.domicile, c.exterieur].forEach(function (n) { if (n && eqs.indexOf(n) < 0) eqs.push(n); }); });
      R.equipes = eqs;
      return R;
    });
  });
}

// ---------- Petite fenêtre (même rendu dans l'appli et dans la gestion) ----------
(function () {
  if (document.getElementById('ic-css')) return;
  var s = document.createElement('style'); s.id = 'ic-css';
  s.textContent = '.ic-f{position:fixed;inset:0;z-index:220;background:rgba(10,25,40,.55);display:flex;align-items:flex-end;justify-content:center}' +
    '@media(min-width:700px){.ic-f{align-items:center}}' +
    '.ic-d{background:var(--card,#fff);color:var(--tx,#12304a);border-radius:20px 20px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom,0px));width:100%;max-width:520px;max-height:92vh;overflow:auto;position:relative;display:flex;flex-direction:column;gap:12px}' +
    '@media(min-width:700px){.ic-d{border-radius:20px}}' +
    '.ic-d h3{margin:0;font-size:19px;padding-right:36px}.ic-x{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;border:0;background:var(--soft,#eef2f5);color:inherit;font-size:20px;cursor:pointer}' +
    '.ic-etape{display:flex;gap:12px;align-items:flex-start;font-size:15px;line-height:1.45}.ic-etape b.n{flex:none;width:28px;height:28px;border-radius:50%;background:var(--navy,#0B3547);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:14px}' +
    '.ic-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.ic-seg button{min-height:44px;border-radius:12px;border:1px solid var(--bd,#d6dee5);background:var(--card,#fff);color:var(--tx,#12304a);font:inherit;font-size:14px;font-weight:600;cursor:pointer}' +
    '.ic-seg button.oui.on{background:#1f9d55;border-color:#1f9d55;color:#fff}.ic-seg button.non.on{background:#a3261c;border-color:#a3261c;color:#fff}.ic-seg button.peutetre.on{background:#d9902a;border-color:#d9902a;color:#fff}' +
    '.ic-rk{display:grid;grid-template-columns:30px minmax(0,1fr) 40px 52px;gap:6px;align-items:center;padding:9px 0;border-top:1px solid var(--line,#e7ecf0);font-size:14px}.ic-rk.h{font-size:12px;color:var(--mut,#6b7c8a);font-weight:600;border-top:0}.ic-rk.me{background:var(--sun,#fff3c4);color:#12304a;font-weight:700;border-radius:10px;padding:9px 6px;margin:0 -6px;border-top:0}' +
    '.ic-slot{display:grid;grid-template-columns:38px minmax(0,1fr);gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--line,#e7ecf0)}.ic-slot b.k{font-size:13px;color:var(--mut,#6b7c8a)}' +
    '.ic-pill{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:600;padding:3px 9px;border-radius:999px;background:var(--soft,#eef2f5);color:var(--tx,#12304a);white-space:nowrap}' +
    '.ic-pill.ok{background:#dff3e7;color:#145c34}.ic-pill.ko{background:#f8dcd8;color:#8a1f16}.ic-pill.warn{background:#fbe9cc;color:#7a4a09}.ic-pill.cap{background:#12304a;color:#fff}' +
    '.ic-jr{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.ic-jr button{flex:none;min-height:40px;padding:0 12px;border-radius:12px;border:1px solid var(--bd,#d6dee5);background:var(--card,#fff);color:inherit;font:inherit;font-size:13px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15}' +
    '.ic-jr button.on{background:var(--navy,#0B3547);border-color:var(--navy,#0B3547);color:#fff}.ic-jr button small{font-size:11px;opacity:.8}' +
    '.ic-cl-w{overflow-x:auto;margin:0 -4px;-webkit-overflow-scrolling:touch}.ic-cl{border-collapse:collapse;width:100%;min-width:560px;font-size:13px}' +
    '.ic-cl th{font-size:11px;font-weight:600;color:var(--mut,#6b7c8a);text-align:center;padding:6px 4px;white-space:nowrap}.ic-cl td{text-align:center;padding:8px 4px;border-top:1px solid var(--line,#e7ecf0);white-space:nowrap;vertical-align:top}' +
    '.ic-cl td small{display:block;font-size:11px;color:var(--mut,#6b7c8a);font-weight:400}.ic-cl .eq{text-align:left;position:sticky;left:0;background:var(--card,#fff);max-width:120px;overflow:hidden;text-overflow:ellipsis;padding-left:6px}' +
    '.ic-cl tr.me td{background:var(--sun,#fff3c4);color:#12304a;font-weight:700}.ic-cl tr.me td small{color:#5a4a12}' +
    '.ic-fm{display:flex;gap:8px;flex-wrap:wrap}.ic-fm a{position:relative;width:84px;height:110px;border-radius:10px;overflow:hidden;background:var(--soft,#eef2f5);display:block;border:1px solid var(--bd,#d6dee5)}.ic-fm img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.ic-fm button{position:absolute;top:4px;right:4px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(0,0,0,.6);color:#fff;font-size:15px;cursor:pointer;line-height:1}' +
    '.ic-choix{display:flex;gap:10px;align-items:center;min-height:46px;padding:0 12px;border:1px solid var(--bd,#d6dee5);border-radius:12px;font-size:15px;cursor:pointer}.ic-choix input{width:20px;height:20px}' +
    '.ic-ligne{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line,#e7ecf0);font-size:14px}.ic-ligne:first-child{border-top:0}';
  document.head.appendChild(s);
})();
function fenetre(titre, html, lier) {
  fermerFenetre();
  var f = document.createElement('div'); f.className = 'ic-f'; f.id = 'ic-fen';
  f.innerHTML = '<div class="ic-d" role="dialog" aria-modal="true"><button class="ic-x" id="ic-x" aria-label="Fermer">×</button><h3>' + escH(titre) + '</h3>' + html + '</div>';
  f.addEventListener('click', function (e) { if (e.target === f) fermerFenetre(); });
  document.body.appendChild(f);
  document.getElementById('ic-x').onclick = fermerFenetre;
  if (lier) lier(f);
  return f;
}
function fermerFenetre() { var f = document.getElementById('ic-fen'); if (f) f.remove(); }

// Tuto « Comment mettre à jour ? » (texte en plus réglable par le club)
function tuto(equipe, complement) {
  var lien = equipe && lienValide(equipe.tenup_lien) ? equipe.tenup_lien : null;
  fenetre('Mettre à jour depuis Ten\'Up', '<div class="ic-etape"><b class="n">1</b><span>Ouvre la poule de l\'équipe sur Ten\'Up' + (lien ? ' : <a href="' + escH(lien) + '" target="_blank" rel="noopener">ouvrir ma poule</a>' : ' (lien à demander à la direction sportive)') + '.</span></div>' +
    '<div class="ic-etape"><b class="n">2</b><span>Touche l\'icône de téléchargement du championnat, en haut de la page.</span></div>' +
    '<div class="ic-etape"><b class="n">3</b><span>Choisis <b>« Calendrier, résultats et classement »</b>, puis <b>Confirmer</b>. Le fichier Excel arrive dans tes téléchargements.</span></div>' +
    '<div class="ic-etape"><b class="n">4</b><span>Reviens ici, touche <b>« Mettre à jour »</b> et choisis ce fichier. Les dates, les résultats et le classement se mettent à jour pour toute l\'équipe.</span></div>' +
    (complement ? '<div style="font-size:14px;line-height:1.45;white-space:pre-line;color:var(--mut,#6b7c8a)">' + escH(complement) + '</div>' : '') +
    '<button class="btn" id="ic-tok" style="margin-top:4px">J\'ai compris</button>', function () { document.getElementById('ic-tok').onclick = fermerFenetre; });
}

// Import complet : lecture du fichier, choix de l'équipe du club la première fois, envoi à la base, proposition de prévenir l'équipe
function importer(o) {
  // o : { sb, equipe, fichier, toast, fini(resultat) }
  var e = o.equipe, toast = o.toast || function () { };
  return lireTenup(o.fichier).then(function (R) {
    var ids = idsLien(e.tenup_lien);
    if (R.championnat && (e.tenup_championnat || ids.championnat) && R.championnat !== (e.tenup_championnat || ids.championnat)) throw new Error('Ce fichier vient d\'un autre championnat que celui de l\'équipe. Vérifie que tu as téléchargé la bonne poule.');
    if (R.poule && (e.tenup_poule || ids.poule) && R.poule !== (e.tenup_poule || ids.poule)) throw new Error('Ce fichier vient d\'une autre poule que celle de l\'équipe. Vérifie que tu as téléchargé la bonne poule.');
    var envoyer = function (nom) {
      var p = { championnat: R.championnat || ids.championnat, poule: R.poule || ids.poule, titre: R.titre, division: R.division, equipe: nom, classement: R.classement, calendrier: R.calendrier };
      return o.sb.rpc('ic_import_tenup', { p_equipe: e.id, p: p }).then(function (r) {
        if (r.error) throw new Error(r.error.message || 'Mise à jour impossible');
        var res = r.data || {}, l = [];
        if (res.nouvelles) l.push(res.nouvelles + ' rencontre' + (res.nouvelles > 1 ? 's' : '') + ' ajoutée' + (res.nouvelles > 1 ? 's' : ''));
        if (res.resultats) l.push(res.resultats + ' résultat' + (res.resultats > 1 ? 's' : '') + ' repris');
        toast('Poule mise à jour' + (l.length ? ' : ' + l.join(', ') : ''));
        var dates = res.dates || [];
        if (dates.length) {
          fenetre('Des dates ont changé sur Ten\'Up', '<div style="font-size:14px;line-height:1.5">' + dates.map(function (d) {
            return '<div class="ic-ligne"><span>' + escH(d.adversaire) + '</span><span><s class="mut">' + escH(jourCourt(d.avant)) + '</s> → <b>' + escH(jourCourt(d.apres)) + '</b></span></div>';
          }).join('') + '</div><span style="font-size:14px">Prévenir l\'équipe (notification et message dans la discussion) ?</span>' +
            '<button class="btn" id="ic-pv">Prévenir l\'équipe</button><button class="btn line" id="ic-npv">Pas maintenant</button>', function () {
            document.getElementById('ic-npv').onclick = function () { fermerFenetre(); if (o.fini) o.fini(res); };
            document.getElementById('ic-pv').onclick = function () {
              this.disabled = true;
              o.sb.rpc('ic_prevenir_dates', { p_equipe: e.id, p_rencontres: dates.map(function (d) { return d.id; }) }).then(function (x) {
                fermerFenetre(); toast(x.error ? 'Envoi impossible' : 'Équipe prévenue'); if (o.fini) o.fini(res);
              });
            };
          });
        } else if (o.fini) o.fini(res);
        return res;
      });
    };
    if (e.tenup_nom && R.equipes.indexOf(e.tenup_nom) >= 0) return envoyer(e.tenup_nom);
    // Première importation (ou nom changé) : quelle est l'équipe du club dans cette poule ?
    return new Promise(function (ok, ko) {
      var cle = sansAccent(o.motClub || '');
      fenetre('Quelle est l\'équipe du club ?', '<span style="font-size:14px">Choisis le nom de l\'équipe du club tel qu\'il apparaît sur Ten\'Up. L\'appli s\'en souviendra.</span>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' + R.equipes.map(function (n, i) {
          var pre = cle && sansAccent(n).indexOf(cle) >= 0;
          return '<label style="display:flex;gap:10px;align-items:center;min-height:44px;padding:0 12px;border:1px solid var(--bd,#d6dee5);border-radius:12px;font-size:14px"><input type="radio" name="ic-eq" value="' + i + '"' + (pre ? ' checked' : '') + '> ' + escH(n) + '</label>';
        }).join('') + '</div><button class="btn" id="ic-eqok">Mettre à jour</button>', function (f) {
        document.getElementById('ic-eqok').onclick = function () {
          var c = f.querySelector('input[name=ic-eq]:checked'); if (!c) { toast('Choisis l\'équipe du club'); return; }
          this.disabled = true; fermerFenetre();
          envoyer(R.equipes[+c.value]).then(ok, ko);
        };
      });
    });
  });
}
// Valeur Ten'Up « +5 ( +7 / -2 ) » → { v: '+5', d: '+7 / -2' } ; « 3 ( 3V / 0N / 0D ) » → { v: '3', d: '3V 0N 0D' }
function decouper(t) {
  var m = String(t == null ? '' : t).match(/^\s*([^()]*?)\s*(?:\((.*)\))?\s*$/);
  return { v: m ? m[1] : String(t || ''), d: m && m[2] ? m[2].trim().replace(/\s*\/\s*/g, m[2].indexOf('V') >= 0 ? ' ' : ' / ') : '' };
}
// Classement complet de la poule : points, rencontres disputées (V/N/D), différences de matchs, de sets et de jeux
function tableClassement(cl, nomClub, escF) {
  var cel = function (t, fort) { var x = decouper(t); return '<td' + (fort ? ' style="font-weight:700"' : '') + '>' + escF(x.v) + (x.d ? '<small>' + escF(x.d) + '</small>' : '') + '</td>'; };
  return '<div class="ic-cl-w"><table class="ic-cl"><thead><tr><th>#</th><th class="eq">Équipe</th><th>Pts</th><th>Renc.</th><th>Diff. matchs</th><th>Diff. sets</th><th>Diff. jeux</th></tr></thead><tbody>' + cl.map(function (c) {
    return '<tr' + (c.equipe === nomClub ? ' class="me"' : '') + '><td>' + escF(c.rang || '') + '</td><td class="eq">' + escF(c.equipe) + '</td>' + cel(c.points, true) + cel(c.rencontres) + cel(c.matchs) + cel(c.sets) + cel(c.jeux) + '</tr>';
  }).join('') + '</tbody></table></div>';
}
// Photo réduite en JPEG (2000 px de côté au plus) avant l'envoi
function photoJpeg(fichier) {
  return new Promise(function (ok, ko) {
    var u = URL.createObjectURL(fichier), i = new Image();
    i.onload = function () {
      var w = i.naturalWidth, h = i.naturalHeight, k = Math.min(1, 2000 / Math.max(w, h)), c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      c.toBlob(function (b) { b ? ok(b) : ko(new Error('Photo illisible')); }, 'image/jpeg', 0.85);
    };
    i.onerror = function () { URL.revokeObjectURL(u); ko(new Error(/hei[cf]$/i.test(fichier.name || '') ? 'Photo au format HEIC non lisible ici : prends-la directement depuis l\'appli' : 'Photo illisible')); };
    i.src = u;
  });
}
var LIENS_PH = {};
function lienPhoto(sb, chemin) {
  if (LIENS_PH[chemin] && LIENS_PH[chemin].t > Date.now() - 50 * 60000) return Promise.resolve(LIENS_PH[chemin].u);
  return Promise.resolve().then(function () { return sb.storage.from('interclubs').createSignedUrl(chemin, 3600); }).then(function (r) { if (r.error || !r.data) throw r.error || new Error('photo'); LIENS_PH[chemin] = { u: r.data.signedUrl, t: Date.now() }; return r.data.signedUrl; });
}
function jourCourt(iso) { return iso ? new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) : '?'; }
function jourLong(iso) { return iso ? new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Date à venir'; }
function heureTxt(h) { return h ? String(h).slice(0, 5).replace(':', 'h') : ''; }
function rangClass(c) { var i = CLASS_ORDRE.indexOf(String(c || '').trim()); return i < 0 ? -1 : i; }
function aujourdhui() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
// Rencontre à montrer par défaut : la prochaine (pas annulée), sinon la dernière jouée
function prochaine(l) {
  var auj = aujourdhui(), a = l.filter(function (r) { return r.statut !== 'annulee' && (!r.jour || r.jour >= auj); }).sort(function (x, y) { return String(x.jour || '9999').localeCompare(String(y.jour || '9999')); });
  if (a.length) return a[0];
  return l.slice().sort(function (x, y) { return String(y.jour || '').localeCompare(String(x.jour || '')); })[0] || null;
}

// Ce que les capitaines peuvent faire : [clé du réglage « interclubs », texte, précision, valeur tant que le club n'a rien réglé].
// La même valeur de départ est dans la base (prive.ic_reglage). Réglé dans Rôles et accès ou dans Interclubs › Réglages.
var DROITS_CAP = [
  ['cap_tenup', 'Mettre à jour la poule depuis Ten\'Up', '', true],
  ['cap_rencontres', 'Modifier les rencontres et corriger les dispos', 'Date, heure, rendez-vous, report, annulation.', true],
  ['cap_compo', 'Faire et publier la compo', '', true],
  ['cap_orga', 'Gérer « qui ramène quoi » et le covoiturage', '', true],
  ['cap_joueurs', 'Ajouter des joueurs à l\'équipe et des personnes à la discussion', 'Un capitaine ne retire que les personnes ajoutées par un capitaine. La direction est prévenue quand l\'équipe change.', true]
];
function droitCap(reg, cle) {
  if (reg && reg[cle] != null) return reg[cle] !== false;
  var d = DROITS_CAP.filter(function (x) { return x[0] === cle; })[0]; return !d || d[3];
}

window.IC_OUTILS = { DROITS_CAP: DROITS_CAP, droitCap: droitCap, photoJpeg: photoJpeg, lienPhoto: lienPhoto, lireTenup: lireTenup, importer: importer, idsLien: idsLien, lienValide: lienValide, tuto: tuto, fenetre: fenetre, fermerFenetre: fermerFenetre, jourCourt: jourCourt, jourLong: jourLong, tableClassement: tableClassement, heureTxt: heureTxt, prochaine: prochaine, rangClass: rangClass, CLASS_ORDRE: CLASS_ORDRE };

// ---------- Écrans de l'appli ----------
window.IC = function (ctx) {
  var S = ctx.S, sb = ctx.sb, q = ctx.q, esc = ctx.esc, ic = ctx.ic, $ = ctx.$, toast = ctx.toast;
  var D = { equipes: null, mes: {}, renc: [], reg: {}, det: {}, sel: {} };
  var ko = function (e) { toast(e && e.message && !/JWT|fetch/i.test(e.message) ? e.message : 'Action impossible, réessaie'); };

  function charger() {
    D.equipes = null; D.mes = {}; D.renc = []; D.det = {};
    if (!S.user || !sb) { D.equipes = []; return Promise.resolve(); }
    return Promise.all([
      q(sb.from('interclub_equipes').select('*').eq('archive', false).order('ordre').order('nom')),
      S.apercu ? q(sb.from('interclub_joueurs').select('equipe_id, capitaine').in('personne_id', S.pers.map(function (p) { return p.id; }))) : q(sb.rpc('ic_mes_equipes')),
      q(sb.from('interclub_rencontres').select('id, equipe_id, journee, jour, heure, domicile, adversaire, statut, score_club, score_adv')),
      q(sb.from('reglages_publics').select('valeur').eq('cle', 'interclubs').maybeSingle()).catch(function () { return null; })
    ]).then(function (r) {
      D.equipes = r[0] || [];
      (r[1] || []).forEach(function (x) { D.mes[x.equipe_id] = { capitaine: !!x.capitaine }; });
      D.renc = r[2] || [];
      D.reg = (r[3] && r[3].valeur) || {};
    }).catch(function () { D.equipes = []; }); // module pas encore installé : rien à montrer
  }
  function equipe(id) { return (D.equipes || []).filter(function (e) { return e.id === id; })[0] || null; }
  function rencontresDe(id) { return D.renc.filter(function (r) { return r.equipe_id === id; }).sort(function (a, b) { return String(a.jour || '9999').localeCompare(String(b.jour || '9999')) || (a.journee || 0) - (b.journee || 0); }); }
  function nb() { return Object.keys(D.mes).length; }
  function sousTitre() {
    var mieux = null;
    Object.keys(D.mes).forEach(function (id) { var r = prochaine(rencontresDe(id)); if (r && r.jour && r.jour >= aujourdhui() && (!mieux || r.jour < mieux.r.jour)) mieux = { r: r, e: equipe(id) }; });
    if (mieux && mieux.e) return jourCourt(mieux.r.jour) + ' · ' + mieux.e.nom;
    return 'Dispos, compo, classement';
  }
  function peutCap(id, action) { return !S.apercu && (ctx.peutGerer() || (D.mes[id] && D.mes[id].capitaine && droitCap(D.reg, action))); }
  // Voir toutes les équipes sans rien modifier (droit « interclubs_voir » de Rôles et accès, ex. président)
  function voit() { return !!(ctx.peutVoir && ctx.peutVoir()); }
  function entete(titre, retour, retourTxt, sous) {
    return '<div class="darkhead"><div class="wrap">' + ctx.backLink(retour, retourTxt, true) + '<div class="kicker" style="margin-top:6px">INTERCLUBS</div><h1>' + esc(titre) + '</h1>' + (sous ? '<p class="small" style="color:#c9d6e2;margin:6px 0 0">' + sous + '</p>' : '') + '</div></div>';
  }
  function statutPill(r) {
    if (r.statut === 'annulee') return '<span class="ic-pill ko">Annulée</span>';
    if (r.statut === 'reportee') return '<span class="ic-pill warn">Reportée</span>';
    if (r.score_club != null && r.score_adv != null) return '<span class="ic-pill ' + (r.score_club > r.score_adv ? 'ok' : r.score_club < r.score_adv ? 'ko' : '') + '">' + r.score_club + ' – ' + r.score_adv + '</span>';
    return '';
  }

  // ----- Liste des équipes -----
  function carte(e) {
    var r = prochaine(rencontresDe(e.id)), m = D.mes[e.id];
    return '<a class="card stack" href="#/interclubs/' + e.id + '" style="gap:6px;text-decoration:none;color:inherit">' +
      '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>' + esc(e.nom) + '</b>' + (m ? '<span class="ic-pill ' + (m.capitaine ? 'cap' : 'ok') + '">' + (m.capitaine ? 'Capitaine' : 'Mon équipe') + '</span>' : '') + '</div>' +
      (e.tenup_division || e.tenup_titre ? '<span class="xs mut">' + esc([e.tenup_titre, e.tenup_division].filter(Boolean).join(' · ')) + '</span>' : '') +
      (r ? '<span class="small">' + ic('cal', 15) + ' ' + esc(jourCourt(r.jour)) + (r.heure ? ' · ' + heureTxt(r.heure) : '') + ' · ' + (r.domicile ? 'à domicile' : 'à l\'extérieur') + (r.adversaire ? ' contre ' + esc(r.adversaire) : '') + ' ' + statutPill(r) + '</span>' : '<span class="small mut">Calendrier à venir</span>') + '</a>';
  }
  function pageListe() {
    if (!S.user) return entete('Interclubs', '#/accueil', 'Accueil') + '<main class="wrap"><section class="card stack" style="gap:10px"><b>Connecte-toi pour voir les interclubs</b><span class="mut small">Les équipes du club, leurs rencontres et leurs classements sont réservés aux adhérents.</span><a class="btn" href="#/profil">Me connecter</a></section></main>';
    if (D.equipes === null) { charger().then(function () { if (/^#\/interclubs\/?$/.test(location.hash)) ctx.render(); }); return entete('Interclubs', '#/accueil', 'Accueil') + '<main class="wrap"><div class="card empty mut">Chargement…</div></main>'; }
    var mes = D.equipes.filter(function (e) { return D.mes[e.id]; }), autres = D.equipes.filter(function (e) { return !D.mes[e.id]; });
    return entete('Interclubs', '#/accueil', 'Accueil', 'Les équipes du club en championnat : rencontres, dispos, compo et classement.') + '<main class="wrap">' +
      (mes.length ? '<span class="eyebrow">Mes équipes</span>' + mes.map(carte).join('') : '') +
      (autres.length ? '<span class="eyebrow">' + (mes.length ? 'Les autres équipes du club' : 'Les équipes du club') + '</span>' + autres.map(carte).join('') : '') +
      (!D.equipes.length ? '<section class="card stack" style="gap:6px;text-align:center;padding:26px 18px">' + ic('trophy', 34, 'var(--mut)') + '<b>Pas encore d\'équipe</b><span class="mut small">Les équipes du club engagées en interclubs apparaîtront ici.</span></section>' : '') +
      (ctx.peutGerer() ? '<a class="btn line" href="gestion/#/interclubs">Gérer les interclubs (espace gestion)</a>' : '') + '</main>';
  }

  // ----- Fiche d'une équipe -----
  function chargerEquipe(id) {
    var ids = rencontresDe(id).map(function (r) { return r.id; });
    var vide = Promise.resolve([]);
    return Promise.all([
      q(sb.rpc('ic_joueurs', { p_equipe: id })),
      q(sb.from('interclub_rencontres').select('*').eq('equipe_id', id)),
      ids.length ? q(sb.from('interclub_dispos').select('rencontre_id, personne_id, reponse').in('rencontre_id', ids)) : vide,
      ids.length ? q(sb.from('interclub_apports').select('rencontre_id, objet, personne_id').in('rencontre_id', ids)) : vide,
      ids.length ? q(sb.from('interclub_covoit').select('rencontre_id, personne_id, type, places').in('rencontre_id', ids)) : vide,
      peutCap(id, 'cap_joueurs') ? q(sb.rpc('ic_effectif', { p_equipe: id })).catch(function () { return []; }) : vide
    ]).then(function (r) {
      var rr = r[1] || [];
      // Joueurs triés par classement FFT, le mieux classé en premier (sans classement : à la fin)
      (r[0] || []).sort(function (a, b) { return (rangClass(b.classement_fft) - rangClass(a.classement_fft)) || String(a.nom).localeCompare(String(b.nom), 'fr') || String(a.prenom).localeCompare(String(b.prenom), 'fr'); });
      D.renc = D.renc.filter(function (x) { return x.equipe_id !== id; }).concat(rr);
      D.det[id] = { joueurs: r[0] || [], renc: rr, dispos: r[2] || [], apports: r[3] || [], covoit: r[4] || [], effectif: Array.isArray(r[5]) ? r[5] : [] };
    });
  }
  // ----- Effectif et discussion : ce que les capitaines voient et peuvent ajouter -----
  function pillFil(x) { return x.fil === 'sans_compte' ? ' <span class="ic-pill warn">Pas encore sur l\'appli</span>' : x.fil === 'absent' ? ' <span class="ic-pill warn">Pas dans la discussion</span>' : ''; }
  function croix(x) { return x.retirable ? '<button type="button" data-icret="' + x.personne_id + '" aria-label="Retirer ' + esc(x.prenom) + '" style="flex:none;width:36px;height:36px;border-radius:50%;border:0;background:var(--soft);color:var(--tx);font-size:18px;cursor:pointer">×</button>' : ''; }
  function blocEquipe(e, det) {
    var cap = peutCap(e.id, 'cap_joueurs'), eff = {}, amis = [], sans = false;
    (det.effectif || []).forEach(function (x) { eff[x.personne_id] = x; if (x.type === 'discussion') amis.push(x); if (x.fil === 'sans_compte') sans = true; });
    return '<section class="card stack" style="gap:0"><span class="eyebrow" style="margin-bottom:4px">L\'équipe · ' + det.joueurs.length + ' joueur' + (det.joueurs.length > 1 ? 's' : '') + '</span>' + det.joueurs.map(function (j) {
      var x = eff[j.personne_id];
      return '<div class="ic-ligne"><span>' + esc(j.prenom + ' ' + j.nom) + (j.capitaine ? ' <span class="ic-pill cap">' + (j.capitaine === 'adjoint' ? 'Capitaine adjoint' : 'Capitaine') + '</span>' : '') + (x ? pillFil(x) : '') + '</span><span style="display:flex;align-items:center;gap:8px;flex:none"><span class="xs mut">' + esc(j.classement_fft || '') + '</span>' + (x ? croix(x) : '') + '</span></div>';
    }).join('') +
      (amis.length ? '<span class="eyebrow" style="margin:14px 0 4px">Aussi dans la discussion</span>' + amis.map(function (x) { return '<div class="ic-ligne"><span>' + esc(x.prenom + ' ' + x.nom) + pillFil(x) + '</span>' + croix(x) + '</div>'; }).join('') : '') +
      (cap ? (sans ? '<span class="xs mut" style="margin-top:10px">« Pas encore sur l\'appli » : dès que la personne se connecte avec l\'adresse mail donnée au club, elle entre toute seule dans la discussion.</span>' : '') +
        '<button type="button" class="btn line" style="margin-top:12px" data-icaj="1">' + ic('plus', 18) + ' Ajouter quelqu\'un</button>' : '') + '</section>';
  }
  // Ajouter un joueur, ou une personne à la discussion seulement. fini() est appelé après chaque ajout.
  function fenetreAjout(e, fini) {
    var t = null, res = [];
    fenetre('Ajouter quelqu\'un', '<span style="font-size:14px">' + esc(e.nom) + '. <b>Dans l\'équipe</b> : dispos, compo et discussion. <b>Discussion seulement</b> : pour un remplaçant ou un accompagnant.</span>' +
      '<input class="f" id="ica-q" placeholder="Nom ou prénom d\'un adhérent" autocomplete="off"><div id="ica-r" style="display:flex;flex-direction:column;max-height:50vh;overflow:auto"><span class="xs mut">Tape au moins 2 lettres.</span></div>', function () {
      var dessiner = function () {
        var z = $('ica-r'); if (!z) return;
        if ($('ica-q').value.trim().length < 2) { z.innerHTML = '<span class="xs mut">Tape au moins 2 lettres.</span>'; return; }
        z.innerHTML = res.length ? res.map(function (p, i) {
          return '<div class="ic-ligne" style="flex-wrap:wrap"><span style="flex:1 1 150px"><b>' + esc(p.prenom + ' ' + p.nom) + '</b>' + (p.classement_fft ? ' <span class="xs mut">' + esc(p.classement_fft) + '</span>' : '') + (p.compte ? '' : '<br><span class="xs mut">Pas encore sur l\'appli : entrera dans la discussion à sa première connexion</span>') + '</span>' +
            (p.type === 'joueur' ? '<span class="ic-pill ok">Dans l\'équipe</span>' : '<span style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn" style="min-height:40px;width:auto;padding:0 14px;font-size:14px" data-icaou="' + i + '|equipe">Dans l\'équipe</button>' +
              (!e.discussion_id ? '' : p.type === 'discussion' ? '<span class="ic-pill ok">Dans la discussion</span>' : '<button type="button" class="btn line" style="min-height:40px;width:auto;padding:0 14px;font-size:14px" data-icaou="' + i + '|discussion">Discussion seulement</button>') + '</span>') + '</div>';
        }).join('') : '<span class="xs mut">Personne trouvé.</span>';
        Array.prototype.forEach.call(z.querySelectorAll('[data-icaou]'), function (b) {
          b.onclick = function () {
            var v = b.dataset.icaou.split('|'), p = res[+v[0]]; b.disabled = true;
            q(sb.rpc('ic_ajouter', { p_equipe: e.id, p_personne: p.personne_id, p_ou: v[1] })).then(function (fil) {
              p.type = v[1] === 'equipe' ? 'joueur' : 'discussion'; dessiner();
              toast(p.prenom + (v[1] === 'equipe' ? ' est dans l\'équipe' : ' est dans la discussion') + (fil === 'sans_compte' ? ' (dès sa première connexion à l\'appli)' : ''));
              if (fini) fini();
            }).catch(function (x) { b.disabled = false; ko(x); });
          };
        });
      };
      $('ica-q').focus();
      $('ica-q').oninput = function () {
        clearTimeout(t);
        t = setTimeout(function () {
          var c = $('ica-q') ? $('ica-q').value.trim() : '';
          if (c.length < 2) { res = []; return dessiner(); }
          q(sb.rpc('ic_chercher', { p_equipe: e.id, p_q: c })).then(function (l) { if ($('ica-q') && $('ica-q').value.trim() === c) { res = Array.isArray(l) ? l : []; dessiner(); } }).catch(ko);
        }, 250);
      };
    });
  }
  // Depuis la discussion : équipe de ce fil si je peux y ajouter du monde
  function equipeDuFil(did) { return (D.equipes || []).filter(function (e) { return e.discussion_id === did && peutCap(e.id, 'cap_joueurs'); })[0] || null; }
  function manquants(e) { return q(sb.rpc('ic_effectif', { p_equipe: e.id })).then(function (l) { return (Array.isArray(l) ? l : []).filter(function (x) { return x.fil && x.fil !== 'dedans'; }); }).catch(function () { return []; }); }
  function recharger(id) { return chargerEquipe(id).then(function () { if (location.hash.indexOf('#/interclubs/' + id) === 0) ctx.render(); }).catch(ko); }
  function nomJ(det, pid, court) { var j = det.joueurs.filter(function (x) { return x.personne_id === pid; })[0]; return j ? (court ? j.prenom + ' ' + String(j.nom || '').charAt(0) + '.' : j.prenom + ' ' + j.nom) : '?'; }

  function blocRencontre(e, det, r, liste) {
    var cap = peutCap(e.id, 'cap_rencontres');
    var jr = liste.length > 1 ? '<div class="ic-jr">' + liste.map(function (x) {
      return '<button data-icsel="' + x.id + '"' + (x.id === r.id ? ' class="on"' : '') + '>' + (x.journee ? 'J' + x.journee : '·') + '<small>' + esc(x.jour ? new Date(x.jour + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '?') + '</small></button>';
    }).join('') + '</div>' : '';
    var lieu = r.domicile ? 'Au club' : (r.lieu ? '<a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(r.lieu) + '" target="_blank" rel="noopener">' + esc(r.lieu) + '</a>' : 'Adresse à venir');
    return jr + '<section class="card stack" style="gap:8px">' +
      '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="eyebrow">' + (r.journee ? 'Journée ' + r.journee : 'Rencontre') + '</span>' + statutPill(r) + '</div>' +
      '<b style="font-size:18px">' + esc(jourLong(r.jour)) + (r.heure ? ' · ' + heureTxt(r.heure) : '') + '</b>' +
      '<span>' + (r.domicile ? 'À domicile' : 'À l\'extérieur') + (r.adversaire ? ' contre <b>' + esc(r.adversaire) + '</b>' : '') + '</span>' +
      '<span class="small">' + ic('pin', 15) + ' ' + lieu + '</span>' +
      (r.rdv_heure || r.rdv_lieu ? '<span class="small">' + ic('people', 15) + ' Rendez-vous ' + (r.rdv_heure ? 'à ' + heureTxt(r.rdv_heure) : '') + (r.rdv_lieu ? ' · ' + esc(r.rdv_lieu) : '') + '</span>' : '') +
      (r.annule_pluie ? '<span class="small">🌧️ Annulée en cas de pluie</span>' : '') +
      (r.note ? '<span class="small" style="white-space:pre-line">' + esc(r.note) + '</span>' : '') +
      (cap ? '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn line" style="flex:1;min-height:42px" data-icmod="' + r.id + '">' + ic('edit', 16) + ' Modifier la rencontre</button></div>' : '') +
      '</section>';
  }
  function blocDispos(e, det, r) {
    var miens = det.joueurs.filter(function (j) { return j.moi; });
    var rep = {}; det.dispos.filter(function (d) { return d.rencontre_id === r.id; }).forEach(function (d) { rep[d.personne_id] = d.reponse; });
    var h = '';
    if (miens.length && r.statut !== 'annulee') {
      h += '<section class="card stack" style="gap:10px"><span class="eyebrow">' + (miens.length > 1 ? 'Disponibilités' : 'Ma dispo') + '</span>' + miens.map(function (j) {
        var v = rep[j.personne_id];
        return (miens.length > 1 ? '<b class="small">' + esc(j.prenom) + '</b>' : '') + '<div class="ic-seg">' + [['oui', 'Dispo'], ['peutetre', 'Peut-être'], ['non', 'Pas dispo']].map(function (o) {
          return '<button class="' + o[0] + (v === o[0] ? ' on' : '') + '" data-icdis="' + r.id + '|' + j.personne_id + '|' + o[0] + '">' + o[1] + '</button>';
        }).join('') + '</div>';
      }).join('') + '</section>';
    }
    // Qui est dispo : visible par l'équipe et par ceux qui voient tous les interclubs ; les capitaines peuvent corriger
    var cap = peutCap(e.id, 'cap_rencontres'), groupes = { oui: [], peutetre: [], non: [], rien: [] };
    det.joueurs.forEach(function (j) { groupes[rep[j.personne_id] || 'rien'].push(j); });
    if (det.joueurs.length && (miens.length || cap || voit())) {
      var lig = function (cle, titre, cls) {
        if (!groupes[cle].length) return '';
        return '<div class="ic-ligne" style="align-items:flex-start"><span class="ic-pill ' + cls + '">' + titre + ' · ' + groupes[cle].length + '</span><span class="small" style="text-align:right">' + groupes[cle].map(function (j) {
          return cap ? '<a href="#" data-iccor="' + r.id + '|' + j.personne_id + '" style="color:inherit">' + esc(j.prenom + ' ' + String(j.nom || '').charAt(0) + '.') + '</a>' : esc(j.prenom + ' ' + String(j.nom || '').charAt(0) + '.');
        }).join(', ') + '</span></div>';
      };
      h += '<section class="card stack" style="gap:0"><span class="eyebrow" style="margin-bottom:6px">Qui est dispo ?</span>' + lig('oui', 'Dispo', 'ok') + lig('peutetre', 'Peut-être', 'warn') + lig('non', 'Pas dispo', 'ko') + lig('rien', 'Sans réponse', '') +
        (cap ? '<span class="xs mut" style="margin-top:6px">Touche un nom pour corriger sa réponse.</span>' : '') + '</section>';
    }
    return h;
  }
  function blocCompo(e, det, r) {
    var cap = peutCap(e.id, 'cap_compo'), c = r.compo || {}, pub = !!r.compo_publiee_le;
    if (!pub && !cap && !(voit() && r.compo)) return '<section class="card stack" style="gap:4px"><span class="eyebrow">Compo</span><span class="small mut">Pas encore publiée par le capitaine.</span></section>';
    var slots = [], s = c.simples || [], d = c.doubles || [];
    for (var i = 0; i < e.nb_simples; i++) slots.push(['S' + (i + 1), s[i] ? esc(nomJ(det, s[i])) : '<span class="mut">À définir</span>']);
    for (var k = 0; k < e.nb_doubles; k++) { var p = d[k] || []; slots.push(['D' + (k + 1), (p[0] || p[1]) ? esc(p[0] ? nomJ(det, p[0]) : '?') + ' / ' + esc(p[1] ? nomJ(det, p[1]) : '?') : '<span class="mut">À définir</span>']); }
    return '<section class="card stack" style="gap:0"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><span class="eyebrow">Compo</span>' + (pub ? '<span class="xs mut">Publiée le ' + esc(new Date(r.compo_publiee_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })) + '</span>' : '<span class="ic-pill warn">Brouillon</span>') + '</div>' +
      '<div class="small mut" style="padding-bottom:6px">' + esc((e.tenup_nom || e.nom) + (r.adversaire ? ' contre ' + r.adversaire : '')) + '</div>' +
      slots.map(function (x) { return '<div class="ic-slot"><b class="k">' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') +
      (cap ? '<button class="btn' + (pub ? ' line' : '') + '" style="margin-top:10px" data-iccompo="' + r.id + '">' + (pub ? 'Modifier la compo' : (s.length || d.length ? 'Terminer et publier la compo' : 'Faire la compo')) + '</button>' : '') + '</section>';
  }
  // Feuille de match : photos (capitaines et gestion), état Ten'Up seulement à domicile (c'est le club qui reçoit qui la saisit)
  function blocFeuille(e, det, r) {
    var cap = peutCap(e.id, 'cap_rencontres'), f = r.feuilles || [];
    if (r.statut === 'annulee' || (!cap && !f.length)) return '';
    var etat = '';
    if (r.domicile && f.length) etat = r.feuille_tenup === 'rempli' ? '<span class="ic-pill ok">Remplie sur Ten\'Up</span>' : '<span class="ic-pill warn">À remplir sur Ten\'Up</span>';
    setTimeout(function () {
      Array.prototype.forEach.call(document.querySelectorAll('[data-icph]'), function (img) {
        lienPhoto(sb, img.dataset.icph).then(function (u) { img.src = u; img.parentNode.href = u; }).catch(function () { });
      });
    });
    return '<section class="card stack" style="gap:10px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="eyebrow">Feuille de match</span>' + etat + '</div>' +
      (f.length ? '<div class="ic-fm">' + f.map(function (c, i) { return '<a href="#" target="_blank" rel="noopener" aria-label="Voir la feuille de match ' + (i + 1) + '"><img data-icph="' + esc(c) + '" alt="">' + (cap ? '<button data-icfx="' + r.id + '|' + i + '" aria-label="Retirer la photo">×</button>' : '') + '</a>'; }).join('') + '</div>' : '') +
      (!r.domicile ? '<span class="xs mut">À l\'extérieur : c\'est le club qui reçoit qui saisit la feuille sur Ten\'Up.</span>' : '') +
      (f.length && r.feuille_par ? '<span class="xs mut">Ajoutée par ' + esc(r.feuille_par) + '</span>' : '') +
      (cap ? '<label class="btn' + (f.length ? ' line' : '') + '" style="cursor:pointer">' + ic('cam', 18, f.length ? undefined : '#fff') + ' ' + (f.length ? 'Ajouter une photo' : 'Prendre en photo la feuille de match') + '<input type="file" accept="image/*" data-icfeuille="' + r.id + '" hidden></label>' +
        (r.domicile && f.length ? '<button class="btn line" data-icft="' + r.id + '|' + (r.feuille_tenup === 'rempli' ? 'a_remplir' : 'rempli') + '">' + (r.feuille_tenup === 'rempli' ? 'Remettre « À remplir sur Ten\'Up »' : 'Marquer « Remplie sur Ten\'Up »') + '</button>' : '') : '') +
      '</section>';
  }
  function blocOrga(e, det, r) {
    var cap = peutCap(e.id, 'cap_orga'), miens = det.joueurs.filter(function (j) { return j.moi; }), moi = miens[0];
    var pris = {}; det.apports.filter(function (a) { return a.rencontre_id === r.id; }).forEach(function (a) { pris[a.objet] = a.personne_id; });
    var objets = (e.apports || []).slice(); Object.keys(pris).forEach(function (o) { if (objets.indexOf(o) < 0) objets.push(o); });
    var h = '';
    // Qui ramène quoi et « le club fournit » : seulement quand l'équipe reçoit ; covoiturage : seulement à l'extérieur
    if (r.domicile && (objets.length || cap) && r.statut !== 'annulee') {
      h += '<section class="card stack" style="gap:0"><span class="eyebrow" style="margin-bottom:4px">Qui ramène quoi ?</span>' + objets.map(function (o) {
        var p = pris[o], aMoi = p && miens.some(function (j) { return j.personne_id === p; });
        var droite = p ? '<span class="small">' + esc(nomJ(det, p, true)) + '</span>' + (aMoi || cap ? ' <button class="chip" style="height:32px" data-icapp="' + r.id + '|' + esc(o) + '|">Retirer</button>' : '')
          : (moi ? '<button class="chip" style="height:32px" data-icapp="' + r.id + '|' + esc(o) + '|' + moi.personne_id + '">Je m\'en occupe</button>' : '<span class="small mut">Personne</span>');
        return '<div class="ic-ligne"><span>' + esc(o) + '</span><span style="display:flex;gap:6px;align-items:center">' + droite + '</span></div>';
      }).join('') + (cap && moi ? '<div style="display:flex;gap:8px;margin-top:8px;align-items:center"><input class="f" id="ic-obj" maxlength="60" placeholder="Autre chose (ex. Gâteau)" style="min-height:42px;flex:1;min-width:0;width:auto"><button class="btn line" style="min-height:42px;flex:none;width:auto;padding:0 16px" data-icajout="' + r.id + '">Ajouter</button></div>' : '') + '</section>';
    }
    if (r.domicile && e.club_fournit) h += '<section class="card stack" style="gap:4px"><span class="eyebrow">Le club fournit</span><span class="small" style="white-space:pre-line">' + esc(e.club_fournit) + '</span></section>';
    if (e.covoiturage && !r.domicile && r.statut !== 'annulee') {
      var cv = det.covoit.filter(function (x) { return x.rencontre_id === r.id; }), monCv = moi && cv.filter(function (x) { return x.personne_id === moi.personne_id; })[0];
      var cond = cv.filter(function (x) { return x.type === 'conducteur'; }), pass = cv.filter(function (x) { return x.type === 'passager'; });
      h += '<section class="card stack" style="gap:0"><span class="eyebrow" style="margin-bottom:4px">Covoiturage</span>' +
        (cond.length ? cond.map(function (x) { return '<div class="ic-ligne"><span>🚗 ' + esc(nomJ(det, x.personne_id, true)) + '</span><span class="small">' + (x.places || '?') + ' place' + ((x.places || 0) > 1 ? 's' : '') + '</span></div>'; }).join('') : '<div class="ic-ligne"><span class="small mut">Personne ne conduit pour l\'instant</span></div>') +
        (pass.length ? '<div class="ic-ligne"><span class="small">Cherchent une place</span><span class="small" style="text-align:right">' + pass.map(function (x) { return esc(nomJ(det, x.personne_id, true)); }).join(', ') + '</span></div>' : '') +
        (moi ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
          (monCv ? '<button class="btn line" style="flex:1;min-height:42px" data-iccv="' + r.id + '|' + moi.personne_id + '|">Retirer ' + (monCv.type === 'conducteur' ? 'ma voiture' : 'ma demande') + '</button>'
            : '<button class="btn line" style="flex:1;min-height:42px" data-iccond="' + r.id + '|' + moi.personne_id + '">Je conduis</button><button class="btn line" style="flex:1;min-height:42px" data-iccv="' + r.id + '|' + moi.personne_id + '|passager">Je cherche une place</button>') + '</div>' : '') + '</section>';
    }
    return h;
  }
  function blocCalendrier(e, liste, r) {
    if (!liste.length) return '';
    return '<section class="card stack" style="gap:0"><span class="eyebrow" style="margin-bottom:4px">Calendrier de l\'équipe</span>' + liste.map(function (x) {
      return '<a href="#" class="ic-ligne" data-icsel="' + x.id + '" style="text-decoration:none;color:inherit' + (x.id === r.id ? ';font-weight:700' : '') + '"><span>' + (x.journee ? 'J' + x.journee + ' · ' : '') + esc(jourCourt(x.jour)) + '<br><span class="xs mut">' + (x.domicile ? 'Dom.' : 'Ext.') + (x.adversaire ? ' · ' + esc(x.adversaire) : '') + '</span></span>' + (statutPill(x) || '<span class="xs mut">' + (x.heure ? heureTxt(x.heure) : '') + '</span>') + '</a>';
    }).join('') + '</section>';
  }
  function blocClassement(e) {
    var cl = Array.isArray(e.classement) ? e.classement : [], cap = peutCap(e.id, 'cap_tenup'), lien = lienValide(e.tenup_lien) ? e.tenup_lien : null;
    var h = '<section class="card stack" style="gap:0"><span class="eyebrow" style="margin-bottom:4px">Classement de la poule</span>';
    if (cl.length) h += tableClassement(cl, e.tenup_nom, escH) + '<span class="xs mut" style="margin-top:4px">Fais glisser le tableau pour voir les différences de matchs, de sets et de jeux.</span>';
    else h += '<span class="small mut" style="padding:6px 0">Pas encore de classement : il arrive avec la première mise à jour depuis Ten\'Up.</span>';
    if (e.maj_tenup_le) h += '<span class="xs mut" style="margin-top:8px">Mis à jour le ' + esc(new Date(e.maj_tenup_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })) + (e.maj_tenup_par ? ' par ' + esc(e.maj_tenup_par) : '') + '</span>';
    h += '<div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">' +
      (lien ? '<a class="btn line" href="' + esc(lien) + '" target="_blank" rel="noopener">Voir la poule sur Ten\'Up</a>' : '') +
      (cap ? '<label class="btn" style="cursor:pointer">' + ic('dl', 18, '#fff') + ' Mettre à jour<input type="file" id="ic-file" accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" hidden></label>' +
        '<a href="#" id="ic-tuto" class="small" style="text-align:center">Comment mettre à jour ?</a>' : '') + '</div></section>';
    return h;
  }

  function pageEquipe(id) {
    if (!S.user) return pageListe();
    if (D.equipes === null) { charger().then(function () { if (location.hash.indexOf('#/interclubs/' + id) === 0) ctx.render(); }); return entete('Interclubs', '#/interclubs', 'Interclubs') + '<main class="wrap"><div class="card empty mut">Chargement…</div></main>'; }
    var e = equipe(id);
    if (!e) return entete('Équipe introuvable', '#/interclubs', 'Interclubs') + '<main class="wrap"><div class="card empty">Cette équipe n\'existe plus.</div></main>';
    var det = D.det[id];
    if (!det) { chargerEquipe(id).then(function () { if (location.hash.indexOf('#/interclubs/' + id) === 0) ctx.render(); }).catch(function () { D.det[id] = { joueurs: [], renc: [], dispos: [], apports: [], covoit: [] }; ctx.render(); }); return entete(e.nom, '#/interclubs', 'Interclubs') + '<main class="wrap"><div class="card empty mut">Chargement…</div></main>'; }
    var liste = rencontresDe(id).map(function (x) { return det.renc.filter(function (y) { return y.id === x.id; })[0] || x; });
    var r = liste.filter(function (x) { return x.id === D.sel[id]; })[0] || prochaine(liste);
    var membre = !!D.mes[id], capR = peutCap(id, 'cap_rencontres');
    setTimeout(function () { lier(e, det, r); });
    return entete(e.nom, '#/interclubs', 'Interclubs', esc([e.tenup_titre, e.tenup_division].filter(Boolean).join(' · '))) + '<main class="wrap">' +
      (r ? blocRencontre(e, det, r, liste) + blocDispos(e, det, r) + blocCompo(e, det, r) + blocFeuille(e, det, r) + blocOrga(e, det, r)
        : '<section class="card stack" style="gap:6px"><b>Pas encore de rencontre</b><span class="small mut">Le calendrier arrive avec la mise à jour depuis Ten\'Up' + (capR ? ', ou ajoute une rencontre à la main.' : '.') + '</span></section>') +
      (capR ? '<button class="btn line" data-icmod="">' + ic('plus', 18) + ' Ajouter une rencontre</button>' : '') +
      (membre && e.discussion_id ? '<a class="btn navy" href="#/discussion/' + e.discussion_id + '">' + ic('chat', 18, '#fff') + ' Discussion de l\'équipe</a>' : '') +
      blocCalendrier(e, liste, r || {}) + blocClassement(e) +
      blocEquipe(e, det) +
      (ctx.peutGerer() ? '<a class="btn line" href="gestion/#/interclubs/' + id + '">Gérer l\'équipe (espace gestion)</a>' : '') + '</main>';
  }

  // ----- Actions -----
  function lier(e, det, r) {
    var app = $('app'); if (!app) return;
    var tous = function (sel) { return Array.prototype.slice.call(app.querySelectorAll(sel)); };
    tous('[data-icaj]').forEach(function (b) { b.onclick = function () { fenetreAjout(e, function () { recharger(e.id); }); }; });
    tous('[data-icret]').forEach(function (b) {
      b.onclick = function () {
        var x = (det.effectif || []).filter(function (y) { return y.personne_id === b.dataset.icret; })[0]; if (!x) return;
        if (!confirm('Retirer ' + x.prenom + ' ' + x.nom + (x.type === 'joueur' ? ' de l\'équipe et de la discussion ?' : ' de la discussion ?'))) return;
        b.disabled = true;
        q(sb.rpc('ic_retirer', { p_equipe: e.id, p_personne: x.personne_id })).then(function () { toast(x.prenom + (x.type === 'joueur' ? ' ne fait plus partie de l\'équipe' : ' n\'est plus dans la discussion')); recharger(e.id); }).catch(function (y) { b.disabled = false; ko(y); });
      };
    });
    tous('[data-icsel]').forEach(function (b) { b.onclick = function (ev) { ev.preventDefault(); D.sel[e.id] = b.dataset.icsel; ctx.render(); }; });
    tous('[data-icdis]').forEach(function (b) {
      b.onclick = function () {
        var v = b.dataset.icdis.split('|'), actuel = b.classList.contains('on');
        b.disabled = true;
        q(sb.rpc('ic_dispo', { p_rencontre: v[0], p_personne: v[1], p_reponse: actuel ? null : v[2] })).then(function () { toast(actuel ? 'Réponse retirée' : 'Dispo enregistrée'); recharger(e.id); }).catch(function (x) { b.disabled = false; ko(x); });
      };
    });
    tous('[data-iccor]').forEach(function (a) {
      a.onclick = function (ev) {
        ev.preventDefault();
        var v = a.dataset.iccor.split('|');
        fenetre('Dispo de ' + nomJ(det, v[1]), '<div class="ic-seg">' + [['oui', 'Dispo'], ['peutetre', 'Peut-être'], ['non', 'Pas dispo']].map(function (o) { return '<button class="' + o[0] + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div><button class="btn line" data-v="">Effacer la réponse</button>', function (f) {
          Array.prototype.forEach.call(f.querySelectorAll('[data-v]'), function (b) {
            b.onclick = function () { fermerFenetre(); q(sb.rpc('ic_dispo', { p_rencontre: v[0], p_personne: v[1], p_reponse: b.dataset.v || null })).then(function () { toast('Réponse corrigée'); recharger(e.id); }).catch(ko); };
          });
        });
      };
    });
    tous('[data-icapp]').forEach(function (b) {
      b.onclick = function () {
        var v = b.dataset.icapp.split('|'); b.disabled = true;
        q(sb.rpc('ic_apport', { p_rencontre: v[0], p_objet: v[1], p_personne: v[2] || null })).then(function () { toast(v[2] ? 'Merci !' : 'Retiré'); recharger(e.id); }).catch(function (x) { b.disabled = false; ko(x); });
      };
    });
    tous('[data-icajout]').forEach(function (b) {
      b.onclick = function () {
        var o = ($('ic-obj').value || '').trim(), moi = det.joueurs.filter(function (j) { return j.moi; })[0];
        if (!o || !moi) return;
        q(sb.rpc('ic_apport', { p_rencontre: b.dataset.icajout, p_objet: o, p_personne: moi.personne_id })).then(function () { toast('Ajouté'); recharger(e.id); }).catch(ko);
      };
    });
    tous('[data-iccv]').forEach(function (b) {
      b.onclick = function () {
        var v = b.dataset.iccv.split('|'); b.disabled = true;
        q(sb.rpc('ic_covoit', { p_rencontre: v[0], p_personne: v[1], p_type: v[2] || null, p_places: null })).then(function () { toast(v[2] ? 'Demande enregistrée' : 'Retiré'); recharger(e.id); }).catch(function (x) { b.disabled = false; ko(x); });
      };
    });
    tous('[data-iccond]').forEach(function (b) {
      b.onclick = function () {
        var v = b.dataset.iccond.split('|');
        fenetre('Je conduis', '<label class="f">Places libres dans ma voiture<select class="f" id="ic-pl">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<option' + (n === 3 ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label><button class="btn" id="ic-plok">Enregistrer</button>', function () {
          $('ic-plok').onclick = function () { var n = +$('ic-pl').value; fermerFenetre(); q(sb.rpc('ic_covoit', { p_rencontre: v[0], p_personne: v[1], p_type: 'conducteur', p_places: n })).then(function () { toast('Merci pour le covoiturage !'); recharger(e.id); }).catch(ko); };
        });
      };
    });
    tous('[data-icmod]').forEach(function (b) { b.onclick = function () { formRencontre(e, b.dataset.icmod ? det.renc.filter(function (x) { return x.id === b.dataset.icmod; })[0] : null); }; });
    tous('[data-iccompo]').forEach(function (b) { b.onclick = function () { formCompo(e, det, det.renc.filter(function (x) { return x.id === b.dataset.iccompo; })[0]); }; });
    tous('[data-icfeuille]').forEach(function (inp) {
      inp.onchange = function () {
        var fi = this.files && this.files[0]; this.value = ''; if (!fi) return;
        var rr = det.renc.filter(function (x) { return x.id === inp.dataset.icfeuille; })[0]; if (!rr) return;
        var apercu = URL.createObjectURL(fi), dejaEtat = rr.feuille_tenup || 'a_remplir';
        fenetre('Feuille de match', '<img src="' + apercu + '" alt="" style="width:100%;max-height:46vh;object-fit:contain;border-radius:12px;background:var(--soft,#eef2f5)">' +
          (rr.domicile ? '<label class="ic-choix"><input type="radio" name="ic-ft" value="a_remplir"' + (dejaEtat !== 'rempli' ? ' checked' : '') + '> À remplir sur Ten\'Up</label><label class="ic-choix"><input type="radio" name="ic-ft" value="rempli"' + (dejaEtat === 'rempli' ? ' checked' : '') + '> Remplie sur Ten\'Up</label>'
            : '<span class="small mut">À l\'extérieur : c\'est le club qui reçoit qui saisit la feuille sur Ten\'Up. La photo est gardée pour l\'équipe.</span>') +
          '<button class="btn" id="ic-fok">Enregistrer la feuille</button>', function (fen) {
          $('ic-fok').onclick = function () {
            var b = this, c = fen.querySelector('input[name=ic-ft]:checked'), etat = c ? c.value : null;
            b.disabled = true; b.textContent = 'Envoi de la photo…';
            var chemin = e.id + '/' + rr.id + '/' + Date.now() + '.jpg';
            photoJpeg(fi).then(function (blob) { return sb.storage.from('interclubs').upload(chemin, blob, { contentType: 'image/jpeg' }); })
              .then(function (x) { if (x.error) throw x.error; return q(sb.rpc('ic_feuille', { p_rencontre: rr.id, p_feuilles: (rr.feuilles || []).concat([chemin]), p_tenup: etat })); })
              .then(function () { URL.revokeObjectURL(apercu); fermerFenetre(); toast('Feuille de match enregistrée'); recharger(e.id); })
              .catch(function (x) { b.disabled = false; b.textContent = 'Enregistrer la feuille'; sb.storage.from('interclubs').remove([chemin]).then(function () { }, function () { }); ko(x); });
          };
        });
      };
    });
    tous('[data-icft]').forEach(function (b) {
      b.onclick = function () {
        var v = b.dataset.icft.split('|'), rr = det.renc.filter(function (x) { return x.id === v[0]; })[0]; if (!rr) return;
        b.disabled = true;
        q(sb.rpc('ic_feuille', { p_rencontre: rr.id, p_feuilles: rr.feuilles || [], p_tenup: v[1] })).then(function () { toast(v[1] === 'rempli' ? 'Feuille notée comme remplie sur Ten\'Up' : 'Feuille à remplir sur Ten\'Up'); recharger(e.id); }).catch(function (x) { b.disabled = false; ko(x); });
      };
    });
    tous('[data-icfx]').forEach(function (b) {
      b.onclick = function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var v = b.dataset.icfx.split('|'), rr = det.renc.filter(function (x) { return x.id === v[0]; })[0]; if (!rr) return;
        if (!confirm('Retirer cette photo de la feuille de match ?')) return;
        var reste = (rr.feuilles || []).slice(), chemin = reste.splice(+v[1], 1)[0];
        q(sb.rpc('ic_feuille', { p_rencontre: rr.id, p_feuilles: reste, p_tenup: rr.feuille_tenup })).then(function () { return sb.storage.from('interclubs').remove([chemin]); }).then(function () { toast('Photo retirée'); recharger(e.id); }).catch(ko);
      };
    });
    if ($('ic-tuto')) $('ic-tuto').onclick = function (ev) { ev.preventDefault(); tuto(e, D.reg.tuto); };
    if ($('ic-file')) $('ic-file').onchange = function () {
      var f = this.files && this.files[0]; this.value = ''; if (!f) return;
      toast('Lecture du fichier…');
      importer({ sb: sb, equipe: e, fichier: f, toast: toast, motClub: D.reg.mot_club, fini: function () { charger().then(function () { return chargerEquipe(e.id); }).then(ctx.render); } }).catch(ko);
    };
  }

  function formRencontre(e, r) {
    var x = r || { domicile: true, statut: 'prevue' };
    var opt = function (v, t, cur) { return '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + t + '</option>'; };
    fenetre(r ? 'Modifier la rencontre' : 'Nouvelle rencontre',
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="f">Date<input class="f" type="date" id="icr-j" value="' + esc(x.jour || '') + '"></label><label class="f">Heure<input class="f" type="time" id="icr-h" value="' + esc(String(x.heure || '').slice(0, 5)) + '"></label></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="f">Où ?<select class="f" id="icr-d">' + opt('1', 'À domicile', x.domicile ? '1' : '0') + opt('0', 'À l\'extérieur', x.domicile ? '1' : '0') + '</select></label><label class="f">Journée<input class="f" type="number" min="1" max="30" id="icr-n" value="' + esc(x.journee || '') + '"></label></div>' +
      '<label class="f">Adversaire<input class="f" id="icr-a" maxlength="80" value="' + esc(x.adversaire || '') + '"></label>' +
      '<label class="f" id="icr-ll"' + (x.domicile ? ' hidden' : '') + '>Adresse du club adverse<input class="f" id="icr-l" maxlength="200" value="' + esc(x.lieu || '') + '"></label>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="f">Rendez-vous à<input class="f" type="time" id="icr-rh" value="' + esc(String(x.rdv_heure || '').slice(0, 5)) + '"></label><label class="f">Lieu du rendez-vous<input class="f" id="icr-rl" maxlength="120" placeholder="Ex. parking du club" value="' + esc(x.rdv_lieu || '') + '"></label></div>' +
      (r ? '<label class="f">État<select class="f" id="icr-s">' + opt('prevue', 'Prévue', x.statut) + opt('reportee', 'Reportée', x.statut) + opt('annulee', 'Annulée', x.statut) + '</select></label>' : '') +
      '<label class="check"><input type="checkbox" id="icr-p"' + (x.annule_pluie ? ' checked' : '') + '> Annulée en cas de pluie</label>' +
      '<label class="f">Message pour l\'équipe (facultatif)<textarea class="f" id="icr-m" maxlength="500">' + esc(x.note || '') + '</textarea></label>' +
      (r ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="f">Score du club<input class="f" type="number" min="0" max="20" id="icr-sc" value="' + esc(x.score_club == null ? '' : x.score_club) + '"></label><label class="f">Score adverse<input class="f" type="number" min="0" max="20" id="icr-sa" value="' + esc(x.score_adv == null ? '' : x.score_adv) + '"></label></div>' : '') +
      (r ? '<span class="xs mut">Un report, une annulation ou un changement de date ou d\'heure prévient toute l\'équipe (notification et message dans la discussion).</span>' : '') +
      '<button class="btn" id="icr-ok">Enregistrer</button>' + (r ? '<button class="btn line" id="icr-x" style="color:#a3261c">Supprimer la rencontre</button>' : ''), function () {
        $('icr-d').onchange = function () { $('icr-ll').hidden = this.value === '1'; };
        $('icr-ok').onclick = function () {
          var p = { jour: $('icr-j').value || '', heure: $('icr-h').value || '', domicile: $('icr-d').value === '1', journee: $('icr-n').value || '', adversaire: $('icr-a').value, lieu: $('icr-l').value, rdv_heure: $('icr-rh').value || '', rdv_lieu: $('icr-rl').value, annule_pluie: $('icr-p').checked, note: $('icr-m').value };
          if (r) { p.id = r.id; p.statut = $('icr-s').value; p.score_club = $('icr-sc').value; p.score_adv = $('icr-sa').value; } else p.equipe_id = e.id;
          this.disabled = true;
          q(sb.rpc('ic_rencontre', { p: p })).then(function (rid) { fermerFenetre(); D.sel[e.id] = rid; toast('Rencontre enregistrée'); charger().then(function () { return chargerEquipe(e.id); }).then(ctx.render); }).catch(function (x) { $('icr-ok').disabled = false; ko(x); });
        };
        if ($('icr-x')) $('icr-x').onclick = function () {
          if (!confirm('Supprimer cette rencontre ? Les dispos et la compo partent avec elle.')) return;
          q(sb.rpc('ic_rencontre_supprimer', { p_id: r.id })).then(function () { fermerFenetre(); D.sel[e.id] = null; toast('Rencontre supprimée'); charger().then(function () { return chargerEquipe(e.id); }).then(ctx.render); }).catch(ko);
        };
      });
  }

  function formCompo(e, det, r) {
    var rep = {}; det.dispos.filter(function (d) { return d.rencontre_id === r.id; }).forEach(function (d) { rep[d.personne_id] = d.reponse; });
    var ordreRep = { oui: 0, peutetre: 1, undefined: 2, non: 3 };
    var J = det.joueurs.slice().sort(function (a, b) { return (ordreRep[rep[a.personne_id]] - ordreRep[rep[b.personne_id]]) || (rangClass(b.classement_fft) - rangClass(a.classement_fft)) || String(a.nom).localeCompare(b.nom); });
    var c = r.compo || {}, s = (c.simples || []).slice(), d = (c.doubles || []).map(function (x) { return (x || []).slice(); });
    var marque = { oui: ' ✓', peutetre: ' ?', non: ' ✗' };
    var sel = function (id, val) {
      return '<select class="f" id="' + id + '" style="min-height:44px"><option value="">À définir</option>' + J.map(function (j) {
        return '<option value="' + j.personne_id + '"' + (val === j.personne_id ? ' selected' : '') + '>' + esc(j.prenom + ' ' + j.nom + (j.classement_fft ? ' · ' + j.classement_fft : '') + (marque[rep[j.personne_id]] || '')) + '</option>';
      }).join('') + '</select>';
    };
    var h = '<span class="xs mut">✓ dispo · ? peut-être · ✗ pas dispo. Les joueurs disponibles sont en haut de la liste.</span>';
    for (var i = 0; i < e.nb_simples; i++) h += '<div class="ic-slot"><b class="k">S' + (i + 1) + '</b>' + sel('icc-s' + i, s[i]) + '</div>';
    for (var k = 0; k < e.nb_doubles; k++) h += '<div class="ic-slot"><b class="k">D' + (k + 1) + '</b><div style="display:flex;flex-direction:column;gap:6px">' + sel('icc-d' + k + 'a', (d[k] || [])[0]) + sel('icc-d' + k + 'b', (d[k] || [])[1]) + '</div></div>';
    h += '<div id="icc-av" class="small" style="color:#7a4a09"></div><button class="btn" id="icc-pub">Publier et prévenir l\'équipe</button><button class="btn line" id="icc-br">Enregistrer sans publier</button>';
    fenetre('Compo · ' + jourCourt(r.jour) + (r.adversaire ? ' contre ' + r.adversaire : ''), h, function (f) {
      var lire = function () {
        var o = { simples: [], doubles: [] };
        for (var i = 0; i < e.nb_simples; i++) o.simples.push($('icc-s' + i).value || null);
        for (var k = 0; k < e.nb_doubles; k++) o.doubles.push([$('icc-d' + k + 'a').value || null, $('icc-d' + k + 'b').value || null]);
        return o;
      };
      // Avertissements (sans bloquer) : joueur en double dans les simples, ordre des simples par classement, joueur pas dispo
      var verifier = function () {
        var o = lire(), av = [], vus = {};
        o.simples.forEach(function (p, i) { if (p) { if (vus[p]) av.push(nomJ(det, p) + ' est aligné deux fois en simple.'); vus[p] = 1; } });
        for (var i = 1; i < o.simples.length; i++) {
          var a = det.joueurs.filter(function (j) { return j.personne_id === o.simples[i - 1]; })[0], b = det.joueurs.filter(function (j) { return j.personne_id === o.simples[i]; })[0];
          if (a && b && rangClass(b.classement_fft) > rangClass(a.classement_fft) && rangClass(a.classement_fft) >= 0) av.push('S' + (i + 1) + ' (' + b.classement_fft + ') est mieux classé que S' + i + ' (' + a.classement_fft + ') : vérifie l\'ordre des simples.');
        }
        o.doubles.forEach(function (p, k) { if (p[0] && p[0] === p[1]) av.push('D' + (k + 1) + ' : le même joueur deux fois.'); });
        o.simples.concat([].concat.apply([], o.doubles)).forEach(function (p) { if (p && rep[p] === 'non' && av.indexOf(nomJ(det, p) + ' a dit ne pas être dispo.') < 0) av.push(nomJ(det, p) + ' a dit ne pas être dispo.'); });
        $('icc-av').innerHTML = av.map(function (x) { return '⚠️ ' + esc(x); }).join('<br>');
      };
      Array.prototype.forEach.call(f.querySelectorAll('select'), function (x) { x.onchange = verifier; });
      verifier();
      var envoyer = function (pub, b) {
        b.disabled = true;
        q(sb.rpc('ic_compo', { p_rencontre: r.id, p_compo: lire(), p_publier: pub })).then(function () { fermerFenetre(); toast(pub ? 'Compo publiée, l\'équipe est prévenue' : 'Brouillon enregistré'); recharger(e.id); }).catch(function (x) { b.disabled = false; ko(x); });
      };
      $('icc-pub').onclick = function () { envoyer(true, this); };
      $('icc-br').onclick = function () { envoyer(false, this); };
    });
  }

  function page(arg) { return arg ? pageEquipe(arg) : pageListe(); }
  return { charger: charger, page: page, nb: nb, sousTitre: sousTitre, equipeDuFil: equipeDuFil, manquants: manquants, ajouter: function (e, fini) { fenetreAjout(e, function () { delete D.det[e.id]; if (fini) fini(); }); } };
};
})();
