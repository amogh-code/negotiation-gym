/* The five deals and seven opponents. Every option carries a rupee value for each side.
   `me` and `them` are base values with 0 at the worst option. Each match multiplies
   the non-price issues by a hidden scale, so priorities differ from match to match.
   Options are listed from best for the player to worst for the player. */
(function (G) {
  const range = (a, b, step) => { const o = []; for (let x = a; step > 0 ? x <= b + 1e-9 : x >= b - 1e-9; x += step) o.push(+x.toFixed(4)); return o; };
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const price = (id, name, vals, label, slope) => {
    const best = vals[0], worst = vals[vals.length - 1];
    return { id, name, price: true, labels: vals.map(label),
      me: vals.map(v => Math.abs(v - worst) * slope), them: vals.map(v => Math.abs(v - best) * slope) };
  };
  const issue = (id, name, labels, meMax, meCurve, themMax, themCurve, extra) => Object.assign(
    { id, name, labels, me: meCurve.map(x => x * meMax), them: themCurve.map(x => x * themMax) }, extra || {});

  G.SCENARIOS = [
    {
      id: 'bike', name: 'Second-hand motorbike', size: 'Price only',
      you: 'buyer', them: 'seller', theirName: 'The seller',
      brief: 'A three-year-old bike you like. Only the price is open. A similar bike across town is your fallback.',
      teaches: 'Opening, holding and closing, with nothing to trade.',
      unit: 1000, batMe: 18000, batThem: 14000, jit: 4000, minJoint: 11000,
      issues: [price('price', 'Price', range(70000, 120000, 1000), inr, 1)]
    },
    {
      id: 'flat', name: 'Renting a flat', size: 'Five terms',
      you: 'tenant', them: 'owner', theirName: 'The owner',
      brief: 'An 11-month lease. You have a second flat you could take, a little further out.',
      teaches: 'Trading small comforts against rent.',
      unit: 1000, batMe: 155000, batThem: 160000, jit: 18000, minJoint: 80000,
      issues: [
        price('rent', 'Monthly rent', range(35000, 60000, 1000), inr, 11),
        issue('deposit', 'Deposit', ['2 months', '4 months', '6 months', '8 months', '10 months'], 40000, [1, .8, .5, .22, 0], 30000, [0, .35, .65, .85, 1]),
        issue('lock', 'Lock-in period', ['None', '3 months', '6 months', '11 months'], 30000, [1, .75, .4, 0], 45000, [0, .3, .65, 1]),
        issue('repairs', 'Painting and repairs', ['Owner pays', 'Split evenly', 'You pay'], 45000, [1, .5, 0], 25000, [0, .55, 1]),
        issue('movein', 'Move-in date', ['This week', 'In two weeks', 'Next month'], 20000, [1, .55, 0], 32000, [0, .5, 1], { flip: .5 })
      ]
    },
    {
      id: 'freelance', name: 'Freelance project', size: 'Five terms',
      you: 'freelancer', them: 'client', theirName: 'The client',
      brief: 'A brand and website build. Another client would take the same weeks if this falls through.',
      teaches: 'Protecting scope while the fee gets all the attention.',
      unit: 1000, batMe: 205000, batThem: 212000, jit: 25000, minJoint: 110000,
      issues: [
        price('fee', 'Fee', range(500000, 150000, -12500), inr, 1),
        issue('deadline', 'Delivery', ['10 weeks', '8 weeks', '6 weeks', '5 weeks', '4 weeks'], 60000, [1, .85, .5, .25, 0], 90000, [0, .3, .65, .85, 1]),
        issue('revisions', 'Revision rounds', ['One', 'Two', 'Three', 'Unlimited'], 70000, [1, .8, .55, 0], 35000, [0, .45, .7, 1]),
        issue('upfront', 'Paid upfront', ['75%', '50%', '25%', 'Nothing'], 40000, [1, .75, .4, 0], 22000, [0, .3, .6, 1]),
        issue('credit', 'Public credit for you', ['At launch', 'After 6 months', 'Never'], 30000, [1, .5, 0], 36000, [0, .55, 1], { flip: .5 })
      ]
    },
    {
      id: 'job', name: 'Job offer', size: 'Five terms',
      you: 'candidate', them: 'hiring manager', theirName: 'The hiring manager',
      brief: 'They want you and you want the role. You hold a written offer from another company.',
      teaches: 'Finding what the salary number hides.',
      unit: 5000, batMe: 800000, batThem: 810000, jit: 100000, minJoint: 420000,
      issues: [
        price('salary', 'Salary', range(30, 18, -.5), v => '₹' + v + ' L', 100000),
        issue('bonus', 'Joining bonus', ['₹4 L', '₹3 L', '₹2 L', '₹1 L', 'None'], 400000, [1, .75, .5, .25, 0], 320000, [0, .25, .5, .75, 1]),
        issue('remote', 'Days from home', ['4 a week', '3 a week', '2 a week', '1 a week', 'None'], 300000, [1, .9, .65, .3, 0], 150000, [0, .3, .6, .85, 1]),
        issue('start', 'Start date', ['In 3 months', 'In 2 months', 'In 1 month', 'In 2 weeks'], 120000, [1, .8, .45, 0], 300000, [0, .35, .75, 1]),
        issue('team', 'Team', ['Product', 'Platform', 'Support tools'], 110000, [1, .5, 0], 130000, [0, .5, 1], { flip: .5 })
      ]
    },
    {
      id: 'seed', name: 'Seed round', size: 'Five terms',
      you: 'founder', them: 'investor', theirName: 'The investor',
      brief: 'You are raising ₹2 crore. A smaller angel round is your fallback. The percentage is only part of what you give up.',
      teaches: 'Pricing control terms as if they were money.',
      unit: 50000, batMe: 17000000, batThem: 17000000, jit: 2000000, minJoint: 8000000,
      issues: [
        price('equity', 'Equity for ₹2 crore', range(10, 24, .5), v => v + '%', 2000000),
        issue('board', 'Board', ['No seat', 'Observer', 'One seat', 'Two seats'], 6000000, [1, .85, .5, 0], 4000000, [0, .4, .8, 1]),
        issue('liq', 'Liquidation preference', ['1x, simple', '1x, participating', '2x, participating'], 5000000, [1, .5, 0], 7000000, [0, .55, 1]),
        issue('vest', 'Founder vesting', ['Fully vested', '2 years', '4 years'], 4000000, [1, .6, 0], 2500000, [0, .6, 1]),
        issue('close', 'Closing date', ['In 2 weeks', 'In 4 weeks', 'In 8 weeks'], 3000000, [1, .6, 0], 2600000, [0, .5, 1], { flip: .5 })
      ]
    }
  ];

  G.OPPONENTS = [
    { id: 'pleaser', name: 'The Pleaser', line: 'Wants a deal more than a good deal.',
      how: 'Drops most of its demands in the first few rounds, then has little left to give.',
      math: 'Time-based concession curve, conceder shape (Faratin, Sierra and Jennings, 1998).',
      beat: 'Ask high, stay friendly and let two or three rounds pass. Closing in round one is the expensive mistake here.',
      mode: 'time', beta: 2.6, A0: .72, A1: .14, anchor: .1, patience: 5, cheap: 1, honesty: 'honest', roll: true, learn: true },
    { id: 'mirror', name: 'The Mirror', line: 'Gives exactly as much as you give.',
      how: 'Measures what your last move was worth to it, then returns the same amount. Hold still and it holds still.',
      math: 'Tit for tat (Axelrod, 1984), applied to concessions (Faratin and others, 1998).',
      beat: 'Give things that are worth a lot to it and cost you little. It repays the value it receives, not the pain you feel.',
      mode: 'mirror', A0: .85, A1: .14, anchor: .15, patience: 3, cheap: .5, honesty: 'honest', roll: true, learn: true },
    { id: 'wall', name: 'The Wall', line: 'Barely moves until the deadline is close.',
      how: 'Holds its opening for most of the match and gives ground in the last rounds.',
      math: 'Time-based concession curve, Boulware shape (Faratin, Sierra and Jennings, 1998).',
      beat: 'Do not feed it. Make very small moves so it stays at the table, and weigh each round of waiting against the time cost.',
      mode: 'time', beta: .38, A0: 1, A1: .27, anchor: .35, patience: 3, cheap: .15, honesty: 'dodge', exploit: true, roll: false },
    { id: 'judge', name: 'The Judge', line: 'Would rather lose money than be treated unfairly.',
      how: 'Compares your gain with its own. It turns down profitable deals that look lopsided, and greedy openings anger it.',
      math: 'Inequity aversion (Fehr and Schmidt, 1999), the usual account of rejected offers in ultimatum games.',
      beat: 'Open firm but defensible. If it believes your alternative is strong, its idea of a fair split moves toward you.',
      mode: 'fair', A0: .97, A1: .62, alpha: .9, betaF: .35, anchor: .1, patience: 2, cheap: .6, honesty: 'honest', roll: true, learn: true },
    { id: 'bluffer', name: 'The Bluffer', line: 'Says “final offer” when it is not.',
      how: 'Claims false deadlines, false priorities and rival offers. Underneath, it concedes at a steady pace.',
      math: 'Cheap talk: when interests conflict, free messages carry little information (Crawford and Sobel, 1982).',
      beat: 'Watch what it does and ignore what it says. If a “final offer” moved once, the next one will too.',
      mode: 'time', beta: .9, A0: 1, A1: .16, anchor: .35, patience: 99, cheap: .3, honesty: 'lie', bluff: [3, 5], exploit: true, roll: false },
    { id: 'reader', name: 'The Reader', line: 'Works out your limits from your offers.',
      how: 'Holds up to 405 theories about what you want and where you would walk. Each offer you make rules some out.',
      math: 'Bayesian opponent modelling (Hindriks and Tykhonov, 2008).',
      beat: 'Fast concessions tell it your fallback is weak. Move slowly, and tell it your real priorities so it can build you a better package.',
      mode: 'read', phi0: .06, phi1: .46, anchor: .1, patience: 3, cheap: .7, honesty: 'trade', roll: true, learn: true },
    { id: 'theorist', name: 'The Theorist', line: 'Calculates the equilibrium and offers it.',
      how: 'Works out the split two patient bargainers would reach, offers close to that at once, and sees no reason to haggle.',
      math: 'Alternating-offers equilibrium (Rubinstein, 1982), solved on its estimate of your values.',
      beat: 'Its first offers are close to its last. Improve the mix of terms, then sign early, because each round only burns value.',
      mode: 'eq', anchor: .1, patience: 4, cheap: .5, honesty: 'dodge', roll: true, learn: true }
  ];
  G.inr = inr;
})(globalThis.NG = globalThis.NG || {});
