// Hazloc: a storage tank and valve; vapour release grows Zone 0 / 1 / 2 envelopes; Ex-rated equipment is placed outside.
import { stage, studioLights, M, THREE, RoundedBoxGeometry, gridTexture, dotTex, seg, eo, lerp, pointer, fitZ } from './kit.js';

const S = stage(document.getElementById('sceneGL'), { bg: 0x050c14, cam: [10, 6, 12], fov: 34, bloomStrength: 0.55, bloomThreshold: 0.85, env: 0.7 });
if (S) {
  const { scene } = S;
  S.bind('hazloc', 5);
  studioLights(scene, { keyI: 2.2, hemi: 0.4 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: gridTexture('rgba(74,139,199,.25)', '#0a1520', 12), roughness: 0.9 }));
  ground.material.map.repeat.set(6, 6); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const tank = new THREE.Group(); scene.add(tank);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 4, 48), M.paint(0xdfe4e9)); shell.position.y = 2; tank.add(shell);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.8, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.paint(0xdfe4e9)); dome.scale.y = 0.35; dome.position.y = 4; tank.add(dome);
  for (let i = 0; i < 3; i++) { const band = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.04, 8, 64), M.darkSteel()); band.rotation.x = Math.PI / 2; band.position.y = 0.8 + i * 1.3; tank.add(band); }
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(1.8, 0.8, 0), new THREE.Vector3(3, 0.8, 0), new THREE.Vector3(3.5, 0.8, 0.5), new THREE.Vector3(6, 0.8, 0.5)]), 40, 0.12, 12), M.steel()); scene.add(pipe);
  const valve = new THREE.Group(); valve.position.set(3.5, 0.8, 0.5); scene.add(valve);
  valve.add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 16), M.paint(0xb3261e)));
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 32), M.paint(0xe0a63a)); wheel.position.y = 0.45; wheel.rotation.x = Math.PI / 2; valve.add(wheel);
  // zone envelopes
  const zmat = (c, o) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.3, depthWrite: false, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.25 });
  const z0 = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), zmat(0xb3261e, 0.35)); z0.position.copy(valve.position); scene.add(z0);
  const z1 = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), zmat(0xe0a63a, 0.2)); z1.position.copy(valve.position); scene.add(z1);
  const z2 = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), zmat(0x4a8bc7, 0.13)); z2.position.set(3.5, 0, 0.5); scene.add(z2);
  const ringM = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8 });
  const rings = [0xb3261e, 0xe0a63a, 0x4a8bc7].map(c => { const r = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 96), ringM(c)); r.rotation.x = -Math.PI / 2; r.position.set(3.5, 0.02, 0.5); scene.add(r); return r; });
  // vapour particles
  const N = 260, vg = new THREE.BufferGeometry(), vp = new Float32Array(N * 3), seeds = Array.from({ length: N }, () => [Math.random(), Math.random(), Math.random()]);
  vg.setAttribute('position', new THREE.BufferAttribute(vp, 3));
  const vap = new THREE.Points(vg, new THREE.PointsMaterial({ color: 0xffc89a, size: 0.18, map: dotTex(), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(vap);
  // Ex-rated equipment: light fitting and junction box placed outside zones
  const exLight = new THREE.Group(); exLight.position.set(-3, 0, 4); scene.add(exLight);
  exLight.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4, 8), M.darkSteel())); exLight.children[0].position.y = 2;
  const lamp = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.35, 0.5, 2, 0.05), M.paint(0x2b5f8e)); lamp.position.y = 4; exLight.add(lamp);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), M.basicGlow(0xffe2b0)); glow.rotation.x = Math.PI / 2; glow.position.y = 3.81; exLight.add(glow);
  const ptr = pointer();
  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    const g0 = eo(seg(p, 0.08, 0.3)), g1 = eo(seg(p, 0.28, 0.5)), g2 = eo(seg(p, 0.48, 0.7));
    z0.scale.setScalar(0.01 + g0 * 1.0); z1.scale.setScalar(0.01 + g1 * 2.6); z2.scale.set(0.01 + g2 * 5, 0.01 + g2 * 3, 0.01 + g2 * 5);
    rings[0].scale.setScalar(0.01 + g0); rings[1].scale.setScalar(0.01 + g1 * 2.6); rings[2].scale.setScalar(0.01 + g2 * 5);
    rings.forEach((r, i) => r.material.opacity = [g0, g1, g2][i] * 0.8);
    const rel = seg(p, 0.04, 0.2);
    for (let i = 0; i < N; i++) {
      const [a, b, c] = seeds[i]; const u = (b + t * 0.15 * (0.5 + c)) % 1, r = u * (0.5 + g1 * 2.4);
      vp[i * 3] = 3.5 + Math.cos(a * 6.28 + t * 0.2) * r; vp[i * 3 + 1] = 0.8 + u * 1.6 * c; vp[i * 3 + 2] = 0.5 + Math.sin(a * 6.28 + t * 0.2) * r;
    }
    vg.attributes.position.needsUpdate = true; vap.material.opacity = rel * 0.55;
    wheel.rotation.z = t * 0.5;
    const eq = seg(p, 0.75, 0.9); exLight.position.y = lerp(3, 0, eo(eq)); exLight.visible = eq > 0.01; glow.material.opacity = eq;
    S.camera.position.set(fitZ(S, 10) * Math.cos(p * 0.8) + ptr.x, 6 + p * 3 - ptr.y * 0.5, fitZ(S, 12) * Math.sin(0.9 + p * 0.5));
    S.camera.lookAt(2, 1, 0.5);
  });
}
