// Electrical Compliance: a tester probes each circuit, results pass green, and the certificate is issued.
import { stage, studioLights, M, THREE, RoundedBoxGeometry, dbBoard, labelTexture, seg, eo, lerp, pointer, fitZ } from './kit.js';

const S = stage(document.getElementById('sceneGL'), { bg: 0x050c14, cam: [3, 1, 12], fov: 32, bloomStrength: 0.7, bloomThreshold: 0.8, env: 0.9 });
if (S) {
  const { scene } = S;
  S.bind('compliance', 5);
  studioLights(scene, { keyI: 2.3, hemi: 0.35 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), M.concrete(0x252d36)); wall.position.z = -1.2; scene.add(wall);
  const board = dbBoard(); board.position.x = -1.6; scene.add(board);
  board.userData.door.rotation.y = -1.9;
  board.userData.breakers.forEach(b => { b.userData.led.material.emissiveIntensity = 0; });
  board.userData.wires.forEach(w => w.geometry.setDrawRange(0, Infinity));

  // insulation / multifunction tester
  const tester = new THREE.Group(); scene.add(tester);
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.6, 2.4, 0.5, 4, 0.12), M.plastic(0xe0a63a, 0.45)); tester.add(body);
  const screenTex = labelTexture('0.18 Ω', { w: 512, h: 256, size: 90, bg: '#0b1a12', color: '#57D58E' });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })); screen.position.set(0, 0.55, 0.26); tester.add(screen);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.15, 32), M.plastic(0x1b1f24)); knob.rotation.x = Math.PI / 2; knob.position.set(0, -0.45, 0.28); tester.add(knob);
  tester.position.set(3.4, -0.6, 1.2); tester.rotation.y = -0.4;
  const probe = new THREE.Group(); scene.add(probe);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.9, 12), M.plastic(0xb3261e)); tip.rotation.x = Math.PI / 2; probe.add(tip);
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.25, 8), M.steel()); needle.rotation.x = -Math.PI / 2; needle.position.z = -0.55; probe.add(needle);
  const lead = new THREE.Line(new THREE.BufferGeometry(), M.line(0xb3261e, 0.9)); scene.add(lead);
  const vals = ['0.18 Ω', '>200 MΩ', '>200 MΩ', '22 ms', '0.21 Ω', 'PASS'];
  const texCache = vals.map(v => labelTexture(v, { w: 512, h: 256, size: 90, bg: '#0b1a12', color: '#57D58E' }));

  // check markers appear over each tested breaker
  const ticks = board.userData.breakers.map(b => { const r = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.17, 32), M.basicGlow(0x57d58e)); r.position.copy(b.position).add(new THREE.Vector3(-1.6, 0.62, 0.75)); r.material.opacity = 0; scene.add(r); return r; });

  // certificate
  const certTex = (() => { const c = document.createElement('canvas'); c.width = 600; c.height = 820; const g = c.getContext('2d'); g.fillStyle = '#fbfcfe'; g.fillRect(0, 0, 600, 820); g.fillStyle = '#2B5F8E'; g.fillRect(0, 0, 600, 90); g.fillStyle = '#fff'; g.font = '600 34px Inter, sans-serif'; g.fillText('CERTIFICATE OF COMPLIANCE', 40, 58); g.fillStyle = '#0F2236'; g.font = '500 22px Inter, sans-serif'; ['Electrical installation', 'SANS 10142-1', '', 'Insulation resistance   PASS', 'Earth continuity        PASS', 'RCD trip time           PASS', 'Polarity                PASS'].forEach((l, i) => g.fillText(l, 40, 160 + i * 52)); g.strokeStyle = '#FFC20E'; g.lineWidth = 6; g.beginPath(); g.arc(470, 680, 70, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#FFC20E'; g.font = '700 22px Inter'; g.fillText('ISSUED', 428, 688); g.fillStyle = '#5E6A77'; g.font = '400 18px Inter'; g.fillText('Sample certificate for illustration', 40, 780); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const cert = new THREE.Mesh(new THREE.PlaneGeometry(3, 4.1), new THREE.MeshStandardMaterial({ map: certTex, roughness: 0.7 })); scene.add(cert);

  const ptr = pointer();
  const targets = board.userData.breakers.filter((_, i) => i % 3 === 0);
  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    const test = seg(p, 0.08, 0.7);
    const k = Math.min(targets.length - 1, Math.floor(test * targets.length));
    const local = (test * targets.length) % 1;
    const tg = targets[k];
    const pos = tg.position.clone().add(new THREE.Vector3(-1.6, -0.35, 1.0 + (1 - Math.sin(local * Math.PI)) * 0.5));
    probe.position.lerp(pos, Math.min(1, dt * 8 || 1));
    lead.geometry.setFromPoints([probe.position.clone().add(new THREE.Vector3(0, 0, 0.45)), new THREE.Vector3(2.4, -1.5, 1.6), tester.position.clone().add(new THREE.Vector3(-0.3, -1.1, 0))]);
    screen.material.map = texCache[Math.min(texCache.length - 1, Math.floor(test * texCache.length))];
    knob.rotation.z = test * 4;
    board.userData.breakers.forEach((b, i) => {
      const done = test * targets.length > Math.floor(i / 3) + 0.6;
      b.userData.led.material.emissiveIntensity = done ? 3 : 0;
      ticks[i].material.opacity = done ? 0.95 : 0;
    });
    const c = eo(seg(p, 0.74, 0.95));
    cert.position.set(lerp(6, 2.3, c), lerp(-6, 0.2, c), 1.8);
    cert.rotation.set(lerp(-0.8, 0, c), lerp(0.6, -0.3, c), lerp(0.4, 0.04, c));
    probe.visible = c < 0.9;
    S.camera.position.set(1 + ptr.x * 0.5, 0.4 - ptr.y * 0.3, fitZ(S, 12));
    S.camera.lookAt(0.4, 0, 0);
  });
}
