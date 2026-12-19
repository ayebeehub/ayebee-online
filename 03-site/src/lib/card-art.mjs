// Card art: the picture on every "Taken off the shelf" card (and the slug page card).
// v2 (24 Nov 2026), editorial-graphic style: a full-bleed field in the thing's own colour with a soft light falloff
// and a fine dot texture; one bold hero object built from layered shapes, gradients and soft shadows; chart and UI
// motifs (floating cards, rings, sparklines, heatmaps) where the subject is data. No words; a symbol only where it
// carries the idea. 640 x 400 (16:10, the card's picture slot). Colours: the thing's colour and its tints and
// shades, paper, ink, and the object palette's accents (gold, green, rust, blue, brick, teal, plum) used sparingly.
//
// Default for every new thing: a slug without a bespoke scene gets `genericScene` (same field, its glyph as the hero
// on a floating card), so a card never ships without a picture. Add a bespoke scene here when a thing ships, or set
// registry `art.card` to a photo or chart (a path under public/ or a URL), which wins over the drawing.
import { glyphSvg } from './glyphs.mjs';
import { mix } from './colors.mjs';

const PAPER = '#FBFAF7', INK = '#22201C', WHITE = '#FFFFFF', BLACK = '#000000';
const GOLD = '#E8B04B', GREEN = '#1F4D3A', MINT = '#7FE0B0', RUST = '#D0663A', BLUE = '#3B6FD1', BRICK = '#C04A63', TEAL = '#2E8C86', PLUM = '#8A68B5', SKY = '#9CC3F0';
const L = (c, t) => mix(c, WHITE, t);   // lighter
const D = (c, t) => mix(c, BLACK, t);   // darker

// ---------------------------------------------------------------- primitives
let uid = 0;
const r = (x, y, w, h, f, rx = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${extra}/>`;
const c = (x, y, rad, f, extra = '') => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${f}" ${extra}/>`;
const p = (d, f = 'none', s = 'none', w = 0, extra = '') => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const lin = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, col, op = 1]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${op}"/>`).join('')}</linearGradient>`;
const rad = (id, stops, cx = .5, cy = .5, rr = .5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${rr}">${stops.map(([o, col, op = 1]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${op}"/>`).join('')}</radialGradient>`;

// The shared field every scene sits on: colour, light falloff from the top left, fine dots, vignette.
function field(C, { dark = false } = {}) {
  const top = dark ? L(C, .12) : L(C, .18), bottom = D(C, dark ? .35 : .22);
  return `<defs>${lin('bg', [[0, top], [1, bottom]], 1, 1)}${rad('hl', [[0, WHITE, dark ? .18 : .32], [1, WHITE, 0]], .18, .12, .75)}` +
    `<pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="${WHITE}" fill-opacity="${dark ? .08 : .14}"/></pattern>` +
    `<filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="${D(C, .6)}" flood-opacity=".45"/></filter>` +
    `<filter id="sh2" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="${D(C, .6)}" flood-opacity=".35"/></filter>` +
    `<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter></defs>` +
    r(0, 0, 640, 400, 'url(#bg)') + r(0, 0, 640, 400, 'url(#hl)') + r(0, 0, 640, 400, 'url(#dots)');
}
const svg = (body, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400" role="img" aria-label="${label}">${body}</svg>`;
// a floating UI card
const card = (x, y, w, h, f = PAPER, rx = 18, sh = 'sh') => r(x, y, w, h, f, rx, `filter="url(#${sh})"`);
// a glow blob behind something
const glow = (x, y, rr, col, op = .7) => c(x, y, rr, col, `filter="url(#glow)" opacity="${op}"`);

// ---------------------------------------------------------------- bespoke scenes
const SCENES = {
  // Rent a GPU: an isometric chip on a glowing board, a metered-time ring and a price sparkline
  rentagpu: (C) => {
    const top = L(C, .2), left = D(C, .25), right = D(C, .45);
    const cx = 250, cy = 205;
    const iso = (x, y) => [cx + (x - y) * 1, cy + (x + y) * .5];
    const poly = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('') + 'Z';
    const T = [iso(-110, -110), iso(110, -110), iso(110, 110), iso(-110, 110)];
    const die = [iso(-60, -60), iso(60, -60), iso(60, 60), iso(-60, 60)];
    const grid = [-30, 0, 30].flatMap(k => [p(`M${iso(k, -60).join(' ')}L${iso(k, 60).join(' ')}`, 'none', L(GOLD, .35), 2), p(`M${iso(-60, k).join(' ')}L${iso(60, k).join(' ')}`, 'none', L(GOLD, .35), 2)]).join('');
    const pins = Array.from({ length: 9 }, (_, i) => { const a = iso(-100 + i * 25, 110), b = iso(110, -100 + i * 25); return p(`M${a[0]} ${a[1]}v14`, 'none', GOLD, 4) + p(`M${b[0]} ${b[1]}v14`, 'none', GOLD, 4); }).join('');
    return svg(field(C) +
      glow(cx, cy + 10, 120, GOLD, .45) +
      `<g filter="url(#sh)">${pins}${p(poly([T[0], T[1], T[2], T[3]]), top)}${p(poly([T[3], T[2], [T[2][0], T[2][1] + 22], [T[3][0], T[3][1] + 22]]), left)}${p(poly([T[1], T[2], [T[2][0], T[2][1] + 22], [T[1][0], T[1][1] + 22]]), right)}</g>` +
      `<defs>${lin('die', [[0, L(GOLD, .3)], [1, D(GOLD, .15)]], 1, 1)}</defs>` + p(poly(die), 'url(#die)') + grid + c(...iso(0, 0), 10, WHITE, 'opacity=".9"') +
      // metered time ring
      card(452, 52, 140, 140, PAPER, 70) + c(522, 122, 50, 'none', `stroke="${L(C, .75)}" stroke-width="14"`) +
      p('M522 72a50 50 0 1 1-47.6 65.5', 'none', C, 14) + c(522, 122, 6, INK) + p('M522 122V92', 'none', INK, 5) + p('M522 122l18 10', 'none', INK, 5) +
      // price sparkline card
      card(420, 236, 190, 104, PAPER, 16) + p('M440 312 L470 300 L500 306 L530 284 L560 290 L590 266', 'none', C, 5) +
      p('M440 312 L470 300 L500 306 L530 284 L560 290 L590 266 V322 H440Z', L(C, .8)) + c(590, 266, 7, C) + r(440, 254, 54, 10, L(C, .6), 5) + r(500, 254, 30, 10, L(INK, .8), 5),
      'An isometric GPU chip glowing on a board, with a metered-time ring and a price sparkline');
  },

  // ImaGen: one picture, half noise and half finished, split by a slider: what diffusion does
  imagen: (C) => {
    let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const X = 150, Y = 60, W = 340, H = 280, S = 20, cols = [L(C, .2), L(C, .5), D(C, .3), GOLD, L(SKY, .2), L(GOLD, .5), D(C, .55), PAPER];
    const noise = []; for (let i = 0; i < W / 2 / S; i++) for (let j = 0; j < H / S; j++) noise.push(r(X + i * S, Y + j * S, S, S, cols[Math.floor(rnd() * cols.length)]));
    return svg(field(C) + glow(320, 200, 170, L(C, .5), .35) +
      `<defs>${lin('sky', [[0, L(SKY, .35)], [1, L(GOLD, .55)]])}${lin('m1', [[0, L(C, .25)], [1, D(C, .25)]])}${lin('m2', [[0, D(C, .2)], [1, D(C, .55)]])}${rad('sun', [[0, L(GOLD, .5)], [1, GOLD]])}` +
      `<clipPath id="pic"><rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="22"/></clipPath><clipPath id="half"><rect x="${X + W / 2}" y="${Y}" width="${W / 2}" height="${H}"/></clipPath></defs>` +
      r(X, Y, W, H, PAPER, 22, 'filter="url(#sh)"') +
      `<g clip-path="url(#pic)">${noise.join('')}<g clip-path="url(#half)">${r(X, Y, W, H, 'url(#sky)')}${c(420, 150, 34, 'url(#sun)')}` +
      p(`M${X} 290 L230 200 L300 250 L370 180 L${X + W} 270 V${Y + H} H${X}Z`, 'url(#m1)') + p(`M${X} 340 L260 270 L360 310 L430 260 L${X + W} 300 V${Y + H} H${X}Z`, 'url(#m2)') + `</g></g>` +
      p(`M320 ${Y - 8}V${Y + H + 8}`, 'none', WHITE, 5) + c(320, 200, 22, WHITE, 'filter="url(#sh2)"') + p('M310 200h20M314 194l-6 6 6 6M326 194l6 6-6 6', 'none', INK, 3.5) +
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => r(176 + i * 24, 360, 16, 8, i < 6 ? WHITE : L(C, .45), 4, i < 6 ? '' : 'opacity=".6"')).join(''),
      'One image split down the middle: random noise on the left, a finished landscape on the right, with a slider between them');
  },

  // See1Day: a striped synthwave sun rising over a grid horizon at dawn, a seven-day streak above
  // After the Hello: two speech bubbles mid-conversation, the opening question answered in dots
  // (three of five lit), written answers on the right, and the site's compass star in the corner.
  afterhello: (C) => {
    const deep = D(C, .45);
    const dots = [0, 1, 2, 3, 4].map(i => c(126 + i * 46, 208, 14, i < 3 ? GOLD : L(C, .78))).join('');
    const lines = [[396, 252, 176, .55], [396, 272, 146, .4], [396, 292, 92, .26]]
      .map(([x, y, w, o]) => r(x, y, w, 7, WHITE, 3.5, `opacity="${o}"`)).join('');
    return svg(field(C, { dark: true }) +
      glow(300, 210, 200, L(C, .3), .45) +
      p('M556 42l8.5 21.5L586 72l-21.5 8.5L556 102l-8.5-21.5L526 72l21.5-8.5z', 'none', WHITE, 2.5, 'opacity=".38"') +
      r(84, 148, 272, 120, PAPER, 30, 'filter="url(#sh)"') + p('M148 264l0 34 32-34z', PAPER) +
      dots +
      r(368, 226, 248, 96, deep, 26, 'filter="url(#sh2)"') + p('M516 322v30l-28-30z', deep) +
      lines,
      'Two speech bubbles mid-conversation — three of five preference dots lit on the left, three written answers on the right — and a small compass star');
  },

  see1day: (C) => {
    const night = mix(PLUM, INK, .45);
    const gaps = [0, 1, 2, 3, 4, 5].map(i => r(150, 196 + i * 15 + i * i * 1.2, 340, 3 + i * 1.6, 'url(#skyg)')).join('');
    return svg(field(night, { dark: true }) +
      `<defs>${lin('skyg', [[0, night], [1, mix(C, RUST, .4)]])}${lin('dawn', [[0, night, 0], [.55, mix(PLUM, RUST, .5), .55], [1, mix(C, RUST, .4), .9]])}${lin('sun', [[0, L(GOLD, .55)], [.55, C], [1, RUST]])}${lin('floor', [[0, D(PLUM, .55)], [1, D(INK, .4)]])}` +
      `<clipPath id="sunc"><circle cx="320" cy="282" r="150"/></clipPath><clipPath id="up"><rect x="0" y="0" width="640" height="282"/></clipPath></defs>` +
      r(0, 0, 640, 282, 'url(#dawn)') +
      glow(320, 250, 160, C, .5) +
      `<g clip-path="url(#up)"><g clip-path="url(#sunc)">${c(320, 282, 150, 'url(#sun)')}${gaps}</g></g>` +
      r(0, 282, 640, 118, 'url(#floor)') + p('M0 282H640', 'none', L(C, .3), 3) +
      [0, 1, 2, 3, 4].map(i => p(`M0 ${294 + i * i * 6 + i * 8}H640`, 'none', BRICK, 1.5, `opacity="${.35 + i * .1}"`)).join('') +
      [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map(k => p(`M${320 + k * 14} 282L${320 + k * 110} 400`, 'none', BRICK, 1.5, 'opacity=".45"')).join('') +
      [[0, 0, PAPER], [0, 1, RUST], [-1, 1, RUST], [1, 1, RUST], [0, 2, SKY], [-1, 3, PAPER], [1, 3, PAPER]].map(([a, b, f]) => r(140 + a * 10, 244 + b * 10, 10, 10, f)).join('') +
      card(196, 34, 248, 46, PAPER, 23) + Array.from({ length: 7 }, (_, i) => c(222 + i * 33, 57, 11, i === 0 ? INK : L(C, .7))).join('') + p('M217 57l4 4 7-8', 'none', WHITE, 3) +
      [[80, 60], [560, 90], [600, 40], [40, 150], [500, 30]].map(([x, y]) => c(x, y, 1.6, WHITE, 'opacity=".7"')).join(''),
      'A striped synthwave sun rising over a grid horizon at dawn, a small pixel figure watching, and a seven-day streak with the first day done');
  },

  // BLR Now: floating weather, air-quality and traffic widgets over the city at night
  blrnow: (C) => {
    const sk = D(C, .5);
    const towers = [[30, 210, 54], [90, 170, 40], [136, 230, 60], [202, 150, 46], [254, 200, 50], [310, 240, 44], [360, 190, 56], [422, 230, 40], [468, 160, 52], [526, 210, 48], [580, 180, 60]];
    return svg(field(C) +
      towers.map(([x, y, w]) => r(x, y, w, 400 - y, sk, 3)).join('') +
      towers.flatMap(([x, y, w], i) => [0, 1, 2, 3].map(k => (i + k) % 3 ? '' : r(x + 10 + (k % 2) * 18, y + 18 + k * 26, 8, 10, L(GOLD, .2), 1, 'opacity=".8"'))).join('') +
      // weather
      card(48, 46, 170, 112) + `<defs>${rad('sunw', [[0, L(GOLD, .45)], [1, GOLD]])}</defs>` + c(98, 98, 26, 'url(#sunw)') +
      p('M108 124h64a18 18 0 0 0 0-36a24 24 0 0 0-46-4a18 18 0 0 0-18 40z', WHITE, L(SKY, .2), 3) + r(68, 138, 50, 8, L(INK, .85), 4) +
      // AQI ring
      card(244, 64, 150, 150, PAPER, 75) + c(319, 139, 52, 'none', `stroke="${L(C, .82)}" stroke-width="16"`) +
      p('M319 87a52 52 0 0 1 49.5 67.9', 'none', MINT, 16) + p('M368.5 154.9a52 52 0 0 1-22 26', 'none', GOLD, 16) + c(319, 139, 22, L(MINT, .55)) +
      // traffic
      card(420, 52, 180, 130) + p('M440 160 C 480 150, 470 100, 520 110 S 570 80, 584 70', 'none', L(C, .7), 10) +
      p('M440 160 C 480 150, 470 100, 520 110', 'none', MINT, 6) + p('M520 110 S 570 80, 584 70', 'none', BRICK, 6) + c(440, 160, 7, INK) + c(584, 70, 9, BRICK, `stroke="${WHITE}" stroke-width="3"`),
      'Bengaluru skyline at dusk under floating widgets for weather, air quality and traffic');
  },

  // SeeMyMoney: a dark net-worth dashboard on dummy numbers, donut and growth curve
  seemymoney: () => {
    const C = '#2B3A33';
    const seg = (a0, a1, col) => { const R = 62, cx = 196, cy = 214, pt = a => [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      const [x0, y0] = pt(a0), [x1, y1] = pt(a1); return p(`M${x0} ${y0}A${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`, 'none', col, 26); };
    const A = Math.PI * 2, s = -Math.PI / 2, g = .05;
    return svg(field(C, { dark: true }) + glow(450, 230, 150, MINT, .18) +
      `<defs>${lin('area', [[0, MINT, .55], [1, MINT, 0]])}</defs>` +
      card(70, 60, 500, 290, D(C, .35), 22) + r(70, 60, 500, 46, D(C, .5), 22) + r(70, 84, 500, 22, D(C, .5)) +
      [0, 1, 2].map(i => c(98 + i * 20, 83, 6, [BRICK, GOLD, MINT][i])).join('') +
      seg(s, s + A * .44 - g, MINT) + seg(s + A * .44, s + A * .7 - g, SKY) + seg(s + A * .7, s + A * .88 - g, GOLD) + seg(s + A * .88, s + A - g, PLUM) +
      r(176, 206, 40, 8, L(C, .5), 4) + r(184, 220, 24, 6, L(C, .3), 3) +
      [0, 1, 2, 3].map(i => p(`M300 ${150 + i * 45}H540`, 'none', L(C, .15), 1.5)).join('') +
      p('M300 300 C 340 290, 360 270, 390 262 S 440 240, 470 214 S 520 160, 540 136 V310 H300Z', 'url(#area)') +
      p('M300 300 C 340 290, 360 270, 390 262 S 440 240, 470 214 S 520 160, 540 136', 'none', MINT, 4) +
      c(540, 136, 8, MINT) + c(540, 136, 16, MINT, 'opacity=".25"') + card(450, 120, 70, 26, PAPER, 13, 'sh2') + r(462, 130, 46, 6, MINT, 3),
      'A dark net-worth dashboard with a donut chart and a rising growth curve, on dummy data');
  },

  // ASS Screener: glowing model bubbles on a quality vs cost chart, the efficient frontier traced through the best
  abass: (C) => {
    const pts = [[150, 280, 14, .35], [205, 230, 20, 1, BLUE], [250, 268, 11, .35], [300, 175, 26, 1, MINT], [370, 215, 16, .35], [420, 140, 30, 1, PLUM], [470, 190, 14, .35], [530, 110, 22, 1, GOLD], [520, 250, 12, .35], [340, 290, 12, .35], [580, 170, 12, .35]];
    return svg(field(C, { dark: true }) +
      [0, 1, 2, 3, 4].map(i => p(`M110 ${90 + i * 55}H600`, 'none', L(C, .2), 1, 'opacity=".5"')).join('') +
      [0, 1, 2, 3, 4, 5].map(i => p(`M${150 + i * 90} 70V330`, 'none', L(C, .2), 1, 'opacity=".35"')).join('') +
      p('M110 330H600M110 330V60', 'none', L(C, .55), 3) +
      `<defs>${lin('fr', [[0, BLUE], [.5, MINT], [1, GOLD]], 1, 0)}</defs>` +
      p('M150 300 C 200 240, 250 190, 300 175 S 380 145, 420 140 S 500 118, 560 100', 'none', 'url(#fr)', 10, 'filter="url(#glow)" opacity=".7"') +
      p('M150 300 C 200 240, 250 190, 300 175 S 380 145, 420 140 S 500 118, 560 100', 'none', 'url(#fr)', 4) +
      pts.map(([x, y, rr, op, col]) => col ? glow(x, y, rr + 6, col, .6) + c(x, y, rr, col) + c(x - rr * .3, y - rr * .3, rr * .35, WHITE, 'opacity=".35"') : c(x, y, rr, L(C, .45), `opacity="${op}"`)).join('') +
      c(420, 140, 44, 'none', `stroke="${WHITE}" stroke-width="2.5" stroke-dasharray="4 7"`),
      'A dark chart of AI models as glowing bubbles by quality and cost, with the efficient frontier traced through the best ones');
  },

  // Transformers, Explained: token chips with weighted attention arcs, and the attention heatmap behind them
  'ai-transformers-explained': (C) => {
    const xs = [96, 196, 296, 396, 496];
    const w = [[1, .3, .8, .1, .2], [.3, 1, .9, .2, .1], [.8, .9, 1, .5, .95], [.1, .2, .5, 1, .4], [.2, .1, .95, .4, 1]];
    const heat = w.flatMap((row, i) => row.map((v, j) => r(452 + j * 30, 40 + i * 30, 26, 26, mix(L(C, .85), GOLD, v), 6))).join('');
    const arc = (a, b, h, v) => p(`M${xs[a] + 24} 270 C ${xs[a] + 24} ${270 - h}, ${xs[b] + 24} ${270 - h}, ${xs[b] + 24} 270`, 'none', mix(L(C, .6), GOLD, v), 2 + v * 9, `opacity="${.45 + v * .55}"`);
    return svg(field(C) + card(436, 24, 170, 170, D(C, .2), 18, 'sh2') + heat +
      arc(0, 2, 150, .8) + arc(1, 2, 90, .9) + arc(2, 4, 170, .95) + arc(2, 3, 70, .5) + arc(3, 4, 80, .4) + arc(0, 1, 60, .3) +
      xs.map((x, i) => card(x - 18, 270, 84, 52, i === 2 ? GOLD : PAPER, 14, 'sh2') + [0, 1, 2].map(k => r(x - 4 + k * 20, 290, 14, 12, i === 2 ? D(GOLD, .4) : L(C, .45), 3)).join('')).join('') +
      glow(320, 296, 46, GOLD, .35),
      'Word chips linked by attention arcs of different strengths, with the matching attention heatmap');
  },

  // Cybersecurity Fundamentals: a shield at the centre of radar rings, the network protected, an intruder stopped
  'cybersecurity-fundamentals': (C) => {
    const nodes = [[130, 110], [110, 290], [320, 56], [520, 110], [530, 300], [320, 350]];
    return svg(field(C, { dark: true }) +
      [70, 120, 170, 220].map((rr, i) => c(320, 200, rr, 'none', `stroke="${MINT}" stroke-width="1.5" opacity="${.35 - i * .07}"`)).join('') +
      nodes.map(([x, y]) => p(`M320 200L${x} ${y}`, 'none', MINT, 2, 'opacity=".35" stroke-dasharray="3 6"')).join('') +
      nodes.map(([x, y]) => c(x, y, 14, D(C, .3), `stroke="${MINT}" stroke-width="3"`) + c(x, y, 5, MINT)).join('') +
      glow(320, 200, 90, MINT, .3) +
      `<defs>${lin('shield', [[0, L(MINT, .35)], [1, TEAL]])}</defs>` +
      p('M320 108l86 32v62c0 58-38 98-86 118c-48-20-86-60-86-118v-62z', 'url(#shield)', 'none', 0, 'filter="url(#sh)"') +
      p('M320 128l66 25v50c0 46-29 78-66 94', 'none', WHITE, 3, 'opacity=".35"') +
      r(296, 196, 48, 40, D(C, .4), 8) + p('M306 196v-12a14 14 0 0 1 28 0v12', 'none', D(C, .4), 7) + c(320, 214, 5, MINT) +
      c(600, 206, 14, BRICK) + glow(600, 206, 18, BRICK, .6) + p('M584 206H556', 'none', BRICK, 3, 'stroke-dasharray="4 6"') + p('M536 194l16 24M552 194l-16 24', 'none', BRICK, 5),
      'A glowing shield with a padlock at the centre of radar rings, guarding a network, with an intruder blocked at the edge');
  },

  // Browser Fingerprinting: a browser window holding a fingerprint, with the clues it reads floating around it
  'browser-fingerprinting': (C) => {
    const ridge = (k, col, op = 1) => p(`M${250 - k * 15} 262 Q ${250 - k * 15} ${262 - k * 24} 250 ${262 - k * 26} Q ${250 + k * 15} ${262 - k * 24} ${250 + k * 15} 262`, 'none', col, 6, `opacity="${op}"`);
    const chips = [[64, 96, 'screen'], [64, 268, 'clock'], [500, 150, 'globe'], [508, 292, 'chart']];
    const chip = ([x, y, kind]) => card(x, y, 104, 60, D(C, .3), 14, 'sh2') +
      r(x + 14, y + 16, 28, 28, L(C, .5), 7) +
      [[x + 52, y + 20, 36], [x + 52, y + 32, 28], [x + 52, y + 44, 20]].map(([a, b, w]) => r(a, b, w, 5, L(C, .62), 2.5)).join('');
    return svg(field(C, { dark: true }) +
      glow(250, 215, 150, MINT, .22) +
      chips.map(chip).join('') +
      card(150, 66, 320, 280, PAPER, 20) + r(150, 66, 320, 38, D(C, .18), 20) + r(150, 96, 320, 8, D(C, .18)) +
      [0, 1, 2].map(i => c(172 + i * 16, 85, 4, i === 0 ? BRICK : i === 1 ? GOLD : MINT)).join('') +
      [0, 1, 2, 3, 4, 5].map(k => ridge(k, k % 2 ? D(C, .1) : C, .9 - k * .06)).join('') +
      c(250, 262, 9, BRICK, 'filter="url(#sh2)"') +
      p('M250 262v-28', 'none', BRICK, 5) + c(250, 232, 6, BRICK) +
      [[250, 300, 56], [250, 316, 34]].map(([x, y, w]) => r(x - w / 2, y, w, 6, L(C, .7), 3)).join(''), 
      'A browser window holding a fingerprint, surrounded by cards of the clues a tracker reads');
  },

  // Thinking Fourth-Dimensionally: a glowing tesseract in a starfield, a sun at its core
  'neville-goddard-summary': (C) => {
    let seed = 5; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const stars = Array.from({ length: 60 }, () => c(rnd() * 640, rnd() * 400, rnd() * 1.8 + .4, WHITE, `opacity="${.25 + rnd() * .6}"`)).join('');
    const O = [[190, 100], [410, 100], [410, 320], [190, 320]], I = [[250, 150], [370, 150], [370, 270], [250, 270]];
    const sq = s => s.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('') + 'Z';
    const off = (s, dx, dy) => s.map(([x, y]) => [x + dx, y + dy]);
    const O2 = off(O, 60, -40), I2 = off(I, 60, -40);
    return svg(field(C, { dark: true }) + stars +
      `<defs>${lin('edge', [[0, L(GOLD, .4)], [1, BRICK]], 1, 1)}${rad('core', [[0, L(GOLD, .7)], [.6, GOLD], [1, GOLD, 0]])}</defs>` +
      glow(330, 205, 120, BRICK, .45) + c(330, 205, 70, 'url(#core)') +
      `<g fill="none" stroke="url(#edge)" stroke-linejoin="round">` +
      `<path d="${sq(O)}" stroke-width="5"/><path d="${sq(I)}" stroke-width="3" opacity=".8"/><path d="${sq(O2)}" stroke-width="3" opacity=".7"/><path d="${sq(I2)}" stroke-width="2" opacity=".6"/>` +
      O.map((pt, i) => `<path d="M${pt[0]} ${pt[1]}L${I[i][0]} ${I[i][1]}M${pt[0]} ${pt[1]}L${O2[i][0]} ${O2[i][1]}M${I[i][0]} ${I[i][1]}L${I2[i][0]} ${I2[i][1]}M${O2[i][0]} ${O2[i][1]}L${I2[i][0]} ${I2[i][1]}" stroke-width="2.5" opacity=".75"/>`).join('') + `</g>` +
      O.concat(I, O2, I2).map(([x, y]) => c(x, y, 4, L(GOLD, .5))).join(''),
      'A glowing tesseract, a cube in four dimensions, floating in a starfield with a sun at its core');
  },

  // Imagination in Practice: closed eyes, and above them a glowing portal holding the scene of the wish fulfilled
  'neville-goddard-imagination-in-practice': (C) => {
    let seed = 9; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const spark = (x, y, s) => p(`M${x} ${y - s}L${x + s * .25} ${y - s * .25}L${x + s} ${y}L${x + s * .25} ${y + s * .25}L${x} ${y + s}L${x - s * .25} ${y + s * .25}L${x - s} ${y}L${x - s * .25} ${y - s * .25}Z`, L(GOLD, .4));
    return svg(field(C, { dark: true }) +
      Array.from({ length: 30 }, () => c(rnd() * 640, rnd() * 260, rnd() * 1.6 + .3, WHITE, `opacity="${.2 + rnd() * .5}"`)).join('') +
      `<defs>${lin('portal', [[0, L(GOLD, .3)], [.55, '#E98A8A'], [1, PLUM]])}${lin('hill', [[0, D(C, .1)], [1, D(C, .45)]])}<clipPath id="pc"><circle cx="320" cy="150" r="104"/></clipPath></defs>` +
      glow(320, 150, 120, '#E98A8A', .45) + c(320, 150, 104, 'url(#portal)') +
      `<g clip-path="url(#pc)">${c(366, 110, 22, L(GOLD, .6))}${p('M200 230 Q 280 170 340 200 T 460 180 V260 H200Z', 'url(#hill)')}` +
      r(280, 170, 54, 44, PAPER, 4) + p('M272 174L307 146L342 174Z', PAPER) + r(300, 190, 14, 24, GOLD, 2) + `</g>` +
      c(320, 150, 104, 'none', `stroke="${WHITE}" stroke-width="2" opacity=".5"`) +
      spark(200, 90, 12) + spark(450, 210, 9) + spark(470, 80, 7) +
      p('M200 330 Q 320 272 440 330', 'none', PAPER, 8) + [[236, 316, 222, 344], [278, 302, 272, 330], [320, 297, 320, 326], [362, 302, 368, 330], [404, 316, 418, 344]].map(([a, b, x, y]) => p(`M${a} ${b}L${x} ${y}`, 'none', PAPER, 6)).join(''),
      'Closed eyes beneath a glowing portal that holds a small scene of a house on a hill in the sun');
  },

  // Personal Privacy (on the workbench): a phone with its data blurred out, a shield in front
  'personal-privacy': (C) => {
    return svg(field(C) + glow(330, 200, 140, L(C, .5), .4) +
      card(214, 40, 160, 320, INK, 30) + r(226, 60, 136, 280, D(C, .45), 20) +
      [0, 1, 2, 3, 4, 5].map(i => r(242, 86 + i * 40, 104, 24, L(C, .3), 12, `opacity="${.5 - i * .05}"`) + c(256, 98 + i * 40, 7, L(C, .65))).join('') +
      `<defs>${lin('shp', [[0, L(MINT, .35)], [1, TEAL]])}</defs>` +
      p('M420 128l78 28v58c0 52-34 90-78 108c-44-18-78-56-78-108v-58z', 'url(#shp)', 'none', 0, 'filter="url(#sh)"') + p('M392 222l20 20 38-44', 'none', WHITE, 10) +
      [[120, 90], [140, 220], [96, 300], [560, 90], [580, 290]].map(([x, y], i) => c(x, y, 8, [GOLD, MINT, PAPER, GOLD, PAPER][i], 'opacity=".85"')).join(''),
      'A phone with its personal data blurred out and a shield with a tick in front of it');
  },

  // Personal Finance (on the workbench): where the month's money goes, as a ring and bars
  'personal-finance': (C) => {
    const bars = [[300, 150, GREEN], [350, 110, D(C, .25)], [400, 170, L(C, .45)], [450, 80, RUST], [500, 130, PLUM]];
    return svg(field(C) +
      card(60, 70, 200, 260) + c(160, 180, 62, 'none', `stroke="${L(C, .75)}" stroke-width="22"`) +
      p('M160 118a62 62 0 1 1-58.9 81.2', 'none', GREEN, 22) + p('M101.1 199.2a62 62 0 0 1 22.6-71.4', 'none', C, 22) +
      r(110, 270, 100, 10, L(INK, .8), 5) + r(130, 290, 60, 8, L(INK, .88), 4) +
      card(280, 70, 300, 260) + bars.map(([x, h, col]) => r(x, 300 - h, 34, h, col, 8)).join('') + p('M296 300H560', 'none', L(INK, .8), 3) +
      p('M300 230 L351 200 L400 214 L452 150 L500 176 L552 128', 'none', INK, 3, 'stroke-dasharray="5 7"'),
      'A spending ring chart and a month of budget bars on two floating cards');
  },

  // Budgetio (on the workbench): budget rings closing, one per spending category
  budgetio: (C) => {
    const rings = [[110, MINT, .82], [84, GOLD, .64], [58, BRICK, .48]];
    const arc = (rr, f) => { const a = -Math.PI / 2 + f * Math.PI * 2; const x = 230 + rr * Math.cos(a), y = 200 + rr * Math.sin(a);
      return `M230 ${200 - rr}A${rr} ${rr} 0 ${f > .5 ? 1 : 0} 1 ${x} ${y}`; };
    return svg(field(C, { dark: true }) + glow(230, 200, 130, MINT, .18) +
      rings.map(([rr, col]) => c(230, 200, rr, 'none', `stroke="${col}" stroke-width="20" opacity=".18"`)).join('') +
      rings.map(([rr, col, f]) => p(arc(rr, f), 'none', col, 20)).join('') +
      [[MINT, 186], [GOLD, 140], [BRICK, 108]].map(([col, w], i) => card(400, 110 + i * 64, 190, 46, D(C, .35), 14, 'sh2') + c(424, 133 + i * 64, 9, col) + r(444, 128 + i * 64, w * .7, 10, col, 5) + r(444, 128 + i * 64, 130, 10, WHITE, 5, 'opacity=".12"')).join(''),
      'Concentric budget rings closing, one per spending category, beside three category cards');
  },

  // Investing Basics (on the workbench): the compounding curve, and a seedling growing out of a coin stack
  'investing-basics': (C) => {
    return svg(field(C, { dark: true }) +
      `<defs>${lin('cmp', [[0, GOLD, .55], [1, GOLD, 0]])}${lin('coin', [[0, L(GOLD, .35)], [1, D(GOLD, .2)]], 1, 0)}</defs>` +
      [0, 1, 2, 3].map(i => p(`M60 ${100 + i * 60}H600`, 'none', WHITE, 1, 'opacity=".1"')).join('') +
      p('M60 320 C 200 316, 300 300, 380 266 S 520 160, 600 60 V340 H60Z', 'url(#cmp)') +
      p('M60 320 C 200 316, 300 300, 380 266 S 520 160, 600 60', 'none', GOLD, 5) + glow(600, 60, 20, GOLD, .7) + c(600, 60, 8, L(GOLD, .5)) +
      p('M60 320 L600 250', 'none', WHITE, 2, 'opacity=".35" stroke-dasharray="6 8"') +
      `<g filter="url(#sh)">${[0, 1, 2, 3, 4].map(i => `<ellipse cx="220" cy="${326 - i * 20}" rx="70" ry="18" fill="url(#coin)" stroke="${D(GOLD, .3)}" stroke-width="3"/>`).join('')}</g>` +
      p('M220 234V150', 'none', MINT, 8) + p('M220 190c0-42 28-64 78-64 0 46-28 64-78 64z', MINT) + p('M220 166c0-32-20-50-58-50 0 36 20 50 58 50z', L(MINT, .35)),
      'A compounding growth curve rising steeply, with a seedling growing from a stack of coins');
  },

  // Personal Cloud (on the workbench): an isometric home server under a padlocked cloud, synced to your devices
  'personal-cloud': (C) => {
    const box = (x, y, w, d, h, top, left, right) =>
      p(`M${x} ${y}l${w} ${-w / 2}l${d} ${d / 2}l${-w} ${w / 2}z`, top) + p(`M${x} ${y}l${d} ${d / 2}v${h}l${-d} ${-d / 2}z`, left) + p(`M${x + d} ${y + d / 2}l${w} ${-w / 2}v${h}l${-w} ${w / 2}z`, right);
    return svg(field(C) + glow(320, 140, 120, WHITE, .35) +
      `<g filter="url(#sh)">${p('M206 156a62 62 0 0 1 116-28a54 54 0 0 1 100 24a46 46 0 0 1-8 92H218a44 44 0 0 1-12-88z', PAPER)}</g>` +
      r(292, 150, 58, 48, GOLD, 8) + p('M304 150v-14a17 17 0 0 1 34 0v14', 'none', GOLD, 8) + c(321, 172, 6, INK) +
      p('M320 250v40M220 300l-60 40M420 300l60 40', 'none', PAPER, 3, 'stroke-dasharray="4 8" opacity=".8"') +
      `<g filter="url(#sh2)">${box(250, 330, 70, 70, 46, L(C, .55), D(C, .15), D(C, .4))}</g>` +
      [0, 1].map(k => c(272 + k * 14, 352 + k * 7, 4, MINT)).join('') +
      card(110, 320, 70, 46, INK, 8, 'sh2') + r(116, 326, 58, 34, L(SKY, .2), 4) + card(470, 304, 40, 70, INK, 10, 'sh2') + r(475, 312, 30, 54, L(SKY, .2), 6),
      'An isometric home server under a padlocked cloud, synced to a laptop and a phone');
  },

  // AI Agents Primer (on the workbench): an agent at the centre of orbiting task cards, two of them done
  'ai-agents-short-primer': (C) => {
    const tasks = [[440, 60, true], [470, 170, true], [440, 280, false]];
    return svg(field(C, { dark: true }) +
      [90, 140, 190].map((rr, i) => c(220, 200, rr, 'none', `stroke="${MINT}" stroke-width="1.5" opacity="${.3 - i * .07}"`)).join('') +
      tasks.map(([x, y]) => p(`M282 200 C 360 200, 360 ${y + 30}, ${x} ${y + 30}`, 'none', MINT, 2.5, 'opacity=".5"')).join('') +
      glow(220, 200, 70, MINT, .35) +
      `<defs>${lin('bot', [[0, L(MINT, .3)], [1, TEAL]], 1, 1)}</defs>` +
      r(160, 140, 120, 120, 'url(#bot)', 32, 'filter="url(#sh)"') + r(180, 170, 80, 50, D(C, .45), 16) + c(204, 195, 8, MINT) + c(236, 195, 8, MINT) +
      p('M220 140v-22', 'none', L(MINT, .3), 6) + c(220, 112, 9, GOLD) + glow(220, 112, 10, GOLD, .8) +
      tasks.map(([x, y, done]) => card(x, y, 160, 60, D(C, .3), 14, 'sh2') + c(x + 30, y + 30, 13, done ? MINT : 'none', done ? '' : `stroke="${L(C, .5)}" stroke-width="3"`) +
        (done ? p(`M${x + 24} ${y + 30}l5 5 9-10`, 'none', D(C, .5), 4) : '') + r(x + 54, y + 22, 84, 8, WHITE, 4, 'opacity=".55"') + r(x + 54, y + 36, 54, 6, WHITE, 3, 'opacity=".25"')).join(''),
      'A friendly agent at the centre of orbit rings, connected to three task cards, two of them done');
  },

  // Advanced Agentic (on the workbench): three agents meshed through one controller, with a run log underneath
  'advanced-agentic': (C) => {
    const nodes = [[150, 96], [400, 96], [275, 268]];
    return svg(field(C, { dark: true }) +
      [0, 1, 2, 3, 4, 5].map(row => [0, 1, 2, 3, 4, 5, 6, 7].map(col => c(70 + col * 70, 62 + row * 46, 1.6, L(MINT, .18))).join('')).join('') +
      p('M186 96H364M186 96L237 244M364 96L313 244', 'none', L(MINT, .35), 2, 'stroke-dasharray="6 9"') +
      glow(275, 180, 130, MINT, .18) +
      c(275, 180, 52, 'none', `stroke="${L(MINT, .35)}" stroke-width="1.5"`) + c(275, 180, 34, 'none', `stroke="${L(MINT, .25)}" stroke-width="1.5"`) +
      r(255, 160, 40, 40, D(C, .5), 12) + c(268, 176, 4, MINT) + c(282, 176, 4, MINT) + p('M275 160v-12', 'none', L(MINT, .4), 3) +
      nodes.map(([x, y], i) => r(x - 46, y - 34, 92, 68, D(C, .3), 16, 'filter="url(#sh2)"') +
        r(x - 32, y - 18, 64, 8, WHITE, 4, 'opacity=".5"') + r(x - 32, y - 4, 40, 6, WHITE, 3, 'opacity=".22"') +
        c(x + 24, y + 16, 7, [MINT, GOLD, L(MINT, .5)][i])).join('') +
      card(196, 316, 248, 44, D(C, .55), 12, 'sh2') +
      [0, 1, 2].map(k => r(212 + k * 26, 332, 16, 4, k === 2 ? GOLD : MINT, 2) + '').join('') +
      r(360, 330, 68, 6, WHITE, 3, 'opacity=".25"'),
      'Three agents linked through a controller, with a run log underneath');
  },

  // AyeBee Talks: a studio microphone, the sound coming off it, and a play button
  'ayebee-talks': (C) => {
    const bars = [30, 64, 100, 140, 96, 120, 70, 44, 86, 52, 28];
    return svg(field(C || '#3A3632', { dark: true }) +
      `<defs>${lin('wave', [[0, GOLD], [1, BRICK]], 1, 0)}${lin('mic', [[0, '#5B5650'], [1, '#1A1816']], 1, 0)}</defs>` +
      glow(250, 170, 110, GOLD, .25) +
      `<g filter="url(#sh)">${r(196, 56, 108, 180, 'url(#mic)', 54)}</g>` + Array.from({ length: 6 }, (_, i) => r(214, 86 + i * 20, 72, 6, WHITE, 3, 'opacity=".18"')).join('') +
      r(214, 70, 24, 150, WHITE, 12, 'opacity=".08"') +
      p('M166 190a84 84 0 0 0 168 0M250 274v46M206 330h88', 'none', '#8C867C', 10) +
      bars.map((h, i) => r(370 + i * 22, 200 - h / 2, 12, h, 'url(#wave)', 6)).join('') +
      card(380, 300, 120, 56, BRICK, 28, 'sh2') + p('M426 314v28l24-14z', WHITE),
      'A studio microphone beside a glowing audio waveform and a play button');
  },
};


// ---------------------------------------------------------------- builds shelf (Dec 2026)
// Six builds carried over from the old portfolio. Wordless; each one says what the thing does.
const BUILDS = {
  // ITGuy: a phone chatting to a container, through one narrow vetted gate
  itguy: (C) => svg(field(C, { dark: true }) +
    glow(240, 190, 130, MINT, .2) +
    // phone
    `<g filter="url(#sh)">${card(96, 66, 150, 268, D(C, .35), 26)}</g>` +
    card(108, 78, 126, 244, D(C, .15), 18, 'sh2') +
    card(120, 92, 74, 34, MINT, 12, 'sh2') + card(150, 138, 96, 34, L(C, .55), 12, 'sh2') +
    card(120, 184, 86, 34, MINT, 12, 'sh2') + card(150, 230, 84, 26, L(C, .55), 10, 'sh2') +
    // the gate: one dashed line, one lock
    p('M262 196H356', 'none', MINT, 2.5, 'stroke-dasharray="5 9" opacity=".75"') +
    `<g filter="url(#sh2)">${r(282, 172, 46, 48, PAPER, 10)}</g>` +
    p('M292 172v-11a13 13 0 0 1 26 0v11', 'none', D(C, .45), 6) + c(305, 192, 5, GOLD) + r(303, 197, 4, 9, GOLD, 2) +
    // container with a health light
    `<g filter="url(#sh)">${r(372, 128, 176, 140, D(C, .25), 16)}</g>` +
    [0, 1, 2].map(k => r(388, 146 + k * 40, 144, 30, D(C, .05), 8) + c(410, 161 + k * 40, 6, [MINT, GOLD, MINT][k]) + r(426, 157 + k * 40, 88, 8, WHITE, 4, 'opacity=".28"')).join('') +
    p('M400 268v22M520 268v22', 'none', L(C, .3), 4, 'opacity=".5"') + r(382, 288, 156, 10, L(C, .18), 5, 'opacity=".55"'),
    'A phone chatting to a container through one locked gate'),

  // WeGro: a double helix (the Business DNA) inside four orbiting agents, over a revenue line
  wegro: (C) => {
    const helix = (x0, amp) => Array.from({ length: 22 }, (_, i) => {
      const t = i / 21, x = 60 + t * 240, y = 200 + Math.sin(t * Math.PI * 2.4) * amp;
      return c(x, y, 5, i % 2 ? MINT : PAPER, 'opacity=".85"');
    }).join('');
    const tons = Array.from({ length: 11 }, (_, i) => {
      const t = i / 10, x = 60 + t * 240, y = 200 + Math.sin(t * Math.PI * 2.4) * 44;
      return r(x - 2, y - 8, 4, 16, GOLD, 2, 'opacity=".45"');
    }).join('');
    return svg(field(C, { dark: true }) +
      glow(180, 210, 120, MINT, .18) + tons +
      p('M60 200 C 60 150, 60 250, 300 200', 'none', L(MINT, .3), 2, 'opacity=".4"') +
      helix(60, 44) +
      [[430, 66], [470, 168], [430, 268], [512, 214]].map(([x, y], i) =>
        card(x, y, 96, 54, D(C, .28), 12, 'sh2') + c(x + 22, y + 27, 8, [MINT, GOLD, MINT, GOLD][i]) +
        r(x + 38, y + 20, 42, 6, WHITE, 3, 'opacity=".45"') + r(x + 38, y + 31, 28, 5, WHITE, 3, 'opacity=".22"')).join('') +
      p('M300 200 C 360 200, 380 120, 430 92M300 200 C 370 200, 390 190, 470 195M300 200 C 370 200, 390 250, 430 292', 'none', L(MINT, .35), 1.8, 'stroke-dasharray="4 8"') +
      p('M340 352 L400 340 L460 348 L520 318 L580 300', 'none', GOLD, 4) + c(580, 300, 7, GOLD),
      'A double helix inside four orbiting agents, above a rising revenue line');
  },

  // Prospect Call Intelligence: a call turned into graded, coded rows
  'prospect-call-intelligence': (C) => svg(field(C, { dark: true }) +
    glow(170, 200, 120, PLUM, .22) +
    [28, 62, 96, 120, 96, 74, 44].map((h, i) => r(64 + i * 22, 200 - h / 2, 12, h, i % 3 === 1 ? GOLD : L(C, .6), 6, 'opacity=".9"')).join('') +
    p('M240 200H286', 'none', L(C, .7), 2.5, 'stroke-dasharray="5 9"') + p('M286 200l-10-7v14z', L(C, .7)) +
    // coded rows: a quote bar plus its tag
    `<g filter="url(#sh)">${card(306, 62, 268, 276, D(C, .32), 16)}</g>` +
    [0, 1, 2, 3, 4].map(k => {
      const y = 84 + k * 52, tag = [MINT, GOLD, RUST, BLUE, MINT][k];
      return r(322, y, 150 - k * 8, 10, WHITE, 5, 'opacity=".5"') + r(322, y + 18, 96 - k * 6, 8, WHITE, 4, 'opacity=".22"') +
        r(492, y - 2, 64, 34, tag, 8, 'opacity=".9"') + r(502, y + 10, 44, 8, D(tag, .45), 4, 'opacity=".8"');
    }).join('') +
    c(322, 356, 0, 'none'),
    'A call waveform resolved into a column of coded, colour-tagged rows'),

  // PRD to GTM: one document fanning out into a five-piece package
  'prd-gtm': (C) => {
    const out = [[430, 52], [470, 122], [430, 192], [470, 262], [430, 322]];
    return svg(field(C) +
      glow(170, 200, 120, L(C, .5), .5) +
      `<g filter="url(#sh)">${card(78, 92, 128, 216, PAPER, 14)}</g>` +
      r(96, 112, 92, 9, D(C, .35), 4) + [0, 1, 2, 3].map(k => r(96, 134 + k * 18, 92 - (k % 2) * 22, 7, '#CFC9BF', 3)).join('') +
      r(96, 214, 54, 54, L(C, .6), 6) + p('M108 250l12-14 10 10 8-8', 'none', D(C, .2), 3) + c(136, 228, 5, GOLD) +
      out.map(([x, y], i) => p(`M206 200 C 320 200, 340 ${y + 26}, ${x} ${y + 26}`, 'none', D(C, .25), 2, 'opacity=".45"')).join('') +
      out.map(([x, y], i) =>
        `<g filter="url(#sh2)">${card(x, y, 150, 52, PAPER, 10)}</g>` +
        r(x + 12, y + 12, 28, 28, [GOLD, RUST, TEAL, BLUE, BRICK][i], 6) +
        r(x + 50, y + 15, 84, 8, '#CFC9BF', 4) + r(x + 50, y + 29, 58, 6, '#E3DED5', 3)).join(''),
      'One requirements document fanning out into a five-piece launch package');
  },

  // Equity Analysis: candles against a graded panel, bull and bear
  'equity-analysis': (C) => svg(field(C, { dark: true }) +
    glow(200, 220, 130, SKY, .16) +
    [0, 1, 2, 3].map(k => r(56, 96 + k * 62, 320, 1, WHITE, 1, 'opacity=".14"')).join('') +
    [[76, 250, 190, MINT], [136, 236, 168, RUST], [196, 246, 150, MINT], [256, 232, 132, MINT], [316, 244, 110, RUST]].map(([x, h, y, col]) =>
      p(`M${x + 11} ${y - 22}V${y + h + 14}`, 'none', L(col, .3), 2) + r(x, y, 22, h, col, 4, 'opacity=".9"')).join('') +
    `<g filter="url(#sh)">${card(420, 56, 170, 288, D(C, .3), 16)}</g>` +
    Array.from({ length: 8 }, (_, k) => {
      const y = 76 + k * 32, ok = [1, 1, 0, 1, 1, 1, 0, 1][k];
      return c(446, y + 10, 10, ok ? MINT : 'none', ok ? '' : `stroke="${RUST}" stroke-width="2.5"`) +
        (ok ? p(`M441 ${y + 10}l4 4 8-9`, 'none', D(C, .55), 3) : p(`M442 ${y + 6}l8 8M450 ${y + 6}l-8 8`, 'none', RUST, 2.5)) +
        r(466, y + 4, 100 - k * 4, 8, WHITE, 4, 'opacity=".32"');
    }).join('') +
    r(420, 356, 170, 20, MINT, 6, 'opacity=".18"'),
    'Candlesticks beside a column of graded checks, passes and failures'),

  // E-commerce Listing Automation: a parcel moving down a line into finished listings
  'ecommerce-automation': (C) => svg(field(C) +
    glow(320, 320, 150, GOLD, .3) +
    // conveyor
    r(40, 318, 560, 16, D(C, .35), 8) + Array.from({ length: 12 }, (_, i) => c(64 + i * 46, 326, 5, L(C, .5))).join('') +
    // raw parcel
    `<g filter="url(#sh)">${p('M64 236l58-26 58 26v66l-58 26-58-26z', D(C, .45))}</g>` +
    p('M64 236l58 26 58-26M122 262v66', 'none', L(C, .55), 2, 'opacity=".7"') + r(140, 214, 34, 24, GOLD, 4, 'opacity=".9"') +
    p('M212 262H252', 'none', GOLD, 4, 'stroke-dasharray="6 8"') +
    [280, 400, 520].map((x, i) =>
      `<g filter="url(#sh2)">${card(x, 176, 104, 132, PAPER, 12)}</g>` +
      r(x + 10, 186, 84, 66, [L(GOLD, .5), L(TEAL, .55), L(BRICK, .55)][i], 8) +
      r(x + 10, 262, 62, 8, '#CFC9BF', 4) + r(x + 10, 276, 84, 6, '#E3DED5', 3) + r(x + 10, 288, 46, 6, '#E3DED5', 3) +
      c(x + 92, 290, 8, MINT) + p(`M${x + 88} 290l3 3 6-7`, 'none', D(C, .5), 2)).join('') +
    // returning loop
    p('M572 176 C 620 150, 620 116, 560 112 L 130 112 C 88 112, 78 190, 100 226', 'none', L(C, .5), 2.5, 'stroke-dasharray="5 8" opacity=".7"'),
    'A parcel moving down a line and coming off it as ready-made listings')
};
Object.assign(SCENES, BUILDS);

// ---------------------------------------------------------------- default for anything without a scene
// Same bespoke scene as the personal-finance slot this lesson filled.
SCENES['personal-finance-explained'] = SCENES['personal-finance'];

function genericScene(item, C) {
  const g = glyphSvg(item.slug, 120).replace('<svg', `<svg x="260" y="130" color="${D(C, .1)}"`);
  const chips = { lesson: [0, 1, 2, 3, 4].map(i => r(440 + i * 26, 230 - i * 22, 18, 100 + i * 22, L(C, .35 - i * .05), 6, 'opacity=".55"')).join(''),
    tool: p('M430 320 L470 290 L510 300 L550 250 L590 230', 'none', L(C, .55), 5),
    experiment: [0, 1, 2].map(i => c(480 + i * 40, 290 - i * 30, 20 - i * 3, L(C, .4), 'opacity=".55"')).join(''),
    talk: [40, 70, 50, 90, 40].map((h, i) => r(450 + i * 22, 280 - h / 2, 12, h, L(C, .45), 6)).join('') }[item.type] || '';
  return svg(field(C) + chips + glow(320, 190, 110, WHITE, .3) + card(230, 100, 180, 180, PAPER, 36) + g, `${item.name}, illustrated`);
}

// The colour a thing is drawn in: its own, else its box's, else a quiet neutral.
export function artColors(item, boxes = []) {
  if (item.colors?.length) return item.colors;
  const b = boxes.find(x => x.slug === item.box);
  if (b) return [b.color, b.labelInk];
  if (item.type === 'talk') return ['#3A3632', '#F2EFE8'];
  return ['#2E6F6B', '#FBFAF7'];
}
export const hasScene = slug => Object.prototype.hasOwnProperty.call(SCENES, slug);
export function cardArtSvg(item, boxes = []) {
  const [C, I] = artColors(item, boxes);
  return hasScene(item.slug) ? SCENES[item.slug](C, I) : genericScene(item, C, I);
}
export const cardArtPath = slug => `/art/cards/${slug}.svg`;
