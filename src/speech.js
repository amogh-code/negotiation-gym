/* Everything the opponent says and everything the scorecard explains, built from fixed lines and the facts of the match. */
(function (G) {
  const T = {
    rent: l => 'rent at ' + l, deposit: l => l + ' of deposit', lock: (l, k) => k ? (k === 3 ? 'an ' : 'a ') + l.replace(' months', '-month') + ' lock-in' : 'no lock-in',
    repairs: (l, k) => ['repairs on me', 'repairs split evenly', 'repairs on you'][k], movein: l => 'move-in ' + l.toLowerCase(),
    fee: l => 'a fee of ' + l, deadline: l => 'delivery in ' + l, revisions: (l, k) => ['one revision round', 'two revision rounds', 'three revision rounds', 'unlimited revisions'][k],
    upfront: (l, k) => k < 3 ? l + ' upfront' : 'nothing upfront', credit: (l, k) => ['public credit at launch', 'public credit after 6 months', 'no public credit'][k],
    salary: l => 'a salary of ' + l, bonus: (l, k) => k < 4 ? 'a ' + l + ' joining bonus' : 'no joining bonus',
    remote: (l, k) => k < 4 ? l[0] + (l[0] === '1' ? ' day' : ' days') + ' a week from home' : 'no days from home', start: l => 'a start ' + l.toLowerCase(), team: l => 'the ' + l.toLowerCase() + ' team',
    equity: l => l + ' equity', board: (l, k) => ['no board seat', 'a board observer', 'one board seat', 'two board seats'][k],
    liq: (l, k) => ['a simple 1x preference', 'a 1x participating preference', 'a 2x participating preference'][k],
    vest: (l, k) => ['your shares fully vested', '2-year vesting', '4-year vesting'][k], close: l => 'closing ' + l.toLowerCase(), price: l => l
  };
  const term = (g, i, k) => { const is = g.sc.issues[i]; return T[is.id](is.labels[k], k); };
  /* The same phrase from the narrator's side of the table. */
  const cardTerm = (g, i, k) => term(g, i, k).replace('repairs on me', 'repairs paid by the owner').replace('repairs on you', 'repairs paid by you');
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const cap = s => s[0].toUpperCase() + s.slice(1);

  const V = {
    pleaser: { open: ['I would love to make this work. Here is where I would start.', 'Good to meet you. This is my opening thought, and I am flexible.'],
      move: ['I want us both to be happy here.', 'All right, let me come closer.', 'I do not want to lose you over this.'], hold: ['I have given most of what I can.', 'I am nearly out of room, honestly.'],
      warn: ['I am trying, but I need you to move a little too.'], last: ['This is the last round and this is my best.'], yes: ['Yes. Done. Thank you.', 'That works for me. Deal.'], leave: ['I have tried everything. I am sorry, I am going to stop here.'],
      final: ['If that is truly final, let me see what I can do.'], cf: ['You said that was final. I am glad it was not.'], cc: ['That is lower than the walk-away you told me about.'] },
    mirror: { open: ['Here is my position. I will match whatever movement you show me.', 'I will start here. Move and I will move.'],
      move: ['You moved, so I moved.', 'Fair. Here is the same back.', 'I am returning what you gave me.'], hold: ['You held, so I am holding.', 'Nothing new from you, nothing new from me.'],
      warn: ['We are both standing still. One more round of this and I am done.'], last: ['Last round. This is where our moves have brought us.'], yes: ['We met in the middle. Deal.', 'Agreed.'], leave: ['No movement, no deal. Goodbye.'],
      final: ['Final for you is final for me.'], cf: ['So it was not final. I will remember that.'], cc: ['You told me your floor was higher than this.'], far: ['That is still far outside anything I can discuss, so it does not count as movement.'] },
    wall: { open: ['These are my terms.', 'This is what I am looking for.'],
      move: ['A small adjustment. Do not expect many of these.', 'That is as much as you get today.', 'Slightly better. That is all.'], hold: ['My terms have not changed.', 'I heard you. The answer is the same.'],
      warn: ['If you have nothing new to offer, I will leave.'], last: ['Last round. Now I will give you my real number.'], yes: ['Fine. Signed.', 'Acceptable.'], leave: ['You are wasting my time. We are finished.'],
      final: ['Everyone says final.'], cf: ['I thought so.'], cc: ['Your walk-away seems to walk.'], prio: ['Good to know. That will cost you.'] },
    judge: { open: ['I think this is close to fair for both of us.', 'I want a split we could both defend in public.'],
      move: ['This is more balanced.', 'Looking at both sides, this is closer to even.', 'I have adjusted to keep it fair.'], hold: ['By my estimate this is already fair.', 'By my count my last offer was even. If I have you wrong, tell me what you need.'],
      warn: ['This is becoming one-sided. I will not continue like this.'], last: ['Last round. This is the fair deal. Please take it.'], yes: ['That is fair. Agreed.', 'I can defend that. Deal.'], leave: ['I would rather have nothing than agree to this.'],
      final: ['Final or not, it has to be fair.'], cf: ['You told me that was final. That was not straight with me.'], cc: ['You overstated your position. I do not like that.'], insult: ['That offer is an insult. Try again, seriously this time.'] },
    bluffer: { open: ['I have two other people calling me tonight. Here is my price.', 'You are lucky I am still free. This is the going rate.'],
      move: ['I should not be doing this, but fine.', 'My partner will kill me for this.', 'Just for you, just today.'], hold: ['The other party is happy with these terms.'],
      warn: ['I am about to call the other party.'], last: ['Last round. The other one is waiting outside.'], yes: ['You drive a hard bargain. Deal.', 'Done, before I change my mind.'], leave: ['I am leaving.'],
      final: ['Final? I invented final.'], cf: ['Ha. Final, was it?'], cc: ['We both know that floor was not real.'], prio: ['Oh, that one is very difficult for me too.'], bluff: ['That is my final offer. I am serious.', 'Final offer. I walk after this.'] },
    reader: { open: ['Let us see what you care about. I will start here.', 'I would like to learn how you think. This is my opening.'],
      move: ['I think this suits you better.', 'I have a clearer picture of you now.', 'Judging by your offers, this should be interesting.'], hold: ['Your offers tell me you can accept this.', 'I do not think you would really leave over this.'],
      warn: ['You are not telling me anything new. I will stop soon.'], last: ['Last round. I believe this clears your walk-away.'], yes: ['That is inside what I expected. Deal.', 'Agreed.'], leave: ['I have learned enough. There is no deal here.'],
      final: ['I give that some weight, though not much.'], cf: ['So “final” means less than I assumed. Noted.'], cc: ['Your offer does not match the walk-away you described.'], prio: ['Thank you. That helps me build something better for you.'] },
    theorist: { open: ['I have done the calculation. This is roughly where we will end up.', 'Haggling costs us both 4% a round. This is my estimate of the outcome.'],
      move: ['Your last move changed my estimate slightly.', 'I have updated the calculation.', 'New information, new answer.'], hold: ['The calculation has not changed.', 'Waiting does not help either of us.'],
      warn: ['If you will not move, the rational choice is to stop.'], last: ['Last round. After this we both get nothing.'], yes: ['That is at least as good as waiting. Deal.', 'Accepted.'], leave: ['Continuing has no value. Goodbye.'],
      final: ['A label does not change the numbers.'], cf: ['As expected, that was not final.'], cc: ['That contradicts the walk-away you claimed.'], prio: ['Useful. I will include that.'] }
  };
  /* When the opponent is hidden, words give nothing away: only moves and tactics do. */
  V.neutral = { open: ['Here is where I would start.', 'This is my opening offer.'], move: ['Here is a new offer.', 'I have made a change.', 'I can improve on that.'], hold: ['My offer stands.', 'I am staying where I am.'],
    warn: ['If nothing changes, I will leave.'], last: ['This is the last round.'], yes: ['Agreed. We have a deal.'], leave: ['I am leaving. There is no deal.'], final: ['I heard you.'], cf: ['You told me the last one was final.'], cc: ['That is lower than the walk-away you described.'],
    insult: ['I do not consider that a serious offer.'], bluff: ['This is my final offer.'], far: ['That is still too far away to discuss.'] };
  const pick = (g, a, r) => a[(g.seed + r) % a.length];

  /* What the opponent says after an exchange. */
  G.reply = function (g, s, mv, n, hidden) {
    const v = hidden ? V.neutral : V[g.opp.id], r = s.r, out = [];
    if (n.status === 'deal') return mv.t === 'accept' ? pick(g, ['Good. We have a deal.', 'Then we are agreed.'], r) : pick(g, v.yes, r);
    if (n.status === 'left') return pick(g, v.leave, r);
    if (n.status === 'walked') return 'All right. Good luck with your other option.';
    if (n.note === 'insult' && v.insult) out.push(v.insult[0]);
    else if (n.note === 'caughtFinal') out.push(v.cf[0]);
    else if (n.note === 'caughtClaim') out.push(v.cc[0]);
    if (mv.say && !out.length) {
      if (mv.say.t === 'final') out.push(v.final[0]);
      if (mv.say.t === 'priority') out.push(v.prio ? v.prio[0] : 'Understood, ' + g.sc.issues[mv.say.i].name.toLowerCase() + ' matters to you.');
      if (mv.say.t === 'alt') out.push(hidden ? 'I heard you.' : g.opp.cheap > .4 ? 'I will take that into account.' : 'Everyone has another offer.');
    }
    const now = n.standing.d, was = s.standing ? s.standing.d : -1;
    if (was < 0) out.push(pick(g, v.open, r));
    else if (n.bluffed) out.push(pick(g, v.bluff, r));
    else if (r === g.R) out.push(v.last[0]);
    else if (n.warned) out.push(v.warn[0]);
    else if (n.held) out.push(g.opp.mode === 'mirror' && g.op[mv.d] < -.1 * g.top ? v.far[0] : pick(g, v.hold, r));
    else if (Math.abs(g.op[now] - g.op[was]) < .02 * g.top) out.push('Worth about the same to me, but this mix may suit you better.');
    else out.push(pick(g, v.move, r));
    if (was >= 0 && !n.held) {
      const give = [], want = [];
      for (let i = 0; i < g.nI; i++) { const a = g.opt[i][was], b = g.opt[i][now]; if (a !== b) (g.myVal[i][b] > g.myVal[i][a] ? give : want).push(term(g, i, b)); }
      if (give.length && want.length) out.push('I can do ' + list(give) + '. In return I want ' + list(want) + '.');
      else if (give.length) out.push('I can do ' + list(give) + '.');
      else if (want.length) out.push('I want ' + list(want) + '.');
    }
    return out.join(' ');
  };

  G.answer = function (g, a, hidden) {
    if (a.mode === 'dodge') return hidden ? 'I would rather see an offer.' : { wall: 'All of it matters. Make an offer.', theorist: 'You can infer that from my offers.' }[g.opp.id];
    if (a.mode === 'withhold') return 'You first. Tell me something true about what you need, then ask me again.';
    if (a.q === 'most') return cap(g.sc.issues[a.i].name.toLowerCase()) + '. That is the one I care about most, after the money.';
    if (a.q === 'least') return 'I could be relaxed about ' + g.sc.issues[a.i].name.toLowerCase() + '.';
    return { strong: 'I have a very good alternative, so I can walk.', fair: 'I have another option. It is all right, nothing special.', weak: 'Honestly, my other option is not great.' }[a.level];
  };

  const swap = (g, from, to) => { const a = []; for (let i = 0; i < g.nI; i++) { const x = g.opt[i][from], y = g.opt[i][to]; if (x !== y) a.push(cardTerm(g, i, y) + ' instead of ' + g.sc.issues[i].labels[x].toLowerCase().replace(/ l$/, ' L')); } return a; };
  const package_ = (g, d) => list(g.sc.issues.map((x, i) => cardTerm(g, i, g.opt[i][d])));

  /* One scorecard entry in plain words. */
  G.explain = function (g, ply, t, money) {
    const m = ply.mv, n = ply.n, L = t.line, what = [];
    const worth = d => g.my[d] >= 0 ? money(g.my[d]) + ' over your walk-away' : money(-g.my[d]) + ' under your walk-away';
    if (m.t === 'pass') what.push('You asked them to open.');
    if (m.t === 'walk') what.push('You walked away.');
    if (m.t === 'accept') what.push('You accepted their offer, ' + worth(n.deal) + '.');
    if (m.t === 'offer') what.push((ply.s.mine.length ? 'You offered a package ' : 'You opened with a package ') + worth(m.d) + (n.status === 'deal' ? ', and they signed.' : n.status === 'left' ? ', and they left the table.' : '.'));
    if (m.say) what.push(m.say.t === 'final' ? 'You called it final.' : m.say.t === 'priority' ? 'You said ' + g.sc.issues[m.say.i].name.toLowerCase() + ' mattered most.' : m.say.over ? 'You overstated your alternative.' : 'You told them your real walk-away.');
    let better = '';
    if (t.small) {
      const from = m.t === 'offer' ? m.d : m.t === 'accept' ? n.deal : -1;
      if (L.kind === 'sign') { const c = from >= 0 ? swap(g, from, L.d) : []; better = 'They would have signed this on the spot: ' + (c.length && c.length < 4 ? list(c) : package_(g, L.d)) + '.'; }
      else if (L.kind === 'wait') better = (from >= 0 && n.status === 'deal' ? 'Holding out paid more. By round ' + L.q + ' they would have signed ' : 'The best line from here ran to round ' + L.q + ', where they sign ') + package_(g, L.d) + '.';
      else if (L.kind === 'waitTake') better = 'The best line from here ran to round ' + L.q + ', where they offer ' + package_(g, L.d) + '.';
      else if (L.kind === 'accept') better = 'The offer already on the table was the best you could still get. Taking it was the move.';
      else if (L.kind === 'walk') better = 'Your fallback was worth more than anything left here.';
      const add = { time: L.kind.startsWith('wait') ? '' : 'This round changed little, so what you lost is mostly the 4% it cost.', talk: 'What you said did more harm than the offer itself.', pushed: 'They had run out of patience with offers that did not move.', gave: 'The step was bigger than it had to be.', stalled: 'They needed to see some movement.', walked: 'There was still a gain to be had.' }[t.why];
      if (add) better += ' ' + add;
    } else better = t.why === 'settled' || n.status === 'deal' ? 'Nothing better was left to find.' : 'No real cost.';
    return { what: what.join(' '), better };
  };
  Object.assign(G, { term, cardTerm, list, cap, package_ });
})(globalThis.NG = globalThis.NG || {});
