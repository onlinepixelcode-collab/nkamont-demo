// Illumination: a dark warehouse; high-bay banks switch on row by row; a lux heat-grid on the floor fills to target.
import { stage, studioLights, M, THREE, RoundedBoxGeometry, seg, eo, lerp, pointer, fitZ } from './kit.js';

const S = stage(document.getElementById('sceneGL'), { bg: 0x030810, cam: [14, 8, 16], fov: 34, bloomStrength: 1.0, bloomThreshold: 0.7, env: 0.15, exposure: 1.1 });
if (S) {
  const { scene } = S;
  S.bind('illumination', 5);
  const amb = studioLights(scene, { keyI: 0.15, hemi: 0.08, rimI: 0.3 });
  const W = 20, D = 14, H = 7;
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.7, metalness: 0.05 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), M.concrete(0x6b747d)); back.position.set(0, H / 2, -D / 2); scene.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(D, H), M.concrete(0x5e6770)); side.rotation.y = Math.PI / 2; side.position.set(-W / 2, H / 2, 0); scene.add(side);
  // racking
  const rackM = new THREE.MeshStandardMaterial({ color: 0x2b5f8e, metalness: 0.6, roughness: 0.4 }), beamM = new THREE.MeshStandardMaterial({ color: 0xe0a63a, metalness: 0.5, roughness: 0.5 });
  const boxM = new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.9 });
  [-5, 0, 5].forEach(x => {
    for (let z = -5; z <= 5; z += 2.5) [-0.6, 0.6].forEach(dx => { const u = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5, 0.1), rackM); u.position.set(x + dx, 2.5, z); scene.add(u); });
    [1.2, 2.6, 4].forEach(y => { [-0.6, 0.6].forEach(dx => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 10.2), beamM); b.position.set(x + dx, y, 0); scene.add(b); }); for (let z = -4.5; z <= 4.5; z += 1.5) { const bx = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.9, 1.2, 1, 0.03), boxM); bx.position.set(x, y + 0.55, z); scene.add(bx); } });
  });
  // high-bay fittings: 4 banks along x
  const banks = [];
  for (let b = 0; b < 4; b++) {
    const group = { fittings: [], lights: [], level: 0 };
    const z = -5.25 + b * 3.5;
    for (let i = 0; i < 4; i++) {
      const x = -7.5 + i * 5;
      const f = new THREE.Group(); f.position.set(x, H - 0.4, z); scene.add(f);
      const hous = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.25, 32), M.darkSteel()); f.add(hous);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.48, 32), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xfff3dc, emissiveIntensity: 0, toneMapped: false })); lens.rotation.x = Math.PI / 2; lens.position.y = -0.13; f.add(lens);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, H - 0.6, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); cone.position.y = -(H - 0.6) / 2; f.add(cone);
      group.fittings.push({ lens, cone });
      if (i % 2 === 0) { const l = new THREE.SpotLight(0xfff1d6, 0, 14, 1.0, 0.6, 1.4); l.position.set(x + 2.5, H - 0.5, z); l.target.position.set(x + 2.5, 0, z); scene.add(l, l.target); group.lights.push(l); }
    }
    banks.push(group);
  }
  // lux heat grid
  const CX = 20, CZ = 14, cells = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.92, 0.92), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }), CX * CZ);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), col = new THREE.Color();
  for (let x = 0; x < CX; x++) for (let z = 0; z < CZ; z++) { m4.compose(new THREE.Vector3(-W / 2 + 0.5 + x, 0.02, -D / 2 + 0.5 + z), q, new THREE.Vector3(1, 1, 1)); cells.setMatrixAt(x * CZ + z, m4); cells.setColorAt(x * CZ + z, col.set(0x000000)); }
  scene.add(cells);
  const luxEl = document.getElementById('luxAvg'), banksEl = document.getElementById('luxBanks');
  const lo = new THREE.Color(0xb3261e), mid = new THREE.Color(0xe0a63a), hi = new THREE.Color(0x57d58e);
  const ptr = pointer();
  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    const lv = banks.map((_, i) => eo(seg(p, 0.1 + i * 0.15, 0.2 + i * 0.15)));
    banks.forEach((b, i) => { b.fittings.forEach(f => { f.lens.material.emissiveIntensity = lv[i] * 6; f.cone.material.opacity = lv[i] * 0.06; }); b.lights.forEach(l => { l.intensity = lv[i] * 60; }); });
    let sum = 0;
    for (let x = 0; x < CX; x++) for (let z = 0; z < CZ; z++) {
      const wz = -D / 2 + 0.5 + z; let lux = 15;
      banks.forEach((b, i) => { const bz = -5.25 + i * 3.5; lux += lv[i] * 170 * Math.exp(-((wz - bz) ** 2) / 6) * (0.85 + 0.15 * Math.cos(x * 1.25)); });
      sum += lux;
      const k = Math.min(1, lux / 200);
      if (k < 0.6) col.copy(lo).lerp(mid, k / 0.6); else col.copy(mid).lerp(hi, (k - 0.6) / 0.4);
      col.multiplyScalar(0.2 + k * 0.8);
      cells.setColorAt(x * CZ + z, col);
    }
    cells.instanceColor.needsUpdate = true;
    cells.material.opacity = 0.25 + seg(p, 0.05, 0.2) * 0.4;
    const avg = sum / (CX * CZ);
    if (luxEl) luxEl.textContent = Math.round(avg);
    if (banksEl) banksEl.textContent = lv.filter(v => v > 0.5).length + ' / 4';
    floorMat.color.setScalar(0.35 + seg(p, 0.1, 0.7) * 0.25);
    S.camera.position.set(fitZ(S, 13) + ptr.x * 0.8, lerp(9, 5, p) - ptr.y * 0.4, fitZ(S, 15));
    S.camera.lookAt(0, 1.5, 0);
  });
}
