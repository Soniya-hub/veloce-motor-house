/* ============================================================
   VELOCE — the hero car
   The body is lofted from cross-sections along its length, the
   way a car is actually surfaced: each station has its own
   width, roofline, sill, squareness and tumblehome, and the
   sections are splined together into one smooth skin.
   Nothing is downloaded. The geometry is generated here.
   ============================================================ */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const PAINTS = [
  { id:'graphite', name:'Graphite',     body:0xAEB4BB, metal:0.95, rough:0.18 },
  { id:'rust',     name:'Sienna',       body:0xBE5630, metal:0.70, rough:0.26 },
  { id:'racing',   name:'Racing green', body:0x274636, metal:0.88, rough:0.22 },
  { id:'cream',    name:'Alabaster',    body:0xE2DACA, metal:0.40, rough:0.32 },
  { id:'midnight', name:'Midnight',     body:0x223249, metal:0.92, rough:0.20 }
];

const WHEEL_R = 0.42, WHEEL_W = 0.30, TRACK = 0.78;
const AXLE_F = 1.40, AXLE_R = -1.38;

/* x, halfWidth, roof, sill, squareness, tumblehome, sill tuck */
const STATIONS = [
  [-2.14, 0.32, 0.555, 0.405, 3.0, 0.10, 0.05],
  [-2.04, 0.60, 0.660, 0.330, 3.2, 0.15, 0.10],
  [-1.80, 0.80, 0.740, 0.272, 3.6, 0.19, 0.14],
  [-1.45, 0.900, 0.840, 0.232, 4.0, 0.23, 0.16],
  [-1.10, 0.895, 0.960, 0.212, 4.2, 0.31, 0.16],
  [-0.60, 0.880, 1.078, 0.202, 4.2, 0.41, 0.16],
  [-0.10, 0.874, 1.128, 0.200, 4.2, 0.45, 0.16],
  [ 0.40, 0.874, 1.088, 0.200, 4.2, 0.43, 0.16],
  [ 0.80, 0.880, 0.940, 0.202, 4.0, 0.35, 0.16],
  [ 1.15, 0.890, 0.822, 0.212, 4.0, 0.25, 0.16],
  [ 1.50, 0.900, 0.770, 0.222, 4.2, 0.20, 0.16],
  [ 1.85, 0.840, 0.718, 0.250, 3.8, 0.16, 0.12],
  [ 2.10, 0.700, 0.642, 0.292, 3.4, 0.12, 0.08],
  [ 2.22, 0.44, 0.560, 0.360, 3.0, 0.10, 0.05]
];

const RING = 56, SPAN = 150;      // ring points, stations after splining
const GLASS_LOW = 0.58, GLASS_HIGH = 0.92, GLASS_BACK = -1.62, GLASS_FRONT = 1.04;

export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

const ss = THREE.MathUtils.smoothstep;
const sp = (v, t) => new THREE.CatmullRomCurve3(
  v.map((y, i) => new THREE.Vector3(i / (v.length - 1), y, 0)), false, 'catmullrom', 0.5
).getPoint(t).y;

function splines() {
  const cols = i => STATIONS.map(s => s[i]);
  return { x: cols(0), w: cols(1), t: cols(2), b: cols(3), n: cols(4), tb: cols(5), tk: cols(6) };
}

/* one cross-section: a superellipse, narrowed toward the roof and tucked at the sill */
function section(w, yT, yB, n, tumble, tuck) {
  const pts = [];
  const cy = (yT + yB) / 2, ry = (yT - yB) / 2, p = 2 / n;
  for (let i = 0; i < RING; i++) {
    const a = (i / RING) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const y = cy + ry * Math.sign(sa) * Math.pow(Math.abs(sa), p);
    let z = w * Math.sign(ca) * Math.pow(Math.abs(ca), p);
    const hN = ry === 0 ? 0.5 : (y - yB) / (yT - yB);
    z *= 1 - tumble * ss(hN, 0.46, 1.0);
    z *= 1 - tuck * (1 - ss(hN, 0.0, 0.24));
    pts.push([y, z, hN]);
  }
  return pts;
}

function bodyGeometry() {
  const S = splines();
  const pos = [], idx = [], paintTris = [], glassTris = [];
  const rows = [];

  for (let j = 0; j < SPAN; j++) {
    const t = j / (SPAN - 1);
    const x  = sp(S.x, t), w = sp(S.w, t), yT = sp(S.t, t), yB = sp(S.b, t);
    const n  = sp(S.n, t), tb = sp(S.tb, t), tk = sp(S.tk, t);
    const ring = section(Math.max(w, 0.01), yT, yB, Math.max(n, 2), tb, tk);
    const base = pos.length / 3;
    for (const [y, z] of ring) pos.push(x, y, z);
    rows.push({ base, x, ring });
  }

  for (let j = 0; j < SPAN - 1; j++) {
    const a = rows[j], b = rows[j + 1];
    for (let i = 0; i < RING; i++) {
      const i2 = (i + 1) % RING;
      const v00 = a.base + i, v01 = a.base + i2, v10 = b.base + i, v11 = b.base + i2;
      const hN = (a.ring[i][2] + b.ring[i][2]) / 2;
      const xm = (a.x + b.x) / 2;
      const isGlass = hN > GLASS_LOW && hN < GLASS_HIGH && xm > GLASS_BACK && xm < GLASS_FRONT;
      (isGlass ? glassTris : paintTris).push(v00, v10, v11, v00, v11, v01);
    }
  }

  // close the nose and the tail with a fan
  for (const [row, flip] of [[rows[0], true], [rows[SPAN - 1], false]]) {
    let cy = 0, cz = 0;
    for (const [y, z] of row.ring) { cy += y; cz += z; }
    const c = pos.length / 3;
    pos.push(row.x, cy / RING, cz / RING);
    for (let i = 0; i < RING; i++) {
      const i2 = (i + 1) % RING;
      paintTris.push(flip ? row.base + i2 : row.base + i, flip ? row.base + i : row.base + i2, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex([...paintTris, ...glassTris]);
  geo.addGroup(0, paintTris.length, 0);
  geo.addGroup(paintTris.length, glassTris.length, 1);
  geo.computeVertexNormals();
  return geo;
}

function wheel() {
  const g = new THREE.Group();
  const tyre = new THREE.Mesh(
    new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, WHEEL_W, 52, 1),
    new THREE.MeshStandardMaterial({ color: 0x15161A, roughness: 0.9, metalness: 0.05 })
  );
  tyre.rotation.x = Math.PI / 2;
  g.add(tyre);

  const rim = new THREE.MeshStandardMaterial({ color: 0xC6CAD0, roughness: 0.15, metalness: 1, envMapIntensity: 2 });
  const dish = new THREE.MeshStandardMaterial({ color: 0x17191D, roughness: 0.45, metalness: 0.7 });

  for (const side of [1, -1]) {
    const z = side * (WHEEL_W / 2 + 0.004);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R * 0.74, WHEEL_R * 0.74, 0.02, 44), dish);
    face.rotation.x = Math.PI / 2;
    face.position.z = z - side * 0.03;
    g.add(face);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_R * 0.75, 0.024, 10, 48), rim);
    lip.position.z = z;
    g.add(lip);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const s = new THREE.Mesh(new THREE.BoxGeometry(WHEEL_R * 0.66, 0.044, 0.026), rim);
      s.rotation.z = a;
      s.position.set(Math.cos(a) * WHEEL_R * 0.37, Math.sin(a) * WHEEL_R * 0.37, z - side * 0.006);
      g.add(s);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 22), rim);
    hub.rotation.x = Math.PI / 2;
    hub.position.z = z + side * 0.012;
    g.add(hub);
  }
  return g;
}

function buildCar() {
  const car = new THREE.Group();

  const paint = new THREE.MeshStandardMaterial({
    color: new THREE.Color(PAINTS[0].body),
    metalness: PAINTS[0].metal, roughness: PAINTS[0].rough,
    envMapIntensity: 1.8
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0C1116, metalness: 0.25, roughness: 0.06,
    envMapIntensity: 2.8, clearcoat: 1, clearcoatRoughness: 0.04
  });

  car.add(new THREE.Mesh(bodyGeometry(), [paint, glass]));

  const archMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.75, metalness: 0.2 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0C0D0F, roughness: 0.78, metalness: 0.2, envMapIntensity: 0.35 });

  for (const x of [AXLE_F, AXLE_R]) {
    for (const z of [TRACK, -TRACK]) {
      const w = wheel();
      w.position.set(x, WHEEL_R, z);
      car.add(w);

      // the arch lip sits in the side plane, arcing over the top of the wheel
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(WHEEL_R + 0.035, 0.028, 10, 44, Math.PI * 1.05),
        archMat
      );
      arch.position.set(x, WHEEL_R, z > 0 ? TRACK - 0.055 : -TRACK + 0.055);
      arch.rotation.z = -Math.PI * 0.025;
      car.add(arch);
    }
  }

  // a shallow splitter tucked under the nose, and a diffuser under the tail
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.028, 1.12), trimMat);
  splitter.position.set(1.84, 0.185, 0);
  car.add(splitter);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 1.02), trimMat);
  diffuser.position.set(-1.84, 0.255, 0);
  car.add(diffuser);

  const head = new THREE.MeshStandardMaterial({
    color: 0xF4F1EA, emissive: 0xFFEBC9, emissiveIntensity: 1.3, roughness: 0.18, metalness: 0.1
  });
  for (const z of [0.46, -0.46]) {
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.17, 4, 12), head);
    l.rotation.x = Math.PI / 2;
    l.rotation.z = Math.PI / 2;
    l.position.set(2.045, 0.545, z);
    car.add(l);
  }
  const tail = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.026, 0.80, 4, 12),
    new THREE.MeshStandardMaterial({ color: 0x7C1E13, emissive: 0xC43A2A, emissiveIntensity: 1.1, roughness: 0.3 })
  );
  tail.rotation.x = Math.PI / 2;
  tail.position.set(-2.075, 0.585, 0);
  car.add(tail);

  return { car, paint };
}

function gradientBackground() {
  const c = document.createElement('canvas');
  c.width = 8; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#272420'); g.addColorStop(0.58, '#181612'); g.addColorStop(1, '#0D0C0A');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 8, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function contactShadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
  g.addColorStop(0, 'rgba(0,0,0,0.66)');
  g.addColorStop(0.46, 'rgba(0,0,0,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 3.3),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.004;
  return m;
}

export function mountCar(canvas, { onReady } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = gradientBackground();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 2, 0.1, 100);
  camera.position.set(5.55, 1.62, 5.35);

  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(4.5, 7, 3.5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd4a4, 2.6);
  rim.position.set(-6, 3.4, -4.5); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xa6c0dc, 1.2);
  fill.position.set(-2.5, 1.5, 6); scene.add(fill);
  scene.add(new THREE.AmbientLight(0xffffff, 0.26));

  const { car, paint } = buildCar();
  scene.add(car);
  scene.add(contactShadow());

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = 0.80;
  controls.maxPolarAngle = 1.46;
  controls.target.set(0, 0.50, 0);
  controls.autoRotate = false;

  /* The car turns with the page: scrolling past the stage sweeps it through
     about 90 degrees, and it keeps a slow drift when the page is still. */
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let drift = 0, dragging = false, scrollRot = 0;
  canvas.addEventListener('pointerdown', () => { dragging = true; });
  addEventListener('pointerup', () => { dragging = false; });

  function readScroll() {
    const r = canvas.getBoundingClientRect();
    const p = (innerHeight - r.top) / (innerHeight + r.height);
    scrollRot = (Math.min(1, Math.max(0, p)) - 0.5) * 1.55;
  }
  readScroll();
  addEventListener('scroll', readScroll, { passive: true });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // on a wide hero the car is pushed right of centre, clear of the headline
    const shift = w > 820 ? w * 0.13 : 0;
    if (shift) camera.setViewOffset(w, h, -shift, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  let running = true, last = performance.now();
  (function loop(now) {
    if (!running) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, ((now || performance.now()) - last) / 1000);
    last = now || performance.now();
    if (!dragging && !reduced) drift += dt * 0.13;
    car.rotation.y = drift + scrollRot;
    controls.update();
    renderer.render(scene, camera);
  })();

  function thumbnails(specs) {
    const sW = canvas.width, sH = canvas.height;
    const sPos = camera.position.clone(), sAsp = camera.aspect, sFov = camera.fov;
    const sCol = paint.color.getHex(), sM = paint.metalness, sR = paint.roughness;
    const out = [];
    const sRot = car.rotation.y;
    car.rotation.y = 0;
    camera.clearViewOffset();
    renderer.setSize(900, 675, false);
    camera.aspect = 4 / 3;
    for (const s of specs) {
      const p = PAINTS.find(x => x.id === s.paint) || PAINTS[0];
      paint.color.setHex(p.body); paint.metalness = p.metal; paint.roughness = p.rough;
      camera.fov = s.fov || 30;
      camera.position.set(...s.cam);
      camera.lookAt(0, 0.54, 0);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      out.push(renderer.domElement.toDataURL('image/jpeg', 0.9));
    }
    car.rotation.y = sRot;
    paint.color.setHex(sCol); paint.metalness = sM; paint.roughness = sR;
    camera.position.copy(sPos); camera.aspect = sAsp; camera.fov = sFov;
    camera.updateProjectionMatrix();
    renderer.setSize(sW, sH, false);
    resize();
    return out;
  }

  function setPaint(id) {
    const p = PAINTS.find(x => x.id === id);
    if (!p) return;
    paint.color.setHex(p.body);
    paint.metalness = p.metal;
    paint.roughness = p.rough;
  }

  onReady && onReady({ thumbnails, setPaint });
  return { setPaint, thumbnails, stop() { running = false; } };
}

/* A single wheel, turning on its axis: the collection page's 3D moment. */
export function mountWheel(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(1.35, 0.55, 1.6);
  camera.lookAt(0, 0, 0);

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(3, 5, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd4a4, 1.8);
  rim.position.set(-4, 2, -3); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));

  const w = wheel();
  scene.add(w);

  function resize() {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return;
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = performance.now(), running = true;
  (function loop(now) {
    if (!running) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, ((now || performance.now()) - t) / 1000);
    t = now || performance.now();
    if (!reduced) w.rotation.z -= dt * 0.75;
    renderer.render(scene, camera);
  })();

  return { stop() { running = false; } };
}

export { PAINTS };
