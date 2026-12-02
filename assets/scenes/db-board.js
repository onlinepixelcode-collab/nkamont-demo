// Electrical Installation: a distribution board opens, breakers seat one by one, circuits wire up and go live.
import { stage, studioLights, M, THREE, dbBoard, growTube, seg, eo, lerp, pointer, fitZ, flowParticles } from './kit.js';

const S = stage(document.getElementById('sceneGL'), { bg: 0x050c14, cam: [4, 1, 12], fov: 32, bloomStrength: 0.6, bloomThreshold: 0.85, env: 0.9, shadows: true });
if (S) {
  const { scene } = S;
  S.bind('db-board', 5);
  studioLights(scene, { keyI: 2.4, keyPos: [6, 8, 8], hemi: 0.35 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), M.concrete(0x2a323b)); wall.position.z = -1.2; scene.add(wall);
  const board = dbBoard(); scene.add(board);
  const { door, breakers, wires } = board.userData;
  // supply cable entering from top + current
  const supply = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.2, 9, -0.6), new THREE.Vector3(-1.2, 4, -0.4), new THREE.Vector3(-1.4, 2.6, 0.2), new THREE.Vector3(-1.4, 2.0, 0.3)]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(supply, 40, 0.09, 10), M.plastic(0x15181c, 0.6)); scene.add(cable);
  const cur = flowParticles(supply, 20, 0xffd28a, 0.25); scene.add(cur);
  const ptr = pointer();
  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    const open = eo(seg(p, 0.02, 0.22));
    door.rotation.y = -open * 1.9;
    breakers.forEach((b, i) => {
      const s = eo(seg(p, 0.18 + i * 0.016, 0.26 + i * 0.016));
      b.position.z = lerp(1.6, b.userData.home.z, s);
      b.visible = s > 0.01;
      const live = seg(p, 0.7 + i * 0.008, 0.72 + i * 0.008);
      b.userData.tog.position.y = lerp(-0.08, 0.08, live);
      b.userData.led.material.emissiveIntensity = live * 4;
    });
    wires.forEach((w, i) => growTube(w, seg(p, 0.42 + i * 0.01, 0.55 + i * 0.01)));
    cur.userData.update(t, 0.35, seg(p, 0.68, 0.75));
    const z = fitZ(S, 12 - open * 2.5);
    S.camera.position.set(lerp(5, 2.2, open) + ptr.x * 0.6, lerp(1.5, 0.4, seg(p, 0.3, 0.6)) - ptr.y * 0.4, z);
    S.camera.lookAt(0.3, 0, 0);
  });
}
