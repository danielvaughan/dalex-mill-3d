// The rooms' furniture and equipment as simple shapes, at the size, place and facing the floor plan gives each item.
// An item's own frame: across (x) is its width w, along its facing (y) its depth d, its front at +y; z up from z0.
import * as THREE from 'three';

const BEARING = { n: 0, ne: 45, e: 90, se: 135, s: 180, sw: 225, w: 270, nw: 315 };
const C = {
  wood: '#8a6a45', oak: '#a5814f', dark: '#4a3020', metal: '#8a8d90', steel: '#b9bcbf', beige: '#cfc8b6', grey: '#9a9a98',
  black: '#1c1c1e', fabric: '#3c4a66', red: '#a8322a', cork: '#b88a55', white: '#ecebe6', cream: '#e4dcc4', pot: '#9a4a2a',
  leaf: '#2f6b2a', green: '#2f5a3c', rug: '#7a2f2a', brown: '#5b3b25', paper: '#f1ede2', yellow: '#d8b13a', teal: '#2a7a78',
};

function maker(it, zFloor) {
  const th = -THREE.MathUtils.degToRad(BEARING[(it.faces || '').toLowerCase()] ?? 0);
  const out = [];
  const place = (g) => { g.rotateY(th); g.translate(it.x, zFloor + (it.z0 || 0), -it.y); return g; };
  return {
    out,
    box(key, x0, x1, y0, y1, z0, z1) {
      const sx = x1 - x0, sy = z1 - z0, sz = y1 - y0; if (sx <= 1e-4 || sy <= 1e-4 || sz <= 1e-4) return;
      const g = new THREE.BoxGeometry(sx, sy, sz); g.translate((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2); out.push({ key, geo: place(g) });
    },
    cyl(key, x, y, r, z0, z1, seg = 18) {
      const g = new THREE.CylinderGeometry(r, r, z1 - z0, seg); g.translate(x, (z0 + z1) / 2, -y); out.push({ key, geo: place(g) });
    },
    ball(key, x, y, z, r, sy = 1) {
      const g = new THREE.SphereGeometry(r, 16, 12); g.scale(1, sy, 1); g.translate(x, z, -y); out.push({ key, geo: place(g) });
    },
  };
}

// a small seeded random, so the books and the leaves are the same on every load
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const hash = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function buildItem(it, zFloor) {
  const m = maker(it, zFloor), w = it.w, d = it.d, h = it.h, x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  const name = it.name.toLowerCase(), r = rng(hash(it.name + it.x + it.y));
  const is = (...k) => k.some((s) => name.includes(s));
  let cat = it.cat;
  if (is('rug', 'doormat', 'exercise mat')) cat = 'rug';
  else if (it.kind === 'wall') cat = 'wallpiece';
  else if (is('beanbag')) cat = 'beanbag';
  else if (is('plant', 'palm', 'fern') && !is('planning', 'plan chest')) cat = 'plant';
  else if (is('tv', 'monitor', 'terminal', 'screen', 'word processor')) cat = cat === 'desk' && h > 0.6 ? 'desk' : 'monitor';

  switch (cat) {
    case 'rug':
      m.box(is('exercise') ? C.teal : is('doormat') ? C.brown : C.rug, x0, x1, y0, y1, 0, 0.012); break;
    case 'desk': {
      if (h < 0.5 || (it.z0 || 0) > 0.4) { m.box(C.beige, x0, x1, y0, y1, 0, h); break; }   // something standing on a desk
      const top = is('bench', 'trestle', 'table', 'counter') ? C.oak : is('reception', 'gate') ? C.dark : C.wood;
      m.box(top, x0, x1, y0, y1, h - 0.035, h);
      if (is('counter', 'kitchen')) { m.box(C.cream, x0, x1, y0, y1, 0, h - 0.035); if (is('sink')) m.box(C.steel, x1 - 0.7, x1 - 0.2, y0 + 0.1, y1 - 0.1, h - 0.02, h + 0.005); break; }
      if (is('pedestal', 'founder', 'desk') && w > 1.3 && !is('table')) {   // a pedestal of drawers each side
        m.box(top, x0, x0 + 0.42, y0 + 0.03, y1 - 0.03, 0, h - 0.035); m.box(top, x1 - 0.42, x1, y0 + 0.03, y1 - 0.03, 0, h - 0.035);
        for (const xa of [x0, x1 - 0.42]) for (let k = 1; k < 3; k++) m.box(C.dark, xa + 0.03, xa + 0.39, y0 - 0.005, y0, (h * k) / 3 - 0.01, (h * k) / 3 + 0.01);
        m.box(top, x0 + 0.42, x1 - 0.42, y1 - 0.05, y1 - 0.03, 0.25, h - 0.035);   // the modesty panel
      } else for (const [lx, ly] of [[x0 + 0.04, y0 + 0.04], [x1 - 0.04, y0 + 0.04], [x0 + 0.04, y1 - 0.04], [x1 - 0.04, y1 - 0.04]]) m.box(C.dark, lx - 0.025, lx + 0.025, ly - 0.025, ly + 0.025, 0, h - 0.035);
      break;
    }
    case 'seat': {
      const seat = Math.min(0.46, h * 0.6), col = is('leather', 'arm') ? C.brown : is('stool') ? C.wood : is('bench', 'red') ? C.red : C.fabric;
      if (is('stool')) { m.cyl(col, 0, 0, Math.min(w, d) / 2, h - 0.05, h); m.cyl(C.metal, 0, 0, 0.025, 0, h - 0.05, 8); m.cyl(C.metal, 0, 0, Math.min(w, d) / 2.4, 0, 0.03); break; }
      if (is('bench', 'sofa', 'settee')) {
        m.box(col, x0, x1, y0, y1, 0.18, seat); m.box(col, x0, x1, y0, y0 + 0.14, seat, h); for (const lx of [x0 + 0.06, x1 - 0.06]) m.box(C.dark, lx - 0.03, lx + 0.03, y0, y1, 0, 0.18); break;
      }
      const arm = is('arm');
      m.box(col, x0 + (arm ? 0.12 : 0.02), x1 - (arm ? 0.12 : 0.02), y0 + 0.08, y1 - 0.02, seat - 0.07, seat);
      m.box(col, x0 + 0.04, x1 - 0.04, y0, y0 + 0.07, seat, Math.max(h, seat + 0.35));
      if (arm) { m.box(col, x0, x0 + 0.12, y0, y1, 0.1, seat + 0.2); m.box(col, x1 - 0.12, x1, y0, y1, 0.1, seat + 0.2); m.box(col, x0, x1, y0, y1, 0.1, seat - 0.07); }
      else if (is('swivel', 'desk chair', 'typist')) { m.cyl(C.metal, 0, 0.05, 0.025, 0.08, seat - 0.07, 8); m.box(C.black, -0.3, 0.3, 0.02, 0.08, 0.04, 0.08); m.box(C.black, -0.03, 0.03, -0.25, 0.35, 0.04, 0.08); }
      else for (const [lx, ly] of [[x0 + 0.05, y0 + 0.05], [x1 - 0.05, y0 + 0.05], [x0 + 0.05, y1 - 0.05], [x1 - 0.05, y1 - 0.05]]) m.box(C.dark, lx - 0.018, lx + 0.018, ly - 0.018, ly + 0.018, 0, seat - 0.07);
      break;
    }
    case 'beanbag': m.ball(C.red, 0, 0, Math.min(h, 0.7) / 2, Math.max(w, d) / 2, Math.min(h, 0.7) / Math.max(w, d)); break;
    case 'monitor': {   // a cabinet with its glass to the front
      const tv = is('tv'), col = is('cub', 'tv') ? C.black : C.beige;
      m.box(col, x0, x1, y0 + d * (tv ? 0.0 : 0.15), y1, 0, h);
      if (!tv) m.box(col, x0 + w * 0.12, x1 - w * 0.12, y0, y0 + d * 0.15 + 0.01, h * 0.12, h * 0.88);
      m.box('screen', x0 + w * 0.1, x1 - w * (tv ? 0.25 : 0.1), y1, y1 + 0.006, h * 0.18, h * 0.86);
      if (is('stand', 'bench')) m.box(C.dark, x0, x1, y0, y1, -0.02, 0);
      break;
    }
    case 'computer': {   // a low keyboard computer, keys towards its front
      const col = is('+2', 'grey', 'plus') ? C.grey : is('ql', 'black', '+3', '48') ? C.black : C.beige;
      if (h > 0.4) { m.box(C.wood, x0, x1, y0, y1, 0, h); break; }   // shelves that the parse calls a computer
      m.box(col, x0, x1, y0, y1, 0, h * 0.7); m.box(col, x0, x1, y0 + d * 0.35, y1, h * 0.7, h);
      m.box(C.black, x0 + w * 0.06, x1 - w * 0.06, y0 + d * 0.08, y0 + d * 0.62, h * 0.7, h * 0.78);
      break;
    }
    case 'shelf': {
      const n = Math.max(2, Math.round(h / 0.36));
      m.box(C.wood, x0, x0 + 0.02, y0, y1, 0, h); m.box(C.wood, x1 - 0.02, x1, y0, y1, 0, h); m.box(C.dark, x0, x1, y0, y0 + 0.01, 0, h);
      for (let k = 0; k <= n; k++) {
        const z = (h * k) / n; m.box(C.wood, x0, x1, y0, y1, z - 0.012, z + 0.006);
        if (k === n) break;
        let x = x0 + 0.03;
        while (x < x1 - 0.06) {
          const bw = 0.025 + r() * 0.05, bh = (h / n) * (0.55 + r() * 0.35);
          const col = ['#7a2a22', '#24456e', '#2f5a3c', '#c9a64a', '#e8e2d2', '#3b3b3f', '#a0522d', '#d23c3c', '#1f7a8c'][Math.floor(r() * 9)];
          if (r() > 0.12) m.box(col, x, Math.min(x + bw, x1 - 0.03), y0 + 0.02, y1 - 0.03 - r() * 0.05, z + 0.006, z + 0.006 + bh);
          x += bw + 0.004;
        }
      }
      break;
    }
    case 'chest': {
      const col = is('filing', 'metal', 'control unit', 'phone system') ? C.grey : is('plan') ? C.dark : C.wood;
      m.box(col, x0, x1, y0, y1, 0, h);
      const n = is('plan') ? 6 : Math.max(1, Math.round(h / 0.33));
      for (let k = 1; k < n; k++) m.box(C.black, x0 + 0.02, x1 - 0.02, y1, y1 + 0.004, (h * k) / n - 0.006, (h * k) / n + 0.006);
      for (let k = 0; k < n; k++) m.box(C.steel, -0.06, 0.06, y1, y1 + 0.015, (h * (k + 0.5)) / n - 0.012, (h * (k + 0.5)) / n + 0.012);
      break;
    }
    case 'plant': {
      const pr = Math.min(w, d) * 0.3, ph = Math.min(0.35, h * 0.3);
      if ((it.z0 || 0) > 1.6) { m.ball('plants', 0, 0, -h * 0.3, Math.max(w, d) / 2, 0.8); break; }   // a hanging plant
      m.cyl(C.pot, 0, 0, pr, 0, ph, 12);
      for (let k = 0; k < 5; k++) m.ball(k % 2 ? 'plants' : C.leaf, (r() - 0.5) * w * 0.5, (r() - 0.5) * d * 0.5, ph + (h - ph) * (0.35 + 0.5 * r()), Math.max(w, d) * (0.22 + 0.12 * r()), 1.2);
      break;
    }
    case 'wallpiece': {   // flat on a wall: boards, posters, prints, clocks, shelves of mugs
      const face = is('whiteboard') ? C.white : is('pinboard', 'cork', 'board', 'milestone', 'schedule', 'holiday') ? C.cork : is('mirror') ? C.steel : is('poster') ? C.red : C.paper;
      if (is('clock', 'dartboard')) { const g = Math.min(w, h) / 2; m.cyl(is('dart') ? C.black : C.white, 0, y1 - 0.02, g, h / 2 - 0.02, h / 2 + 0.02); break; }
      if (is('shelf', 'rack', 'hooks')) { m.box(C.wood, x0, x1, y0, y1, h * 0.1, h * 0.18); break; }
      if (is('radiator')) { for (let x = x0; x < x1; x += 0.06) m.box(C.white, x, x + 0.045, y0, y1, 0, h); break; }
      m.box(C.dark, x0, x1, y0, y1, 0, h);
      m.box(face, x0 + 0.03, x1 - 0.03, y1, y1 + 0.004, 0.03, h - 0.03);
      if (is('poster')) { const s = (h - 0.1) / 4; ['#ff2d2d', '#ffe14d', '#22c55e', '#22d3ee'].forEach((c, k) => m.box(c, x0 + 0.06, x1 - 0.06, y1 + 0.004, y1 + 0.007, 0.05 + s * k, 0.05 + s * (k + 1))); }
      break;
    }
    case 'easel':
      for (const lx of [x0 + 0.05, x1 - 0.05]) m.box(C.oak, lx - 0.02, lx + 0.02, -0.02, 0.02, 0, h);
      m.box(C.oak, -0.02, 0.02, y0, y0 + 0.04, 0, h * 0.9);
      m.box(is('whiteboard') ? C.white : C.paper, x0, x1, 0.02, 0.05, h * 0.35, h * 0.9);
      break;
    case 'trolley':
      for (const z of [0.12, h * 0.55, h - 0.02]) m.box(C.metal, x0, x1, y0, y1, z - 0.015, z + 0.015);
      for (const [lx, ly] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) m.box(C.metal, lx - 0.012, lx + 0.012, ly - 0.012, ly + 0.012, 0.05, h);
      if (is('projector')) m.box(C.grey, x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.05, h, h + 0.3);
      break;
    default: {   // everything else: a box in a colour that suits it
      const col = is('fridge', 'kettle', 'white', 'photocopier', 'printer') ? C.white : is('hi-fi', 'arcade', 'black', 'phone system', 'recorder', 'tape') ? C.black
        : is('phone', 'beige', 'drive', 'word') ? C.beige : is('box', 'card index', 'files') ? C.cream : is('pigeonhole', 'rack', 'cabinet') ? C.wood : is('bin') ? C.metal : C.beige;
      if (it.kind === 'round') m.cyl(col, 0, 0, Math.min(w, d) / 2, 0, h);
      else m.box(col, x0, x1, y0, y1, 0, h);
      if (is('arcade')) m.box('screen', x0 + w * 0.12, x1 - w * 0.12, y1, y1 + 0.006, h * 0.55, h * 0.8);
      if (is('hi-fi')) m.box(C.steel, x0 + 0.03, x1 - 0.03, y1, y1 + 0.004, h * 0.2, h * 0.3);
    }
  }
  return m.out;
}
