// The rooms' furniture and equipment, each drawn by its shape (item.mesh) from the references that define it
// (item.refs: period and prop sheets in the Studio's reference library), at the size, place and facing the floor plan
// gives it. An item's own frame: across (x) is its width w, along its facing (y) its depth d, its front at +y; z up from
// z0. The front is the side that looks the way the item faces: a screen's glass, the way a desk's user looks.
import * as THREE from 'three';

const BEARING = { n: 0, ne: 45, e: 90, se: 135, s: 180, sw: 225, w: 270, nw: 315 };
const C = {   // colours from the reference sheets' swatches
  wood: '#8a6a45', oak: '#a5814f', darkoak: '#4a2e1c', dark: '#3a2618', metal: '#8a8d90', steel: '#b9bcbf', black: '#1c1c1e',
  fabric: '#3c4a66', red: '#a8322a', cork: '#b88a55', white: '#ecebe6', pot: '#9a4a2a', leaf: '#2f6b2a', leaf2: '#3d7f34',
  leather: '#2c4a32', paper: '#f1ede2', cub: '#c4b496', cubtrim: '#463428', plus2: '#595a50', plus2rear: '#474838', key: '#636361',
  pcw: '#c4bdad', pcwfront: '#94866f', st: '#b6bcad', stkey: '#dbddc8', ql: '#1a1d1e', hifi: '#3a3434', tvcab: '#4c4836',
  phone: '#756e64', phonedark: '#45423a', recorder: '#827661', laminate: '#e6dcc2', chrome: '#c8ccd0', mug: '#f5f5f2',
  sofa: '#6b4630', armgreen: '#3f5f3a', beige: '#cfc8b6', chalk: '#2c3a30', brass: '#c9a24a', gold: '#c9a24a',
};
const STRIPE = ['#ff2d2d', '#ffe14d', '#22c55e', '#22d3ee'];
const SPINES = ['#7a2a22', '#24456e', '#2f5a3c', '#c9a64a', '#e8e2d2', '#3b3b3f', '#a0522d', '#d23c3c', '#1f7a8c', '#5a3d6e'];

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const hash = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const pick = (r, a) => a[Math.floor(r() * a.length)];

// a drawing context in the item's frame, offset dx along its width (for repeated parts)
function maker(it, zFloor, out = [], dx = 0) {
  const th = -THREE.MathUtils.degToRad(BEARING[(it.faces || '').toLowerCase()] ?? 0);
  const put = (key, g, x, y, z) => { g.translate(x + dx, z, -y); g.rotateY(th); g.translate(it.x, zFloor + (it.z0 || 0), -it.y); out.push({ key, geo: g }); };
  const m = {
    out, geo: put,
    box(key, x0, x1, y0, y1, z0, z1) {
      if (x1 - x0 <= 1e-4 || z1 - z0 <= 1e-4 || y1 - y0 <= 1e-4) return;
      put(key, new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    },
    tilt(key, x, y, z, sx, sy, sz, a) {   // a box centred at (x, y, z), tipped a degrees about its width (top towards -y for a > 0)
      const g = new THREE.BoxGeometry(sx, sz, sy); g.rotateX(-THREE.MathUtils.degToRad(a)); put(key, g, x, y, z);
    },
    cyl(key, x, y, r, z0, z1, seg = 18, rTop = r) { put(key, new THREE.CylinderGeometry(rTop, r, z1 - z0, seg), x, y, (z0 + z1) / 2); },
    ball(key, x, y, z, r, sy = 1) { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(1, sy, 1); put(key, g, x, y, z); },
    legs(key, x0, x1, y0, y1, z1, t = 0.04, inset = 0.04) {
      for (const [lx, ly] of [[x0 + inset, y0 + inset], [x1 - inset, y0 + inset], [x0 + inset, y1 - inset], [x1 - inset, y1 - inset]]) m.box(key, lx - t / 2, lx + t / 2, ly - t / 2, ly + t / 2, 0, z1);
    },
    shift: (d) => maker(it, zFloor, out, dx + d),
  };
  return m;
}
const frameAround = (m, w, h, d, col) => { m.box(col, -w / 2, w / 2, -d / 2, d / 2, 0, 0.03); m.box(col, -w / 2, w / 2, -d / 2, d / 2, h - 0.03, h); m.box(col, -w / 2, -w / 2 + 0.03, -d / 2, d / 2, 0, h); m.box(col, w / 2 - 0.03, w / 2, -d / 2, d / 2, 0, h); };
const star = (m, key, n, len, z) => { for (let k = 0; k < n; k++) { const a = (k * 2 * Math.PI) / n, g = new THREE.BoxGeometry(len, 0.03, 0.04); g.translate(len / 2, 0, 0); g.rotateY(a); m.geo(key, g, 0, 0, z); m.ball(C.black, Math.cos(a) * len, -Math.sin(a) * len, 0.025, 0.025); } };

const S = {};
// ---------------------------------------------------------------- desks and tables
function dressDesk(m, it, r, h) {   // the desk is in use: paper, a pad, a pencil pot (office-stationery-1987)
  const { w, d } = it;
  m.box(C.paper, -w / 2 + 0.12, -w / 2 + 0.33, -d / 2 + 0.1, -d / 2 + 0.4, h, h + 0.004);
  if (r() > 0.4) m.box('#f3e9b0', w / 2 - 0.5, w / 2 - 0.29, -d / 2 + 0.12, -d / 2 + 0.42, h, h + 0.008);
  m.cyl('#2a2a2a', -w / 2 + 0.1, d / 2 - 0.12, 0.035, h, h + 0.1, 12);
  for (const c of ['#c8283c', '#24456e', '#d8b13a']) m.cyl(c, -w / 2 + 0.1 + (r() - 0.5) * 0.03, d / 2 - 0.12 + (r() - 0.5) * 0.03, 0.004, h + 0.1, h + 0.17, 5);
}
function drawers(m, x0, x1, y, h, n, col) { for (let k = 1; k <= n; k++) { const z = ((h - 0.06) * k) / n; m.box(col, x0 + 0.03, x1 - 0.03, y - 0.005, y, z - 0.008, z); m.box(C.brass, (x0 + x1) / 2 - 0.05, (x0 + x1) / 2 + 0.05, y - 0.015, y - 0.005, z - 0.11, z - 0.095); } }
S.desk = (m, it, r) => {   // an office desk: one pedestal of drawers on the user's right, a modesty panel (prop office-desk)
  const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2, col = /bench/i.test(it.name) ? C.oak : C.wood, pw = Math.min(0.42, w * 0.28);
  m.box(col, x0, x1, y0, y1, h - 0.03, h);
  m.box(col, x1 - pw, x1, y0 + 0.02, y1 - 0.02, 0.03, h - 0.03); drawers(m, x1 - pw, x1, y0 + 0.02, h, 3, C.dark);
  m.box(col, x0, x0 + 0.04, y0 + 0.02, y1 - 0.02, 0.03, h - 0.03);
  m.box(col, x0 + 0.04, x1 - pw, y1 - 0.04, y1 - 0.02, 0.3, h - 0.03);
  dressDesk(m, it, r, h);
};
S['desk-pedestal'] = (m, it, r) => {   // a twin-pedestal desk in dark oak with a leather top (prop pedestal-desk)
  const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  m.box(C.darkoak, x0, x1, y0, y1, h - 0.03, h); m.box(C.leather, x0 + 0.25, x1 - 0.25, y0 + 0.1, y1 - 0.12, h, h + 0.003);
  for (const xa of [x0, x1 - 0.45]) { m.box(C.darkoak, xa, xa + 0.45, y0 + 0.02, y1 - 0.02, 0.05, h - 0.03); m.box(C.dark, xa, xa + 0.45, y0 + 0.02, y1 - 0.02, 0, 0.05); drawers(m, xa, xa + 0.45, y0 + 0.02, h, 3, C.dark); }
  m.box(C.darkoak, x0 + 0.45, x1 - 0.45, y1 - 0.04, y1 - 0.02, 0.2, h - 0.03);
  dressDesk(m, it, r, h);
};
S.trestle = (m, it, r) => {   // a board on two A-frame trestles (prop trestle-bench)
  const { w, d, h } = it; m.box(C.oak, -w / 2, w / 2, -d / 2, d / 2, h - 0.035, h);
  for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) { for (const s of [-1, 1]) m.tilt(C.wood, x, s * d * 0.2, (h - 0.035) / 2, 0.05, 0.05, h, s * 14); m.box(C.wood, x - 0.025, x + 0.025, -d / 2 + 0.05, d / 2 - 0.05, h - 0.1, h - 0.035); }
  m.box(C.paper, -0.6, -0.2, -d / 2 + 0.08, -d / 2 + 0.38, h, h + 0.004);
};
S['gate-desk'] = (m, it) => { const { w, d, h } = it; m.box(C.dark, -w / 2, w / 2, -d / 2, d / 2, h - 0.03, h); m.legs(C.dark, -w / 2, w / 2, -d / 2, d / 2, h - 0.03); m.box(C.dark, -w / 2 + 0.04, w / 2 - 0.04, -d / 2 + 0.04, d / 2 - 0.04, 0.18, 0.2); };
S['meeting-table'] = (m, it) => {   // the long dark-oak table: pads and pencils at each place, a water jug and biscuits (floor plan)
  const { w, d, h } = it;
  m.box(C.darkoak, -w / 2, w / 2, -d / 2, d / 2, h - 0.045, h); m.box(C.darkoak, -w / 2 + 0.08, w / 2 - 0.08, -d / 2 + 0.08, d / 2 - 0.08, h - 0.12, h - 0.045);
  for (const x of [-w / 2 + 0.15, 0, w / 2 - 0.15]) for (const y of [-d / 2 + 0.15, d / 2 - 0.15]) m.box(C.darkoak, x - 0.045, x + 0.045, y - 0.045, y + 0.045, 0, h - 0.045);
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const x = -1.97 + k * 0.66, y = s * (d / 2 - 0.25); m.box(C.paper, x - 0.1, x + 0.1, y - 0.14, y + 0.14, h, h + 0.006); m.box('#d8b13a', x + 0.12, x + 0.13, y - 0.09, y + 0.09, h, h + 0.008); }
  m.cyl('#dfe9ee', 0, 0, 0.06, h, h + 0.22, 14, 0.05); m.cyl(C.white, 0.6, 0, 0.11, h, h + 0.015, 18);
  for (let k = 0; k < 6; k++) m.cyl('#c49255', 0.6 + Math.cos(k) * 0.05, Math.sin(k) * 0.05, 0.028, h + 0.015, h + 0.025, 10);
};
S['collation-table'] = (m, it) => {   // page proofs laid out in order (proof-correction)
  const { w, d, h } = it; m.box(C.oak, -w / 2, w / 2, -d / 2, d / 2, h - 0.03, h); m.legs(C.wood, -w / 2, w / 2, -d / 2, d / 2, h - 0.03, 0.05);
  for (let x = -w / 2 + 0.12; x < w / 2 - 0.2; x += 0.24) for (const y of [-0.17, 0.17]) { m.box(C.paper, x, x + 0.21, y - 0.148, y + 0.148, h, h + 0.003); for (let l = 0; l < 7; l++) m.box('#9a968e', x + 0.02, x + 0.19, y + 0.12 - l * 0.035, y + 0.123 - l * 0.035, h + 0.003, h + 0.004); }
};
S['round-table'] = (m, it) => {   // a round wooden table on a pedestal: a jigsaw half done, a framed photo (round-table-and-chairs)
  const h = it.h, r0 = it.w / 2;
  m.cyl(C.oak, 0, 0, r0, h - 0.03, h, 32); m.cyl(C.wood, 0, 0, 0.05, 0.05, h - 0.03, 10); m.cyl(C.wood, 0, 0, 0.3, 0, 0.05, 20, 0.25);
  m.box('#3f6c8f', -0.25, 0.15, -0.2, 0.1, h, h + 0.004); m.box('#6c9a4a', -0.25, 0.0, -0.2, -0.05, h + 0.004, h + 0.006);
  m.tilt(C.brass, 0.22, 0.2, h + 0.09, 0.13, 0.015, 0.18, -12);
};
// ---------------------------------------------------------------- screens
S.monitor = (m, it) => {   // Cub-type 14-inch colour monitor: metal case, dark trim, deep tube housing, vents (colour-monitor)
  const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  m.box(C.cub, x0, x1, y0 + d * 0.18, y1, 0, h); m.box(C.cub, x0 + w * 0.13, x1 - w * 0.13, y0, y0 + d * 0.19, h * 0.15, h * 0.85);
  m.box(C.cubtrim, x0 + 0.01, x1 - 0.01, y1, y1 + 0.012, 0.01, h - 0.01); m.box('screen', x0 + w * 0.1, x1 - w * 0.1, y1 + 0.012, y1 + 0.02, h * 0.16, h * 0.9);
  for (let k = 0; k < 6; k++) m.box(C.cubtrim, x0 + 0.04 + k * 0.05, x0 + 0.07 + k * 0.05, y0 + d * 0.3, y0 + d * 0.8, h, h + 0.002);
  m.box(C.black, x1 - 0.09, x1 - 0.03, y1 + 0.012, y1 + 0.022, 0.03, 0.05);
};
S['playtest-tv'] = (m, it) => {   // 22-inch colour set: dark cabinet, black bezel, control and speaker column at the right (living-room-colour-tv)
  const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  m.box(C.tvcab, x0, x1, y0 + 0.12, y1, 0, h); m.box(C.tvcab, x0 + 0.08, x1 - 0.08, y0, y0 + 0.13, 0.06, h - 0.06);
  m.box(C.black, x0 + 0.02, x1 - 0.16, y1, y1 + 0.01, 0.03, h - 0.03); m.box('screen', x0 + 0.06, x1 - 0.2, y1 + 0.01, y1 + 0.018, 0.07, h - 0.07);
  m.box('#2c231f', x1 - 0.15, x1 - 0.02, y1, y1 + 0.01, 0.03, h - 0.03);
  for (let k = 0; k < 6; k++) m.box(C.steel, x1 - 0.12, x1 - 0.05, y1 + 0.01, y1 + 0.016, h - 0.08 - k * 0.04, h - 0.065 - k * 0.04);
  for (let k = 0; k < 8; k++) m.box(C.black, x1 - 0.13, x1 - 0.04, y1 + 0.01, y1 + 0.014, 0.06 + k * 0.022, 0.07 + k * 0.022);
};
S['tv-bench'] = (m, it, r) => { const { w, d, h } = it; m.box(C.dark, -w / 2, w / 2, -d / 2, d / 2, h - 0.03, h); m.box(C.dark, -w / 2, w / 2, -d / 2, d / 2, 0.05, 0.08); for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) m.box(C.dark, x - 0.02, x + 0.02, -d / 2, d / 2, 0, h - 0.03); for (let k = 0; k < 10; k++) m.box(pick(r, ['#e6e3dc', '#ff2d2d', '#ffe14d', '#22c55e', '#22d3ee', '#222']), w / 2 - 0.4 + k * 0.018, w / 2 - 0.384 + k * 0.018, -d / 2 + 0.05, -d / 2 + 0.16, 0.08, 0.19); };
S['portable-tv'] = (m, it) => {   // 14-inch portable: dark case, silver surround, control column at the right, a loop aerial (portable-tv)
  const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  m.box('#342e2a', x0, x1, y0 + 0.08, y1, 0, h); m.box('#342e2a', x0 + 0.05, x1 - 0.05, y0, y0 + 0.09, 0.04, h - 0.04);
  m.box('#a8a8a4', x0 + 0.01, x1 - 0.01, y1, y1 + 0.008, 0.01, h - 0.01);
  m.box('#18181a', x0 + 0.025, x1 - 0.1, y1 + 0.008, y1 + 0.013, 0.03, h - 0.03); m.box('screen', x0 + 0.04, x1 - 0.115, y1 + 0.013, y1 + 0.019, 0.05, h - 0.05);
  for (let k = 0; k < 4; k++) m.box(C.steel, x1 - 0.08, x1 - 0.03, y1 + 0.008, y1 + 0.014, h - 0.07 - k * 0.03, h - 0.055 - k * 0.03);
  for (let k = 0; k < 6; k++) m.box(C.black, x1 - 0.085, x1 - 0.025, y1 + 0.008, y1 + 0.012, 0.05 + k * 0.018, 0.058 + k * 0.018);
  m.cyl(C.chrome, 0, y0 + 0.2, 0.004, h, h + 0.12, 6); m.geo(C.chrome, new THREE.TorusGeometry(0.08, 0.004, 6, 24), 0, y0 + 0.2, h + 0.2);
};
S['mono-monitor'] = (m, it) => { const { w, d, h } = it; m.box(C.st, -w / 2, w / 2, -d / 2 + 0.06, d / 2, 0, h); m.box(C.st, -w / 2 + 0.05, w / 2 - 0.05, -d / 2, -d / 2 + 0.07, 0.04, h - 0.04); m.box('#3a3d3a', -w / 2 + 0.02, w / 2 - 0.02, d / 2, d / 2 + 0.006, 0.03, h - 0.03); m.box('#e8ece6', -w / 2 + 0.05, w / 2 - 0.05, d / 2 + 0.006, d / 2 + 0.01, 0.06, h - 0.06); };
// ---------------------------------------------------------------- computers
S.plus2 = (m, it) => {   // grey Spectrum +2: raised rear strip, key field, tape deck at the right, the stripe (zx-spectrum-plus2)
  const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  m.box(C.plus2, x0, x1, y0, y1, 0, h * 0.55); m.box(C.plus2rear, x0, x1, y0, y0 + d * 0.22, h * 0.55, h);
  for (let row = 0; row < 5; row++) for (let k = 0; k < 11; k++) m.box(C.key, x0 + 0.02 + k * 0.022, x0 + 0.038 + k * 0.022, y1 - 0.025 - row * 0.022, y1 - 0.01 - row * 0.022, h * 0.55, h * 0.7 + row * 0.002);
  m.box(C.key, x0 + 0.07, x0 + 0.2, y1 - 0.132, y1 - 0.116, h * 0.55, h * 0.68);
  m.box('#313938', x1 - 0.165, x1 - 0.012, y0 + 0.04, y1 - 0.012, h * 0.55, h * 0.78); m.box('#9d937a', x1 - 0.15, x1 - 0.03, y0 + 0.06, y0 + 0.12, h * 0.78, h * 0.8);
  STRIPE.forEach((c, k) => m.box(c, x1 - 0.2 - (3 - k) * 0.008, x1 - 0.192 - (3 - k) * 0.008, y0 + 0.01, y0 + 0.05, h * 0.55, h * 0.995));
};
S.st = (m, it) => {   // ST-type: a pale grey wedge, keys and a darker function row (atari-st)
  const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  m.box(C.st, x0, x1, y0, y1, 0, h * 0.6); m.box(C.st, x0, x1, y0, y0 + d * 0.3, h * 0.6, h);
  for (let row = 0; row < 5; row++) for (let k = 0; k < 14; k++) m.box(C.stkey, x0 + 0.03 + k * 0.022, x0 + 0.049 + k * 0.022, y1 - 0.03 - row * 0.024, y1 - 0.012 - row * 0.024, h * 0.6, h * 0.72);
  for (let k = 0; k < 10; k++) m.box('#b2b2a2', x0 + 0.03 + k * 0.03, x0 + 0.055 + k * 0.03, y0 + d * 0.3, y0 + d * 0.36, h * 0.6, h * 0.72);
};
S.ql = (m, it) => { const { w, d, h } = it; m.box(C.ql, -w / 2, w / 2, -d / 2, d / 2, 0, h); for (let row = 0; row < 4; row++) m.box('#2a2d2e', -w / 2 + 0.04, w / 2 - 0.12, d / 2 - 0.03 - row * 0.025, d / 2 - 0.012 - row * 0.025, h, h + 0.004); for (const x of [w / 2 - 0.1, w / 2 - 0.05]) m.box('#000', x - 0.018, x + 0.018, -d / 2 - 0.001, -d / 2 + 0.02, h * 0.3, h * 0.7); m.box('#f8b85c', -w / 2 + 0.02, -w / 2 + 0.03, d / 2, d / 2 + 0.003, h * 0.7, h * 0.8); };
S.pcw = (m, it) => {   // PCW-type: monitor unit with its disc drive at the right and a green screen of text (pcw-8256)
  const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  m.box(C.pcw, x0, x1, y0 + 0.08, y1, 0, h); m.box(C.pcw, x0 + 0.06, x1 - 0.06, y0, y0 + 0.09, 0.05, h - 0.05);
  m.box(C.pcwfront, x0 + 0.01, x1 - 0.01, y1, y1 + 0.01, 0.01, h - 0.01); m.box('#42473a', x0 + 0.03, x1 - 0.12, y1 + 0.01, y1 + 0.016, 0.06, h - 0.05);
  for (let l = 0; l < 9; l++) m.box('#5e8559', x0 + 0.05, x0 + 0.15 + ((l * 37) % 13) * 0.01, y1 + 0.016, y1 + 0.018, h - 0.08 - l * 0.022, h - 0.072 - l * 0.022);
  m.box('#151413', x1 - 0.1, x1 - 0.03, y1 + 0.01, y1 + 0.014, h * 0.45, h * 0.5);
};
S['pcw-keyboard'] = (m, it) => { const { w, d, h } = it; m.tilt('#a1937a', 0, 0, h * 0.35, w, d, h * 0.7, -4); for (let row = 0; row < 5; row++) m.box('#c9bfa8', -w / 2 + 0.02, w / 2 - 0.02, d / 2 - 0.03 - row * 0.03, d / 2 - 0.01 - row * 0.03, h * 0.6, h); };
S.keyboard = (m, it) => { const { w, d, h } = it; m.tilt('#c8c1ae', 0, 0, h * 0.35, w, d, h * 0.7, -4); for (let row = 0; row < 5; row++) m.box('#e1dccb', -w / 2 + 0.02, w / 2 - 0.02, d / 2 - 0.03 - row * 0.027, d / 2 - 0.012 - row * 0.027, h * 0.6, h); };
S.drive = (m, it) => { const { w, d, h } = it; m.box('#cbbf9f', -w / 2, w / 2, -d / 2, d / 2, 0, h); m.box('#111', -w / 2 + 0.03, w / 2 - 0.03, d / 2, d / 2 + 0.004, h * 0.45, h * 0.6); m.box('#d33', w / 2 - 0.03, w / 2 - 0.02, d / 2, d / 2 + 0.004, h * 0.2, h * 0.3); };
S['drive-stack'] = (m, it) => { const { w, d, h } = it; for (const z0 of [0, h / 2]) { m.box('#cbbf9f', -w / 2, w / 2, -d / 2, d / 2, z0, z0 + h / 2 - 0.004); m.box('#111', -w / 2 + 0.05, w / 2 - 0.05, d / 2, d / 2 + 0.004, z0 + 0.04, z0 + 0.06); } };
S['test-unit'] = (m, it) => { const { w, d, h } = it; m.box('#cbbf9f', -w / 2, w / 2, -d / 2, d / 2, 0, h); m.box('screen', -w / 2 + 0.02, -w / 2 + 0.14, d / 2, d / 2 + 0.006, 0.03, h - 0.03); for (let k = 0; k < 4; k++) m.cyl(C.black, w / 2 - 0.12 + k * 0.03, d / 2 + 0.005, 0.009, h * 0.45, h * 0.45 + 0.01, 8); };
S['data-recorder'] = (m, it) => { const { w, d, h } = it; m.box(C.recorder, -w / 2, w / 2, -d / 2, d / 2, 0, h); m.box('#9d937a', -w / 2 + 0.015, w / 2 - 0.015, -d / 2 + 0.02, d / 2 - 0.08, h, h + 0.004); for (let k = 0; k < 6; k++) m.box('#615c56', -w / 2 + 0.01 + k * 0.021, -w / 2 + 0.028 + k * 0.021, d / 2 - 0.06, d / 2 - 0.005, h, h + 0.01); };
S.tapes = (m, it, r) => {   // a data recorder and a stack of cassette cases (data-recorder, cassette-case)
  m.box(C.recorder, -0.07, 0.07, -0.125, 0.125, 0, 0.05); m.box('#9d937a', -0.055, 0.055, -0.1, 0.05, 0.05, 0.054);
  for (let k = 0; k < 4; k++) { m.box('#e6e3dc', 0.08, 0.15, -0.055, 0.055, 0.017 * k, 0.017 * k + 0.016); m.box(pick(r, STRIPE), 0.08, 0.15, 0.054, 0.056, 0.017 * k + 0.002, 0.017 * k + 0.014); }
};
// ---------------------------------------------------------------- sound
S.hifi = (m, it) => {   // compact system: a black stack (tuner, amplifier and its lit analyser, twin deck) between two speakers (sony-hifi-1986)
  const { w, d, h } = it, sw = w * 0.22, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  for (const xa of [x0, x1 - sw]) { m.box(C.hifi, xa, xa + sw, y0, y1, 0, h); m.box('#141414', xa + 0.01, xa + sw - 0.01, y1, y1 + 0.006, 0.02, h - 0.02); m.cyl('#262626', xa + sw / 2, y1 + 0.006, sw * 0.32, h * 0.3, h * 0.3 + 0.004, 18); }
  const sx0 = x0 + sw + 0.01, sx1 = x1 - sw - 0.01;
  m.box(C.hifi, sx0, sx1, y0, y1, 0, h);
  for (const [a, b, c] of [[0.02, 0.3, '#383433'], [0.32, 0.6, '#4d4342'], [0.62, 0.97, '#665a55']]) m.box(c, sx0 + 0.008, sx1 - 0.008, y1, y1 + 0.006, h * a, h * b);
  for (let k = 0; k < 7; k++) m.box('#00d84a', sx0 + 0.03 + k * 0.02, sx0 + 0.038 + k * 0.02, y1 + 0.006, y1 + 0.009, h * 0.66, h * (0.7 + 0.04 * ((k * 3) % 5)));
  const mid = (sx0 + sx1) / 2; m.box('#000', sx0 + 0.02, mid - 0.01, y1 + 0.006, y1 + 0.009, h * 0.06, h * 0.26); m.box('#000', mid + 0.01, sx1 - 0.02, y1 + 0.006, y1 + 0.009, h * 0.06, h * 0.26);
};
S['hifi-cabinet'] = (m, it, r) => { const { w, d, h } = it; m.box(C.dark, -w / 2, w / 2, -d / 2, d / 2, 0.04, h); m.box('#262019', -w / 2 + 0.02, w / 2 - 0.02, -d / 2 + 0.01, d / 2 - 0.02, 0, 0.04); m.box('#6a7a80', -w / 2 + 0.03, -0.01, d / 2, d / 2 + 0.006, 0.08, h - 0.04); m.box('#6a7a80', 0.01, w / 2 - 0.03, d / 2, d / 2 + 0.006, 0.08, h - 0.04); };
S['record-cabinet'] = (m, it, r) => { const { w, d, h } = it; m.box(C.wood, -w / 2, w / 2, -d / 2, -d / 2 + 0.02, 0.05, h); m.box(C.wood, -w / 2, w / 2, -d / 2, d / 2, h - 0.02, h); m.box(C.wood, -w / 2, w / 2, -d / 2, d / 2, 0.05, 0.07); for (const x of [-w / 2, w / 2 - 0.02, 0]) m.box(C.wood, x, x + 0.02, -d / 2, d / 2, 0.05, h); m.box(C.dark, -w / 2 + 0.02, w / 2 - 0.02, -d / 2 + 0.02, d / 2, 0, 0.05); for (let x = -w / 2 + 0.03; x < w / 2 - 0.03; x += 0.011) if (Math.abs(x) > 0.02) m.box(pick(r, ['#111', '#222', '#d8d0c0', '#c33', '#246', '#ddd']), x, x + 0.008, -d / 2 + 0.04, d / 2 - 0.05, 0.07, 0.38); };
S.mixer = (m, it) => { const { w, d, h } = it; m.tilt('#2b2b2e', 0, 0, h * 0.4, w, d, h * 0.7, -8); for (let k = 0; k < 12; k++) { const x = -w / 2 + 0.04 + k * 0.04; for (let j = 0; j < 4; j++) m.cyl(['#c33', '#ddd', '#38c', '#ddd'][j], x, d / 2 - 0.06 - j * 0.07, 0.008, h * 0.7, h * 0.7 + 0.02, 8); m.box('#999', x - 0.004, x + 0.004, -d / 2 + 0.04, -d / 2 + 0.13, h * 0.75, h * 0.78); } };
S.synth = (m, it) => {   // K1-type on an X-stand: black body, keys, green buttons, the lit display (kawai-k1-type)
  const { w, d } = it, z = 0.82;
  for (const x of [-w * 0.32, w * 0.32]) for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.03, z * 1.12, 0.03); g.rotateX(s * 0.55); m.geo(C.black, g, x, 0, z / 2); }
  m.box('#04090a', -w / 2, w / 2, -d / 2, d / 2, z, z + 0.08); m.box('#9a9d8b', -w / 2 + 0.06, w / 2 - 0.06, d / 2 - 0.15, d / 2, z + 0.04, z + 0.06);
  for (let k = 0; k < 35; k++) if ([1, 3, 6, 8, 10].includes(k % 12)) m.box('#111', -w / 2 + 0.06 + k * 0.0235, -w / 2 + 0.075 + k * 0.0235, d / 2 - 0.15, d / 2 - 0.06, z + 0.06, z + 0.075);
  for (let k = 0; k < 6; k++) m.box('#367f58', -0.2 + k * 0.05, -0.17 + k * 0.05, -d / 2 + 0.03, -d / 2 + 0.06, z + 0.08, z + 0.088);
  m.box('#a2a176', 0.1, 0.25, -d / 2 + 0.03, -d / 2 + 0.07, z + 0.08, z + 0.084);
};
S['patch-cables'] = (m, it) => { m.box(C.steel, -0.02, 0.02, -0.05, 0.05, it.h - 0.04, it.h); for (let k = 0; k < 6; k++) { const g = new THREE.TorusGeometry(0.08 + k * 0.01, 0.005, 5, 20, Math.PI * 1.6); g.rotateZ(Math.PI * 1.2); m.geo(['#c33', '#111', '#36c', '#ddd', '#222', '#c93'][k], g, 0, 0, it.h - 0.12 - k * 0.02); } };
// ---------------------------------------------------------------- seats
S.swivel = (m) => {   // typist's swivel chair: fabric seat and back on a column, five-star base (prop swivel-chair)
  const seat = 0.46; m.box(C.fabric, -0.23, 0.23, -0.2, 0.24, seat - 0.07, seat); m.tilt(C.fabric, 0, -0.24, seat + 0.3, 0.42, 0.06, 0.4, -8);
  m.box(C.black, -0.02, 0.02, -0.26, -0.22, seat - 0.05, seat + 0.12); m.cyl(C.black, 0, 0, 0.025, 0.08, seat - 0.07, 8); star(m, C.black, 5, 0.29, 0.06);
};
S['exec-chair'] = (m) => {   // leather executive swivel chair: buttoned high back, arms, chrome base (executive-chair-1980s)
  const seat = 0.48, col = '#3b2418';
  m.box(col, -0.26, 0.26, -0.22, 0.28, seat - 0.1, seat); m.tilt(col, 0, -0.27, seat + 0.36, 0.5, 0.12, 0.62, -6);
  for (const x of [-0.29, 0.29]) m.box(col, x - 0.05, x + 0.05, -0.2, 0.25, seat, seat + 0.2);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) m.ball('#24160e', -0.14 + i * 0.14, -0.2 - j * 0.012, seat + 0.18 + j * 0.13, 0.012);
  m.cyl(C.chrome, 0, 0, 0.03, 0.08, seat - 0.1, 10); star(m, C.chrome, 5, 0.31, 0.06);
};
S.chair = (m, it) => {   // a plain wooden chair: four legs, a seat, a two-rail back (prop wooden-chair)
  const { w, d } = it, seat = 0.45, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  m.legs(C.wood, x0, x1, y0, y1, seat - 0.03, 0.035, 0.03); m.box(C.oak, x0, x1, y0, y1, seat - 0.03, seat);
  for (const x of [x0 + 0.03, x1 - 0.03]) m.box(C.wood, x - 0.018, x + 0.018, y0 + 0.012, y0 + 0.048, seat, it.h);
  for (const z of [seat + 0.2, it.h - 0.07]) m.box(C.wood, x0 + 0.03, x1 - 0.03, y0 + 0.015, y0 + 0.045, z, z + 0.06);
};
S['meeting-chair'] = (m, it) => {   // green leather boardroom chair, dark oak frame, brass nails (executive-chair-1980s)
  const { w, d } = it, seat = 0.47, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  m.legs(C.darkoak, x0, x1, y0, y1, seat - 0.06, 0.04, 0.03); m.box(C.leather, x0 + 0.01, x1 - 0.01, y0 + 0.02, y1, seat - 0.07, seat);
  m.box(C.darkoak, x0 + 0.02, x1 - 0.02, y0, y0 + 0.05, seat, it.h); m.box(C.leather, x0 + 0.05, x1 - 0.05, y0 + 0.05, y0 + 0.07, seat + 0.08, it.h - 0.05);
  for (let k = 0; k < 7; k++) m.ball(C.brass, x0 + 0.06 + k * ((w - 0.12) / 6), y0 + 0.072, it.h - 0.05, 0.007);
};
S.stool = (m, it) => {   // draughtsman's stool: round seat, four splayed legs, a foot ring (drafting-stool)
  const h = it.h, r0 = Math.min(it.w, it.d) / 2; m.cyl(C.oak, 0, 0, r0 * 0.8, h - 0.04, h, 20);
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2, g = new THREE.CylinderGeometry(0.014, 0.014, h, 6); m.geo(C.metal, g, Math.cos(a) * r0 * 0.6, Math.sin(a) * r0 * 0.6, h / 2 - 0.02); }
  const ring = new THREE.TorusGeometry(r0 * 0.62, 0.01, 6, 24); ring.rotateX(Math.PI / 2); m.geo(C.metal, ring, 0, 0, 0.25);
};
S.sofa = (m, it) => {   // a brown three-seater: back, arms, three seat and back cushions, a scatter cushion (sofa-1980s)
  const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2, cw = (w - 0.36) / 3;
  m.box(C.sofa, x0, x1, y0, y0 + 0.22, 0.1, h); m.box(C.sofa, x0, x0 + 0.18, y0, y1, 0.1, 0.62); m.box(C.sofa, x1 - 0.18, x1, y0, y1, 0.1, 0.62); m.box(C.sofa, x0 + 0.18, x1 - 0.18, y0 + 0.2, y1, 0.1, 0.32);
  for (let k = 0; k < 3; k++) { const a = x0 + 0.18 + k * cw; m.box('#7a5238', a + 0.01, a + cw - 0.01, y0 + 0.22, y1 - 0.01, 0.32, 0.44); m.tilt('#7a5238', a + cw / 2, y0 + 0.3, 0.62, cw - 0.02, 0.14, 0.36, -10); }
  for (const x of [x0 + 0.08, x1 - 0.08]) for (const y of [y0 + 0.08, y1 - 0.08]) m.cyl(C.dark, x, y, 0.025, 0, 0.1, 8);
  m.tilt('#c49a3a', x1 - 0.4, y0 + 0.36, 0.6, 0.36, 0.12, 0.32, -15);
};
S.armchair = (m, it) => { const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2; m.box(C.armgreen, x0, x1, y0, y0 + 0.2, 0.08, h); m.box(C.armgreen, x0, x0 + 0.17, y0, y1, 0.08, 0.62); m.box(C.armgreen, x1 - 0.17, x1, y0, y1, 0.08, 0.62); m.box('#4d7046', x0 + 0.17, x1 - 0.17, y0 + 0.2, y1, 0.08, 0.44); for (const x of [x0 + 0.06, x1 - 0.06]) for (const y of [y0 + 0.06, y1 - 0.06]) m.cyl(C.dark, x, y, 0.02, 0, 0.08, 8); };
S['visitors-bench'] = (m, it) => { const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2; m.box(C.red, x0, x1, y0 + 0.05, y1, 0.36, 0.46); m.box(C.red, x0, x1, y0, y0 + 0.08, 0.46, h); for (let k = 0; k < 12; k++) m.ball('#7a1f1a', x0 + 0.08 + k * ((w - 0.16) / 11), y0 + 0.082, 0.65, 0.01); m.legs(C.darkoak, x0, x1, y0, y1, 0.36, 0.05, 0.04); };
S.beanbag = (m, it) => { m.ball(C.red, 0, 0, 0.2, it.w / 2, 0.45); m.ball('#b8392f', -0.05, -0.15, 0.36, it.w * 0.32, 0.5); };
// ---------------------------------------------------------------- storage
S.bookshelf = (m, it, r) => {   // wooden bookcase in 0.9 m bays, books or box files on its shelves (bookshelf, office-storage-1980s)
  const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2, n = Math.max(2, Math.round(h / 0.36)), bays = Math.max(1, Math.round(w / 0.9)), files = it.mesh === 'boxfiles';
  m.box(C.wood, x0, x0 + 0.02, y0, y1, 0, h); m.box(C.wood, x1 - 0.02, x1, y0, y1, 0, h); m.box(C.dark, x0, x1, y0, y0 + 0.01, 0, h); m.box(C.wood, x0, x1, y0, y1, h - 0.02, h);
  for (let b = 1; b < bays; b++) { const x = x0 + (w * b) / bays; m.box(C.wood, x - 0.01, x + 0.01, y0, y1, 0, h); }
  for (let k = 0; k < n; k++) {
    const z = 0.08 + ((h - 0.1) * k) / n, room = (h - 0.1) / n - 0.03; m.box(C.wood, x0, x1, y0, y1, z - 0.018, z);
    let x = x0 + 0.03;
    while (x < x1 - 0.06) {
      const bw = files ? 0.075 : 0.022 + r() * 0.045, bh = files ? Math.min(0.29, room) : room * (0.6 + r() * 0.4);
      if (r() > 0.1) m.box(files ? pick(r, ['#2a3f6e', '#2f5a3c', '#7a2a22', '#3b3b3f']) : pick(r, SPINES), x, Math.min(x + bw - 0.003, x1 - 0.03), y0 + 0.02, y1 - 0.02 - r() * 0.04, z, z + bh);
      x += bw;
    }
  }
};
S.boxfiles = S.bookshelf;
S.filing = (m, it) => {   // four-drawer steel cabinet: drawer fronts, handles and card holders (prop filing-cabinet)
  const { w, d, h } = it, n = Math.max(2, Math.round(h / 0.32)), y1 = d / 2;
  m.box('#8f9290', -w / 2, w / 2, -d / 2, d / 2, 0, h);
  for (let k = 0; k < n; k++) { const z0 = 0.03 + ((h - 0.05) * k) / n, z1 = z0 + (h - 0.05) / n - 0.01; m.box('#9a9d9b', -w / 2 + 0.015, w / 2 - 0.015, y1, y1 + 0.012, z0, z1); m.box(C.steel, -0.07, 0.07, y1 + 0.012, y1 + 0.03, z1 - 0.09, z1 - 0.065); m.box(C.paper, -0.04, 0.04, y1 + 0.012, y1 + 0.015, z1 - 0.05, z1 - 0.025); }
};
S['plan-chest'] = (m, it) => { const { w, d, h } = it; m.box(C.darkoak, -w / 2, w / 2, -d / 2, d / 2, 0.06, h); m.box(C.dark, -w / 2 + 0.02, w / 2 - 0.02, -d / 2 + 0.02, d / 2 - 0.02, 0, 0.06); for (let k = 0; k < 6; k++) { const z = 0.08 + k * ((h - 0.1) / 6); m.box('#5a3826', -w / 2 + 0.02, w / 2 - 0.02, d / 2, d / 2 + 0.01, z, z + (h - 0.1) / 6 - 0.008); for (const x of [-0.15, 0.15]) m.box(C.brass, x - 0.05, x + 0.05, d / 2 + 0.01, d / 2 + 0.02, z + 0.04, z + 0.055); } m.box(C.paper, -w / 2 + 0.1, w / 2 - 0.3, -d / 2 + 0.1, d / 2 - 0.15, h, h + 0.004); };
S.drawers = (m, it) => { const { w, d, h } = it; m.box(C.wood, -w / 2, w / 2, -d / 2, d / 2, 0.05, h); m.box(C.dark, -w / 2 + 0.02, w / 2 - 0.02, -d / 2 + 0.02, d / 2 - 0.02, 0, 0.05); for (let c = 0; c < 2; c++) for (let k = 0; k < 3; k++) { const x0 = -w / 2 + 0.02 + c * (w / 2 - 0.01), z = 0.07 + k * ((h - 0.09) / 3); m.box('#9a7650', x0, x0 + w / 2 - 0.03, d / 2, d / 2 + 0.012, z, z + (h - 0.09) / 3 - 0.01); m.box(C.brass, x0 + w / 4 - 0.05, x0 + w / 4 + 0.03, d / 2 + 0.012, d / 2 + 0.022, z + 0.1, z + 0.115); } };
function plantOn(m, r, x, y, z0, pr, h) { m.cyl(C.pot, x, y, pr, z0, z0 + pr * 1.4, 14, pr * 1.15); for (let k = 0; k < 6; k++) m.ball(k % 2 ? C.leaf : C.leaf2, x + (r() - 0.5) * pr * 1.6, y + (r() - 0.5) * pr * 1.6, z0 + pr * 1.4 + h * (0.3 + r() * 0.5), pr * (0.7 + r() * 0.4), 0.9); }
S['low-cabinet'] = (m, it, r) => { const { w, d, h } = it; m.box(C.wood, -w / 2, w / 2, -d / 2, d / 2, 0.05, h); m.box('#cfe0e6', -w / 2 + 0.03, w / 2 - 0.03, d / 2, d / 2 + 0.006, 0.08, h - 0.04); let x = -w / 2 + 0.05; while (x < w / 2 - 0.08) { const bw = 0.03 + r() * 0.04; m.box(pick(r, SPINES), x, x + bw - 0.004, -d / 2 + 0.05, d / 2 - 0.05, 0.09, 0.31 + r() * 0.12); x += bw; } plantOn(m, r, w / 2 - 0.2, 0, h, 0.08, 0.25); };
S.taboret = (m, it, r) => {   // an artist's taboret: a red drum trolley on castors, swing-out trays, paint pots, brushes in a jar (artists-taboret)
  const { w, d, h } = it, R = Math.min(w, d) / 2;
  m.cyl('#b8392f', 0, 0, R, 0.05, h, 20); for (let k = 1; k < 4; k++) m.cyl('#8e2a22', 0, 0, R + 0.005, 0.05 + k * (h / 4), 0.06 + k * (h / 4), 20);
  for (let k = 0; k < 3; k++) m.ball(C.black, Math.cos(k * 2.1) * R * 0.7, Math.sin(k * 2.1) * R * 0.7, 0.025, 0.025);
  for (let k = 0; k < 4; k++) m.cyl(pick(r, ['#c33', '#36c', '#ec3', '#3a3', '#fff', '#222']), -0.12 + k * 0.06, 0.07, 0.025, h, h + 0.06, 10);
  m.cyl('#cfe0e6', 0.09, -0.08, 0.04, h, h + 0.12, 10); for (let k = 0; k < 5; k++) m.cyl('#a5814f', 0.09 + (r() - 0.5) * 0.04, -0.08 + (r() - 0.5) * 0.04, 0.004, h + 0.1, h + 0.25, 4);
};
S['proof-rack'] = (m, it, r) => { const { w, d, h } = it; m.box(C.oak, -w / 2, w / 2, -d / 2, -d / 2 + 0.01, 0, h); for (let i = 0; i <= 6; i++) { const x = -w / 2 + (w * i) / 6; m.box(C.oak, x - 0.008, x + 0.008, -d / 2, d / 2, 0, h); } for (let j = 0; j <= 6; j++) { const z = (h * j) / 6; m.box(C.oak, -w / 2, w / 2, -d / 2, d / 2, z - 0.008, z + 0.008); if (j < 6) for (let i = 0; i < 6; i++) if (r() > 0.35) m.box(C.paper, -w / 2 + (w * i) / 6 + 0.02, -w / 2 + (w * (i + 1)) / 6 - 0.02, -d / 2 + 0.03, d / 2 - 0.02, z + 0.01, z + 0.03 + r() * 0.05); } };
S['side-table'] = (m, it) => { const h = it.h; m.cyl(C.darkoak, 0, 0, it.w / 2, h - 0.025, h, 24); m.cyl(C.darkoak, 0, 0, 0.03, 0, h - 0.025, 8); m.cyl(C.darkoak, 0, 0, 0.16, 0, 0.03, 16); m.cyl('#c9b48a', 0, 0, 0.07, h, h + 0.25, 16, 0.05); m.cyl('lampshade', 0, 0, 0.15, h + 0.25, h + 0.45, 20, 0.1); };
// ---------------------------------------------------------------- on the walls (their back on the wall, their face at +y)
function cards(m, r, w, h, d) {
  for (let x = -w / 2 + 0.08; x < w / 2 - 0.12; x += 0.12 + r() * 0.04) for (let z = 0.08; z < h - 0.15; z += 0.11 + r() * 0.04) if (r() > 0.25) {
    const cw = 0.075 + r() * 0.03; m.box(pick(r, ['#f1ede2', '#ffe9a8', '#bfe0f0', '#f6c6c6', '#d8f0c8']), x, x + cw, d / 2, d / 2 + 0.003, z, z + 0.05 + r() * 0.03); m.box('#c33', x + cw / 2 - 0.004, x + cw / 2 + 0.004, d / 2 + 0.003, d / 2 + 0.008, z + 0.045, z + 0.053);
  }
}
S.pinboard = (m, it, r) => {   // cork in a timber frame, cards and papers pinned up; a long one is two boards butted together (wall-boards-1980s)
  const { w, d, h } = it, two = w > 2.2, bw = two ? w / 2 - 0.03 : w;
  for (const cx of two ? [-w / 4, w / 4] : [0]) { const mm = m.shift(cx); mm.box(C.cork, -bw / 2, bw / 2, -d / 2, d / 2, 0, h); frameAround(mm, bw, h, d + 0.01, C.wood); cards(mm, r, bw, h, d); }
};
S.milestone = (m, it, r) => {   // the milestone board: cork in columns, a coloured header each, index cards pinned under them (prop milestone-board)
  const { w, d, h } = it, cols = 6, cw = (w - 0.1) / cols; m.box(C.cork, -w / 2, w / 2, -d / 2, d / 2, 0, h); frameAround(m, w, h, d + 0.01, C.wood);
  for (let c = 0; c < cols; c++) {
    const x = -w / 2 + 0.05 + c * cw; m.box(STRIPE[c % 4], x + 0.02, x + cw - 0.02, d / 2, d / 2 + 0.003, h - 0.14, h - 0.06); m.box('#3a2a1a', x + cw - 0.003, x + cw, d / 2, d / 2 + 0.002, 0.05, h - 0.16);
    for (let k = 0; k < 2 + Math.floor(r() * 7); k++) { const z = h - 0.27 - k * 0.12; m.box(pick(r, ['#f1ede2', '#ffe9a8', '#f1ede2', '#bfe0f0']), x + 0.04, x + cw - 0.04, d / 2, d / 2 + 0.003, z, z + 0.09); m.box('#c33', x + cw / 2 - 0.005, x + cw / 2 + 0.005, d / 2 + 0.003, d / 2 + 0.009, z + 0.075, z + 0.085); }
  }
};
S.whiteboard = (m, it, r) => { const { w, d, h } = it; m.box(C.white, -w / 2, w / 2, -d / 2, d / 2, 0, h); frameAround(m, w, h, d + 0.01, C.steel); for (let l = 0; l < 6; l++) m.box(pick(r, ['#2a4aa0', '#c33', '#222', '#2a8a3a']), -w / 2 + 0.1, -w / 2 + 0.2 + r() * (w - 0.4), d / 2, d / 2 + 0.002, h - 0.15 - l * 0.12, h - 0.14 - l * 0.12); m.box(C.steel, -w / 2 + 0.05, w / 2 - 0.05, d / 2, d / 2 + 0.05, -0.02, 0); };
S.chalkboard = (m, it) => { const { w, d, h } = it; m.box(C.chalk, -w / 2, w / 2, -d / 2, d / 2, 0, h); frameAround(m, w, h, d + 0.01, C.wood); for (let l = 0; l < 5; l++) for (let k = 0; k < 5; k++) m.box('#d8dcd2', -w / 2 + 0.1 + k * 0.22, -w / 2 + 0.25 + k * 0.22, d / 2, d / 2 + 0.002, h - 0.18 - l * 0.14, h - 0.17 - l * 0.14); m.box(C.wood, -w / 2, w / 2, d / 2, d / 2 + 0.05, -0.02, 0); };
S.letterboard = (m, it, r) => {   // a wipe-clean year planner: twelve month rows, holidays in coloured strips (wall-boards-1980s)
  const { w, d, h } = it; m.box(C.white, -w / 2, w / 2, -d / 2, d / 2, 0, h); frameAround(m, w, h, d + 0.01, C.steel);
  for (let k = 0; k < 12; k++) { const z = 0.04 + k * ((h - 0.08) / 12); m.box('#c8c8c0', -w / 2 + 0.03, w / 2 - 0.03, d / 2, d / 2 + 0.001, z, z + 0.002); if (r() > 0.4) { const x = -w / 2 + 0.1 + r() * (w - 0.4); m.box(pick(r, ['#e33', '#36c', '#3a3', '#ec3']), x, x + 0.06 + r() * 0.2, d / 2, d / 2 + 0.003, z + 0.005, z + (h - 0.08) / 12 - 0.005); } }
};
S.print = (m, it, r) => {   // a framed print: frame, mount and a picture in colour fields (framed-prints-1980s)
  const { w, d, h } = it; frameAround(m, w, h, d, pick(r, [C.black, C.chrome, C.dark]));
  m.box(C.white, -w / 2 + 0.03, w / 2 - 0.03, -d / 2, d / 2 - 0.003, 0.03, h - 0.03);
  const cols = pick(r, [['#e8b13a', '#2a5a8a', '#c33'], ['#7fb0c8', '#e9dcc0', '#20406a'], ['#d9573a', '#f1e3c0', '#2f5a3c'], ['#1a1a1a', '#e33', '#f4f1e8']]);
  for (let k = 0; k < 3; k++) m.box(cols[k], -w / 2 + 0.07, w / 2 - 0.07, -d / 2, d / 2 + 0.001, 0.07 + (k * (h - 0.14)) / 3, 0.07 + ((k + 1) * (h - 0.14)) / 3);
};
S['dalex-poster'] = (m, it) => {   // the Dalex poster: black, the company's four-colour stripe (prop dalex-poster; Dalex's own mark)
  const { w, d, h } = it, s = (h * 0.35) / 4; m.box(C.black, -w / 2, w / 2, -d / 2, d / 2, 0, h);
  STRIPE.forEach((c, k) => m.box(c, -w / 2 + 0.05, w / 2 - 0.05, d / 2, d / 2 + 0.003, 0.1 + s * k, 0.1 + s * (k + 1) - 0.005));
  m.box('#f4efe2', -w / 2 + 0.08, w / 2 - 0.08, d / 2, d / 2 + 0.003, h - 0.25, h - 0.12);
};
S['gold-disc'] = (m, it, r) => {   // two framed gig posters either side of a framed gold disc (framed-prints-1980s)
  const { w, d } = it, pw = 0.38; S.print(m.shift(-w / 2 + pw / 2), { ...it, w: pw }, r); S.print(m.shift(w / 2 - pw / 2), { ...it, w: pw }, r);
  frameAround(m, 0.41, 0.515, 0.03, C.black); m.box('#141414', -0.18, 0.18, -0.015, 0.012, 0.03, 0.485);
  const g = new THREE.CylinderGeometry(0.151, 0.151, 0.003, 40); g.rotateX(Math.PI / 2); m.geo(C.gold, g, 0, 0.014, 0.3);
};
S['cassette-rack'] = (m, it, r) => { const { w, d, h } = it; m.box(C.wood, -w / 2, w / 2, -d / 2, -d / 2 + 0.01, 0, h); for (let k = 0; k < 4; k++) { const z = 0.02 + k * (h / 4); m.box(C.wood, -w / 2, w / 2, -d / 2, d / 2, z - 0.01, z); for (let x = -w / 2 + 0.02; x < w / 2 - 0.02; x += 0.0175) m.box(pick(r, ['#e6e3dc', '#e6e3dc', '#ff2d2d', '#ffe14d', '#22c55e', '#22d3ee', '#222']), x, x + 0.016, -d / 2 + 0.01, d / 2 - 0.005, z, z + 0.08); } };
S['led-units'] = (m, it) => {   // a black LED clock and, beside it, a wide counter display (led-wall-clock-1980s: wide and short)
  const { w, d, h } = it;
  for (const [cx, uw, uh, n] of [[-w / 2 + 0.13, 0.25, 0.11, 4], [w / 2 - 0.15, 0.27, 0.12, 3]]) { const z0 = h - uh; m.box(C.black, cx - uw / 2, cx + uw / 2, -d / 2, d / 2, z0, h); for (let k = 0; k < n; k++) m.box('led', cx - uw / 2 + 0.02 + k * ((uw - 0.04) / n), cx - uw / 2 + 0.02 + (k + 0.8) * ((uw - 0.04) / n), d / 2, d / 2 + 0.003, z0 + uh * 0.22, z0 + uh * 0.78); }
};
S.clock = (m, it) => {   // an electric wall clock: black rim, white face, hour marks and hands (electric-studio-clock)
  const r0 = Math.min(it.w, it.h) / 2, z = it.h / 2, disc = (key, rad, y0, y1) => { const g = new THREE.CylinderGeometry(rad, rad, y1 - y0, 32); g.rotateX(Math.PI / 2); m.geo(key, g, 0, (y0 + y1) / 2, z); };
  disc(C.black, r0, -it.d / 2, it.d / 2); disc(C.white, r0 - 0.012, it.d / 2, it.d / 2 + 0.002);
  for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; m.box(C.black, Math.sin(a) * r0 * 0.8 - 0.004, Math.sin(a) * r0 * 0.8 + 0.004, it.d / 2 + 0.002, it.d / 2 + 0.004, z + Math.cos(a) * r0 * 0.8 - 0.01, z + Math.cos(a) * r0 * 0.8 + 0.01); }
  m.box(C.black, -0.004, 0.004, it.d / 2 + 0.004, it.d / 2 + 0.007, z, z + r0 * 0.5); m.box(C.black, 0, r0 * 0.65, it.d / 2 + 0.006, it.d / 2 + 0.009, z - 0.003, z + 0.003);
};
S['mug-shelf'] = (m, it) => { const { w, d } = it; m.box(C.wood, -w / 2, w / 2, -d / 2, d / 2, 0, 0.02); for (let k = 0; k < 6; k++) { const x = -w / 2 + 0.15 + k * ((w - 0.3) / 5); m.cyl(C.mug, x, 0, 0.0415, 0.02, 0.115, 16); m.box(C.black, x - 0.03, x + 0.03, 0.041, 0.043, 0.05, 0.08); STRIPE.forEach((c, j) => m.box(c, x - 0.03 + j * 0.015, x - 0.015 + j * 0.015, 0.041, 0.044, 0.035, 0.042)); } };
S.radiator = (m, it) => {   // cast-iron column radiator: sections at 60 mm on short feet, a valve each end (column-radiator)
  const { w, d, h } = it, x0 = -w / 2, x1 = w / 2;
  for (let x = x0 + 0.03; x < x1 - 0.02; x += 0.06) m.box('#dcd6c8', x - 0.024, x + 0.024, -d / 2 + 0.02, d / 2, 0.04, h);
  m.box('#dcd6c8', x0, x1, -d / 2 + 0.03, d / 2 - 0.01, 0.07, 0.11); m.box('#dcd6c8', x0, x1, -d / 2 + 0.03, d / 2 - 0.01, h - 0.08, h - 0.04);
  for (const x of [x0 - 0.04, x1 + 0.04]) { m.cyl(C.brass, x, 0, 0.02, 0.0, 0.12, 8); m.cyl(C.brass, x, 0, 0.012, -(it.z0 || 0), 0.0, 6); }
};
S.dartboard = (m, it) => {   // bristle board 451 mm, black and cream segments, red and green rings, in its open cabinet (dartboard)
  const z = it.h / 2, R = 0.2255, disc = (key, rad, y, t, th0 = 0, len = Math.PI * 2) => { const g = new THREE.CylinderGeometry(rad, rad, t, 40, 1, false, th0, len); g.rotateX(Math.PI / 2); m.geo(key, g, 0, y, z); };
  m.box('#3a2416', -0.28, 0.28, -it.d / 2 - 0.02, -it.d / 2 + 0.01, z - 0.33, z + 0.33);
  for (const s of [-1, 1]) m.box('#3a2416', s * 0.28 - 0.28, s * 0.28 + 0.28 - (s > 0 ? 0.0 : 0), -it.d / 2 - 0.02 + 0.02, -it.d / 2 + 0.06, z - 0.33, z + 0.33);
  disc('#111', R, 0, it.d);
  const seg = Math.PI / 10;
  for (let k = 0; k < 20; k++) { const a = k * seg, light = k % 2 === 1; for (const [rad, key, y] of [[0.17, light ? '#1f7a3a' : '#c8262a', 0.002], [0.162, light ? '#e9dcb8' : '#151515', 0.003], [0.107, light ? '#1f7a3a' : '#c8262a', 0.004], [0.099, light ? '#e9dcb8' : '#151515', 0.005]]) disc(key, rad, it.d / 2 + y, 0.001, a, seg); }
  disc('#1f7a3a', 0.016, it.d / 2 + 0.006, 0.002); disc('#c8262a', 0.0064, it.d / 2 + 0.008, 0.002);
};
S['phone-cabinet'] = (m, it) => { const { w, d, h } = it; m.box('#c8bea5', -w / 2, w / 2, -d / 2, d / 2, 0, h); m.box('#9d937a', -w / 2 + 0.02, w / 2 - 0.02, d / 2, d / 2 + 0.005, 0.02, h - 0.02); for (let k = 0; k < 8; k++) m.box('#3a3a3a', -w / 2 + 0.05 + k * 0.06, -w / 2 + 0.09 + k * 0.06, d / 2 + 0.005, d / 2 + 0.01, h - 0.1, h - 0.06); };
// ---------------------------------------------------------------- small things
S.phone = (m, it) => {   // key-system desk telephone: grey wedge, handset across the back, keypad and line keys (office-telephone-1987)
  const { w, d, h } = it; m.tilt(C.phone, 0, 0, h * 0.3, w, d, h * 0.6, -6); m.box(C.phonedark, -w / 2 + 0.02, w / 2 - 0.02, -d / 2 + 0.02, -d / 2 + 0.07, h * 0.5, h);
  for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) m.box(C.phonedark, x - 0.025, x + 0.025, -d / 2 + 0.02, -d / 2 + 0.07, h * 0.6, h * 1.25);
  for (let row = 0; row < 4; row++) for (let k = 0; k < 3; k++) m.box('#adaaa5', -0.06 + k * 0.03, -0.04 + k * 0.03, d / 2 - 0.03 - row * 0.025, d / 2 - 0.015 - row * 0.025, h * 0.55, h * 0.68);
  for (let k = 0; k < 4; k++) m.box('#adaaa5', 0.05, 0.1, d / 2 - 0.03 - k * 0.025, d / 2 - 0.015 - k * 0.025, h * 0.55, h * 0.68);
};
S['answering-phone'] = (m, it) => { S.phone(m.shift(-0.04), { ...it, w: 0.245 }); m.box('#2a2a2a', 0.09, 0.165, -it.d / 2 + 0.02, it.d / 2 - 0.02, 0, it.h * 0.6); m.box('#7a7a6a', 0.1, 0.155, -0.04, 0.06, it.h * 0.6, it.h * 0.62); };
S.mug = (m, it) => { const black = /black/i.test(it.name), col = black ? '#141414' : C.mug; m.cyl(col, 0, 0, 0.0415, 0, 0.095, 18); m.cyl('#3a2416', 0, 0, 0.036, 0.08, 0.09, 14); const g = new THREE.TorusGeometry(0.026, 0.007, 6, 12, Math.PI); g.rotateZ(-Math.PI / 2); m.geo(col, g, 0.045, 0, 0.05); STRIPE.forEach((c, j) => m.box(c, -0.025 + j * 0.0125, -0.0125 + j * 0.0125, 0.04, 0.042, 0.02, 0.026)); };
S.ledger = (m, it) => { const { w, d, h } = it; m.box(/green/i.test(it.name) ? '#2f5a3c' : '#7a2a22', -w / 2, w / 2, -d / 2, d / 2, 0, h * 0.25); m.box(C.paper, -w / 2 + 0.01, w / 2 - 0.01, -d / 2 + 0.01, d / 2 - 0.01, h * 0.25, h * 0.85); m.box('#7a2a22', -w / 2, w / 2, -d / 2, d / 2, h * 0.85, h); m.box('#7a2a22', -w / 2, -w / 2 + 0.03, -d / 2, d / 2, 0, h); };
S['card-index'] = (m, it, r) => { const { w, d, h } = it; for (const cx of [-w / 4, w / 4]) { const mm = m.shift(cx); mm.box('#6a7a5a', -w / 4 + 0.01, w / 4 - 0.01, -d / 2, d / 2, 0, h * 0.7); for (let k = 0; k < 14; k++) mm.box(pick(r, [C.paper, C.paper, '#ffe9a8', '#bfe0f0']), -w / 4 + 0.02, w / 4 - 0.02, -d / 2 + 0.02 + k * ((d - 0.04) / 14), -d / 2 + 0.023 + k * ((d - 0.04) / 14), h * 0.3, h * (0.85 + r() * 0.1)); } };
S['game-boxes'] = (m, it, r) => { const { w, d } = it; for (let k = 0; k < 4; k++) { const z = k * 0.075; m.box(pick(r, ['#1a3a8a', '#c33', '#111', '#2a7a3a', '#e8b13a']), -w / 2 + r() * 0.02, w / 2 - r() * 0.02, -d / 2, d / 2, z, z + 0.07); STRIPE.forEach((s, j) => m.box(s, -w / 2 + 0.03 + j * 0.02, -w / 2 + 0.05 + j * 0.02, d / 2, d / 2 + 0.002, z + 0.01, z + 0.06)); } };
S['adding-machine'] = (m, it) => { const { w, d, h } = it; m.tilt('#cfc8b6', 0, 0, h * 0.4, w, d, h * 0.8, -8); for (let row = 0; row < 4; row++) for (let k = 0; k < 4; k++) m.box('#3a3a3a', -0.06 + k * 0.03, -0.04 + k * 0.03, d / 2 - 0.05 - row * 0.03, d / 2 - 0.03 - row * 0.03, h * 0.65, h * 0.78); m.cyl(C.paper, 0, -d / 2 + 0.04, 0.035, h * 0.8, h * 0.8 + 0.06, 12); };
S['proof-card'] = (m) => { m.tilt('#f6f2e4', 0, 0, 0.105, 0.148, 0.002, 0.21, 14); for (let l = 0; l < 9; l++) m.box('#9a968e', -0.06, 0.03, 0.002 - l * 0.004, 0.004 - l * 0.004, 0.03 + l * 0.018, 0.033 + l * 0.018); m.box(C.dark, -0.06, 0.06, -0.06, -0.04, 0, 0.03); };
S.printer = (m, it) => {   // a 9-pin dot-matrix printer, 420 x 347 x 100: beige case, smoked lid, platen knob, fanfold paper (dot-matrix-printer)
  const { w, d, h } = it;
  m.box('#cfc6ae', -w / 2, w / 2, -d / 2, d / 2, 0, h); m.tilt('#5a5550', 0, -d / 2 + 0.11, h + 0.02, w - 0.06, 0.2, 0.01, 12);
  const k = new THREE.CylinderGeometry(0.022, 0.022, 0.03, 12); k.rotateZ(Math.PI / 2); m.geo('#3a3a3a', k, w / 2 + 0.015, -0.02, h * 0.7);
  m.tilt(C.paper, 0, -d / 2 + 0.05, h + 0.09, 0.24, 0.002, 0.18, -15);
  for (let k2 = 0; k2 < 8; k2++) m.box(k2 % 2 ? C.paper : '#e6e0cf', -w / 2 - 0.29, -w / 2 - 0.05, -0.15, 0.13, k2 * 0.012, k2 * 0.012 + 0.011);   // the fanfold stack beside it
};
// ---------------------------------------------------------------- the toilets (office-washroom-1980s)
function tiles(m, x0, x1, y, z0, z1, alongX = true) {   // white 152 mm tiles with grey grout on a wall face (y, or x when !alongX)
  const T = '#f1f0ea', G = '#b9b6ad';
  if (alongX) { m.box(T, x0, x1, y, y + 0.008, z0, z1); for (let z = z0 + 0.152; z < z1; z += 0.152) m.box(G, x0, x1, y + 0.008, y + 0.009, z - 0.002, z); for (let x = x0 + 0.152; x < x1; x += 0.152) m.box(G, x - 0.002, x, y + 0.008, y + 0.009, z0, z1); }
  else { m.box(T, y - 0.008, y, x0, x1, z0, z1); for (let z = z0 + 0.152; z < z1; z += 0.152) m.box(G, y - 0.009, y - 0.008, x0, x1, z - 0.002, z); for (let x = x0 + 0.152; x < x1; x += 0.152) m.box(G, y - 0.009, y - 0.008, x - 0.002, x, z0, z1); }
}
S.wc = (m, it) => {   // close-coupled pan and cistern in white vitreous china, a black seat, the roll holder beside it
  const { w, d } = it, y0 = -d / 2, china = '#f4f3ee';
  m.box(china, -w / 2 + 0.02, w / 2 - 0.02, y0, y0 + 0.17, 0.4, 0.78); m.box(china, -w / 2, w / 2, y0 - 0.005, y0 + 0.18, 0.78, 0.8);
  m.box(C.chrome, w / 2 - 0.08, w / 2 - 0.02, y0 + 0.17, y0 + 0.19, 0.7, 0.715);
  m.cyl(china, 0, y0 + 0.3, 0.12, 0, 0.36, 18, 0.1); const bowl = new THREE.CylinderGeometry(0.18, 0.15, 0.06, 24); bowl.scale(1, 1, 1.3); m.geo(china, bowl, 0, y0 + 0.43, 0.35);
  const seat = new THREE.TorusGeometry(0.15, 0.025, 6, 24); seat.rotateX(Math.PI / 2); seat.scale(1, 1, 1.25); m.geo('#1c1c1c', seat, 0, y0 + 0.44, 0.405);
  m.box('#1c1c1c', -w / 2 + 0.03, w / 2 - 0.03, y0 + 0.16, y0 + 0.2, 0.4, 0.75);   // the lid, raised against the cistern
  m.cyl(C.chrome, -w / 2 - 0.12, y0 + 0.02, 0.012, 0.6, 0.62, 8); m.cyl(C.paper, -w / 2 - 0.12, y0 + 0.09, 0.055, 0.56, 0.66, 14);
};
S.basin = (m, it) => {   // a pedestal wash basin, rim at 850 mm, two chrome pillar taps, a tiled splashback
  const { w, d, h } = it, y0 = -d / 2, china = '#f4f3ee';
  m.cyl(china, 0, y0 + 0.14, 0.09, 0, h - 0.12, 16, 0.07);
  m.box(china, -w / 2, w / 2, y0, d / 2, h - 0.14, h); m.box('#d8d7d0', -w / 2 + 0.05, w / 2 - 0.05, y0 + 0.1, d / 2 - 0.05, h - 0.002, h + 0.001);
  for (const x of [-0.1, 0.1]) { m.cyl(C.chrome, x, y0 + 0.05, 0.012, h, h + 0.09, 8); m.cyl(x < 0 ? '#c33' : '#36c', x, y0 + 0.05, 0.02, h + 0.09, h + 0.11, 8); }
  m.box('#e9e2c8', 0.12, 0.2, y0 + 0.1, y0 + 0.16, h, h + 0.02);   // soap
  tiles(m, -w / 2 - 0.1, w / 2 + 0.1, y0 - 0.008, h - 0.1, h + 0.36);
};
S.mirror = (m, it) => { const { w, d, h } = it; m.box(C.chrome, -w / 2, w / 2, -d / 2, d / 2, 0, h); m.box('#aebfc6', -w / 2 + 0.015, w / 2 - 0.015, d / 2, d / 2 + 0.002, 0.015, h - 0.015); };
S['water-heater'] = (m, it) => { const { w, d, h } = it; m.box('#f2f0ea', -w / 2, w / 2, -d / 2, d / 2, 0, h); m.box('#9a9890', -w / 2 + 0.03, w / 2 - 0.03, d / 2, d / 2 + 0.003, h - 0.08, h - 0.05); m.box(C.chrome, -0.008, 0.008, 0, d / 2 + 0.12, -0.02, 0); };
S.towel = (m, it) => { const { w, d, h } = it; m.box('#f2f0ea', -w / 2, w / 2, -d / 2, d / 2, h - 0.22, h); m.box('#e9edf2', -w / 2 + 0.03, w / 2 - 0.03, d / 2 - 0.03, d / 2 - 0.02, 0, h - 0.22); for (let k = 0; k < 3; k++) m.box('#8fa6c4', -w / 2 + 0.03, w / 2 - 0.03, d / 2 - 0.02, d / 2 - 0.018, 0.08 + k * 0.03, 0.09 + k * 0.03); };
S.extractor = (m, it) => { const { w, d, h } = it; m.box('#efeee8', -w / 2, w / 2, -d / 2, d / 2, 0, h); for (let k = 0; k < 6; k++) m.box('#9a9890', -w / 2 + 0.02, w / 2 - 0.02, d / 2, d / 2 + 0.004, 0.025 + k * 0.028, 0.035 + k * 0.028); };
S.shower = (m, it) => {   // a white tray, white tiles to 2 m on its two walls, an electric shower unit and a riser rail, a curtain
  const { w, d } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2, H = it.h;
  m.box('#f4f3ee', x0, x1, y0, y1, 0, 0.08); m.box('#dcdbd4', x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.05, 0.079, 0.081); m.cyl(C.chrome, 0, 0, 0.03, 0.081, 0.083, 12);
  tiles(m, x0, x1, y0 - 0.008, 0.08, H); tiles(m, y0, y1, x1 + 0.008, 0.08, H, false);
  m.box('#f2f0ea', -0.1, 0.1, y0, y0 + 0.08, 1.2, 1.5); m.box('#9a9890', -0.06, 0.06, y0 + 0.08, y0 + 0.083, 1.38, 1.46);
  m.box(C.chrome, 0.2, 0.22, y0 + 0.01, y0 + 0.03, 1.1, 1.9); m.box('#d8d8d2', 0.18, 0.24, y0 + 0.03, y0 + 0.11, 1.8, 1.86);
  m.box(C.chrome, x0, x1, y1 - 0.015, y1 - 0.005, H - 0.02, H); m.box(C.chrome, x0, x0 + 0.01, y0, y1, H - 0.02, H);   // the curtain rail
  for (let k = 0; k < 7; k++) m.box(k % 2 ? '#7fa9c9' : '#9cbfd8', x0 + 0.002, x0 + 0.03, y0 + 0.02 + k * 0.1, y0 + 0.12 + k * 0.1, 0.15, H - 0.03);   // the curtain, gathered down the open side
};
S.joystick = (m) => { m.box(C.black, -0.05, 0.05, -0.05, 0.05, 0, 0.04); m.cyl(C.black, 0, 0, 0.012, 0.04, 0.16, 8); m.ball('#c33', 0, 0, 0.165, 0.02); };
S.psu = (m) => { m.box('#222', -0.06, 0.06, -0.06, 0.06, 0, 0.06); };
S['drawing-board'] = (m, it, r) => {   // a drawing board raised 20 degrees on the desk, graph paper and a sprite sketch on it (the Art set's desk)
  m.tilt('#d8cba8', 0, 0, 0.1, 0.75, 0.018, 0.55, 70); m.tilt('#f6f2e4', 0, 0.012, 0.11, 0.42, 0.002, 0.3, 70);
  for (let k = 0; k < 6; k++) m.box(pick(r, ['#c33', '#2a5a8a', '#222']), -0.1 + k * 0.03, -0.085 + k * 0.03, 0.02, 0.025, 0.08 + k * 0.01, 0.1 + k * 0.01);
  m.box(C.dark, -0.37, 0.37, -0.25, -0.2, 0, 0.02);
};
S.anglepoise = (m) => {   // red adjustable desk lamp: round base, two arms, a cone shade (table-lamp-and-side-table)
  const red = '#b5221c'; m.cyl(red, 0, 0, 0.075, 0, 0.03, 18); m.tilt(red, 0, 0.04, 0.2, 0.015, 0.015, 0.36, 18); m.tilt(red, 0, 0.02, 0.42, 0.015, 0.015, 0.3, -55);
  const g = new THREE.ConeGeometry(0.07, 0.13, 16, 1, true); g.rotateX(-Math.PI * 0.75); m.geo(red, g, 0, 0.14, 0.44);
};
S['studio-easel'] = (m, it) => {   // an H-frame studio easel, a blank canvas on its tray (prop studio-easel)
  const { w, d, h } = it;
  m.box(C.oak, -w / 2, w / 2, -d / 2, d / 2 - 0.2, 0, 0.06); for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) m.box(C.oak, x - 0.025, x + 0.025, -0.05, 0.0, 0, h);
  m.box(C.oak, -0.03, 0.03, -0.05, 0.0, 0.06, h + 0.1); m.box(C.oak, -w / 2, w / 2, 0.0, 0.08, 0.8, 0.84); m.box(C.oak, -w / 2, w / 2, -0.05, 0.0, h - 0.1, h - 0.05);
  m.box('#f4f0e6', -0.35, 0.35, 0.02, 0.05, 0.84, 1.74); m.box('#c9a66b', -0.37, 0.37, 0.0, 0.02, 0.83, 1.76);
};
S['display-easel'] = (m, it, r) => {   // a sloped display board on legs, inlays and screen prints pinned to it (prop display-easel)
  const { w, h } = it;
  for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) { m.tilt(C.oak, x, 0.08, h / 2, 0.04, 0.04, h, -8); m.tilt(C.oak, x, -0.18, (h * 0.7) / 2, 0.04, 0.04, h * 0.75, 20); }
  m.tilt('#26313a', 0, 0.06, h * 0.65, w, 0.04, h * 0.65, -8);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) m.tilt(pick(r, ['#1a3a8a', '#c33', '#e8b13a', '#2a7a3a', '#000', '#22d3ee']), -w / 2 + 0.16 + i * ((w - 0.3) / 3.5), 0.1 - j * 0.03, h * 0.43 + j * 0.2, 0.2, 0.004, 0.15, -8);
};
S['whiteboard-easel'] = (m, it, r) => { const { w, h } = it; for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) m.tilt(C.steel, x, 0.1, h / 2, 0.025, 0.025, h, -10); m.tilt(C.steel, 0, -0.2, h * 0.45, 0.025, 0.025, h * 0.9, 18); m.tilt(C.white, 0, 0.06, h * 0.68, w, 0.02, 0.85, -10); for (let l = 0; l < 5; l++) m.tilt(pick(r, ['#2a4aa0', '#c33', '#222']), -0.2 + r() * 0.2, 0.08 + l * 0.02, h * 0.82 - l * 0.12, 0.3 + r() * 0.4, 0.002, 0.01, -10); };
S.ohp = (m, it) => { const { w, d, h } = it; for (const z of [0.12, h - 0.02]) m.box(C.metal, -w / 2, w / 2, -d / 2, d / 2, z - 0.015, z + 0.015); m.legs(C.metal, -w / 2, w / 2, -d / 2, d / 2, h, 0.025, 0.012); m.box('#4a4f55', -0.18, 0.18, -0.18, 0.18, h, h + 0.13); m.box('#cfe0e6', -0.15, 0.15, -0.15, 0.15, h + 0.13, h + 0.135); m.box(C.black, -0.015, 0.015, -0.2, -0.17, h + 0.13, h + 0.55); m.box('#4a4f55', -0.08, 0.08, -0.2, -0.08, h + 0.5, h + 0.6); };
S.counter = (m, it) => {   // fitted base units and laminate worktop, an inset stainless sink and drainer, a water heater over it, a bay for the fridge (kitchenette-1980s)
  const { w, d, h } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2, bay = 0.6;
  m.box(C.laminate, x0, x1, y0, y1 + 0.02, h - 0.03, h);
  m.box('#d9cfb2', x0 + bay, x1, y0 + 0.02, y1 - 0.05, 0.15, h - 0.03); m.box('#2a2a2a', x0 + bay, x1, y0 + 0.04, y1 - 0.08, 0, 0.15);
  for (let k = 0; k < 4; k++) { const cw = (w - bay - 0.04) / 4, a = x0 + bay + 0.02 + k * cw; m.box('#a07850', a, a + cw - 0.01, y1 - 0.05, y1 - 0.03, 0.17, h - 0.07); m.box(C.steel, a + 0.05, a + 0.15, y1 - 0.03, y1 - 0.015, h - 0.15, h - 0.13); }
  m.box('#d9cfb2', x0, x0 + 0.02, y0, y1, 0, h - 0.03);
  const sx = x0 + bay + 1.05; m.box(C.chrome, sx - 0.5, sx + 0.45, y0 + 0.05, y1 - 0.06, h - 0.001, h + 0.004); m.box('#8d9195', sx - 0.02, sx + 0.4, y0 + 0.1, y1 - 0.1, h - 0.15, h - 0.12);
  for (let k = 0; k < 8; k++) m.box('#a8acb0', sx - 0.48 + k * 0.055, sx - 0.465 + k * 0.055, y0 + 0.1, y1 - 0.1, h + 0.004, h + 0.008);
  m.cyl(C.chrome, sx + 0.19, y0 + 0.08, 0.012, h, h + 0.25, 8); m.box(C.chrome, sx + 0.18, sx + 0.2, y0 + 0.08, y0 + 0.25, h + 0.23, h + 0.25);
  m.box('#f4f2ec', sx + 0.05, sx + 0.34, y0 - 0.02, y0 + 0.16, h + 0.45, h + 0.95);
};
S.fridge = (m, it) => { const { w, d, h } = it; m.box('#f2efe6', -w / 2, w / 2, -d / 2, d / 2, 0.02, h); m.box('#e8e4da', -w / 2 + 0.01, w / 2 - 0.01, d / 2, d / 2 + 0.02, 0.04, h - 0.01); m.box('#bdb8ac', -w / 2 + 0.04, -w / 2 + 0.07, d / 2 + 0.02, d / 2 + 0.04, h - 0.3, h - 0.05); m.box('#2a2a2a', -w / 2 + 0.02, w / 2 - 0.02, -d / 2, d / 2, 0, 0.02); };
S.kettle = (m) => {   // a beige plastic jug kettle and a brown glazed teapot (kitchenette-1980s)
  m.cyl('#e8dcc0', -0.12, 0, 0.075, 0, 0.24, 18, 0.065); m.box('#e8dcc0', -0.21, -0.18, -0.02, 0.02, 0.05, 0.22); m.cyl('#6a4a2a', -0.12, 0, 0.066, 0.24, 0.25, 18);
  m.ball('#4a2a18', 0.12, 0, 0.08, 0.1, 0.85); m.cyl('#4a2a18', 0.12, 0, 0.03, 0.15, 0.18, 10); m.tilt('#4a2a18', 0.23, 0, 0.11, 0.02, 0.02, 0.12, 0);
};
// ---------------------------------------------------------------- plants (office-houseplants-1980s)
S['pot-plant'] = (m, it, r) => plantOn(m, r, 0, 0, 0, Math.min(it.w, it.d) * 0.3, it.h * 0.55);
S['rubber-plant'] = (m, it) => {   // Ficus elastica: one stem, big glossy oval leaves up it
  const pr = 0.16; m.cyl(C.pot, 0, 0, pr, 0, 0.3, 16, pr * 1.15); m.cyl('#3a2a1a', 0, 0, pr * 1.1, 0.28, 0.3, 16); m.cyl('#5a4a2a', 0, 0, 0.012, 0.3, it.h, 6);
  for (let k = 0; k < 16; k++) { const a = k * 2.4, g = new THREE.SphereGeometry(0.09, 10, 6); g.scale(0.55, 0.12, 1.1); g.rotateX(0.5); g.translate(0, 0, -0.1); g.rotateY(a); m.geo('#1f4a1c', g, 0, 0, 0.4 + (k / 16) * (it.h - 0.45)); }
};
S.palm = (m, it, r) => {   // a kentia palm: arching fronds from a pot, about 0.85 m across
  const pr = 0.18; m.cyl('#7a3a22', 0, 0, pr, 0, 0.35, 16, pr * 1.15);
  for (let k = 0; k < 10; k++) { const a = k * 0.63, g = new THREE.BoxGeometry(0.07, 0.01, it.h * 0.5); g.translate(0, 0, -it.h * 0.25); g.rotateX(0.7 + r() * 0.5); g.rotateY(a); m.geo(k % 2 ? C.leaf : '#3e7a2a', g, 0, 0, 0.35 + it.h * 0.35); }
  m.cyl('#5a6a2a', 0, 0, 0.015, 0.35, 0.35 + it.h * 0.36, 6);
};
S['hanging-plant'] = (m, it, r) => {   // a spider plant in a hanging basket on a chain
  m.cyl('#7a5a3a', 0, 0, 0.13, 0, 0.12, 14, 0.15); m.box(C.metal, -0.003, 0.003, -0.003, 0.003, 0.12, 3.2 - (it.z0 || 0));
  for (let k = 0; k < 16; k++) { const a = k * 0.4, g = new THREE.BoxGeometry(0.015, 0.004, 0.34); g.translate(0, 0, -0.17); g.rotateX(-0.3 - r() * 1.0); g.rotateY(a); m.geo(k % 2 ? '#5f8f3a' : '#c9d9a0', g, 0, 0, 0.12); }
};
S['cat-bed'] = (m) => { m.cyl('#a88a55', -0.05, 0, 0.22, 0, 0.16, 20); m.cyl('#c94a3a', -0.05, 0, 0.18, 0.04, 0.12, 20); m.cyl('#c8a878', 0.2, 0.17, 0.06, 0, 0.045, 14, 0.065); };
S['umbrella-stand'] = (m, it) => { const R = 0.17; m.cyl(C.brass, 0, 0, R, 0.02, it.h, 20); m.cyl('#1a1a1a', 0, 0, R + 0.02, 0, 0.02, 20); for (const [x, c] of [[-0.05, '#111'], [0.05, '#1a3a6a']]) m.cyl(c, x, 0, 0.008, it.h - 0.1, it.h + 0.3, 6); m.ball('#5a3a22', 0.05, 0, it.h + 0.32, 0.03); };
// ---------------------------------------------------------------- floor textiles (rugs-1980s, exercise-mat-and-doormat)
S.rug = (m, it) => {   // a Bokhara-pattern rug: dark border, red field, rows of guls
  const { w, d } = it, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  m.box('#2a2030', x0, x1, y0, y1, 0, 0.008); m.box('#7a2026', x0 + 0.12, x1 - 0.12, y0 + 0.12, y1 - 0.12, 0.008, 0.01);
  for (let i = 0; i < Math.floor((w - 0.4) / 0.4); i++) for (let j = 0; j < Math.floor((d - 0.4) / 0.4); j++) { const x = x0 + 0.35 + i * 0.4, y = y0 + 0.35 + j * 0.4; m.box('#2a2030', x - 0.1, x + 0.1, y - 0.07, y + 0.07, 0.01, 0.011); m.box('#d9c9a0', x - 0.03, x + 0.03, y - 0.02, y + 0.02, 0.011, 0.012); }
};
S.runner = (m, it) => { const { w, d } = it; m.box('#8a1f1f', -w / 2, w / 2, -d / 2, d / 2, 0, 0.01); for (const s of [-1, 1]) m.box('#c9a24a', -w / 2 + 0.05, w / 2 - 0.05, s * (d / 2 - 0.08) - 0.02, s * (d / 2 - 0.08) + 0.02, 0.01, 0.012); };
S.doormat = (m, it) => { m.box('#a8834e', -it.w / 2, it.w / 2, -it.d / 2, it.d / 2, 0, 0.02); m.box('#6a4a2a', -it.w / 2 + 0.03, it.w / 2 - 0.03, -it.d / 2 + 0.03, it.d / 2 - 0.03, 0.02, 0.021); };
S.mat = (m, it) => { m.box('#2a6a9a', -it.w / 2, it.w / 2, -it.d / 2, it.d / 2, 0, 0.012); };

export function buildItem(it, zFloor) {
  const m = maker(it, zFloor), r = rng(hash(it.name + it.x + it.y)), fn = S[it.mesh];
  if (fn) fn(m, it, r); else m.box('#cfc8b6', -it.w / 2, it.w / 2, -it.d / 2, it.d / 2, 0, it.h);
  return m.out;
}
