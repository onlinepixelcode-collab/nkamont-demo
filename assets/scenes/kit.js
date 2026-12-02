// Shared Three.js kit: renderer, PBR environment, bloom, materials, procedural textures, damping.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE, RoundedBoxGeometry };
const NK = window.NK || { reduced: false, onScene() {}, onTheme() {}, mobile: () => innerWidth < 900 };
export const reduced = NK.reduced;
export const isMobile = () => innerWidth < 760;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (p, a, b) => clamp((p - a) / (b - a));           // 0..1 inside [a,b]
export const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const eo = t => 1 - Math.pow(1 - t, 3);

function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }

/**
 * stage(container, opts) → { scene, camera, renderer, frame(fn), progress(name) ... }
 * Renders only while visible; damps scroll progress for smooth scrubbing.
 */
export function stage(el, o = {}) {
  if (!el) return null;
  if (!webglOK()) { el.innerHTML = '<div class="scene-fallback">3D VIEW UNAVAILABLE ON THIS DEVICE</div>'; return null; }
  const mobile = isMobile();
  const renderer = new THREE.WebGLRenderer({ antialias: !mobile, alpha: !!o.alpha, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = o.exposure || 1;
  if (o.shadows && !mobile) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
  el.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  if (o.bg !== undefined && o.bg !== null) scene.background = new THREE.Color(o.bg);
  if (o.fog) scene.fog = new THREE.FogExp2(o.fog[0], o.fog[1]);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = o.env ?? 0.6;

  const camera = new THREE.PerspectiveCamera(o.fov || 35, 1, 0.1, 400);
  camera.position.set(...(o.cam || [0, 2, 10]));

  let composer = null, bloom = null;
  if (o.bloom !== false) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), o.bloomStrength ?? 0.7, o.bloomRadius ?? 0.5, o.bloomThreshold ?? 0.82);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }
  const resize = () => {
    const w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (composer) { composer.setSize(w, h); bloom.resolution.set(w / (mobile ? 3 : 2), h / (mobile ? 3 : 2)); }
    S.aspect = w / h;
    S.dirty = true;
  };
  const fns = [];
  const S = {
    THREE, scene, camera, renderer, el, mobile, aspect: 1, t: 0, dt: 0, p: 0, target: 0, dirty: true, visible: false,
    frame(fn) { fns.push(fn); return S; },
    bind(name, damp = 6) { S.damp = damp; NK.onScene(name, v => { S.target = v; S.dirty = true; if (reduced) S.p = v; }); return S; },
    render() { composer ? composer.render() : renderer.render(scene, camera); },
    bloom,
  };
  new ResizeObserver(resize).observe(el);
  resize();
  new IntersectionObserver(e => { S.visible = e[0].isIntersecting; }, { rootMargin: '100px' }).observe(el);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!S.visible || document.hidden) return;
    S.dt = reduced ? 0 : dt; S.t += S.dt;
    const prev = S.p;
    S.p = reduced ? S.target : S.p + (S.target - S.p) * (1 - Math.exp(-(S.damp || 6) * dt));
    if (Math.abs(S.p - S.target) < 1e-4) S.p = S.target;
    if (reduced && prev === S.p && !S.dirty) return;
    fns.forEach(f => f(S));
    S.render(); S.dirty = false;
  });
  return S;
}

/* ---------------- lights ---------------- */
export function studioLights(scene, o = {}) {
  const hemi = new THREE.HemisphereLight(o.sky || 0x9cc3e6, o.ground || 0x0b1520, o.hemi ?? 0.5); scene.add(hemi);
  const key = new THREE.DirectionalLight(o.key || 0xffe2b0, o.keyI ?? 2.2); key.position.set(...(o.keyPos || [6, 10, 6])); scene.add(key);
  const rim = new THREE.DirectionalLight(0x4a8bc7, o.rimI ?? 1.4); rim.position.set(-8, 4, -6); scene.add(rim);
  if (o.shadow) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = key.shadow.camera.bottom = -12; key.shadow.camera.right = key.shadow.camera.top = 12; key.shadow.bias = -0.0005; }
  return { hemi, key, rim };
}

/* ---------------- materials (PBR) ---------------- */
export const M = {
  steel: () => new THREE.MeshStandardMaterial({ color: 0xb8c2cc, metalness: 1, roughness: 0.32 }),
  darkSteel: () => new THREE.MeshStandardMaterial({ color: 0x2a3440, metalness: 0.85, roughness: 0.4 }),
  alu: () => new THREE.MeshStandardMaterial({ color: 0xd9dee4, metalness: 1, roughness: 0.22 }),
  copper: () => new THREE.MeshStandardMaterial({ color: 0xc8794a, metalness: 1, roughness: 0.28 }),
  brass: () => new THREE.MeshStandardMaterial({ color: 0xffc917, metalness: 1, roughness: 0.3 }),
  plastic: (c = 0xf2f4f6, r = 0.45) => new THREE.MeshStandardMaterial({ color: c, metalness: 0, roughness: r }),
  paint: (c = 0xe8ecf0) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.2, roughness: 0.55 }),
  concrete: (c = 0x8f969c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0, roughness: 0.92 }),
  glass: (o = 0.18) => new THREE.MeshPhysicalMaterial({ color: 0xcfe3f5, metalness: 0, roughness: 0.04, transparent: true, opacity: o, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false }),
  glow: (c = 0x4a8bc7, i = 3) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, toneMapped: false }),
  basicGlow: (c = 0xffc917) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true }),
  line: (c = 0x4a8bc7, o = 0.8) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o }),
};

/* ---------------- procedural textures ---------------- */
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
/** Monocrystalline cell array: dark blue cells, silver fingers + busbars. */
export function cellTexture(cols = 6, rows = 10) {
  return canvasTex(cols * 128, rows * 128, (g, w, h) => {
    g.fillStyle = '#d8dde3'; g.fillRect(0, 0, w, h);
    const cw = w / cols, ch = h / rows;
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
      const px = x * cw + 3, py = y * ch + 3, s = cw - 6;
      const gr = g.createLinearGradient(px, py, px + s, py + s); gr.addColorStop(0, '#0d2140'); gr.addColorStop(.5, '#16305a'); gr.addColorStop(1, '#0a1a33');
      g.fillStyle = gr; g.beginPath(); const c = 14;
      g.moveTo(px + c, py); g.lineTo(px + s - c, py); g.lineTo(px + s, py + c); g.lineTo(px + s, py + s - c); g.lineTo(px + s - c, py + s); g.lineTo(px + c, py + s); g.lineTo(px, py + s - c); g.lineTo(px, py + c); g.fill();
      g.strokeStyle = 'rgba(200,210,225,.18)'; g.lineWidth = 1;
      for (let k = 1; k < 24; k++) { g.beginPath(); g.moveTo(px, py + k * s / 24); g.lineTo(px + s, py + k * s / 24); g.stroke(); }
      g.strokeStyle = 'rgba(220,226,235,.75)'; g.lineWidth = 3;
      for (let k = 1; k <= 3; k++) { g.beginPath(); g.moveTo(px + k * s / 4, py); g.lineTo(px + k * s / 4, py + s); g.stroke(); }
    }
  });
}
/** Building facade: window grid, with per-floor lighting drawn later via emissive map. */
export function windowTexture(cols, rows, lit = 0, seed = 1) {
  let r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  return canvasTex(cols * 32, rows * 48, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const on = (rows - 1 - y) < lit && rnd() > .12;
      const warm = rnd();
      g.fillStyle = on ? (warm > .3 ? `rgba(255,${200 + Math.floor(warm * 40)},${130 + Math.floor(warm * 60)},1)` : 'rgba(170,210,255,1)') : 'rgba(10,20,32,1)';
      g.fillRect(x * 32 + 4, y * 48 + 6, 24, 36);
    }
  });
}
export function gridTexture(color = 'rgba(74,139,199,.35)', bg = '#06101b', n = 16) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = color; g.lineWidth = 2;
    for (let i = 0; i <= n; i++) { const p = i * w / n; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
  }, [8, 8]);
}
export function labelTexture(text, o = {}) {
  return canvasTex(o.w || 512, o.h || 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = o.color || '#FFC917'; g.font = `${o.weight || 600} ${o.size || 56}px "JetBrains Mono", monospace`;
    g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.fillText(text, o.align === 'left' ? 20 : w / 2, h / 2);
  });
}

/* ---------------- helpers ---------------- */
export function tube(points, r = 0.03, mat, seg = 64) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, seg, r, 8, false);
  const m = new THREE.Mesh(g, mat); m.userData.curve = curve; m.userData.count = g.index.count;
  return m;
}
/** grow a tube along its length: t in 0..1 */
export function growTube(m, t) { m.geometry.setDrawRange(0, Math.floor(m.userData.count * clamp(t)) - (Math.floor(m.userData.count * clamp(t)) % 3)); m.visible = t > 0.001; }

/** Particles that travel along a curve (current / data). */
export function flowParticles(curve, n = 24, color = 0xffc917, size = 0.12) {
  const g = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, map: dotTex(), toneMapped: false });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false;
  pts.userData.update = (t, speed = 0.25, amount = 1) => {
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { let u = ((((i / n) + t * speed) % 1) + 1) % 1; if (!(u >= 0 && u < 1)) u = 0; curve.getPointAt(u, v); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; }
    g.attributes.position.needsUpdate = true; mat.opacity = amount; pts.visible = amount > 0.01;
  };
  return pts;
}
let _dot;
export function dotTex() {
  if (_dot) return _dot;
  _dot = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  return _dot;
}
/** Smooth camera along key positions by progress. keys: [[p, [x,y,z], [lx,ly,lz]], ...] */
export function cameraPath(camera, keys) {
  const tmpP = new THREE.Vector3(), tmpL = new THREE.Vector3();
  return (p, mx = 0, my = 0) => {
    let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
    const [a, pa, la] = keys[i], [b, pb, lb] = keys[i + 1];
    const t = ease(seg(p, a, b));
    tmpP.set(lerp(pa[0], pb[0], t), lerp(pa[1], pb[1], t), lerp(pa[2], pb[2], t));
    tmpL.set(lerp(la[0], lb[0], t), lerp(la[1], lb[1], t), lerp(la[2], lb[2], t));
    camera.position.copy(tmpP); camera.position.x += mx; camera.position.y += my;
    camera.lookAt(tmpL);
  };
}
/** pointer parallax (-1..1), damped */
export function pointer(el) {
  const s = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reduced) addEventListener('pointermove', e => { s.tx = e.clientX / innerWidth * 2 - 1; s.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  s.update = (dt) => { s.x += (s.tx - s.x) * Math.min(1, dt * 3); s.y += (s.ty - s.y) * Math.min(1, dt * 3); };
  return s;
}
/** Responsive framing: pull camera back on portrait screens. */
export const fitZ = (S, z) => z * (S.aspect < 1 ? 1 + (1 - S.aspect) * 1.1 : 1);

/** Reusable DB-board model (used by installation + compliance scenes). */
export function dbBoard(o = {}) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new RoundedBoxGeometry(4.4, 5.6, 1.1, 4, 0.08), M.paint(0xe6e9ec)); box.position.z = -0.55; g.add(box);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(4.1, 5.3, 0.05), M.darkSteel()); inner.position.z = 0.02; g.add(inner);
  const door = new THREE.Group(); door.position.set(-2.2, 0, 0.05);
  const dp = new THREE.Mesh(new RoundedBoxGeometry(4.4, 5.6, 0.08, 3, 0.04), M.paint(0xdfe3e7)); dp.position.x = 2.2; door.add(dp);
  const win = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.4, 0.02), M.glass(0.35)); win.position.set(2.2, 0.3, 0.05); door.add(win);
  const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 20), M.steel()); lock.rotation.x = Math.PI / 2; lock.position.set(4.0, 0, 0.08); door.add(lock);
  g.add(door); g.userData.door = door;
  // DIN rails + breakers
  const rails = [1.5, 0, -1.5], breakers = [];
  rails.forEach((y, r) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.18, 0.06), M.alu()); rail.position.set(0, y, 0.08); g.add(rail);
    const n = r === 0 ? 7 : 9;
    for (let i = 0; i < n; i++) {
      const isMain = r === 0 && i === 0, isEL = r === 0 && (i === 1 || i === 2), isSPD = r === 0 && i === 3;
      const w = isMain ? 0.72 : isEL ? 0.36 : 0.34;
      const x = -1.7 + (r === 0 ? [0.36, 0.95, 1.33, 1.75, 2.2, 2.6, 3.0][i] : i * 0.4 + 0.2);
      const b = new THREE.Group(); b.position.set(x, y, 0.1);
      const body = new THREE.Mesh(new RoundedBoxGeometry(w - 0.03, 0.95, 0.6, 2, 0.04), M.plastic(isSPD ? 0x2b5f8e : 0xf3f4f5, 0.4)); body.position.z = 0.3; b.add(body);
      const tog = new THREE.Mesh(new RoundedBoxGeometry(isMain ? 0.45 : 0.16, 0.22, 0.2, 2, 0.03), M.plastic(isMain ? 0xb3261e : isEL ? 0x2b5f8e : 0x20262d, 0.35)); tog.position.set(0, 0.05, 0.66); b.add(tog);
      if (isEL) { const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), M.plastic(0xffc917)); btn.rotation.x = Math.PI / 2; btn.position.set(0, -0.28, 0.62); b.add(btn); }
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.02), M.glow(0x57d58e, 0)); led.position.set(0, 0.36, 0.61); b.add(led);
      b.userData = { tog, led, row: r, home: b.position.clone() };
      g.add(b); breakers.push(b);
    }
  });
  // copper busbar + wiring
  const bus = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 0.04), M.copper()); bus.position.set(0, 2.3, 0.12); g.add(bus);
  const earth = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.08), M.brass()); earth.position.set(0.9, -2.35, 0.12); g.add(earth);
  const wires = [];
  const cols = [0xb3261e, 0x1b1f24, 0x2fa84f];
  breakers.forEach((b, i) => {
    if (i === 0) return;
    const c = cols[i % 3];
    const x = b.position.x, y = b.position.y;
    const pts = [[x, y - 0.5, 0.2], [x, y - 0.75, 0.22], [x * 0.6 + 0.4, -2.0, 0.24], [0.9 + (i % 6) * 0.12 - 0.3, -2.3, 0.2]];
    const w = tube(pts, 0.025, M.plastic(c, 0.5), 32); g.add(w); wires.push(w);
  });
  g.userData.breakers = breakers; g.userData.wires = wires;
  return g;
}
