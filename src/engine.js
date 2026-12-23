/* Bargaining engine. Nothing is random after the match is dealt, and there is no language model:
   step(game, state, move) is a pure function, which is what makes the
   what-if analysis in analysis.js exact.

   Protocol, 8 rounds. In each round the player offers, then the opponent accepts, counters
   or leaves. A standing counter-offer can be accepted on the player's next turn. Gains over
   the walk-away shrink by 4% for every round that passes. */
(function (G) {
  const ROUNDS = 8, DELTA = .96, SCALES = [.5, 1, 1.7], BGRID = [-2, -1, 0, 1, 2];

  function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const maxOf = a => Math.max(...a), sum = a => a.reduce((s, x) => s + x, 0);

  /* ---------- dealing a match ---------- */
  function newGame(scId, oppId, seed) {
    const sc = G.SCENARIOS.find(s => s.id === scId), opp = G.OPPONENTS.find(o => o.id === oppId);
    let g;
    for (let tryNo = 0; tryNo < 60; tryNo++) {
      g = deal(sc, opp, seed, rng(seed + tryNo * 7919 + sc.id.length * 131));
      if (g.joint >= sc.minJoint) break;
    }
    return g;
  }

  function deal(sc, opp, seed, rnd) {
    const pick = () => { const x = rnd(); return x < .3 ? .5 : x < .7 ? 1 : 1.7; };
    const nI = sc.issues.length, snap = v => Math.round(v / sc.unit) * sc.unit;
    const myVal = [], opVal = [], flipped = [];
    sc.issues.forEach(is => {
      const a = is.price ? 1 : pick(), b = is.price ? 1 : pick(), f = !!is.flip && rnd() < is.flip;
      flipped.push(f);
      const them = f ? is.them.slice().reverse() : is.them;
      myVal.push(is.me.map(v => is.price ? v : snap(v * a)));
      opVal.push(them.map(v => is.price ? v : snap(v * b)));
    });
    // Walk-away values follow the size of each side's sheet, plus a private shock.
    const baseBatMe = sc.batMe + .5 * (sum(myVal.map(maxOf)) - sum(sc.issues.map(i => maxOf(i.me))));
    const baseBatOp = sc.batThem + .5 * (sum(opVal.map(maxOf)) - sum(sc.issues.map(i => maxOf(i.them))));
    const myBat = snap(baseBatMe + (rnd() * 2 - 1) * sc.jit), opBat = snap(baseBatOp + (rnd() * 2 - 1) * sc.jit);

    let N = 1; sc.issues.forEach(i => N *= i.labels.length);
    const opt = sc.issues.map(() => new Uint8Array(N)), my = new Float64Array(N), op = new Float64Array(N);
    const mult = []; let m = 1; for (let i = nI - 1; i >= 0; i--) { mult[i] = m; m *= sc.issues[i].labels.length; }
    let joint = -Infinity;
    for (let d = 0; d < N; d++) {
      let a = -myBat, b = -opBat;
      for (let i = 0; i < nI; i++) { const k = Math.floor(d / mult[i]) % sc.issues[i].labels.length; opt[i][d] = k; a += myVal[i][k]; b += opVal[i][k]; }
      my[d] = a; op[d] = b; if (a > 0 && b > 0 && a + b > joint) joint = a + b;
    }
    const g = { sc, opp, seed, N, nI, opt, mult, my, op, myVal, opVal, myBat, opBat, baseBatMe, baseBatOp, flipped, joint, R: ROUNDS, delta: DELTA };
    g.hyp = hypotheses(g);
    // The opening anchor: the most it can ask for without the request looking absurd to it.
    const mh = estimate(g, g.hyp.prior), lim = -opp.anchor * g.joint;
    let top = 1; for (let d = 0; d < N; d++) if (mh[d] >= lim && op[d] > top) top = op[d];
    g.top = top;
    return g;
  }

  const encode = (g, choice) => choice.reduce((s, k, i) => s + k * g.mult[i], 0);
  const decode = (g, d) => g.opt.map(o => o[d]);

  /* ---------- the opponent's beliefs about the player ----------
     A hypothesis is one weight per non-price issue plus one walk-away level. */
  function hypotheses(g) {
    const { sc, nI } = g, list = [], free = sc.issues.map((s, i) => i).filter(i => !sc.issues[i].price);
    const maxs = sc.issues.map(i => maxOf(i.me)), base = sum(maxs);
    for (let c = 0; c < Math.pow(3, free.length); c++) {
      const s = new Array(nI).fill(1); let x = c, p = 1;
      free.forEach(i => { const k = x % 3; x = (x - k) / 3; s[i] = SCALES[k]; p *= k === 1 ? .4 : .3; });
      const tot = s.reduce((a, v, i) => a + v * maxs[i], 0);
      BGRID.forEach((b, j) => list.push({ s, tot, bat: sc.batMe + .5 * (tot - base) + b * sc.jit, p: p * [.05, .25, .4, .25, .05][j] }));
    }
    return { list, prior: normal(Float64Array.from(list, h => h.p)) };
  }
  function normal(w) { let s = 0; for (const x of w) s += x; if (!(s > 0)) return w.fill(1 / w.length); for (let i = 0; i < w.length; i++) w[i] /= s; return w; }

  const estCache = new WeakMap();
  function means(g, w) {
    const s = new Array(g.nI).fill(0); let bat = 0;
    for (let h = 0; h < w.length; h++) { const H = g.hyp.list[h]; bat += w[h] * H.bat; for (let i = 0; i < g.nI; i++) s[i] += w[h] * H.s[i]; }
    return { s, bat };
  }
  /* Estimated player gain for every possible deal. */
  function estimate(g, w) {
    let e = estCache.get(w); if (e) return e;
    const { s, bat } = means(g, w); e = new Float64Array(g.N);
    const tab = g.sc.issues.map((is, i) => is.me.map(v => v * s[i]));
    for (let d = 0; d < g.N; d++) { let v = -bat; for (let i = 0; i < g.nI; i++) v += tab[i][g.opt[i][d]]; e[d] = v; }
    estCache.set(w, e); return e;
  }
  const hypValue = (g, H, d) => { let v = 0; for (let i = 0; i < g.nI; i++) v += H.s[i] * g.sc.issues[i].me[g.opt[i][d]]; return v; };
  const reweigh = (g, w, f) => normal(w.map((p, h) => p * f(g.hyp.list[h], h)));

  /* Players are assumed to start near their best and drift toward their walk-away. */
  function seeOffer(g, w, d, r) {
    const t = (r - 1) / (g.R - 1);
    return reweigh(g, w, H => {
      const u = hypValue(g, H, d) / H.tot, b = H.bat / H.tot, z = (u - b - (.95 - b) * (1 - .75 * t)) / .13;
      return (Math.exp(-.5 * z * z) + .02) * (u < b - .01 ? .15 : 1);
    });
  }
  /* Turning down an offer is evidence that it was not worth much to the player. */
  const seeRejection = (g, w, d) => reweigh(g, w, H => .12 + .88 / (1 + Math.exp(((hypValue(g, H, d) - H.bat) / g.sc.batMe - .22) * 9)));
  const hearPriority = (g, w, i, cred) => reweigh(g, w, H => 1 - cred + cred * (H.s[i] > 1 ? 2.4 : H.s[i] === 1 ? .6 : .1));
  const hearWalkaway = (g, w, level, cred) => reweigh(g, w, (H, h) => { const z = (BGRID[h % 5] - level) / .9; return 1 - cred + cred * 2.2 * Math.exp(-.5 * z * z); });

  /* ---------- opponent decision rules ---------- */
  function startState(g) {
    return { r: 1, status: 'open', standing: null, mine: [], theirs: [], A: g.opp.A0 || 0, w: g.hyp.prior, cred: 1,
      stalls: 0, finalAt: -1, finalOffer: -1, claim: null, shared: false, soft: 0, deal: -1, dealRound: 0, note: null, warned: false, held: false, bluffed: false, frozen: false };
  }

  const timeCurve = (o, r, R) => o.A1 + (o.A0 - o.A1) * (1 - Math.pow((r - 1) / (R - 1), 1 / o.beta));
  const fair = (o, theirs, mine) => theirs - o.alpha * Math.max(mine - theirs, 0) - o.betaF * Math.max(theirs - mine, 0);

  /* What the opponent wants this round: the least it accepts, and the deal it would counter with. */
  function plan(g, s) {
    const o = g.opp, mh = estimate(g, s.w), last = s.theirs.length ? s.theirs[s.theirs.length - 1] : -1;
    if (o.mode === 'time' || o.mode === 'mirror') {
      let A = o.mode === 'time' ? timeCurve(o, s.r, g.R) : s.A;
      A = Math.max(o.A1 * .85, A + s.soft);
      let want = A * g.top;
      if (last >= 0) want = Math.min(want, g.op[last]);           // never takes an offer back
      if (last >= 0 && (s.frozen || (o.bluff && o.bluff.includes(s.r)))) return { want, offer: last, mh };
      return { want, offer: o.roll ? bestFor(g, mh, want) : nearest(g, last, want), mh };
    }
    if (o.mode === 'read') {
      // Leave the player only what it thinks the player will settle for.
      const phi = o.phi0 + (o.phi1 - o.phi0) * (s.r - 1) / (g.R - 1);
      let J = 0; for (let d = 0; d < g.N; d++) if (g.op[d] > 0 && mh[d] > 0 && g.op[d] + mh[d] > J) J = g.op[d] + mh[d];
      let best = -1, bv = -Infinity;
      for (let d = 0; d < g.N; d++) if (mh[d] >= phi * J && g.op[d] > bv) { bv = g.op[d]; best = d; }
      if (best < 0 || bv < .08 * g.top) { best = bestFor(g, mh, .08 * g.top); bv = g.op[best]; }
      if (last >= 0 && bv > g.op[last]) { best = last; bv = g.op[last]; }
      return { want: bv * .97, offer: best, mh };
    }
    if (o.mode === 'fair') {
      const share = .6 - .1 * Math.min(1, (s.r - 1) / 4); let best = -1, bv = -Infinity, peak = -Infinity;
      for (let d = 0; d < g.N; d++) {
        if (g.op[d] <= 0 || mh[d] <= 0) continue;
        const f = fair(o, g.op[d], mh[d]); if (f > peak) peak = f;
        if (g.op[d] / (g.op[d] + mh[d]) >= share && f > bv) { bv = f; best = d; }
      }
      if (best < 0) best = bestFor(g, mh, .3 * g.top);
      if (last >= 0 && g.op[best] > g.op[last]) best = last;
      const A = o.A0 + (o.A1 - o.A0) * (s.r - 1) / (g.R - 1) + s.soft;
      return { fairMin: A * Math.max(peak, 0), want: 0, offer: best, mh };
    }
    // Rubinstein: each proposer offers the other just enough to stop them waiting a round.
    let best = rubinstein(g, mh);
    if (last >= 0 && g.op[best] > g.op[last]) best = last;
    return { want: g.delta * g.op[best], offer: best, mh };
  }

  function bestFor(g, mh, want) {
    let best = -1, bv = -Infinity, hi = 0;
    for (let d = 0; d < g.N; d++) { if (g.op[d] >= want && mh[d] > bv) { bv = mh[d]; best = d; } if (g.op[d] > g.op[hi]) hi = d; }
    return best < 0 ? hi : best;
  }
  /* A plain haggler keeps every other term where it was and moves the price if it can. */
  function nearest(g, last, want) {
    let best = -1, bv = Infinity;
    for (let d = 0; d < g.N; d++) {
      if (g.op[d] < want || g.op[d] > want + g.top * .06) continue;
      let c = (g.op[d] - want) / g.top * .5;
      for (let i = 0; i < g.nI; i++) {
        if (g.sc.issues[i].price) continue;
        const k = g.opt[i][d];
        c += last >= 0 ? Math.abs(k - g.opt[i][last]) / (g.sc.issues[i].labels.length - 1) : 1 - g.opVal[i][k] / maxOf(g.opVal[i]);
      }
      if (c < bv) { bv = c; best = d; }
    }
    return best < 0 ? bestFor(g, estimate(g, g.hyp.prior), want) : best;
  }
  /* Solves F(x) = d * F(d * x) on the estimated frontier, where x is the opponent's gain when it proposes,
     F(x) is what that leaves the player, and d is 1 minus the 4% cost of a round. The frontier is
     smoothed to its concave outline first: the theory assumes one, and it makes the answer unique. */
  function rubinstein(g, mh) {
    const B = 240; let mx = 0; for (let d = 0; d < g.N; d++) if (mh[d] >= 0 && g.op[d] > mx) mx = g.op[d];
    if (!mx) return bestFor(g, mh, 0);
    const bin = new Int32Array(B + 1).fill(-1);
    for (let d = 0; d < g.N; d++) { if (g.op[d] < 0 || g.op[d] > mx || mh[d] < 0) continue; const k = Math.floor(g.op[d] / mx * B); if (bin[k] < 0 || mh[d] > mh[bin[k]]) bin[k] = d; }
    const pts = []; let hi = -1; for (let k = B; k >= 0; k--) if (bin[k] >= 0 && mh[bin[k]] > hi) { hi = mh[bin[k]]; pts.push(bin[k]); }
    pts.reverse();                                                  // their gain rising, the player's falling
    const hull = [];
    for (const d of pts) {
      while (hull.length > 1) { const a = hull[hull.length - 2], b = hull[hull.length - 1]; if ((g.op[b] - g.op[a]) * (mh[d] - mh[a]) - (mh[b] - mh[a]) * (g.op[d] - g.op[a]) >= 0) hull.pop(); else break; }
      hull.push(d);
    }
    const F = x => {
      if (x <= g.op[hull[0]]) return mh[hull[0]];
      for (let i = 1; i < hull.length; i++) { const a = g.op[hull[i - 1]], b = g.op[hull[i]]; if (x <= b) return mh[hull[i - 1]] + (mh[hull[i]] - mh[hull[i - 1]]) * (x - a) / (b - a || 1); }
      return 0;
    };
    let lo = 0, up = mx; for (let it = 0; it < 40; it++) { const x = (lo + up) / 2; if (F(x) > g.delta * F(g.delta * x)) lo = x; else up = x; }
    return pts.reduce((b, d) => Math.abs(g.op[d] - lo) < Math.abs(g.op[b] - lo) ? d : b, pts[0]);
  }

  /* ---------- one full exchange ----------
     moves: {t:'offer', d, say?}  {t:'pass'}  {t:'accept'}  {t:'walk'} */
  function step(g, s0, mv) {
    const s = Object.assign({}, s0, { note: null, warned: false, held: false, bluffed: false, frozen: false });
    const o = g.opp, close = (d, r) => { s.status = 'deal'; s.deal = d; s.dealRound = r; return s; };
    if (s.status !== 'open') throw new Error('match is over');
    if (mv.t === 'accept') { if (!s.standing) throw new Error('nothing to accept'); return close(s.standing.d, s.standing.r); }
    if (mv.t === 'walk') { s.status = 'walked'; return s; }
    if (s.r > g.R) throw new Error('no rounds left');
    if (mv.t === 'pass') { if (s.r > 1) throw new Error('only the first round can be passed'); return counter(g, s, plan(g, s).offer); }

    const d = mv.d, val = g.op[d], prev = s.mine.length ? maxOf(s.mine.map(x => g.op[x])) : null;
    s.mine = s.mine.concat(d);
    if (s.standing) s.w = seeRejection(g, s.w, s.standing.d);
    s.w = seeOffer(g, s.w, d, s.r);
    // A “final offer” or a claimed walk-away that the player then undercuts costs credibility.
    if (s.finalAt >= 0 && val > g.op[s.finalOffer] + .02 * g.top) { s.cred *= .4; s.finalAt = -1; s.note = 'caughtFinal'; }
    if (s.claim !== null) {
      const m = means(g, s.w); let v = 0; for (let i = 0; i < g.nI; i++) v += m.s[i] * g.sc.issues[i].me[g.opt[i][d]];
      if (v < s.claim - .1 * g.joint) { s.cred *= .4; s.claim = null; s.note = 'caughtClaim'; if (o.mode === 'fair') s.soft += .06; }
    }
    if (mv.say) hear(g, s, mv.say, d);
    if (prev !== null) {
      // Movement only counts once the offers are in a range it takes seriously.
      const serious = -.1 * g.top, c = (Math.max(val, serious) - Math.max(prev, serious)) / g.top;
      if (o.mode === 'mirror') { s.A = Math.max(o.A1, Math.min(o.A0, s.A - c)); s.frozen = c < .005 && !(mv.say && mv.say.t === 'priority') && s.r < g.R - 1; }
      s.stalls = (val - prev) / g.top < .02 ? s.stalls + 1 : 0;
    }
    if (o.mode === 'mirror' && s.r >= g.R - 1) s.A = Math.max(o.A1, s.A - .05);
    const p = plan(g, s), bend = s.finalAt === s.r ? 1 - .22 * s.cred * o.cheap : 1; let ok;
    if (o.mode === 'fair') {
      const f = fair(o, val, p.mh[d]);
      if (prev === null && f < -.35 * g.top) { s.stalls++; s.soft += .03; s.note = 'insult'; }
      ok = f >= p.fairMin * bend;
    } else ok = val >= p.want * bend;
    if (val > 0 && (ok || val >= g.op[p.offer])) return close(d, s.r);
    if (s.r < g.R) {
      if (s.stalls >= o.patience) { s.status = 'left'; return s; }
      s.warned = s.stalls === o.patience - 1 && s.note !== 'insult';
    }
    return counter(g, s, p.offer);
  }

  function counter(g, s, d) {
    const last = s.theirs[s.theirs.length - 1];
    s.held = d === last; s.bluffed = !!(g.opp.bluff && g.opp.bluff.includes(s.r) && last !== undefined);
    s.theirs = s.theirs.concat(d); s.standing = { d, r: s.r }; s.r++;
    return s;
  }

  /* Statements the player can attach to an offer. */
  function hear(g, s, say, d) {
    const o = g.opp;
    if (say.t === 'final') { s.finalAt = s.r; s.finalOffer = d; }
    if (say.t === 'priority') { s.w = hearPriority(g, s.w, say.i, .85 * s.cred); s.shared = true; if (o.exploit) s.soft += .035; }
    if (say.t === 'alt') {
      const level = say.over ? 2 : (g.myBat - g.baseBatMe) / g.sc.jit;
      s.w = hearWalkaway(g, s.w, level, .8 * s.cred * Math.min(1, o.cheap + .3)); s.shared = true;
      if (o.mode === 'time' || o.mode === 'mirror') s.soft -= .03 * (level + .5) * s.cred * o.cheap;
      s.claim = means(g, s.w).bat + (say.over ? .1 * g.joint : 0);
    }
  }

  /* Questions, one per round. The reply depends on how honest this opponent is. */
  function ask(g, s, q) {
    const o = g.opp, order = g.sc.issues.map((x, i) => i).filter(i => !g.sc.issues[i].price).sort((a, b) => maxOf(g.opVal[b]) - maxOf(g.opVal[a]));
    const mode = o.honesty === 'trade' ? (s.shared ? 'honest' : 'withhold') : o.honesty, lie = mode === 'lie';
    if (mode === 'dodge' || mode === 'withhold') return { mode, q };
    if (q === 'most') return { mode, q, i: lie ? order[order.length - 1] : order[0] };
    if (q === 'least') return { mode, q, i: lie ? order[0] : order[order.length - 1] };
    const z = (g.opBat - g.baseBatOp) / g.sc.jit;
    return { mode, q, level: lie ? 'strong' : z > .35 ? 'strong' : z < -.35 ? 'weak' : 'fair' };
  }

  const decay = (g, x, r) => x > 0 ? x * Math.pow(g.delta, r - 1) : x;
  const payoff = (g, s) => s.status === 'deal' ? decay(g, g.my[s.deal], s.dealRound) : 0;
  const theirPayoff = (g, s) => s.status === 'deal' ? decay(g, g.op[s.deal], s.dealRound) : 0;

  Object.assign(G, { ROUNDS, DELTA, rng, newGame, startState, step, plan, ask, encode, decode, estimate, means, fair, payoff, theirPayoff, decay });
})(globalThis.NG = globalThis.NG || {});
