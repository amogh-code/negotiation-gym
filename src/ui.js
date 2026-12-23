/* Screens: home (choose a match), lesson, match (bargain), scorecard (what each move cost). */
(function (G) {
  const app = document.getElementById('app'), live = document.getElementById('live');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = (q, r) => (r || app).querySelector(q), $$ = (q, r) => [...(r || app).querySelectorAll(q)];
  const on = (q, f) => { const e = $(q); if (e) e.addEventListener('click', f); };
  const money = x => { const a = Math.abs(x), s = x < -.5 ? '−' : ''; return s + (M && M.g.sc.id === 'seed' ? (a >= 9.95e6 ? '₹' + (a / 1e7).toFixed(2) + ' Cr' : '₹' + (a / 1e5).toFixed(a >= 1e6 ? 0 : 1) + ' L') : '₹' + (Math.round(a / 100) * 100).toLocaleString('en-IN')); };
  const plus = x => (x >= -.5 ? '+' : '') + money(x);
  const pct = x => Math.round(x * 100) + '%';
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('gym.' + k)) || d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('gym.' + k, JSON.stringify(v)); } catch (e) { /* private mode: play without a record */ } } };
  const newSeed = () => 100 + Math.floor(Math.random() * 9900);
  const deal = id => G.SCENARIOS.find(s => s.id === id), opp = id => G.OPPONENTS.find(o => o.id === id);
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;

  let pickd = store.get('pick', { sc: 'bike', opp: 'pleaser' }), M = null, playing = 0;

  /* `at` names the screen. The credit shows on the home screen and at the end of the others. Before that, and during a match, only the dot stays. */
  const credit = () => { const at = document.body.dataset.at, e = document.scrollingElement; Amogh.tuck(at === 'match' || (at !== 'home' && e.scrollTop < e.scrollHeight - innerHeight - 8)); };
  addEventListener('scroll', credit, { passive: true }); addEventListener('resize', credit);
  function show(html, at) { clearInterval(playing); springs.forEach(x => x.stop()); springs = []; app.innerHTML = html; document.body.dataset.at = at; credit(); requestAnimationFrame(() => { credit(); Amogh.refresh(); }); }
  let springs = [];
  /* When the thrown dot hits a face, the face minds. */
  document.addEventListener('amogh:hit', e => { const t = e.target.closest && e.target.closest('[data-face]'); if (!t) return; const f = t.querySelector('.face'), id = t.dataset.face; if (!f || t.dataset.sore) return; t.dataset.sore = 1; f.outerHTML = G.face(id, 'cross'); setTimeout(() => { delete t.dataset.sore; const n = t.querySelector('.face'); if (n) n.outerHTML = G.face(id, t.dataset.mood || 'calm'); }, 900); });
  /* The address bar keeps the place, so the browser's back button works. */
  function mark(h) { if (location.hash !== h) history.pushState(null, '', h || location.pathname + location.search); }
  function route() { const m = /^#lesson-([1-8])$/.exec(location.hash), v = store.get('live', null); if (m) lesson(m[1] - 1); else if (location.hash === '#match' && v) resume(v); else home(); }
  function top() { window.scrollTo(0, 0); app.focus({ preventScroll: true }); }

  /* ---------- home ---------- */
  function home() {
    mark(''); M = null; const rec = store.get('rec', []), saved = store.get('live', null), done = store.get('done', []), nx = G.LESSONS.findIndex(l => !done.includes(l.id));
    const tile = (name, id, pic, label, sel) => `<label class="tile" data-touch${name === 'opp' ? ` data-solid data-face="${id === 'blind' ? 'hidden' : id}"` : ''}><input type="radio" name="${name}" value="${id}"${sel ? ' checked' : ''}>${pic}<b>${esc(label)}</b></label>`;
    show(`<header class="wrap home-head"><h1>Pick a fight.</h1><div><p>Negotiation Gym</p>${saved ? '<button type="button" class="btn" id="resume">Continue your match</button> ' : ''}<button type="button" class="btn solid" data-l="${nx < 0 ? 0 : nx}">${done.length ? nx < 0 ? 'Take the course again' : 'Continue with lesson ' + (nx + 1) : 'New here? Start with lesson 1'}</button></div></header>
    <form><div class="poster">
      <section class="side b"><div><h2>Pick the deal</h2><div class="tiles deals" role="radiogroup" aria-label="Deal">${G.SCENARIOS.map(s => tile('sc', s.id, G.dealArt(s.id), s.name, s.id === pickd.sc)).join('')}</div><p class="about" id="aSc"></p></div></section>
      <section class="side r"><div><h2>Pick the opponent</h2><div class="tiles opps" role="radiogroup" aria-label="Opponent">${G.OPPONENTS.map(o => tile('opp', o.id, G.face(o.id), o.name, o.id === pickd.opp)).join('')}${tile('opp', 'blind', G.face('hidden'), 'Surprise me', pickd.opp === 'blind')}</div><p class="about" id="aOpp"></p></div></section>
    </div>
    <div class="signs"><ul class="wrap"><li>${G.sign.hidden}<span>Their numbers are hidden</span></li><li>${G.sign.rounds}<span>8 rounds, and each one melts 4%</span></li><li>${G.sign.door}<span>No deal? You keep your fallback</span></li></ul></div>
    <div class="start"><div class="wrap"><div class="bill" id="bill"></div><div class="acts"><button class="btn" data-touch>Start<span> the match</span></button></div></div></div></form>
    <div class="wrap under"><section><h2>Eight lessons</h2><ol class="course">${G.LESSONS.map((l, i) => `<li><button type="button" data-l="${i}"${done.includes(l.id) ? ' class="won"' : ''}>${G.lessonArt(l.id)}<b>${i + 1}. ${esc(l.title)}</b>${done.includes(l.id) ? '<span>Passed</span>' : ''}</button></li>`).join('')}</ol></section>
      <section class="rec">${record(rec)}</section></div>`, 'home');
    $$('[data-l]').forEach(b => b.addEventListener('click', () => lesson(+b.dataset.l)));
    const f = $('form');
    const upd = () => {
      const d = new FormData(f); pickd = { sc: d.get('sc'), opp: d.get('opp') }; store.set('pick', pickd);
      const s = deal(pickd.sc), o = opp(pickd.opp);
      $('#aSc').textContent = s.brief; $('#aOpp').textContent = o ? o.line : 'One of the seven. Work out who from their moves.';
      $('#bill').innerHTML = `${G.face('you')}<p class="big">You, the ${esc(s.you)}</p>${G.face(o ? o.id : 'hidden')}<p class="big">${o ? esc(o.name) : 'Someone hidden'}</p>`;
    };
    f.addEventListener('change', upd); upd();
    f.addEventListener('submit', e => { e.preventDefault(); begin(pickd.sc, pickd.opp, newSeed()); });
    on('#resume', () => resume(saved));
    const t = $('#train'); if (t) t.addEventListener('click', () => begin(t.dataset.sc, t.dataset.opp, newSeed()));
  }
  function sumLeaks(rec) { const l = {}; rec.forEach(r => { for (const k in r.leaks) l[k] = (l[k] || 0) + r.leaks[k] / rec.length; }); return Object.entries(l).filter(x => G.LEAKS[x[0]] && x[1] > .005).sort((a, b) => b[1] - a[1]); }
  function record(rec) {
    if (!rec.length) return `<h2>Your record</h2><div class="empty">${G.face('you', 'happy')}<p>Play one match and your habits show up here, with what each one costs you.</p></div>`;
    const L = sumLeaks(rec).slice(0, 4), avg = rec.reduce((a, r) => a + r.cap, 0) / rec.length, who = L.length ? opp(G.LEAKS[L[0][0]].opp) : null;
    return `<h2>You keep ${pct(avg)}</h2><div class="stack" role="img" aria-label="${pct(avg)} kept, the rest lost"><i class="b" style="flex:${avg.toFixed(3)}"></i>${L.map(x => `<i class="x" style="flex:${x[1].toFixed(3)}"></i>`).join('')}<i style="flex:${Math.max(0, 1 - avg - L.reduce((a, x) => a + x[1], 0)).toFixed(3)}"></i></div>
      <div class="leaks">${L.map(([k, v]) => `<span>${G.LEAKS[k].name}</span><i style="width:${(v / L[0][1] * 100).toFixed(1)}%"></i><b>${pct(v)}</b>`).join('')}</div>
      ${who ? `<button type="button" class="btn fc" id="train" data-sc="${rec[0].sc}" data-opp="${who.id}">${G.face(who.id)}<span>Fix “${G.LEAKS[L[0][0]].name.toLowerCase()}” against ${who.name}</span></button>` : ''}
      <ul class="recent" aria-label="Recent matches">${rec.slice(0, 6).map(r => `<li>${G.face(r.opp, r.cap > .6 ? 'cross' : 'happy', opp(r.opp).name)}<b>${pct(r.cap)}</b><span>${esc(deal(r.sc).name)}</span></li>`).join('')}</ul>`;
  }

  /* ---------- lesson ---------- */
  function lesson(i) {
    M = null; const L = G.LESSONS[i], hid = L.match.opp === 'blind'; mark('#lesson-' + (i + 1));
    show(`<nav class="steps wrap" aria-label="Lessons">${G.LESSONS.map((l, k) => `<button type="button" data-l="${k}" aria-label="Lesson ${k + 1}, ${esc(l.title)}"${k === i ? ' aria-current="step"' : ''}${store.get('done', []).includes(l.id) ? ' class="won"' : ''}>${k + 1}</button>`).join('')}<button type="button" class="txt" id="home">Back to the gym</button></nav>
    <div class="posts"><div class="wrap less"><section><div class="pic">${G.lessonArt(L.id)}</div><h1>${esc(L.title)}</h1><p class="lead">${esc(L.lead)}</p><details class="more"><summary>Read more</summary>${L.idea.map(t => `<p>${esc(t)}</p>`).join('')}<p><b>In a match.</b> ${esc(L.so)}</p><p class="mute">${esc(L.src)}</p></details></section><section class="toy" aria-label="Try the idea"></section></div></div>
    <div class="next"><div class="wrap"><div class="bill">${G.face('you')}<span class="vs">against</span>${G.face(hid ? 'hidden' : L.match.opp)}<div><p class="big">${hid ? 'Someone hidden' : esc(opp(L.match.opp).name)}</p><p>Goal: ${esc(L.goal)}.</p></div></div><div class="acts"><button class="btn solid" id="go">Start the match</button>${i < G.LESSONS.length - 1 ? '<button class="btn" id="nxt">Next lesson</button>' : ''}</div></div></div>`, 'lesson');
    L.toy($('.toy')); top();
    on('#go', () => begin(L.match.sc, L.match.opp, newSeed(), L.id)); on('#nxt', () => lesson(i + 1)); on('#home', () => { home(); top(); });
    $$('[data-l]').forEach(b => b.addEventListener('click', () => lesson(+b.dataset.l)));
  }
  const lessonOf = m => m.lesson ? G.LESSONS.find(l => l.id === m.lesson) : null;

  /* ---------- match ---------- */
  function begin(sc, o, seed, less) {
    const blind = o === 'blind'; if (blind) o = G.OPPONENTS[Math.floor(Math.random() * G.OPPONENTS.length)].id;
    const g = G.newGame(sc, o, seed);
    M = { g, blind, guess: null, s: G.startState(g), plies: [], draft: g.sc.issues.map(() => 0), say: 'none', sayI: 1, asked: {}, talk: null, retry: false, lesson: less || null };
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
  const at = (i, k) => { const n = M.g.sc.issues[i].labels.length - 1; return `calc(var(--thumb)/2 + (100% - var(--thumb))*${(k / n).toFixed(4)})`; };
  /* How the opponent looks after the last exchange. Only shows what their words already say. */
  function mood() {
    const s = M.s; if (!M.plies.length) return 'calm';
    if (s.status === 'deal') return 'happy';
    if (s.status === 'left' || s.warned || ['insult', 'caughtFinal', 'caughtClaim'].includes(s.note)) return 'cross';
    if (s.bluffed) return 'sly';
    const m = s.mine; return m.length > 1 && M.plies[M.plies.length - 1].mv.t === 'offer' && M.g.my[m[m.length - 2]] - M.g.my[m[m.length - 1]] > .12 * M.g.joint ? 'happy' : 'calm';
  }
  const portrait = md => G.face(M.blind && !M.guess ? 'hidden' : M.g.opp.id, md);

  const SAY = [['none', 'Say nothing'], ['final', '“Final offer.”'], ['priority', '“This matters most to me.”'], ['alt', '“I have an alternative.”'], ['over', '“I have a great one.” (a lie)']];
  const ASK = [['most', 'What matters most?'], ['least', 'What matters least?'], ['alt', 'Got another offer?']];

  function match() {
    const { g, s } = M, sc = g.sc, last = s.r > g.R, solo = g.nI === 1, less = lessonOf(M), asked = !!M.asked[s.r];
    M.vmax = Math.max(...g.myVal.map(v => Math.max(...v)));
    show(`${less ? `<p class="goal"><span class="wrap">Goal: ${esc(less.goal)}</span></p>` : ''}<div class="posts"><div class="wrap bar"><div class="ttl">${G.dealArt(sc.id)}<div><h1>${esc(sc.name)}</h1><p>You are the ${esc(sc.you)}. ${solo ? `Never pay over ${G.inr(120000 - g.myBat)}.` : ''}</p></div></div>
      <div class="rounds"><b>${last ? 'Time is up' : 'Round ' + s.r + ' of ' + g.R}</b><div class="melting" aria-hidden="true">${Array.from({ length: g.R }, (_, i) => `<i class="${i + 1 < s.r ? 'on' : i + 1 === s.r ? 'now' : ''}" style="height:${(Math.pow(g.delta, i) * 46).toFixed(1)}px"></i>`).join('')}</div></div></div>
      <div class="ring"><div class="wrap"><div class="ends"><div>Your offer</div><div><span>Best for you</span><span>Worst for you</span></div><div>They ask</div></div>${sc.issues.map((is, i) => `<div class="rope" data-i="${i}"><div class="cell mine"><h3>${esc(is.name)}</h3><b class="pickl"></b><div class="worthbar" title="What this term is worth to you"></div></div><div class="track"></div><div class="cell them"></div></div>`).join('')}</div></div>
      <div class="wrap"><div class="gauge" id="gauge"></div></div>
      <div class="wrap corners"><section class="corner b" aria-label="Your corner"><p class="sum" id="sum"></p><p class="sub" id="sub" aria-live="polite"></p>
        ${last ? '<p class="sub">No rounds left. Take their offer or walk.</p>' : `${s.standing || s.mine.length ? `<div class="tools">${s.standing && !solo ? '<button class="btn sm" id="swap" title="Finds a package worth the same to you that sits nearer to what they asked for">Same for me, nicer for them</button>' : ''}${s.standing ? '<button class="btn sm" id="copy">Copy theirs</button>' : ''}${s.mine.length ? '<button class="btn sm" id="back">My last offer</button>' : ''}</div>` : ''}
        <fieldset class="chips"><legend>Say with it</legend>${SAY.filter(x => !solo || x[0] !== 'priority').map(x => `<label><input type="radio" name="say" value="${x[0]}"${M.say === x[0] ? ' checked' : ''}><span>${x[1]}</span></label>`).join('')}</fieldset>${solo ? '' : `<fieldset class="chips" id="sayi" hidden><legend>Which one?</legend>${sc.issues.map((x, i) => x.price ? '' : `<label><input type="radio" name="sayi" value="${i}"${M.sayI === i ? ' checked' : ''}><span>${esc(x.name)}</span></label>`).join('')}</fieldset>`}
        <div class="acts"><button class="btn blue" id="send" data-touch>Send offer</button>${s.r === 1 ? '<button class="btn" id="pass">Let them open</button>' : ''}</div>`}</section>
      <section class="corner t" aria-label="Their corner"><div class="talk"><figure data-solid data-face="${M.blind ? 'hidden' : g.opp.id}" data-mood="${mood()}">${portrait(mood())}<figcaption>${M.blind ? esc(sc.theirName) : esc(g.opp.name)}</figcaption></figure><p class="quote">${esc(M.talk || (M.blind ? 'Make me an offer.' : g.opp.line))}</p></div>
        ${last ? '' : `<div class="chips asks"><p>${asked ? 'Ask again next round' : 'Ask one thing. They may lie.'}</p>${ASK.filter(q => !solo || q[0] === 'alt').map(q => `<button class="ask${asked && M.asked[s.r].q === q[0] ? ' used' : ''}" data-q="${q[0]}"${asked ? ' disabled' : ''}>${q[1]}</button>`).join('')}</div>`}
        <div class="acts"><button class="btn red" data-touch id="accept"${s.standing ? '' : ' disabled'}>Accept their offer</button><button class="btn" id="walk">Walk away</button></div></section></div>
      ${last ? '' : '<div class="dock"><span id="dsum"></span><button class="btn blue" id="dsend">Send offer</button></div>'}<div class="wrap"><details class="log"${M.logOpen ? ' open' : ''}><summary>What was said</summary>${log()}</details></div></div>`, 'match');
    $$('.rope').forEach(r => rope(r, +r.dataset.i, last)); totals();
    on('#dsend', () => $('#send').click());
    on('#send', () => { const say = M.say === 'none' ? null : M.say === 'final' ? { t: 'final' } : M.say === 'priority' ? { t: 'priority', i: M.sayI } : { t: 'alt', over: M.say === 'over' }; go({ t: 'offer', d: draftD(), say }); });
    on('#pass', () => go({ t: 'pass' })); on('#accept', () => go({ t: 'accept' })); on('#walk', () => go({ t: 'walk' }));
    on('#copy', () => set(G.decode(g, s.standing.d))); on('#back', () => set(G.decode(g, s.mine[s.mine.length - 1])));
    on('#swap', () => { const d = closer(); if (d === draftD()) $('#sub').textContent = 'Nothing nicer for them is worth this much to you.'; else set(G.decode(g, d)); });
    const vis = () => { const e = $('#sayi'); if (e) e.hidden = M.say !== 'priority'; }; vis();
    $$('[name=say]').forEach(e => e.addEventListener('change', () => { M.say = e.value; vis(); }));
    $$('[name=sayi]').forEach(e => e.addEventListener('change', () => { M.sayI = +e.value; }));
    $$('button.ask').forEach(b => b.addEventListener('click', () => { const a = G.ask(g, s, b.dataset.q); M.asked[s.r] = { q: b.dataset.q, mode: a.mode, text: G.answer(g, a, M.blind) }; M.talk = M.asked[s.r].text; live.textContent = M.talk; save(); redraw(); }));
    $('.log').addEventListener('toggle', e => { if (M) M.logOpen = e.target.open; });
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
    const v = g.myVal[i], w = x => (x / M.vmax * 100).toFixed(1) + '%';
    $('.pickl', el).textContent = is.labels[k];
    $('.worthbar', el).innerHTML = `<span><i class="full" style="width:${w(Math.max(...v))}"></i><i class="mine" style="width:${w(v[k])}"></i>${a === null ? '' : `<i class="tk" style="left:${w(v[a])}"></i>`}</span><em>${money(v[k])}</em>`;
    $('.them', el).innerHTML = a === null ? '<span class="none">?</span>' : `<b${a <= k ? ' class="met"' : ''}>${esc(is.labels[a])}</b>${a === k ? '<p>agreed</p>' : a < k ? '<p>you can have this</p>' : ''}`;
  }

  /* One line of money. Zero is the walk-away. What time has already melted is hatched on the right. */
  function gauge(x, ask, px, pask) {
    const { g, s } = M, el = $('#gauge'), hi = Math.max(...g.my), lo = -Math.max(.18 * hi, Math.min(.5 * hi, Math.max(-x, -(ask === null ? 0 : ask), 0) * 1.1)), P = v => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)), z = P(0), m = P(now(hi));
    const pin = (cls, v, who, pos) => { const p = P(pos).toFixed(2); return `<div class="pin ${cls}" style="left:${p}%"></div><div class="flag ${cls}" style="left:${p}%;transform:translateX(-${p}%)">${who} <b>${plus(v)}</b></div>`; };
    const html = `<div class="line"><i class="bad" style="width:${z}%"></i><i class="good" style="left:${z}%;width:${m - z}%"></i>${m < 99.9 ? `<i class="gone" style="left:${m}%"></i>` : ''}</div><div class="zero" style="left:${z}%"></div>${pin('b', x, 'You ask', px)}${ask === null ? '' : pin('t', ask, 'They offer', pask)}<span class="zl" style="left:0;width:${z}%">Walk</span>${s.r > 2 ? `<span class="ml">Melted by time: ${pct(1 - Math.pow(g.delta, Math.min(s.r, g.R) - 1))}</span>` : ''}`;
    el.innerHTML = html; el.setAttribute('role', 'img'); el.setAttribute('aria-label', `Your offer is worth ${money(x)} against your walk-away.${ask === null ? '' : ` Theirs is worth ${money(ask)} to you.`}`);
  }
  function totals() {
    const { g, s } = M, x = g.my[draftD()], nx = now(x), ask = s.standing ? G.decay(g, g.my[s.standing.d], s.standing.r) : null;
    /* Both pins have weight: they swing to their new place and settle. */
    if (!springs.length) { M.pb = M.pb === undefined ? nx : M.pb; M.pt = M.pt === undefined || M.pt === null ? ask : M.pt; const run = (k, stiffness, damping) => Amogh.spring({ from: M[k], to: M[k], stiffness, damping, onUpdate: v => { if (!M || !$('#gauge')) return; M[k] = v; gauge(M.nx, M.ask, M.pb, M.pt); } }); springs = [run('pb', 210, 15), run('pt', 90, 10)]; }
    M.nx = nx; M.ask = ask; gauge(nx, ask, M.pb, M.pt); springs[0].to(nx); if (ask !== null) springs[1].to(ask);
    $('#sum').innerHTML = `<b>${plus(nx)}</b> ${nx < 0 ? 'worse than walking' : 'for you'}`; $('#sum').classList.toggle('neg', nx < 0);
    if ($('#dsum')) $('#dsum').textContent = plus(nx) + (nx < 0 ? ', worse than walking' : ' for you');
    let t = s.mine.length || s.r > g.R ? '' : 'Drag the blue handles.';
    if (s.mine.length && s.r <= g.R) { const p = g.my[s.mine[s.mine.length - 1]] - x; t = Math.abs(p) < 1 ? 'Same value as your last offer' : p > 0 ? `You give up ${money(p)} more` : `You ask for ${money(-p)} more`; }
    $('#sub').textContent = t;
  }
  function log() {
    if (!M.plies.length) return '<p class="mute">Nothing yet.</p>';
    const g = M.g;
    return '<ol>' + M.plies.map(p => { const a = M.asked[p.s.r]; return `<li><b>Round ${Math.min(p.s.r, g.R)}</b>${a ? `<p class="t">${esc(a.text)}</p>` : ''}<p>${p.mv.t === 'offer' ? esc(G.cap(G.package_(g, p.mv.d))) + '.' : p.mv.t === 'pass' ? 'You asked them to open.' : p.mv.t === 'accept' ? 'You accepted.' : 'You walked away.'}</p><p class="t">${esc(G.reply(g, p.s, p.mv, p.n, M.blind))}</p></li>`; }).join('') + '</ol>';
  }
  function go(mv) {
    const s = M.s, n = G.step(M.g, s, mv); M.plies.push({ s, mv, n }); M.s = n; M.talk = G.reply(M.g, s, mv, n, M.blind); M.say = 'none'; live.textContent = M.talk; save();
    if (n.status === 'open') { redraw(); return; }
    show(`<div class="posts over">${portrait(mood())}<p class="big">${n.status === 'deal' ? 'Deal signed' : n.status === 'left' ? 'They left' : 'You walked away'}</p><p class="quote bye">${esc(M.talk)}</p></div>`, 'match'); top();
    setTimeout(() => { M.a = G.analyse(M.g, M.plies); if (!M.retry) { const L = {}; for (const k in M.a.leaks) L[k] = M.a.leaks[k] / (M.a.reachable || 1); const rec = store.get('rec', []); rec.unshift({ sc: M.g.sc.id, opp: M.g.opp.id, cap: Math.max(0, M.a.capture), leaks: L }); store.set('rec', rec.slice(0, 40)); } M.sel = undefined; score(); top(); }, 900);
  }

  /* ---------- scorecard ---------- */
  function lessonResult() {
    const L = lessonOf(M); if (!L || (L.needsGuess && !M.guess)) return '';
    const i = G.LESSONS.indexOf(L), met = L.pass(M), ok = met && !M.retry, done = store.get('done', []);
    if (ok && !done.includes(L.id)) store.set('done', done.concat(L.id));
    const all = G.LESSONS.every(l => store.get('done', []).includes(l.id));
    return `<section class="result ${ok ? 'ok' : ''}"><div class="wrap"><div class="bill">${G.lessonArt(L.id)}<div><p class="big">${ok ? all ? 'You passed the whole course' : 'Lesson ' + (i + 1) + ' passed' : met ? 'Goal met on a replay' : 'Not yet'}</p><p>${met && !ok ? 'Do it on new cards to pass.' : 'Goal: ' + esc(L.goal) + '.'}</p></div></div><div class="acts">${ok && i < G.LESSONS.length - 1 ? `<button class="btn solid" data-l="${i + 1}">Go to lesson ${i + 2}</button>` : ''}${ok ? '' : '<button class="btn solid" id="retry">Try again, new cards</button>'}<button class="btn" data-l="${i}">Back to the lesson</button></div></div></section>`;
  }
  /* How the whole gain was divided: blue to you, red to them, hatched to nobody. */
  function pie(mine, theirs, joint) {
    const a = Math.max(0, mine), b = Math.max(0, theirs), n = Math.max(0, joint - a - b), w = v => (v / Math.max(joint, a + b) * 100).toFixed(2);
    return `<div class="pie" role="img" aria-label="You ${money(a)}, them ${money(b)}, nobody ${money(n)}"><i class="b" style="width:${w(a)}%"></i><i class="t" style="width:${w(b)}%"></i><i class="x" style="width:${w(n)}%"></i></div><p class="pk"><span class="b">You ${money(mine)}</span><span class="t">Them ${money(b)}</span>${n > .005 * joint ? `<span class="x">Nobody ${money(n)}</span>` : ''}</p>`;
  }
  const arrow = '<svg class="ar" viewBox="0 0 28 14" aria-label="to"><path d="M1 7H24M18 1.500L25 7L18 12.500" fill="none" stroke="#0F1720" stroke-width="2.500"/></svg>';
  const diff = rows => `<ul class="diff">${rows.map(d => `<li><span>${esc(d.name)}</span>${d.from ? `<s>${esc(d.from)}</s>${arrow}` : ''}<b class="${d.up ? 'up' : 'dn'}">${esc(d.to)}</b></li>`).join('')}</ul>`;

  function score() {
    const { g, a, plies } = M, e = a.end, sc = g.sc, cap = Math.max(0, a.capture), hidden = M.blind && !M.guess;
    const head = e.status === 'deal' ? (a.got >= 0 ? `You kept ${money(a.got)} of ${money(a.reachable)}` : `You signed ${money(-a.got)} below your walk-away`) : a.reachable > 0 ? `${e.status === 'left' ? 'They left' : 'You walked'}. ${money(a.reachable)} was there to win` : 'You were right to walk';
    const L = Object.entries(a.leaks).sort((x, y) => y[1] - x[1])[0], lk = L && L[1] > .02 * a.reachable ? G.LEAKS[L[0]] : null;
    const worst = a.turns.reduce((b, t, i) => t.cost > a.turns[b].cost ? i : b, 0), sel = M.sel === undefined ? worst : M.sel, h = v => (Math.max(0, v) / (a.reachable || 1) * 100).toFixed(2);
    const md = e.status === 'deal' ? (a.theirs > a.got ? 'happy' : 'calm') : e.status === 'left' ? 'cross' : 'calm';
    show(`${lessonResult()}<div class="posts"><div class="wrap score"><p class="big pct">${pct(cap)}</p><div><h1>${head}</h1>
      <div class="who2x">${G.face('you', cap >= .5 ? 'happy' : 'cross')}<div>${pie(a.got, a.theirs, g.joint)}</div>${portrait(md)}</div>
      ${e.status === 'deal' ? `<ul class="terms">${sc.issues.map((is, i) => `<li><span>${esc(is.name)}</span><b>${esc(is.labels[g.opt[i][e.deal]])}</b></li>`).join('')}</ul>` : ''}
      <details class="more"><summary>What does ${pct(cap)} mean?</summary><p>It is your share of the most you could have gained in this match, playing with their cards face up. Nobody reaches 100% without seeing the cards. Above 55% is solid.${M.retry ? ' This was a replay, so it does not count in your record.' : ''}</p></details></div></div>
    <div class="wrap">
    ${hidden ? `<section class="sec"><h2>Who was it?</h2><div class="tiles guess">${G.OPPONENTS.map(o => `<button class="tile" data-g="${o.id}">${G.face(o.id)}<b>${o.name}</b></button>`).join('')}</div></section>` : ''}
    <section class="sec"><h2>Where the money went</h2><div class="key"><span><i class="kb"></i>Still winnable</span><span><i class="kx"></i>Lost on that move</span><span class="mute">Tap a round</span></div>
      <ol class="fall">${a.turns.map((t, i) => `<li><button type="button" data-t="${i}" aria-label="${t.r > g.R ? 'Last call' : 'Round ' + t.r}: ${money(t.after)} still winnable, ${money(t.cost)} lost"><span class="colm"><i class="keep" style="height:${h(t.after)}%"></i>${t.cost > .01 * a.reachable ? `<i class="lost" style="bottom:${h(t.after)}%;height:${h(Math.min(t.cost, a.reachable - Math.max(0, t.after)))}%"></i>` : ''}${t.small ? `<em style="bottom:${Math.min(100, +h(t.after) + +h(Math.min(t.cost, a.reachable)))}%">−${money(t.cost)}</em>` : ''}</span><b>${t.r > g.R ? 'End' : t.r}</b></button></li>`).join('')}</ol><div class="turn" aria-live="polite"></div></section>
    <section class="sec"><h2>Every deal there was</h2><div class="mapgrid"><div><div class="map"><canvas id="map" role="img" aria-label="Map of all possible deals with the offers made by both sides"></canvas><div class="tip"></div></div><div class="key"><span><i class="kb"></i>You</span><span><i class="kt"></i>Them</span>${e.status === 'deal' ? '<span><i class="kd"></i>Signed</span>' : ''}<span><i class="kn"></i>Balanced deal</span><span><i class="kl"></i>No waste</span>${calm ? '' : '<button class="btn sm" id="play">Play it back</button>'}</div></div><div>${mapSide()}</div></div></section>
    <section class="sec"><h2>Their cards, face up</h2><p class="mute">Give where red is longer. Hold where blue is longer.</p>${cards()}${talkText()}</section>
    ${hidden ? '' : `<section class="sec foe">${G.face(g.opp.id, 'calm')}<div><h2>${M.blind ? (M.guess === g.opp.id ? 'Right, it was ' : 'It was ') + g.opp.name : 'How to beat ' + g.opp.name}</h2><p>${esc(g.opp.beat)}</p><details class="more"><summary>How it thinks</summary><p>${esc(g.opp.how)}</p><p class="mute">${esc(g.opp.math)}</p></details></div></section>`}
    </div></div>
    <div class="next"><div class="wrap"><div><p class="big">${lk ? 'Biggest leak: ' + lk.name.toLowerCase() : 'Nothing big leaked'}</p><p>${lk ? lk.tip : 'Try a harder opponent, or a hidden one.'}</p></div><div class="acts"><button class="btn solid" id="again">Rematch, same cards</button><button class="btn" id="fresh">New cards</button><button class="btn" id="home">Choose another match</button></div></div></div>`, 'score');
    on('#again', () => { const b = M.blind && hidden; begin(sc.id, g.opp.id, g.seed, M.lesson); M.retry = true; M.blind = b; save(); match(); });
    const fresh = () => begin(sc.id, M.blind ? 'blind' : g.opp.id, newSeed(), M.lesson);
    on('#fresh', fresh); on('#retry', fresh); on('#home', () => { home(); top(); });
    $$('[data-l]').forEach(b => b.addEventListener('click', () => lesson(+b.dataset.l)));
    $$('[data-t]').forEach(b => b.addEventListener('click', () => turn(+b.dataset.t)));
    $$('[data-g]').forEach(b => b.addEventListener('click', () => { M.guess = b.dataset.g; const y = window.scrollY; score(); window.scrollTo(0, y); live.textContent = 'It was ' + g.opp.name; }));
    turn(sel); map();
  }
  function turn(i) {
    const { g, a, plies } = M, t = a.turns[i], x = G.explain(g, plies[i], t, money); M.sel = i;
    $$('[data-t]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.t === i));
    $('.turn').innerHTML = `<div><h3>${t.r > g.R ? 'Last call' : 'Round ' + t.r}</h3><p class="big">${t.small ? '−' + money(t.cost) : 'No real cost'}</p>${t.small && t.why ? `<p>${G.LEAKS[t.why].name}</p>` : ''}</div><div><p>${esc(x.what)}</p>${t.small ? `<p class="bt">${esc(x.better)}${x.diff.length ? ':' : '.'}</p>${x.diff.length ? diff(x.diff) : ''}` : ''}</div>${t.r <= g.R ? '<button class="btn" data-r="' + i + '">Replay from here</button>' : ''}`;
    on('[data-r]', () => { M.s = plies[i].s; M.plies = plies.slice(0, i); M.retry = true; for (const r in M.asked) if (+r >= M.s.r) delete M.asked[r]; const p = M.plies[i - 1]; M.talk = p ? G.reply(g, p.s, p.mv, p.n, M.blind) : null; M.draft = M.s.mine.length ? G.decode(g, M.s.mine[M.s.mine.length - 1]) : g.sc.issues.map(() => 0); M.guess = null; M.a = null; mark('#match'); save(); match(); top(); });
  }
  function mapSide() {
    const { g, a } = M, out = [], e = a.end;
    if (e.status === 'deal') {
      const t = a.trade;
      if (t && t.gain > .01 * g.joint) out.push(`<h3>The trade you both missed</h3>${diff(G.changes(g, e.deal, t.d))}<p class="pk"><span class="b">You +${money(t.gain)}</span><span class="t">Them ${t.theirs > 1 ? '+' + money(t.theirs) : 'lose nothing'}</span></p>`);
      else out.push('<h3>No trade was left to make</h3><p>Nothing could have helped you without hurting them.</p>');
      const both = []; for (let i = 0; i < g.nI; i++) if (g.flipped[i] && g.opt[i][e.deal] !== 0) both.push(g.sc.issues[i].name.toLowerCase());
      if (both.length) out.push(`<p>You both wanted the same ${G.list(both)}, and signed something else.</p>`);
    }
    if (a.nash >= 0) out.push(`<h3>The balanced deal, if signed in round 1</h3>${pie(g.my[a.nash], g.op[a.nash], g.joint)}<details class="more"><summary>What is in it?</summary><p>${esc(G.cap(G.package_(g, a.nash)))}. It makes the two gains, multiplied together, as large as they can be. This is Nash’s rule.</p></details>`);
    return out.join('');
  }
  /* What each term was worth over its whole range, back to back. */
  function cards() {
    const { g, a } = M, e = a.end, d = e.status === 'deal' ? e.deal : null, mx = v => Math.max(...v), top = Math.max(...g.myVal.map(mx), ...g.opVal.map(mx));
    return `<ul class="deck">${g.sc.issues.map((is, i) => { const m = mx(g.myVal[i]), o = mx(g.opVal[i]); return `<li><div class="l"><em>${money(m)}</em><i style="width:${(m / top * 100).toFixed(1)}%"></i></div><div class="c"><b>${esc(is.name)}</b>${g.flipped[i] ? '<span>you both want ' + esc(is.labels[0].toLowerCase()) + '</span>' : d === null ? '' : `<span>${esc(is.labels[g.opt[i][d]])}</span>`}</div><div class="rr"><i style="width:${(o / top * 100).toFixed(1)}%"></i><em>${money(o)}</em></div></li>`; }).join('')}</ul>`;
  }
  function talkText() {
    const out = Object.values(M.asked).filter(x => x.mode === 'lie').map(x => [x.text, 'A lie']).concat(M.a.bluffs.map(r => ['Final offer.', 'A bluff, round ' + r]));
    return out.length ? `<ul class="lies">${out.map(x => `<li>${portrait('sly')}<p class="quote">${esc(x[0])}</p><b>${x[1]}</b></li>`).join('')}</ul>` : '';
  }

  /* The map of all deals, drawn on canvas because there can be 7,500 dots. */
  function map() {
    const { g, a, plies } = M, c = $('#map'), W = 720, H = 520, dpr = Math.min(2, window.devicePixelRatio || 1), x = c.getContext('2d'), pad = { l: 26, r: 18, t: 18, b: 30 };
    c.width = W * dpr; c.height = H * dpr;
    const J = g.joint, pts = a.end.mine.concat(a.end.theirs), lo = v => Math.max(Math.min(-.35 * J, ...v), -1.6 * J), hi = v => Math.min(Math.max(1.15 * J, ...v), 2.4 * J);
    const X0 = lo(pts.map(d => g.op[d])), X1 = hi(pts.map(d => g.op[d])) * 1.04, Y0 = lo(pts.map(d => g.my[d])), Y1 = hi(pts.map(d => g.my[d])) * 1.04;
    const cl = (v, p, q) => Math.max(p, Math.min(q, v)), px = v => pad.l + (cl(v, X0, X1) - X0) / (X1 - X0) * (W - pad.l - pad.r), py = v => H - pad.b - (cl(v, Y0, Y1) - Y0) / (Y1 - Y0) * (H - pad.t - pad.b);
    const inn = d => g.op[d] >= X0 && g.op[d] <= X1 && g.my[d] >= Y0 && g.my[d] <= Y1;
    const halo = (t, X, Y, al) => { x.textAlign = al || 'left'; x.lineWidth = 4; x.strokeStyle = '#F7F9FA'; x.strokeText(t, X, Y); x.fillStyle = '#0F1720'; x.fillText(t, X, Y); };
    const path = (ds, col, round) => { x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); ds.forEach((d, i) => i ? x.lineTo(px(g.op[d]), py(g.my[d])) : x.moveTo(px(g.op[d]), py(g.my[d]))); x.stroke(); ds.forEach(d => { const X = px(g.op[d]), Y = py(g.my[d]); x.beginPath(); round ? x.arc(X, Y, 5.5, 0, 7) : x.rect(X - 5, Y - 5, 10, 10); x.fillStyle = col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#F7F9FA'; x.stroke(); }); };
    /* The parts that never change are drawn once and kept. */
    const base = document.createElement('canvas'); base.width = c.width; base.height = c.height;
    { const y = base.getContext('2d'); y.scale(dpr, dpr);
      y.fillStyle = '#FFF3C9'; y.fillRect(px(0), pad.t, W - pad.r - px(0), py(0) - pad.t);
      y.fillStyle = 'rgba(76,88,100,' + (g.N > 1000 ? .22 : .5) + ')'; const rad = g.N > 1000 ? 1.3 : 3;
      for (let d = 0; d < g.N; d++) if (inn(d)) { y.beginPath(); y.arc(px(g.op[d]), py(g.my[d]), rad, 0, 7); y.fill(); }
      y.strokeStyle = '#0F1720'; y.lineWidth = 1; y.beginPath(); y.moveTo(px(0), pad.t); y.lineTo(px(0), H - pad.b); y.moveTo(pad.l, py(0)); y.lineTo(W - pad.r, py(0)); y.stroke();
      y.lineWidth = 2.5; y.beginPath(); let pen = false; a.frontier.forEach(d => { if (!inn(d)) { pen = false; return; } pen ? y.lineTo(px(g.op[d]), py(g.my[d])) : y.moveTo(px(g.op[d]), py(g.my[d])); pen = true; }); y.stroke(); }
    const seq = []; plies.forEach(p => { if (p.mv.t === 'offer') seq.push('m'); if (p.n.theirs.length > p.s.theirs.length) seq.push('t'); }); if (a.end.status === 'deal') seq.push('d');
    /* The canvas shrinks to fit a phone, so its labels grow to stay at least 11px on screen. */
    const k = Math.max(1, 11 / 14 * W / (c.clientWidth || W));
    const draw = n => {
      const now = seq.slice(0, n), m = now.filter(v => v === 'm').length, t = now.filter(v => v === 't').length;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.drawImage(base, 0, 0); x.scale(dpr, dpr);
      if (a.nash >= 0) { x.beginPath(); x.arc(px(g.op[a.nash]), py(g.my[a.nash]), 9, 0, 7); x.fillStyle = '#F7F9FA'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#0F1720'; x.stroke(); }
      path(a.end.mine.slice(0, m), '#1540BF'); path(a.end.theirs.slice(0, t), '#C4202B', true);
      if (now.includes('d')) { x.save(); x.translate(px(g.op[a.end.deal]), py(g.my[a.end.deal])); x.rotate(Math.PI / 4); x.fillStyle = '#F2B705'; x.strokeStyle = '#0F1720'; x.lineWidth = 2.5; x.fillRect(-7, -7, 14, 14); x.strokeRect(-7, -7, 14, 14); x.restore(); }
      x.font = '600 ' + 14 * k + 'px Archivo, Arial, sans-serif'; halo('You win more', pad.l, pad.t - 6 + 14 * k); halo('They win more', W - pad.r, H - 9, 'right'); halo('Your walk-away', pad.l, py(0) + 3 + 14 * k);
      x.save(); x.translate(px(0) - 7, H - pad.b - 4); x.rotate(-Math.PI / 2); halo('Their walk-away', 0, 0); x.restore();
    };
    draw(seq.length);
    on('#play', () => { clearInterval(playing); let n = 0; draw(0); playing = setInterval(() => { draw(++n); if (n >= seq.length) clearInterval(playing); }, 420); });
    const tip = $('.tip'), box = $('.map');
    const move = ev => {
      const r = c.getBoundingClientRect(), mx = (ev.clientX - r.left) / r.width * W, my = (ev.clientY - r.top) / r.height * H; let b = -1, bv = 500;
      const test = (d, bonus) => { const q = (px(g.op[d]) - mx) ** 2 + (py(g.my[d]) - my) ** 2 - bonus; if (q < bv) { bv = q; b = d; } };
      for (let d = 0; d < g.N; d++) if (inn(d)) test(d, 0); pts.forEach(d => test(d, 100)); if (a.nash >= 0) test(a.nash, 120);
      if (b < 0) { tip.style.display = 'none'; return; }
      tip.innerHTML = `<b>You ${money(g.my[b])}</b><b>Them ${money(g.op[b])}</b>${g.sc.issues.map((is, i) => `<span>${esc(is.name)}</span><span>${esc(is.labels[g.opt[i][b]])}</span>`).join('')}`; tip.style.display = 'grid';
      const X = ev.clientX - r.left, Y = ev.clientY - r.top; tip.style.left = cl(X + 14, 0, Math.max(0, box.clientWidth - tip.offsetWidth)) + 'px'; tip.style.top = (Y > r.height / 2 ? Y - tip.offsetHeight - 12 : Y + 16) + 'px';
    };
    c.addEventListener('pointermove', move); c.addEventListener('pointerdown', move); c.addEventListener('pointerleave', () => { tip.style.display = 'none'; });
  }
  window.addEventListener('popstate', () => { route(); });
  route();
})(globalThis.NG);
