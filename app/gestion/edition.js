/* Édition CLOC'ARENA Tweener (29/12/2026) : page Gestion › CLOC'ARENA › Tweener › Édition. Même écran que dans Second Service.
   La direction met fin à une édition tout de suite, ou à une date et une heure choisies à l'avance. Rien n'est effacé :
   le classement est archivé, puis l'édition suivante repart de zéro. On peut rouvrir pendant 7 jours.
   La base contrôle tout (arena_edition_etat, _cloturer, _programmer, _rouvrir, _classement). */
(function (g) {
  'use strict';
  // Conseil : mots de Dorian (29/12/2026)
  var CONSEIL = 'Fais 1 ou 2 éditions par saison, pas plus. Les points s\'additionnent dans la durée, et c\'est ce qui plaît : atteindre 100 points, et comparer avec les copains et les parents.';
  function pad(n) { return ('0' + n).slice(-2); }
  function jourDe(iso) { return new Date(String(iso).slice(0, 10) + 'T12:00:00'); }
  var E = g.EditionArena = {
    CONSEIL: CONSEIL,
    points: function (n) { return String(+n || 0).replace('.', ','); },
    /** Dernier jour compté : la veille si la fin tombe à minuit, sinon le jour même (même règle que la base) */
    dernierJour: function (jour, heure) {
      if (!jour) return '';
      if (String(heure || '').slice(0, 5) !== '00:00') return jour;
      var d = jourDe(jour); d.setDate(d.getDate() - 1);
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    },
    jourLong: function (iso) { return jourDe(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); },
    jourCourt: function (iso) { return jourDe(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); },
    /** « 88 joueurs · 767 matchs · 389 participations » */
    bilan: function (x) {
      var n = function (v, un, des) { v = +v || 0; return v + ' ' + (v > 1 ? des : un); };
      return [n(x.joueurs, 'joueur', 'joueurs'), n(x.matchs, 'match', 'matchs'), n(x.participations, 'participation', 'participations')].join(' · ');
    },
    /** Les n°1 à montrer avant de clôturer : général, filles, garçons */
    numerosUn: function (l) {
      var t = function (f) { return (l || []).filter(f)[0]; };
      return [['N°1 du général', t(function (x) { return x.rang === 1; })], ['N°1 des filles', t(function (x) { return x.sexe === 'F' && x.rang_sexe === 1; })],
        ['N°1 des garçons', t(function (x) { return x.sexe === 'M' && x.rang_sexe === 1; })]].filter(function (x) { return x[1]; });
    }
  };
  function msg(e, defaut) { return (e && e.message && !/fetch|network/i.test(e.message)) ? e.message : defaut; }

  E.vue = function (box, o) {
    var q = o.q, sb = o.sb, esc = o.esc, $ = o.$, all = o.all, D = null;
    var quand = function (iso) { var d = new Date(iso); return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' à ' + pad(d.getHours()) + 'h' + pad(d.getMinutes()); };
    var charger = function () {
      return q(sb.rpc('arena_edition_etat')).then(function (r) { D = r; dessiner(); })
        .catch(function () { box.innerHTML = '<div class="card empty">Impossible de charger l\'édition. Recharge la page.</div>'; });
    };
    var dessiner = function () {
      var G = D.gestion || {}, P = D.passees || [], pr = D.prevue, vide = !D.debut;
      box.innerHTML = '<div class="stack" style="gap:14px;max-width:760px">' +
        '<div class="card stack" style="gap:12px">' +
          '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap"><div class="stack" style="gap:2px"><span class="mut xs">Édition en cours</span><b style="font-size:20px">' + esc(D.libelle) + '</b>' +
          '<span class="small mut">' + (vide ? 'Pas encore de résultat dans cette édition.' : 'Depuis le ' + esc(E.jourCourt(D.debut)) + ' · ' + E.bilan(G)) + '</span></div></div>' +
          (G.saison_passee ? '<div class="small" style="padding:10px 12px;border-radius:12px;border:1px solid var(--warn)"><b>Des points de la saison dernière comptent encore.</b> Clôture cette édition pour repartir de zéro.</div>' : '') +
          (pr ? '<div class="stack" style="gap:8px;padding:12px;border-radius:12px;background:var(--soft)"><b>⏰ Fin programmée : ' + esc(quand(pr.le)) + '</b>' +
              '<span class="small">Elle se clôture et s\'archive toute seule. Les résultats comptent jusqu\'au ' + esc(E.jourLong(pr.dernier_jour)) + ' inclus. La direction est prévenue 7 jours avant et la veille.</span>' +
              '<div class="chips" style="margin:0"><button class="btn sm" id="ed-changer">Changer la date</button><button class="btn sm ghost" id="ed-enlever">Enlever</button></div></div>'
            : '<div class="chips" style="margin:0"><button class="btn" id="ed-prog">Programmer la fin</button>' + (vide ? '' : '<button class="btn ghost" id="ed-clore">Clôturer maintenant</button>') + '</div>') +
          (pr && !vide ? '<div><button class="btn sm line" id="ed-clore">Clôturer maintenant</button></div>' : '') +
          '<span class="mut xs">Rien n\'est effacé : le classement est archivé et reste visible, puis l\'édition suivante repart de zéro.</span></div>' +
        '<div class="card stack" style="gap:4px;border-left:4px solid var(--ac)"><b class="small">💡 Conseil</b><span class="small">' + esc(CONSEIL) + '</span></div>' +
        (P.length ? '<div class="card stack" style="gap:0"><b style="margin-bottom:6px">Éditions terminées</b>' + P.map(function (x) {
          return '<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 0;border-top:1px solid var(--bd)"><div class="stack" style="gap:2px"><b>' + esc(x.libelle) + '</b>' +
            '<span class="mut xs">Du ' + esc(E.jourCourt(x.debut)) + ' au ' + esc(E.jourCourt(x.fin)) + (x.automatique ? ' · clôture programmée' : '') + (x.rouvrir_jusqu ? ' · tu peux la rouvrir jusqu\'au ' + esc(quand(x.rouvrir_jusqu)) : '') + '</span></div>' +
            '<div class="chips" style="margin:0"><button class="btn sm" data-edv="' + x.id + '">Classement final</button>' + (x.rouvrir_jusqu ? '<button class="btn sm ghost" data-edr="' + x.id + '">Rouvrir</button>' : '') + '</div></div>';
        }).join('') + '<span class="mut xs" style="padding-top:8px;border-top:1px solid var(--bd)">Pour imprimer le classement final : onglet Affiches classement, puis choisis l\'édition.</span></div>' : '') + '</div>';
      if ($('ed-prog')) $('ed-prog').onclick = programmer;
      if ($('ed-changer')) $('ed-changer').onclick = programmer;
      if ($('ed-enlever')) $('ed-enlever').onclick = function () {
        if (!confirm('Enlever la fin programmée ? L\'édition continue jusqu\'à ce que tu la clôtures.')) return;
        envoyer(this, sb.rpc('arena_edition_programmer', { p_le: null }), 'Fin programmée enlevée');
      };
      if ($('ed-clore')) $('ed-clore').onclick = cloturer;
      all('[data-edv]', box).forEach(function (b) { b.onclick = function () { var x = P.filter(function (y) { return y.id === b.dataset.edv; })[0]; classement(x); }; });
      all('[data-edr]', box).forEach(function (b) { b.onclick = function () {
        if (!confirm('Rouvrir cette édition ? Ses points s\'additionnent de nouveau avec ceux joués depuis.')) return;
        envoyer(b, sb.rpc('arena_edition_rouvrir', { p_id: b.dataset.edr }), 'Édition rouverte');
      }; });
    };
    var envoyer = function (b, p, ok) {
      b.disabled = true;
      return q(p).then(function () { o.fermer(); o.toast(ok); return charger(); }).catch(function (e) { b.disabled = false; o.toast(msg(e, 'Enregistrement impossible')); });
    };

    // Programmer la fin : une date, une heure, et une phrase qui dit exactement ce qui sera compté
    var programmer = function () {
      var d0 = D.prevue ? new Date(D.prevue.le) : null;
      var j0 = d0 ? d0.getFullYear() + '-' + pad(d0.getMonth() + 1) + '-' + pad(d0.getDate()) : '', h0 = d0 ? pad(d0.getHours()) + ':' + pad(d0.getMinutes()) : '20:00', n = new Date();
      o.panneau('Programmer la fin de l\'édition', '<div class="stack" style="gap:14px"><span class="small mut">Choisis le jour et l\'heure : l\'appli clôture et archive toute seule.</span>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="f">Jour<input class="f" type="date" id="ed-j" min="' + n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate()) + '" value="' + j0 + '"></label>' +
        '<label class="f">Heure<input class="f" type="time" id="ed-h" step="900" value="' + h0 + '"></label></div>' +
        '<span class="small" id="ed-txt" aria-live="polite"></span><div><button class="btn" id="ed-ok">Programmer</button></div></div>', function (c) {
        var maj = function () {
          var j = $('ed-j').value, h = $('ed-h').value;
          $('ed-ok').disabled = !(j && h);
          $('ed-txt').textContent = j && h ? 'Les résultats comptent jusqu\'au ' + E.jourLong(E.dernierJour(j, h)) + ' inclus. Tu peux changer ou enlever la date à tout moment avant.' : 'Choisis un jour pour voir ce qui sera compté.';
        };
        $('ed-j').oninput = $('ed-h').oninput = maj; maj();
        $('ed-ok').onclick = function () {
          var le = new Date($('ed-j').value + 'T' + $('ed-h').value + ':00');
          if (isNaN(le) || le <= new Date()) return o.toast('Choisis une date et une heure à venir');
          envoyer(this, sb.rpc('arena_edition_programmer', { p_le: le.toISOString() }), 'Fin d\'édition programmée');
        };
      });
    };

    // Clôturer maintenant : aperçu d'abord, rien ne change avant le bouton final
    var cloturer = function () {
      var n = new Date(), auj = n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate()), tour = 0;
      o.panneau('Clôturer l\'édition', '<div class="stack" style="gap:14px"><label class="f">Dernier jour compté dans l\'édition<input class="f" type="date" id="ed-d" max="' + auj + '" style="max-width:220px"></label><div id="ed-ap"><div class="skel"></div></div></div>', function () {
        var apercu = function (jour) {
          var t = ++tour; $('ed-ap').innerHTML = '<div class="skel"></div>';
          q(sb.rpc('arena_edition_cloturer', { p_dernier: jour || null, p_appliquer: false })).then(function (b) {
            if (t !== tour || !$('ed-ap')) return;
            $('ed-d').value = b.dernier_jour;
            $('ed-ap').innerHTML = '<div class="stack" style="gap:12px"><div class="card stack" style="gap:8px"><b>' + esc(b.libelle) + '</b><span class="small mut">Du ' + esc(E.jourCourt(b.debut)) + ' au ' + esc(E.jourCourt(b.dernier_jour)) + ' · ' + E.bilan(b) + '</span>' +
              E.numerosUn(b.premiers).map(function (x) { return '<div style="display:flex;justify-content:space-between;gap:8px;border-top:1px solid var(--bd);padding-top:8px"><span class="small">🏆 ' + x[0] + '</span><b class="small">' + esc(x[1].joueur) + ' · ' + E.points(x[1].points) + ' pts</b></div>'; }).join('') + '</div>' +
              (b.a_valider ? '<div class="small" style="padding:10px 12px;border-radius:12px;border:1px solid var(--warn)"><b>' + b.a_valider + ' score' + (b.a_valider > 1 ? 's' : '') + ' à valider</b> sur cette période. Valide-' + (b.a_valider > 1 ? 'les' : 'le') + ' avant, ou dans les 7 jours : ' + (b.a_valider > 1 ? 'ils compteront' : 'il comptera') + ' dans cette édition.</div>' : '') +
              (b.suivants ? '<span class="small">' + b.suivants + ' match' + (b.suivants > 1 ? 's joués après ce jour passent' : ' joué après ce jour passe') + ' dans l\'' + esc(b.suivante) + '.</span>' : '') +
              '<span class="small">Le classement est archivé, puis l\'' + esc(b.suivante) + ' repart de zéro. Rien n\'est effacé, et tu peux rouvrir pendant 7 jours.</span>' +
              '<div class="chips" style="margin:0"><button class="btn" id="ed-go">Clôturer l\'édition ' + b.numero + '</button><button class="btn ghost" id="ed-non">Annuler</button></div></div>';
            $('ed-non').onclick = o.fermer;
            $('ed-go').onclick = function () { envoyer(this, sb.rpc('arena_edition_cloturer', { p_dernier: b.dernier_jour, p_appliquer: true }), 'Édition ' + b.numero + ' clôturée et archivée'); };
          }).catch(function (e) { if (t === tour && $('ed-ap')) $('ed-ap').innerHTML = '<div class="card empty">' + esc(msg(e, 'Aperçu impossible pour le moment.')) + '</div>'; });
        };
        $('ed-d').onchange = function () { if (this.value) apercu(this.value); };
        apercu(null);
      });
    };

    var classement = function (x) {
      o.panneau(x.libelle, '<div id="ed-cl"><div class="skel"></div></div>', function () {
        q(sb.rpc('arena_edition_classement', { p_id: x.id })).then(function (l) {
          if (!$('ed-cl')) return;
          $('ed-cl').innerHTML = !(l || []).length ? '<div class="empty">Aucun joueur.</div>' : '<div class="card stack" style="gap:0;padding:4px 14px">' + l.map(function (c, i) {
            return '<div style="display:flex;gap:10px;align-items:center;padding:9px 0;' + (i ? 'border-top:1px solid var(--bd)' : '') + '"><b style="width:28px;text-align:right">' + (i + 1) + '</b><span style="flex:1;min-width:0">' + esc(c.joueur) +
              ' <span class="mut xs">' + esc(c.niveau || '') + ' · ' + c.matchs + ' match' + (c.matchs > 1 ? 's' : '') + '</span></span><b>' + E.points(c.points) + ' pts</b></div>';
          }).join('') + '</div>';
        }).catch(function () { if ($('ed-cl')) $('ed-cl').innerHTML = '<div class="empty">Classement indisponible pour le moment.</div>'; });
      });
    };
    return charger();
  };
})(typeof window !== 'undefined' ? window : globalThis);
