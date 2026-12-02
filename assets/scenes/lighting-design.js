// Lighting Design: wireframe room → fixture layout → beam calculation → fully rendered space.
import { stage, studioLights, M, THREE, RoundedBoxGeometry, seg, eo, lerp, pointer, fitZ } from './kit.js';

const S = stage(document.getElementById('sceneGL'), { bg: 0x050c14, cam: [10, 7, 11], fov: 36, bloomStrength: 0.7, bloomThreshold: 0.8, env: 0.5 });
if (S) {
  const { scene } = S;
  S.bind('lighting-design', 5);
  const L = studioLights(scene, { keyI: 0.6, hemi: 0.2 });
  const W = 12, D = 9, H = 3.4;
  const room = new THREE.Group(); scene.add(room);
  const solid = [];
  const add = (geo, mat, pos, rot) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); if (rot) m.rotation.set(...rot); room.add(m); solid.push(m); m.material.transparent = true; return m; };
  const floor = add(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: 0x8a7a68, roughness: 0.45, metalness: 0.05 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  add(new THREE.PlaneGeometry(W, H), M.paint(0xe9e6e0), [0, H / 2, -D / 2]);
  add(new THREE.PlaneGeometry(D, H), M.paint(0xdcd8d0), [-W / 2, H / 2, 0], [0, Math.PI / 2, 0]);
  const ceil = add(new THREE.PlaneGeometry(W, D), M.paint(0xf2f2f0), [0, H, 0], [Math.PI / 2, 0, 0]);
  // furniture: desks + shelves (retail/office hybrid)
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { add(new RoundedBoxGeometry(2.2, 0.08, 1.0, 2, 0.02), M.plastic(0xf4f1ea, 0.4), [-3.5 + i * 3.5, 0.75, -1.5 + j * 3]); add(new THREE.BoxGeometry(0.06, 0.75, 0.9), M.darkSteel(), [-4.5 + i * 3.5, 0.37, -1.5 + j * 3]); add(new THREE.BoxGeometry(0.06, 0.75, 0.9), M.darkSteel(), [-2.5 + i * 3.5, 0.37, -1.5 + j * 3]); }
  add(new RoundedBoxGeometry(5, 2.2, 0.5, 2, 0.04), M.plastic(0x2b5f8e, 0.5), [1, 1.1, -D / 2 + 0.3]);
  // wireframe overlay
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, H, D)), new THREE.LineBasicMaterial({ color: 0x4a8bc7, transparent: true }));
  edges.position.y = H / 2; scene.add(edges);
  const gridH = new THREE.GridHelper(W, 12, 0x4a8bc7, 0x1e3a56); gridH.material.transparent = true; gridH.position.y = 0.01; scene.add(gridH);
  // fixtures (downlights) + beams + lights
  const fixtures = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const x = -4.5 + i * 3, z = -3 + j * 3;
    const f = new THREE.Group(); f.position.set(x, H - 0.02, z); scene.add(f);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 24), M.alu()); f.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffe9c8, emissiveIntensity: 0, toneMapped: false })); lens.rotation.x = Math.PI / 2; lens.position.y = -0.03; f.add(lens);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(Math.tan(0.52) * H, H, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc917, transparent: true, opacity: 0, wireframe: false, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.y = -H / 2; f.add(beam);
    const beamW = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.ConeGeometry(Math.tan(0.52) * H, H, 12, 1, true)), new THREE.LineBasicMaterial({ color: 0xffc917, transparent: true, opacity: 0 })); beamW.position.y = -H / 2; f.add(beamW);
    let light = null;
    if ((i + j) % 2 === 0) { light = new THREE.SpotLight(0xffe9c8, 0, 10, 0.75, 0.5, 1.5); light.position.set(x, H - 0.05, z); light.target.position.set(x, 0, z); scene.add(light, light.target); }
    fixtures.push({ f, lens, beam, beamW, light, d: Math.hypot(x, z) });
  }
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, map: (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 384; const g = c.getContext('2d'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const r = g.createRadialGradient(64 + i * 128, 64 + j * 128, 0, 64 + i * 128, 64 + j * 128, 90); r.addColorStop(0, 'rgba(255, 201, 23,.9)'); r.addColorStop(1, 'rgba(255, 201, 23,0)'); g.fillStyle = r; g.fillRect(0, 0, 512, 384); } const t = new THREE.CanvasTexture(c); return t; })() }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.02; scene.add(pool);
  const ptr = pointer();
  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    const model = seg(p, 0.0, 0.25), layout = seg(p, 0.25, 0.48), calc = seg(p, 0.48, 0.72), render = eo(seg(p, 0.72, 0.95));
    solid.forEach(m => { m.material.opacity = 0.08 + render * 0.92; m.material.depthWrite = render > 0.5; });
    ceil.visible = render > 0.98 && false;
    edges.material.opacity = 1 - render * 0.85; gridH.material.opacity = (1 - render) * 0.8;
    fixtures.forEach((x, i) => {
      const s = eo(seg(layout, i / fixtures.length * 0.7, i / fixtures.length * 0.7 + 0.3));
      x.f.scale.setScalar(Math.max(0.001, s));
      x.beamW.material.opacity = calc * (1 - render) * 0.8;
      x.beam.material.opacity = calc * 0.08 + render * 0.05;
      x.lens.material.emissiveIntensity = calc * 2 + render * 4;
      if (x.light) x.light.intensity = render * 40;
    });
    pool.material.opacity = calc * (1 - render) * 0.7;
    L.hemi.intensity = 0.2 + render * 0.3;
    S.camera.position.set(fitZ(S, lerp(12, 7, render)) + ptr.x * 0.7, lerp(10, 2.6, eo(seg(p, 0.1, 0.95))) - ptr.y * 0.3, fitZ(S, lerp(12, 8, render)));
    S.camera.lookAt(0, lerp(0, 1.2, render), 0);
  });
}
