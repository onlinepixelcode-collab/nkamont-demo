// Services overview: eight engineered objects orbit a glowing core; scroll brings each to the front.
import { stage, studioLights, M, THREE, RoundedBoxGeometry, cellTexture, seg, ease, lerp, pointer, fitZ } from './kit.js';

const S = stage(document.getElementById('sceneGL'), { bg: 0x050c14, cam: [0, 2.5, 14], fov: 34, bloomStrength: 0.8, bloomThreshold: 0.75, env: 0.7 });
if (S) {
  const { scene } = S;
  S.bind('orbit', 5);
  studioLights(scene, { keyI: 2.2, hemi: 0.35 });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 3), M.glow(0xffc917, 2.2)); scene.add(core);
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), new THREE.MeshBasicMaterial({ color: 0x4a8bc7, wireframe: true, transparent: true, opacity: 0.25 })); scene.add(shell);

  const mk = [
    () => { const g = new THREE.Group(); const b = new THREE.Mesh(new RoundedBoxGeometry(1.2, 1.5, 0.4, 3, 0.05), M.paint(0xe6e9ec)); g.add(b); for (let i = 0; i < 5; i++) { const br = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.38, 0.2, 2, 0.02), M.plastic(i ? 0xf3f4f5 : 0xb3261e)); br.position.set(-0.4 + i * 0.2, 0.2, 0.25); g.add(br); } return g; },
    () => { const g = new THREE.Group(); const s = new THREE.Shape(); s.moveTo(0, 0.8); s.lineTo(0.65, 0.55); s.lineTo(0.6, -0.2); s.quadraticCurveTo(0.4, -0.7, 0, -0.9); s.quadraticCurveTo(-0.4, -0.7, -0.6, -0.2); s.lineTo(-0.65, 0.55); s.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04 }), M.steel()); m.position.z = -0.1; g.add(m); const ck = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 24, Math.PI * 1.2), M.glow(0x57d58e, 2)); ck.position.z = 0.2; g.add(ck); return g; },
    () => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 1.7), new THREE.MeshStandardMaterial({ map: cellTexture(4, 6), metalness: .5, roughness: .25 })); p.rotation.x = 1.0; g.add(p); const f = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.78), M.alu()); f.rotation.x = 1.0; f.position.z = -0.03; f.scale.set(1, 0.6, 1); g.add(f); return g; },
    () => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.3, 32), M.paint(0xd6dce2)); g.add(t); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.paint(0xd6dce2)); cap.position.y = 0.65; g.add(cap); const z = new THREE.Mesh(new THREE.SphereGeometry(1.0, 32, 16), new THREE.MeshBasicMaterial({ color: 0xe0a63a, transparent: true, opacity: 0.12, depthWrite: false })); g.add(z); return g; },
    () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 16), M.glow(0xffd28a, 2.5)); g.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.4, 24), M.alu()); n.position.y = -0.5; g.add(n); return g; },
    () => { const g = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.35, 0.3, 32), M.darkSteel()); g.add(h); const beam = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.5, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc917, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = -0.9; g.add(beam); return g; },
    () => { const g = new THREE.Group(); [0.9, 1.3, 1.7, 0.6].forEach((w, i) => { const bar = new THREE.Mesh(new RoundedBoxGeometry(w, 0.22, 0.22, 2, 0.04), i === 2 ? M.brass() : M.steel()); bar.position.set(w / 2 - 0.8 + i * 0.1, 0.5 - i * 0.32, 0); g.add(bar); }); return g; },
    () => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.8, 8), M.steel()); g.add(p); for (let i = 0; i < 3; i++) { const a = i * 2.09; const ant = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.6, 0.06, 2, 0.02), M.plastic(0xeef1f4)); ant.position.set(Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.2); ant.rotation.y = -a; g.add(ant); } return g; },
  ];
  const R = 4.6, items = mk.map((f, i) => { const o = f(); o.scale.setScalar(1.2); scene.add(o); return o; });
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(R, 0.01, 6, 200), new THREE.MeshBasicMaterial({ color: 0x4a8bc7, transparent: true, opacity: 0.35 })); orbit.rotation.x = Math.PI / 2; scene.add(orbit);
  const ptr = pointer();
  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    const sel = p * 7.999, rot = -sel / 8 * Math.PI * 2;
    items.forEach((o, i) => {
      const a = i / 8 * Math.PI * 2 + rot + Math.PI / 2;
      o.position.set(Math.cos(a) * R, Math.sin(t * 0.8 + i) * 0.12, Math.sin(a) * R);
      const front = Math.max(0, Math.sin(a));
      o.scale.setScalar(0.8 + front * front * 0.9);
      o.rotation.y = t * 0.4 + i;
    });
    core.rotation.y = t * 0.2; shell.rotation.y = -t * 0.1; shell.rotation.x = t * 0.07;
    core.material.emissiveIntensity = 1.8 + Math.sin(t * 2) * 0.3;
    S.camera.position.set(ptr.x * 1.2 + (S.aspect > 1 ? -2 : 0), 3 - ptr.y * 0.6, fitZ(S, 13));
    S.camera.lookAt(S.aspect > 1 ? -2.5 : 0, 0, 0);
  });
}
