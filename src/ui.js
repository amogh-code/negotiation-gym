/* Screens: home (choose a match), match (bargain), scorecard (what each move cost). */
(function (G) {
  const app = document.getElementById('app'), live = document.getElementById('live');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = (q, r) => (r || app).querySelector(q), $$ = (q, r) => [...(r || app).querySelectorAll(q)];
  const money = x => { const a = Math.abs(x), s = x < -.5 ? '−' : ''; return s + (M && M.g.sc.id === 'seed' ? (a >= 9.95e6 ? '₹' + (a / 1e7).toFixed(2) + ' Cr' : '₹' + (a / 1e5).toFixed(a >= 1e6 ? 0 : 1) + ' L') : '₹' + (Math.round(a / 100) * 100).toLocaleString('en-IN')); };
  const pct = x => Math.round(x * 100) + '%';
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('gym.' + k)) || d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('gym.' + k, JSON.stringify(v)); } catch (e) { /* private mode: play without a record */ } } };
  const newSeed = () => 100 + Math.floor(Math.random() * 9900);

  let pickd = store.get('pick', { sc: 'bike', opp: 'pleaser' }), M = null;
  const oppName = m => m.blind && !m.guess ? 'someone you have to work out' : m.g.opp.name;

  function show(html) { app.innerHTML = html; }
  /* The address bar keeps the place, so the browser's back button works. */
  function mark(h) { if (location.hash !== h) history.pushState(null, '', h || location.pathname + location.search); }
  function route() { const m = /^#lesson-([1-8])$/.exec(location.hash), v = store.get('live', null); if (m) lesson(m[1] - 1); else if (location.hash === '#match' && v) resume(v); else home(); }
  function top() { window.scrollTo(0, 0); app.focus({ preventScroll: true }); }

  /* ---------- home ---------- */
  function home() {
    mark(''); M = null; const rec = store.get('rec', []), saved = store.get('live', null);
    const radio = (name, id, a, b, on) => `<label><input type="radio" name="${name}" value="${id}"${on ? ' checked' : ''}><b>${esc(a)}</b><span>${esc(b)}</span></label>`;
    const done = store.get('done', []), nx = G.LESSONS.findIndex(l => !done.includes(l.id));
    show(`<header class="wrap home-head"><h1>Negotiation Gym</h1><div><p>Learn to bargain by doing it, against opponents that play by game theory. After every match, each move you made gets a price, so you can see where the money went.</p><p><button type="button" class="btn solid" data-l="${nx < 0 ? 0 : nx}">${done.length ? nx < 0 ? 'Take the course again' : 'Continue with lesson ' + (nx + 1) : 'New to this? Start with lesson 1'}</button></p></div></header>
    <form><div class="poster">
      <section class="side b"><div><h2>Pick the deal</h2><div class="pick" role="radiogroup" aria-label="Deal">${G.SCENARIOS.map(s => radio('sc', s.id, s.name, s.size, s.id === pickd.sc)).join('')}</div><div class="about" id="aSc"></div>
        <div class="how"><h3>How a match works</h3><ul><li>Every term is worth some rupees to you. Their numbers are hidden, and so are yours.</li><li>You have eight rounds to make offers. Each one costs both of you 4% of what you would gain.</li><li>With no deal, you take your fallback. Anything above it is your gain.</li></ul></div></div></section>
      <section class="side r"><div><h2>Pick the opponent</h2><div class="pick" role="radiogroup" aria-label="Opponent">${G.OPPONENTS.map(o => radio('opp', o.id, o.name, o.line, o.id === pickd.opp)).join('')}${radio('opp', 'blind', 'Hide who it is', 'Work it out from their moves.', pickd.opp === 'blind')}</div><div class="about" id="aOpp"></div></div></section>
    </div>
    <div class="start"><div class="wrap"><p class="big" id="bill"></p><div class="acts" style="margin:0;align-items:center">${saved ? '<button type="button" class="txt" id="resume">Continue your last match</button>' : ''}<button class="btn">Start the match</button></div></div></div></form>
    <div class="wrap under"><section><h2>Learn it in eight lessons</h2><p>Each one gives you an idea, something to play with and a match that tests it.</p>
      <ol class="course">${G.LESSONS.map((l, i) => `<li><button type="button" data-l="${i}"><span class="num">${i + 1}</span><b>${esc(l.title)}</b><span>${done.includes(l.id) ? 'Passed' : ''}</span></button></li>`).join('')}</ol></section>
      <section>${record(rec)}</section></div>`);
    $$('[data-l]').forEach(b => b.addEventListener('click', () => lesson(+b.dataset.l)));
    const f = $('form');
    const upd = () => {
      const d = new FormData(f); pickd = { sc: d.get('sc'), opp: d.get('opp') }; store.set('pick', pickd);
      const s = G.SCENARIOS.find(x => x.id === pickd.sc), o = G.OPPONENTS.find(x => x.id === pickd.opp);
      $('#aSc').innerHTML = `<p>${esc(s.brief)}</p><p>Trains: ${esc(s.teaches[0].toLowerCase() + s.teaches.slice(1))}</p>`;
      $('#aOpp').innerHTML = o ? `<p>${esc(o.how)}</p><p>${esc(o.math)}</p>` : '<p>One of the seven, chosen at random. After the match you name them, then find out.</p>';
      $('#bill').textContent = `${G.cap(s.you)} against ${o ? o.name.replace('The', 'the') : 'an unknown ' + s.them}`;
    };
    f.addEventListener('change', upd); upd();
    f.addEventListener('submit', e => { e.preventDefault(); begin(pickd.sc, pickd.opp, newSeed()); });
    if (saved) $('#resume').addEventListener('click', () => resume(saved));
    const t = $('#train'); if (t) t.addEventListener('click', () => begin(t.dataset.sc, t.dataset.opp, newSeed()));
  }
  function sumLeaks(rec) { const l = {}; rec.forEach(r => { for (const k in r.leaks) l[k] = (l[k] || 0) + r.leaks[k] / rec.length; }); return Object.entries(l).filter(x => G.LEAKS[x[0]] && x[1] > .005).sort((a, b) => b[1] - a[1]); }
  function record(rec) {
    if (!rec.length) return '<h2>Your record</h2><p>Play a match and your habits show up here: how much of each deal you keep, and the mistakes that cost you most. The motorbike against The Pleaser is the gentlest place to start.</p>';
    const L = sumLeaks(rec).slice(0, 4), mx = L.length ? L[0][1] : 1, avg = rec.reduce((a, r) => a + r.cap, 0) / rec.length;
    return `<h2>You keep ${pct(avg)} of what is reachable</h2><p>Over ${rec.length} ${rec.length === 1 ? 'match' : 'matches'}. The rest goes to these habits, as a share of the reachable gain.</p>
      <div class="leaks">${L.map(([k, v]) => `<span>${G.LEAKS[k].name}</span><i style="width:${(v / mx * 100).toFixed(1)}%"></i><span>${pct(v)}</span>`).join('')}</div>
      ${L.length ? `<p>${G.LEAKS[L[0][0]].tip}</p><p><button type="button" class="btn" id="train" data-sc="${rec[0].sc}" data-opp="${G.LEAKS[L[0][0]].opp}">Train this against ${G.OPPONENTS.find(o => o.id === G.LEAKS[L[0][0]].opp).name}</button></p>` : ''}
      <div class="recent">${rec.slice(0, 5).map(r => `<span>${esc(G.SCENARIOS.find(s => s.id === r.sc).name)}, ${esc(G.OPPONENTS.find(o => o.id === r.opp).name)}</span><span>${pct(r.cap)}</span>`).join('')}</div>`;
  }

  /* ---------- lesson ---------- */
  function lesson(i) {
    M = null; const L = G.LESSONS[i]; mark('#lesson-' + (i + 1));
    show(`<div class="posts"><div class="wrap less"><section><p class="mute">Lesson ${i + 1} of ${G.LESSONS.length}</p><h1>${esc(L.title)}</h1>${L.idea.map(t => `<p>${esc(t)}</p>`).join('')}<p class="so">${esc(L.so)}</p><p class="mute">Source: ${esc(L.src)}</p></section><section class="toy" aria-label="Try the idea"></section></div></div>
    <div class="next"><div class="wrap"><div><p class="big">Now try it for real</p><p>${esc(G.SCENARIOS.find(s => s.id === L.match.sc).name)} against ${L.match.opp === 'blind' ? 'a hidden opponent' : esc(G.OPPONENTS.find(o => o.id === L.match.opp).name)}. Your goal is to ${esc(L.goal)}.</p></div><div class="acts"><button class="btn solid" id="go">Start the match</button>${i ? '<button class="btn" id="prev">Previous lesson</button>' : ''}${i < G.LESSONS.length - 1 ? '<button class="btn" id="nxt">Next lesson</button>' : ''}<button class="btn" id="home">All lessons</button></div></div></div>`);
    L.toy($('.toy')); top();
    const on = (q, f) => { const e = $(q); if (e) e.addEventListener('click', f); };
    on('#go', () => begin(L.match.sc, L.match.opp, newSeed(), L.id)); on('#prev', () => lesson(i - 1)); on('#nxt', () => lesson(i + 1)); on('#home', () => { home(); top(); });
  }
  const lessonOf = m => m.lesson ? G.LESSONS.find(l => l.id === m.lesson) : null;

  /* ---------- match ---------- */
  function begin(sc, opp, seed, less) {
    const blind = opp === 'blind'; if (blind) opp = G.OPPONENTS[Math.floor(Math.random() * G.OPPONENTS.length)].id;
    const g = G.newGame(sc, opp, seed);
    M = { g, blind, guess: null, s: G.startState(g), plies: [], draft: g.sc.issues.map(i => 0), say: 'none', sayI: 1, asked: {}, talk: null, retry: false, lesson: less || null };
    mark('#match'); save(); match(); top();
  }
  function save() { if (M) store.set('live', M.s.status === 'open' ? { sc: M.g.sc.id, opp: M.g.opp.id, seed: M.g.seed, blind: M.blind, retry: M.retry, lesson: M.lesson, asked: M.asked, mv: M.plies.map(p => p.mv) } : null); }
  function resume(v) {
    try {
      const g = G.newGame(v.sc, v.opp, v.seed); let s = G.startState(g); const plies = [];
      v.mv.forEach(mv => { const n = G.step(g, s, mv); plies.push({ s, mv, n }); s = n; });
      M = { g, blind: v.blind, guess: null, s, plies, draft: g.sc.issues.map(() => 0), say: 'none', sayI: 1, asked: v.asked || {}, talk: null, retry: v.retry, lesson: v.lesson || null };
      const L = plies[plies.length - 1]; if (L) M.talk = G.reply(g, L.s, L.mv, L.n, v.blind);
      if (M.asked[s.r]) M.talk = M.asked[s.r].text;
      if (s.mine.length) M.draft = G.decode(g, s.mine[s.mine.length - 1]);
      mark('#match'); match(); top();
    } catch (e) { store.set('live', null); home(); }
  }
  const draftD = () => G.encode(M.g, M.draft);
  const now = x => G.decay(M.g, x, Math.min(M.s.r, M.g.R));
  const over = x => x >= 0 ? money(x) + ' over your walk-away' : money(-x) + ' below your walk-away';
  const at = (i, k) => { const n = M.g.sc.issues[i].labels.length - 1; return `calc(var(--thumb)/2 + (100% - var(--thumb))*${(k / n).toFixed(4)})`; };

  function match() {
    const { g, s } = M, sc = g.sc, last = s.r > g.R, solo = g.nI === 1;
    show(`<div class="posts"><div class="wrap bar"><div><h1>${esc(sc.name)}</h1><p class="mute">You are the ${esc(sc.you)}, facing ${esc(oppName(M))}. ${solo ? `Your fallback means you should not pay more than ${G.inr(120000 - g.myBat)}.` : `Your fallback is worth ${money(g.myBat)} on this sheet.`}</p>${lessonOf(M) ? `<p class="goal">Your goal: ${esc(lessonOf(M).goal)}.</p>` : ''}</div>
      <div class="rounds"><b>${last ? 'Time is up' : 'Round ' + s.r + ' of ' + g.R}</b><div class="pips" aria-hidden="true">${Array.from({ length: g.R }, (_, i) => `<i class="${i + 1 < s.r ? 'on' : i + 1 === s.r ? 'now' : ''}"></i>`).join('')}</div></div></div>
      <div class="ring"><div class="wrap"><div class="ends"><div>Your pick</div><div><span>Best for you</span><span>Worst for you</span></div><div>Their ask</div></div>${sc.issues.map((is, i) => `<div class="rope" data-i="${i}"><div class="cell mine"><h3>${esc(is.name)}</h3><p><b class="pickl"></b> <span class="val"></span></p></div><div class="track"></div><div class="cell them"></div></div>`).join('')}</div></div>
      <div class="wrap corners"><section class="corner b" aria-label="Your corner"><h2>Your offer</h2><p class="sum" id="sum"></p><p class="sub" id="sub"></p>
        ${last ? '<p class="sub">No rounds are left. Take their last offer or leave with your fallback.</p>' : `<div class="links">${s.standing ? '<button class="txt" id="copy">Start from their offer</button>' : ''}${s.mine.length ? '<button class="txt" id="back">Back to my last offer</button>' : ''}${s.standing && !solo ? '<button class="txt" id="swap">Same value to me, closer to them</button>' : ''}</div>
        <div class="say"><label for="say">Say with it</label><select id="say"><option value="none">Nothing</option><option value="final">“This is my final offer.”</option>${solo ? '' : '<option value="priority">“This term matters most to me.”</option>'}<option value="alt">“I have an alternative.” (the truth)</option><option value="over">“I have a great alternative.” (overstated)</option></select>${solo ? '' : `<label for="sayi" hidden>Which term</label><select id="sayi" hidden>${sc.issues.map((x, i) => x.price ? '' : `<option value="${i}">${esc(x.name)}</option>`).join('')}</select>`}</div>
        <div class="acts"><button class="btn blue" id="send">Send offer</button>${s.r === 1 ? '<button class="btn" id="pass">Let them open</button>' : ''}</div>`}</section>
      <section class="corner t" aria-label="Their corner"><h2>${M.blind ? esc(sc.theirName) : esc(g.opp.name)}</h2><p class="quote">${esc(M.talk || (M.blind ? 'Make me an offer, or ask me to open.' : g.opp.line))}</p>
        ${s.standing ? `<p class="sum">Their offer: ${over(G.decay(g, g.my[s.standing.d], s.standing.r))}</p>` : '<p class="sub">No offer from them yet.</p>'}
        <div class="acts"><button class="btn red" id="accept"${s.standing ? '' : ' disabled'}>Accept their offer</button><button class="btn" id="walk">Walk away</button></div>
        ${last ? '' : `<div class="askrow"><p class="mute">${M.asked[s.r] ? 'You can ask again next round.' : 'Ask one question this round. It is free, but the answer may not be true.'}</p><div class="links">${(solo ? [] : [['most', 'What matters most to you?'], ['least', 'What matters least?']]).concat([['alt', 'What is your alternative like?']]).map(q => `<button class="txt ask" data-q="${q[0]}"${M.asked[s.r] ? ' disabled' : ''}>${q[1]}</button>`).join('')}</div></div>`}</section></div>
      ${last ? '' : '<div class="dock"><span id="dsum"></span><button class="btn blue" id="dsend">Send offer</button></div>'}<div class="wrap"><details class="log"${M.logOpen ? ' open' : ''}><summary>Everything said so far</summary>${log()}</details></div></div>`);
    $$('.rope').forEach(r => rope(r, +r.dataset.i, last)); totals();
    const on = (q, f) => { const e = $(q); if (e) e.addEventListener('click', f); };
    on('#dsend', () => $('#send').click());
    on('#send', () => { const say = M.say === 'none' ? null : M.say === 'final' ? { t: 'final' } : M.say === 'priority' ? { t: 'priority', i: M.sayI } : { t: 'alt', over: M.say === 'over' }; go({ t: 'offer', d: draftD(), say }); });
    on('#pass', () => go({ t: 'pass' })); on('#accept', () => go({ t: 'accept' })); on('#walk', () => go({ t: 'walk' }));
    on('#copy', () => set(G.decode(g, s.standing.d))); on('#back', () => set(G.decode(g, s.mine[s.mine.length - 1])));
    on('#swap', () => { const d = closer(); if (d === draftD()) $('#sub').textContent = 'Nothing closer to them is worth this much to you.'; else set(G.decode(g, d)); });
    const sy = $('#say'), si = $('#sayi');
    if (sy) { sy.value = M.say; const vis = () => { if (si) { si.hidden = M.say !== 'priority'; si.previousElementSibling.hidden = si.hidden; M.sayI = +si.value; } }; sy.addEventListener('change', () => { M.say = sy.value; vis(); }); if (si) si.addEventListener('change', vis); vis(); }
    $$('button.ask').forEach(b => b.addEventListener('click', () => { const a = G.ask(g, s, b.dataset.q); M.asked[s.r] = { q: b.dataset.q, mode: a.mode, text: G.answer(g, a, M.blind) }; M.talk = M.asked[s.r].text; live.textContent = M.talk; save(); redraw(); }));
    $('.log').addEventListener('toggle', e => { M.logOpen = e.target.open; });
  }
  function redraw() { const y = window.scrollY; match(); window.scrollTo(0, y); }
  function set(c) { M.draft = c; $$('.rope').forEach(r => rope(r, +r.dataset.i, M.s.r > M.g.R)); totals(); }

  /* Uses only what the player can see: among deals worth at least as much, the one nearest to the other side's last offer. */
  function closer() {
    const { g, s } = M, d0 = draftD(), t = s.standing.d; let best = d0, bv = Infinity;
    for (let d = 0; d < g.N; d++) {
      if (g.my[d] < g.my[d0] - 1e-6) continue; let c = 0;
      for (let i = 0; i < g.nI; i++) { const v = g.sc.issues[i].them, k = Math.max(...v); c += Math.abs(v[g.opt[i][d]] - v[g.opt[i][t]]) / k * (g.sc.issues[i].price ? k / g.sc.issues[0].them[g.sc.issues[0].them.length - 1] * 2 : 1) * (g.opt[i][d] === g.opt[i][t] ? 0 : 1); }
      if (c < bv - 1e-9 || (Math.abs(c - bv) < 1e-9 && g.my[d] > g.my[best])) { bv = c; best = d; }
    }
    return best;
  }

  function rope(el, i, locked) {
    const { g, s } = M, is = g.sc.issues[i], n = is.labels.length - 1, k = M.draft[i], a = s.standing ? g.opt[i][s.standing.d] : null, tr = $('.track', el);
    const seg = (cls, x, y) => `<span class="r ${cls}" style="left:${x};width:calc(${y} - ${x})"></span>`, L = '0px', R = '100%', pk = at(i, k);
    let h = '';
    if (a === null) h = seg('b', L, pk) + seg('', pk, R);
    else if (a > k) h = seg('b', L, pk) + seg('', pk, at(i, a)) + seg('t', at(i, a), R);
    else h = seg('k', L, R);
    if (n < 8) for (let x = 0; x <= n; x++) h += `<span class="tick" style="left:${at(i, x)}"></span>`;
    [...new Set(s.mine.map(d => g.opt[i][d]))].filter(x => x !== k).forEach(x => h += `<span class="was" style="left:${at(i, x)}"></span>`);
    if (a !== null) { [...new Set(s.theirs.map(d => g.opt[i][d]))].filter(x => x !== a).forEach(x => h += `<span class="was t" style="left:${at(i, x)}"></span>`); h += `<span class="ask" style="left:${at(i, a)}"></span>`; }
    const inp = $('input', tr);
    if (inp) { $$('span', tr).forEach(x => x.remove()); inp.insertAdjacentHTML('beforebegin', h); inp.value = k; }
    else { tr.innerHTML = h + `<input type="range" min="0" max="${n}" step="1" value="${k}" aria-label="${esc(is.name)}, your offer"${locked ? ' disabled' : ''}>`; $('input', tr).addEventListener('input', e => { M.draft[i] = +e.target.value; rope(el, i, locked); totals(); }); }
    $('input', tr).setAttribute('aria-valuetext', is.labels[k] + ', worth ' + money(g.myVal[i][k]) + ' to you');
    $('.pickl', el).textContent = is.labels[k]; $('.val', el).textContent = 'worth ' + money(g.myVal[i][k]);
    let mv = '';
    if (s.theirs.length > 1) { const f = g.opt[i][s.theirs[0]]; mv = f === a ? 'has not moved' : 'opened at ' + is.labels[f].replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()); }
    $('.them', el).innerHTML = a === null ? '<p>No ask yet</p>' : `<b>${esc(is.labels[a])}</b><p>${a === k ? 'same as yours' : a < k ? 'better than you ask' : mv || 'worth ' + money(g.myVal[i][a]) + ' to you'}</p>`;
  }
  function totals() {
    const { g, s } = M, x = g.my[draftD()], el = $('#sum'); el.textContent = G.cap(over(now(x))); if ($('#dsum')) $('#dsum').textContent = el.textContent;
    let t = '';
    if (s.mine.length) { const p = g.my[s.mine[s.mine.length - 1]] - x; t = Math.abs(p) < 1 ? 'Worth the same to you as your last offer.' : p > 0 ? `You give up ${money(p)} compared with your last offer.` : `You ask for ${money(-p)} more than last time.`; }
    else t = s.r <= g.R ? 'Move the blue handles to build your opening.' : '';
    if (x < 0) t = 'Your fallback is better than this. ' + (s.mine.length ? t : '');
    if (s.r > 1 && s.r <= g.R && x > 0) t += ` Time has already taken ${pct(1 - Math.pow(g.delta, s.r - 1))}.`;
    $('#sub').textContent = t;
  }
  function log() {
    if (!M.plies.length) return '<p class="mute" style="margin-top:.6rem">Nothing yet.</p>';
    const g = M.g;
    return '<ol>' + M.plies.map(p => { const a = M.asked[p.s.r]; return `<li><b>Round ${Math.min(p.s.r, g.R)}</b>${a ? `<p><i class="t"></i>${esc(a.text)}</p>` : ''}<p><i></i>${p.mv.t === 'offer' ? esc(G.cap(G.package_(g, p.mv.d))) + '.' : p.mv.t === 'pass' ? 'You asked them to open.' : p.mv.t === 'accept' ? 'You accepted.' : 'You walked away.'}</p><p><i class="t"></i>${esc(G.reply(g, p.s, p.mv, p.n, M.blind))}</p></li>`; }).join('') + '</ol>';
  }
  function go(mv) {
    const s = M.s, n = G.step(M.g, s, mv); M.plies.push({ s, mv, n }); M.s = n; M.talk = G.reply(M.g, s, mv, n, M.blind); M.say = 'none'; live.textContent = M.talk; save();
    if (n.status === 'open') { redraw(); return; }
    show(`<div class="posts wait"><p class="big">${n.status === 'deal' ? 'Deal signed' : n.status === 'left' ? 'They left the table' : 'You walked away'}</p><p class="quote bye" style="display:inline-block;margin-top:1.4rem">${esc(M.talk)}</p><p class="mute">Pricing every move…</p></div>`); top();
    setTimeout(() => { M.a = G.analyse(M.g, M.plies); if (!M.retry) { const L = {}; for (const k in M.a.leaks) L[k] = M.a.leaks[k] / (M.a.reachable || 1); const rec = store.get('rec', []); rec.unshift({ sc: M.g.sc.id, opp: M.g.opp.id, cap: Math.max(0, M.a.capture), leaks: L }); store.set('rec', rec.slice(0, 40)); } score(); top(); }, 700);
  }

  /* ---------- scorecard ---------- */
  function lessonResult() {
    const L = lessonOf(M); if (!L || (L.needsGuess && !M.guess)) return '';
    const i = G.LESSONS.indexOf(L), met = L.pass(M), ok = met && !M.retry, done = store.get('done', []);
    if (ok && !done.includes(L.id)) store.set('done', done.concat(L.id));
    const last = G.LESSONS.every(l => store.get('done', []).includes(l.id));
    return `<section class="result ${ok ? 'ok' : ''}"><div class="wrap"><div><p class="big">${ok ? last ? 'You passed the whole course' : 'Lesson ' + (i + 1) + ' passed' : met ? 'Goal met on a replay' : 'Not yet'}</p><p>The goal was to ${esc(L.goal)}. ${ok ? last ? 'Next, hide your opponent and see how well you do.' : '' : met ? 'Do it on new cards to pass the lesson.' : L.needsGuess ? 'It was ' + esc(M.g.opp.name) + '. The map below shows how its offers moved.' : 'The scorecard below shows what to change. Replay a round to test it, then try again on new cards.'}</p></div><div class="acts">${ok && i < G.LESSONS.length - 1 ? `<button class="btn solid" data-l="${i + 1}">Go to lesson ${i + 2}</button>` : ''}${ok ? '' : '<button class="btn solid" id="retry">Try again, new cards</button>'}<button class="btn" data-l="${i}">Read the lesson again</button></div></div></section>`;
  }
  function score() {
    const { g, a, plies } = M, e = a.end, sc = g.sc, cap = Math.max(0, a.capture), hidden = M.blind && !M.guess;
    const head = e.status === 'deal' ? (a.got >= 0 ? `You kept ${money(a.got)} of a reachable ${money(a.reachable)}` : `You signed ${money(-a.got)} below your walk-away`) : e.status === 'left' ? `They left. ${money(a.reachable)} was reachable` : a.reachable > 0 ? `You walked. ${money(a.reachable)} was reachable` : 'You were right to walk';
    const sub = e.status === 'deal' ? `${plies[plies.length - 1].mv.t === 'accept' ? 'You took the offer they made in round ' + e.dealRound : 'They signed in round ' + e.dealRound}: ${G.package_(g, e.deal)}. They gained ${money(a.theirs)}.` : 'No deal, so you take your fallback and gain nothing over it.';
    const L = Object.entries(a.leaks).sort((x, y) => y[1] - x[1])[0], lk = L && L[1] > .02 * a.reachable ? G.LEAKS[L[0]] : null;
    show(`${lessonResult()}<div class="posts"><div class="wrap score"><p class="big pct">${pct(cap)}</p><div><h1>${head}</h1><p>${esc(sub)}</p><p class="mute">Reachable means playing with their cards face up, so 100% is out of range. ${cap >= .8 ? 'This was close to the best play there was.' : cap >= .55 ? 'More than half is solid work without seeing their cards.' : 'The rounds below show where the rest went.'}${M.retry ? ' This was a replay, so it does not count in your record.' : ''}</p></div></div>
    <div class="wrap">
    ${hidden ? `<section class="sec"><h2>Who were you facing?</h2><p class="mute">Name them from the way they moved.</p><div class="guess">${G.OPPONENTS.map(o => `<button class="btn" data-g="${o.id}">${o.name}</button>`).join('')}</div></section>` : ''}
    <section class="sec"><h2>What each move cost</h2><p class="mute">Before and after every move, the engine plays out dozens of continuations against this exact opponent and notes the most you could still have gained. The drop is the price of the move, and the drops add up to everything you missed.</p>
      <div class="key"><span><i style="background:var(--blue)"></i>Still reachable</span><span><i style="background:repeating-linear-gradient(135deg,var(--ink) 0 3px,var(--mat) 3px 6px);border:1px solid var(--ink)"></i>Lost on this move</span></div>
      <ol class="fall">${a.turns.map((t, i) => { const x = G.explain(g, plies[i], t, money), w = v => (Math.max(0, v) / (a.reachable || 1) * 100).toFixed(2), r = Math.min(t.r, g.R); return `<li><div class="n">${t.r > g.R ? 'Last call' : 'Round ' + r}</div><div><div class="bars" role="img" aria-label="${money(t.after)} still reachable, ${money(t.cost)} lost"><i class="keep" style="width:${w(t.after)}%"></i>${t.cost > .001 * a.reachable ? `<i class="lost" style="left:${w(t.after)}%;width:${w(Math.min(t.cost, a.reachable - Math.max(0, t.after)))}%"></i>` : ''}</div><div class="amt"><span>${t.small ? 'Cost ' + money(t.cost) + (t.why ? ', ' + G.LEAKS[t.why].name.toLowerCase() : '') : 'Cost almost nothing'}</span>${t.r <= g.R ? `<button class="txt" data-r="${i}">Replay from here</button>` : ''}</div></div><div class="words"><p class="why">${esc(x.what)}</p><p class="why mute">${esc(x.better)}</p></div></li>`; }).join('')}</ol></section>
    <section class="sec"><h2>Every deal you could have made</h2><p class="mute">Each dot is one possible package. Up is better for you, right is better for them. Point at a dot to read it.</p>
      <div class="mapgrid"><div><div class="map"><canvas id="map" role="img" aria-label="Map of all possible deals with the offers made by both sides"></canvas><div class="tip"></div></div><div class="key" style="margin-top:.7rem"><span><i style="background:var(--blue)"></i>Your offers</span><span><i style="background:var(--red);border-radius:50%"></i>Their offers</span>${e.status === 'deal' ? '<span><i style="background:#F2B705;border:2px solid var(--ink);transform:rotate(45deg)"></i>The deal</span>' : ''}<span><i style="height:3px;vertical-align:4px;background:var(--ink)"></i>No waste: nobody can gain without the other losing</span></div></div><div>${mapText()}</div></div></section>
    <section class="sec"><h2>Their cards, face up</h2><p class="mute">What each term was worth across its whole range. Give where their number is larger than yours, and hold where yours is larger.</p><div class="tbl">${cards()}</div>${talkText()}</section>
    ${hidden ? '' : `<section class="sec"><h2>${M.blind ? (M.guess === g.opp.id ? 'Right, it was ' : 'It was ') + g.opp.name : 'How to beat ' + g.opp.name}</h2><p style="max-width:70ch">${esc(g.opp.how)} ${esc(g.opp.beat)}</p><p class="mute" style="margin:.6rem 0 0">${esc(g.opp.math)}</p></section>`}
    </div></div>
    <div class="next"><div class="wrap"><div><p class="big">${lk ? 'Biggest leak: ' + lk.name.toLowerCase() : 'Nothing big leaked'}</p><p>${lk ? lk.tip : 'Try a harder opponent, or hide who you are facing.'}</p></div><div class="acts"><button class="btn solid" id="again">Rematch, same cards</button><button class="btn" id="fresh">New cards</button><button class="btn" id="home">Choose another match</button></div></div></div>`);
    $('#again').addEventListener('click', () => { const b = M.blind && hidden; begin(sc.id, g.opp.id, g.seed, M.lesson); M.retry = true; M.blind = b; save(); match(); });
    const fresh = () => begin(sc.id, M.blind ? 'blind' : g.opp.id, newSeed(), M.lesson);
    $('#fresh').addEventListener('click', fresh); if ($('#retry')) $('#retry').addEventListener('click', fresh);
    $$('[data-l]').forEach(b => b.addEventListener('click', () => lesson(+b.dataset.l))); $('#home').addEventListener('click', () => { home(); top(); });
    $$('[data-r]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.r; M.s = plies[i].s; M.plies = plies.slice(0, i); M.retry = true; for (const r in M.asked) if (+r >= M.s.r) delete M.asked[r]; const p = M.plies[i - 1]; M.talk = p ? G.reply(g, p.s, p.mv, p.n, M.blind) : null; M.draft = M.s.mine.length ? G.decode(g, M.s.mine[M.s.mine.length - 1]) : sc.issues.map(() => 0); M.guess = null; M.a = null; mark('#match'); save(); match(); top(); }));
    $$('[data-g]').forEach(b => b.addEventListener('click', () => { M.guess = b.dataset.g; const y = window.scrollY; score(); window.scrollTo(0, y); live.textContent = 'It was ' + g.opp.name; }));
    map();
  }
  function mapText() {
    const { g, a } = M, out = [], e = a.end;
    if (e.status === 'deal') {
      const t = a.trade;
      if (t && t.gain > .01 * g.joint) out.push(`<p><b>The trade you both missed.</b> ${esc(G.cap(G.list(t.changed.map(i => G.cardTerm(g, i, g.opt[i][t.d])))))} would have given you ${money(t.gain)} more${t.theirs > 1 ? ' and them ' + money(t.theirs) + ' more' : ' at no cost to them'}.</p>`);
      else out.push('<p><b>No waste.</b> No swap of one or two terms could have helped you without hurting them.</p>');
      const both = []; for (let i = 0; i < g.nI; i++) if (g.flipped[i] && g.opt[i][e.deal] !== 0) both.push(g.sc.issues[i].name.toLowerCase());
      if (both.length) out.push(`<p><b>You wanted the same thing.</b> On ${G.list(both)}, your best option was also theirs, and you still settled for something else.</p>`);
      const s = g.my[e.deal] + g.op[e.deal]; if (g.my[e.deal] > 0) out.push(`<p>Of the gain this deal created, you took ${pct(g.my[e.deal] / s)} and they took ${pct(g.op[e.deal] / s)}.</p>`);
    }
    if (a.nash >= 0) out.push(`<p>The balanced deal by Nash’s rule, which maximises the two gains multiplied together, was ${esc(G.package_(g, a.nash))}. It was worth ${money(g.my[a.nash])} to you and ${money(g.op[a.nash])} to them.</p>`);
    return out.join('');
  }
  function cards() {
    const { g, a } = M, e = a.end, d = e.status === 'deal' ? e.deal : null, mx = v => Math.max(...v);
    return `<table><thead><tr><th>Term</th><th class="n">Worth to you</th><th class="n">Worth to them</th><th>Their best option</th><th>${d === null ? 'Balanced deal' : 'You signed'}</th></tr></thead><tbody>${g.sc.issues.map((is, i) => { const v = g.opVal[i], b = v.indexOf(mx(v)), k = g.opt[i][d === null ? a.nash : d]; return `<tr><th>${esc(is.name)}</th><td class="n">${money(mx(g.myVal[i]))}</td><td class="n">${money(mx(v))}</td><td>${esc(is.labels[b])}${g.flipped[i] ? ', same as yours' : ''}</td><td>${esc(is.labels[k])}</td></tr>`; }).join('')}<tr><th>Fallback</th><td class="n">${money(g.myBat)}</td><td class="n">${money(g.opBat)}</td><td></td><td></td></tr></tbody></table>`;
  }
  function talkText() {
    const out = [], lies = Object.values(M.asked).filter(x => x.mode === 'lie');
    if (lies.length) out.push(`They lied to you: ${lies.map(x => '“' + x.text + '”').join(' ')}`);
    if (M.a.bluffs.length) out.push(`The “final offer” in round ${G.list(M.a.bluffs.map(String))} was a bluff.`);
    return out.length ? `<p style="margin-top:1rem;max-width:70ch">${esc(out.join(' '))}</p>` : '';
  }

  /* The map of all deals, drawn on canvas because there can be 7,500 dots. */
  function map() {
    const { g, a } = M, c = $('#map'), W = 720, H = 520, dpr = Math.min(2, window.devicePixelRatio || 1), x = c.getContext('2d'), pad = { l: 26, r: 18, t: 18, b: 30 };
    c.width = W * dpr; c.height = H * dpr; x.scale(dpr, dpr);
    const J = g.joint, pts = a.end.mine.concat(a.end.theirs), lo = v => Math.max(Math.min(-.35 * J, ...v), -1.6 * J), hi = v => Math.min(Math.max(1.15 * J, ...v), 2.4 * J);
    const X0 = lo(pts.map(d => g.op[d])), X1 = hi(pts.map(d => g.op[d])) * 1.04, Y0 = lo(pts.map(d => g.my[d])), Y1 = hi(pts.map(d => g.my[d])) * 1.04;
    const cl = (v, p, q) => Math.max(p, Math.min(q, v)), px = v => pad.l + (cl(v, X0, X1) - X0) / (X1 - X0) * (W - pad.l - pad.r), py = v => H - pad.b - (cl(v, Y0, Y1) - Y0) / (Y1 - Y0) * (H - pad.t - pad.b);
    const inn = d => g.op[d] >= X0 && g.op[d] <= X1 && g.my[d] >= Y0 && g.my[d] <= Y1;
    x.fillStyle = '#FFF3C9'; x.fillRect(px(0), pad.t, W - pad.r - px(0), py(0) - pad.t);
    x.fillStyle = 'rgba(76,88,100,' + (g.N > 1000 ? .22 : .5) + ')'; const rad = g.N > 1000 ? 1.3 : 3;
    for (let d = 0; d < g.N; d++) if (inn(d)) { x.beginPath(); x.arc(px(g.op[d]), py(g.my[d]), rad, 0, 7); x.fill(); }
    x.strokeStyle = '#0F1720'; x.lineWidth = 1; x.beginPath(); x.moveTo(px(0), pad.t); x.lineTo(px(0), H - pad.b); x.moveTo(pad.l, py(0)); x.lineTo(W - pad.r, py(0)); x.stroke();
    x.lineWidth = 2.5; x.beginPath(); let on = false; a.frontier.forEach(d => { if (!inn(d)) { on = false; return; } on ? x.lineTo(px(g.op[d]), py(g.my[d])) : x.moveTo(px(g.op[d]), py(g.my[d])); on = true; }); x.stroke();
    const halo = (t, X, Y, al) => { x.textAlign = al || 'left'; x.lineWidth = 4; x.strokeStyle = '#F7F9FA'; x.strokeText(t, X, Y); x.fillStyle = '#0F1720'; x.fillText(t, X, Y); };
    const path = (ds, col, round) => { x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); ds.forEach((d, i) => i ? x.lineTo(px(g.op[d]), py(g.my[d])) : x.moveTo(px(g.op[d]), py(g.my[d]))); x.stroke(); ds.forEach(d => { const X = px(g.op[d]), Y = py(g.my[d]); x.beginPath(); round ? x.arc(X, Y, 5.5, 0, 7) : x.rect(X - 5, Y - 5, 10, 10); x.fillStyle = col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#F7F9FA'; x.stroke(); }); };
    path(a.end.mine, '#1540BF'); path(a.end.theirs, '#C4202B', true);
    if (a.end.status === 'deal') { const X = px(g.op[a.end.deal]), Y = py(g.my[a.end.deal]); x.save(); x.translate(X, Y); x.rotate(Math.PI / 4); x.fillStyle = '#F2B705'; x.strokeStyle = '#0F1720'; x.lineWidth = 2.5; x.fillRect(-7, -7, 14, 14); x.strokeRect(-7, -7, 14, 14); x.restore(); }
    /* The canvas shrinks to fit a phone, so its labels grow to stay at least 11px on screen. */
    const k = Math.max(1, 11 / 14 * W / (c.clientWidth || W));
    x.font = 14 * k + 'px Archivo, Arial, sans-serif'; halo('Your walk-away', pad.l, py(0) + 3 + 14 * k); halo('Their gain', W - pad.r, H - 9, 'right'); halo('Your gain', pad.l, pad.t - 6 + 14 * k);
    x.save(); x.translate(px(0) - 7, H - pad.b - 4); x.rotate(-Math.PI / 2); halo('Their walk-away', 0, 0); x.restore();
    const tip = $('.tip'), box = $('.map');
    const move = ev => {
      const r = c.getBoundingClientRect(), mx = (ev.clientX - r.left) / r.width * W, my = (ev.clientY - r.top) / r.height * H; let b = -1, bv = 500;
      const test = (d, bonus) => { const q = (px(g.op[d]) - mx) ** 2 + (py(g.my[d]) - my) ** 2 - bonus; if (q < bv) { bv = q; b = d; } };
      for (let d = 0; d < g.N; d++) if (inn(d)) test(d, 0); pts.forEach(d => test(d, 100));
      if (b < 0) { tip.style.display = 'none'; return; }
      tip.textContent = `${G.cap(G.package_(g, b))}. You: ${money(g.my[b])}. Them: ${money(g.op[b])}.`; tip.style.display = 'block';
      const X = ev.clientX - r.left, Y = ev.clientY - r.top; tip.style.left = cl(X + 14, 0, Math.max(0, box.clientWidth - tip.offsetWidth)) + 'px'; tip.style.top = (Y > r.height / 2 ? Y - tip.offsetHeight - 12 : Y + 16) + 'px';
    };
    c.addEventListener('pointermove', move); c.addEventListener('pointerdown', move); c.addEventListener('pointerleave', () => { tip.style.display = 'none'; });
  }
  window.addEventListener('popstate', () => { route(); });
  route();
})(globalThis.NG);
