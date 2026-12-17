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
const MATERIALS = {
  brick: () => tex(TEX.brick), boards: () => tex(TEX.boards), slate: () => tex(TEX.slate), cobbles: () => tex(TEX.cobbles),
  setts: () => tex(TEX.setts), lawn: () => tex(TEX.lawn), flags: () => tex(TEX.flags), tarmac: () => tex(TEX.tarmac),
  plaster: () => new THREE.MeshStandardMaterial({ color: 0xd8d0bf, roughness: 0.95 }),
  timber: () => new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.8 }),
  frame: () => new THREE.MeshStandardMaterial({ color: 0xe6e3da, roughness: 0.5 }),
  sill: () => new THREE.MeshStandardMaterial({ color: 0x9c968a, roughness: 0.8 }),
  glass: () => new THREE.MeshStandardMaterial({ color: 0x9fb8c4, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }),
  green: () => new THREE.MeshStandardMaterial({ color: 0x14432a, roughness: 0.5 }),
  coping: () => new THREE.MeshStandardMaterial({ color: 0x23232a, roughness: 0.6 }),
  iron: () => new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.5, metalness: 0.6 }),
  soil: () => new THREE.MeshStandardMaterial({ color: 0x2a1d12, roughness: 1 }),
  plants: () => new THREE.MeshStandardMaterial({ color: 0x2f5a1e, roughness: 0.9 }),
  shed: () => new THREE.MeshStandardMaterial({ color: 0x5b4a33, roughness: 0.85 }),
  felt: () => new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.95 }),
  dado: () => new THREE.MeshStandardMaterial({ color: 0x2f4a33, roughness: 0.6 }),
  screen: () => new THREE.MeshStandardMaterial({ color: 0x0b1410, roughness: 0.15, emissive: 0x1d3a2c, emissiveIntensity: 0.6 }),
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
const stairHoles = [   // the flight below each upper floor
  null,
  { x0: 0.9, x1: 4.2, y0: 8.1, y1: 9.0 },
  { x0: 0.9, x1: 4.2, y0: 6.6, y1: 7.5 },
];
const LW = mill.light_well;
for (let f = 0; f < B.floors; f++) {
  const z = f * ST, L = `f${f}`;
  // floor and the ceiling of the storey below
  const holes = stairHoles[f] ? [stairHoles[f]] : [];
  if (f === 0) slab(L, 'boards', 0, W, 0, D, -0.15, 0);
  else { slab(L, 'boards', 0, W, 0, D, z - 0.02, z, holes); slab(L, 'plaster', 0, W, 0, D, z - (ST - B.ceiling), z - 0.02, holes); }
  // exterior walls of this storey, with its windows (and the street door)
  const z1 = f === B.floors - 1 ? TOP : z + ST;
  const ops = (face) => mill.windows.filter((w) => w.face === face && w.floor === f).map((w) => ({ a: w.a, b: w.b, z0: z + w.z0, z1: z + w.z1 }))
    .concat(mill.street_door.face === face && mill.street_door.floor === f ? [{ a: mill.street_door.a, b: mill.street_door.b, z0: z, z1: z + mill.street_door.z1 }] : []);
  wall(L, 'brick', 'x', -T, 0, -T, W + T, z, z1, ops('s'));
  wall(L, 'brick', 'x', D, D + T, -T, W + T, z, z1, ops('n'));
  wall(L, 'brick', 'y', -T, 0, 0, D, z, z1, ops('w'));
  wall(L, 'brick', 'y', W, W + T, 0, D, z, z1, ops('e'));
  for (const face of ['s', 'n', 'w', 'e']) for (const o of ops(face)) windowFrame(L, face, o, o.z1 - o.z0 < 2.3 && o.z0 === z);
  // ceiling timbers: beams across the building, under the slab above
  const zc = z + B.ceiling;
  for (let x = 1.6; x < W; x += 2.2) box(`beams${f}`, 'timber', x - 0.1, x + 0.1, 0, D, zc - 0.28, zc);   // lifted off with the floor above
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
  const open = s.floor === 0 ? s.y0 : s.y1;   // a balustrade along the open side
  for (let i = 0; i <= s.treads; i += 3) {
    const x = s.x0 + run * i; box(L, 'timber', x - 0.03, x + 0.03, open - 0.03, open + 0.03, z + rise * i, z + rise * i + 0.95);
  }
  {   // one sloped handrail along the open side, 0.95 m above the nosings
    const len = Math.hypot(s.x1 - s.x0, ST), g = new THREE.BoxGeometry(len, 0.06, 0.06);
    g.rotateZ(Math.atan2(ST, s.x1 - s.x0)); g.translate((s.x0 + s.x1) / 2, z + ST / 2 + 0.95, -open);
    add(L, 'timber', g);
  }
}

// windows: frame, glazing bars, glass and a stone sill on the outside
function windowFrame(L, face, o, isDoor) {
  const ext = { s: [-T, -T + 0.1], n: [D + T - 0.1, D + T], w: [-T, -T + 0.1], e: [W + T - 0.1, W + T] }[face];
  const along = face === 's' || face === 'n';
  const b = (a0, a1, t0, t1, z0, z1, key) => along ? box(L, key, a0, a1, t0, t1, z0, z1) : box(L, key, t0, t1, a0, a1, z0, z1);
  const [t0, t1] = ext, mid = (t0 + t1) / 2;
  if (isDoor) {   // the green street door, glazed at the top
    b(o.a, o.b, mid - 0.03, mid + 0.03, o.z0, o.z0 + 1.4, 'green');
    b(o.a, o.b, mid - 0.01, mid + 0.01, o.z0 + 1.4, o.z1 - 0.05, 'glass');
    b(o.a, o.b, mid - 0.04, mid + 0.04, o.z1 - 0.05, o.z1, 'green');
    return;
  }
  b(o.a, o.b, mid - 0.01, mid + 0.01, o.z0, o.z1, 'glass');
  b(o.a, o.a + 0.06, t0, t1, o.z0, o.z1, 'frame'); b(o.b - 0.06, o.b, t0, t1, o.z0, o.z1, 'frame');
  b(o.a, o.b, t0, t1, o.z0, o.z0 + 0.06, 'frame'); b(o.a, o.b, t0, t1, o.z1 - 0.06, o.z1, 'frame');
  b(o.a, o.b, t0, t1, (o.z0 + o.z1) / 2 - 0.04, (o.z0 + o.z1) / 2 + 0.04, 'frame');   // the meeting rail of the sash
  const nV = Math.max(1, Math.round((o.b - o.a) / 0.45)) , nH = Math.max(2, Math.round((o.z1 - o.z0) / 0.4));
  for (let k = 1; k < nV; k++) { const x = o.a + ((o.b - o.a) * k) / nV; b(x - 0.015, x + 0.015, mid - 0.02, mid + 0.02, o.z0, o.z1, 'frame'); }
  for (let k = 1; k < nH; k++) { const z = o.z0 + ((o.z1 - o.z0) * k) / nH; b(o.a, o.b, mid - 0.02, mid + 0.02, z - 0.015, z + 0.015, 'frame'); }
  const out = { s: [-T - 0.06, -T + 0.02], n: [D + T - 0.02, D + T + 0.06], w: [-T - 0.06, -T + 0.02], e: [W + T - 0.02, W + T + 0.06] }[face];
  b(o.a - 0.08, o.b + 0.08, out[0], out[1], o.z0 - 0.1, o.z0, 'sill');
}

// the roof: Welsh slate in two pitches, the ridge west-east, brick gables, a chimney stack and the well's lantern
{
  const rise = B.roof_rise, y0 = -T - 0.3, y1 = D + T + 0.3, ym = (y0 + y1) / 2, run = ym - y0, len = Math.hypot(run, rise), ang = Math.atan2(rise, run);
  for (const side of [1, -1]) {
    const g = new THREE.BoxGeometry(W + 2 * T + 0.4, 0.08, len); worldUV(g, W + 2 * T + 0.4, 0.08, len);
    g.rotateX(side * ang); g.translate(W / 2, TOP + rise / 2 + 0.04, -(side > 0 ? (y0 + ym) / 2 : (ym + y1) / 2));
    add('roof', 'slate', g);
  }
  for (const x of [-T, W]) {
    const sh = new THREE.Shape([new THREE.Vector2(-T, 0), new THREE.Vector2(D + T, 0), new THREE.Vector2(ym, rise)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(x, TOP, 0);   // shape x -> -z (plan y), extrusion -> +x
    add('roof', 'brick', g);
  }
  box('roof', 'brick', 11.6, 12.4, 2.0, 2.8, TOP + 1.2, TOP + rise + 1.2);   // the chimney stack
  box('roof', 'coping', 11.55, 12.45, 1.95, 2.85, TOP + rise + 1.2, TOP + rise + 1.3);
  box('roof', 'glass', LW.x0 + 0.6, LW.x0 + LW.w - 0.6, LW.y0, LW.y0 + LW.d, TOP + rise - 0.3, TOP + rise + 0.5);
  box('roof', 'frame', LW.x0 + 0.55, LW.x0 + LW.w - 0.55, LW.y0 - 0.05, LW.y0 + LW.d + 0.05, TOP + rise + 0.5, TOP + rise + 0.58);
}

// ---------------------------------------------------------------- outside: courtyard, alley, garden, streets, neighbours
{
  const O = mill.outside, c = O.courtyard, a = O.alley, g = O.garden;
  box('out', 'cobbles', c.x0, c.x1, c.y0, c.y1, -0.15, 0);
  box('out', 'setts', a.x0, a.x1, a.y0, a.y1, -0.15, 0);
  box('out', 'tarmac', -T - 6, -T, -22, D + T, -0.16, -0.01);          // the side street
  box('out', 'tarmac', -T - 6, c.x1, -22, g.y0, -0.16, -0.01);          // Pollard Street
  box('out', 'lawn', -60, 60, -60, -22, -0.2, -0.05);                   // open ground towards the canal
  box('out', 'flags', g.path[0], g.path[1], g.path[2], g.path[3], -0.1, 0.05);
  box('out', 'soil', g.x0, g.x1, g.y0, g.path[2], -0.1, 0.02);
  box('out', 'lawn', g.lawn[0], g.lawn[1], g.lawn[2], g.lawn[3], -0.1, 0.03);
  box('out', 'plants', g.x0 + 0.05, g.lawn[0] - 0.12, -8.0, -1.75, 0.02, 0.32);
  box('out', 'plants', 0.2, 10.8, -9.3, -8.3, 0.02, 0.4);
  const wt = 0.35;
  box('out', 'brick', g.x0 - wt, g.x0, g.y0, g.y1, 0, g.walls.w);   // the west dwarf wall and its railings
  for (let y = g.y0 + 0.06; y < g.y1; y += 0.14) box('out', 'iron', g.x0 - wt / 2 - 0.01, g.x0 - wt / 2 + 0.01, y, y + 0.02, g.walls.w, g.walls.w + 0.9);
  box('out', 'iron', g.x0 - wt / 2 - 0.02, g.x0 - wt / 2 + 0.02, g.y0, g.y1, g.walls.w + 0.86, g.walls.w + 0.9);
  box('out', 'brick', g.x0 - wt, g.x1, g.y0 - wt, g.y0, 0, g.walls.s);
  wall('out', 'brick', 'y', g.x1, g.x1 + wt, g.y0 - wt, g.y1, 0, g.walls.e, [{ a: g.door.y0, b: g.door.y1, z0: 0, z1: 2.0 }]);
  box('out', 'green', g.x1 + 0.05, g.x1 + 0.1, g.door.y0, g.door.y1, 0, 2.0);
  const [sx0, sx1, sy0, sy1, sh] = g.shed;
  box('out', 'shed', sx0, sx1, sy0, sy1, 0, sh); box('out', 'felt', sx0 - 0.1, sx1 + 0.1, sy0 - 0.1, sy1 + 0.1, sh, sh + 0.06);
  // neighbours, plain: the terrace across the side street, the building across the alley, the courtyard's east range
  box('out', 'brick', -T - 14, -T - 6, -0.5, 30, 0, 7.5); box('out', 'slate', -T - 14.3, -T - 5.7, -0.8, 30.3, 7.5, 7.7);
  box('out', 'brick', -T - 4, c.x1, a.y1, a.y1 + 7, 0, 7.0); box('out', 'slate', -T - 4.2, c.x1 + 0.2, a.y1 - 0.2, a.y1 + 7.2, 7.0, 7.2);
  box('out', 'brick', c.x1, c.x1 + 4, c.y0, c.y1, 0, 3.6); box('out', 'felt', c.x1 - 0.1, c.x1 + 4.1, c.y0 - 0.1, c.y1 + 0.1, 3.6, 3.7);
  box('out', 'brick', W + T, c.x1, c.y0 - 0.35, c.y0, 0, 2.0);
}

// ---------------------------------------------------------------- the rooms' contents
const picks = [];   // { box: Box3, name, room, floor }
for (const r of mill.rooms) for (const it of r.items) {
  const parts = buildItem(it, r.floor * ST);
  for (const p of parts) add(`f${r.floor}`, p.key, p.geo);
  const z = r.floor * ST + (it.z0 || 0), half = Math.max(it.w, it.d) / 2;
  picks.push({ box: new THREE.Box3(new THREE.Vector3(it.x - half, z, -it.y - half), new THREE.Vector3(it.x + half, z + it.h, -it.y + half)), name: it.name, room: r.name, floor: r.floor });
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
const lamps = [];
for (const r of mill.rooms) {
  const l = new THREE.PointLight(0xffc98a, 0, 0, 2); l.position.set(r.x0 + r.w / 2, r.floor * ST + B.ceiling - 0.45, -(r.y0 + r.d / 2));
  scene.add(l); lamps.push(l);
}
const LIGHTS = {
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
  for (const l of lamps) l.intensity = L.lamps;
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
}
for (const [k, label] of SHOW) { const b = document.createElement('button'); b.textContent = label; b.dataset.k = k; b.onclick = () => show(k); $('floors').append(b); }
for (const k of Object.keys(LIGHTS)) { const b = document.createElement('button'); b.textContent = { day: 'Day', golden: 'Golden hour', dusk: 'Dusk', night: 'Night' }[k]; b.dataset.k = k; b.onclick = () => setLight(k); $('lights').append(b); }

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
    if (p.floor > top || (shown === 'all')) continue;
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
window.mill = { scene, renderer, show, setLight, go, camera, controls, info: () => ({ calls: n.render.calls, triangles: n.render.triangles, geometries: n.memory.geometries }) };
