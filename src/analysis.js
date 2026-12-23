/* Match analysis, in the spirit of a chess engine.
   reach(state) = the most the player could still have gained from a position, found by playing
   out many lines against the real opponent. The cost of a move is reach before minus reach after,
   so the costs of all moves add up exactly to (reachable at the start) minus (what the player got).
   reach searches a fixed family of lines, so it is a lower bound on the true optimum. */
(function (G) {
  /* Best deal for the player that this opponent signs right now. Candidates are checked by playing them. */
  function bestSigned(g, s) {
    const p = G.plan(g, s);
    for (const slack of [.8, .9, .96, 1, 1.03, 1.08, 1.16, 1.3]) {
      let d = -1, bv = 0;
      for (let k = 0; k < g.N; k++) {
        if (g.my[k] <= bv || g.op[k] <= 0) continue;
        const ok = p.fairMin !== undefined ? G.fair(g.opp, g.op[k], p.mh[k]) >= p.fairMin * slack : g.op[k] >= Math.min(p.want * slack, g.op[p.offer]);
        if (ok) { bv = g.my[k]; d = k; }
      }
      if (d >= 0 && G.step(g, s, { t: 'offer', d }).status === 'deal') return d;
    }
    return null;
  }

  /* A way to spend a round while waiting: raise the other side's gain by `inc` as cheaply as possible. */
  function filler(g, s, inc) {
    const prev = s.mine.length ? Math.max(...s.mine.map(d => g.op[d])) : null;
    if (prev !== null && inc === 0) return s.mine[s.mine.length - 1];
    const want = Math.max(prev === null ? -Infinity : prev, -.1 * g.top) + inc * g.top;
    let best = -1, bv = -Infinity;
    for (let d = 0; d < g.N; d++) if (g.op[d] >= want && g.my[d] > bv) { bv = g.my[d]; best = d; }
    return best;
  }

  function reach(g, s) {
    if (s.status !== 'open') return { v: G.payoff(g, s), kind: 'over' };
    let best = { v: 0, kind: 'walk' };
    const take = (v, o) => { if (v > best.v + 1e-6) best = Object.assign({ v }, o); };
    if (s.standing) take(G.decay(g, g.my[s.standing.d], s.standing.r), { kind: 'accept', d: s.standing.d, q: s.standing.r });
    for (const inc of [0, .021, .05, .1, .16]) {
      let x = s, first = -1;
      while (x.status === 'open' && x.r <= g.R) {
        const d = bestSigned(g, x);
        if (d !== null) take(G.decay(g, g.my[d], x.r), { kind: x.r === s.r ? 'sign' : 'wait', d, q: x.r, first });
        const f = filler(g, x, inc); if (f < 0) break;
        if (first < 0) first = f;
        x = G.step(g, x, { t: 'offer', d: f });
        if (x.status === 'open') take(G.decay(g, g.my[x.standing.d], x.standing.r), { kind: 'waitTake', d: x.standing.d, q: x.standing.r, first });
        else if (x.status === 'deal') take(G.payoff(g, x), { kind: x.dealRound === s.r ? 'sign' : 'wait', d: x.deal, q: x.dealRound, first });
      }
    }
    return best;
  }

  /* plies: [{s, mv, n}] = position, move, next position. */
  function analyse(g, plies) {
    const end = plies[plies.length - 1].n, got = G.payoff(g, end);
    const lines = plies.map(p => reach(g, p.s)), V = new Array(plies.length + 1);
    V[plies.length] = got;
    for (let k = plies.length - 1; k >= 0; k--) V[k] = Math.max(lines[k].v, V[k + 1]);
    const top = V[0] || 1;
    const turns = plies.map((p, k) => {
      const cost = V[k] - V[k + 1], line = lines[k].v > V[k + 1] + 1e-6 ? lines[k] : { kind: 'played', v: V[k + 1] };
      return Object.assign({ k, r: p.s.r, mv: p.mv, before: V[k], after: V[k + 1], cost, line, big: cost > .15 * top, small: cost > .02 * top }, classify(g, p, k, V, cost, top));
    });
    const leaks = {}; turns.forEach(t => { if (t.cost > 1e-6) leaks[t.why] = (leaks[t.why] || 0) + t.cost; });
    return { got, theirs: G.theirPayoff(g, end), reachable: V[0], capture: V[0] > 0 ? got / V[0] : 1, turns, leaks, end,
      nash: nash(g), trade: end.status === 'deal' ? missedTrade(g, end.deal) : null, frontier: frontier(g), bluffs: plies.filter(p => p.n.bluffed).map(p => p.s.r) };
  }

  function classify(g, p, k, V, cost, top) {
    const n = p.n, m = p.mv;
    if (m.t === 'accept') return { why: g.my[n.deal] < 0 ? 'below' : 'settled' };
    if (m.t === 'walk') return { why: 'walked' };
    if (n.status === 'left') return { why: 'pushed' };
    if (m.t === 'pass') return { why: 'time' };
    if (n.status === 'deal') return { why: g.my[n.deal] < 0 ? 'below' : p.s.mine.length ? 'overpaid' : 'opening' };
    if (V[k + 1] >= V[k] * g.delta - .012 * top) return { why: 'time' };
    if (m.say) { const q = reach(g, G.step(g, p.s, { t: 'offer', d: m.d })).v; if (q - V[k + 1] > cost * .5) return { why: 'talk' }; }
    if (!p.s.mine.length) return { why: 'opening' };
    const prev = Math.max(...p.s.mine.map(d => g.op[d]));
    return { why: g.op[m.d] - prev > .02 * g.top ? 'gave' : 'stalled' };
  }

  function nash(g) { let b = -1, v = 0; for (let d = 0; d < g.N; d++) if (g.my[d] > 0 && g.op[d] > 0 && g.my[d] * g.op[d] > v) { v = g.my[d] * g.op[d]; b = d; } return b; }
  function frontier(g) {
    const ix = Array.from({ length: g.N }, (_, i) => i).sort((a, b) => g.my[b] - g.my[a] || g.op[b] - g.op[a]), out = []; let hi = -Infinity;
    for (const d of ix) if (g.op[d] > hi) { hi = g.op[d]; out.push(d); }
    return out;
  }
  /* The best change of at most two terms that helps the player and does not hurt the other side. */
  function missedTrade(g, deal) {
    const base = G.decode(g, deal); let best = null;
    const test = c => { const d = G.encode(g, c), a = g.my[d] - g.my[deal], b = g.op[d] - g.op[deal]; if (b >= 0 && a > 0 && (!best || a > best.gain || (a === best.gain && b > best.theirs))) best = { d, gain: a, theirs: b }; };
    for (let i = 0; i < g.nI; i++) for (let a = 0; a < g.sc.issues[i].labels.length; a++) {
      const c = base.slice(); c[i] = a; test(c);
      for (let j = i + 1; j < g.nI; j++) for (let b = 0; b < g.sc.issues[j].labels.length; b++) { const e = c.slice(); e[j] = b; test(e); }
    }
    if (best) best.changed = G.decode(g, best.d).map((x, i) => x !== base[i] ? i : -1).filter(i => i >= 0);
    return best;
  }

  /* Leak names, advice, and the opponent that trains each one. */
  G.LEAKS = {
    settled: { name: 'Settling early', tip: 'Before you accept, make one more offer that asks for a small improvement.', opp: 'pleaser' },
    overpaid: { name: 'Offering more than needed', tip: 'Move in small steps. If they say yes at once, you went too far.', opp: 'wall' },
    opening: { name: 'Weak opening', tip: 'Start from a package you can defend but do not expect to get.', opp: 'pleaser' },
    gave: { name: 'Giving too fast', tip: 'Match the size of your moves to theirs, and shrink them as you go.', opp: 'mirror' },
    stalled: { name: 'Standing still', tip: 'Offer a cheap trade to keep them moving.', opp: 'mirror' },
    time: { name: 'Letting the clock run', tip: 'When their offers stop improving, close.', opp: 'theorist' },
    talk: { name: 'Saying too much', tip: 'Share priorities with people who trade on them, not with people who charge for them.', opp: 'bluffer' },
    walked: { name: 'Walking away from a gain', tip: 'Compare the offer with your walk-away, not with what you hoped for.', opp: 'judge' },
    pushed: { name: 'Pushing until they left', tip: 'After a warning, give them something, even if it is small.', opp: 'judge' },
    below: { name: 'Signing below your walk-away', tip: 'If the total is under your walk-away, leave. Your fallback is better.', opp: 'wall' }
  };
  Object.assign(G, { analyse, reach, missedTrade });
})(globalThis.NG = globalThis.NG || {});
