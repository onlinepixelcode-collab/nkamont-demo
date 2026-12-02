// Project Management (EPC): a site builds itself stage by stage: survey → design → procure → build → commission → handover.
import { stage, studioLights, M, THREE, RoundedBoxGeometry, cellTexture, gridTexture, seg, eo, lerp, pointer, fitZ } from './kit.js';

const S = stage(document.getElementById('sceneGL'), { bg: 0x07111c, cam: [16, 11, 18], fov: 32, bloomStrength: 0.6, bloomThreshold: 0.82, env: 0.7, shadows: true });
if (S) {
  const { scene } = S;
  S.bind('project', 5);
  studioLights(scene, { keyI: 2.4, hemi: 0.45, shadow: true });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: gridTexture('rgba(74,139,199,.2)', '#0c1824', 10), roughness: 0.9 })); ground.material.map.repeat.set(8, 8); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // survey: stakes + boundary line
  const stakes = []; const corners = [[-5, -4], [5, -4], [5, 4], [-5, 4]];
  corners.forEach(([x, z]) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), M.paint(0xe0a63a)); s.position.set(x, 0.5, z); scene.add(s); stakes.push(s); });
  const bound = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(corners.map(([x, z]) => new THREE.Vector3(x, 0.05, z))), new THREE.LineDashedMaterial({ color: 0xffc917, dashSize: 0.3, gapSize: 0.2, transparent: true })); bound.computeLineDistances(); scene.add(bound);
  // design: blueprint wireframe
  const bp = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(10, 6, 8)), new THREE.LineBasicMaterial({ color: 0x4a8bc7, transparent: true })); bp.position.y = 3; scene.add(bp);
  // procure: crates arriving
  const crates = [];
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new RoundedBoxGeometry(1, 0.8, 1, 2, 0.04), M.plastic(i % 2 ? 0x2b5f8e : 0xb08a5a, 0.7)); c.castShadow = true; c.userData.home = new THREE.Vector3(8 + (i % 3) * 1.2, 0.4 + Math.floor(i / 3) * 0.82, -2 + (i % 2) * 1.2); scene.add(c); crates.push(c); }
  // build: slab, columns, floors, roof, panels
  const slab = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), M.concrete(0x8f969c)); slab.position.y = 0.15; slab.receiveShadow = slab.castShadow = true; scene.add(slab);
  const cols = []; for (let x = -4.5; x <= 4.5; x += 3) for (let z = -3.5; z <= 3.5; z += 3.5) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6, 0.35), M.concrete(0xa7adb3)); c.position.set(x, 3.3, z); c.castShadow = true; scene.add(c); cols.push(c); }
  const floors = [2.3, 4.3].map(y => { const f = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 8), M.concrete(0x9aa1a7)); f.position.y = y; f.castShadow = true; scene.add(f); return f; });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.3, 8.2), M.concrete(0x6f7880)); roof.position.y = 6.3; roof.castShadow = true; scene.add(roof);
  const glazing = new THREE.Mesh(new THREE.BoxGeometry(9.9, 6, 7.9), new THREE.MeshPhysicalMaterial({ color: 0x9cc3e6, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.0, emissive: 0xffd28a, emissiveIntensity: 0 })); glazing.position.y = 3.3; scene.add(glazing);
  const panelMat = new THREE.MeshStandardMaterial({ map: cellTexture(6, 10), metalness: 0.55, roughness: 0.22 });
  const panels = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 1.8), panelMat); p.position.set(-4 + c * 1.6, 6.8, -2.4 + r * 2.4); p.rotation.x = -0.3; scene.add(p); panels.push(p); }
  // crane
  const crane = new THREE.Group(); crane.position.set(-8, 0, -6); scene.add(crane);
  const mastM = M.paint(0xe0a63a);
  const cm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 12, 0.5), mastM); cm.position.y = 6; crane.add(cm);
  const jib = new THREE.Group(); jib.position.y = 12; crane.add(jib);
  const jb = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 0.4), mastM); jb.position.x = 5; jib.add(jb);
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), M.darkSteel()); hook.position.set(9, -4, 0); jib.add(hook);
  // commission: glow indicators
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 8), M.glow(0x57d58e, 0)); beacon.position.set(4.5, 7.2, 3.5); scene.add(beacon);

  const STAGES = ['Survey', 'Design', 'Procure', 'Build', 'Commission', 'Handover'];
  const stEl = document.getElementById('pmStage'), pcEl = document.getElementById('pmPct');
  const ptr = pointer();
  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    const sv = seg(p, 0, 0.12), ds = seg(p, 0.1, 0.25), pr = seg(p, 0.22, 0.38), bd = seg(p, 0.36, 0.78), cm2 = seg(p, 0.76, 0.9), ho = seg(p, 0.88, 1);
    stakes.forEach((s, i) => { s.scale.y = Math.max(0.01, eo(seg(sv, i * 0.2, i * 0.2 + 0.4))); });
    bound.material.opacity = sv * (1 - bd * 0.7);
    bp.material.opacity = ds * (1 - eo(seg(bd, 0.3, 0.9)));
    bp.scale.y = Math.max(0.01, eo(ds));
    crates.forEach((c, i) => { const s = eo(seg(pr, i * 0.1, i * 0.1 + 0.5)); c.position.set(c.userData.home.x + (1 - s) * 14, c.userData.home.y, c.userData.home.z); c.visible = s > 0.01 && bd < 0.9; });
    slab.scale.set(1, Math.max(0.01, eo(seg(bd, 0, 0.12))), 1);
    cols.forEach((c, i) => { const s = eo(seg(bd, 0.1 + i * 0.02, 0.3 + i * 0.02)); c.scale.y = Math.max(0.01, s); c.position.y = 0.3 + 3 * s; });
    floors.forEach((f, i) => { const s = eo(seg(bd, 0.35 + i * 0.1, 0.5 + i * 0.1)); f.visible = s > 0.01; f.position.y = lerp(12, [2.3, 4.3][i], s); });
    { const s = eo(seg(bd, 0.6, 0.75)); roof.visible = s > 0.01; roof.position.y = lerp(13, 6.3, s); }
    glazing.material.opacity = seg(bd, 0.75, 0.95) * 0.35;
    panels.forEach((pn, i) => { const s = eo(seg(bd, 0.8 + i * 0.008, 0.88 + i * 0.008)); pn.visible = s > 0.01; pn.position.y = lerp(9, 6.8, s); });
    jib.rotation.y = Math.sin(t * 0.3) * 0.4 + bd * 1.2; hook.position.y = -4 + Math.sin(t * 0.6) * 0.8;
    crane.visible = ho < 0.7; crane.position.y = -ho * 14;
    glazing.material.emissiveIntensity = cm2 * 0.5;
    beacon.material.emissiveIntensity = cm2 * (2 + Math.sin(t * 4) * 1.5);
    const k = Math.min(5, Math.floor(p * 6));
    if (stEl) stEl.textContent = STAGES[k];
    if (pcEl) pcEl.textContent = Math.round(p * 100) + '%';
    const a = 0.75 + p * 0.9;
    S.camera.position.set(Math.cos(a) * fitZ(S, 22) + ptr.x, 11 - p * 3 - ptr.y * 0.5, Math.sin(a) * fitZ(S, 22));
    S.camera.lookAt(0, 2.5, 0);
  });
}
