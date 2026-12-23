const test = require('node:test'), assert = require('node:assert');
const G = require('./load.js'), { bots, play } = require('./bench.js');
const all = f => { for (const sc of G.SCENARIOS) for (const o of G.OPPONENTS) for (let seed = 1; seed <= 3; seed++) f(G.newGame(sc.id, o.id, seed), sc, o); };
const rnd = G.rng(77);
/* Random but legal players reach odd corners that sensible bots do not. */
const chaos = (g, s) => { const x = rnd(); if (s.r > g.R) return x < .5 ? { t: 'accept' } : { t: 'walk' }; if (s.r === 1 && x < .2) return { t: 'pass' }; if (s.standing && x < .08) return { t: 'accept' };
  const y = rnd(), say = y < .2 ? { t: 'final' } : y < .4 ? { t: 'alt', over: y < .3 } : y < .55 && g.nI > 1 ? { t: 'priority', i: 1 + Math.floor(rnd() * (g.nI - 1)) } : null; return { t: 'offer', d: Math.floor(rnd() * g.N), say }; };

test('every dealt match has room for a deal, over 200 seeds each', () => { for (const sc of G.SCENARIOS) for (let s = 1; s <= 200; s++) { const g = G.newGame(sc.id, 'pleaser', s); assert.ok(g.joint >= sc.minJoint, sc.id + ' ' + s); } });
test('the same match number always deals the same cards, whoever the opponent is', () => all((g, sc, o) => { const h = G.newGame(sc.id, 'wall', g.seed); assert.deepEqual([g.myVal, g.opVal, g.myBat, g.opBat], [h.myVal, h.opVal, h.myBat, h.opBat]); }));
test('for the player, options run from best to worst', () => all(g => g.myVal.forEach(v => { for (let i = 1; i < v.length; i++) assert.ok(v[i] <= v[i - 1]); })));
test('encode and decode agree', () => all(g => { for (let k = 0; k < 20; k++) { const d = Math.floor(rnd() * g.N); assert.equal(G.encode(g, G.decode(g, d)), d); } }));

test('opponents never sign or offer a loss, never retract, always finish', () => all((g, sc, o) => {
  for (const b of [...Object.values(bots), chaos, chaos, chaos]) {
    const pl = play(g, b), e = pl[pl.length - 1].n;
    assert.ok(pl.length <= 9);
    if (e.status === 'deal') assert.ok(g.op[e.deal] >= 0, o.id + ' signed at a loss');
    e.theirs.forEach((d, i) => { assert.ok(g.op[d] >= 0, o.id + ' offered a loss'); if (i && o.mode !== 'mirror') assert.ok(g.op[d] <= g.op[e.theirs[i - 1]] + 1e-6, o.id + ' retracted'); });
    pl.forEach(p => { if (p.mv.t === 'offer' && p.n.status === 'open') assert.ok(g.op[p.n.standing.d] >= g.op[p.mv.d] - 1e-6 || o.mode === 'fair', o.id + ' countered below the offer it refused'); });
    pl.forEach(p => { for (const h of [false, true]) { const t = G.reply(g, p.s, p.mv, p.n, h); assert.ok(t && !/undefined|NaN|—/.test(t), t); } });
  }
}));
test('positions are never mutated, so a round can be replayed', () => all(g => { const pl = play(g, bots.firm); for (const p of pl) { const n = G.step(g, p.s, p.mv); assert.equal(n.status, p.n.status); assert.deepEqual(n.theirs, p.n.theirs); } }));

test('move costs are never negative and add up exactly', () => { for (const sc of G.SCENARIOS) for (const o of G.OPPONENTS) { const g = G.newGame(sc.id, o.id, 9); for (const b of [bots.trader, chaos]) { const pl = play(g, b), a = G.analyse(g, pl); let c = 0; a.turns.forEach((t, i) => { assert.ok(t.cost >= -1e-6); assert.ok(G.LEAKS[t.why]); c += t.cost; const x = G.explain(g, pl[i], t, G.inr); assert.ok(!/undefined|NaN|—/.test(x.what + x.better), x.what + x.better); }); assert.ok(Math.abs(a.reachable - a.got - c) < 1e-3); } } });
test('a line the analysis recommends as "sign now" really does get signed', () => { let n = 0; for (const o of G.OPPONENTS) for (const sc of G.SCENARIOS) { const g = G.newGame(sc.id, o.id, 4), pl = play(g, bots.firm); G.analyse(g, pl).turns.forEach((t, i) => { if (t.line.kind === 'sign') { const e = G.step(g, pl[i].s, { t: 'offer', d: t.line.d }); assert.equal(e.status, 'deal'); assert.ok(Math.abs(G.payoff(g, e) - t.line.v) < 1e-6); n++; } }); } assert.ok(n > 5); });
test('missed trades help the player and do not hurt the other side', () => all(g => { const d = Math.floor(rnd() * g.N), t = G.missedTrade(g, d); if (t) { assert.ok(g.my[t.d] > g.my[d]); assert.ok(g.op[t.d] >= g.op[d]); assert.ok(t.changed.length <= 2); } }));

const hold = (g, f, n) => { let s = G.startState(g), out = []; for (let i = 0; i < n && s.status === 'open'; i++) { s = G.step(g, s, { t: 'offer', d: f(g, i) }); if (s.status === 'open') out.push(g.op[s.standing.d] / g.top); } return { s, out }; };
const cheapest = (g, x) => { let b = 0, v = -Infinity; for (let d = 0; d < g.N; d++) if (g.op[d] >= x * g.top && g.my[d] > v) { v = g.my[d]; b = d; } return b; };
test('character: The Pleaser drops early, The Wall drops late', () => { for (const sc of G.SCENARIOS) { const p = hold(G.newGame(sc.id, 'pleaser', 2), (g, i) => cheapest(g, -.1 + .025 * i), 4).out, w = hold(G.newGame(sc.id, 'wall', 2), (g, i) => cheapest(g, -.1 + .025 * i), 4).out; assert.ok(p[0] - p[3] > .15, sc.id + p); assert.ok(w[0] - w[3] < .15, sc.id + w); } });
test('character: The Mirror holds when you hold and moves when you move', () => { for (const sc of G.SCENARIOS) { const g = G.newGame(sc.id, 'mirror', 2), a = hold(g, () => cheapest(g, 0), 3).out, b = hold(g, (g, i) => cheapest(g, .1 * i), 3).out; assert.ok(Math.abs(a[0] - a[2]) < 1e-9, sc.id); assert.ok(b[0] - b[2] > .1, sc.id + b); } });
test('character: The Judge refuses a profitable but lopsided deal', () => { let n = 0; for (const sc of G.SCENARIOS) for (let k = 1; k < 5; k++) { const g = G.newGame(sc.id, 'judge', k), d = cheapest(g, .06); assert.ok(g.op[d] > 0); if (G.step(g, G.startState(g), { t: 'offer', d }).status !== 'deal') n++; } assert.ok(n >= 19, 'refused ' + n); });
test('character: The Bluffer moves again after a final offer', () => { let n = 0; for (const sc of G.SCENARIOS) { const g = G.newGame(sc.id, 'bluffer', 3); let s = G.startState(g); for (let i = 0; i < 4; i++) { s = G.step(g, s, { t: 'offer', d: cheapest(g, -.2) }); if (i === 2) assert.ok(s.bluffed); } if (g.op[s.theirs[3]] < g.op[s.theirs[2]]) n++; } assert.equal(n, 5); });
test('character: The Theorist moves far less than The Bluffer', () => { for (const sc of G.SCENARIOS) { const f = (g, i) => cheapest(g, .03 * i), t = hold(G.newGame(sc.id, 'theorist', 2), f, 6).out, b = hold(G.newGame(sc.id, 'bluffer', 2), f, 6).out; assert.ok(t[0] - t[t.length - 1] < b[0] - b[b.length - 1], sc.id + t + '|' + b); } });
test('The Reader learns: a stated true priority raises its estimate of that term', () => { for (const id of ['flat', 'job', 'seed']) { const g = G.newGame(id, 'reader', 5), d = cheapest(g, 0), a = G.step(g, G.startState(g), { t: 'offer', d }), b = G.step(g, G.startState(g), { t: 'offer', d, say: { t: 'priority', i: 2 } }); assert.ok(G.means(g, b.w).s[2] > G.means(g, a.w).s[2]); } });
test('claiming a strong alternative moves the belief about the walk-away', () => { const g = G.newGame('job', 'judge', 5), d = cheapest(g, .1), a = G.step(g, G.startState(g), { t: 'offer', d }), b = G.step(g, G.startState(g), { t: 'offer', d, say: { t: 'alt', over: true } }); assert.ok(G.means(g, b.w).bat > G.means(g, a.w).bat); });
test('honest opponents answer truthfully, The Bluffer lies', () => { const g = G.newGame('job', 'mirror', 5), b = G.newGame('job', 'bluffer', 5), s = G.startState(g), span = i => Math.max(...g.opVal[i]); assert.equal(span(G.ask(g, s, 'most').i), Math.max(...[1, 2, 3, 4].map(span))); assert.equal(span(G.ask(b, s, 'most').i), Math.min(...[1, 2, 3, 4].map(span))); assert.equal(G.ask(G.newGame('job', 'reader', 5), s, 'most').mode, 'withhold'); });
