/* Gestion des Interclubs (13/12/2026) : équipes engagées en championnat FFT, joueurs, capitaines, rencontres, poule Ten'Up, réglages.
   Appelé par admin.js (module « interclubs ») ; window.ICG_FICHE ajoute le bloc « Interclubs » dans la fiche d'un adhérent.
   Les droits sont vérifiés par la base (supabase/interclubs.sql) : module « interclubs » de Rôles et accès, direction toujours. */
(function () {
'use strict';
var ROLES = [['', 'Joueur'], ['capitaine', 'Capitaine'], ['adjoint', 'Capitaine adjoint']];
var DROITS = [['cap_tenup', 'Mettre à jour la poule depuis Ten\'Up'], ['cap_rencontres', 'Modifier les rencontres (date, heure, rendez-vous, report, annulation) et corriger les dispos'], ['cap_compo', 'Faire et publier la compo'], ['cap_orga', 'Gérer « qui ramène quoi » et le covoiturage'], ['cap_joueurs', 'Ajouter des joueurs à l\'équipe et des personnes à la discussion (un capitaine ne retire que les personnes ajoutées par un capitaine)']];
var REG_DEF = { cap_tenup: true, cap_rencontres: true, cap_compo: true, cap_orga: true, cap_joueurs: true, apports: ['Viennoiseries', 'Pain', 'Boissons'], club_fournit: 'Les balles et les clés du club house.', tuto: '', mot_club: '' };
function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

window.ICG = function (zone, o) {
  var sb = o.sb, q = o.q, esc = o.esc, $ = o.$, all = o.all, toast = o.toast, O = window.IC_OUTILS;
  if (!O) { zone.innerHTML = '<div class="card empty">Module indisponible : recharge la page.</div>'; return; }
  var EQ = [], RENC = [], JOU = [], REG = {}, onglet = 'equipes';
  var ko = function (e) { toast(e && e.message && !/JWT|fetch/i.test(e.message) ? e.message : 'Action impossible, réessaie'); };
  var reg = function () { return Object.assign({}, REG_DEF, REG); };
  var pers = function (id) { return (o.pers() || []).filter(function (p) { return p.id === id; })[0]; };
  var nomP = function (id) { var p = pers(id); return p ? p.prenom + ' ' + p.nom : '?'; };

  function charger() {
    return Promise.all([
      q(sb.from('interclub_equipes').select('*').order('archive').order('ordre').order('nom')),
      q(sb.from('interclub_rencontres').select('*')),
      q(sb.from('interclub_joueurs').select('*')),
      q(sb.from('reglages_publics').select('valeur').eq('cle', 'interclubs').maybeSingle()).catch(function () { return null; }),
      o.chargerPers()
    ]).then(function (r) { EQ = r[0] || []; RENC = r[1] || []; JOU = r[2] || []; REG = (r[3] && r[3].valeur) || {}; });
  }
  function eq(id) { return EQ.filter(function (e) { return e.id === id; })[0] || null; }
  function rencDe(id) { return RENC.filter(function (r) { return r.equipe_id === id; }).sort(function (a, b) { return String(a.jour || '9999').localeCompare(String(b.jour || '9999')); }); }
  // Joueurs triés par classement FFT, le mieux classé en premier (sans classement : à la fin)
  function rang(pid) { var p = pers(pid); return O.rangClass(p && p.classement_fft); }
  function jouDe(id) { return JOU.filter(function (j) { return j.equipe_id === id; }).sort(function (a, b) { return (rang(b.personne_id) - rang(a.personne_id)) || nomP(a.personne_id).localeCompare(nomP(b.personne_id), 'fr'); }); }

  function dessiner() {
    if (o.id && eq(o.id)) return ficheEquipe(eq(o.id));
    zone.innerHTML = '<div class="chips" style="margin-bottom:14px"><button class="chip' + (onglet === 'equipes' ? ' on' : '') + '" data-ico="equipes">Équipes</button><button class="chip' + (onglet === 'reglages' ? ' on' : '') + '" data-ico="reglages">Réglages</button><span style="flex:1"></span><button class="btn" id="ic-new">Nouvelle équipe</button></div><div id="ic-z"></div>';
    all('[data-ico]').forEach(function (b) { b.onclick = function () { onglet = b.dataset.ico; dessiner(); }; });
    $('ic-new').onclick = function () { formEquipe(null); };
    if (onglet === 'reglages') return reglages($('ic-z'));
    var actives = EQ.filter(function (e) { return !e.archive; }), arch = EQ.filter(function (e) { return e.archive; });
    var ligne = function (e) {
      var r = O.prochaine(rencDe(e.id)), js = jouDe(e.id), caps = js.filter(function (j) { return j.capitaine; });
      var aSaisir = rencDe(e.id).filter(function (x) { return x.domicile && (x.feuilles || []).length && x.feuille_tenup !== 'rempli'; }).length;
      return '<tr' + (e.archive ? ' style="opacity:.6"' : '') + '><td><a href="#/interclubs/' + e.id + '"><b>' + esc(e.nom) + '</b></a>' + (aSaisir ? ' <span class="badge b-warn">' + aSaisir + ' feuille' + (aSaisir > 1 ? 's' : '') + ' à remplir sur Ten\'Up</span>' : '') + '<div class="xs mut">' + esc([e.tenup_titre, e.tenup_division].filter(Boolean).join(' · ') || 'Poule Ten\'Up pas encore importée') + '</div></td>' +
        '<td class="small">' + js.length + '</td><td class="small">' + (caps.length ? caps.map(function (j) { return esc(nomP(j.personne_id)); }).join(', ') : '<span class="badge b-warn">à nommer</span>') + '</td>' +
        '<td class="small">' + (r ? esc(O.jourCourt(r.jour)) + (r.adversaire ? ' · ' + esc(r.adversaire) : '') : '—') + '</td>' +
        '<td class="small">' + (e.maj_tenup_le ? esc(new Date(e.maj_tenup_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })) : '—') + '</td>' +
        '<td class="act"><a class="btn sm line" href="#/interclubs/' + e.id + '">Ouvrir</a></td></tr>';
    };
    $('ic-z').innerHTML = (EQ.length ? '<div class="tw"><table class="t"><thead><tr><th>Équipe</th><th>Joueurs</th><th>Capitaines</th><th>Prochaine rencontre</th><th>Ten\'Up</th><th></th></tr></thead><tbody>' + actives.concat(arch).map(ligne).join('') + '</tbody></table></div>'
      : '<div class="card stack"><b>Aucune équipe pour le moment</b><span class="small">Crée une équipe par championnat (ex. « +45 messieurs », « Coupe de doubles »), ajoute ses joueurs et nomme ses capitaines. Colle le lien Ten\'Up de la poule, puis importe le fichier « Calendrier, résultats et classement » : rencontres et classement se remplissent tout seuls.</span></div>') +
      '<p class="mut xs">Les joueurs retrouvent leur équipe dans l\'appli (raccourci « Interclubs » ajouté tout seul sur leur accueil). Les capitaines gèrent leur équipe depuis l\'appli, selon les droits réglés dans « Réglages ».</p>';
  }

  // ----- Créer ou modifier une équipe -----
  function formEquipe(e) {
    var R = reg(), x = e || { nom: '', saison: String(new Date().getMonth() >= 8 ? new Date().getFullYear() + 1 : new Date().getFullYear()), nb_simples: 4, nb_doubles: 2, tenup_lien: '', rappel: true, covoiturage: true, apports: R.apports, club_fournit: R.club_fournit };
    o.panneau(e ? 'Modifier l\'équipe' : 'Nouvelle équipe', '<div class="stack">' +
      '<label class="l">Nom affiché<input class="f" id="ice-n" maxlength="60" placeholder="Ex. +45 messieurs, Coupe de doubles, 15-16 ans garçons" value="' + esc(x.nom) + '"></label>' +
      '<div class="row3"><label class="l">Saison<input class="f" id="ice-s" maxlength="20" value="' + esc(x.saison || '') + '"></label><label class="l">Nombre de simples<input class="f" type="number" min="0" max="12" id="ice-ns" value="' + esc(x.nb_simples) + '"></label><label class="l">Nombre de doubles<input class="f" type="number" min="0" max="12" id="ice-nd" value="' + esc(x.nb_doubles) + '"></label></div>' +
      '<span class="mut xs">La feuille de compo est créée à partir de ces deux nombres (S1, S2… puis D1, D2…).</span>' +
      '<label class="l">Lien Ten\'Up de la poule<input class="f" id="ice-l" placeholder="https://tenup.fft.fr/championnat/…?division=…&phase=…&poule=…" value="' + esc(x.tenup_lien || '') + '"></label>' +
      '<span class="mut xs">Sur Ten\'Up, ouvre la poule de l\'équipe et copie l\'adresse de la page. Elle sert au bouton « Voir sur Ten\'Up » et vérifie que le fichier importé est le bon.</span>' +
      '<div class="sect">Organisation</div>' +
      '<label class="c"><input type="checkbox" id="ice-r"' + (x.rappel ? ' checked' : '') + '> Rappel à l\'équipe 2 jours avant chaque rencontre</label>' +
      '<label class="c"><input type="checkbox" id="ice-cv"' + (x.covoiturage ? ' checked' : '') + '> Covoiturage (rencontres à l\'extérieur)</label>' +
      '<label class="l">Qui ramène quoi, rencontres à domicile (une ligne par objet)<textarea class="f" id="ice-a" style="min-height:80px">' + esc((x.apports || []).join('\n')) + '</textarea></label>' +
      '<label class="l">Le club fournit, rencontres à domicile<textarea class="f" id="ice-cf" maxlength="300" style="min-height:60px">' + esc(x.club_fournit || '') + '</textarea></label>' +
      (e ? '' : '<label class="c"><input type="checkbox" id="ice-fil" checked> Créer la discussion de l\'équipe (joueurs, parents des jeunes, capitaines, direction)</label>') +
      '<button class="btn" id="ice-ok">' + (e ? 'Enregistrer' : 'Créer l\'équipe') + '</button></div>', function () {
      $('ice-ok').onclick = function () {
        var lien = $('ice-l').value.trim();
        if (!$('ice-n').value.trim()) { toast('Donne un nom à l\'équipe'); return; }
        if (lien && !O.lienValide(lien)) { toast('Le lien doit commencer par https://tenup.fft.fr/'); return; }
        var ids = O.idsLien(lien);
        var row = { nom: $('ice-n').value.trim(), saison: $('ice-s').value.trim() || null, nb_simples: Math.max(0, Math.min(12, +$('ice-ns').value || 0)), nb_doubles: Math.max(0, Math.min(12, +$('ice-nd').value || 0)),
          tenup_lien: lien || null, rappel: $('ice-r').checked, covoiturage: $('ice-cv').checked,
          apports: $('ice-a').value.split('\n').map(function (s) { return s.trim().slice(0, 60); }).filter(Boolean), club_fournit: $('ice-cf').value.trim() || null };
        if (ids.championnat) row.tenup_championnat = ids.championnat;
        if (ids.poule) row.tenup_poule = ids.poule;
        var fil = !e && $('ice-fil').checked;
        this.disabled = true;
        (e ? q(sb.from('interclub_equipes').update(row).eq('id', e.id).select().single()) : q(sb.from('interclub_equipes').insert(row).select().single())).then(function (n) {
          return (fil ? q(sb.rpc('ic_fil', { p_equipe: n.id, p_actif: true })) : Promise.resolve()).then(function () { return n; });
        }).then(function (n) {
          o.fermer(); toast(e ? 'Équipe enregistrée' : 'Équipe créée : ajoute ses joueurs');
          if (!e) location.hash = '#/interclubs/' + n.id; else recharger();
        }).catch(function (x) { $('ice-ok').disabled = false; ko(x); });
      };
    });
  }

  // ----- Fiche d'une équipe -----
  function ficheEquipe(e) {
    var js = jouDe(e.id), rs = rencDe(e.id);
    zone.innerHTML = '<div class="toolbar"><a class="btn sm line" href="#/interclubs">← Toutes les équipes</a><span class="grow"></span><button class="btn sm line" id="icf-mod">Modifier l\'équipe</button>' +
      '<a class="btn sm line" href="../#/interclubs/' + e.id + '" target="_blank" rel="noopener">Voir dans l\'appli</a></div>' +
      '<div class="two"><div class="stack">' +
      '<div class="card stack"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b style="font-size:18px">' + esc(e.nom) + '</b>' + (e.archive ? '<span class="badge">Archivée</span>' : '') + '</div>' +
      '<span class="small mut">' + esc([e.saison, e.nb_simples + ' simple' + (e.nb_simples > 1 ? 's' : '') + ' + ' + e.nb_doubles + ' double' + (e.nb_doubles > 1 ? 's' : ''), e.tenup_titre, e.tenup_division].filter(Boolean).join(' · ')) + '</span></div>' +
      '<div class="card"><div class="sect" style="margin-top:0">Joueurs · ' + js.length + '</div><div class="list">' + (js.length ? js.map(function (j) {
        var p = pers(j.personne_id);
        return '<div class="it"><span class="small"><b>' + esc(nomP(j.personne_id)) + '</b>' + (p && p.classement_fft ? ' <span class="mut xs">' + esc(p.classement_fft) + '</span>' : '') + (p && p.profil === 'jeune' ? ' <span class="badge">jeune</span>' : '') + (j.ajoute_par ? ' <span class="badge">ajouté par un capitaine</span>' : '') + '<span data-icfil="' + j.personne_id + '"></span></span>' +
          '<span style="display:flex;gap:6px;align-items:center"><select class="f" style="width:auto;min-height:32px" data-icrole="' + j.personne_id + '">' + ROLES.map(function (r) { return '<option value="' + r[0] + '"' + ((j.capitaine || '') === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>' +
          '<button class="btn sm ko" data-icdel="' + j.personne_id + '" title="Retirer de l\'équipe">×</button></span></div>';
      }).join('') : '<div class="it mut small">Aucun joueur pour le moment.</div>') + '</div>' +
      '<div class="toolbar" style="margin-top:10px;margin-bottom:0"><input class="f grow" id="icf-q" placeholder="Ajouter un joueur : tape un nom…" autocomplete="off"></div><div id="icf-res" class="list"></div>' +
      '<span class="mut xs">Capitaine et capitaine adjoint ont les mêmes droits sur l\'équipe (réglés dans « Réglages »). Pour un jeune, ses parents reçoivent les messages et répondent aux dispos.</span></div>' +
      '<div class="card"><div class="sect" style="margin-top:0">Rencontres · ' + rs.length + '</div><div class="list">' + (rs.length ? rs.map(function (r) {
        var st = r.statut === 'annulee' ? '<span class="badge" style="background:var(--ko);color:#fff">annulée</span>' : r.statut === 'reportee' ? '<span class="badge b-warn">reportée</span>' : (r.score_club != null ? '<span class="badge' + (r.score_club > r.score_adv ? ' b-ok' : '') + '">' + r.score_club + ' – ' + r.score_adv + '</span>' : '');
        return '<div class="it"><span class="small">' + (r.journee ? 'J' + r.journee + ' · ' : '') + '<b>' + esc(O.jourCourt(r.jour)) + '</b>' + (r.heure ? ' ' + O.heureTxt(r.heure) : '') + ' · ' + (r.domicile ? 'dom.' : 'ext.') + (r.adversaire ? ' · ' + esc(r.adversaire) : '') + (r.compo_publiee_le ? ' · <span class="mut xs">compo publiée</span>' : '') + ((r.feuilles || []).length ? ' · ' + (r.domicile ? (r.feuille_tenup === 'rempli' ? '<span class="badge b-ok">feuille remplie sur Ten\'Up</span>' : '<span class="badge b-warn">feuille à remplir sur Ten\'Up</span>') : '<span class="mut xs">feuille en photo</span>') : '') + '</span><span style="display:flex;gap:6px;align-items:center">' + st + '<button class="btn sm line" data-icren="' + r.id + '">Modifier</button></span></div>';
      }).join('') : '<div class="it mut small">Le calendrier arrive avec l\'import Ten\'Up, ou ajoute les rencontres à la main.</div>') + '</div>' +
      '<div class="toolbar" style="margin-top:10px;margin-bottom:0"><button class="btn sm line" data-icren="">+ Ajouter une rencontre</button></div>' +
      '<span class="mut xs">Dispos, compo, « qui ramène quoi » et covoiturage se gèrent dans l\'appli (bouton « Voir dans l\'appli »), comme le font les capitaines.</span></div>' +
      '</div><div class="stack">' +
      '<div class="card stack"><div class="sect" style="margin-top:0">Poule Ten\'Up</div>' +
      (O.lienValide(e.tenup_lien) ? '<a class="btn sm line" href="' + esc(e.tenup_lien) + '" target="_blank" rel="noopener">Ouvrir la poule sur Ten\'Up</a>' : '<span class="small mut">Pas de lien : ajoute-le dans « Modifier l\'équipe ».</span>') +
      '<label class="btn" style="cursor:pointer">Importer le fichier Ten\'Up<input type="file" id="icf-file" accept=".xlsx,.xls" hidden></label>' +
      '<a href="#" id="icf-tuto" class="small">Comment faire ?</a>' +
      (e.maj_tenup_le ? '<span class="xs mut">Dernière mise à jour le ' + esc(new Date(e.maj_tenup_le).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + (e.maj_tenup_par ? ' par ' + esc(e.maj_tenup_par) : '') + (e.tenup_nom ? '<br>Équipe du club sur Ten\'Up : ' + esc(e.tenup_nom) : '') + '</span>' : '') +
      (Array.isArray(e.classement) && e.classement.length ? O.tableClassement(e.classement, e.tenup_nom, esc) : '') + '</div>' +
      '<div class="card stack"><div class="sect" style="margin-top:0">Discussion de l\'équipe</div>' +
      (e.discussion_id ? '<span class="small">Joueurs, parents des jeunes, capitaines (animateurs) et direction. Les membres suivent l\'équipe tout seuls, même si un compte est créé plus tard.</span><div id="icf-amis"></div><div class="toolbar" style="margin:0"><a class="btn sm line" href="../#/discussion/' + e.discussion_id + '" target="_blank" rel="noopener">Ouvrir</a><button class="btn sm ko" id="icf-filx">Fermer la discussion</button></div>'
        : '<span class="small mut">Pas de discussion pour cette équipe.</span><button class="btn sm" id="icf-fil">Créer la discussion</button>') + '</div>' +
      '<div class="card stack"><div class="sect" style="margin-top:0">Fin de saison</div><button class="btn sm line" id="icf-arch">' + (e.archive ? 'Réactiver l\'équipe' : 'Archiver l\'équipe') + '</button><button class="btn sm ko" id="icf-sup">Supprimer l\'équipe</button>' +
      '<span class="mut xs">Archiver la retire de l\'appli et ferme sa discussion, sans rien effacer. Supprimer efface aussi ses rencontres, dispos et compos.</span></div>' +
      '</div></div>';
    $('icf-mod').onclick = function () { formEquipe(e); };
    // Qui n'est pas encore dans la discussion, et qui y est sans être joueur
    q(sb.rpc('ic_effectif', { p_equipe: e.id })).then(function (l) {
      if (!Array.isArray(l) || !$('icf-mod')) return;
      l.forEach(function (x) {
        var b = zone.querySelector('[data-icfil="' + x.personne_id + '"]');
        if (b && x.type === 'joueur' && (x.fil === 'sans_compte' || x.fil === 'absent')) b.innerHTML = ' <span class="badge b-warn">' + (x.fil === 'sans_compte' ? 'pas encore sur l\'appli' : 'pas dans la discussion') + '</span>';
      });
      var am = l.filter(function (x) { return x.type === 'discussion'; });
      if (!am.length || !$('icf-amis')) return;
      $('icf-amis').innerHTML = '<div class="xs mut" style="margin-top:6px">Dans la discussion sans être joueurs :</div><div class="list">' + am.map(function (x) { return '<div class="it"><span class="small">' + esc(x.prenom + ' ' + x.nom) + (x.fil === 'sans_compte' ? ' <span class="badge b-warn">pas encore sur l\'appli</span>' : '') + '</span><button class="btn sm ko" data-icami="' + x.personne_id + '" title="Retirer de la discussion">×</button></div>'; }).join('') + '</div>';
      all('[data-icami]').forEach(function (b) { b.onclick = function () { b.disabled = true; q(sb.rpc('ic_retirer', { p_equipe: e.id, p_personne: b.dataset.icami })).then(function () { toast('Retiré de la discussion'); recharger(); }).catch(function (x) { b.disabled = false; ko(x); }); }; });
    }).catch(function () { });
    all('[data-icrole]').forEach(function (s) {
      s.onchange = function () { q(sb.from('interclub_joueurs').update({ capitaine: s.value || null }).eq('equipe_id', e.id).eq('personne_id', s.dataset.icrole)).then(function () { toast('Rôle enregistré'); recharger(); }).catch(ko); };
    });
    all('[data-icdel]').forEach(function (b) {
      b.onclick = function () { if (!confirm('Retirer ' + nomP(b.dataset.icdel) + ' de l\'équipe ?')) return; q(sb.from('interclub_joueurs').delete().eq('equipe_id', e.id).eq('personne_id', b.dataset.icdel)).then(function () { toast('Joueur retiré'); recharger(); }).catch(ko); };
    });
    $('icf-q').oninput = function () {
      var t = norm(this.value).trim(), deja = js.map(function (j) { return j.personne_id; });
      if (t.length < 2) { $('icf-res').innerHTML = ''; return; }
      var l = (o.pers() || []).filter(function (p) { return p.actif !== false && deja.indexOf(p.id) < 0 && norm(p.prenom + ' ' + p.nom + ' ' + p.nom + ' ' + p.prenom).indexOf(t) >= 0; }).slice(0, 8);
      $('icf-res').innerHTML = l.length ? l.map(function (p) { return '<div class="it"><span class="small">' + esc(p.prenom + ' ' + p.nom) + (p.classement_fft ? ' <span class="mut xs">' + esc(p.classement_fft) + '</span>' : '') + '</span><button class="btn sm" data-icadd="' + p.id + '">Ajouter</button></div>'; }).join('') : '<div class="it mut small">Personne trouvé.</div>';
      all('[data-icadd]').forEach(function (b) {
        b.onclick = function () { b.disabled = true; q(sb.from('interclub_joueurs').insert({ equipe_id: e.id, personne_id: b.dataset.icadd })).then(function () { toast('Joueur ajouté'); recharger(); }).catch(ko); };
      });
    };
    all('[data-icren]').forEach(function (b) { b.onclick = function () { formRencontre(e, b.dataset.icren ? RENC.filter(function (r) { return r.id === b.dataset.icren; })[0] : null); }; });
    $('icf-tuto').onclick = function (ev) { ev.preventDefault(); O.tuto(e, reg().tuto); };
    $('icf-file').onchange = function () {
      var f = this.files && this.files[0]; this.value = ''; if (!f) return;
      toast('Lecture du fichier…');
      O.importer({ sb: sb, equipe: e, fichier: f, toast: toast, motClub: reg().mot_club, fini: function () { recharger(); } }).catch(ko);
    };
    if ($('icf-fil')) $('icf-fil').onclick = function () { q(sb.rpc('ic_fil', { p_equipe: e.id, p_actif: true })).then(function () { toast('Discussion créée'); recharger(); }).catch(ko); };
    if ($('icf-filx')) $('icf-filx').onclick = function () { if (!confirm('Fermer la discussion de l\'équipe ? Elle est archivée, rien n\'est effacé.')) return; q(sb.rpc('ic_fil', { p_equipe: e.id, p_actif: false })).then(function () { return q(sb.from('interclub_equipes').update({ discussion_id: null }).eq('id', e.id)); }).then(function () { toast('Discussion fermée'); recharger(); }).catch(ko); };
    $('icf-arch').onclick = function () {
      var arch = !e.archive;
      q(sb.from('interclub_equipes').update({ archive: arch }).eq('id', e.id)).then(function () { return e.discussion_id ? q(sb.rpc('ic_fil', { p_equipe: e.id, p_actif: !arch })) : null; }).then(function () { toast(arch ? 'Équipe archivée' : 'Équipe réactivée'); recharger(); }).catch(ko);
    };
    $('icf-sup').onclick = function () {
      if (!confirm('Supprimer « ' + e.nom + ' » ? Ses rencontres, dispos et compos sont effacées. Pour garder l\'historique, archive-la plutôt.')) return;
      (e.discussion_id ? q(sb.rpc('ic_fil', { p_equipe: e.id, p_actif: false })) : Promise.resolve()).then(function () { return q(sb.from('interclub_equipes').delete().eq('id', e.id)); }).then(function () { toast('Équipe supprimée'); location.hash = '#/interclubs'; }).catch(ko);
    };
  }

  function formRencontre(e, r) {
    var x = r || { domicile: true, statut: 'prevue' };
    var opt = function (v, t, cur) { return '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + t + '</option>'; };
    o.panneau(r ? 'Modifier la rencontre' : 'Nouvelle rencontre', '<div class="stack">' +
      '<div class="row3"><label class="l">Date<input class="f" type="date" id="igr-j" value="' + esc(x.jour || '') + '"></label><label class="l">Heure<input class="f" type="time" id="igr-h" value="' + esc(String(x.heure || '').slice(0, 5)) + '"></label><label class="l">Journée<input class="f" type="number" min="1" max="30" id="igr-n" value="' + esc(x.journee || '') + '"></label></div>' +
      '<div class="row3"><label class="l">Où ?<select class="f" id="igr-d">' + opt('1', 'À domicile', x.domicile ? '1' : '0') + opt('0', 'À l\'extérieur', x.domicile ? '1' : '0') + '</select></label><label class="l" style="grid-column:span 2">Adversaire<input class="f" id="igr-a" maxlength="80" value="' + esc(x.adversaire || '') + '"></label></div>' +
      '<label class="l">Adresse (rencontre à l\'extérieur)<input class="f" id="igr-l" maxlength="200" value="' + esc(x.lieu || '') + '"></label>' +
      '<div class="row3"><label class="l">Rendez-vous à<input class="f" type="time" id="igr-rh" value="' + esc(String(x.rdv_heure || '').slice(0, 5)) + '"></label><label class="l" style="grid-column:span 2">Lieu du rendez-vous<input class="f" id="igr-rl" maxlength="120" value="' + esc(x.rdv_lieu || '') + '"></label></div>' +
      (r ? '<div class="row3"><label class="l">État<select class="f" id="igr-s">' + opt('prevue', 'Prévue', x.statut) + opt('reportee', 'Reportée', x.statut) + opt('annulee', 'Annulée', x.statut) + '</select></label><label class="l">Score du club<input class="f" type="number" min="0" max="20" id="igr-sc" value="' + esc(x.score_club == null ? '' : x.score_club) + '"></label><label class="l">Score adverse<input class="f" type="number" min="0" max="20" id="igr-sa" value="' + esc(x.score_adv == null ? '' : x.score_adv) + '"></label></div>' : '') +
      '<label class="c"><input type="checkbox" id="igr-p"' + (x.annule_pluie ? ' checked' : '') + '> Annulée en cas de pluie</label>' +
      '<label class="l">Message pour l\'équipe (facultatif)<textarea class="f" id="igr-m" maxlength="500" style="min-height:60px">' + esc(x.note || '') + '</textarea></label>' +
      (r ? '<span class="mut xs">Un report, une annulation ou un changement de date ou d\'heure prévient toute l\'équipe.</span>' : '') +
      '<button class="btn" id="igr-ok">Enregistrer</button>' + (r ? '<button class="btn ko" id="igr-x">Supprimer la rencontre</button>' : '') + '</div>', function () {
      $('igr-ok').onclick = function () {
        var p = { jour: $('igr-j').value || '', heure: $('igr-h').value || '', domicile: $('igr-d').value === '1', journee: $('igr-n').value || '', adversaire: $('igr-a').value, lieu: $('igr-l').value, rdv_heure: $('igr-rh').value || '', rdv_lieu: $('igr-rl').value, annule_pluie: $('igr-p').checked, note: $('igr-m').value };
        if (r) { p.id = r.id; p.statut = $('igr-s').value; p.score_club = $('igr-sc').value; p.score_adv = $('igr-sa').value; } else p.equipe_id = e.id;
        this.disabled = true;
        q(sb.rpc('ic_rencontre', { p: p })).then(function () { o.fermer(); toast('Rencontre enregistrée'); recharger(); }).catch(function (x) { $('igr-ok').disabled = false; ko(x); });
      };
      if ($('igr-x')) $('igr-x').onclick = function () {
        if (!confirm('Supprimer cette rencontre ?')) return;
        q(sb.rpc('ic_rencontre_supprimer', { p_id: r.id })).then(function () { o.fermer(); toast('Rencontre supprimée'); recharger(); }).catch(ko);
      };
    });
  }

  // ----- Réglages du club -----
  function reglages(box) {
    var R = reg();
    box.innerHTML = '<div class="two"><div class="card stack"><div class="sect" style="margin-top:0">Ce que les capitaines peuvent faire</div>' +
      '<span class="mut xs">Capitaine et capitaine adjoint ont les mêmes droits, seulement sur leur équipe. La direction (et les rôles qui ont le module « Interclubs ») peut toujours tout faire.</span>' +
      DROITS.map(function (d) { return '<label class="c"><input type="checkbox" data-icdr="' + d[0] + '"' + (R[d[0]] !== false ? ' checked' : '') + '> ' + esc(d[1]) + '</label>'; }).join('') + '</div>' +
      '<div class="card stack"><div class="sect" style="margin-top:0">Valeurs proposées pour une nouvelle équipe</div>' +
      '<label class="l">Qui ramène quoi (une ligne par objet)<textarea class="f" id="icg-a" style="min-height:80px">' + esc((R.apports || []).join('\n')) + '</textarea></label>' +
      '<label class="l">Le club fournit<textarea class="f" id="icg-cf" maxlength="300" style="min-height:60px">' + esc(R.club_fournit || '') + '</textarea></label>' +
      '<label class="l">Mot qui repère le club dans les noms Ten\'Up<input class="f" id="icg-mc" maxlength="40" placeholder="Ex. ACHERES" value="' + esc(R.mot_club || '') + '"></label>' +
      '<span class="mut xs">Au premier import, l\'équipe dont le nom contient ce mot est proposée d\'office.</span>' +
      '<label class="l">Complément du tuto « Comment mettre à jour ? » (facultatif)<textarea class="f" id="icg-t" maxlength="600" style="min-height:60px">' + esc(R.tuto || '') + '</textarea></label>' +
      '<button class="btn" id="icg-ok">Enregistrer</button></div></div>';
    var sauver = function (ch, msg) {
      var v = Object.assign({}, REG, ch);
      return q(sb.from('reglages_publics').upsert({ cle: 'interclubs', valeur: v, maj_le: new Date().toISOString() })).then(function () { REG = v; toast(msg || 'Réglages enregistrés'); }).catch(ko);
    };
    all('[data-icdr]').forEach(function (c) { c.onchange = function () { var ch = {}; ch[c.dataset.icdr] = c.checked; sauver(ch, 'Droit des capitaines enregistré'); }; });
    $('icg-ok').onclick = function () {
      sauver({ apports: $('icg-a').value.split('\n').map(function (s) { return s.trim().slice(0, 60); }).filter(Boolean), club_fournit: $('icg-cf').value.trim(), mot_club: $('icg-mc').value.trim(), tuto: $('icg-t').value.trim() });
    };
  }

  function recharger() { return charger().then(dessiner).catch(function () { zone.innerHTML = '<div class="card empty">Impossible de charger les interclubs (la mise à jour de la base n\'est peut-être pas encore faite).</div>'; }); }
  zone.innerHTML = '<div class="skel"></div>';
  recharger();
};

// Bloc « Interclubs » de la fiche d'un adhérent : ses équipes, son rôle dans chacune, l'ajouter à une équipe
window.ICG_FICHE = function (box, personneId, o) {
  if (!box) return;
  var sb = o.sb, q = o.q, esc = o.esc, toast = o.toast;
  Promise.all([q(sb.from('interclub_equipes').select('id, nom, archive').eq('archive', false).order('ordre').order('nom')), q(sb.from('interclub_joueurs').select('equipe_id, capitaine').eq('personne_id', personneId))]).then(function (r) {
    var E = r[0] || [], J = r[1] || [];
    if (!E.length) { box.innerHTML = ''; return; }
    var dans = J.map(function (j) { return j.equipe_id; });
    box.innerHTML = '<div class="sect">Interclubs</div><div class="card list">' + (J.length ? J.map(function (j) {
      var e = E.filter(function (x) { return x.id === j.equipe_id; })[0]; if (!e) return '';
      return '<div class="it"><a class="small" href="#/interclubs/' + e.id + '">' + esc(e.nom) + '</a><span style="display:flex;gap:6px;align-items:center"><select class="f" style="width:auto;min-height:32px" data-ifr="' + e.id + '">' + ROLES.map(function (x) { return '<option value="' + x[0] + '"' + ((j.capitaine || '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select><button class="btn sm ko" data-ifx="' + e.id + '" title="Retirer de l\'équipe">×</button></span></div>';
    }).join('') : '<div class="it mut small">Dans aucune équipe.</div>') + '</div>' +
      (E.some(function (e) { return dans.indexOf(e.id) < 0; }) ? '<div class="toolbar"><select class="f grow" id="ifa"><option value="">Ajouter à une équipe…</option>' + E.filter(function (e) { return dans.indexOf(e.id) < 0; }).map(function (e) { return '<option value="' + e.id + '">' + esc(e.nom) + '</option>'; }).join('') + '</select><select class="f" id="ifa-r" style="width:auto">' + ROLES.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('') + '</select><button class="btn line" id="ifa-ok">Ajouter</button></div>' : '');
    var refaire = function () { window.ICG_FICHE(box, personneId, o); };
    Array.prototype.forEach.call(box.querySelectorAll('[data-ifr]'), function (s) {
      s.onchange = function () { q(sb.from('interclub_joueurs').update({ capitaine: s.value || null }).eq('equipe_id', s.dataset.ifr).eq('personne_id', personneId)).then(function () { toast('Rôle enregistré'); }).catch(function () { toast('Enregistrement impossible'); refaire(); }); };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-ifx]'), function (b) {
      b.onclick = function () { q(sb.from('interclub_joueurs').delete().eq('equipe_id', b.dataset.ifx).eq('personne_id', personneId)).then(function () { toast('Retiré de l\'équipe'); refaire(); }).catch(function () { toast('Action impossible'); }); };
    });
    var ok = box.querySelector('#ifa-ok');
    if (ok) ok.onclick = function () {
      var eid = box.querySelector('#ifa').value; if (!eid) return;
      q(sb.from('interclub_joueurs').insert({ equipe_id: eid, personne_id: personneId, capitaine: box.querySelector('#ifa-r').value || null })).then(function () { toast('Ajouté à l\'équipe'); refaire(); }).catch(function () { toast('Action impossible'); });
    };
  }).catch(function () { box.innerHTML = ''; });
};
})();
