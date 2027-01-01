// Рисованная панда, которая показывает движение. Поза: плечо s, таз h, стопы f и f2, кисти a и a2.
// Колени и локти считаются сами по длине костей; kn, kn2, el, el2 задают их вручную.
const UP = 18, TH = 26.5, N = 32, G = 133;
const stand = { s: [100, 38], h: [100, 78], f: [102, 130], f2: [98, 130], a: [106, 73] };
const quad = { s: [119, 96], h: [80, 102], kn: [80, 128], f: [56, 129], kn2: [80, 128], f2: [56, 129], a: [121, 130], a2: [121, 130], t: [48, 131], t2: [48, 131] };
const lie = { s: [70, 124], h: [110, 124], hd: [54, 121], f: [136, 100], f2: [136, 100], a: [72, 90], a2: [72, 90], t: [138, 91], t2: [138, 91], up: 1 };
const chairB = '<path d="M62 133V76M62 106H90M86 106V133"/>', chairF = '<path d="M158 133V72M158 98H130M134 98V133"/>', chairR = '<path d="M153 133V63M153 98H180M178 98V133"/>', wall = x => `<path d="M${x} 14V133"/>`, table = '<path d="M140 95H190M147 95V133M184 95V133"/>';
export const POSES = {
  squat0: { prop: chairB, p: [{ ...stand, a: [112, 72] }, { s: [93, 64], h: [79, 101], f: [104, 130], f2: [100, 130], a: [106, 92] }] },
  squat1: { prop: chairB, p: [{ ...stand, a: [110, 72] }, { s: [93, 64], h: [79, 101], f: [104, 130], f2: [100, 130], a: [127, 66] }] },
  squat2: { prop: chairB, jug: 'a', p: [{ ...stand, a: [119, 52] }, { s: [90, 62], h: [79, 101], f: [104, 130], f2: [100, 130], a: [110, 76] }] },
  push0: { prop: wall(153), p: [{ s: [116, 41], h: [105, 80], f: [92, 130], f2: [89, 130], a: [150, 44] }, { s: [134, 48], h: [116, 84], f: [92, 130], f2: [89, 130], a: [150, 44] }] },
  push1: { prop: table, p: [{ s: [125, 65], h: [97, 93], f: [60, 130], f2: [57, 130], a: [147, 91] }, { s: [137, 80], h: [104, 102], f: [60, 130], f2: [57, 130], a: [147, 91] }] },
  push2: { p: [{ s: [123, 95], h: [89, 115], kn: [66, 129], f: [46, 117], t: [39, 112], a: [124, 130] }, { s: [130, 113], h: [91, 122], kn: [66, 129], f: [46, 117], t: [39, 112], a: [124, 130] }] },
  push3: { p: [{ s: [117, 96], h: [80, 111], f: [32, 125], t: [34, 132], a: [120, 130] }, { s: [122, 114], h: [83, 120], f: [32, 125], t: [34, 132], a: [120, 130] }] },
  calf0: { prop: wall(143), p: [{ ...stand, s: [108, 38], h: [108, 78], f: [110, 130], f2: [106, 130], a: [140, 52] }, { s: [109, 29], h: [109, 69], f: [110, 121], f2: [106, 121], t: [118, 130], t2: [114, 130], a: [140, 52] }] },
  calf1: { prop: wall(143), p: [{ s: [108, 38], h: [108, 78], f: [110, 130], f2: [90, 112], t2: [86, 120], a: [140, 52] }, { s: [109, 29], h: [109, 69], f: [110, 121], t: [118, 130], f2: [91, 103], t2: [87, 111], a: [140, 52] }] },
  row0: { p: [{ ...stand, a: [134, 48], a2: [134, 48] }, { ...stand, s: [99, 38], a: [106, 58], a2: [106, 58] }] },
  row1: { prop: chairF, jug: 'a', p: [{ s: [113, 58], h: [81, 82], f: [94, 130], f2: [72, 130], a: [112, 93], a2: [139, 94] }, { s: [113, 57], h: [81, 82], f: [94, 130], f2: [72, 130], a: [97, 76], a2: [139, 94] }] },
  hinge0: { p: [{ ...stand, a: [108, 72] }, { s: [120, 62], h: [86, 82], f: [100, 130], f2: [96, 130], a: [103, 92] }] },
  hinge1: { jug: 'a', p: [{ ...stand, a: [113, 71] }, { s: [120, 62], h: [86, 82], f: [100, 130], f2: [96, 130], a: [120, 97] }] },
  legback: { prop: wall(143), p: [{ ...stand, s: [108, 38], h: [107, 78], f: [108, 130], f2: [106, 130], a: [140, 52] }, { s: [112, 39], h: [106, 78], f: [108, 130], f2: [66, 110], t2: [67, 119], a: [140, 52] }] },
  lunge0: { prop: chairR, p: [{ ...stand, s: [126, 38], h: [126, 78], f: [128, 130], f2: [124, 130], a: [152, 64] }, { s: [123, 45], h: [122, 85], f: [134, 130], f2: [89, 124], t2: [93, 132], a: [152, 66] }] },
  lunge1: { prop: chairR, p: [{ ...stand, s: [126, 38], h: [126, 78], f: [128, 130], f2: [124, 130], a: [152, 64] }, { s: [121, 57], h: [120, 97], f: [140, 130], f2: [80, 124], t2: [84, 132], a: [152, 68] }] },
  lunge2: { p: [{ ...stand }, { s: [97, 57], h: [96, 97], f: [116, 130], f2: [56, 124], t2: [60, 132], a: [104, 90] }] },
  lunge3: { jug: 'a', p: [{ ...stand, a: [117, 54] }, { s: [97, 57], h: [96, 97], f: [116, 130], f2: [56, 124], t2: [60, 132], a: [114, 72] }] },
  curl: { jug: 'a', p: [{ ...stand, a: [114, 70] }, { ...stand, a: [119, 46] }] },
  march0: { p: [{ ...stand }, { ...stand, f: [112, 117], a: [92, 72], a2: [116, 70] }, { ...stand }, { ...stand, f2: [110, 117], a: [116, 70], a2: [92, 72] }] },
  march1: { p: [{ ...stand }, { ...stand, f: [124, 104], a: [88, 71], a2: [122, 64] }, { ...stand }, { ...stand, f2: [122, 104], a: [122, 64], a2: [88, 71] }] },
  march2: { jug: 'a', p: [{ ...stand, a: [114, 70] }, { ...stand, f: [112, 118], a: [114, 70] }, { ...stand, a: [114, 70] }, { ...stand, f2: [110, 118], a: [114, 70] }] },
  bridge0: { p: [{ s: [52, 124], h: [92, 125], hd: [36, 122], f: [122, 128], f2: [119, 128], a: [86, 130], up: 1 }, { s: [54, 123], h: [90, 106], hd: [37, 122], f: [122, 128], f2: [119, 128], a: [86, 130], up: 1 }] },
  bridge1: { jug: 'h', p: [{ s: [52, 124], h: [92, 125], hd: [36, 122], f: [122, 128], f2: [119, 128], a: [82, 112], up: 1, e: 1 }, { s: [54, 123], h: [90, 106], hd: [37, 122], f: [122, 128], f2: [119, 128], a: [80, 96], up: 1, e: 1 }] },
  bug0: { p: [lie, { ...lie, f: [137, 126], t: [145, 123] }, lie, { ...lie, f2: [137, 126], t2: [145, 123] }] },
  bug1: { p: [lie, { ...lie, f: [159, 115], t: [162, 106], a2: [40, 105] }, lie, { ...lie, f2: [159, 115], t2: [162, 106], a: [40, 105] }] },
  bird0: { p: [quad, { ...quad, kn: [55, 99], f: [29, 97], t: [22, 101] }] },
  bird1: { p: [quad, { ...quad, kn: [55, 99], f: [29, 97], t: [22, 101], a2: [153, 88] }] },
  plank0: { p: [{ s: [126, 111], h: [90, 121], kn: [66, 129], f: [46, 117], t: [39, 112], el: [126, 129], a: [144, 129] }, { s: [126, 110], h: [90, 119.5], kn: [66, 129], f: [46, 117], t: [39, 112], el: [126, 129], a: [144, 129] }] },
  plank1: { p: [{ s: [126, 111], h: [87, 118], f: [36, 125], t: [38, 132], el: [126, 129], a: [144, 129] }, { s: [126, 110], h: [87, 116.5], f: [36, 125], t: [38, 132], el: [126, 129], a: [144, 129] }] },
};
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// Сустав между двумя точками: bend > 0 гнёт в сторону взгляда.
function joint(a, b, len, bend) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, h = Math.sqrt(Math.max(0, len * len - d * d / 4));
  return [(a[0] + b[0]) / 2 + bend * h * dy / d, (a[1] + b[1]) / 2 - bend * h * dx / d];
}
const full = p => {
  const dx = p.s[0] - p.h[0], dy = p.s[1] - p.h[1], d = Math.hypot(dx, dy), o = { ...p };
  o.f2 ??= p.f; o.a2 ??= p.a; o.t ??= [p.f[0] + 9, p.f[1] + 1]; o.t2 ??= p.f2 ? [p.f2[0] + 9, p.f2[1] + 1] : o.t; o.hd ??= [p.s[0] + dx / d * 17, p.s[1] + dy / d * 17];
  o.kn ??= joint(p.h, p.f, TH, p.k ?? 1); o.kn2 ??= p.f2 ? joint(p.h, p.f2, TH, p.k2 ?? 1) : o.kn;
  o.el ??= joint(p.s, p.a, UP, p.e ?? -1); o.el2 ??= p.a2 ? joint(p.s, p.a2, UP, p.e ?? -1) : o.el;
  return o;
};
const KEYS = ['s', 'h', 'hd', 'f', 'f2', 't', 't2', 'kn', 'kn2', 'a', 'a2', 'el', 'el2'];
function frames(poses) {
  const ps = poses.map(full), out = [];
  for (let i = 0; i <= N; i++) {
    const x = i / N * ps.length, j = Math.min(ps.length - 1, Math.floor(x)), raw = Math.min(1, Math.max(0, (x - j - .1) / .8)), t = (1 - Math.cos(raw * Math.PI)) / 2, a = ps[j], b = ps[(j + 1) % ps.length];
    out.push(Object.fromEntries(KEYS.map(k => [k, mix(a[k], b[k], t)])));
  }
  return out;
}
const r1 = n => Math.round(n * 10) / 10, pts = l => l.map(p => p.map(r1).join(' ')).join(' ');
export function figure(name, still, dur) {
  const P = POSES[name], fr = still ? [full(P.p[1])] : frames(P.p), sec = dur || P.p.length * 1.9;
  const line = (cls, keys) => `<polyline class="${cls}" points="${pts(keys.map(k => fr[0][k]))}">${still ? '' : `<animate attributeName="points" dur="${sec}s" repeatCount="indefinite" values="${fr.map(f => pts(keys.map(k => f[k]))).join(';')}"/>`}</polyline>`;
  const at = (f, inner) => `<g transform="translate(${f(fr[0]).map(r1).join(' ')})">${still ? '' : `<animateTransform attributeName="transform" type="translate" dur="${sec}s" repeatCount="indefinite" values="${fr.map(x => f(x).map(r1).join(' ')).join(';')}"/>`}${inner}</g>`;
  const jug = P.jug && at(x => (P.jug === 'h' ? [x.h[0], x.h[1] - 23] : [x.a[0] + 2, x.a[1] - 3]), '<g class="jug"><rect x="-3.5" y="-3" width="7" height="5" rx="1.5"/><path d="M-8 6q0-4 5-4.500h6q5 .5 5 4.500v12q0 3-3 3H-5q-3 0-3-3z"/><path class="w" d="M-8 11H8v7q0 3-3 3H-5q-3 0-3-3z"/></g>');
  return `<svg class="fig" viewBox="14 ${P.p.every(x => x.s[1] > 90) ? '58 178 80' : '-8 178 146'}" aria-hidden="true"><path class="ground" d="M18 ${G + 2}H188"/><g class="prop">${P.prop || ''}</g>${line('limb far', ['h', 'kn2', 'f2', 't2'])}${line('limb far', ['s', 'el2', 'a2'])}${line('limb', ['h', 'kn', 'f', 't'])}${line('torso', ['s', 'h'])}
    ${at(x => x.hd, `<g class="head"${P.p[0].up ? ' transform="rotate(-90)"' : ''}><circle class="ear" cx="-7.500" cy="-9" r="4.800"/><circle class="ear" cx="7" cy="-9.500" r="4.800"/><circle class="in" cx="-7.500" cy="-9" r="2.300"/><circle class="in" cx="7" cy="-9.500" r="2.300"/><circle class="face" r="11.500"/><ellipse class="muz" cx="6" cy="4" rx="5" ry="3.800"/><circle class="eye" cx="5" cy="-2" r="1.500"/><circle class="eye" cx="9.500" cy="2.500" r="1.400"/></g>`)}${jug || ''}${line('limb', ['s', 'el', 'a'])}</svg>`;
}
