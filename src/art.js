/* Every picture in the gym, drawn as small SVGs from the same few colours. */
(function (G) {
  const K = '#0F1720', W = '#F7F9FA', R = '#C4202B', B = '#1540BF', Y = '#F2B705', S = '#C9D1D9';
  const svg = (vb, body, cls, label) => `<svg class="${cls || ''}" viewBox="${vb}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;
  const P = (d, o) => `<path d="${d}" ${o}/>`, C = (x, y, r, o) => `<circle cx="${x}" cy="${y}" r="${r}" ${o}/>`, Q = (x, y, w, h, o) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${o}/>`;
  const line = (d, w, c) => P(d, `fill="none" stroke="${c || K}" stroke-width="${w || 3.5}" stroke-linecap="round" stroke-linejoin="round"`);

  /* ---------- faces ---------- moods: calm, happy, cross, sly */
  const mouth = (x, y, w, mood, c) => mood === 'happy' ? P(`M${x - w} ${y - 2}Q${x} ${y + w * 1.35} ${x + w} ${y - 2}Z`, `fill="${c || K}"`) : mood === 'cross' ? line(`M${x - w} ${y + 5}Q${x} ${y - 6} ${x + w} ${y + 5}`, 3.5, c) : mood === 'sly' ? line(`M${x - w} ${y + 2}Q${x + 2} ${y + 6} ${x + w} ${y - 5}`, 3.5, c) : line(`M${x - w * .8} ${y}H${x + w * .8}`, 3.5, c);
  const brows = (x, y, gap, mood, c) => mood === 'cross' ? line(`M${x - gap - 7} ${y - 4}L${x - gap + 7} ${y + 3}M${x + gap + 7} ${y - 4}L${x + gap - 7} ${y + 3}`, 3.5, c) : mood === 'happy' ? line(`M${x - gap - 6} ${y}Q${x - gap} ${y - 6} ${x - gap + 6} ${y}M${x + gap - 6} ${y}Q${x + gap} ${y - 6} ${x + gap + 6} ${y}`, 3, c) : mood === 'sly' ? line(`M${x - gap - 6} ${y + 1}H${x - gap + 6}M${x + gap - 6} ${y - 1}Q${x + gap} ${y - 8} ${x + gap + 6} ${y - 2}`, 3, c) : '';
  const eyes = (x, y, gap, r, c) => C(x - gap, y, r, `fill="${c || K}"`) + C(x + gap, y, r, `fill="${c || K}"`);

  const FACE = {
    // Round, eager, hands already up.
    pleaser: m => P('M6 66Q4 48 14 44L20 62ZM94 66Q96 48 86 44L80 62Z', `fill="${Y}" stroke="${K}" stroke-width="3"`) + C(50, 50, 33, `fill="${Y}"`) + C(29, 58, 6, `fill="${R}" opacity=".55"`) + C(71, 58, 6, `fill="${R}" opacity=".55"`) + eyes(50, 44, 12, 4.5) + brows(50, 32, 12, m === 'calm' ? 'happy' : m) + mouth(50, 60, 14, m === 'calm' ? 'happy' : m),
    // A hand mirror: one half is the other half, inverted.
    mirror: m => Q(45, 80, 10, 18, `fill="${K}" rx="3"`) + P('M50 6A32 38 0 0 0 50 86Z', `fill="${W}"`) + P('M50 6A32 38 0 0 1 50 86Z', `fill="${B}"`) + P('M50 6A32 38 0 0 1 50 86A32 38 0 0 1 50 6Z', `fill="none" stroke="${K}" stroke-width="5"`) + C(37, 42, 4.5, `fill="${K}"`) + C(63, 42, 4.5, `fill="${W}"`)
      + `<g clip-path="inset(0 50% 0 0)">${brows(50, 31, 13, m) + mouth(50, 62, 14, m)}</g>` + `<g clip-path="inset(0 0 0 50%)">${brows(50, 31, 13, m, W) + mouth(50, 62, 14, m, W)}</g>`,
    // Bricks.
    wall: m => Q(14, 12, 72, 76, `fill="${R}"`) + line('M14 27H86M14 42H86M14 72H86M38 12V27M64 12V27M26 27V34M76 27V34M24 72V88M50 72V88M74 72V88', 2.5, W) + Q(20, 38, 60, 32, `fill="${R}"`) + Q(28, 41, 14, 7, `fill="${W}"`) + Q(58, 41, 14, 7, `fill="${W}"`) + C(37, 44.5, 3, `fill="${K}"`) + C(63, 44.5, 3, `fill="${K}"`) + line(m === 'cross' ? 'M26 35L43 40M74 35L57 40' : 'M26 38H43M74 38H57', 4) + (m === 'happy' ? line('M38 60Q50 66 62 60', 4) : line('M37 61H63', 4)),
    // Wig, collar, no smile without cause.
    judge: m => P('M28 86H72L62 98H38Z', `fill="${K}"`) + P('M42 84H58L50 99Z', `fill="${W}"`) + [[24, 30], [20, 44], [22, 58], [25, 71], [76, 30], [80, 44], [78, 58], [75, 71], [34, 18], [50, 13], [66, 18]].map(p => C(p[0], p[1], 10, `fill="${W}" stroke="${K}" stroke-width="2.5"`)).join('') + P('M28 34Q50 20 72 34V60Q70 84 50 86Q30 84 28 60Z', `fill="#C9B6E4"`) + eyes(50, 48, 11, 4) + brows(50, 38, 11, m === 'calm' ? 'calm' : m) + (m === 'calm' ? line('M33 39H45M55 39H67', 3) : '') + mouth(50, 69, 11, m),
    // Hat, dark glasses, a card in the band.
    bluffer: m => C(50, 56, 30, `fill="#3E9B78"`) + `<g transform="rotate(14 70 16)">${Q(62, 2, 15, 22, `fill="${W}" stroke="${K}" stroke-width="2"`)}${P('M69.500 7Q75 13 74 15Q72 18 70 15L71 19H68L69 15Q67 18 65 15Q64 13 69.500 7Z', `fill="${K}"`)}</g>` + P('M24 33Q26 8 50 10Q74 8 76 33Z', `fill="${K}"`) + Q(24, 25, 52, 7, `fill="${R}"`) + Q(10, 32, 80, 7, `fill="${K}" rx="3.500"`) + P('M23 47H47V54Q45 62 35 62Q24 62 23 54ZM53 47H77V54Q76 62 65 62Q55 62 53 54Z', `fill="${K}"`) + line('M47 49H53', 3) + (m === 'cross' ? mouth(50, 72, 10, 'cross') : line('M40 74Q52 78 61 69', 3.5)),
    // Glasses that see too much.
    reader: m => P('M20 40Q20 10 50 10Q80 10 80 40L76 30H24Z', `fill="${K}"`) + P('M22 30H78V58Q76 86 50 88Q24 86 22 58Z', `fill="#9CC3F5"`) + P('M20 34Q22 12 50 12Q78 12 80 34Q60 24 50 32Q40 24 20 34Z', `fill="${K}"`) + C(35, 50, 14, `fill="${W}" stroke="${K}" stroke-width="4"`) + C(65, 50, 14, `fill="${W}" stroke="${K}" stroke-width="4"`) + line('M49 50H51', 4) + C(38, 52, 5, `fill="${K}"`) + C(62, 52, 5, `fill="${K}"`) + (m === 'cross' ? line('M24 31L44 37M76 31L56 37', 3.5) : '') + mouth(50, 75, 9, m === 'calm' ? 'sly' : m),
    // A head full of curves.
    theorist: m => P('M50 4Q84 6 80 42Q78 60 68 72Q62 90 50 90Q38 90 32 72Q22 60 20 42Q16 6 50 4Z', `fill="${W}" stroke="${K}" stroke-width="3.500"`) + line('M32 12V36H70', 2.5, B) + line('M34 14Q38 32 68 34', 3, R) + C(46, 27.500, 3.500, `fill="${Y}" stroke="${K}" stroke-width="1.500"`) + eyes(50, 52, 12, 4) + (m === 'cross' || m === 'happy' ? brows(50, 45, 12, m) : line('M32 45H44M56 45H68', 2.5)) + mouth(50, 73, 9, m),
    hidden: () => P('M50 8Q78 8 78 40Q78 62 66 70Q92 76 94 100H6Q8 76 34 70Q22 62 22 40Q22 8 50 8Z', `fill="${K}"`) + `<text x="50" y="54" text-anchor="middle" font-size="42" font-weight="800" fill="${Y}">?</text>`,
    // A plain person for the crowd scenes, and the player.
    person: m => C(50, 50, 40, `fill="${m === 'cross' ? S : m === 'happy' ? Y : W}" stroke="${K}" stroke-width="4"`) + eyes(50, 42, 14, 5.500) + brows(50, 30, 14, m === 'cross' ? 'cross' : 'calm') + mouth(50, 62, 17, m),
    you: m => C(50, 50, 40, `fill="${B}"`) + eyes(50, 42, 14, 5.500, W) + brows(50, 30, 14, m === 'cross' ? 'cross' : 'calm', W) + mouth(50, 62, 17, m, W)
  };
  G.face = (id, mood, label) => svg('0 0 100 100', FACE[id](mood || 'calm'), 'face', label);

  /* ---------- deals ---------- white on blue, or ink on paper through currentColor */
  const c = 'currentColor', L = (d, w) => P(d, `fill="none" stroke="${c}" stroke-width="${w || 5}" stroke-linecap="round" stroke-linejoin="round"`);
  const DEAL = {
    bike: C(24, 58, 16, `fill="none" stroke="${c}" stroke-width="5"`) + C(96, 58, 16, `fill="none" stroke="${c}" stroke-width="5"`) + C(24, 58, 4, `fill="${c}"`) + C(96, 58, 4, `fill="${c}"`) + P('M42 28Q58 20 74 30L70 42H48Z', `fill="${c}"`) + P('M14 32Q26 26 42 32L40 40H24Z', `fill="${c}"`) + L('M24 58L44 40M50 58H72L78 32M96 58L80 16M80 16H70M80 16L90 14') + Q(48, 46, 22, 16, `fill="${c}" rx="3"`) + C(88, 26, 6, `fill="${Y}"`),
    flat: P('M30 12H90V76H30Z', `fill="${c}"`) + [[38, 20], [55, 20], [72, 20], [38, 37], [72, 37], [38, 54], [72, 54]].map((p, i) => Q(p[0], p[1], 11, 10, `fill="${i === 1 || i === 6 ? Y : K}"`)).join('') + Q(54, 52, 13, 24, `fill="${K}"`) + Q(52, 37, 17, 10, `fill="${K}"`) + L('M14 76H106', 5),
    freelance: Q(26, 12, 68, 46, `fill="none" stroke="${c}" stroke-width="5" rx="4"`) + P('M12 64H108L102 74H18Z', `fill="${c}"`) + L('M44 46L56 26L66 40L74 32', 4) + C(76, 24, 5, `fill="${Y}"`),
    job: Q(20, 26, 80, 48, `fill="${c}" rx="5"`) + L('M46 26V16H74V26') + Q(20, 44, 80, 5, `fill="${K}"`) + Q(52, 40, 16, 13, `fill="${Y}"`),
    seed: P('M22 60H98L90 78H30Z', `fill="${c}"`) + L('M60 60V32') + P('M60 40Q34 40 32 16Q58 16 60 40Z', `fill="${c}"`) + P('M60 34Q62 12 88 12Q86 34 60 34Z', `fill="${Y}"`)
  };
  G.dealArt = id => svg('0 0 120 84', DEAL[id], 'art');

  /* ---------- lessons ---------- */
  const LES = {
    walkaway: Q(62, 8, 34, 68, `fill="${W}" stroke="${K}" stroke-width="4"`) + P('M62 8L84 18V84L62 76Z', `fill="${Y}" stroke="${K}" stroke-width="4" stroke-linejoin="round"`) + C(77, 50, 3, `fill="${K}"`) + C(34, 24, 8, `fill="${B}"`) + line('M34 34L32 54L22 72M32 54L44 70M34 38L48 46M34 38L22 48', 5.5, B),
    open: P('M22 34L74 12V68L22 50Z', `fill="${B}"`) + Q(10, 34, 14, 16, `fill="${K}"`) + line('M30 53L36 74H44L40 56', 5) + line('M84 26L98 18M86 40H104M84 54L98 62', 5, R),
    steps: [[14, 62, 30], [46, 52, 20], [70, 45, 13], [88, 40, 9]].map((p, i) => Q(p[0], p[1], p[2], 78 - p[1], `fill="${i ? B : R}"`)).join('') + line('M10 80H110', 4),
    trade: line('M12 28H76M62 14L77 28L62 42M108 62H44M58 48L43 62L58 76', 7, B) + C(22, 62, 11, `fill="${R}"`) + Q(88, 18, 20, 20, `fill="${Y}"`),
    read: line('M12 18Q30 58 108 62', 5, R) + P('M34 34Q60 8 86 34Q60 60 34 34Z', `fill="${W}" stroke="${K}" stroke-width="4"`) + C(60, 34, 9, `fill="${B}"`),
    talk: P('M16 10H104V56H56L38 76V56H16Z', `fill="${W}" stroke="${K}" stroke-width="4.500" stroke-linejoin="round"`) + line('M30 26H76', 6, R) + line('M30 40H90', 6, S),
    fair: line('M60 12V72M40 76H80M24 24H96', 5) + P('M10 48H38Q36 62 24 62Q12 62 10 48Z', `fill="${B}"`) + P('M82 48H110Q108 62 96 62Q84 62 82 48Z', `fill="${R}"`) + line('M24 24L11 48M24 24L37 48M96 24L83 48M96 24L109 48', 3),
    time: line('M34 8H86M34 78H86', 6) + P('M40 10H80Q80 34 62 43Q80 52 80 76H40Q40 52 58 43Q40 34 40 10Z', `fill="${W}" stroke="${K}" stroke-width="4"`) + P('M48 24H72Q68 34 60 39Q52 34 48 24ZM44 74Q46 60 60 56Q74 60 76 74Z', `fill="${Y}"`)
  };
  G.lessonArt = id => svg('0 0 120 88', LES[id], 'art');

  /* ---------- small signs ---------- */
  G.sign = {
    hidden: svg('0 0 60 44', Q(8, 4, 26, 36, `fill="${W}" stroke="${K}" stroke-width="2" transform="rotate(-10 21 22)"`) + Q(26, 5, 26, 36, `fill="${R}" stroke="${W}" stroke-width="3" transform="rotate(8 39 23)"`) + `<text x="39" y="31" text-anchor="middle" font-size="22" font-weight="800" fill="${W}" transform="rotate(8 39 23)">?</text>`, 'sg'),
    rounds: svg('0 0 60 44', [36, 34, 32, 30, 28, 26, 24, 22].map((h, i) => Q(3 + i * 7, 40 - h, 5, h, `fill="${i < 2 ? Y : W}"`)).join(''), 'sg'),
    door: svg('0 0 60 44', Q(22, 3, 20, 38, `fill="${W}"`) + P('M22 3L35 9V44L22 41Z', `fill="${Y}"`) + line('M4 23H16M11 17L17 23L11 29', 4, W), 'sg')
  };
})(globalThis.NG = globalThis.NG || {});
