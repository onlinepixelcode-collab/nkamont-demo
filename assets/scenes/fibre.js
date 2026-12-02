// Telecommunication: a fibre cable separates into its layers; light pulses race down the glass core.
import { stage, studioLights, M, THREE, seg, eo, lerp, pointer, fitZ, dotTex } from './kit.js';

const S = stage(document.getElementById('sceneGL'), { bg: 0x03070d, cam: [6, 3, 9], fov: 32, bloomStrength: 1.1, bloomThreshold: 0.6, env: 0.6 });
if (S) {
  const { scene } = S;
  S.bind('fibre', 5);
  studioLights(scene, { keyI: 2, hemi: 0.3 });
  const g = new THREE.Group(); g.rotation.set(0.25, -0.75, 0); scene.add(g);
  const LEN = 14;
  const cyl = (r, len, mat, open) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 64, 1, open), mat); m.rotation.z = Math.PI / 2; return m; };
  const jacket = cyl(0.9, LEN, new THREE.MeshStandardMaterial({ color: 0xe0a63a, roughness: 0.55 }));
  const strength = new THREE.Group();
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const s = cyl(0.06, LEN, new THREE.MeshStandardMaterial({ color: 0xf2d98a, roughness: 0.9 })); s.position.set(0, Math.cos(a) * 0.62, Math.sin(a) * 0.62); strength.add(s); }
  const buffer = cyl(0.45, LEN, new THREE.MeshStandardMaterial({ color: 0x2b5f8e, roughness: 0.35, metalness: 0.1 }));
  const cladding = cyl(0.22, LEN, new THREE.MeshPhysicalMaterial({ color: 0xcfe3f5, roughness: 0.02, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false }));
  const core = cyl(0.07, LEN, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x9cc8ff, emissiveIntensity: 2, toneMapped: false }));
  const layers = [jacket, strength, buffer, cladding, core];
  layers.forEach(l => g.add(l));
  // pulses
  const N = 40, pg = new THREE.BufferGeometry(), pp = new Float32Array(N * 3); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pulses = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.6, map: dotTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); g.add(pulses);
  // backdrop: rack of glowing ports far behind
  const rack = new THREE.Group(); rack.position.set(0, 0, -12); scene.add(rack);
  for (let i = 0; i < 48; i++) { const led = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.06), M.basicGlow(i % 5 ? 0x57d58e : 0xffc917)); led.position.set(-6 + (i % 24) * 0.5, -1 + Math.floor(i / 24) * 0.6, 0); rack.add(led); }
  const ptr = pointer();
  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    const e = eo(seg(p, 0.08, 0.8));
    // each layer is peeled back progressively from the front end
    layers.forEach((l, i) => {
      const cut = e * (5 - i) * 1.2;
      l.scale.set(1, 1, 1);
      l.position.x = -cut / 2;
      if (l.isGroup) l.children.forEach(c => { c.scale.y = (LEN - cut) / LEN; }); else l.scale.y = (LEN - cut) / LEN;
    });
    for (let i = 0; i < N; i++) { const u = ((i / N) + t * 0.45) % 1; pp[i * 3] = -LEN / 2 + u * LEN - e * 0; pp[i * 3 + 1] = 0; pp[i * 3 + 2] = 0; }
    pg.attributes.position.needsUpdate = true;
    core.material.emissiveIntensity = 1.6 + Math.sin(t * 6) * 0.4;
    g.rotation.y = -0.75 + p * 0.5 + ptr.x * 0.1;
    S.camera.position.set(lerp(6, 8, e), 3 - ptr.y * 0.3, fitZ(S, lerp(9, 7.5, e)));
    S.camera.lookAt(lerp(0, 2.5, e), 0, 0);
    rack.children.forEach((c, i) => { c.material.opacity = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)); });
  });
}
