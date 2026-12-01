import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* ---------------- i18n ---------------- */
const T = {
  en: {
    tagline: 'Drag to pour grout into the cracks. Every fix: Grout भर देंगे!', play: 'PLAY', daily: 'Daily reward', shop: 'Shop', back: 'Back',
    lang: 'हिन्दी', sound: 'Sound on', muted: 'Sound off', lv: 'Lv', speed: 'Speed', fix: 'Fix', of: 'of', next: 'Next', share: 'Share', home: 'Home',
    resume: 'Resume', paused: 'Paused', fixed: 'Fixed it!', before: 'Before', after: 'After', claimed: 'Claimed today', streak: 'streak', coins: 'coins',
    buy: 'Buy', use: 'Use', using: 'Using', owned: 'Owned', shopTitle: 'Nozzle shop', hintDrag: 'Drag along the glowing crack', speedUp: 'SPEED UP!',
    levelUp: 'LEVEL UP!', fills: 'Fills', best: 'Best', near: 'more fills to level up', golden: 'Golden crack x5!',
    modes: { tiles: 'Tiles', wall: 'Wall', bridge: 'Bridge', pool: 'Pool', road: 'Pothole', phone: 'Phone screen', heart: 'Broken heart', bath: 'Bathroom' },
    req: ['Sir, mere dil mein crack hai!', 'Bas ek minute ka kaam hai.', 'Aaj hi chahiye, sir!'],
    shareText: 'I fixed it with grout! Grout भर देंगे!', copied: 'Copied to clipboard',
  },
  hi: {
    tagline: 'दरार पर ग्राउट डालो। हर बार: ग्राउट भर देंगे!', play: 'खेलो', daily: 'रोज़ का इनाम', shop: 'दुकान', back: 'वापस',
    lang: 'English', sound: 'आवाज़ चालू', muted: 'आवाज़ बंद', lv: 'लेवल', speed: 'स्पीड', fix: 'मरम्मत', of: '/', next: 'आगे', share: 'शेयर', home: 'होम',
    resume: 'जारी रखो', paused: 'रुका हुआ', fixed: 'ठीक हो गया!', before: 'पहले', after: 'बाद में', claimed: 'आज ले लिया', streak: 'लगातार', coins: 'सिक्के',
    buy: 'खरीदो', use: 'लगाओ', using: 'चालू', owned: 'है', shopTitle: 'नोज़ल दुकान', hintDrag: 'चमकती दरार पर उंगली चलाओ', speedUp: 'स्पीड बढ़ी!',
    levelUp: 'लेवल अप!', fills: 'भराई', best: 'सबसे अच्छा', near: 'भराई और, फिर लेवल अप', golden: 'सुनहरी दरार x5!',
    modes: { tiles: 'टाइल्स', wall: 'दीवार', bridge: 'पुल', pool: 'पूल', road: 'गड्ढा', phone: 'फोन स्क्रीन', heart: 'टूटा दिल', bath: 'बाथरूम' },
    req: ['सर, मेरे दिल में क्रैक है!', 'बस एक मिनट का काम है।', 'आज ही चाहिए, सर!'],
    shareText: 'मैंने ग्राउट से ठीक कर दिया! ग्राउट भर देंगे!', copied: 'कॉपी हो गया',
  },
};
const $ = (id) => document.getElementById(id);

/* ---------------- save ---------------- */
const SAVE_KEY = 'grout-bhar-denge-v1';
const defaults = { coins: 0, level: 1, totalFills: 0, best: 0, trowel: 'classic', owned: ['classic'], daily: { last: '', streak: 0 }, lang: 'en', mute: false };
let save;
try { save = Object.assign({}, defaults, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { save = { ...defaults }; }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ } };
const tr = () => T[save.lang];

/* ---------------- renderer / scene ---------------- */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
const hemi = new THREE.HemisphereLight(0xdfeeff, 0x6b5a48, 0.85);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 2.6);
sun.position.set(-5, 11, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
scene.add(sun);
const fill = new THREE.DirectionalLight(0x9fc4ff, 0.5);
fill.position.set(6, 4, 8);
scene.add(fill);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // keep the board in frame on narrow portrait screens
  camera.fov = w / h < 0.8 ? 55 : 46;
  camera.updateProjectionMatrix();
  if (typeof applyFit === 'function') applyFit();
}
window.addEventListener('resize', resize);

/* ---------------- procedural textures ---------------- */
function noiseTexture(base, variance = 24, veins = 0, size = 256, repeat = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * variance;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgba(0,0,0,0.10)';
  for (let i = 0; i < veins; i++) {
    g.lineWidth = Math.random() * 1.5 + 0.3;
    g.beginPath();
    let x = Math.random() * size, y = Math.random() * size;
    g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (Math.random() - 0.5) * 70; y += (Math.random() - 0.5) * 70; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}
function mat(base, { rough = 0.8, metal = 0, variance = 22, veins = 6, emissive = 0x000000, bump = 0.6 } = {}) {
  const map = noiseTexture(base, variance, veins);
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: bump, roughness: rough, metalness: metal, emissive });
}
const M = {
  tileA: mat('#b9b3a6', { rough: 0.75 }), tileB: mat('#a8a296', { rough: 0.75 }),
  poolTile: mat('#4fb4d8', { rough: 0.25, variance: 14, veins: 2 }), poolTile2: mat('#62c3e6', { rough: 0.25, variance: 14, veins: 2 }),
  bathTile: mat('#f1f1ec', { rough: 0.2, variance: 8, veins: 1 }),
  brickA: mat('#b4553b', { rough: 0.9, variance: 40, veins: 10 }), brickB: mat('#a24a33', { rough: 0.9, variance: 40, veins: 10 }),
  oldGrout: mat('#c9c5bb', { rough: 0.95, variance: 30, veins: 0 }),
  wood: mat('#7a5230', { rough: 0.8, variance: 30, veins: 14 }), wood2: mat('#6b4528', { rough: 0.8, variance: 30, veins: 14 }),
  asphalt: mat('#3d3f45', { rough: 0.95, variance: 45, veins: 12 }), concrete: mat('#9a9893', { rough: 0.95, variance: 30, veins: 5 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.1, metalness: 0.6 }),
  base: new THREE.MeshStandardMaterial({ color: 0x1f1b18, roughness: 1 }),
  crack: new THREE.MeshStandardMaterial({ color: 0x120f0d, roughness: 1, emissive: 0xff8a1a, emissiveIntensity: 0.35 }),
  ground: (() => { const m = mat('#8d8c86', { rough: 1, variance: 26, veins: 4 }); m.map.repeat.set(24, 24); m.bumpMap = m.map; return m; })(),
  skin: new THREE.MeshStandardMaterial({ color: 0xc58b62, roughness: 0.7 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.9 }),
  pants: new THREE.MeshStandardMaterial({ color: 0x3c4a63, roughness: 0.9 }),
  white: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }),
};
function shirtMaterial() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#d9d9e0'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(40,50,90,0.75)';
  for (let i = 0; i < 4; i++) { g.fillRect(i * 32, 0, 14, 128); g.fillRect(0, i * 32 + 6, 128, 12); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
}
const groutColor = () => new THREE.Color(save.trowel === 'gold' ? 0xe0c067 : 0xd3cfc6);
const groutMat = new THREE.MeshStandardMaterial({ map: noiseTexture('#d6d2c8', 20, 0), roughness: 0.55, color: 0xffffff });
const groutWetMat = new THREE.MeshStandardMaterial({ color: 0x6e6a63, roughness: 0.25 });

/* ---------------- world layers ---------------- */
const world = new THREE.Group(); scene.add(world); // rebuilt per job
const board = new THREE.Group(); // surface + cracks, local XZ plane, top at y=0
scene.add(board);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), M.ground);
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.35; ground.receiveShadow = true; scene.add(ground);

let segs = [], cracks = [], activeCrack = 0, props = {};
const shadowAll = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
function box(w, h, d, material, x = 0, y = 0, z = 0, rounded = 0.03) {
  const m = new THREE.Mesh(rounded ? new RoundedBoxGeometry(w, h, d, 2, rounded) : new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
function clearBoard() {
  for (const g of [world, board]) { while (g.children.length) { const c = g.children.pop(); c.traverse?.((o) => { o.geometry?.dispose?.(); }); } }
  board.position.set(0, 0, 0); board.rotation.set(0, 0, 0); board.scale.set(1, 1, 1);
  segs = []; cracks = []; props = {};
}

/* crack segment builders */
const STEP = 0.3;
function sampleLine(pts) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / STEP));
    const ang = Math.atan2(z1 - z0, x1 - x0);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      out.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, ang, len: (len / n) });
    }
  }
  return out;
}
function jagged(x0, z0, x1, z1, amp = 0.35, n = 9) {
  const pts = [[x0, z0]];
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
  for (let i = 1; i < n; i++) {
    const t = i / n, o = (Math.random() - 0.5) * 2 * amp;
    pts.push([x0 + dx * t + nx * o, z0 + dz * t + nz * o]);
  }
  pts.push([x1, z1]);
  return pts;
}
/* mode: 'gap' (crack is a missing joint, groove below surface) or 'decal' (dark crack on the surface) */
function buildCrack(points, style, golden = false) {
  const list = sampleLine(points).map((s) => ({ ...s, filled: false, grow: 0 }));
  const width = style === 'gap' ? style.gapW : 0;
  for (const s of list) {
    const gapW = style === 'gap' ? 0.3 : 0.34;
    const dark = new THREE.Mesh(new THREE.BoxGeometry(s.len * 1.15, 0.05, gapW * 0.8), M.crack);
    dark.position.set(s.x, style === 'gap' ? -0.2 : 0.03, s.z); dark.rotation.y = -s.ang; dark.receiveShadow = true;
    const g = new THREE.Mesh(new RoundedBoxGeometry(s.len * 1.2, 0.2, gapW * 1.0 + (style === 'gap' ? 0 : 0.06), 2, 0.05), groutMat.clone());
    g.position.set(s.x, style === 'gap' ? -0.2 : 0.02, s.z); g.rotation.y = -s.ang; g.scale.y = 0.001; g.visible = false;
    g.castShadow = true; g.receiveShadow = true;
    if (golden) { dark.material = dark.material.clone(); dark.material.emissive.set(0xffd60a); dark.material.emissiveIntensity = 0.9; }
    board.add(dark, g);
    s.dark = dark; s.grout = g; s.style = style; s.gapW = gapW;
  }
  const c = { segs: list, done: false, golden, total: list.length, filledCount: 0, length: list.reduce((a, s) => a + s.len, 0) };
  cracks.push(c); segs.push(...list);
  return c;
}

/* ---- surfaces ---- */
function gapGrid(cols, rows, tile, gap, matA, matB, baseY, depth) {
  const pitch = tile + gap, W = cols * pitch, D = rows * pitch;
  board.add(box(W + 0.4, 0.1, D + 0.4, M.base, 0, baseY, 0, 0.02));
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const m = box(tile, depth, tile, (c + r) % 2 ? matA : matB, (c - (cols - 1) / 2) * pitch, -depth / 2, (r - (rows - 1) / 2) * pitch, 0.05);
    board.add(m);
  }
  const gx = (c) => (c + 0.5 - (cols - 1) / 2) * pitch;
  const gz = (r) => (r + 0.5 - (rows - 1) / 2) * pitch;
  return { W, D, pitch, gx, gz, cols, rows, gap };
}
function oldGroutFor(grid, crackSegKeys) {
  // fill every gap line with aged grout except where the crack is
  const { cols, rows, gx, gz, W, D, gap } = grid;
  const addLine = (isH, idx) => {
    const L = isH ? W : D, n = Math.round(L / STEP);
    for (let k = 0; k < n; k++) {
      const a = -L / 2 + (k + 0.5) * (L / n);
      const x = isH ? a : gx(idx), z = isH ? gz(idx) : a;
      if (crackSegKeys.some((s) => Math.hypot(s.x - x, s.z - z) < STEP * 0.9)) continue;
      const m = new THREE.Mesh(new THREE.BoxGeometry(isH ? L / n + 0.01 : gap, 0.2, isH ? gap : L / n + 0.01), M.oldGrout);
      m.position.set(x, -0.1 - 0.04, z); m.receiveShadow = true; board.add(m);
    }
  };
  for (let r = 0; r < rows - 1; r++) addLine(true, r);
  for (let c = 0; c < cols - 1; c++) addLine(false, c);
}

const cameraPose = { pos: new THREE.Vector3(0, 8.4, 7.2), look: new THREE.Vector3(0, -0.2, 0.2) };
const masonSpot = { x: 4.9, y: 0, z: 3.7, ry: -0.5, scale: 1 };
const view = { hw: 6, hd: 4 };
const basePose = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
const isPortrait = () => window.innerWidth / window.innerHeight < 0.85;
function applyFit() {
  if (!basePose.pos.lengthSq()) return;
  const d = basePose.pos.distanceTo(basePose.look);
  const aspect = camera.aspect;
  const visHalf = d * Math.tan((camera.fov * Math.PI) / 360) * aspect;
  const zoom = Math.min(2.4, Math.max(1, ((view.hw + (camera.aspect < 0.85 ? 2.4 : 1.6)) * 1.04) / visHalf));
  cameraPose.pos.copy(basePose.look).addScaledVector(basePose.pos.clone().sub(basePose.look), zoom);
  cameraPose.look.copy(basePose.look);
  camera.position.copy(cameraPose.pos); camera.lookAt(cameraPose.look);
}

function buildTilesLike(kind) {
  const isPool = kind === 'pool', isBath = kind === 'bath';
  const cols = isPool ? 7 : 6, rows = isPool ? 4 : 4, tile = isPool ? 1.05 : isBath ? 1.15 : 1.3, gap = 0.3;
  const matA = isPool ? M.poolTile : isBath ? M.bathTile : M.tileA, matB = isPool ? M.poolTile2 : isBath ? M.bathTile : M.tileB;
  const baseY = -0.23;
  const grid = gapGrid(cols, rows, tile, gap, matA, matB, baseY, 0.3);
  const { gx, gz, W, D } = grid;
  view.hw = W / 2; view.hd = D / 2;
  // three crack paths along gap lines
  const hr = Math.floor(Math.random() * (rows - 1));
  const vc = Math.floor(Math.random() * (cols - 1));
  const hx0 = -W / 2 + 0.6 + Math.random() * 0.8;
  const paths = [
    [[hx0, gz(hr)], [hx0 + 4.4, gz(hr)]],
    [[gx(vc), -D / 2 + 0.5], [gx(vc), D / 2 - 0.5]],
    [[-W / 2 + 0.7, gz((hr + 1) % (rows - 1))], [-W / 2 + 0.7 + 3.6, gz((hr + 1) % (rows - 1))]],
  ];
  if (paths[1][0][0] === gx(vc) && Math.abs(paths[0][0][1] - paths[2][0][1]) < 0.01) paths[2][0][1] = paths[2][1][1] = gz((hr + 1) % (rows - 1) || 0);
  const style = 'gap';
  const tmp = paths.map((p) => sampleLine(p));
  oldGroutFor(grid, tmp.flat());
  paths.forEach((p, i) => buildCrack(p, style, false));
  // world dressing
  const dress = new THREE.Group();
  if (isPool) {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.2, D - 0.2), new THREE.MeshPhysicalMaterial({ color: 0x3aa9d6, transparent: true, opacity: 0.45, roughness: 0.05, transmission: 0, metalness: 0 }));
    water.rotation.x = -Math.PI / 2; water.position.y = -0.1; board.add(water); props.water = water;
    const rim = new THREE.Group();
    rim.add(box(W + 1.4, 0.35, 0.5, M.concrete, 0, 0.1, -D / 2 - 0.45, 0.04), box(W + 1.4, 0.35, 0.5, M.concrete, 0, 0.1, D / 2 + 0.45, 0.04),
      box(0.5, 0.35, D + 1.4, M.concrete, -W / 2 - 0.45, 0.1, 0, 0.04), box(0.5, 0.35, D + 1.4, M.concrete, W / 2 + 0.45, 0.1, 0, 0.04));
    board.add(rim);
  }
  if (!isPool) {
    const bucket = new THREE.Group();
    bucket.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.7, 20), new THREE.MeshStandardMaterial({ color: 0x2f6fd0, roughness: 0.5 })));
    bucket.children[0].position.y = 0.35; bucket.position.set(-W / 2 - 0.9, 0, D / 2 - 0.2); shadowAll(bucket); board.add(bucket);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 16), new THREE.MeshStandardMaterial({ color: 0xf5efe0 }));
    cup.position.set(W / 2 + 0.7, 0.14, -D / 2 + 0.2); cup.castShadow = true; board.add(cup);
  }
  cameraPose.pos.set(0, 8.2, 7.4); cameraPose.look.set(0, -0.3, 0.3);
  Object.assign(masonSpot, { x: W / 2 + 1.1, y: 0, z: D / 2 + 0.2, ry: -0.6, scale: 1 });
  ground.material = isPool ? M.concrete : M.ground;
  scene.background = new THREE.Color(isPool ? 0xbfe4f2 : isBath ? 0xe9e3d8 : 0xcfd8e0);
  scene.fog = new THREE.Fog(scene.background, 22, 45);
}

function buildWall() {
  board.rotation.x = 1.28; board.position.set(0, isPortrait() ? 3.0 : 2.5, 0);
  const por = isPortrait();
  const cols = por ? 5 : 8, rows = por ? 11 : 8, bw = 1.15, bh = 0.52, th = 0.35, g = 0.09;
  const W = cols * (bw + g), H = rows * (bh + g);
  view.hw = W / 2; view.hd = H / 2;
  board.add(box(W + 0.6, 0.08, H + 0.6, M.oldGrout, 0, -0.06, 0, 0.02));
  for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) {
    const off = r % 2 ? 0.5 : 0;
    const x = (c - cols / 2 + off) * (bw + g) + bw / 2 + g / 2 - (r % 2 ? 0.6 : 0);
    if (Math.abs(x) > W / 2 + 0.2) continue;
    const z = (r - rows / 2) * (bh + g) + bh / 2 + g / 2;
    board.add(box(bw, th, bh, (r + c) % 3 ? M.brickA : M.brickB, x, -th / 2 + 0.0, z, 0.04));
  }
  const paths = [jagged(-W / 2 + 0.9, -H / 2 + 0.5, W / 2 - 2.6, H / 2 - 0.7, 0.35, 12), jagged(W / 2 - 1.3, -H / 2 + 0.6, W / 2 - 1.8, H / 2 - 0.5, 0.3, 9), jagged(-W / 2 + 0.8, H / 2 - 1.1, W / 2 - 1.4, H / 2 - 1.5, 0.3, 11)];
  paths.forEach((p) => buildCrack(p, 'decal'));
  const wy = isPortrait() ? 3.0 : 2.5; cameraPose.pos.set(0, wy + 1.2, 9.6); cameraPose.look.set(0, wy - 0.2, 0);
  Object.assign(masonSpot, { x: W / 2 + 0.2, y: 0, z: 2.4, ry: -0.5, scale: 1 });
  ground.material = M.ground;
  scene.background = new THREE.Color(0xbfdcf0); scene.fog = new THREE.Fog(scene.background, 20, 45);
}

function buildBridge() {
  const W = 9.8, D = 4.6;
  view.hw = W / 2; view.hd = D / 2;
  const n = 14, pw = W / n;
  for (let i = 0; i < n; i++) board.add(box(pw - 0.05, 0.22, D, i % 2 ? M.wood : M.wood2, -W / 2 + (i + 0.5) * pw, -0.11, 0, 0.03));
  // rails + posts
  for (const zz of [-D / 2 - 0.1, D / 2 + 0.1]) {
    board.add(box(W + 0.2, 0.12, 0.16, M.wood, 0, 0.95, zz, 0.03));
    for (let i = 0; i <= 8; i++) board.add(box(0.14, 1.0, 0.14, M.wood, -W / 2 + (i * W) / 8, 0.45, zz, 0.03));
  }
  for (const x of [-W / 2 + 0.6, W / 2 - 0.6]) board.add(box(0.5, 2.8, D + 0.3, M.concrete, x, -1.4, 0, 0.03));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x2f8bbd, roughness: 0.15, metalness: 0.2 }));
  water.rotation.x = -Math.PI / 2; water.position.y = -2.6; board.add(water);
  const car = new THREE.Group();
  const body = box(1.5, 0.45, 0.8, new THREE.MeshStandardMaterial({ color: 0xe8531e, roughness: 0.4, metalness: 0.3 }), 0, 0.45, 0, 0.1);
  const cab = box(0.8, 0.4, 0.7, new THREE.MeshStandardMaterial({ color: 0xa0d8ef, roughness: 0.1 }), -0.1, 0.85, 0, 0.1);
  car.add(body, cab);
  for (const [wx, wz] of [[-0.5, 0.42], [0.5, 0.42], [-0.5, -0.42], [0.5, -0.42]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 16), M.dark); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.22, wz); car.add(w); }
  car.position.set(-W / 2 - 1.2, 0.02, 0.2); shadowAll(car); board.add(car); props.car = car; props.carHome = car.position.x;
  const xs = [-2.8, -0.2, 2.6];
  xs.forEach((x) => buildCrack(jagged(x, -D / 2 + 0.3, x + (Math.random() - 0.5), D / 2 - 0.3, 0.25, 9), 'decal'));
  cameraPose.pos.set(0, 7.8, 7.6); cameraPose.look.set(0, -0.2, 0.3);
  Object.assign(masonSpot, { x: W / 2 + 0.4, y: -0.1, z: D / 2 + 0.9, ry: -0.7, scale: 0.95 });
  ground.position.y = -2.7;
  scene.background = new THREE.Color(0xa9d3ec); scene.fog = new THREE.Fog(scene.background, 22, 50);
}

function buildSurface(kind) {
  // roads, phones and hearts reuse the decal crack system on a different slab
  const slab = { road: [M.asphalt, 9.8, 5.4], phone: [M.glass, 4.2, 8.2], heart: [M.concrete, 8.4, 6.0] }[kind];
  const [m, W, D] = slab;
  view.hw = W / 2; view.hd = D / 2;
  board.add(box(W, 0.4, D, m, 0, -0.2, 0, 0.08));
  if (kind === 'road') {
    for (let i = -3; i <= 3; i++) board.add(box(0.9, 0.02, 0.18, M.white, i * 1.4, 0.005, -D / 2 + 0.5, 0.005));
    board.add(box(W + 0.4, 0.3, 0.45, M.concrete, 0, -0.1, D / 2 + 0.3, 0.03));
    const cx = [-2.6, 0.2, 2.8];
    cx.forEach((x, i) => buildCrack(i === 1 ? jagged(x - 0.6, -D / 2 + 0.9, x + 0.5, D / 2 - 0.6, 0.45, 11) : jagged(x, -D / 2 + 0.8, x + (Math.random() - 0.5) * 1.2, D / 2 - 0.8, 0.35, 9), 'decal'));
  } else if (kind === 'phone') {
    const screen = box(W - 0.4, 0.06, D - 0.5, new THREE.MeshStandardMaterial({ color: 0x2a6fd6, roughness: 0.1, emissive: 0x16408a, emissiveIntensity: 0.5 }), 0, 0.03, 0, 0.01);
    board.add(screen);
    buildCrack(jagged(-W / 2 + 0.5, -D / 2 + 0.8, W / 2 - 0.4, 0.2, 0.3, 8), 'decal');
    buildCrack(jagged(W / 2 - 0.6, -D / 2 + 1, -W / 2 + 0.7, D / 2 - 0.9, 0.3, 9), 'decal');
    buildCrack(jagged(0.1, -D / 2 + 0.6, -0.4, D / 2 - 0.6, 0.3, 9), 'decal');
    for (const s2 of segs) { s2.dark.material = s2.dark.material.clone(); s2.dark.material.color.set(0xf2f6ff); s2.dark.material.emissive.set(0xcfe3ff); }
  } else {
    // heart shaped crack, the meme nod
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      pts.push([16 * Math.pow(Math.sin(t), 3) * 0.16, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.16 + 0.1]);
    }
    const half = Math.floor(pts.length / 2);
    buildCrack(pts.slice(0, half + 1), 'decal');
    buildCrack(pts.slice(half), 'decal');
    buildCrack(jagged(-0.1, -1.4, 0.2, 1.6, 0.25, 8), 'decal');
  }
  const flat = kind === 'phone';
  cameraPose.pos.set(0, flat ? 11.2 : 8.2, flat ? 5.6 : 7.2); cameraPose.look.set(0, -0.2, flat ? 0.6 : 0.3);
  Object.assign(masonSpot, { x: W / 2 + (flat ? 0.5 : 0.9), y: 0, z: D / 2 - (flat ? 1.0 : 0.2), ry: -0.6, scale: 1 });
  ground.material = M.ground;
  scene.background = new THREE.Color(kind === 'phone' ? 0xd8d2ea : 0xcfd8e0); scene.fog = new THREE.Fog(scene.background, 22, 45);
}

const MODE_ORDER = ['tiles', 'wall', 'bridge', 'pool', 'road', 'phone', 'heart', 'bath'];
const UNLOCK_LEVEL = { tiles: 1, wall: 1, bridge: 1, pool: 1, road: 3, phone: 4, heart: 5, bath: 6 };
function unlockedModes() { return MODE_ORDER.filter((m) => UNLOCK_LEVEL[m] <= save.level || m === 'tiles' || UNLOCK_LEVEL[m] <= 1); }

/* ---------------- mason character ---------------- */
const faceUrls = import.meta.glob('./assets/mason-face.{png,jpg,jpeg}', { eager: true, query: '?url', import: 'default' });
const mason = (() => {
  const g = new THREE.Group();
  const shirt = shirtMaterial();
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.75, 4, 10), M.pants); legL.position.set(-0.2, 0.55, 0);
  const legR = legL.clone(); legR.position.x = 0.2;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.7, 6, 14), shirt); torso.position.y = 1.45; torso.scale.set(1, 1, 0.75);
  const head = new THREE.Group(); head.position.y = 2.38;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), M.skin); skull.scale.set(1, 1.1, 1);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.40), M.dark); hair.position.set(0, 0.1, -0.03); hair.scale.set(1.04, 1.1, 1.04);
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), M.dark); tuft.position.set(0.05, 0.44, 0.0); tuft.scale.set(0.8, 0.8, 0.8);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), M.white), eyeR = eyeL.clone();
  eyeL.position.set(-0.13, 0.07, 0.3); eyeR.position.set(0.13, 0.07, 0.3);
  const pupL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), M.dark), pupR = pupL.clone();
  pupL.position.set(-0.13, 0.07, 0.345); pupR.position.set(0.13, 0.07, 0.345);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.035, 0.04), M.dark); brow.position.set(0, 0.17, 0.31);
  const stache = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.06), M.dark); stache.position.set(0, -0.08, 0.32);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshStandardMaterial({ color: 0x4a1410 })); mouth.position.set(0, -0.16, 0.3); mouth.scale.set(1.5, 0.35, 0.6);
  head.add(skull, hair, tuft, eyeL, eyeR, pupL, pupR, brow, stache, mouth);
  const faceUrl = Object.values(faceUrls)[0];
  if (faceUrl) {
    new THREE.TextureLoader().load(faceUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      const geo = new THREE.SphereGeometry(0.385, 32, 24, Math.PI / 2 - 0.72, 1.44, Math.PI / 2 - 0.62, 1.28);
      const p = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.75 }));
      p.scale.set(1, 1.1, 1); p.position.set(0, 0.0, 0); p.rotation.y = 0; head.add(p); head.userData.facePatch = p;
      [eyeL, eyeR, pupL, pupR, brow, stache, mouth].forEach((m) => { m.visible = false; });
    });
  }
  const armL = new THREE.Group(), armR = new THREE.Group();
  for (const [a, sx] of [[armL, -1], [armR, 1]]) {
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.62, 4, 10), shirt); limb.position.y = -0.38;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), M.skin); hand.position.y = -0.8;
    a.add(limb, hand); a.position.set(sx * 0.5, 1.9, 0);
  }
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.37, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), new THREE.MeshStandardMaterial({ color: 0xffc107, roughness: 0.4 }));
  helmet.position.set(0, 0.1, -0.02); helmet.visible = false;
  head.add(helmet);
  g.add(legL, legR, torso, head, armL, armR);
  shadowAll(g);
  scene.add(g);
  return { g, head, armL, armR, mouth, helmet, torso, state: 'idle', t: 0, talkUntil: 0, cheerUntil: 0, shrugUntil: 0 };
})();

/* ---------------- nozzle + particles ---------------- */
const nozzle = new THREE.Group();
const noz = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 18), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.35, metalness: 0.4 }));
noz.rotation.x = Math.PI; noz.position.y = 0.28;
const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.7, 18), new THREE.MeshStandardMaterial({ color: 0xffa31a, roughness: 0.4, metalness: 0.3 }));
tube.position.y = 0.85;
const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1, 10), groutMat);
stream.visible = false;
nozzle.add(noz, tube); shadowAll(nozzle);
scene.add(nozzle, stream);
nozzle.visible = false;
const PN = 140;
const pMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd9d4c8, roughness: 0.4 }), PN);
pMesh.castShadow = true; pMesh.frustumCulled = false; scene.add(pMesh);
const parts = Array.from({ length: PN }, () => ({ p: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), life: 0 }));
let partIdx = 0;
const dummy = new THREE.Object3D();
function spawnPart(pos, vel, life = 0.8) { const q = parts[partIdx++ % PN]; q.p.copy(pos); q.v.copy(vel); q.life = life; }
function updateParts(dt) {
  for (let i = 0; i < PN; i++) {
    const q = parts[i];
    if (q.life > 0) { q.life -= dt; q.v.y -= 14 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < surfaceY()) { q.life = 0; } }
    dummy.position.copy(q.life > 0 ? q.p : new THREE.Vector3(0, -50, 0));
    dummy.scale.setScalar(q.life > 0 ? 0.6 + q.life : 0.0001); dummy.updateMatrix(); pMesh.setMatrixAt(i, dummy.matrix);
  }
  pMesh.instanceMatrix.needsUpdate = true;
}
const surfaceY = () => (mode === 'wall' ? 0.3 :  mode === 'bridge' ? -0.05 : -0.1);

/* ---------------- audio ---------------- */
let actx = null, lineBuf = null, lineSrc = null, pourGain = null, lastLinePlay = 0;
window.__audioPlays = 0;
async function initAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    // pour noise
    const len = actx.sampleRate * 2, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
    const src = actx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650;
    pourGain = actx.createGain(); pourGain.gain.value = 0;
    src.connect(lp); lp.connect(pourGain); pourGain.connect(actx.destination); src.start();
    const r = await fetch(import.meta.env.BASE_URL + 'grout-bhar-denge.mp3');
    lineBuf = await actx.decodeAudioData(await r.arrayBuffer());
  } catch (e) { console.warn('audio init failed', e); }
}
function playLine() {
  window.__audioPlays++;
  mason.talkUntil = performance.now() + 2200;
  if (save.mute || !actx || !lineBuf) return;
  try {
    if (lineSrc) { try { lineSrc.stop(); } catch { /* ended */ } }
    lineSrc = actx.createBufferSource(); lineSrc.buffer = lineBuf;
    const g = actx.createGain(); g.gain.value = 1;
    lineSrc.connect(g); g.connect(actx.destination); lineSrc.start(); lastLinePlay = performance.now();
  } catch (e) { console.warn(e); }
}
function tone(freq, t0, dur, type = 'triangle', vol = 0.15) {
  if (!actx || save.mute) return;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, actx.currentTime + t0); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + t0 + dur);
  o.connect(g); g.connect(actx.destination); o.start(actx.currentTime + t0); o.stop(actx.currentTime + t0 + dur + 0.05);
}
const chime = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.35));
const blip = () => [880, 1175].forEach((f, i) => tone(f, i * 0.07, 0.2, 'square', 0.07));
const squish = () => tone(120, 0, 0.18, 'sine', 0.2);

/* ---------------- game state ---------------- */
let mode = 'tiles', playing = false, paused = false;
let jobFills = 0, sessionFills = 0, speedTier = 0, spill = 0, onTime = 0, jobCoins = 0, dragging = false, beforeImg = '', jobStart = 0;
const JOB_FILLS = 3;
const speedMult = () => 1 + 0.25 * speedTier;
const fillRadius = () => 0.62 * (1 + 0.16 * speedTier);
const pointer = new THREE.Vector2(); const ray = new THREE.Raycaster();
const hitW = new THREE.Vector3(), hitL = new THREE.Vector3();
let hasHit = false;

function modeForJob() {
  const ms = MODE_ORDER.filter((m) => UNLOCK_LEVEL[m] <= save.level);
  return ms[(save.level - 1 + (save.level > 4 ? Math.floor(Math.random() * ms.length) : 0)) % ms.length];
}
function buildJob(m) {
  clearBoard(); mode = m;
  ground.position.y = -0.35;
  if (m === 'tiles' || m === 'pool' || m === 'bath') buildTilesLike(m);
  else if (m === 'wall') buildWall();
  else if (m === 'bridge') buildBridge();
  else buildSurface(m);
  if (isPortrait() && !['wall', 'phone'].includes(m)) {
    board.rotation.y = -Math.PI / 2;
    [view.hw, view.hd] = [view.hd, view.hw];
    const lx = masonSpot.x; masonSpot.x = -(view.hw + 0.9); masonSpot.z = lx - 1.2; masonSpot.ry = 0.6; masonSpot.scale *= 0.9;
  }
  basePose.pos.copy(cameraPose.pos); basePose.look.copy(cameraPose.look); applyFit();
  board.updateMatrixWorld(true);
    activeCrack = 0; jobFills = 0; spill = 0; onTime = 0; jobCoins = 0;
  const golden = Math.random() < 0.18 ? Math.floor(Math.random() * cracks.length) : -1;
  if (golden >= 0) cracks[golden].segs.forEach((s) => { s.dark.material = s.dark.material.clone(); s.dark.material.emissive.set(0xffd60a); s.dark.material.emissiveIntensity = 0.9; }), (cracks[golden].golden = true);
  mason.g.position.set(masonSpot.x, masonSpot.y + board.position.y * 0 + (m === 'pool' ? 0 : 0), masonSpot.z);
  mason.g.rotation.y = masonSpot.ry; mason.g.scale.setScalar(masonSpot.scale);
  mason.helmet.visible = save.owned.includes('hat') && save.hat !== false;
  updateHUD();
  requestAnimationFrame(() => { renderer.render(scene, camera); beforeImg = renderer.domElement.toDataURL('image/jpeg', 0.6); });
}
function updateHUD() {
  const L = tr();
  $('coins').textContent = '🪙 ' + save.coins;
  $('lvl').textContent = `${L.lv} ${save.level}`;
  $('speedTxt').textContent = `${L.speed} x${speedMult().toFixed(2).replace(/0$/, '')}`;
  $('speedFill').style.width = Math.min(100, (speedTier / 8) * 100 + 8) + '%';
  $('jobTxt').textContent = `${L.modes[mode]} · ${L.fix} ${Math.min(jobFills + 1, JOB_FILLS)} ${L.of} ${JOB_FILLS}`;
  $('hint').textContent = jobFills === 0 && onTime < 1 ? L.hintDrag : ''; $('hint').style.display = $('hint').textContent ? '' : 'none';
}

function pointerToBoard(ev) {
  const rect = canvas.getBoundingClientRect();
  pointer.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(pointer, camera);
  board.updateMatrixWorld(true);
  const n = new THREE.Vector3(0, 1, 0).transformDirection(board.matrixWorld);
  const p0 = new THREE.Vector3().setFromMatrixPosition(board.matrixWorld);
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, p0);
  hasHit = !!ray.ray.intersectPlane(plane, hitW);
  if (hasHit) hitL.copy(board.worldToLocal(hitW.clone()));
  return hasHit;
}
function onDown(ev) {
  initAudio();
  if (!playing || paused) return;
  dragging = true; canvas.setPointerCapture?.(ev.pointerId);
  pointerToBoard(ev);
}
function onMove(ev) { if (!playing || paused) return; if (dragging || ev.pointerType === 'mouse') pointerToBoard(ev); }
function onUp() { dragging = false; }
canvas.addEventListener('pointerdown', onDown);
canvas.addEventListener('pointermove', onMove);
window.addEventListener('pointerup', onUp);
window.addEventListener('pointercancel', onUp);

function pourStep(dt) {
  if (!dragging || !hasHit) { stream.visible = false; if (pourGain) pourGain.gain.value = 0; return; }
  // nozzle position
  const nrm = new THREE.Vector3(0, 1, 0).transformDirection(board.matrixWorld);
  const tip = hitW.clone().addScaledVector(nrm, 0.7);
  nozzle.position.copy(tip); nozzle.visible = true;
  nozzle.rotation.set(0, 0, 0); nozzle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm);
  const h = 0.7; stream.visible = true; stream.scale.set(1 + speedTier * 0.12, h, 1 + speedTier * 0.12);
  stream.position.copy(hitW).addScaledVector(nrm, h / 2); stream.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm);
  // spawn blobs
  for (let i = 0; i < 2; i++) spawnPart(tip.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.1, 0, (Math.random() - 0.5) * 0.1)), nrm.clone().multiplyScalar(-1.5 + Math.random()).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.3, (Math.random() - 0.5) * 0.6)), 0.5);
  // fill nearby unfilled segments of the active crack set (any unfinished crack)
  let near = 1e9, filledNow = 0;
  const r = fillRadius();
  for (const c of cracks) {
    if (c.done) continue;
    for (const s of c.segs) {
      const d = Math.hypot(s.x - hitL.x, s.z - hitL.z);
      if (d < near) near = d;
      if (!s.filled && d < r) { s.filled = true; s.grow = 0; s.grout.visible = true; c.filledCount++; filledNow++; s.dark.visible = false; }
    }
    if (c.filledCount === c.total && !c.done) { c.done = true; onCrackDone(c); break; }
  }
  if (near > r * 1.25) { spill += dt; if (pourGain) pourGain.gain.value = 0.02; } else { onTime += dt; if (pourGain) pourGain.gain.value = 0.07; }
  if (filledNow) { jobCoins += filledNow * (cracks.some((c) => c.golden && !c.done) ? 1 : 1); if (Math.random() < 0.35) squish(); }
  mason.state = mason.cheerUntil > performance.now() ? 'cheer' : 'work';
}

function updateSegs(dt) {
  for (const s of segs) if (s.filled && s.grow < 1) {
    s.grow = Math.min(1, s.grow + dt * 5 * speedMult());
    const e = 1 - Math.pow(1 - s.grow, 3);
    s.grout.scale.y = Math.max(0.001, e * (1 + (1 - e) * 0.0));
    const full = s.style === 'gap' ? 0.2 : 0.2;
    s.grout.position.y = (s.style === 'gap' ? -0.2 + 0.1 * e + 0.0 : 0.02 + 0.1 * e);
    s.grout.material.color.lerpColors(new THREE.Color(0x7d786f), groutColor(), Math.min(1, s.grow * 0.5));
    s.grout.material.color.multiplyScalar(1 + 0.0 * full);
  }
  // wet to dry
  for (const s of segs) if (s.filled && s.grow >= 1) { s.wet = (s.wet ?? 0) + dt; s.grout.material.color.lerp(groutColor(), Math.min(1, dt * 0.6)); }
}

/* ---------------- events ---------------- */
function popText(txt) {
  const el = $('pop'); el.classList.remove('hidden'); el.textContent = txt; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(popText.t); popText.t = setTimeout(() => el.classList.add('hidden'), 1000);
}
function burstStars(n = 10) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement('div'); s.className = 'star'; s.textContent = ['⭐', '✨', '🪙'][i % 3];
    s.style.left = 30 + Math.random() * 40 + '%'; s.style.top = 40 + Math.random() * 20 + '%';
    s.style.setProperty('--dx', (Math.random() - 0.5) * 300 + 'px'); s.style.setProperty('--dy', -80 - Math.random() * 220 + 'px');
    document.body.appendChild(s); setTimeout(() => s.remove(), 1000);
  }
}
let shake = 0;
function onCrackDone(c) {
  jobFills++; sessionFills++; save.totalFills++;
  const gain = Math.round(c.length * 4 * (c.golden ? 5 : 1) * (1 + 0.1 * Math.min(jobFills, 5)));
  save.coins += gain; jobCoins = (jobCoins || 0);
  popText('Grout भर देंगे!');
  playLine();
  mason.cheerUntil = performance.now() + 1500; mason.state = 'cheer';
  burstStars(8);
  if (c.golden) setTimeout(() => popText(tr().golden), 500);
  if (navigator.vibrate) navigator.vibrate(30);
  // fast speed-up: after fill 2, then every 2 fills
  if (sessionFills >= 2 && sessionFills % 2 === 0 && speedTier < 9) {
    speedTier++; blip(); setTimeout(() => popText(tr().speedUp), 650); shake = 0.25;
  }
  if (mode === 'pool') props.water.position.y += 0.2;
  if (mode === 'bridge' && jobFills <= JOB_FILLS) { props.carGo = performance.now(); }
  persist(); updateHUD();
  if (jobFills >= JOB_FILLS) { setTimeout(finishJob, 1400); dragging = false; }
}
function finishJob() {
  if (!playing) return;
  const clean = onTime / Math.max(0.001, onTime + spill);
  const stars = clean > 0.78 ? 3 : clean > 0.5 ? 2 : 1;
  save.level++; save.best = Math.max(save.best, save.level); save.coins += stars * 15;
  const prevLvl = save.level;
  persist();
  chime(); burstStars(18); shake = 0.4; playing = false;
  renderer.render(scene, camera); const afterImg = renderer.domElement.toDataURL('image/jpeg', 0.6);
  $('hud').classList.add('hidden'); showRes(stars, beforeImg, afterImg, prevLvl, clean);
}
function showRes(stars, b, a, lvl, clean) {
  const L = tr();
  $('resTitle').textContent = `${L.fixed} ${L.levelUp}`; $('stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  $('imgBefore').src = b; $('imgAfter').src = a; $('capB').textContent = L.before; $('capA').textContent = L.after;
  $('resInfo').textContent = `${L.modes[mode]} · ${Math.round(clean * 100)}% clean · 🪙 ${save.coins} · ${L.lv} ${lvl}`;
  $('nextBtn').textContent = L.next; $('shareBtn').textContent = L.share; $('homeBtn').textContent = L.home;
  $('result').classList.remove('hidden');
}

/* ---------------- screens ---------------- */
function today() { return new Date().toISOString().slice(0, 10); }
function refreshHome() {
  const L = tr();
  $('tagline').textContent = L.tagline; $('playBtn').textContent = L.play + ` ▸ ${L.lv} ${save.level}`; $('shopBtn').textContent = '🛒 ' + L.shop;
  const claimed = save.daily.last === today();
  $('dailyBtn').textContent = claimed ? `🎁 ${L.claimed} (${save.daily.streak} ${L.streak})` : `🎁 ${L.daily}: +${50 + 10 * Math.min(6, save.daily.streak)}`;
  $('dailyBtn').disabled = claimed;
  $('langBtn').textContent = L.lang; $('muteBtn').textContent = save.mute ? '🔇 ' + L.muted : '🔊 ' + L.sound;
  $('homeStats').textContent = `🪙 ${save.coins} · ${L.fills}: ${save.totalFills} · ${L.best}: ${save.best || 1}`;
}
const TROWELS = { classic: { name: 'Classic', hue: 0xff7a1a, price: 0 }, gold: { name: 'Golden', hue: 0xffd24a, price: 150 }, rainbow: { name: 'Rainbow', hue: 0xff4fa0, price: 300 }, hat: { name: 'Helmet', hue: 0xffc107, price: 120 } };
function refreshShop() {
  const L = tr(); $('shopTitle').textContent = L.shopTitle; $('shopBack').textContent = L.back;
  const list = $('shopList'); list.innerHTML = '';
  for (const [id, t] of Object.entries(TROWELS)) {
    const row = document.createElement('div'); row.className = 'item';
    const owned = save.owned.includes(id);
    row.innerHTML = `<span style="font-size:26px">${id === 'hat' ? '⛑️' : '🔧'}</span><span class="nm">${t.name}</span>`;
    const b = document.createElement('button'); b.className = 'mid sm';
    const using = id === 'hat' ? owned && save.hat !== false : save.trowel === id;
    b.textContent = using ? L.using : owned ? L.use : `${L.buy} 🪙${t.price}`;
    b.disabled = using || (!owned && save.coins < t.price);
    b.onclick = () => {
      if (!owned) { save.coins -= t.price; save.owned.push(id); }
      if (id === 'hat') save.hat = true; else save.trowel = id;
      applyTrowel(); persist(); refreshShop(); refreshHome();
    };
    row.appendChild(b); list.appendChild(row);
  }
}
function applyTrowel() {
  const t = TROWELS[save.trowel] || TROWELS.classic;
  noz.material.color.set(t.hue); tube.material.color.set(t.hue);
  mason.helmet.visible = save.owned.includes('hat') && save.hat !== false;
}
function startGame(m) {
  initAudio();
  ['home', 'shop', 'result', 'pause'].forEach((id) => $(id).classList.add('hidden'));
  $('hud').classList.remove('hidden');
  speedTier = Math.min(speedTier, 9);
  buildJob(m || modeForJob()); applyTrowel();
  const L = tr(); playing = true; paused = false; jobStart = performance.now();
  if (Math.random() < 0.5) setTimeout(() => { if (playing) popText(L.req[Math.floor(Math.random() * L.req.length)]); }, 400);
}
function toHome() { playing = false; paused = false; dragging = false; $('hud').classList.add('hidden'); ['result', 'pause', 'shop'].forEach((id) => $(id).classList.add('hidden')); $('home').classList.remove('hidden'); refreshHome(); nozzle.visible = false; stream.visible = false; if (pourGain) pourGain.gain.value = 0; }
$('playBtn').onclick = () => { sessionFills = 0; speedTier = 0; startGame(); };
$('nextBtn').onclick = () => startGame();
$('homeBtn').onclick = toHome; $('pauseHome').onclick = toHome;
$('pauseBtn').onclick = () => { paused = true; dragging = false; $('pauseTitle').textContent = tr().paused; $('resumeBtn').textContent = tr().resume; $('pauseHome').textContent = tr().home; $('pause').classList.remove('hidden'); };
$('resumeBtn').onclick = () => { paused = false; $('pause').classList.add('hidden'); };
$('shopBtn').onclick = () => { $('home').classList.add('hidden'); $('shop').classList.remove('hidden'); refreshShop(); };
$('shopBack').onclick = () => { $('shop').classList.add('hidden'); $('home').classList.remove('hidden'); refreshHome(); };
$('langBtn').onclick = () => { save.lang = save.lang === 'en' ? 'hi' : 'en'; persist(); refreshHome(); };
$('muteBtn').onclick = () => { save.mute = !save.mute; persist(); refreshHome(); };
$('dailyBtn').onclick = () => {
  const last = save.daily.last ? new Date(save.daily.last) : null; const now = new Date(today());
  const gapDays = last ? Math.round((now - last) / 86400000) : 99;
  save.daily.streak = gapDays <= 2 ? save.daily.streak + 1 : 1; // one grace day
  save.coins += 50 + 10 * Math.min(6, save.daily.streak - 1); save.daily.last = today(); persist(); refreshHome(); blip();
};
$('shareBtn').onclick = async () => {
  const text = tr().shareText + ' ' + location.href;
  try { if (navigator.share) await navigator.share({ title: 'Grout Bhar Denge', text }); else { await navigator.clipboard.writeText(text); $('shareBtn').textContent = tr().copied; } } catch { /* cancelled */ }
};
document.addEventListener('visibilitychange', () => { if (document.hidden && playing && !paused) $('pauseBtn').click(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !location.hostname.match(/^(localhost|127\.)/)) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------------- loop ---------------- */
function animateMason(dt, now) {
  const m = mason; m.t += dt; const g = m.g;
  const cheer = now < m.cheerUntil, talk = now < m.talkUntil;
  const aim = new THREE.Vector3().copy(hitW);
  if (playing && dragging) { const a = Math.atan2(aim.x - g.position.x, aim.z - g.position.z); g.rotation.y += (a - g.rotation.y) * Math.min(1, dt * 5) * 0; }
  m.mouth.scale.y = talk ? 0.35 + Math.abs(Math.sin(now * 0.025)) * 0.9 : 0.35;
  m.head.rotation.x = talk ? Math.sin(now * 0.02) * 0.08 : 0;
  if (cheer) {
    const k = Math.sin(now * 0.02);
    m.armL.rotation.set(0, 0, -2.6 - k * 0.3); m.armR.rotation.set(0, 0, 2.6 + k * 0.3);
    g.position.y = masonSpot.y + Math.abs(Math.sin(now * 0.012)) * 0.35; m.head.rotation.z = Math.sin(now * 0.01) * 0.1;
  } else {
    g.position.y = masonSpot.y + Math.sin(m.t * 2) * 0.02;
    m.armL.rotation.set(0.1 * Math.sin(m.t * 2), 0, -0.15);
    const working = playing && dragging;
    m.armR.rotation.set(working ? -1.2 + Math.sin(m.t * 10 * speedMult()) * 0.25 : 0.1, 0, working ? 0.5 : 0.15);
    m.head.rotation.z = 0;
  }
}
const clock = new THREE.Clock();
let frames = 0, fpsT = 0; window.__fps = 0;
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta()); const now = performance.now();
  if (!paused) {
    if (playing) { pourStep(dt); updateSegs(dt); }
    else { updateSegs(dt); }
    updateParts(dt);
    // pulsing hint
    const pulse = 0.35 + Math.sin(now * 0.006) * 0.2;
    for (const c of cracks) if (!c.done) for (const s of c.segs) if (!s.filled && !c.golden) s.dark.material.emissiveIntensity = pulse;
    animateMason(dt, now);
    if (props.car) {
      const t = props.carGo ? Math.min(1, (now - props.carGo) / 1600) : 0;
      props.car.position.x = props.carGo ? props.carHome + t * 12.5 : props.carHome;
      if (props.carGo && t >= 1) props.carGo = 0;
    }
    if (!dragging) { nozzle.visible = false; stream.visible = false; if (pourGain) pourGain.gain.value = 0; }
    // camera: gentle follow + shake
    const base = cameraPose.pos;
    const f = dragging && hasHit ? 0.12 : 0;
    camera.position.set(base.x + (hitW.x - cameraPose.look.x) * f * 0.2 + (shake > 0 ? (Math.random() - 0.5) * shake * 0.3 : 0), base.y + (shake > 0 ? (Math.random() - 0.5) * shake * 0.2 : 0), base.z);
    camera.lookAt(cameraPose.look); shake = Math.max(0, shake - dt);
    if (window.__zoomMason) { const hp = new THREE.Vector3(); mason.head.getWorldPosition(hp); camera.position.set(hp.x - 0.5, hp.y + 0.1, hp.z + 1.7); camera.lookAt(hp); }
  }
  renderer.render(scene, camera);
  frames++; fpsT += dt; if (fpsT > 1) { window.__fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; }
}
resize(); buildJob('tiles'); applyTrowel(); refreshHome(); loop();

/* ---------------- test hooks ---------------- */
window.__g = {
  get mode() { return mode; }, get save() { return save; }, get speedTier() { return speedTier; }, get sessionFills() { return sessionFills; }, get playing() { return playing; },
  start: (m) => { sessionFills = 0; speedTier = 0; startGame(m); },
  crackScreenPoints(ci) {
    const out = [];
    const c = cracks.filter((x) => !x.done)[ci || 0]; if (!c) return out;
    for (const s of c.segs) {
      const v = new THREE.Vector3(s.x, 0, s.z).applyMatrix4(board.matrixWorld).project(camera);
      out.push([(v.x + 1) / 2 * window.innerWidth, (1 - v.y) / 2 * window.innerHeight]);
    }
    return out;
  },
  zoomMason: () => { window.__zoomMason = true; }, get dragging() { return dragging; }, get hit() { return [hasHit, hitL.x, hitL.z]; }, get crackCount() { return cracks.filter((x) => !x.done).length; },
};
