/* The course makes claims about what works. These tests check that the engine really behaves that way. */
const test = require('node:test'), assert = require('node:assert');
const G = require('./load.js'), { bots, play } = require('./bench.js');

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' vs ' + b);
const PLAN = { big: [8, 5, 3, 2, 1, 1, 0], small: [1, 1, 1, 1, 1, 1, 1], stall: [0, 1, 1, 2, 3, 5, 8] };
const gain = (opp, seed, k) => G.plannedBuyer(opp, seed, 78000, i => 1000 * (PLAN[k][i] || 0));

test('eight lessons, each with a real deal, a real opponent and complete text', () => {
  assert.equal(G.LESSONS.length, 8);
  for (const l of G.LESSONS) {
    assert.ok(G.SCENARIOS.some(s => s.id === l.match.sc)); assert.ok(l.match.opp === 'blind' || G.OPPONENTS.some(o => o.id === l.match.opp));
    for (const t of [l.title, l.so, l.goal, l.src, ...l.idea]) assert.ok(t && !/—|undefined/.test(t), t);
  }
});
test('lesson 2: a middling opening beats both a wild one and a generous one', () => {
  const at = p => G.plannedBuyer('mirror', 3, p, () => 2000).gain, best = Math.max(...[76000, 78000, 80000, 82000, 84000].map(at));
  assert.ok(best > at(70000) * 1.5); assert.ok(best > at(96000) * 1.5);
});
test('lesson 3: small steps beat big ones against The Reader, on every one of 20 deals', () => { for (let s = 1; s <= 20; s++) assert.ok(gain('reader', s, 'small').gain > gain('reader', s, 'big').gain, 'seed ' + s); });
test('lesson 3: big steps beat small ones against The Mirror, on every one of 20 deals', () => { for (let s = 1; s <= 20; s++) assert.ok(gain('mirror', s, 'big').gain > gain('mirror', s, 'small').gain, 'seed ' + s); });
test('lesson 3: The Judge leaves a buyer who stands still', () => assert.equal(gain('judge', 2, 'stall').status, 'left'));
test('lesson 5: the five opponents in the quiz draw five different lines', () => {
  const L = {}; for (const id of G.QUIZ.ids) L[id] = G.plannedBuyer(id, 2, G.QUIZ.start, i => G.QUIZ.steps[i]).them;
  const drop = (a, i, j) => a[i] - a[Math.min(j, a.length - 1)];
  assert.ok(drop(L.pleaser, 0, 1) >= 5000); assert.ok(drop(L.wall, 0, 2) <= 1000 && drop(L.wall, 5, 7) >= 8000);
  assert.equal(L.mirror[0], L.mirror[1]); assert.ok(L.mirror[2] < L.mirror[1]); assert.equal(L.mirror[2], L.mirror[4]);
  assert.equal(L.bluffer[1], L.bluffer[2]); assert.equal(L.bluffer[3], L.bluffer[4]); assert.ok(drop(L.theorist, 0, 7) <= 5000);
});
test('lesson 6: Bayes on “final offer”', () => { near(G.trueFinal(.2, 0), 1); near(G.trueFinal(.2, 1), .2); near(G.trueFinal(.2, .6), .2 / .68); });
test('lesson 7: a selfish proposer does best at about a third, as in the paper', () => {
  let b = 0; for (let x = 0; x <= 500; x += 10) if (G.ultimatum(x / 1000).keep > G.ultimatum(b / 1000).keep) b = x;
  assert.equal(b, 340); near(G.ultimatum(.24).rate, .3); near(G.ultimatum(.25).rate, .6); near(G.ultimatum(.5).rate, 1);
});
test('lesson 8: Rubinstein’s split', () => { near(G.firstShare(.1, .1), 1 / 1.9); assert.ok(G.firstShare(.05, .2) > .7); assert.ok(G.firstShare(.2, .05) < .3); });
test('every lesson goal can be met, and can be missed', () => {
  for (const l of G.LESSONS.filter(l => !l.needsGuess)) {
    let met = 0, missed = 0;
    for (let seed = 1; seed <= 4; seed++) for (const b of [bots.trader, bots.eager, bots.splitter]) { const g = G.newGame(l.match.sc, l.match.opp, seed), a = G.analyse(g, play(g, b)); l.pass({ g, a }) ? met++ : missed++; }
    assert.ok(met > 0, l.id + ' never met'); if (l.id !== 'walkaway') assert.ok(missed > 0, l.id + ' never missed');
  }
});
test('The Judge opens near its own idea of fair, and The Theorist opens with real money for the player', () => {
  for (const id of ['flat', 'freelance', 'job', 'seed']) for (let s = 1; s <= 6; s++) {
    const j = G.newGame(id, 'judge', s), a = G.step(j, G.startState(j), { t: 'pass' }), d = a.standing.d, mine = G.estimate(j, a.w)[d], share = j.op[d] / (j.op[d] + mine); assert.ok(share > .58 && share < .7, id + s + ' ' + share);
    const t = G.newGame(id, 'theorist', s), b = G.step(t, G.startState(t), { t: 'pass' }), e = b.standing.d, m = G.estimate(t, b.w)[e]; assert.ok(m / (m + t.op[e]) > .4, id + s + ' ' + m / (m + t.op[e]));
  }
});
