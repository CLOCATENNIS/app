// Ouverture de pochette et carte brillante CLOC'ARENA (validé par Dorian le 08/12/2026).
// Chargé seulement au moment d'ouvrir une carte. N'enregistre rien : app.js s'occupe des données.
// POCHETTE.ouvrir({ palier, titre, alt, recto, verso, fermee, ouverte, actions, legende, erreur, fini })
//   recto et verso : adresse d'image ou promesse ; fermee : true = pochette à déchirer, false = la carte tout de suite
//   ouverte() : appelé une fois, quand la carte vient d'apparaître ; actions : [{ t, principal, f }] ; fini() : à la fermeture
(function () {
  'use strict';
  var P = {
    commune: { n: 'Commune', fort: 0, l1: '#a9d6ff', l2: '#2f7fd8', h: .16, g: 0, nb: 46, ray: .16, pl: 0, f: 'linear-gradient(115deg,#0000 35%,#9fd0ff 48%,#fff 50%,#9fd0ff 52%,#0000 65%)', c: ['#fff', '#a9d6ff', '#5aa5f0'] },
    bronze: { n: 'Bronze', fort: .4, l1: '#ffc79a', l2: '#b0602a', h: .3, g: .2, nb: 80, ray: .24, pl: .1, f: 'repeating-linear-gradient(115deg,#3a1a06 0,#c9743a 9%,#ffd9b8 13%,#8f4a1e 18%,#2a1204 26%)', c: ['#ffe3cc', '#e8935a', '#b5622c'] },
    argent: { n: 'Argent', fort: .7, l1: '#eef4fb', l2: '#7f94ad', h: .34, g: .35, nb: 100, ray: .3, pl: .16, f: 'repeating-linear-gradient(115deg,#1d2733 0,#aebccb 9%,#fff 13%,#7c8b9c 18%,#18202a 26%)', c: ['#fff', '#d5e0ec', '#9db2c9'] },
    or: { n: 'Or', fort: 1, l1: '#ffe7a0', l2: '#d99413', h: .42, g: .5, nb: 130, ray: .38, pl: .22, f: 'repeating-linear-gradient(115deg,#5a3a00 0,#ffcf5a 9%,#fff4c9 13%,#b8790c 18%,#3a2500 26%)', c: ['#fff6d0', '#ffd24d', '#ff9d1e'] },
    diamant: { n: 'Diamant', fort: 2, l1: '#e2f4ff', l2: '#6f8dff', h: .56, g: .85, nb: 170, ray: .46, pl: .3, f: 'repeating-linear-gradient(118deg,#ff5fa8 0,#ffd76b 6%,#7dffb2 12%,#63d8ff 18%,#8a7bff 24%,#ff5fa8 30%)', c: ['#fff', '#bfe9ff', '#ffb8ea', '#b9ffd9'] },
    legendaire: { n: 'Légendaire', fort: 3, l1: '#ffd08a', l2: '#ff3d0a', h: .62, g: 1, nb: 240, ray: .6, pl: .75, f: 'repeating-linear-gradient(112deg,#2a0500 0,#ff3a00 7%,#ffd23d 12%,#fff3c4 14%,#ff7a12 18%,#6b0f00 27%)', c: ['#fff1c0', '#ffb02e', '#ff5a12', '#ff2a00'] },
    evenement: { n: 'Événement', fort: 1.5, l1: '#b8f6ff', l2: '#0f9fd8', h: .48, g: .7, nb: 160, ray: .42, pl: .28, f: 'repeating-linear-gradient(116deg,#02202f 0,#12b5e8 7%,#d8fbff 12%,#57e6ff 16%,#4b6bff 21%,#02202f 28%)', c: ['#fff', '#b8f6ff', '#3fd2ff', '#8fa6ff'] }
  };
  var CSS = '.pch{--l1:#9fd0ff;--l2:#2f7fd8;--w:min(74vw,46vh,400px,(55vh - 190px)/.7);position:fixed;inset:0;z-index:3000;overflow:hidden;perspective:1100px;color:#fff;font:500 16px/1.45 var(--font,Inter,system-ui,sans-serif);-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;background:radial-gradient(90% 46% at 50% 106%,#173a63 0,transparent 70%),linear-gradient(#081426,#050b16 60%,#0a1b30);overscroll-behavior:none}' +
    '@supports(height:1svh){.pch{--w:min(74vw,46svh,400px,(55svh - 190px)/.7)}}.pch *{box-sizing:border-box;min-width:0}' +
    '.pch-proj{position:absolute;top:-12%;width:58vw;height:95%;opacity:.15;background:linear-gradient(#cfe6ff,transparent 78%);filter:blur(14px);clip-path:polygon(44% 0,56% 0,100% 100%,0 100%)}.pch-proj.g{left:-22vw;transform:rotate(-24deg)}.pch-proj.d{right:-22vw;transform:rotate(24deg)}' +
    '.pch-sol{position:absolute;left:-30%;right:-30%;bottom:-6%;height:34%;transform:rotateX(64deg);background:linear-gradient(90deg,transparent 49.7%,#ffffff55 49.7% 50.3%,transparent 50.3%),linear-gradient(#ffffff44 0 2px,transparent 2px);-webkit-mask:linear-gradient(transparent,#000 60%);mask:linear-gradient(transparent,#000 60%)}' +
    '.pch-ray{position:absolute;left:50%;top:45%;width:190vmax;height:190vmax;margin:-95vmax;opacity:0;background:repeating-conic-gradient(from 0deg,var(--l1) 0 4deg,transparent 7deg 15deg);-webkit-mask:radial-gradient(closest-side,#000 4%,#0007 26%,transparent 62%);mask:radial-gradient(closest-side,#000 4%,#0007 26%,transparent 62%);animation:pch-tour 46s linear infinite}@keyframes pch-tour{to{transform:rotate(360deg)}}' +
    '.pch-halo{position:absolute;left:50%;top:45%;width:calc(var(--w)*2.5);height:calc(var(--w)*2.5);transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(closest-side,var(--l1),var(--l2) 34%,transparent);opacity:0;mix-blend-mode:screen}' +
    '.pch-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:9}.pch-cv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:6}' +
    '.pch-obj{position:absolute;left:50%;top:45%;width:var(--w);height:calc(var(--w)*1.4);margin-left:calc(var(--w)/-2);margin-top:calc(var(--w)*-.7);transform-style:preserve-3d;touch-action:none;cursor:grab;outline:none}.pch-obj:focus-visible{outline:3px solid #ffd98a;outline-offset:8px;border-radius:12px}' +
    '.pch-po{z-index:4;filter:drop-shadow(0 26px 34px #000a)}.pch-po .t{position:absolute;inset:-4% 0}' +
    '.pch-fo{position:absolute;inset:0;background:linear-gradient(104deg,#0000 20%,#ffffff3d 31%,#0000 39% 55%,#ffffff24 63%,#0000 72%),radial-gradient(80% 42% at 50% 42%,var(--l2),transparent),linear-gradient(160deg,#12375f,#08192e 52%,#143b66)}.pch-fo::before,.pch-fo::after{content:"";position:absolute;left:0;right:0;height:6.5%;background:repeating-linear-gradient(90deg,#ffffff38 0 2px,#0004 2px 6px)}.pch-fo::before{top:0}.pch-fo::after{bottom:0}' +
    '.pch-haut{clip-path:polygon(0 0,100% 0,100% 13%,92% 12%,84% 13.6%,74% 12.2%,63% 13.8%,52% 12.4%,41% 13.6%,30% 12.2%,19% 13.8%,9% 12.4%,0 13.4%)}.pch-bas{clip-path:polygon(0 13.4%,9% 12.4%,19% 13.8%,30% 12.2%,41% 13.6%,52% 12.4%,63% 13.8%,74% 12.2%,84% 13.6%,92% 12%,100% 13%,100% 100%,0 100%)}' +
    '.pch-tx{position:absolute;inset:16% 6% 9%;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;font-family:var(--disp,"Barlow Condensed",sans-serif);font-style:italic;font-weight:800;line-height:.95}.pch-tx img{width:50%;border-radius:50%;box-shadow:0 0 0 4px #fff3,0 12px 30px #0009}.pch-tx b{font-size:calc(var(--w)*.145);white-space:nowrap;font-weight:800;letter-spacing:-.01em;text-shadow:0 3px 0 #0006}.pch-tx i{font-size:calc(var(--w)*.075);color:#ffd98a;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:.15em}' +
    '.pch-fente{position:absolute;left:0;right:0;top:12.6%;height:3px;background:#fff;box-shadow:0 0 18px 6px var(--l1);transform:scaleX(0);transform-origin:0 50%}.pch-geste{position:absolute;left:4%;right:4%;top:6%;height:15%;pointer-events:none}.pch-geste::after{content:"";position:absolute;left:0;top:20%;width:34px;height:34px;border-radius:50%;background:#fffd;box-shadow:0 0 0 9px #fff3;animation:pch-glisse 2.1s cubic-bezier(.5,0,.2,1) infinite}@keyframes pch-glisse{0%{left:0;opacity:0}14%{opacity:1}72%{left:calc(100% - 34px);opacity:1}88%,100%{left:calc(100% - 34px);opacity:0}}' +
    '.pch-ca{z-index:5;visibility:hidden}.pch-in{position:absolute;inset:0;transform-style:preserve-3d;will-change:transform}.pch-fa{position:absolute;inset:0;border-radius:4.6%/3.3%;overflow:hidden;-webkit-backface-visibility:hidden;backface-visibility:hidden;background:#071426;box-shadow:0 30px 50px #000a}.pch-fa img{width:100%;height:100%;display:block;pointer-events:none}.pch-ve{transform:rotateY(180deg)}' +
    '.pch-holo,.pch-lum,.pch-grain{position:absolute;inset:0;pointer-events:none}.pch-holo{opacity:var(--h,0);mix-blend-mode:color-dodge;background:var(--foil);background-size:260% 260%;background-position:var(--px,50%) var(--py,50%);filter:brightness(.72) contrast(1.5);transition:opacity .6s}' +
    '.pch-grain{opacity:var(--g,0);mix-blend-mode:color-dodge;background-image:radial-gradient(#fff 0 .7px,transparent 1.1px),radial-gradient(#fff 0 .6px,transparent 1px),radial-gradient(#fff 0 1px,transparent 1.5px);background-size:17px 19px,23px 29px,41px 37px;-webkit-mask:radial-gradient(circle at var(--mx,50%) var(--my,50%),#000 0,#0005 26%,transparent 52%);mask:radial-gradient(circle at var(--mx,50%) var(--my,50%),#000 0,#0005 26%,transparent 52%)}' +
    '.pch-lum{mix-blend-mode:soft-light;background:radial-gradient(circle at var(--mx,50%) var(--my,50%),#fff 0,#fff6 20%,#0000 48%,#0008 100%)}' +
    '.pch-nom{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top) + 3.2vh);padding:0 58px;text-align:center;font:italic 800 clamp(36px,12vw,64px)/.95 var(--disp,"Barlow Condensed",sans-serif);opacity:0;z-index:7;text-shadow:0 0 34px var(--l2),0 3px 0 #0007;pointer-events:none;text-wrap:balance}.pch-nom.long{font-size:clamp(24px,7.4vw,42px)}' +
    '.pch-x{position:absolute;z-index:11;right:10px;top:calc(env(safe-area-inset-top) + 10px);width:44px;height:44px;border-radius:50%;border:1px solid #ffffff4d;background:#0c2038d9;color:#fff;font:400 26px/1 system-ui;cursor:pointer;padding:0}' +
    '.pch-bar{position:absolute;left:0;right:0;bottom:0;z-index:10;padding:12px 14px calc(env(safe-area-inset-bottom) + 16px);display:flex;flex-direction:column;gap:10px;align-items:center;background:linear-gradient(transparent,#050b16d9 40%)}.pch-aide{margin:0;min-height:24px;text-align:center;text-shadow:0 1px 6px #000}.pch-bt{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:100%;max-width:420px}.pch-leg{margin:0;font-size:13px;color:#b9c9da;text-align:center}' +
    '.pch-bt button{flex:1 1 auto;font:600 15px var(--font,Inter,system-ui);color:#fff;min-height:46px;padding:0 15px;border-radius:14px;border:1px solid #ffffff4d;background:#0c2038d9;cursor:pointer}.pch-bt button.pri{flex:1 1 100%;background:#fff;color:#071426;border-color:#fff}.pch button:focus-visible{outline:3px solid #ffd98a;outline-offset:2px}' +
    '@media(prefers-reduced-motion:reduce){.pch-ray,.pch-geste::after{animation:none}}@media(max-width:359px){.pch-bt button{padding:0 8px;font-size:14px}}@media(max-height:520px) and (min-width:560px){.pch{--w:min(62vh,34vw)}.pch-obj,.pch-ray,.pch-halo{top:50%}.pch-nom{font-size:30px;text-align:left;right:calc(50% + var(--w)/2);padding:0 8px 0 18px}.pch-bar{left:calc(50% + var(--w)/2 + 14px);background:none}}';

  var actif = null, incline = false;
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function al(a, b) { return a + Math.random() * (b - a); }

  function ouvrir(o) {
    if (actif) actif.fermer();
    if (!document.getElementById('pch-css')) { var st = document.createElement('style'); st.id = 'pch-css'; st.textContent = CSS; document.head.appendChild(st); }
    var p = P[o.palier] || P.commune, fort = p.fort, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
    var avant = document.activeElement, sc = document.createElement('div');
    sc.className = 'pch'; sc.setAttribute('role', 'dialog'); sc.setAttribute('aria-modal', 'true'); sc.setAttribute('aria-label', o.titre || 'Carte CLOC\'ARENA');
    sc.innerHTML = '<div class="pch-proj g"></div><div class="pch-proj d"></div><div class="pch-sol"></div><div class="pch-ray"></div><div class="pch-halo"></div><div class="pch-nom" aria-live="polite"></div>' +
      '<div class="pch-obj pch-po" role="button" tabindex="0" aria-label="Pochette fermée : glisse ou touche pour l\'ouvrir"><div class="t"><div class="pch-fo pch-bas"><div class="pch-tx"><img src="' + esc(o.logo || 'logo.png') + '" alt=""><b>CLOC\'ARENA<br>TWEENER</b><i>' + esc(o.pour ? 'Pour ' + o.pour : '1 carte joueur') + '</i></div></div><div class="pch-fo pch-haut"></div><div class="pch-fente"></div><div class="pch-geste"></div></div></div>' +
      '<div class="pch-obj pch-ca" role="button" tabindex="-1" aria-label="Carte : touche pour la retourner"><div class="pch-in"><div class="pch-fa"><img class="pch-re" alt="' + esc(o.alt || o.titre || '') + '"><div class="pch-holo"></div><div class="pch-grain"></div><div class="pch-lum"></div></div><div class="pch-fa pch-ve"><img class="pch-vi" alt="Dos de la carte"><div class="pch-holo"></div><div class="pch-lum"></div></div></div></div>' +
      '<canvas class="pch-cv"></canvas><div class="pch-flash"></div><div class="pch-bar"><p class="pch-aide"></p><div class="pch-bt"></div><p class="pch-leg"></p></div><button type="button" class="pch-x" aria-label="Fermer">×</button>';
    document.body.appendChild(sc); var ov = document.body.style.overflow; document.body.style.overflow = 'hidden';
    var $ = function (c) { return sc.querySelector('.pch-' + c); }, R = sc.style;
    var po = $('po'), ca = $('ca'), inn = $('in'), halo = $('halo'), ray = $('ray'), flash = $('flash'), nom = $('nom'), fente = $('fente'), haut = $('haut'), geste = $('geste'), aide = $('aide'), bt = $('bt'), cv = $('cv'), x = cv.getContext('2d');
    var etat = '', tour = 0, cible = { x: 0, y: 0 }, pos = { x: 0, y: 0 }, face = 0, ang = 0, touche = 0, penche = null, raf = 0, ferme = false, vu = false, W, H, D, L = [];
    R.setProperty('--l1', p.l1); R.setProperty('--l2', p.l2); R.setProperty('--foil', p.f);

    // images : préparées pendant que la pochette attend
    var charge = function (im, src) {
      return Promise.resolve(src).then(function (u) { return new Promise(function (ok, ko) { im.onload = ok; im.onerror = ko; im.src = u; }); }).then(function () { return im.decode ? im.decode().catch(function () { }) : null; });
    };
    var pretes = Promise.all([charge($('re'), o.recto), charge($('vi'), o.verso).catch(function () { $('vi').remove(); })]);
    pretes.catch(function () { if (ferme) return; fermer(); if (o.erreur) o.erreur(); });

    var att = function (ms) { return new Promise(function (r) { setTimeout(r, calme ? Math.min(ms, 120) : ms); }); };
    var an = function (e, k, d, ea) { return e.animate(k, { fill: 'forwards', easing: ea || 'cubic-bezier(.2,.8,.2,1)', duration: calme ? 1 : d }); };
    var vib = function (m) { try { if (navigator.vibrate) navigator.vibrate(m); } catch (e) { } };
    var taille = function () { D = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; };

    // ---------- particules ----------
    function gerbe(n, cx, cy, v, t) {
      if (calme) return;
      for (var i = 0; i < n; i++) {
        var a = al(0, 6.283), s = al(.15, 1) * v;
        L.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .18, r: al(1, 3.4), c: p.c[i % p.c.length], a: 1, d: al(.008, .022), o: al(0, 6), g: o.palier === 'legendaire' ? -.02 : .11,
          t: t || ((o.palier === 'diamant' || o.palier === 'evenement') && i % 3 === 0 ? 'e' : /^(or|argent|bronze)$/.test(o.palier) && i % 3 === 0 ? 'p' : 's') });
      }
    }
    function pluie() {
      if (calme || etat !== 'carte' || Math.random() >= p.pl) return;
      var b = o.palier === 'legendaire';
      L.push({ x: al(0, W), y: b ? H + 6 : al(H * .08, H * .8), vx: al(-.4, .4), vy: b ? -al(1.2, 3.6) : 0, r: al(.8, b ? 3 : 2.2), c: p.c[Math.random() * p.c.length | 0], a: 1, d: b ? .007 : .02, t: b ? 'b' : 'e', o: al(0, 6), g: 0 });
    }
    function dessine() {
      x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H); if (!L.length) return;
      x.globalCompositeOperation = 'lighter'; L = L.filter(function (q) { return q.a > 0 && q.y < H + 40; });
      L.forEach(function (q) {
        q.x += q.vx; q.y += q.vy; q.vx *= .972; q.vy = q.vy * (q.t === 'b' ? 1 : .972) + q.g; q.a -= q.d; q.o += .12; x.globalAlpha = Math.max(0, q.a); x.fillStyle = x.strokeStyle = q.c;
        if (q.t === 'e') { var s = q.r * (3 + 2 * Math.sin(q.o)) * 1.7; x.beginPath(); x.moveTo(q.x, q.y - s); x.quadraticCurveTo(q.x, q.y, q.x + s, q.y); x.quadraticCurveTo(q.x, q.y, q.x, q.y + s); x.quadraticCurveTo(q.x, q.y, q.x - s, q.y); x.quadraticCurveTo(q.x, q.y, q.x, q.y - s); x.fill(); }
        else if (q.t === 'p') { x.save(); x.translate(q.x, q.y); x.rotate(q.o); x.fillRect(-q.r * 1.6, -q.r * .8 * Math.cos(q.o), q.r * 3.2, q.r * 1.6 * Math.cos(q.o)); x.restore(); }
        else if (q.t === 'b') { x.beginPath(); x.arc(q.x + Math.sin(q.o) * 2, q.y, q.r, 0, 7); x.fill(); }
        else { x.lineWidth = q.r; x.lineCap = 'round'; x.beginPath(); x.moveTo(q.x, q.y); x.lineTo(q.x - q.vx * 2.6, q.y - q.vy * 2.6); x.stroke(); }
      });
      x.globalAlpha = 1;
    }
    // ---------- la carte suit le doigt, puis le téléphone, sinon elle bouge doucement toute seule ----------
    function boucle(t) {
      if (ferme) return;
      if (etat === 'carte' && !touche) { if (penche) { cible.x = penche.x; cible.y = penche.y; } else if (!calme) { cible.x = Math.sin(t / 1500) * .55; cible.y = Math.cos(t / 1900) * .4; } }
      pos.x += (cible.x - pos.x) * .12; pos.y += (cible.y - pos.y) * .12;
      if (etat === 'carte') {
        ang += (face * 180 - ang) * .13; inn.style.transform = 'rotateX(' + (-pos.y * 17) + 'deg) rotateY(' + (ang + pos.x * 21) + 'deg) translateZ(10px)';
        var m = face ? -pos.x : pos.x; R.setProperty('--mx', 50 + m * 48 + '%'); R.setProperty('--my', 50 + pos.y * 48 + '%'); R.setProperty('--px', 50 + m * 46 + '%'); R.setProperty('--py', 50 + pos.y * 46 + '%');
      }
      if (etat === 'pochette' && !touche && !calme) po.style.transform = 'rotateY(' + Math.sin(t / 1100) * 9 + 'deg) rotateZ(' + Math.sin(t / 1700) * 1.6 + 'deg) translateY(' + Math.sin(t / 800) * 5 + 'px)';
      pluie(); dessine(); raf = requestAnimationFrame(boucle);
    }
    function annule() { sc.getAnimations && sc.getAnimations({ subtree: true }).forEach(function (a) { if (!(window.CSSAnimation && a instanceof CSSAnimation) && !(window.CSSTransition && a instanceof CSSTransition)) a.cancel(); }); }
    function pochette() {
      tour++; annule(); etat = 'pochette'; face = 0; ang = 0; pos = { x: 0, y: 0 }; cible = { x: 0, y: 0 }; L = []; touche = 0;
      R.setProperty('--h', 0); R.setProperty('--g', 0); po.style.visibility = 'visible'; ca.style.visibility = 'hidden'; ca.tabIndex = -1; po.tabIndex = 0; inn.style.transform = ''; fente.style.transform = 'scaleX(0)'; geste.style.display = ''; nom.textContent = ''; bt.innerHTML = ''; $('leg').textContent = '';
      aide.textContent = 'Glisse le doigt en haut de la pochette'; po.focus({ preventScroll: true });
    }
    // état final, commun à l'ouverture et à la visite directe
    function montre(direct) {
      etat = 'carte'; ang = 0; face = 0; R.setProperty('--h', p.h); R.setProperty('--g', p.g); ca.style.visibility = 'visible'; po.style.visibility = 'hidden'; po.tabIndex = -1; ca.tabIndex = 0;
      an(halo, [{ opacity: direct ? 0 : getComputedStyle(halo).opacity, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: .2 + fort * .07, transform: 'translate(-50%,-50%) scale(1)' }], 900);
      if (direct) { an(ray, [{ opacity: 0 }, { opacity: p.ray * .7 }], 900); an(ca, [{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'none' }], 420); }
      var n = o.palier === 'evenement' && o.titre ? o.titre : p.n; nom.textContent = direct ? n : n + ' !'; nom.classList.toggle('long', n.length > 13);
      an(nom, direct ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(2.4)' }, { opacity: 1, transform: 'scale(1)' }], 420);
      aide.textContent = 'Fais-la bouger, touche pour la retourner'; $('leg').textContent = o.legende || '';
      if (!vu && o.fermee) { vu = true; if (o.ouverte) o.ouverte(); } // avant les boutons : « Ouvrir la suivante » dépend de ce qui reste
      boutons(); capteur();
    }
    function boutons() {
      bt.innerHTML = '';
      var aj = function (t, f, pri) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (pri) b.className = 'pri'; b.onclick = f; bt.appendChild(b); return b; };
      (typeof o.actions === 'function' ? o.actions() : o.actions || []).forEach(function (a) { aj(a.t, function () { fermer(true); a.f(); }, a.principal); });
      if (o.revoir !== false) aj('Revoir l\'ouverture', pochette);
      if (demander) { var b = aj('Bouger avec le téléphone', function () { autorise(b); }); }
    }
    // inclinaison : automatique si le téléphone la donne (Android) ; sinon, bouton pour demander l'autorisation (iPhone)
    var ref = null, recu = false, demander = false;
    function bouge(e) {
      if (e.gamma == null || e.beta == null) return; recu = true;
      if (!ref) ref = { g: e.gamma, b: e.beta };
      ref.g += (e.gamma - ref.g) * .004; ref.b += (e.beta - ref.b) * .004; // se recentre tout seul si on change de position
      var b = function (v) { return Math.max(-1, Math.min(1, v)); }, dg = e.gamma - ref.g, db = e.beta - ref.b; if (Math.abs(dg) > 90) { ref = null; return; }
      if (!penche && Math.abs(dg) + Math.abs(db) < 2) return; // téléphone posé, ou ordinateur : la carte bouge toute seule
      penche = { x: b(dg / 24), y: b(db / 24) };
    }
    function capteur() {
      if (calme || !window.DeviceOrientationEvent) return;
      window.removeEventListener('deviceorientation', bouge); window.addEventListener('deviceorientation', bouge);
      if (incline || demander || recu || typeof DeviceOrientationEvent.requestPermission !== 'function' || !matchMedia('(pointer:coarse)').matches) return;
      setTimeout(function () { if (!ferme && !recu && !incline && etat === 'carte') { demander = true; boutons(); } }, 700);
    }
    function autorise(b) {
      DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') { incline = true; capteur(); aide.textContent = 'Penche ton téléphone'; } }).catch(function () { }).then(function () { demander = false; b.remove(); });
    }
    // ---------- l'ouverture ----------
    function dechire() {
      if (etat !== 'pochette') return; etat = 'ouvre'; var n = tour, stop = function () { if (ferme || n !== tour) throw 'stop'; }, cx = W / 2, ph = po.offsetHeight, cy = po.offsetTop + ph / 2, tr = 320 + fort * 420, k = Math.round(3 + fort * 2), tremble = null;
      geste.style.display = 'none'; aide.textContent = ''; an(fente, [{ transform: getComputedStyle(fente).transform }, { transform: 'scaleX(1)' }], 160); vib(20); gerbe(26, cx, cy - ph * .44, 7, 's');
      att(170).then(function () {
        stop(); an(haut, [{ transform: 'none', opacity: 1 }, { transform: 'translate(46%,-70%) rotate(48deg)', opacity: 0 }], 620);
        an(halo, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: Math.min(.92, .5 + fort * .14), transform: 'translate(-50%,-50%) scale(1)' }], tr, 'ease-in');
        var secousse = function (a, b) { return Array.from({ length: Math.round(14 + fort * 6) }, function (_, i) { var f = a + (b - a) * i / 14; return { transform: 'translate(' + al(-1, 1) * (2 + f * 5) + 'px,' + al(-1, 1) * (2 + f * 4) + 'px) rotate(' + al(-1, 1) * (.5 + f) + 'deg) scale(' + (1 + f * .05) + ')' }; }); };
        if (!calme) tremble = po.animate(secousse(0, 1), { duration: tr });
        var suite = Promise.resolve();
        for (var i = 0; i < k; i++) suite = suite.then(function () { stop(); gerbe(Math.round(8 + fort * 5), cx + al(-60, 60), cy - ph * .4, 9, 's'); vib(12); return att(tr / k); });
        return suite.then(function () { stop(); if (!calme) tremble = po.animate(secousse(1, 1), { duration: 900, iterations: Infinity }); return pretes; }); // connexion lente : la pochette continue de trembler
      }).then(function () {
        stop(); if (tremble) tremble.cancel();
        vib([40, 30, 90]); an(flash, [{ opacity: 0 }, { opacity: Math.min(.6, .3 + fort * .1), offset: .12 }, { opacity: 0 }], 520 + fort * 130, 'ease-out'); po.style.visibility = 'hidden'; gerbe(p.nb, cx, cy, 13 + fort * 4);
        if (fort > 1 && !calme) sc.animate(Array.from({ length: 12 }, function (_, i) { return { transform: 'translate(' + al(-1, 1) * (12 - i) + 'px,' + al(-1, 1) * (12 - i) + 'px)' }; }), { duration: 460 });
        an(ray, [{ opacity: 0 }, { opacity: p.ray }], 700); ca.style.visibility = 'visible';
        an(inn, [{ transform: 'translateZ(-500px) rotateY(' + (fort > 2 ? 900 : fort ? 540 : 180) + 'deg) scale(.2)' }, { transform: 'translateZ(60px) rotateY(180deg) scale(1.04)' }], 760 + fort * 90);
        return att(860 + fort * 200);
      }).then(function () {
        stop(); an(inn, [{ transform: 'translateZ(60px) rotateY(180deg) scale(1.04)' }, { transform: 'translateZ(170px) rotateY(80deg) scale(1.1)', offset: .5 }, { transform: 'translateZ(10px) rotateY(0deg) scale(1)' }], 640, 'cubic-bezier(.3,0,.2,1)'); return att(330);
      }).then(function () {
        stop(); gerbe(p.nb * .7 | 0, cx, cy, 10 + fort * 3); an(flash, [{ opacity: 0 }, { opacity: Math.min(.5, .2 + fort * .12), offset: .2 }, { opacity: 0 }], 420); vib(50); return att(330);
      }).then(function () { stop(); inn.getAnimations().forEach(function (a) { a.cancel(); }); montre(false); })
        .catch(function (e) { if (e !== 'stop' && !ferme && window.console) console.warn('pochette', e); });
    }
    // ---------- gestes ----------
    var dx0 = 0, dep = 0;
    po.onpointerdown = function (e) { if (etat !== 'pochette') return; touche = 1; dx0 = e.clientX; try { po.setPointerCapture(e.pointerId); } catch (z) { } };
    po.onpointermove = function (e) {
      if (!touche || etat !== 'pochette') return; var d = Math.min(1, Math.abs(e.clientX - dx0) / (po.offsetWidth * .6));
      fente.style.transformOrigin = e.clientX < dx0 ? '100% 50%' : '0 50%'; fente.style.transform = 'scaleX(' + d + ')';
      if (Math.random() < .5) gerbe(2, e.clientX, po.getBoundingClientRect().top + po.offsetHeight * .1, 4, 's'); if (d >= 1) { touche = 0; dechire(); }
    };
    po.onpointerup = function (e) { if (!touche) return; touche = 0; if (etat !== 'pochette') return; if (Math.abs(e.clientX - dx0) < 8) dechire(); else fente.style.transform = 'scaleX(0)'; };
    po.onpointercancel = function () { touche = 0; };
    po.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dechire(); } };
    var suit = function (e) { var r = ca.getBoundingClientRect(), b = function (v) { return Math.max(-1, Math.min(1, v)); }; cible.x = b(((e.clientX - r.left) / r.width - .5) * 2); cible.y = b(((e.clientY - r.top) / r.height - .5) * 2); };
    var retourne = function () { if (etat === 'carte' && $('vi')) { face = 1 - face; vib(15); } };
    ca.onpointerdown = function (e) { touche = 1; dep = 0; dx0 = e.clientX; try { ca.setPointerCapture(e.pointerId); } catch (z) { } suit(e); };
    ca.onpointermove = function (e) { if (!touche && e.pointerType !== 'mouse') return; touche = 1; dep = Math.max(dep, Math.abs(e.clientX - dx0)); suit(e); };
    ca.onpointerup = function () { touche = 0; if (dep < 8) retourne(); }; ca.onpointerleave = ca.onpointercancel = function () { touche = 0; };
    ca.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); retourne(); } };
    sc.oncontextmenu = function (e) { e.preventDefault(); };
    // ---------- fermeture ----------
    var clavier = function (e) {
      if (e.key === 'Escape') return fermer();
      if (e.key !== 'Tab') return; var l = Array.prototype.filter.call(sc.querySelectorAll('button,[tabindex="0"]'), function (b) { return b.offsetParent !== null || b.className.indexOf('pch-obj') >= 0; }), i = l.indexOf(document.activeElement);
      e.preventDefault(); if (l.length) l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus();
    };
    var page = function () { fermer(); };
    function fermer(suite) {
      if (ferme) return; ferme = true; actif = null; tour++; cancelAnimationFrame(raf); window.removeEventListener('resize', taille); window.removeEventListener('deviceorientation', bouge); window.removeEventListener('hashchange', page); document.removeEventListener('keydown', clavier, true);
      sc.remove(); document.body.style.overflow = ov; try { if (avant && avant.focus && document.contains(avant)) avant.focus({ preventScroll: true }); } catch (e) { }
      if (o.fini) o.fini(vu, suite === true);
    }
    $('x').onclick = function () { fermer(); };
    window.addEventListener('resize', taille); window.addEventListener('hashchange', page); document.addEventListener('keydown', clavier, true);
    taille(); actif = { fermer: fermer };
    if (o.fermee) pochette();
    else { etat = 'attente'; po.style.visibility = 'hidden'; po.tabIndex = -1; aide.textContent = 'Chargement de la carte…'; pretes.then(function () { if (!ferme) montre(true); }).catch(function () { }); }
    raf = requestAnimationFrame(boucle);
    return actif;
  }
  window.POCHETTE = { ouvrir: ouvrir };
})();
