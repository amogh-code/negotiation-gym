/* The course: eight ideas, each with something to play with and a match that tests it.
   The examples in lessons 2, 3 and 5 are not drawings. They run the same engine as the matches. */
(function (G) {
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');

  /* A buyer who follows a fixed plan in the motorbike deal. `steps(i)` is how much it adds after offer i. */
  G.plannedBuyer = function (opp, seed, start, steps) {
    const g = G.newGame('bike', opp, seed), limit = 120000 - g.myBat, at = d => 70000 + 1000 * g.opt[0][d], you = [], them = [];
    let s = G.startState(g), p = start, i = 0;
    while (s.status === 'open') {
      const ask = s.standing ? at(s.standing.d) : Infinity;
      if (s.r > g.R || ask <= Math.min(p, limit)) { s = G.step(g, s, { t: ask <= limit ? 'accept' : 'walk' }); break; }
      const pay = Math.min(p, limit); s = G.step(g, s, { t: 'offer', d: Math.round((pay - 70000) / 1000) });
      you.push(pay); if (s.status === 'open') them.push(at(s.standing.d));
      p += steps(i++);
    }
    return { you, them, status: s.status, price: s.status === 'deal' ? at(s.deal) : null, round: s.dealRound, gain: G.payoff(g, s), limit };
  };

  /* Ultimatum game: ten responders in the proportions Fehr and Schmidt estimated. Each has a least share it accepts, a / (1 + 2a). */
  G.RESPONDERS = [0, 0, 0, .5, .5, .5, 1, 1, 1, 4].map(a => a / (1 + 2 * a));
  G.ultimatum = share => { const yes = G.RESPONDERS.map(t => share >= t - 1e-9); return { yes, rate: yes.filter(Boolean).length / 10, keep: (1 - share) * yes.filter(Boolean).length / 10 }; };
  /* Rubinstein's split for the side that proposes first, given what each side loses by waiting a round. */
  G.firstShare = (mine, theirs) => (1 - (1 - theirs)) / (1 - (1 - mine) * (1 - theirs));
  G.trueFinal = (atLimit, bluff) => atLimit / (atLimit + (1 - atLimit) * bluff);

  /* ---------- small drawing helpers ---------- */
  const range = (id, label, min, max, step, val) => `<div class="ctl"><label for="${id}">${label}</label><output for="${id}"></output><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
  const radios = (name, label, opts, on) => `<fieldset class="seg"><legend>${label}</legend>${opts.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${v === on ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>`;
  const bar = (cls, w, text) => `<div class="hb"><i class="${cls}" style="width:${Math.max(0, Math.min(100, w)).toFixed(1)}%"></i><span>${text}</span></div>`;
  /* Prices by round: your offers in blue, theirs in red, the signed price as a yellow diamond. */
  function chart(run) {
    const W = window.innerWidth < 560 ? 330 : 560, H = 270, L = 52, R = W < 400 ? 52 : 74, T = 14, B = 32, lo = 68000, hi = 112000, x = r => L + (r - 1) / 7 * (W - L - R), y = p => T + (hi - p) / (hi - lo) * (H - T - B);
    const line = (a, c) => a.length ? `<path d="M${a.map((p, i) => x(i + 1).toFixed(1) + ' ' + y(p).toFixed(1)).join('L')}" fill="none" stroke="${c}" stroke-width="2.5"/>` + a.map((p, i) => c[1] === '1' ? `<rect x="${x(i + 1) - 4.5}" y="${y(p) - 4.5}" width="9" height="9" fill="${c}"/>` : `<circle cx="${x(i + 1)}" cy="${y(p)}" r="5" fill="${c}"/>`).join('') : '';
    let g = ''; for (let p = 70000; p <= 110000; p += 10000) g += `<line x1="${L}" x2="${W - R}" y1="${y(p)}" y2="${y(p)}" stroke="#C9D1D9"/><text x="${L - 8}" y="${y(p) + 4}" text-anchor="end">₹${p / 1000}k</text>`;
    for (let r = 1; r <= 8; r++) g += `<text x="${x(r)}" y="${H - 10}" text-anchor="middle">${r}</text>`;
    const deal = run.price ? `<rect x="-7" y="-7" width="14" height="14" fill="#F2B705" stroke="#0F1720" stroke-width="2.5" transform="translate(${x(run.round)} ${y(run.price)}) rotate(45)"/><text x="${x(run.round) + 14}" y="${y(run.price) + 5}" font-weight="700">₹${run.price / 1000}k</text>` : '';
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Price offered by each side in every round">${g}${line(run.you, '#1540BF')}${line(run.them, '#C4202B')}${deal}</svg><p class="mute cap">Price by round. Blue squares are your offers, red dots are theirs.</p>`;
  }
  const wire = (el, f) => { el.addEventListener('input', f); f(); };
  const val = (el, id) => +el.querySelector('#' + id).value, out = (el, id, t) => { el.querySelector(`output[for=${id}]`).textContent = t; };

  /* The opponents in the guessing game, and the uneven offers they react to. */
  G.QUIZ = { ids: ['pleaser', 'mirror', 'wall', 'bluffer', 'theorist'], start: 78000, steps: [0, 5000, 0, 0, 5000, 0, 0, 0] };

  const PATTERNS = { big: ['Big steps first', [8, 5, 3, 2, 1, 1, 0]], even: ['Even steps', [3, 3, 3, 3, 3, 3, 2]], small: ['Small steps', [1, 1, 1, 1, 1, 1, 1]], stall: ['Hold, then rush', [0, 1, 1, 2, 3, 5, 8]] };

  G.LESSONS = [
    { id: 'walkaway', title: 'Know your walk-away',
      idea: ['Before you argue about a price, work out what you will do if there is no deal. That fallback sets your limit. Any deal better than it is worth signing, and any deal worse than it is not, however long you have been talking.',
        'The other side has a limit too. If the two limits overlap, there is a range of prices that leaves both of you better off. Bargaining is about where in that range you land.'],
      toy(el) {
        el.innerHTML = '<h2>One bike, two limits</h2><p>You would pay up to ₹1,02,000. The seller would take ₹84,000 or more. Move the price.</p>' + range('p1', 'Price', 70000, 120000, 1000, 112000) + '<div class="zone"><i></i><b style="left:28%">Their limit</b><b style="left:64%">Your limit</b></div><div id="r1"></div><p class="say1" aria-live="polite"></p>';
        wire(el, () => { const p = val(el, 'p1'), a = 102000 - p, b = p - 84000; out(el, 'p1', inr(p)); el.querySelector('#r1').innerHTML = bar('b', a / 360, a >= 0 ? 'You gain ' + inr(a) : 'You lose ' + inr(-a)) + bar('t', b / 360, b >= 0 ? 'They gain ' + inr(b) : 'They lose ' + inr(-b));
          el.querySelector('.say1').textContent = a < 0 ? 'You should walk. Your fallback is better than this.' : b < 0 ? 'They would walk. You cannot buy it at this price.' : 'Both of you would sign. Together you gain ₹18,000, whatever the price. The price only decides who gets it.'; });
      },
      so: 'In a real match you only know your own limit. Finding theirs is the skill.',
      match: { sc: 'bike', opp: 'pleaser' }, goal: 'sign any deal above your walk-away', pass: M => M.a.end.status === 'deal' && M.a.got > 0,
      src: 'Fisher and Ury, Getting to Yes (1981), who named the idea BATNA.' },

    { id: 'open', title: 'Open well, not wildly',
      idea: ['The first number pulls the rest of the conversation toward it. In experiments, whoever made the first offer ended with a better price, and the first number was a strong guide to the last one.',
        'There is a limit to this. If your opening is so far out that the other side does not treat it as real, your next few moves do not count as movement, and you have spent your rounds on nothing.'],
      toy(el) {
        const runs = []; for (let p = 70000; p <= 100000; p += 2000) runs.push(G.plannedBuyer('mirror', 3, p, () => 2000)); const mx = Math.max(...runs.map(r => r.gain));
        el.innerHTML = '<h2>Same buyer, sixteen openings</h2><p>This buyer adds ₹2,000 every round against The Mirror. Only the opening changes. Find the opening that pays best.</p>' + range('p2', 'Your opening', 0, 15, 1, 11) + '<div id="c2"></div><h3>What you gain from each opening</h3><div class="cols"></div><p class="say1" aria-live="polite"></p>';
        wire(el, () => { const k = val(el, 'p2'), r = runs[k], best = r.gain > mx - 1; out(el, 'p2', inr(r.you[0])); el.querySelector('#c2').innerHTML = chart(r); el.querySelector('.cols').innerHTML = runs.map((q, i) => `<i class="${i === k ? 'on' : ''}" style="height:${(q.gain / mx * 100).toFixed(0)}%" title="${inr(q.you[0])}: ${inr(q.gain)}"></i>`).join('');
          el.querySelector('.say1').textContent = `Open at ${inr(r.you[0])} and you pay ${inr(r.price)} in round ${r.round}, a gain of ${inr(Math.round(r.gain / 100) * 100)} after the cost of time. ` + (best ? 'That is the best of the sixteen.' : k < 4 ? 'Too low. The Mirror did not treat your early moves as movement.' : k > 7 ? 'You gave away ground before you started.' : 'Close to the best.'); });
      },
      so: 'Open at the edge of what you can defend. Then make moves they notice.',
      match: { sc: 'bike', opp: 'mirror' }, goal: 'keep at least 60% of what is reachable', pass: M => M.a.capture >= .6,
      src: 'Galinsky and Mussweiler, First offers as anchors (2001).' },

    { id: 'steps', title: 'Let your steps speak',
      idea: ['People read your concessions. A big early step says there is plenty more where that came from. Small steps say you are near your limit, even if you are not.',
        'But moving slowly is not the same as standing still. Some people leave if nothing changes. The right pace depends on who is across the table.'],
      toy(el) {
        el.innerHTML = '<h2>Four ways to give ground</h2><p>The buyer opens at ₹78,000 every time. Change how it moves and who it faces.</p>' + radios('pt', 'Your steps', Object.keys(PATTERNS).map(k => [k, PATTERNS[k][0]]), 'big') + radios('po', 'Opponent', [['reader', 'The Reader'], ['mirror', 'The Mirror'], ['judge', 'The Judge']], 'reader') + '<div id="c3"></div><p class="say1" aria-live="polite"></p>';
        wire(el, () => { const k = el.querySelector('[name=pt]:checked').value, o = el.querySelector('[name=po]:checked').value, f = q => G.plannedBuyer(o, 2, 78000, i => 1000 * (PATTERNS[q][1][i] || 0)), r = f(k), all = Object.keys(PATTERNS).map(q => [q, f(q).gain]).sort((a, b) => b[1] - a[1]);
          el.querySelector('#c3').innerHTML = chart(r); el.querySelector('.say1').textContent = (r.price ? `You pay ${inr(r.price)} in round ${r.round} and gain ${inr(Math.round(r.gain / 100) * 100)} after the cost of time. ` : 'They left the table, so you gain nothing. ') + (all[0][0] === k ? 'This is the best of the four against this opponent.' : `“${PATTERNS[all[0][0]][0]}” does better against this opponent.`); });
      },
      so: 'Against someone who studies you, move in small steps. Against someone who returns what you give, give enough to be returned. Never go silent on someone who is losing patience.',
      match: { sc: 'freelance', opp: 'reader' }, goal: 'keep at least half of what is reachable', pass: M => M.a.capture >= .5,
      src: 'Hindriks and Tykhonov (2008) and Faratin and others (1998), whose models play the opponents here.' },

    { id: 'trade', title: 'Trade, do not split',
      idea: ['Most people assume that whatever the other side wins, they lose. With one issue that is true. With several, it rarely is, because the two of you care about different things by different amounts.',
        'Meeting in the middle on every term feels fair and wastes money. It is better to give each term to whoever values it more, then use the price to balance things out.'],
      toy(el) {
        const V = { lock: [12000, 60000], fix: [70000, 20000] }, seg = [['1', 'Your way'], ['.5', 'Split'], ['0', 'Their way']];
        el.innerHTML = '<h2>A flat, two terms</h2><p>A short lock-in is worth ₹12,000 to you, and a long one ₹60,000 to the owner. Having repairs paid for is worth ₹70,000 to you and ₹20,000 to them.</p>' + radios('t1', 'Lock-in period', seg, '.5') + radios('t2', 'Repairs', seg, '.5') + '<div id="r4"></div><p class="say1" aria-live="polite"></p>';
        wire(el, () => { const a = +el.querySelector('[name=t1]:checked').value, b = +el.querySelector('[name=t2]:checked').value, y = a * V.lock[0] + b * V.fix[0], t = (1 - a) * V.lock[1] + (1 - b) * V.fix[1];
          el.querySelector('#r4').innerHTML = bar('b', y / 1300, 'You ' + inr(y)) + bar('t', t / 1300, 'Them ' + inr(t)) + bar('k', (y + t) / 1300, 'Together ' + inr(y + t));
          el.querySelector('.say1').textContent = a === .5 && b === .5 ? 'You split both terms evenly. Now give one away and keep the other.' : y + t === 130000 ? 'You are both better off than if you had split. That is ₹49,000 made out of nothing but a trade.' : a === 1 && b === 0 ? 'You each won the term that matters least to you. Together you have far less than if you had split.' : y + t < 81000 ? 'Worse than splitting. One of these terms went to the side that values it less.' : 'Better. One of these terms can still move to the side that values it more.'; });
      },
      so: 'You cannot see their values in a match, so look for what they refuse to move on, ask, and offer packages instead of single terms.',
      match: { sc: 'flat', opp: 'mirror' }, goal: 'sign a deal that leaves almost no trade unmade', pass: M => M.a.end.status === 'deal' && M.a.got > 0 && (!M.a.trade || M.a.trade.gain <= .1 * M.g.joint),
      src: 'Thompson and Hastie, Social perception in negotiation (1990), on the fixed-pie mistake.' },

    { id: 'read', title: 'Read moves, not manners',
      idea: ['How someone concedes tells you how they will keep conceding. Some drop early and then run dry. Some hold until the deadline. Some only move when you do.',
        'Once you know the pattern, you know whether to wait, to move or to sign.'],
      toy(el) {
        const q = G.QUIZ, order = q.ids.slice(); let n = 0, right = 0; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
        const name = id => G.OPPONENTS.find(o => o.id === id).name;
        const draw = () => {
          if (n >= order.length) { el.innerHTML = `<h2>You named ${right} of ${order.length}</h2><p>${right === order.length ? 'You can read all five. Now do it live.' : 'The next round is live, with a hidden opponent. The descriptions below will help.'}</p><ul class="who">${q.ids.map(id => `<li><b>${name(id)}</b> ${G.OPPONENTS.find(o => o.id === id).how}</li>`).join('')}</ul><button class="btn" type="button" id="q0">Play it again</button>`; el.querySelector('#q0').addEventListener('click', () => G.LESSONS[4].toy(el)); return; }
          const id = order[n], r = G.plannedBuyer(id, 2, q.start, i => q.steps[i]);
          el.innerHTML = `<h2>Who is this? (${n + 1} of ${order.length})</h2><p>Your offers are in blue. Name the opponent from the red line.</p>${chart({ you: r.you, them: r.them })}<div class="guess">${q.ids.map(o => `<button class="btn" type="button" data-o="${o}">${name(o)}</button>`).join('')}</div><p class="say1" aria-live="polite"></p>`;
          el.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => { const ok = b.dataset.o === id; if (ok) right++; el.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (x.dataset.o === id) x.classList.add('solid'); });
            el.querySelector('.say1').innerHTML = `${ok ? 'Yes.' : 'No, this is ' + name(id) + '.'} ${{ pleaser: 'It gives up most of its ground at the start, then slows down.', mirror: 'It holds while you hold and moves after you move.', wall: 'It stays flat, then falls as the deadline gets close.', bluffer: 'Its price falls steadily, apart from the two rounds where it claims to be final.', theorist: 'It starts near the end point and hardly moves.' }[id]} <button class="txt" type="button" id="qn">Next one</button>`; const nx = el.querySelector('#qn'); nx.focus(); nx.addEventListener('click', () => { n++; draw(); }); }));
        };
        draw();
      },
      so: 'In the match, their words are the same whoever they are. Watch the red markers.',
      match: { sc: 'job', opp: 'blind' }, goal: 'name your opponent correctly after the match', pass: M => M.guess === M.g.opp.id, needsGuess: true,
      src: 'Faratin, Sierra and Jennings (1998), for the shapes of the concession curves.' },

    { id: 'talk', title: 'Price what they say',
      idea: ['“Final offer” costs nothing to say. If a person who is bluffing and a person who is not would both say it, hearing it tells you little.',
        'What it is worth depends on how often people bluff. You can put a number on that with Bayes’ rule, and the number is often lower than it feels.'],
      toy(el) {
        el.innerHTML = '<h2>A hundred sellers</h2><p>Some are truly at their limit, and all of those say “final offer”. The others say it only when they bluff.</p>' + range('p6', 'Truly at their limit', 5, 60, 5, 20) + range('q6', 'Others who bluff', 0, 100, 5, 60) + '<div class="hun"></div><div class="key"><span><i style="background:var(--red)"></i>Says it, true</span><span><i class="st"></i>Says it, bluffing</span><span><i style="background:var(--line)"></i>Says nothing</span></div><p class="say1" aria-live="polite"></p>';
        wire(el, () => { const a = val(el, 'p6'), q = val(el, 'q6'), bl = Math.round((100 - a) * q / 100), p = G.trueFinal(a / 100, q / 100); out(el, 'p6', a + ' of 100'); out(el, 'q6', q + '%');
          el.querySelector('.hun').innerHTML = Array.from({ length: 100 }, (_, i) => `<i class="${i < a ? 't' : i < a + bl ? 'st' : ''}"></i>`).join(''); el.querySelector('.say1').textContent = q === 0 ? 'Nobody bluffs, so “final offer” is always true.' : `${a + bl} of them say “final offer”. It is true for ${a}, so when you hear it, the chance that it is real is ${Math.round(p * 100)}%.`; });
      },
      so: 'Test it cheaply. Make one more small offer. If they were truly finished, you will find out, and if not, their price will move.',
      match: { sc: 'freelance', opp: 'bluffer' }, goal: 'keep at least 55% of what is reachable', pass: M => M.a.capture >= .55,
      src: 'Crawford and Sobel, Strategic information transmission (1982).' },

    { id: 'fair', title: 'Fairness has a price',
      idea: ['In the ultimatum game, one person splits a sum of money and the other says yes or no. If they say no, both get nothing. Pure self-interest says to accept any amount above zero. Real people turn down insulting offers all the time.',
        'So a greedy offer is a gamble. You keep more if they accept, and nothing if they are insulted.'],
      toy(el) {
        el.innerHTML = '<h2>Split ₹1,000</h2><p>Ten people will answer you. They differ in how much they mind being treated unfairly, in the proportions Fehr and Schmidt worked out from experiments. What should a selfish person offer?</p>' + range('p7', 'You offer them', 0, 500, 10, 100) + '<div class="ten"></div><div id="r7"></div><p class="say1" aria-live="polite"></p>';
        let best = 0; for (let x = 0; x <= 500; x += 10) best = Math.max(best, G.ultimatum(x / 1000).keep);
        wire(el, () => { const x = val(el, 'p7'), u = G.ultimatum(x / 1000), n = Math.round(u.rate * 10); out(el, 'p7', inr(x)); el.querySelector('.ten').innerHTML = u.yes.map(y => `<i class="${y ? 'y' : ''}">${y ? 'Yes' : 'No'}</i>`).join('');
          el.querySelector('#r7').innerHTML = bar('b', u.keep * 100, 'You keep ' + inr(u.keep * 1000) + ' on average'); el.querySelector('.say1').textContent = `${n} of 10 accept. ` + (u.keep >= best - 1e-9 ? 'This is the most a selfish person can expect. Being purely selfish still means giving away about a third.' : u.rate === 1 ? 'Everyone accepts. You pay a little extra for certainty.' : 'You can do better.'); });
      },
      so: 'Give people a reason the split is reasonable. If your alternative is strong, say so, because it changes what counts as fair.',
      match: { sc: 'job', opp: 'judge' }, goal: 'sign a deal that keeps at least 55% of what is reachable', pass: M => M.a.end.status === 'deal' && M.a.capture >= .55,
      src: 'Güth, Schmittberger and Schwarze (1982) for the game. Fehr and Schmidt (1999) for the ten people.' },

    { id: 'time', title: 'Whoever can wait, wins',
      idea: ['Suppose two people take turns proposing how to split a sum, and every round of delay shrinks it. Ariel Rubinstein showed that if both think it through, they agree at once, and the split depends only on how much each of them loses by waiting.',
        'Your offer has to give them only what they would get by refusing and waiting one more round. If waiting hurts them more than you, that is not much.'],
      toy(el) {
        el.innerHTML = '<h2>The price of impatience</h2><p>Set what each side loses for every round of delay. You propose first.</p>' + range('p8', 'You lose per round', 1, 40, 1, 10) + range('q8', 'They lose per round', 1, 40, 1, 10) + '<div class="split"><i></i><b></b></div><p class="say1" aria-live="polite"></p>';
        wire(el, () => { const a = val(el, 'p8') / 100, b = val(el, 'q8') / 100, s = G.firstShare(a, b); out(el, 'p8', Math.round(a * 100) + '%'); out(el, 'q8', Math.round(b * 100) + '%'); const i = el.querySelector('.split i'), j = el.querySelector('.split b'); i.style.width = s * 100 + '%'; i.textContent = 'You ' + Math.round(s * 100) + '%'; j.textContent = 'Them ' + (100 - Math.round(s * 100)) + '%';
          el.querySelector('.say1').textContent = a === b ? (a < .06 ? 'Both of you are patient, so it is close to an even split.' : 'You are equally patient, and you still get a little more, because you propose first.') : a < b ? 'You can wait more cheaply, so you get the larger share.' : 'Waiting hurts you more, and they know it.'; });
      },
      so: 'In the gym both sides lose 4% a round, so the calculated split is close to even. Against someone who has done this sum, haggling only burns money. Sign early.',
      match: { sc: 'seed', opp: 'theorist' }, goal: 'sign by round 3 and keep at least 60% of what is reachable', pass: M => M.a.end.status === 'deal' && M.a.end.dealRound <= 3 && M.a.capture >= .6,
      src: 'Rubinstein, Perfect equilibrium in a bargaining model (1982).' }
  ];
})(globalThis.NG = globalThis.NG || {});
