const M = require(require('path').join(__dirname, '../../app/defi-moteur.js'));
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log('ÉCHEC', n); } };
const cat = [
  { id: 'f1', type: 'format', nom: 'Flash', duree: 10 }, { id: 'f2', type: 'format', nom: 'TB' },
  { id: 'tt', type: 'config', nom: 'Touch', niveaux: ['Violet','Rouge','Orange','Vert','Jaune'] },
  { id: 'mt', type: 'config', nom: 'Mini', niveaux: M.NIVEAUX },
  { id: 'gt', type: 'config', nom: 'Grand', niveaux: ['Vert','Jaune'] },
  ...[1,2,3,4].map(i => ({ id: 'b' + i, type: 'bonus', nom: 'B' + i })), ...[1,2,3,4].map(i => ({ id: 'm' + i, type: 'malus', nom: 'M' + i })),
];
const niv = ['Orange','Jaune','Vert','Rouge','Violet','Blanc','Orange','Jaune','Vert','Rouge','Orange','Jaune'];
const parts = niv.map((n, i) => ({ id: 'p' + i, prenom: 'J' + i, niveau: n, statut: 'actif' }));
const esp = [1,2,3,4].map(i => ({ id: 'e' + i, terrain: 'Couvert 1', numero: i })).concat([{ id: 'eT', terrain: 'Couvert 1', numero: 0 }, { id: 'q5', terrain: 'Quick 5', numero: 0 }]);
const ctx = { tournoi: { reglages: { ecart_max: 2, repartition: 'equilibre' } }, participants: parts, espaces: esp, catalogue: cat, rencontres: [] };
// répartition
t('rep eq 2', JSON.stringify(M.repartition(2, 'equilibre')) === '{"bonus":1,"malus":1}');
t('rep eq 3 bonus en plus', JSON.stringify(M.repartition(3, 'equilibre')) === '{"bonus":2,"malus":1}');
t('rep bonus', M.repartition(2, 'bonus').bonus === 2);
for (let k = 0; k < 50; k++) { const r = M.repartition(2, 'aleatoire'); t('rep alea total', r.bonus + r.malus === 2); }
// propositions valides sur 200 tirages
for (let k = 0; k < 200; k++) {
  const p = M.proposer(ctx);
  if (p.erreur) { t('pas d erreur ' + p.erreur, false); continue; }
  const pa = M.participant(ctx, p.a), pb = M.participant(ctx, p.b), ec = M.ecart(pa.niveau, pb.niveau);
  t('ecart <= 2', ec <= 2);
  t('verif locale', M.verifier(ctx, p) === '');
  t('total handicaps', p.ha.length + p.hb.length === ec);
  const faible = M.rang(pa.niveau) < M.rang(pb.niveau) ? 'a' : 'b';
  if (ec) { t('bonus au faible', (faible === 'a' ? p.ha : p.hb).every(x => x[0] === 'b')); t('malus au fort', (faible === 'a' ? p.hb : p.ha).every(x => x[0] === 'm')); }
  const c = cat.find(x => x.id === p.config); t('config compatible', c.niveaux.includes(pa.niveau) && c.niveaux.includes(pb.niveau));
}
// grand terrain jamais pour un Orange
t('pas de grand terrain Orange', !M.configsPossibles(ctx, 'Orange', 'Jaune').some(c => c.id === 'gt'));
// tour collectif : pas de doublon, terrain entier jamais avec ses sous-espaces
const T = M.tour(ctx); const js = T.flatMap(p => [p.a, p.b]); const es = T.map(p => p.espace);
t('tour non vide', T.length >= 3); t('pas de joueur en double', new Set(js).size === js.length); t('pas d espace en double', new Set(es).size === es.length);
t('pas entier + sous-espace', !(es.includes('eT') && es.some(e => /^e\d/.test(e))));
// simulation 45 min : écart de matchs <= 1 (tirage intelligent)
const sim = { ...ctx, rencontres: [] }; let now = 0;
for (let k = 0; k < 60; k++) {
  const p = M.proposer(sim); if (p.erreur) { // libère le plus ancien
    const act = sim.rencontres.filter(r => r.statut === 'en_cours'); act[0].statut = 'terminee'; act[0].issue = 'victoire'; act[0].vainqueur = 1; act[0].fin = new Date(1e12 + (now++) * 60000).toISOString(); continue; }
  sim.rencontres.push({ a: p.a, b: p.b, espace_id: p.espace, statut: 'en_cours', debut: new Date(1e12 + (now++) * 60000).toISOString(), regles: { format: { id: p.format } } });
}
const S = M.stats(sim); const nbs = Object.values(S).map(s => s.matchs).filter((_, i) => i !== 5); // Blanc (p5) n'a que 2 adversaires possibles
console.log('matchs par joueur', Object.values(S).map(s => s.matchs).join(','));
t('équité (hors Blanc)', Math.max(...nbs) - Math.min(...nbs) <= 2);
// joueur verrouillé
const pv = M.proposer(ctx, { a: 'p5' }); t('Blanc avec Violet/Rouge en mini', !pv.erreur && ['Violet','Rouge'].includes(M.participant(ctx, pv.b).niveau) && pv.config === 'mt');
// points
const reg = { format: { id: 'f1', points_v: 2, points_d: 1 } };
t('pts victoire', M.pointsRencontre({}, { statut: 'terminee', issue: 'victoire', vainqueur: 1, regles: reg }, 1).pts === 2);
t('pts egalite', M.pointsRencontre({}, { statut: 'terminee', issue: 'egalite', regles: reg }, 2).pts === 1);
t('pts abandon', M.pointsRencontre({}, { statut: 'terminee', issue: 'abandon', vainqueur: 2, regles: reg }, 1).pts === 1);
t('sans resultat', M.pointsRencontre({}, { statut: 'terminee', issue: 'sans', regles: reg }, 1) === null);
t('bareme tournoi prioritaire', M.points({ formats: { f1: [5, 2] } }, reg, true) === 5);

// ----- Séance type du 12/12/2026 : règle de balle + variété des rotations -----
{
  const L = ['Rouge','Orange','Vert','Jaune'];
  const cat2 = [{ id: 'tb', type: 'format', nom: 'Tie-break 7 pts', duree: 7 },
    { id: 'tt', type: 'config', nom: 'Touch tennis', niveaux: ['Violet', ...L] },
    { id: 'br', type: 'config', nom: 'Balle rouge', niveaux: L, balle: 'Rouge' },
    { id: 'bo', type: 'config', nom: 'Balle orange', niveaux: L.slice(1), balle: 'Orange' },
    { id: 'bv', type: 'config', nom: 'Balle verte', niveaux: L.slice(2), balle: 'Vert' },
    { id: 'bj', type: 'config', nom: 'Balle jaune', niveaux: ['Jaune'], balle: 'Jaune' },
    ...[1,2,3,4].map(i => ({ id: 'b' + i, type: 'bonus', nom: 'B' + i })), ...[1,2,3,4].map(i => ({ id: 'm' + i, type: 'malus', nom: 'M' + i }))];
  const niv2 = [...Array(9).fill('Rouge'), ...Array(7).fill('Orange'), ...Array(8).fill('Vert'), ...Array(2).fill('Jaune')];
  const parts2 = niv2.map((n, i) => ({ id: 'q' + i, prenom: 'K' + i, niveau: n, statut: 'actif' }));
  const esp2 = [{ id: 't11', terrain: 'Terrain 1', numero: 1, configs: ['tt'] }, { id: 't12', terrain: 'Terrain 1', numero: 2, configs: ['tt'] },
    { id: 't13', terrain: 'Terrain 1', numero: 3, configs: ['br'] }, { id: 't14', terrain: 'Terrain 1', numero: 4, configs: ['br'] },
    { id: 't2', terrain: 'Terrain 2', numero: 0, configs: ['tt', 'br'] },
    ...[3,4,5,6,7].map(i => ({ id: 't' + i, terrain: 'Terrain ' + i, numero: 0, configs: ['bo', 'bv', 'bj'] }))];
  t('libellé Terrain 1.1', M.libelleEspace(esp2[0]) === 'Terrain 1.1' && M.codeEspace(esp2[0]) === 'T1.1');
  let trois = 0, total = 0, ecarts = 0, revanches = 0;
  for (let run = 0; run < 20; run++) {
    const sim2 = { tournoi: { reglages: { ecart_max: 3, repartition: 'equilibre' } }, participants: parts2, espaces: esp2, catalogue: cat2, rencontres: [] };
    let clock = 0;
    for (let k = 0; k < 260; k++) {
      const p = M.proposer(sim2);
      if (p.erreur) { // un match en cours se termine (durées variables)
        const act = sim2.rencontres.filter(r => r.statut === 'en_cours').sort((x, y) => x.debut.localeCompare(y.debut)); const r = act[Math.floor(Math.random() * Math.min(3, act.length))];
        r.statut = 'terminee'; r.issue = 'victoire'; r.vainqueur = 1; r.fin = new Date(1e12 + (clock++) * 60000).toISOString(); continue; }
      const pa = M.participant(sim2, p.a), pb = M.participant(sim2, p.b), c = cat2.find(x => x.id === p.config);
      t('balle du plus faible', !c.balle || c.balle === M.plusFaible(pa.niveau, pb.niveau));
      t('verif locale 12/12', M.verifier(sim2, p) === '');
      t('espace compatible', esp2.find(e => e.id === p.espace).configs.includes(p.config));
      sim2.rencontres.push({ a: p.a, b: p.b, espace_id: p.espace, config: p.config, statut: 'en_cours', debut: new Date(1e12 + (clock++) * 60000).toISOString() });
    }
    const S2 = M.stats(sim2), H2 = M.historiques(sim2), nb = Object.values(S2).map(s => s.matchs);
    ecarts += Math.max(...nb) - Math.min(...nb);
    Object.values(S2).forEach(s => Object.values(s.adv).forEach(v => { if (v > 1) revanches += v - 1; }));
    Object.values(H2).forEach(h => { for (let i = 2; i < h.length; i++) { total++; if (h[i].type === h[i-1].type && h[i].type === h[i-2].type) trois++; } });
    if (run === 0) console.log('12/12 : matchs par joueur', nb.join(','));
  }
  console.log('12/12 sur 20 séances : 3 fois de suite le même type de terrain', Math.round(100 * trois / total) + ' %', '| écart moyen de matchs', ecarts / 20, '| revanches par séance', revanches / 20);
  t('3 fois de suite le même terrain < 40 % (50 % avant le 11/12)', trois / total < 0.40);
  t('équité : écart moyen <= 3 matchs', ecarts / 20 <= 3);
  t('revanches rares (< 2 par séance)', revanches / 20 < 2);
}
console.log(ok + ' réussis, ' + ko + ' échecs');
process.exit(ko ? 1 : 0);
