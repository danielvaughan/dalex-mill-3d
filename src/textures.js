// The mill's surfaces, drawn in code on canvases: red brick in stretcher bond, floorboards, Welsh slate, cobbles,
// granite setts, York stone flags, a striped lawn and tarmac. Geometry UVs are in metres, so each texture's repeat is
// one over the size of ground it covers.
import * as THREE from 'three';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const jitter = (r, base, k) => base.map((c) => Math.max(0, Math.min(255, Math.round(c * (1 + (r() - 0.5) * k)))));
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

function canvas(n = 1024) { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')]; }
function wrap(c, metres, colour = true) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metres, 1 / metres);
  t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function noise(g, n, r, alpha, size = 2) {
  for (let i = 0; i < n * n * 0.04; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${alpha * r()})`; g.fillRect(r() * n, r() * n, size, size); }
}

function brick() {   // 0.9 m square: 12 courses of 75 mm, 4 bricks of 225 mm a course, 10 mm lime mortar
  const n = 1024, [c, g] = canvas(n), [b, h] = canvas(n), r = rng(11), px = n / 0.9, course = 0.075 * px, len = 0.225 * px, mortar = 0.010 * px;
  g.fillStyle = '#7d776d'; g.fillRect(0, 0, n, n); h.fillStyle = '#000'; h.fillRect(0, 0, n, n);
  for (let row = 0; row < 12; row++) for (let k = -1; k < 5; k++) {
    const x = k * len + (row % 2 ? len / 2 : 0), y = row * course;
    const k0 = r(), col = k0 < 0.1 ? jitter(r, [84, 36, 28], 0.3) : k0 < 0.25 ? jitter(r, [168, 84, 56], 0.18) : k0 < 0.3 ? jitter(r, [110, 70, 58], 0.2) : jitter(r, [142, 60, 42], 0.2);
    g.fillStyle = rgb(col); g.fillRect(x + mortar / 2, y + mortar / 2, len - mortar, course - mortar);
    h.fillStyle = '#fff'; h.fillRect(x + mortar / 2, y + mortar / 2, len - mortar, course - mortar);
    for (let s = 0; s < 30; s++) { g.fillStyle = `rgba(0,0,0,${0.12 * r()})`; g.fillRect(x + r() * len, y + r() * course, 3, 3); }
  }
  noise(g, n, r, 0.08);
  return { map: wrap(c, 0.9), bump: wrap(b, 0.9, false), bumpScale: 2.5, rough: 0.92 };
}
function boards() {   // 1.2 m: 150 mm boards running west-east with staggered butt joints
  const n = 1024, [c, g] = canvas(n), r = rng(5), px = n / 1.2, bw = 0.15 * px;
  for (let k = 0; k < 8; k++) {
    const base = jitter(r, [112, 76, 46], 0.18); g.fillStyle = rgb(base); g.fillRect(0, k * bw, n, bw);
    for (let s = 0; s < 40; s++) { g.strokeStyle = `rgba(40,22,10,${0.15 * r()})`; g.lineWidth = 1 + r() * 2; const y = k * bw + r() * bw; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(n * 0.3, y + (r() - 0.5) * 6, n * 0.7, y + (r() - 0.5) * 6, n, y); g.stroke(); }
    g.fillStyle = 'rgba(20,10,5,0.7)'; g.fillRect(0, k * bw, n, 2); const j = r() * n; g.fillRect(j, k * bw, 2, bw);
  }
  return { map: wrap(c, 1.2), rough: 0.7 };
}
function slate() {   // 1 m: courses of 250 mm, slates 300 mm wide, broken joints
  const n = 512, [c, g] = canvas(n), r = rng(3), px = n, course = 0.25 * px, sw = 0.3 * px;
  for (let row = 0; row < 4; row++) for (let k = -1; k < 5; k++) {
    g.fillStyle = rgb(jitter(r, [52, 56, 64], 0.2)); g.fillRect(k * sw + (row % 2 ? sw / 2 : 0) + 1, row * course + 1, sw - 2, course - 2);
  }
  noise(g, n, r, 0.1);
  return { map: wrap(c, 1), rough: 0.6 };
}
function stones(seed, size, cell, base, mortar, oval) {
  const n = 1024, [c, g] = canvas(n), [b, h] = canvas(n), r = rng(seed), px = n / size, cw = cell[0] * px, ch = cell[1] * px;
  g.fillStyle = mortar; g.fillRect(0, 0, n, n); h.fillStyle = '#000'; h.fillRect(0, 0, n, n);
  for (let y = 0; y < n + ch; y += ch) for (let x = -cw; x < n + cw; x += cw) {
    const ox = x + (Math.round(y / ch) % 2 ? cw / 2 : 0) + (oval ? (r() - 0.5) * cw * 0.2 : 0), oy = y + (oval ? (r() - 0.5) * ch * 0.2 : 0);
    const col = rgb(jitter(r, base, 0.25));
    for (const [ctx, fill] of [[g, col], [h, '#fff']]) {
      ctx.fillStyle = fill; ctx.beginPath();
      if (oval) ctx.ellipse(ox + cw / 2, oy + ch / 2, cw * 0.44, ch * 0.42, r() * 0.5, 0, Math.PI * 2);
      else ctx.roundRect(ox + 3, oy + 3, cw - 6, ch - 6, 6);
      ctx.fill();
    }
  }
  noise(g, n, r, 0.08);
  return { map: wrap(c, size), bump: wrap(b, size, false), bumpScale: 3, rough: 0.9 };
}
function lawn() {   // 3.06 m of close-mown grass
  const n = 512, [c, g] = canvas(n), r = rng(9);
  g.fillStyle = '#5a8a33'; g.fillRect(0, 0, n, n);   // one mown tone: the stripes are separate bands, light and dark
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '20,50,10' : '150,190,90'},${0.25 * r()})`; g.fillRect(r() * n, r() * n, 1, 3); }
  return { map: wrap(c, 3.06), rough: 0.95 };
}
function tarmac() {
  const n = 512, [c, g] = canvas(n), r = rng(21); g.fillStyle = '#3a3a3c'; g.fillRect(0, 0, n, n); noise(g, n, r, 0.25, 2);
  return { map: wrap(c, 2), rough: 0.95 };
}

function flowers() {   // bedding plants: green with points of red, yellow, pink and white
  const n = 256, [c, g] = canvas(n), r = rng(17); g.fillStyle = '#2f5a1e'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 1400; i++) { g.fillStyle = ['#c8283c', '#f0c419', '#e87ab0', '#f4f1e8', '#7a3fb0', '#2f6b2a'][Math.floor(r() * 6)]; g.beginPath(); g.arc(r() * n, r() * n, 1.5 + r() * 2.5, 0, 7); g.fill(); }
  return { map: wrap(c, 1) };
}
function sign() {   // the company's painted sign board: the name and the four-colour stripe (Dalex's own mark, ADR-0106)
  const [c, g] = canvas(1024); c.height = 256; g.fillStyle = '#101418'; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = '#d9c9a0'; g.lineWidth = 8; g.strokeRect(12, 12, 1000, 232);
  g.fillStyle = '#f4efe2'; g.font = 'bold 110px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DALEX SOFTWARE', 512, 112);
  ['#ff2d2d', '#ffe14d', '#22c55e', '#22d3ee'].forEach((col, k) => { g.fillStyle = col; g.fillRect(212 + k * 150, 192, 150, 22); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { map: t };
}

export function textures() {
  return {
    flowers: flowers(), sign: sign(),
    brick: brick(), boards: boards(), slate: slate(), lawn: lawn(), tarmac: tarmac(),
    cobbles: stones(4, 1.5, [0.12, 0.12], [86, 82, 78], '#2a2722', true),
    setts: stones(6, 1.2, [0.2, 0.1], [104, 100, 96], '#33302b', false),
    flags: stones(8, 1.8, [0.6, 0.6], [150, 142, 124], '#6e675b', false),
  };
}
