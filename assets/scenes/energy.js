// Energy Management: sun crosses the sky, power flows panels → inverter → battery → building. Loads are switchable.
import { stage, studioLights, M, THREE, RoundedBoxGeometry, cellTexture, flowParticles, seg, eo, lerp, pointer, fitZ } from './kit.js';

const S = stage(document.getElementById('sceneGL'), { bg: 0x07111c, cam: [12, 7, 14], fov: 32, bloomStrength: 0.75, bloomThreshold: 0.78, env: 0.6, shadows: true });
if (S) {
  const { scene } = S;
  S.bind('energy', 4);
  const L = studioLights(scene, { keyI: 2.4, keyPos: [8, 10, 4], hemi: 0.45, shadow: true });

  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 64), M.concrete(0x1b2530)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // building
  const bld = new THREE.Group(); scene.add(bld);
  const wallsMat = M.paint(0xe9edf1);
  const body = new THREE.Mesh(new THREE.BoxGeometry(7, 3.2, 5), wallsMat); body.position.y = 1.6; body.castShadow = body.receiveShadow = true; bld.add(body);
  const winMat = new THREE.MeshStandardMaterial({ color: 0x1a2634, metalness: .6, roughness: .2, emissive: 0xffd28a, emissiveIntensity: 0 });
  for (let i = 0; i < 5; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.3, 0.05), winMat); w.position.set(-2.6 + i * 1.3, 1.8, 2.53); bld.add(w); }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.25, 5.4), M.concrete(0x59636e)); roof.position.y = 3.3; bld.add(roof);
  const cellMat = new THREE.MeshStandardMaterial({ map: cellTexture(6, 10), metalness: 0.6, roughness: 0.22, emissive: 0x2b5f8e, emissiveIntensity: 0 });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const pg = new THREE.Group(); pg.position.set(-2.6 + c * 1.3, 3.75, -1.6 + r * 1.5); pg.rotation.x = -0.35;
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 1.3), cellMat); p.castShadow = true; pg.add(p);
    const f = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 1.35), M.alu()); f.position.y = -0.03; pg.add(f);
    bld.add(pg);
  }
  // inverter + battery on side wall
  const inv = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.2, 0.35, 3, 0.06), M.plastic(0xf3f4f5)); inv.position.set(3.75, 1.7, 0.6); inv.rotation.y = Math.PI / 2; bld.add(inv);
  const invLed = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.06), M.basicGlow(0x57d58e)); invLed.position.set(3.94, 1.95, 0.6); invLed.rotation.y = Math.PI / 2; bld.add(invLed);
  const bat = new THREE.Group(); bat.position.set(3.75, 0.9, -1.2); bld.add(bat);
  const batB = new THREE.Mesh(new RoundedBoxGeometry(0.6, 1.6, 1.0, 3, 0.06), M.plastic(0x20262d)); batB.rotation.y = Math.PI / 2; bat.add(batB);
  const bars = []; for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.18), M.basicGlow(0x4a8bc7)); b.position.set(0.31, -0.55 + i * 0.26, 0); b.rotation.y = Math.PI / 2; bat.add(b); bars.push(b); }
  // grid pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 7, 8), M.darkSteel()); pole.position.set(9, 3.5, 4); scene.add(pole);

  // flows
  const c1 = new THREE.CatmullRomCurve3([new THREE.Vector3(1, 3.8, -0.2), new THREE.Vector3(3, 3.6, 0.4), new THREE.Vector3(3.9, 2.3, 0.6)]);
  const c2 = new THREE.CatmullRomCurve3([new THREE.Vector3(3.95, 1.2, 0.6), new THREE.Vector3(4.3, 0.5, -0.2), new THREE.Vector3(4.0, 0.9, -1.2)]);
  const c3 = new THREE.CatmullRomCurve3([new THREE.Vector3(3.9, 1.5, 0.6), new THREE.Vector3(2, 0.6, 2.7), new THREE.Vector3(-1, 1.2, 2.7)]);
  const c4 = new THREE.CatmullRomCurve3([new THREE.Vector3(9, 6.6, 4), new THREE.Vector3(6, 4, 3), new THREE.Vector3(3.9, 1.8, 0.8)]);
  const fl = [flowParticles(c1, 18, 0xffd28a, 0.24), flowParticles(c2, 12, 0x9cc8ff, 0.22), flowParticles(c3, 16, 0xffd28a, 0.22), flowParticles(c4, 14, 0xff8a7a, 0.22)];
  fl.forEach(f => scene.add(f));
  [c1, c2, c3, c4].forEach(c => scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 30, 0.015, 6), new THREE.MeshBasicMaterial({ color: 0x4a8bc7, transparent: true, opacity: 0.35 }))));

  // sun
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.8, 32, 16), M.glow(0xffc46b, 4)); scene.add(sun);
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x07111c }); scene.background = skyMat.color;

  // switchable loads (HUD buttons)
  const LOADS = [['Lights', 1.2, true], ['HVAC', 8.5, true], ['Servers', 3.4, true], ['Geyser', 3.0, false], ['Pumps', 2.2, false], ['EV charger', 7.2, false]];
  const sw = document.getElementById('enSwitches');
  const on = LOADS.map(l => l[2]);
  if (sw) {
    sw.innerHTML = LOADS.map(([n], i) => `<button type="button" class="tag ${on[i] ? 'on' : ''}" aria-pressed="${on[i]}" data-i="${i}" style="min-height:40px;font-size:.7rem">${n}</button>`).join('');
    sw.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; on[i] = !on[i]; b.classList.toggle('on', on[i]); b.setAttribute('aria-pressed', on[i]); S.dirty = true; });
  }
  const kwEl = document.getElementById('enKw'), costEl = document.getElementById('enCost');
  const ptr = pointer();
  const day = new THREE.Color(0x5f95c6), dusk = new THREE.Color(0x3a2a35), night = new THREE.Color(0x07111c);
  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    const hour = lerp(6, 21, p);                    // time of day across the scroll
    const sunF = Math.max(0, Math.sin((hour - 6) / 12 * Math.PI));
    const a = (hour - 6) / 12 * Math.PI;
    sun.position.set(Math.cos(a) * -18, Math.sin(a) * 12 + 1, -10);
    L.key.position.copy(sun.position); L.key.intensity = 0.3 + sunF * 2.6;
    const bgc = sunF > 0.25 ? night.clone().lerp(day, (sunF - .25) / .75 * .6) : night.clone().lerp(dusk, sunF * 2);
    scene.background = bgc;
    cellMat.emissiveIntensity = sunF * 0.35;
    const load = LOADS.reduce((s, l, i) => s + (on[i] ? l[1] : 0), 0);
    const pv = 22 * sunF;
    const peak = hour >= 17 && hour < 20;
    const fromPv = Math.min(load, pv), soc = seg(p, 0.1, 0.55) * (1 - seg(p, 0.75, 1) * 0.6);
    const fromBat = Math.max(0, Math.min(load - fromPv, peak || sunF < 0.1 ? 6 : 0) * (soc > 0.1 ? 1 : 0));
    const fromGrid = Math.max(0, load - fromPv - fromBat);
    fl[0].userData.update(t, 0.4, sunF > 0.05 ? 1 : 0);
    fl[1].userData.update(t * (pv > load ? 1 : -1), 0.35, pv > load || fromBat > 0 ? 1 : 0);
    fl[2].userData.update(t, 0.35, load > 0 ? 1 : 0);
    fl[3].userData.update(t, 0.35, fromGrid > 0.2 ? 1 : 0);
    bars.forEach((b, i) => { b.material.opacity = soc * 5 > i ? 1 : 0.12; });
    winMat.emissiveIntensity = on[0] ? (1 - sunF) * 1.6 + 0.2 : 0;
    const tariff = peak ? 5.8 : hour >= 6 && hour < 22 ? 1.8 : 1.1;
    if (kwEl) kwEl.textContent = load.toFixed(1);
    if (costEl) costEl.textContent = 'R ' + (fromGrid * tariff).toFixed(2);
    S.camera.position.set(fitZ(S, 12) + ptr.x, 6.5 - ptr.y * 0.5 - p * 1.5, fitZ(S, 13) - p * 2);
    S.camera.lookAt(0.6, 1.8, 0);
  });
}
