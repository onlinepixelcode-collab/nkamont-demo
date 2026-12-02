// Home: exploded solar module, layer by layer, scrubbed by scroll.
import { stage, studioLights, M, THREE, RoundedBoxGeometry, cellTexture, seg, eo, lerp, pointer, fitZ } from './kit.js';

const S = stage(document.getElementById('panelCanvas'), { bg: 0x050c14, cam: [7, 6, 9], fov: 32, bloomStrength: 0.35, bloomThreshold: 0.96, env: 0.55, exposure: 0.82 });
if (S) {
  const { scene } = S;
  S.bind('panel', 5);
  studioLights(scene, { keyI: 1.7, keyPos: [5, 9, 4], hemi: 0.3 });
  const spot = new THREE.PointLight(0xffc917, 16, 30); spot.position.set(-4, 3, 4); scene.add(spot);

  const Wd = 3.4, Ln = 5.6;
  const g = new THREE.Group(); g.rotation.set(-0.15, -0.6, 0); scene.add(g);
  const mk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
  const layers = [
    mk(new THREE.BoxGeometry(Wd, 0.06, Ln), new THREE.MeshPhysicalMaterial({ color: 0xe6f1ff, roughness: 0.02, metalness: 0, transmission: 0.0, transparent: true, opacity: 0.22, clearcoat: 1, depthWrite: false })),
    mk(new THREE.BoxGeometry(Wd * 0.98, 0.03, Ln * 0.98), new THREE.MeshStandardMaterial({ color: 0xd9dccf, roughness: 0.7, transparent: true, opacity: 0.32, depthWrite: false })),
    mk(new THREE.BoxGeometry(Wd * 0.96, 0.03, Ln * 0.96), new THREE.MeshStandardMaterial({ map: cellTexture(6, 10), metalness: 0.55, roughness: 0.25 })),
    mk(new THREE.BoxGeometry(Wd * 0.98, 0.03, Ln * 0.98), new THREE.MeshStandardMaterial({ color: 0xd9dccf, roughness: 0.7, transparent: true, opacity: 0.32, depthWrite: false })),
    mk(new THREE.BoxGeometry(Wd, 0.04, Ln), M.plastic(0xc9cfd6, 0.8)),
  ];
  // aluminium frame
  const frame = new THREE.Group(); g.add(frame);
  const fm = M.alu();
  [[0, Ln / 2, Wd + 0.12, 0.14], [0, -Ln / 2, Wd + 0.12, 0.14]].forEach(([x, z, w, d]) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, 0.3, d, 2, 0.02), fm); b.position.set(x, 0, z); frame.add(b); });
  [[Wd / 2, 0], [-Wd / 2, 0]].forEach(([x, z]) => { const b = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.3, Ln, 2, 0.02), fm); b.position.set(x, 0, z); frame.add(b); });
  layers.push(frame);
  // junction box with cables + MC4 connectors
  const jb = new THREE.Group(); g.add(jb);
  const jbb = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.22, 0.6, 3, 0.05), M.plastic(0x1b1f24, 0.5)); jb.add(jbb);
  [-0.25, 0.25].forEach((x, i) => {
    const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0, 0.3), new THREE.Vector3(x * 2, -0.05, 1.0), new THREE.Vector3(x * 3, -0.1, 1.7)]), 20, 0.035, 8), M.plastic(0x111316, 0.6)); jb.add(c);
    const mc = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.35, 12), M.plastic(i ? 0xb3261e : 0x1b1f24, 0.4)); mc.rotation.x = Math.PI / 2; mc.position.set(x * 3, -0.1, 1.85); jb.add(mc);
  });
  layers.push(jb);

  const gap = [1.5, 0.95, 0.35, -0.25, -0.8, -1.35, -1.95]; // exploded y offsets
  const rest = [0.1, 0.07, 0.05, 0.03, 0.01, 0.0, -0.18];
  const rows = Array.from(document.querySelectorAll('#layerList [data-layer]'));
  const cards = Array.from(document.querySelectorAll('[data-lx]'));
  // gold outline + slide-out for the layer being described
  const pop = layers.map(() => 0), edges = layers.map(l => {
    const ms = l.isMesh ? [l] : l.children.filter(c => c.isMesh && !(c.geometry.type === 'TubeGeometry' || c.geometry.type === 'CylinderGeometry'));
    const mat = new THREE.LineBasicMaterial({ color: 0xffc917, transparent: true, opacity: 0, toneMapped: false });
    ms.forEach(m => m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25), mat)));
    return mat;
  });
  let lastK = -2;
  const ptr = pointer();
  const base = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.MeshStandardMaterial({ color: 0x0a1624, roughness: 0.9 }));
  base.rotation.x = -Math.PI / 2; base.position.y = -3; scene.add(base);
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.6, 3.62, 128), M.basicGlow(0x4a8bc7)); ring.rotation.x = -Math.PI / 2; ring.position.y = -2.99; ring.material.opacity = 0.5; scene.add(ring);

  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    const e = eo(seg(p, 0.05, 0.75));
    const k = e < 0.08 ? -1 : Math.min(rows.length - 1, Math.floor(seg(p, 0.08, 0.95) * rows.length));
    layers.forEach((l, i) => {
      pop[i] += ((i === k ? 1 : 0) - pop[i]) * Math.min(1, dt * 6);
      l.position.y = lerp(rest[i], gap[i], e);
      l.position.x = pop[i] * 0.55;
      edges[i].opacity = pop[i] * 0.9;
    });
    jb.position.z = -Ln * 0.3; jb.position.x = lerp(0, 0.6, e) + pop[6] * 0.4;
    if (k !== lastK) { lastK = k; cards.forEach(c => c.classList.toggle('on', +c.dataset.lx === k)); rows.forEach((r, i) => r.classList.toggle('now', i === k)); }
    g.rotation.y = -0.6 + p * 0.9 + ptr.x * 0.15 + Math.sin(t * 0.3) * 0.03;
    g.rotation.x = -0.15 + e * 0.28 - ptr.y * 0.08;
    const wide = S.aspect > 1.2, tall = S.aspect < 0.8;
    S.camera.position.set(fitZ(S, 7) * (tall ? 1.32 : wide ? 1.3 : 1.1), 4.5 + e * 1.4, fitZ(S, 9) * (tall ? 1.32 : wide ? 1.3 : 1.1));
    g.position.x = wide ? 1.3 : 0;
    S.camera.lookAt(wide ? 0.6 : 0, tall ? -0.6 : 0, 0);
    rows.forEach((r, i) => r.classList.toggle('ok', i <= k));
    ring.scale.setScalar(1 + Math.sin(t) * 0.01);
  });
}
