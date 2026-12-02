// Simulator: a house whose roof fills with panels as the system grows; sun follows the time-of-day slider.
import { stage, studioLights, M, THREE, cellTexture, seg, lerp, pointer, fitZ } from './kit.js';

const S = stage(document.getElementById('sceneGL'), { alpha: true, cam: [9, 5, 10], fov: 30, bloomStrength: 0.4, bloomThreshold: 0.9, env: 0.7, shadows: true });
if (S) {
  const { scene } = S;
  const L = studioLights(scene, { keyI: 2.6, hemi: 0.55, shadow: true });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: 0x7f9a6a, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const drive = new THREE.Mesh(new THREE.PlaneGeometry(3, 8), M.concrete(0xb9bec3)); drive.rotation.x = -Math.PI / 2; drive.position.set(3.2, 0.01, 4); scene.add(drive);
  const house = new THREE.Group(); scene.add(house);
  const walls = new THREE.Mesh(new THREE.BoxGeometry(7, 2.8, 5), M.paint(0xf1efe9)); walls.position.y = 1.4; walls.castShadow = walls.receiveShadow = true; house.add(walls);
  const winMat = new THREE.MeshStandardMaterial({ color: 0x24313f, metalness: .5, roughness: .15, emissive: 0xffc98a, emissiveIntensity: 0 });
  [[-2, 1.6], [0, 1.6], [2, 1.6]].forEach(([x, y]) => { const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.06), winMat); w.position.set(x, y, 2.52); house.add(w); });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2, 0.06), M.paint(0x2b5f8e)); door.position.set(3.0, 1, 2.52); door.scale.x = 0.001; house.add(door);
  // pitched roof (north-facing plane = +z side visible to camera)
  const roofM = M.paint(0x3c4650);
  const pitch = 0.5, half = 2.9, rl = half / Math.cos(pitch);
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.12, rl), roofM); r1.position.set(0, 2.8 + Math.sin(pitch) * rl / 2, rl * Math.cos(pitch) / 2); r1.rotation.x = pitch; r1.castShadow = true; house.add(r1);
  const r2 = r1.clone(); r2.position.z *= -1; r2.rotation.x = -pitch; house.add(r2);
  const gable = new THREE.Shape(); gable.moveTo(-2.5, 0); gable.lineTo(2.5, 0); gable.lineTo(0, Math.tan(pitch) * 2.5); gable.closePath();
  [-3.5, 3.5].forEach(x => { const g = new THREE.Mesh(new THREE.ShapeGeometry(gable), M.paint(0xe6e3dc)); g.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2; g.position.set(x, 2.8, 0); house.add(g); });
  // panel slots on roof plane r1
  const panelMat = new THREE.MeshStandardMaterial({ map: cellTexture(6, 10), metalness: 0.55, roughness: 0.2 });
  const slots = [], cols = 7, rows = 3;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.85), panelMat); p.castShadow = true;
    p.position.set(-3.1 + c * 1.03, 0.1, -rl / 2 + 0.55 + r * 0.92); p.visible = false; r1.add(p); slots.push(p);
  }
  const bat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.8), M.plastic(0x20262d)); bat.position.set(-3.75, 0.6, 1); house.add(bat);
  const batLed = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.05), M.basicGlow(0x57d58e)); batLed.position.set(-4.01, 0.9, 1); batLed.rotation.y = -Math.PI / 2; house.add(batLed);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 12), M.glow(0xffc46b, 3)); scene.add(sun);
  let want = 8, time = 12, batKwh = 5;
  addEventListener('nk:sim', e => { want = Math.min(slots.length, Math.max(2, e.detail.panels)); batKwh = e.detail.battery; S.dirty = true; });
  addEventListener('nk:simtime', e => { time = e.detail.t; S.dirty = true; });
  const stageEl = document.getElementById('simStage');
  const ptr = pointer();
  let shown = 0, acc = 0;
  S.frame(({ t, dt }) => {
    ptr.update(dt);
    acc += dt || 0.05;
    if (acc > 0.05 && shown !== want) { shown += Math.sign(want - shown); acc = 0; }
    if (window.NK && NK.reduced) shown = want;
    slots.forEach((s, i) => { s.visible = i < shown; });
    bat.visible = batKwh > 0; batLed.visible = batKwh > 0;
    const sf = Math.max(0, Math.sin((time - 6) / 12 * Math.PI));
    const a = (time - 6) / 12 * Math.PI;
    sun.position.set(-Math.cos(a) * 12, Math.sin(a) * 9 - 1, 6);
    sun.visible = sf > 0;
    L.key.position.copy(sun.position).setY(Math.max(1, sun.position.y)); L.key.intensity = 0.2 + sf * 2.8;
    L.hemi.intensity = 0.15 + sf * 0.5;
    winMat.emissiveIntensity = (1 - sf) * 1.4;
    if (stageEl) { const night = 1 - sf; stageEl.style.background = `linear-gradient(180deg, rgb(${lerp(156, 10, night)},${lerp(195, 22, night)},${lerp(230, 40, night)}), rgb(${lerp(207, 30, night)},${lerp(227, 44, night)},${lerp(245, 66, night)}))`; }
    house.rotation.y = -0.35 + ptr.x * 0.1 + Math.sin(t * 0.2) * 0.03;
    S.camera.position.set(fitZ(S, 9), 5.5 - ptr.y * 0.3, fitZ(S, 10.5));
    S.camera.lookAt(0, 1.8, 0);
  });
}
