// Dalex Software's mill, built in the browser from data/mill.json.
// Plan frame: metres from the south-west interior corner of the ground floor, x east, y north, z up.
// three.js frame: x = plan x, y = plan z, z = -plan y.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { textures } from './textures.js';
import { buildItem } from './items.js';

const $ = (id) => document.getElementById(id);
const status = $('status');
const mill = await (await fetch('./data/mill.json')).json();
const B = mill.building, ST = B.storey, T = B.wall, PT = B.partition;

// ---------------------------------------------------------------- renderer, scene, camera
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.AgXToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 400);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.495;

// ---------------------------------------------------------------- geometry buckets: one merged mesh per (layer, material)
const TEX = textures();
const mats = new Map();
function mat(key) {
  if (mats.has(key)) return mats.get(key);
  const m = MATERIALS[key] ? MATERIALS[key]() : new THREE.MeshStandardMaterial({ color: key, roughness: 0.75 });
  m.name = key; mats.set(key, m); return m;
}
const tex = (t, extra = {}) => new THREE.MeshStandardMaterial({ map: t.map, roughness: t.rough ?? 0.85, metalness: 0, ...(t.bump ? { bumpMap: t.bump, bumpScale: t.bumpScale ?? 1 } : {}), ...extra });
const rug = (color, layer) => new THREE.MeshStandardMaterial({
  color, roughness: 1, polygonOffset: true, polygonOffsetFactor: -layer, polygonOffsetUnits: -layer,
});
const MATERIALS = {
  rugBorder: () => rug(0x2a2030, 1), rugField: () => rug(0x7a2026, 2),
  rugPattern: () => rug(0x2a2030, 3), rugCentre: () => rug(0xd9c9a0, 4),
  infill: () => tex(TEX.brick, { color: 0xffe9b0, emissive: 0x20180a }),   // later, yellower brick in the old openings
  rust: () => new THREE.MeshStandardMaterial({ color: 0x4a2c1e, roughness: 0.8, metalness: 0.3 }), hole: () => new THREE.MeshStandardMaterial({ color: 0x0d0906, roughness: 1 }),
  halo: () => new THREE.MeshStandardMaterial({ color: 0x33210f, roughness: 0.9 }), scar: () => new THREE.MeshStandardMaterial({ color: 0x9a7a55, roughness: 0.9 }),
  patch: () => new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.85 }), bedstone: () => new THREE.MeshStandardMaterial({ color: 0x77736a, roughness: 0.9 }),
  stain: () => new THREE.MeshStandardMaterial({ color: 0x1c130b, roughness: 0.55, transparent: true, opacity: 0.5, depthWrite: false }), plug: () => new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.8 }),
  brick: () => tex(TEX.brick), boards: () => tex(TEX.boards), slate: () => tex(TEX.slate), cobbles: () => tex(TEX.cobbles),
  setts: () => tex(TEX.setts), lawn: () => tex(TEX.lawn), flags: () => tex(TEX.flags), tarmac: () => tex(TEX.tarmac),
  plaster: () => new THREE.MeshStandardMaterial({ color: 0xd8d0bf, roughness: 0.95 }),
  timber: () => new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.8 }),
  frame: () => new THREE.MeshStandardMaterial({ color: 0xe6e3da, roughness: 0.5 }),
  sill: () => new THREE.MeshStandardMaterial({ color: 0x9c968a, roughness: 0.8 }),
  glass: () => new THREE.MeshStandardMaterial({ color: 0x9fb8c4, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }),
  obscured: () => new THREE.MeshStandardMaterial({ color: 0xc4d1ce, roughness: 0.95 }),
  green: () => new THREE.MeshStandardMaterial({ color: 0x14432a, roughness: 0.5 }),
  coping: () => new THREE.MeshStandardMaterial({ color: 0x23232a, roughness: 0.6 }),
  iron: () => new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.5, metalness: 0.6 }),
  soil: () => new THREE.MeshStandardMaterial({ color: 0x2a1d12, roughness: 1 }),
  plants: () => new THREE.MeshStandardMaterial({ color: 0x2f5a1e, roughness: 0.9 }),
  shed: () => new THREE.MeshStandardMaterial({ color: 0x5b4a33, roughness: 0.85 }),
  felt: () => new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.95 }),
  dado: () => new THREE.MeshStandardMaterial({ color: 0x2f4a33, roughness: 0.6 }),
  screen: () => new THREE.MeshStandardMaterial({ color: 0x0b1410, roughness: 0.15, emissive: 0x1d3a2c, emissiveIntensity: 0.6 }),
  lawn2: () => tex(TEX.lawn, { color: 0xc9e4a4 }), grass: () => tex(TEX.lawn, { color: 0x8a9a70, roughness: 1 }),
  bluebrick: () => tex(TEX.brick, { color: 0x4a4e66 }),
  // the outside faces as they stood in 1987, a century of coal soot on the red brick: the unrestored Ancoats gable
  // photographed in 1992 samples (81, 65, 63) (ancoats-mill-exterior source commons-ancoats-mills-1992)
  soot: () => tex(TEX.brick, { color: 0x8a7570 }),
  outframe: () => new THREE.MeshStandardMaterial({ color: 0x2f302d, roughness: 0.55 }),   // sashes painted dark, as on Jersey Street
  boarded: () => new THREE.MeshStandardMaterial({ color: 0x23241f, roughness: 0.8 }),   // taking-in doors, black-painted boards
  brick2: () => tex(TEX.brick, { color: 0xb8a89a }), kerb: () => new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.9 }),
  flowers: () => new THREE.MeshStandardMaterial({ map: TEX.flowers.map, roughness: 0.9 }), dock: () => new THREE.MeshStandardMaterial({ color: 0xd9a60d, roughness: 0.4 }),
  sign: () => new THREE.MeshStandardMaterial({ map: TEX.sign.map, roughness: 0.6 }), lantern: () => new THREE.MeshStandardMaterial({ color: 0x1a1a1a, emissive: 0xffd08a, emissiveIntensity: 0 }),
  pot: () => new THREE.MeshStandardMaterial({ color: 0x9a4a2a, roughness: 0.85 }), ridge: () => new THREE.MeshStandardMaterial({ color: 0x6b3a2a, roughness: 0.8 }),
  gauged: () => new THREE.MeshStandardMaterial({ color: 0x6e3f33, roughness: 0.85 }),   // sooted like the walls
  paint: () => new THREE.MeshStandardMaterial({ color: 0xe8e1cf, roughness: 0.55 }), paintdark: () => new THREE.MeshStandardMaterial({ color: 0xd6cdb6, roughness: 0.55 }),
  plank: () => new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.75 }), brass: () => new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.3, metalness: 0.9 }),
  frosted: () => new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.35, transparent: true, opacity: 0.75 }),
  switch: () => new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.4 }), skirting: () => new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.6 }),
  baluster: () => new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.6 }),
  led: () => new THREE.MeshStandardMaterial({ color: 0x400806, emissive: 0xff2a1a, emissiveIntensity: 1.6 }),
  lampshade: () => new THREE.MeshStandardMaterial({ color: 0xf0e2c0, roughness: 0.6, emissive: 0xffd9a0, emissiveIntensity: 0, side: THREE.DoubleSide }),
  opal: () => new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.3, emissive: 0xffe2b0, emissiveIntensity: 0, side: THREE.DoubleSide }),
  ...Object.fromEntries([0xff2a1a, 0xffc01a, 0x26cc33, 0x2659ff, 0xffffe6].map((c, i) => [`bulb${i}`, () => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0 })])),
};
const layers = new Map();   // layer -> Map(material -> [geometry])
function add(layer, key, geo) {
  if (!layers.has(layer)) layers.set(layer, new Map());
  const m = layers.get(layer); if (!m.has(key)) m.set(key, []);
  m.get(key).push(geo.index ? geo.toNonIndexed() : geo);
}
// world-sized UVs on a box, so one texture tiles at its real size on every face
function worldUV(geo, sx, sy, sz) {
  const uv = geo.attributes.uv, dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
}
// a box from plan bounds
function box(layer, key, x0, x1, y0, y1, z0, z1) {
  const sx = x1 - x0, sy = z1 - z0, sz = y1 - y0;
  if (sx <= 1e-4 || sy <= 1e-4 || sz <= 1e-4) return;
  const g = new THREE.BoxGeometry(sx, sy, sz); worldUV(g, sx, sy, sz);
  g.translate((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2);
  add(layer, key, g);
}
// a wall along x (at plan y0..y1) or along y (at plan x0..x1) with rectangular openings
function wall(layer, key, axis, t0, t1, u0, u1, z0, z1, openings = []) {
  const ops = openings.filter((o) => o.b > u0 && o.a < u1).sort((p, q) => p.a - q.a);
  const seg = (a, b, za, zb) => axis === 'x' ? box(layer, key, a, b, t0, t1, za, zb) : box(layer, key, t0, t1, a, b, za, zb);
  let u = u0;
  for (const o of ops) {
    const a = Math.max(o.a, u0), b = Math.min(o.b, u1);
    seg(u, a, z0, z1);
    seg(a, b, z0, Math.max(z0, o.z0)); seg(a, b, Math.min(z1, o.z1), z1);
    u = b;
  }
  seg(u, u1, z0, z1);
}
// a rectangle minus holes, as boxes (slabs with a stairwell and a light well)
function slab(layer, key, x0, x1, y0, y1, z0, z1, holes = []) {
  const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h.x0, h.x1])])].filter((v) => v >= x0 && v <= x1).sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], b = xs[i + 1], mid = (a + b) / 2;
    const cut = holes.filter((h) => h.x0 <= mid && h.x1 >= mid).sort((p, q) => p.y0 - q.y0);
    let y = y0;
    for (const h of cut) { box(layer, key, a, b, y, Math.max(y, h.y0), z0, z1); y = Math.max(y, h.y1); }
    box(layer, key, a, b, y, y1, z0, z1);
  }
}

// ---------------------------------------------------------------- the building
const W = B.w, D = B.d, TOP = ST * B.floors;
const stairHoles = [null, null, null];   // each upper floor is cut open over the whole flight that rises to it
for (const s of mill.stair) stairHoles[s.floor + 1] = { x0: Math.min(s.x0, s.x1), x1: Math.max(s.x0, s.x1), y0: s.y0 - 0.045, y1: s.y1 + 0.015 };
// a wide opening is a row of sash windows with brick piers between (no single sash is over 1.25 m wide)
function lights(o) {
  const n = Math.ceil((o.b - o.a) / 1.25 - 1e-6), pier = 0.25, w = (o.b - o.a - (n - 1) * pier) / n;
  return Array.from({ length: n }, (_, k) => ({ ...o, a: o.a + k * (w + pier), b: o.a + k * (w + pier) + w }));
}
const LW = mill.light_well;
// what the working mill left behind (mill.past): its openings go through the wall, and its infill is a separate brick
const PAST = mill.past;
const pastOpenings = (face, f) => face === 'e' ? PAST.taking_in.filter((o) => o.floor === f).map((o) => ({ a: o.y0, b: o.y1, z0: f * ST + o.z0, z1: f * ST + o.z1 }))
  : face === 'w' ? PAST.wall_boxes.filter((o) => o.floor === f).map((o) => ({ a: o.y - 0.18, b: o.y + 0.18, z0: f * ST + o.z - 0.18, z1: f * ST + o.z + 0.18 })) : [];
for (let f = 0; f < B.floors; f++) {
  const z = f * ST, L = `f${f}`;
  // floor and the ceiling of the storey below
  const holes = stairHoles[f] ? [stairHoles[f]] : [];
  if (f === 0) slab(L, 'boards', 0, W, 0, D, -0.15, 0);
  else { slab(L, 'boards', 0, W, 0, D, z - 0.02, z, holes); slab(L, 'plaster', 0, W, 0, D, z - (ST - B.ceiling), z - 0.02, holes); }
  // exterior walls of this storey, with its windows (and the street door)
  const z1 = f === B.floors - 1 ? TOP : z + ST;
  const ops = (face, blind = false) => mill.windows.filter((w) => w.face === face && w.floor === f && (blind || !w.blind)).flatMap((w) => lights({ a: w.a, b: w.b, z0: z + w.z0, z1: z + w.z1, arch: w.arch, obscured: w.obscured }))
    .concat(mill.street_door.face === face && mill.street_door.floor === f ? [{ a: mill.street_door.a, b: mill.street_door.b, z0: z, z1: z + mill.street_door.z1 }] : []);
  // Vent ducts are separate from sash openings, through the brick and exterior skin.
  const vents = mill.rooms.filter(r => r.floor === f).flatMap(r => r.items)
    .filter(it => it.mesh === 'extractor').map(it => ({
      a: it.x - 0.08, b: it.x + 0.08, z0: z + it.z0 + 0.02, z1: z + it.z0 + 0.18,
    }));
  for (const vent of vents) {
    box(L, 'iron', vent.a - 0.02, vent.b + 0.02, -T - 0.02, -T - 0.01, vent.z0 - 0.02, vent.z1 + 0.02);
    for (let k = 0; k < 6; k++) {
      const height = vent.z0 + 0.025 * k;
      box(L, 'outframe', vent.a, vent.b, -T - 0.045, -T - 0.02, height, height + 0.014);
    }
  }
  wall(L, 'brick', 'x', -T, 0, -T, W + T, z, z1, ops('s', true).concat(vents));
  wall(L, 'brick', 'x', D, D + T, -T, W + T, z, z1, ops('n', true));
  wall(L, 'brick', 'y', -T, 0, 0, D, z, z1, ops('w', true).concat(pastOpenings('w', f)));
  wall(L, 'brick', 'y', W, W + T, 0, D, z, z1, ops('e', true).concat(pastOpenings('e', f)));
  blocked(f, z);
  // a sooted skin on the outer faces, so the rooms keep their cleaned brick
  // (a bricked-up window keeps its hole in the skin: its newer, cleaner brick shows set back behind it)
  wall(L, 'soot', 'x', -T - 0.01, -T, -T - 0.01, W + T + 0.01, z, z1, ops('s', true).concat(vents)); wall(L, 'soot', 'x', D + T, D + T + 0.01, -T - 0.01, W + T + 0.01, z, z1, ops('n', true));
  wall(L, 'soot', 'y', -T - 0.01, -T, -T, D + T, z, z1, ops('w', true)); wall(L, 'soot', 'y', W + T, W + T + 0.01, -T, D + T, z, z1, ops('e', true));
  for (const w of mill.windows.filter((w) => w.floor === f && w.blind)) blindSill(L, w.face, { a: w.a, b: w.b, z0: z + w.z0 });
  if (f > 0) takingIn(L, z);
  for (const face of ['s', 'n', 'w', 'e']) for (const o of ops(face)) { windowFrame(L, face, o, o.z1 - o.z0 < 2.3 && o.z0 === z); if (o.arch) archHead(L, face, o); }
  for (const w of mill.windows.filter((w) => w.floor === f && !w.arch)) segHead(L, w.face, { a: w.a, b: w.b, z1: z + w.z1 });
  // ceiling timbers: beams across the building, under the slab above
  const zc = z + B.ceiling;
  const h = stairHoles[f + 1];
  const beam = (a, b, c, d) => box(`beams${f}`, 'timber', a, b, c, d, zc - 0.28, zc);
  for (let x = 1.6; x < W; x += 2.2) {
    if (h && x + 0.1 > h.x0 && x - 0.1 < h.x1) {
      beam(x - 0.1, x + 0.1, 0, h.y0 - 0.15);
      beam(x - 0.1, x + 0.1, h.y1 + 0.15, D);
    } else beam(x - 0.1, x + 0.1, 0, D);
  }
  if (h) {
    // Transverse headers carry the cut ends onto full-depth trimmers.
    for (const x of [h.x0 - 0.15, h.x1]) beam(x, x + 0.15, 0, D);
    for (const y of [h.y0 - 0.15, h.y1]) beam(h.x0, h.x1, y, y + 0.15);
  }
}
// The marks of the line shafts, belts and machines (doc: README, "What the working mill left"). Sources: Oxford
// Archaeology's surveys of Kirk Mill, Chipping (paired bolt holes and drum scars on the beams) and of the Gun Street
// buildings, Ancoats (hangers on one side of each beam, a bearing box in the end wall, an opening for the belt), and the
// HAER photograph of boarded-over belt holes in a mill ceiling at Prattville. The machines' own marks are judgement.
{
  const disc = (L, key, x, y, z, r, seg = 10) => { const g = new THREE.CircleGeometry(r, seg); g.rotateY(-Math.PI / 2); g.translate(x, z, -y); add(L, key, g); };
  for (const s of PAST.shafts) for (let x = 1.6; x < W; x += 2.2) {
    const L = `beams${s.floor}`, z = s.floor * ST + B.ceiling, face = x - 0.1;
    for (const [dy, dz, r] of [[-0.178, 0.07, 0.013], [0.178, 0.07, 0.013], [-0.127, 0.19, 0.01], [0.127, 0.19, 0.01]]) {
      disc(L, 'halo', face - 0.001, s.y + dy, z - dz, r * 2.6);
      if (PAST.bolts_left.some(([f, n]) => f === s.floor && Math.abs(1.6 + 2.2 * n - x) < 0.01) && dy > 0) box(L, 'rust', face - 0.018, face, s.y + dy - 0.018, s.y + dy + 0.018, z - dz - 0.018, z - dz + 0.018);   // a square nut still on
      else disc(L, 'hole', face - 0.002, s.y + dy, z - dz, r);
    }
  }
  for (const c of PAST.drum_scars) {   // the rim of a drum, rubbed into the side of the beam
    const zb = c.floor * ST + B.ceiling, R = c.r, up = Math.acos(Math.min(1, (zb - 0.28 - (c.floor * ST + c.z)) / R));
    for (const [a, b, key] of [[R - 0.012, R + 0.004, 'scar'], [R - 0.05, R - 0.034, 'scar']]) {
      const g = new THREE.RingGeometry(a, b, 28, 1, Math.PI / 2 - up, 2 * up);   // as much of the rim as stood above the beam's underside
      g.rotateY(-Math.PI / 2); g.translate(c.x - 0.1015, c.floor * ST + c.z, -c.y); add(`beams${c.floor}`, key, g);
    }
  }
  for (const h of PAST.belt_holes) {   // boarded over: across the floorboards above, and framed in the ceiling below
    const z = h.floor * ST, x0 = h.x - h.w / 2, x1 = h.x + h.w / 2, y0 = h.y - h.d / 2, y1 = h.y + h.d / 2, n = 6;
    for (let k = 0; k < n; k++) box(`f${h.floor}`, 'patch', x0, x1, y0 + (h.d * k) / n + 0.003, y0 + (h.d * (k + 1)) / n - 0.003, z, z + 0.004);
    const c = z - (ST - B.ceiling), L = `beams${h.floor - 1}`;
    for (let k = 0; k < n; k++) box(L, 'patch', x0, x1, y0 + (h.d * k) / n + 0.003, y0 + (h.d * (k + 1)) / n - 0.003, c - 0.006, c);
    for (const [a, b, p, q] of [[x0 - 0.05, x0, y0 - 0.05, y1 + 0.05], [x1, x1 + 0.05, y0 - 0.05, y1 + 0.05], [x0, x1, y0 - 0.05, y0], [x0, x1, y1, y1 + 0.05]]) box(L, 'timber', a, b, p, q, c - 0.03, c);
  }
  const e = PAST.engine_bed;
  box('f0', 'bedstone', e.x0, e.x1, e.y0, e.y1, 0, 0.006);
  for (const x of [e.x0 + 0.14, e.x1 - 0.14]) for (const y of [e.y0 + 0.2, (e.y0 + e.y1) / 2, e.y1 - 0.2]) { const g = new THREE.CylinderGeometry(0.022, 0.022, 0.012, 10); g.translate(x, 0.008, -y); add('f0', 'rust', g); }
  for (let f = 0; f < B.floors; f++) { const g = new THREE.CylinderGeometry(PAST.flue.r + 0.07, PAST.flue.r + 0.07, 0.008, 20); g.translate(PAST.flue.x, f * ST + B.ceiling - 0.004, -PAST.flue.y); add(f === 2 ? 'roof' : `beams${f}`, 'rust', g); }
  for (const r of PAST.machine_rows) for (let k = 0; k < r.n; k++) {   // where each machine stood: an oil stain and its two plugged bolt holes
    const x = r.x0 + r.step * k, z = r.floor * ST; if (mill.stair.some((q) => q.floor + 1 === r.floor && x > Math.min(q.x0, q.x1) && x < Math.max(q.x0, q.x1) && r.y > q.y0 - 0.3 && r.y < q.y1 + 0.3)) continue;
    const g = new THREE.CircleGeometry(0.2 + 0.05 * Math.sin(k * 7.3), 14); g.rotateX(-Math.PI / 2); g.scale(1, 1, 0.8 + 0.2 * Math.cos(k * 3.1)); g.translate(x, z + 0.0015, -r.y); add(`f${r.floor}`, 'stain', g);
    for (const dx of [-0.17, 0.17]) { const h = new THREE.CircleGeometry(0.012, 8); h.rotateX(-Math.PI / 2); h.translate(x + dx, z + 0.0022, -r.y); add(`f${r.floor}`, 'plug', h); }
  }
}
for (const p of mill.partitions) {
  const z = p.floor * ST, L = `f${p.floor}`, h = PT / 2;
  const ops = p.openings.map((o) => ({ ...o, z0: z + o.z0, z1: z + o.z1 }));
  if (p.axis === 'x') wall(L, 'brick', 'x', p.at - h, p.at + h, p.from, p.to, z, z + B.ceiling, ops);
  else wall(L, 'brick', 'y', p.at - h, p.at + h, p.from, p.to, z, z + B.ceiling, ops);
  for (const o of ops) {   // a painted architrave round each door, glass in internal windows
    const axisX = p.axis === 'x';
    const trim = (a, b, za, zb) => axisX ? box(L, 'frame', a, b, p.at - h - 0.02, p.at + h + 0.02, za, zb) : box(L, 'frame', p.at - h - 0.02, p.at + h + 0.02, a, b, za, zb);
    trim(o.a - 0.07, o.a, o.z0, o.z1 + 0.07); trim(o.b, o.b + 0.07, o.z0, o.z1 + 0.07); trim(o.a - 0.07, o.b + 0.07, o.z1, o.z1 + 0.07);
    if (o.kind.includes('window')) axisX ? box(L, 'glass', o.a, o.b, p.at - 0.01, p.at + 0.01, o.z0, o.z1) : box(L, 'glass', p.at - 0.01, p.at + 0.01, o.a, o.b, o.z0, o.z1);
  }
}
// the mill's original heating, left in place: wrought-iron steam pipes along the long walls (column-radiator: about 2.1 m up; here 2.75 m, above the boards later hung on the walls)
for (let f = 0; f < B.floors; f++) for (const y of [0.09, D - 0.09]) {
  const g = new THREE.CylinderGeometry(0.045, 0.045, W - 0.1, 10); g.rotateZ(Math.PI / 2); g.translate(W / 2, f * ST + 2.75, -y); add(`f${f}`, 'iron', g);
  for (let x = 0.6; x < W; x += 2.2) box(`f${f}`, 'iron', x - 0.015, x + 0.015, y < 1 ? 0 : D - 0.09, y < 1 ? 0.09 : D, f * ST + 2.71, f * ST + 2.79);
}
// the management floor's green dado panelling, along the landing's walls
box('f2', 'dado', 0.02, 8.28, 8.98, 9.0, 7.0, 7.9);
// the light well: a gravel floor open to a glazed lantern on the ridge
box('f2', 'sill', LW.x0, LW.x0 + LW.w, LW.y0, LW.y0 + LW.d, 7.0, 7.03);
// the top storey's ceiling, with the well cut through it
slab('roof', 'plaster', 0, W, 0, D, TOP - (ST - B.ceiling), TOP, [{ x0: LW.x0, x1: LW.x0 + LW.w, y0: LW.y0, y1: LW.y0 + LW.d }]);

// the stair: two straight flights and a landing at each upper floor ("The stair")
for (const s of mill.stair) {
  const L = `f${s.floor}`, z = s.floor * ST, rise = ST / s.treads, run = (s.x1 - s.x0) / s.treads;
  for (let i = 0; i < s.treads; i++) {
    const a = s.x0 + run * i, b = a + run;
    box(L, 'boards', Math.min(a, b), Math.max(a, b), s.y0, s.y1, z, z + rise * (i + 1));   // solid steps down to the floor
  }
  for (const open of [s.y0 + 0.03, s.y1 - 0.03]) {   // balusters and a sloped handrail each side, 0.9 m above the nosings
  for (let i = 0; i <= s.treads; i++) {
    const x = s.x0 + run * (i + 0.5); if (i === s.treads) break;
    box(L, i % 5 === 0 ? 'timber' : 'baluster', x - (i % 5 ? 0.012 : 0.04), x + (i % 5 ? 0.012 : 0.04), open - (i % 5 ? 0.012 : 0.04), open + (i % 5 ? 0.012 : 0.04), z + rise * (i + 1), z + rise * (i + 1) + 0.9);
  }
    const len = Math.hypot(s.x1 - s.x0, ST), g = new THREE.BoxGeometry(len, 0.06, 0.06);
    g.rotateZ(Math.atan2(ST, s.x1 - s.x0)); g.translate((s.x0 + s.x1) / 2, z + ST / 2 + rise / 2 + 0.9, -open);
    add(L, 'timber', g);
  }
  {   // Extrude the string profile with plumb ends and level cuts at both floors.
    const dx = s.x1 - s.x0, slope = ST / dx, half = 0.15 * Math.hypot(1, slope);
    const profile = new THREE.Shape();
    profile.moveTo(s.x0, 0);
    profile.lineTo(s.x0, half + 0.02);
    profile.lineTo(s.x1 - (half + 0.02) / slope, ST);
    profile.lineTo(s.x1, ST);
    profile.lineTo(s.x1, ST - half + 0.02);
    profile.lineTo(s.x0 + (half - 0.02) / slope, 0);
    profile.closePath();
    const g = new THREE.ExtrudeGeometry(profile, { depth: 0.04, bevelEnabled: false });
    g.translate(0, z, -s.y0);
    add(L, 'timber', g);
  }
}

// windows: frame, glazing bars, glass and a stone sill on the outside
function windowFrame(L, face, o, isDoor) {
  const ext = { s: [-T, -T + 0.1], n: [D + T - 0.1, D + T], w: [-T, -T + 0.1], e: [W + T - 0.1, W + T] }[face];
  const along = face === 's' || face === 'n';
  const b = (a0, a1, t0, t1, z0, z1, key) => along ? box(L, key, a0, a1, t0, t1, z0, z1) : box(L, key, t0, t1, a0, a1, z0, z1);
  const [t0, t1] = ext, mid = (t0 + t1) / 2;
  if (isDoor) return;   // fitted with the other doors
  const top = o.arch ? o.z1 - (o.b - o.a) / 2 : o.z1;   // an arched light's bars stop at the springing
  b(o.a, o.b, mid - 0.01, mid + 0.01, o.z0, o.z1, o.obscured ? 'obscured' : 'glass');
  b(o.a, o.a + 0.06, t0, t1, o.z0, top, 'outframe'); b(o.b - 0.06, o.b, t0, t1, o.z0, top, 'outframe');
  b(o.a, o.b, t0, t1, o.z0, o.z0 + 0.06, 'outframe'); b(o.a, o.b, t0, t1, top - 0.06, top, 'outframe');
  b(o.a, o.b, t0 - 0.015, t1 + 0.015, (o.z0 + top) / 2 - 0.04, (o.z0 + top) / 2 + 0.04, 'outframe');   // the meeting rail of the sashes
  const nV = Math.max(1, Math.round((o.b - o.a) / 0.42)), nH = Math.max(2, Math.round((top - o.z0) / 0.38));
  for (let k = 1; k < nV; k++) { const x = o.a + ((o.b - o.a) * k) / nV; b(x - 0.012, x + 0.012, mid - 0.02, mid + 0.02, o.z0, top, 'outframe'); }
  for (let k = 1; k < nH; k++) { const z = o.z0 + ((top - o.z0) * k) / nH; b(o.a, o.b, mid - 0.02, mid + 0.02, z - 0.012, z + 0.012, 'outframe'); }
  const ins = { s: [-T + 0.1, 0.03], n: [D - 0.03, D + T - 0.1], w: [-T + 0.1, 0.03], e: [W - 0.03, W + T - 0.1] }[face];
  b(o.a - 0.05, o.b + 0.05, ins[0], ins[1], o.z0 - 0.035, o.z0, 'frame');   // the inside sill board
  const out = { s: [-T - 0.06, -T + 0.02], n: [D + T - 0.02, D + T + 0.06], w: [-T - 0.06, -T + 0.02], e: [W + T - 0.02, W + T + 0.06] }[face];
  b(o.a - 0.08, o.b + 0.08, out[0], out[1], o.z0 - 0.1, o.z0, 'sill');
}

// a blue-brick plinth band round the base (ancoats-mill-exterior)
box('f0', 'bluebrick', -T - 0.015, W + T + 0.015, -T - 0.015, -T, 0, 0.45); box('f0', 'bluebrick', -T - 0.015, W + T + 0.015, D + T, D + T + 0.015, 0, 0.45);
box('f0', 'bluebrick', -T - 0.015, -T, -T, D + T, 0, 0.45); box('f0', 'bluebrick', W + T, W + T + 0.015, -T, mill.street_door.a, 0, 0.45); box('f0', 'bluebrick', W + T, W + T + 0.015, mill.street_door.b, D + T, 0, 0.45);   // stopped at the street door

// the roof: Welsh slate in two pitches, the ridge west-east, brick gables, a chimney stack and the well's lantern
{
  const rise = B.roof_rise, y0 = -T - 0.3, y1 = D + T + 0.3, ym = (y0 + y1) / 2, run = ym - y0, len = Math.hypot(run, rise), ang = Math.atan2(rise, run);
  const hAt = (y) => TOP + rise * (1 - Math.abs(y - ym) / run);
  const slope = (xa, xb, ya, yb) => {   // a slate plane from ya to yb (plan y), on one side of the ridge
    const L = Math.hypot(yb - ya, hAt(yb) - hAt(ya)), g = new THREE.BoxGeometry(xb - xa, 0.08, L); worldUV(g, xb - xa, 0.08, L);
    g.rotateX(Math.atan2(hAt(yb) - hAt(ya), yb - ya)); g.translate((xa + xb) / 2, (hAt(ya) + hAt(yb)) / 2 + 0.04, -(ya + yb) / 2); add('roof', 'slate', g);
  };
  const lx0 = LW.x0, lx1 = LW.x0 + LW.w, ly0 = LW.y0, ly1 = LW.y0 + LW.d, xa = -T - 0.2, xb = W + T + 0.2;
  for (const [p, q] of [[xa, lx0], [lx1, xb]]) { slope(p, q, y0, ym); slope(p, q, ym, y1); }
  slope(lx0, lx1, y0, ly0); slope(lx0, lx1, ly1, y1);   // cut round the well
  for (const [p, q] of [[xa, lx0], [lx1, xb]]) box('roof', 'ridge', p, q, ym - 0.12, ym + 0.12, TOP + rise - 0.02, TOP + rise + 0.1);
  // the lantern: glazed sides on a timber kerb, a glazed ridge roof
  box('roof', 'timber', lx0, lx1, ly0 - 0.08, ly0, hAt(ly0) - 0.1, hAt(ly0) + 0.18); box('roof', 'timber', lx0, lx1, ly1, ly1 + 0.08, hAt(ly1) - 0.1, TOP + rise + 0.18);
  box('roof', 'glass', lx0 + 0.05, lx1 - 0.05, ly0 - 0.04, ly0 - 0.02, hAt(ly0) + 0.18, TOP + rise + 0.75);
  box('roof', 'glass', lx0 + 0.05, lx1 - 0.05, ly1 + 0.02, ly1 + 0.04, hAt(ly1) + 0.18, TOP + rise + 0.75);
  box('roof', 'glass', lx0, lx0 + 0.02, ly0, ly1, hAt(ly1), TOP + rise + 0.75);
  box('roof', 'glass', lx0, lx1, ly0 - 0.05, ly1 + 0.05, TOP + rise + 0.75, TOP + rise + 0.77);
  for (let x = lx0; x <= lx1 + 1e-6; x += (lx1 - lx0) / 8) for (const [p, q] of [[ly0 - 0.06, ly0], [ly1, ly1 + 0.06]]) box('roof', 'frame', x - 0.025, x + 0.025, p, q, Math.min(hAt(ly0), hAt(ly1)), TOP + rise + 0.8);
  box('roof', 'frame', lx0 - 0.03, lx1 + 0.03, ly0 - 0.08, ly1 + 0.08, TOP + rise + 0.77, TOP + rise + 0.83);
  // cast-iron half-round gutters at both eaves, downpipes with hopper heads at the corners (ancoats-mill-exterior)
  for (const [gy, py] of [[y0 + 0.06, -T - 0.07], [y1 - 0.06, D + T + 0.07]]) {
    const g = new THREE.CylinderGeometry(0.06, 0.06, xb - xa, 12, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(Math.PI); g.translate(W / 2, TOP + 0.02, -gy); add('roof', 'iron', g);
    for (const px of [-T + 0.25, W + T - 0.25]) {
      const d = new THREE.CylinderGeometry(0.04, 0.04, TOP, 10); d.translate(px, TOP / 2, -py); add('out', 'iron', d);
      const hh = new THREE.CylinderGeometry(0.19, 0.08, 0.3, 4); hh.rotateY(Math.PI / 4); hh.translate(px, TOP - 0.2, -py); add('out', 'iron', hh);   // a tapered hopper head
      for (let zb = 1.2; zb < TOP - 0.5; zb += 1.8) box('out', 'iron', px - 0.06, px + 0.06, py - 0.05, py + 0.05, zb, zb + 0.05);   // pipe brackets
      box('out', 'iron', px - 0.06, px + 0.06, py - 0.06, py + 0.06, 0, 0.12);
    }
  }
  for (const x of [-T, W]) {
    const sh = new THREE.Shape([new THREE.Vector2(-T, 0), new THREE.Vector2(D + T, 0), new THREE.Vector2(ym, rise)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(x, TOP, 0);   // shape x -> -z (plan y), extrusion -> +x
    add('roof', 'soot', g);
  }
  box('roof', 'soot', 11.6, 12.4, 2.0, 2.8, TOP + 1.2, TOP + rise + 1.2);   // the chimney stack
  for (const [k, e] of [[0, 0.03], [1, 0.06]]) box('roof', 'soot', 11.6 - e, 12.4 + e, 2.0 - e, 2.8 + e, TOP + rise + 0.95 + k * 0.075, TOP + rise + 1.025 + k * 0.075);   // corbelled courses under the cap
  box('roof', 'coping', 11.55, 12.45, 1.95, 2.85, TOP + rise + 1.2, TOP + rise + 1.3);
  for (const px of [11.8, 12.2]) { const g = new THREE.CylinderGeometry(0.11, 0.14, 0.6, 14); g.translate(px, TOP + rise + 1.6, -2.4); add('roof', 'pot', g); }
}

// a segmental brick arch over a rectangular window: rise a span/8, a ring two courses deep, proud of the face, brick
// filling under it down to the frame's flat head (ancoats-mill-exterior; the Ancoats photographs of Jersey Street)
// the old taking-in doors, one above another in the street gable over the entrance, boarded and fixed shut since the
// offices came, with the timber lifting beam under the apex (ancoats-mill-exterior: commons-albion-mill-1983,
// commons-jacksons-4522)
function takingIn(L, z) {
  const yc = (mill.street_door.a + mill.street_door.b) / 2, ya = yc - 0.6, yb = yc + 0.6, z0 = z + 0.15, z1 = z + 2.25, x0 = W + T + 0.01, x1 = W + T + 0.04;
  box(L, 'boarded', x0, x1, ya, yb, z0, z1);
  for (let y = ya + 0.15; y < yb - 0.05; y += 0.15) box(L, 'outframe', x1, x1 + 0.005, y - 0.006, y + 0.006, z0, z1);   // the boards' joints
  box(L, 'outframe', x0, x1 + 0.02, ya - 0.08, ya, z0, z1 + 0.04); box(L, 'outframe', x0, x1 + 0.02, yb, yb + 0.08, z0, z1 + 0.04);   // the frame
  box(L, 'sill', x0, x1 + 0.06, ya - 0.12, yb + 0.12, z0 - 0.1, z0);   // a stone threshold
  segHead(L, 'e', { a: ya - 0.08, b: yb + 0.08, z1: z1 + 0.04 });
  if (z + ST >= TOP - 1e-6) {
    box('roof', 'timber', W + T, W + T + 1.15, yc - 0.11, yc + 0.11, TOP + 0.55, TOP + 0.8);   // the beam, through the gable over the top door
    const hook = new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI * 1.4); hook.rotateY(Math.PI / 2); hook.translate(W + T + 1.0, TOP + 0.38, -yc); add('roof', 'iron', hook);
    const ch = new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6); ch.translate(W + T + 1.0, TOP + 0.49, -yc); add('roof', 'iron', ch);
  }
}
// The openings the working mill had and the offices don't, filled with later brick set 25 mm back from the old face.
// Inside, each keeps its timber lintel; the end of the overhead shaft ran in the iron-framed box in the west gable.
function blocked(f, z) {
  const L = `f${f}`, lintel = 0.16;
  for (const w of mill.windows.filter((q) => q.floor === f && q.blind)) {
    const s = w.face === 's', [t0, t1] = s ? [-T, -0.025] : [D + 0.025, D + T], [l0, l1] = s ? [-0.1, 0.004] : [D - 0.004, D + 0.1];
    box(L, 'infill', w.a, w.b, t0, t1, z + w.z0, z + w.z1);
    box(L, 'timber', w.a - 0.12, w.b + 0.12, l0, l1, z + w.z1, z + w.z1 + lintel);
  }
  for (const o of pastOpenings('e', f)) {
    box(L, 'infill', W + 0.025, W + T, o.a, o.b, o.z0, o.z1);
    box(L, 'timber', W - 0.004, W + 0.1, o.a - 0.15, o.b + 0.15, o.z1, o.z1 + lintel);
  }
  for (const o of pastOpenings('w', f)) {
    box(L, 'infill', -T, -0.06, o.a, o.b, o.z0, o.z1);
    for (const [a, b, c, d] of [[o.a - 0.03, o.a + 0.03, o.z0 - 0.03, o.z1 + 0.03], [o.b - 0.03, o.b + 0.03, o.z0 - 0.03, o.z1 + 0.03], [o.a, o.b, o.z0 - 0.03, o.z0 + 0.03], [o.a, o.b, o.z1 - 0.03, o.z1 + 0.03]]) box(L, 'rust', -0.1, 0.012, a, b, c, d);
  }
}
// a bricked-up window's stone sill, left in place
function blindSill(L, face, o) {
  const out = { s: [-T - 0.06, -T + 0.02], n: [D + T - 0.02, D + T + 0.06], w: [-T - 0.06, -T + 0.02], e: [W + T - 0.02, W + T + 0.06] }[face];
  if (face === 's' || face === 'n') box(L, 'sill', o.a - 0.08, o.b + 0.08, out[0], out[1], o.z0 - 0.1, o.z0);
  else box(L, 'sill', out[0], out[1], o.a - 0.08, o.b + 0.08, o.z0 - 0.1, o.z0);
}
function segHead(L, face, o) {
  const sp = o.b - o.a, h = sp / 8, R = (sp * sp / 4 + h * h) / (2 * h), cx = (o.a + o.b) / 2, zc = o.z1 + h - R, t = 0.15;
  const th = Math.asin((R - h) / R), sh = new THREE.Shape();
  sh.moveTo(cx + R * Math.cos(th), zc + R * Math.sin(th)); sh.absarc(cx, zc, R, th, Math.PI - th, false);
  sh.lineTo(cx - (R + t) * Math.cos(th), zc + (R + t) * Math.sin(th)); sh.absarc(cx, zc, R + t, Math.PI - th, th, true); sh.closePath();
  const [ra, rb] = { s: [-T - 0.015, -T + 0.01], n: [D + T - 0.01, D + T + 0.015], w: [-T - 0.015, -T + 0.01], e: [W + T - 0.01, W + T + 0.015] }[face];
  const g = new THREE.ExtrudeGeometry(sh, { depth: rb - ra, bevelEnabled: false, curveSegments: 12 });
  if (face === 's' || face === 'n') g.translate(0, 0, -rb); else { g.rotateY(Math.PI / 2); g.translate(ra, 0, 0); }
  add(L, 'gauged', g);
}

// an arched head: brick spandrels fill the corners above a semicircle through the wall, a gauged-brick arch ring
// outside and the frame's curved head (ancoats-mill-exterior; the meeting room's three arched windows)
function archHead(L, face, o) {
  const r = (o.b - o.a) / 2, cx = (o.a + o.b) / 2, zs = o.z1 - r;
  const shape = (outer, inner) => {
    const sh = new THREE.Shape(); sh.moveTo(cx + outer, zs); sh.absarc(cx, zs, outer, 0, Math.PI, false);
    sh.lineTo(cx - inner, zs); sh.absarc(cx, zs, inner, Math.PI, 0, true); sh.closePath(); return sh;
  };
  const spandrel = new THREE.Shape(); spandrel.moveTo(o.a, zs); spandrel.lineTo(o.a, o.z1 + 0.001); spandrel.lineTo(o.b, o.z1 + 0.001);
  spandrel.lineTo(o.b, zs); spandrel.absarc(cx, zs, r, 0, Math.PI, false);
  const put = (sh, t0, t1, key) => {   // extrude a face-plane shape through plan depth t0..t1 on this face
    const g = new THREE.ExtrudeGeometry(sh, { depth: t1 - t0, bevelEnabled: false, curveSegments: 20 });
    if (face === 's' || face === 'n') g.translate(0, 0, -t1);   // shape x = plan x, extrusion along -plan y
    else { g.rotateY(Math.PI / 2); g.translate(t0, 0, 0); }   // shape x = plan y
    add(L, key, g);
  };
  const [wa, wb] = { s: [-T, 0], n: [D, D + T], w: [-T, 0], e: [W, W + T] }[face];
  put(spandrel, wa, wb, 'brick');
  const [fa, fb] = { s: [-T, -T + 0.1], n: [D + T - 0.1, D + T], w: [-T, -T + 0.1], e: [W + T - 0.1, W + T] }[face];
  put(shape(r, r - 0.06), fa, fb, 'frame');
  const [ra, rb] = { s: [-T - 0.02, -T + 0.01], n: [D + T - 0.01, D + T + 0.02], w: [-T - 0.02, -T + 0.01], e: [W + T - 0.01, W + T + 0.02] }[face];
  put(shape(r + 0.11, r), ra, rb, 'gauged');
}

// ---------------------------------------------------------------- the fabric of the rooms (mill-interior-fabric, office-electrics-1987)
const cells = mill.rooms.map((r) => ({ ...r, kind: 'room' })).concat(mill.areas.map((a) => ({ ...a, id: a.name, kind: 'area' })));
// Plates sit flush against the room face. Coordinates along a wall are in plan metres.
function plate(floor, axis, at, n, u, height = 1.3, half = 0.043) {
  const z = floor * ST + height;
  wall(`f${floor}`, 'switch', axis, Math.min(at, at + n * 0.012), Math.max(at, at + n * 0.012),
    u - half, u + half, z - 0.043, z + 0.043);
}
// Offset the hinge from both jamb and casing, allowing for the thickness of the leaf.
function hinged(L, style, axis, face, into, jamb, dir, span, z, head, angle = 80, meeting = false) {
  const inset = 0.033, u = jamb + dir * inset, t = face + into * 0.055;
  const a = angle * Math.PI / 180, du = dir * Math.cos(a), dt = into * Math.sin(a);
  const [hx, hy, ang] = axis === 'x' ? [u, t, Math.atan2(dt, du)] : [t, u, Math.atan2(du, dt)];
  for (const height of [z + 0.23, head - 0.27]) {
    const pin = new THREE.CylinderGeometry(0.012, 0.012, 0.105, 10);
    pin.translate(hx, height, -hy); add(L, 'iron', pin);
    const lo = Math.min(jamb - dir * 0.018, u), hi = Math.max(jamb - dir * 0.018, u);
    wall(L, 'iron', axis, Math.min(face, t), Math.max(face, t), lo, hi, height - 0.02, height + 0.02);
  }
  const clearance = style === 'street' ? 0.027 : 0.012;
  leaf(L, style, hx, hy, ang, span - inset - (meeting ? 0.005 : 0.008), z + clearance, head - 0.01);
}
function leaf(L, style, hx, hy, ang, w, z0, z1) {
  const h = z1 - z0, parts = [];
  if (['glazed', 'frosted', 'street'].includes(style)) {
    const wood = style === 'street' ? 'green' : 'paint', rail = 1.08;
    for (const u of [0, w - 0.11]) parts.push([u, u + 0.11, 0, h, wood, 0.045]);
    parts.push([0.11, w - 0.11, 0, 0.14, wood, 0.045],
      [0.11, w - 0.11, 0.14, rail - 0.12, wood, 0.032],
      [0.11, w - 0.11, rail - 0.12, rail, wood, 0.045],
      [0.11, w - 0.11, rail, h - 0.11, style === 'frosted' ? 'frosted' : 'glass', 0.009],
      [0.11, w - 0.11, h - 0.11, h, wood, 0.045]);
  } else if (style === 'gate' || style === 'plank') {
    const count = Math.ceil(w / 0.12), pitch = w / count;
    for (let k = 0; k < count; k++) parts.push([k * pitch, (k + 1) * pitch - 0.002, 0, h, style === 'gate' ? 'green' : 'plank', 0.04]);
    for (const height of [0.18, h - 0.31]) parts.push([0, w - 0.02, height, height + 0.1, 'timber', 0.052]);
    if (style === 'gate') parts.push([w - 0.21, w, 0.98, 1.03, 'iron', 0.065]);
  } else parts.push([0, w, 0, h, style === 'white' ? 'frame' : 'paint', 0.045]);
  if (style === 'panel' || style === 'white') for (const [u0, u1, v0, v1] of [[0.1, w / 2 - 0.04, 0.12, 0.85], [w / 2 + 0.04, w - 0.1, 0.12, 0.85], [0.1, w / 2 - 0.04, 1.0, z1 - z0 - 0.12], [w / 2 + 0.04, w - 0.1, 1.0, z1 - z0 - 0.12]])
    parts.push([u0, u1, v0, v1, style === 'white' ? 'frame' : 'paintdark', 0.055]);
  parts.push([w - 0.09, w - 0.05, 1.0, 1.06, 'brass', 0.11]);   // the knob
  for (const [u0, u1, v0, v1, key, t] of parts) {
    const g = new THREE.BoxGeometry(u1 - u0, v1 - v0, t); g.translate((u0 + u1) / 2, z0 + (v0 + v1) / 2, 0);
    g.rotateY(ang); g.translate(hx, 0, -hy); add(L, key, g);
  }
}
for (const p of mill.partitions) for (const o of p.openings) {
  if (!o.kind.includes('door')) continue;
  const [type, style, swing, hinge] = o.kind.split(':'), z = p.floor * ST, h = PT / 2, L = `f${p.floor}`;
  const into = swing === 'positive' ? 1 : -1;
  const leaves = type === 'double door' ? [[o.a, 1], [o.b, -1]] : [hinge === 'high' ? [o.b, -1] : [o.a, 1]];
  for (const [u, dir] of leaves) {
    hinged(L, style, p.axis, p.at + into * h, into, u, dir, (o.b - o.a) / leaves.length, z, z + o.z1, 80, leaves.length === 2);
  }
  // Outward-opening WC doors have their switches on the compartment side.
  const wc = cells.some(c => c.id.startsWith('wc-') && c.floor === p.floor && p.axis === 'x' &&
    Math.abs(c.y0 + c.d - (p.at - h)) < 0.001 && c.x0 <= o.a && c.x0 + c.w >= o.b);
  const inside = wc ? -into : into;
  const latch = hinge === 'high' ? o.a - 0.17 : Math.min(o.b + 0.17, p.to - PT - 0.07);
  plate(p.floor, p.axis, p.at + inside * h, inside, latch);
  if (!p.floor && p.axis === 'y') plate(0, p.axis, p.at - h, -1, latch); // Production
}
{
  const d = mill.street_door;
  box('f0', 'sill', W, W + T, d.a, d.b, -0.12, 0);
  for (const u of [d.a, d.b - 0.045]) box('f0', 'green', W, W + 0.1, u, u + 0.045, 0, d.z1);
  box('f0', 'green', W, W + 0.1, d.a + 0.045, d.b - 0.045, d.z1 - 0.05, d.z1);
  hinged('f0', 'street', 'y', W, -1, d.b - 0.045, -1, d.b - d.a - 0.09, 0, d.z1 - 0.05, 23);
  plate(0, 'x', d.a, 1, W - 0.17); // on the return at the latch
}
for (const floor of [1, 2]) plate(floor, 'y', 0, 1, 7.15);

function socketClear(c, axis, at, u) {
  const [x, y] = axis === 'x' ? [u, at] : [at, u];
  const h = stairHoles[c.floor];
  const isStair = h && x >= h.x0 - 0.1 && x <= h.x1 + 0.1 && y >= h.y0 - 0.1 && y <= h.y1 + 0.1;
  if (isStair || mill.stair.some(s => s.floor === c.floor && x >= Math.min(s.x0, s.x1) - 0.1 &&
    x <= Math.max(s.x0, s.x1) + 0.1 && y >= s.y0 - 0.1 && y <= s.y1 + 0.1)) return false;
  return !c.items.some(it => {
    if (it.z0 > 0.4 || it.z0 + it.h < 0.29) return false;
    const across = ['w', 'e'].includes(it.faces);
    return Math.abs(x - it.x) < (across ? it.d : it.w) / 2 + 0.12 &&
      Math.abs(y - it.y) < (across ? it.w : it.d) / 2 + 0.12;
  });
}
// skirting round every room and landing, stopped at the doors; two double sockets low on the walls of each room
for (const c of cells) {
  const z = c.floor * ST, L = `f${c.floor}`, sk = 0.18, x1 = c.x0 + c.w, y1 = c.y0 + c.d;
  const sides = [['x', c.y0, c.x0, x1, 1], ['x', y1, c.x0, x1, -1], ['y', c.x0, c.y0, y1, 1], ['y', x1, c.y0, y1, -1]];
  // Try both long sides first, falling back to a short wall if a run is fully fitted.
  const preferred = c.w >= c.d ? 'x' : 'y';
  sides.sort((a, b) => Number(b[0] === preferred) - Number(a[0] === preferred));
  let sockets = 0;
  for (const [axis, at, u0, u1, n] of sides) {
    const outside = at === 0 || Math.abs(at - (axis === 'x' ? D : W)) < 0.001;
    const walls = outside ? [{ from: u0, to: u1, openings: axis === 'y' && at === W && !c.floor ? [mill.street_door] : [] }]
      : mill.partitions.filter(p => p.floor === c.floor && p.axis === axis && Math.abs(p.at + n * PT / 2 - at) < 0.001);
    for (const p of walls) {
      const a = Math.max(p.from, u0), b = Math.min(p.to, u1);
      if (a >= b) continue;
      const gaps = p.openings.filter(o => !o.z0 && o.b > a && o.a < b)
        .map(o => ({ a: o.a - 0.07, b: o.b + 0.07, z0: z, z1: z + sk }));
      wall(L, 'skirting', axis, Math.min(at, at + n * 0.022), Math.max(at, at + n * 0.022), a, b, z, z + sk, gaps);
    }
    if (c.kind !== 'room' || c.id.startsWith('wc-') || sockets === 2) continue;
    for (let step = 0.6; step < u1 - u0 - 0.15; step += 0.2) {
      const u = n > 0 ? u0 + step : u1 - step;
      const solid = walls.some(p => u > p.from + 0.1 && u < p.to - 0.1 &&
        !p.openings.some(o => o.z0 < 0.4 && u > o.a - 0.16 && u < o.b + 0.16));
      if (!solid || !socketClear(c, axis, at, u)) continue;
      const face = c.id === 'management-landing' && axis === 'x' && at === D ? at - 0.02 : at;
      plate(c.floor, axis, face, n, u, 0.343, 0.073);
      sockets++;
      break;
    }
  }
}
// pendant lights: an opal shade on a flex from a ceiling rose; two in a long room (the Art set has two)
const pendants = [];
for (const r of mill.rooms) {
  const z = r.floor * ST + B.ceiling, L = `f${r.floor}`, long = Math.max(r.w, r.d) > 5.5;
  const pts = long ? (r.w > r.d ? [[r.x0 + r.w * 0.28, r.y0 + r.d / 2], [r.x0 + r.w * 0.72, r.y0 + r.d / 2]] : [[r.x0 + r.w / 2, r.y0 + r.d * 0.28], [r.x0 + r.w / 2, r.y0 + r.d * 0.72]]) : [[r.x0 + r.w / 2, r.y0 + r.d / 2]];
  if (r.id.endsWith('-landing')) pts[1][0] = 5.65;
  if (r.id === 'founder-s-office') pts[0][0] = 2;
  if (r.id === 'assets-landing') pts[0][1] = 5.55;
  if (r.id.startsWith('wc-')) {   // a toilet has a flush opal ceiling light (office-washroom-1980s)
    const x = r.x0 + r.w * 0.62, y = r.y0 + r.d * 0.85, g = new THREE.CylinderGeometry(0.14, 0.15, 0.08, 20);   // over the door end
    g.translate(x, z - 0.04, -y); add(L, 'opal', g);
    pendants.push({ floor: r.floor, room: r, x, y, z: z - 0.2 }); continue;
  }
  for (const [x, y] of pts) {
    const drop = 0.75, g = new THREE.CylinderGeometry(0.004, 0.004, drop, 6); g.translate(x, z - drop / 2, -y); add(L, 'iron', g);
    const rose = new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16); rose.translate(x, z - 0.01, -y); add(L, 'frame', rose);
    const shade = new THREE.SphereGeometry(0.15, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62); shade.translate(x, z - drop - 0.05, -y); add(L, 'opal', shade);
    pendants.push({ floor: r.floor, room: r, x, y, z: z - drop - 0.12 });
  }
}
// the stair's guarding: a handrail each side of every flight, and balustrades round the floor openings
function guard(L, z, x0, y0, x1, y1) {   // a straight run of balusters and a rail, 0.9 m
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / 0.12));
  for (let k = 0; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n; box(L, k % (n) === 0 ? 'timber' : 'baluster', x - (k % n ? 0.012 : 0.045), x + (k % n ? 0.012 : 0.045), y - (k % n ? 0.012 : 0.045), y + (k % n ? 0.012 : 0.045), z, z + (k % n ? 0.9 : 1.05)); }
  box(L, 'timber', Math.min(x0, x1) - 0.03, Math.max(x0, x1) + 0.03, Math.min(y0, y1) - 0.03, Math.max(y0, y1) + 0.03, z + 0.88, z + 0.94);
}
for (let f = 1; f < B.floors; f++) {
  const h = stairHoles[f], z = f * ST, L = `f${f}`, s = mill.stair.find((q) => q.floor === f - 1), arrive = s.x1;
  guard(L, z, h.x0, h.y0, h.x1, h.y0); guard(L, z, h.x0, h.y1, h.x1, h.y1);
  const closed = Math.abs(arrive - h.x0) < 0.01 ? h.x1 : h.x0; guard(L, z, closed, h.y0, closed, h.y1);
  // the hole's edges trimmed with a nosing board
  box(L, 'timber', h.x0, h.x1, h.y0 - 0.03, h.y0 + 0.006, z - 0.3, z + 0.02); box(L, 'timber', h.x0, h.x1, h.y1 - 0.006, h.y1 + 0.03, z - 0.3, z + 0.02);   // proud of the slab's edge: flush, the two flickered
}
// the light well: a brick shaft from the second floor up through the roof, under a glazed lantern
{
  const x0 = LW.x0, x1 = LW.x0 + LW.w, y0 = LW.y0, y1 = LW.y0 + LW.d, zc = 2 * ST + B.ceiling;
  box('roof', 'plaster', x0 - 0.05, x0, y0 - 0.05, y1 + 0.05, zc, TOP + 2.62);
  box('roof', 'plaster', x0, x1, y0 - 0.05, y0, zc, TOP + 3.02);
  box('roof', 'plaster', x0, x1, y1, y1 + 0.05, zc, TOP + 2.62);
}

// ---------------------------------------------------------------- outside: courtyard, alley, garden, streets, neighbours
{
  const O = mill.outside, c = O.courtyard, a = O.alley, g = O.garden;
  box('out', 'cobbles', c.x0, c.x1, c.y0, c.y1, -0.15, 0);
  box('out', 'setts', a.x0, a.x1, a.y0, a.y1, -0.15, 0);
  box('out', 'tarmac', -T - 6, -T, -22, D + T, -0.16, -0.01);          // the side street
  box('out', 'tarmac', -T - 6, c.x1, -22, g.y0, -0.16, -0.01);          // Pollard Street
  box('out', 'grass', -90, 90, -90, 90, -0.3, -0.17);                  // the ground all round, so nothing ends in the sky
  box('out', 'flags', -T - 1.8, -T - 0.35, -22, D + T + 3, -0.16, 0.0); box('out', 'flags', -T - 6, c.x1, g.y0 - T - 1.8, g.y0 - T, -0.16, 0.0);   // pavements
  box('out', 'kerb', -T - 1.85, -T - 1.75, -22, D + T + 3, -0.16, 0.02); box('out', 'kerb', -T - 6, c.x1, g.y0 - T - 1.85, g.y0 - T - 1.75, -0.16, 0.02);
  box('out', 'flags', g.path[0], g.path[1], g.path[2], g.path[3], -0.1, 0.05);
  box('out', 'soil', g.x0, g.x1, g.y0, g.path[2], -0.1, 0.02);
  // the lawn: eight equal mown stripes running west-east (build_garden.py NSTRIPE), in a flush blue-brick edging
  const [lx0, lx1, ly0, ly1] = g.lawn, sw = (ly1 - ly0) / 8;
  const [sx0, sx1, sy0, sy1, sh] = g.shed;
  for (let k = 0; k < 8; k++) {
    const bottom = ly0 + k * sw, top = bottom + sw, grass = k % 2 ? 'lawn2' : 'lawn';
    box('out', grass, lx0, sx0, bottom, top, -0.1, 0.03);
    box('out', grass, sx0, lx1, Math.max(bottom, sy1), top, -0.1, 0.03);
  }
  box('out', 'coping', lx0 - 0.1, sx0, ly0 - 0.1, ly0, -0.1, 0.03); box('out', 'coping', lx0 - 0.1, lx1 + 0.1, ly1, ly1 + 0.1, -0.1, 0.03);
  box('out', 'coping', lx0 - 0.1, lx0, ly0, ly1, -0.1, 0.03); box('out', 'coping', lx1, lx1 + 0.1, sy1, ly1, -0.1, 0.03);
  box('out', 'plants', lx1 + 0.12, g.x1 - 0.05, -7.5, -2.6, 0.02, 0.32);   // the east border
  // the raised beds along the south wall and the brick sitting wall in front, stone-capped (L3, L4)
  box('out', 'soil', 0.2, 10.8, g.y0, -8.45, 0, 0.45); box('out', 'flowers', 0.2, 10.8, g.y0, -8.5, 0.45, 0.7);
  box('out', 'soot', 0.2, 10.8, -8.6, -8.3, 0, 0.45); box('out', 'sill', 0.17, 10.83, -8.63, -8.27, 0.45, 0.5);
  box('out', 'soot', -0.1, 0.2, g.y0, -8.3, 0, 0.5); box('out', 'soot', 10.8, 11.1, g.y0, -8.3, 0, 0.5);
  box('out', 'dock', 10.4, 11.0, -8.25, -7.75, 0, 0.15);   // the mower's dock (L6)
  // the garden-party lights (L7): coloured bulbs on a sagging cable, mill corner to the south-west post to the shed
  for (const [px, py, h] of [[-0.2, -9.2, 2.8], [11.3, -9.2, 2.5]]) { const c = new THREE.CylinderGeometry(0.04, 0.04, h, 8); c.translate(px, h / 2, -py); add('out', 'iron', c); }
  let nb = 0;
  for (const [[ax, ay, az], [bx, by, bz]] of [[[-0.2, -0.6, 2.8], [-0.2, -9.2, 2.8]], [[-0.2, -9.2, 2.8], [11.3, -9.2, 2.5]]]) {
    const n = Math.floor(Math.hypot(bx - ax, by - ay) / 0.6), pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(ax + (bx - ax) * t, az + (bz - az) * t - 0.25 * 4 * t * (1 - t), -(ay + (by - ay) * t))); }
    add('out', 'iron', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 3, 0.006, 4));
    for (const q of pts) { const b = new THREE.SphereGeometry(0.045, 10, 8); b.translate(q.x, q.y - 0.07, q.z); add('out', `bulb${nb++ % 5}`, b); }
  }
  box('out', 'plants', g.x0 + 0.05, g.lawn[0] - 0.12, -8.0, -1.75, 0.02, 0.32);
  box('out', 'plants', 0.2, 10.8, -9.3, -8.3, 0.02, 0.4);
  const wt = 0.35;
  box('out', 'soot', g.x0 - wt, g.x0, g.y0, g.y1, 0, g.walls.w);   // the west dwarf wall and its railings
  for (let y = g.y0 + 0.06; y < g.y1; y += 0.14) box('out', 'iron', g.x0 - wt / 2 - 0.01, g.x0 - wt / 2 + 0.01, y, y + 0.02, g.walls.w, g.walls.w + 0.9);
  box('out', 'iron', g.x0 - wt / 2 - 0.02, g.x0 - wt / 2 + 0.02, g.y0, g.y1, g.walls.w + 0.86, g.walls.w + 0.9);
  box('out', 'soot', g.x0 - wt, g.x1, g.y0 - wt, g.y0, 0, g.walls.s);
  wall('out', 'soot', 'y', g.x1, g.x1 + wt, g.y0 - wt, g.y1, 0, g.walls.e, [{ a: g.door.y0, b: g.door.y1, z0: 0, z1: 2.0 }]);
  hinged('out', 'gate', 'y', g.x1 + wt, 1, g.door.y0, 1, g.door.y1 - g.door.y0, 0.05, 2, 65);
  // North-facing shed entrance, clear of the raised beds and the east border.
  box('out', 'boards', sx0, sx1, sy0, sy1, 0.02, 0.06);
  for (const x of [sx0, sx1 - 0.065]) box('out', 'shed', x, x + 0.065, sy0, sy1, 0.06, sh);
  box('out', 'shed', sx0 + 0.065, sx1 - 0.065, sy0, sy0 + 0.065, 0.06, sh);
  wall('out', 'shed', 'x', sy1 - 0.065, sy1, sx0 + 0.065, sx1 - 0.065, 0.06, sh,
    [{ a: 12.05, b: 12.85, z0: 0.06, z1: 1.91 }]);
  hinged('out', 'gate', 'x', sy1, 1, 12.05, 1, 0.8, 0.06, 1.91, 78);
  box('out', 'felt', sx0 - 0.1, sx1 + 0.1, sy0 - 0.1, sy1 + 0.1, sh, sh + 0.06);
  // neighbours, plain: the terrace across the side street, the building across the alley, the courtyard's east range
  box('out', 'soot', -T - 14, -T - 6, -0.5, 30, 0, 7.5); box('out', 'slate', -T - 14.3, -T - 5.7, -0.8, 30.3, 7.5, 7.7);
  box('out', 'soot', -T - 4, c.x1, a.y1, a.y1 + 7, 0, 7.0); box('out', 'slate', -T - 4.2, c.x1 + 0.2, a.y1 - 0.2, a.y1 + 7.2, 7.0, 7.2);
  box('out', 'soot', c.x1, c.x1 + 4, c.y0, c.y1, 0, 3.6); box('out', 'felt', c.x1 - 0.1, c.x1 + 4.1, c.y0 - 0.1, c.y1 + 0.1, 3.6, 3.7);
  box('out', 'soot', W + T, c.x1, c.y0 - 0.35, c.y0, 0, 2.0);
  // the company sign over the street door and a stone step (the courtyard paintings); a cast-iron lamp post
  { const e = W + T, d = mill.street_door; box('out', 'coping', e, e + 0.03, d.a - 0.45, d.b + 0.45, 2.42, 2.98);
    const sg = new THREE.PlaneGeometry(d.b - d.a + 0.8, 0.5); sg.rotateY(Math.PI / 2); sg.translate(e + 0.032, 2.7, -(d.a + d.b) / 2); add('out', 'sign', sg); box('out', 'sill', e, e + 0.4, d.a - 0.1, d.b + 0.1, -0.02, 0.06);
    const lp = new THREE.CylinderGeometry(0.06, 0.1, 4.6, 10); lp.translate(e + 3.2, 2.3, -(d.a - 2.5)); add('out', 'iron', lp);   // a slim cast-iron column
    const bs = new THREE.CylinderGeometry(0.16, 0.2, 0.5, 10); bs.translate(e + 3.2, 0.25, -(d.a - 2.5)); add('out', 'iron', bs);
    box('out', 'iron', e + 2.55, e + 3.22, d.a - 2.53, d.a - 2.47, 4.4, 4.46);   // the bracket arm over the courtyard
    box('out', 'iron', e + 2.45, e + 2.75, d.a - 2.65, d.a - 2.35, 4.32, 4.36); box('out', 'lantern', e + 2.48, e + 2.72, d.a - 2.62, d.a - 2.38, 3.95, 4.32); }
  // the wider town: terraces and mills beyond, their rooflines at different heights
  for (const [x0, x1, y0, y1, h] of [[-58, -34, -40, 25, 8], [-20, 40, -50, -30, 11], [32, 44, -14, 30, 13], [-30, 40, 22, 34, 15], [44, 60, -40, 40, 10]]) {
    box('out', 'brick2', x0, x1, y0, y1, 0, h); box('out', 'slate', x0 - 0.3, x1 + 0.3, y0 - 0.3, y1 + 0.3, h, h + 0.25);
  }
}

// ---------------------------------------------------------------- the rooms' contents
const picks = [];   // { box: Box3, name, room, floor }
for (const r of mill.rooms) {
  const isDesk = it => ['desk', 'desk-pedestal', 'trestle', 'plan-chest'].includes(it.mesh);
  const occupied = [];
  for (const it of [...r.items].sort((a, b) => Number(isDesk(a)) - Number(isDesk(b)))) {
    const z = r.floor * ST + it.z0, top = z + it.h;
    const parts = buildItem(it, r.floor * ST, isDesk(it) ? occupied.filter(b => b.min.y < top + 0.17 && b.max.y > top) : []);
    const bounds = new THREE.Box3();
    for (const { key, geo } of parts) {
      geo.computeBoundingBox();
      bounds.union(geo.boundingBox);
      add(`f${r.floor}`, key, geo);
    }
    occupied.push(bounds);
    picks.push({ box: bounds, name: it.name, room: r.name, floor: r.floor });
  }
}

// ---------------------------------------------------------------- merge
const groups = {};
for (const [layer, byMat] of layers) {
  const grp = new THREE.Group(); grp.name = layer; scene.add(grp); groups[layer] = grp;
  for (const [key, geos] of byMat) {
    const merged = mergeGeometries(geos, false);
    const mesh = new THREE.Mesh(merged, mat(key));
    mesh.castShadow = key !== 'glass'; mesh.receiveShadow = true; mesh.name = `${layer}:${key}`;
    grp.add(mesh);
  }
}

// ---------------------------------------------------------------- light: day, golden hour, dusk, night
const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x5a4a3a, 0.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
sun.target.position.set(W / 2, 3, -D / 2);
const lamps = pendants.map(pd => {
  const light = new THREE.PointLight(0xffd6a0, 0, 0, 2);
  light.position.set(pd.x, pd.z, -pd.y);
  scene.add(light);
  return { light, count: pendants.filter(q => q.room === pd.room).length };
});
function setLampOutput(output) {
  for (const { light, count } of lamps) light.intensity = output / count;
}
const LIGHTS = {
  dawn: { sky: 0xd9c2b0, sun: [0xffc79a, 2.4], el: 10, az: 80, hemi: 0.4, env: 0.3, lamps: 0, glow: 0 },
  day: { sky: 0x9cc3e6, sun: [0xfff3df, 3.2], el: 52, az: 200, hemi: 0.7, env: 0.5, lamps: 0, glow: 0 },
  golden: { sky: 0xe9b27a, sun: [0xffb066, 2.6], el: 9, az: 262, hemi: 0.35, env: 0.3, lamps: 6, glow: 0.2 },
  dusk: { sky: 0x2b3554, sun: [0xff8a55, 0.6], el: 2, az: 280, hemi: 0.15, env: 0.12, lamps: 22, glow: 0.8 },
  night: { sky: 0x0b0f1c, sun: [0x8fa6d6, 0.25], el: 35, az: 160, hemi: 0.05, env: 0.05, lamps: 26, glow: 1 },
};
function setLight(k) {
  const L = LIGHTS[k];
  scene.background = new THREE.Color(L.sky); scene.fog = new THREE.Fog(L.sky, 60, 220);
  const el = THREE.MathUtils.degToRad(L.el), az = THREE.MathUtils.degToRad(L.az), r = 60;   // az: compass bearing the sun is in
  sun.position.set(W / 2 + r * Math.cos(el) * Math.sin(az), r * Math.sin(el), -D / 2 - r * Math.cos(el) * Math.cos(az));
  sun.color.set(L.sun[0]); sun.intensity = L.sun[1]; hemi.intensity = L.hemi; scene.environmentIntensity = L.env;
  setLampOutput(L.lamps);
  mat('opal').emissiveIntensity = mat('lampshade').emissiveIntensity = L.lamps > 0 ? 2.5 : 0; mat('lantern').emissiveIntensity = L.glow * 3;
  for (let i = 0; i < 5; i++) mat(`bulb${i}`).emissiveIntensity = L.glow * 4;
  const g = mat('glass'); g.emissive = new THREE.Color(0xffb35c); g.emissiveIntensity = L.glow; g.opacity = 0.22 + 0.35 * L.glow;
  for (const b of document.querySelectorAll('#lights button')) b.setAttribute('aria-pressed', b.dataset.k === k);
}

// ---------------------------------------------------------------- show: whole mill, or up to one floor (the floors above lifted off)
const SHOW = [['all', 'Whole mill'], ['2', 'Second'], ['1', 'First'], ['0', 'Ground']];
let shown = 'all';
function show(k) {
  shown = k; const top = k === 'all' ? 9 : +k;
  for (const [name, g] of Object.entries(groups)) {
    if (name === 'out') continue;
    if (name.startsWith('beams')) { g.visible = +name.slice(5) < top; continue; }
    g.visible = name === 'roof' ? top > 2 : +name.slice(1) <= top;
  }
  for (const b of document.querySelectorAll('#floors button')) b.setAttribute('aria-pressed', b.dataset.k === k);
  document.getElementById('tip').hidden = true;
}
for (const [k, label] of SHOW) { const b = document.createElement('button'); b.textContent = label; b.dataset.k = k; b.onclick = () => show(k); $('floors').append(b); }
for (const k of Object.keys(LIGHTS)) { const b = document.createElement('button'); b.textContent = { dawn: 'Dawn', day: 'Day', golden: 'Golden hour', dusk: 'Dusk', night: 'Night' }[k]; b.dataset.k = k; b.onclick = () => setLight(k); $('lights').append(b); }

// ---------------------------------------------------------------- camera moves
let flight = null;
function go(pos, target, ms = 900) {
  document.getElementById('tip').hidden = true;
  flight = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target, start: performance.now(), ms };
}
const centre = new THREE.Vector3(W / 2, 4, -D / 2);
const HOME = new THREE.Vector3(-13, 14, 25);   // from the south-west, across the garden
function outside() { show('all'); go(HOME.clone(), centre); }
$('outside').onclick = outside;
$('plan').onclick = () => { if (shown === 'all') show('0'); const f = +shown; go(new THREE.Vector3(W / 2, f * ST + 26, -D / 2 + 0.01), new THREE.Vector3(W / 2, f * ST, -D / 2)); };
const FLOOR_NAMES = ['Ground floor', 'First floor', 'Second floor'];
for (let f = 0; f < 3; f++) {
  const h = document.createElement('h2'); h.textContent = FLOOR_NAMES[f]; h.style.margin = '8px 0 4px'; $('rooms').append(h);
  for (const r of mill.rooms.filter((r) => r.floor === f)) {
    const b = document.createElement('button'); b.className = 'room'; b.textContent = r.name;
    b.onclick = () => {
      show(String(f));
      const c = new THREE.Vector3(r.x0 + r.w / 2, f * ST + 1.0, -(r.y0 + r.d / 2));
      go(c.clone().add(new THREE.Vector3(-r.w * 0.35, Math.max(r.w, r.d) * 1.15 + 2.5, r.d * 0.9 + 2)), c);
    };
    $('rooms').append(b);
  }
}

// ---------------------------------------------------------------- walk: WASD at eye height on the floor that is shown
const walker = new PointerLockControls(camera, document.body);
const keys = new Set();
$('walk').onclick = () => {
  const f = shown === 'all' ? 0 : +shown;
  if (shown === 'all') show('0');
  camera.position.set(4.0, f * ST + 1.6, -4.5); camera.lookAt(4.0, f * ST + 1.6, -9);
  walker.lock();
};
walker.addEventListener('lock', () => { controls.enabled = false; status.textContent = 'Walking: WASD to move, mouse to look, Esc to stop'; status.hidden = false; });
walker.addEventListener('unlock', () => {
  controls.enabled = true; status.hidden = true;
  const d = new THREE.Vector3(); camera.getWorldDirection(d); controls.target.copy(camera.position).addScaledVector(d, 2);
});
addEventListener('keydown', (e) => keys.add(e.code)); addEventListener('keyup', (e) => keys.delete(e.code));

// ---------------------------------------------------------------- hover names
const tip = $('tip'), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
canvas.addEventListener('pointermove', (e) => {
  if (walker.isLocked) return;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const top = shown === 'all' ? -1 : +shown; let best = null, bd = Infinity;
  for (const p of picks) {
    if (p.floor !== top) continue;   // only the floor that is shown (the floors below are under it)
    if (ray.ray.intersectBox(p.box, hit)) { const d = hit.distanceTo(ray.ray.origin); if (d < bd) { bd = d; best = p; } }
  }
  if (best) { tip.hidden = false; tip.textContent = `${best.name} · ${best.room}`; tip.style.left = `${e.clientX + 14}px`; tip.style.top = `${e.clientY + 14}px`; }
  else tip.hidden = true;
});

// ---------------------------------------------------------------- loop
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const timer = new THREE.Timer(), fwd = new THREE.Vector3(), side = new THREE.Vector3();
renderer.setAnimationLoop(() => {
  timer.update(); const dt = Math.min(timer.getDelta(), 0.05);
  if (flight) {
    const t = Math.min(1, (performance.now() - flight.start) / flight.ms), e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    camera.position.lerpVectors(flight.p0, flight.p1, e); controls.target.lerpVectors(flight.t0, flight.t1, e);
    if (t >= 1) flight = null;
  }
  if (walker.isLocked) {
    camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); side.crossVectors(fwd, camera.up);
    const v = 2.2 * dt;
    if (keys.has('KeyW')) camera.position.addScaledVector(fwd, v); if (keys.has('KeyS')) camera.position.addScaledVector(fwd, -v);
    if (keys.has('KeyD')) camera.position.addScaledVector(side, v); if (keys.has('KeyA')) camera.position.addScaledVector(side, -v);
  } else controls.update();
  renderer.render(scene, camera);
});

// start: outside, in the golden hour, from the courtyard side
setLight('day'); show('all');
camera.position.copy(HOME); controls.target.copy(centre);
status.hidden = true;
const n = renderer.info;
// a fixed view for stills: { show, light, pos: plan [x, y, z], at: plan [x, y, z], fov, lamps, exposure }
function frame(v) {
  flight = null; show(v.show ?? 'all'); setLight(v.light ?? 'day');
  if (v.lamps != null) { setLampOutput(v.lamps); mat('opal').emissiveIntensity = v.lamps > 0 ? 2.5 : 0; }
  renderer.toneMappingExposure = v.exposure ?? 1;
  if (v.env != null) scene.environmentIntensity = v.env;
  camera.fov = v.fov ?? 45; camera.updateProjectionMatrix();
  camera.position.set(v.pos[0], v.pos[2], -v.pos[1]); controls.target.set(v.at[0], v.at[2], -v.at[1]); controls.update();
}
window.mill = { scene, renderer, show, setLight, go, camera, controls, frame, info: () => ({ calls: n.render.calls, triangles: n.render.triangles, geometries: n.memory.geometries }) };
