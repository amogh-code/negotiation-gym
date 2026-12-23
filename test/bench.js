/* Plays simple human-like strategies against every opponent and prints how much of the reachable value each captures. */
const G = require('./load.js');
const finish = (g, s) => g.my[s.standing.d] > 0 ? { t: 'accept' } : { t: 'walk' };
function at(g, f) { let b = 0, v = Infinity; for (let d = 0; d < g.N; d++) { const x = Math.abs(g.my[d] - f * g.joint) + 1e-3 * d / g.N; if (x < v) { v = x; b = d; } } return b; }
const bots = {
  // meets in the middle on every term
  splitter(g, s) {
    if (!s.mine.length) return { t: 'offer', d: at(g, .8) };
    if (g.my[s.standing.d] > .3 * g.joint || s.r > g.R) return finish(g, s);
    const a = G.decode(g, s.mine[s.mine.length - 1]), b = G.decode(g, s.standing.d); return { t: 'offer', d: G.encode(g, a.map((x, i) => Math.round((x + b[i]) / 2))) }; },
  // concedes slowly and ignores what the other side wants
  firm(g, s) { if (s.standing && (g.my[s.standing.d] > (.75 - .05 * s.r) * g.joint || s.r > g.R)) return finish(g, s); return { t: 'offer', d: at(g, 1.1 - .09 * s.r) }; },
  // takes the first offer above the walk-away
  eager(g, s) { if (s.r === 1) return { t: 'pass' }; if (g.my[s.standing.d] > 0 || s.r > g.R) return finish(g, s); return { t: 'offer', d: at(g, .5 - .05 * s.r) }; },
  // concedes slowly, giving what is usually worth most to the other side
  trader(g, s) {
    if (s.standing && (g.my[s.standing.d] > (.8 - .06 * s.r) * g.joint || s.r > g.R)) return finish(g, s);
    const want = (1 - .08 * s.r) * g.joint; let b = at(g, .3), v = -1e18;
    for (let d = 0; d < g.N; d++) if (g.my[d] >= want) { let t = 0; for (let i = 0; i < g.nI; i++) t += g.sc.issues[i].them[g.opt[i][d]]; if (t > v) { v = t; b = d; } }
    return { t: 'offer', d: b }; }
};
function play(g, bot) { let s = G.startState(g); const plies = []; while (s.status === 'open') { const mv = bot(g, s), n = G.step(g, s, mv); plies.push({ s, mv, n }); s = n; } return plies; }
module.exports = { bots, play };
if (require.main === module) {
  const n = +process.argv[2] || 5; let ms = 0, c = 0, worst = 0;
  for (const o of G.OPPONENTS) { let row = o.name.padEnd(13);
    for (const b in bots) { let cap = 0, k = 0, deals = 0, share = 0, rd = 0; const why = {};
      for (const sc of G.SCENARIOS) for (let seed = 1; seed <= n; seed++) {
        const g = G.newGame(sc.id, o.id, seed), pl = play(g, bots[b]), t = performance.now(), a = G.analyse(g, pl), e = performance.now() - t; ms += e; worst = Math.max(worst, e); c++;
        cap += a.capture; k++; share += a.reachable / g.joint; if (a.end.status === 'deal') { deals++; rd += a.end.dealRound; }
        for (const w in a.leaks) why[w] = (why[w] || 0) + a.leaks[w] / a.reachable; }
      const w = Object.entries(why).sort((x, y) => y[1] - x[1])[0];
      row += `| ${b} ${(cap / k * 100).toFixed(0)}% deal${(deals / k * 100).toFixed(0)} r${(rd / deals).toFixed(1)} max${(share / k).toFixed(2)} ${w ? w[0] : ''} `; }
    console.log(row); }
  console.log('analysis ms avg', (ms / c).toFixed(0), 'worst', worst.toFixed(0));
}
