// Home story: a commercial building at dusk powered end to end, scrubbed by scroll.
// 0 lights off → grid/transformer → floors light up → X-ray risers → mast + data → hero wide.
import { stage, studioLights, M, THREE, RoundedBoxGeometry, windowTexture, gridTexture, tube, growTube, flowParticles, cameraPath, seg, eo, lerp, pointer, fitZ, dotTex } from './kit.js';

const S = stage(document.getElementById('storyCanvas'), { bg: 0x050c14, fog: [0x07111c, 0.028], cam: [18, 9, 26], fov: 34, bloomStrength: 0.7, bloomThreshold: 0.78, env: 0.35, exposure: 1.05 });
if (S) {
  const { scene } = S;
  S.bind('story', 5);
  const L = studioLights(scene, { key: 0xffb070, keyI: 1.1, keyPos: [-20, 6, -10], hemi: 0.35, sky: 0x31527a, ground: 0x050c14, rimI: 1.0 });
  const moon = new THREE.DirectionalLight(0x9cc3e6, 0.6); moon.position.set(10, 20, 10); scene.add(moon);

  // sky dome with dusk gradient
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { u: { value: 0 } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 v; uniform float u; void main(){ float h = clamp(v.y*1.6+.15,0.,1.); vec3 dusk = mix(vec3(.95,.55,.28), vec3(.10,.17,.30), smoothstep(0.,.45,h)); vec3 night = mix(vec3(.05,.09,.16), vec3(.01,.03,.07), h); vec3 c = mix(dusk, night, .55+u*.3); gl_FragColor = vec4(c,1.); }',
  }));
  scene.add(sky);

  // ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: gridTexture('rgba(74,139,199,.22)', '#08131f', 20), roughness: 0.85, metalness: 0.1 }));
  ground.material.map.repeat.set(24, 24); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(240, 6), M.concrete(0x1a222b)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, 11); scene.add(road);

  // main building: 10 floors
  const FLOORS = 10, FH = 1.25, W = 8, D = 6;
  const bldg = new THREE.Group(); scene.add(bldg);
  const floorMats = [];
  for (let f = 0; f < FLOORS; f++) {
    const tex = windowTexture(12, 1, 1, f * 7 + 3);
    const mat = new THREE.MeshStandardMaterial({ color: 0x1a2634, metalness: 0.6, roughness: 0.25, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, transparent: true, opacity: 1 });
    const fl = new THREE.Mesh(new THREE.BoxGeometry(W, FH * 0.86, D), mat); fl.position.y = f * FH + FH / 2 + 0.6; bldg.add(fl); floorMats.push(mat);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.25, FH * 0.14, D + 0.25), M.paint(0xcfd6dd)); slab.position.y = f * FH + 0.6 + FH * 0.93; bldg.add(slab);
  }
  const base = new THREE.Mesh(new THREE.BoxGeometry(W + 1, 0.6, D + 1), M.concrete(0x55606b)); base.position.y = 0.3; bldg.add(base);
  const roofY = FLOORS * FH + 0.6 + 0.1;
  const plant = new THREE.Mesh(new RoundedBoxGeometry(3, 1, 2.2, 2, 0.08), M.darkSteel()); plant.position.set(-1.8, roofY + 0.5, -1); bldg.add(plant);
  // rooftop solar rows
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x0f2346, metalness: 0.7, roughness: 0.2, emissive: 0x16305a, emissiveIntensity: 0.1 });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 1.4), panelMat); p.position.set(0.6 + c * 1.0, roofY + 0.35, -1.6 + r * 1.6); p.rotation.x = -0.32; bldg.add(p); }

  // X-ray internals: risers + floor distribution glowing inside
  const xray = new THREE.Group(); bldg.add(xray);
  const riserP = tube([[-3, 0.6, 2.2], [-3, roofY - 0.2, 2.2]], 0.09, M.glow(0xffc917, 2.5), 8); xray.add(riserP);
  const riserD = tube([[3.2, 0.6, -2.2], [3.2, roofY - 0.2, -2.2]], 0.07, M.glow(0x4a8bc7, 3), 8); xray.add(riserD);
  const floorRuns = [];
  for (let f = 0; f < FLOORS; f++) {
    const y = f * FH + 0.9;
    const a = tube([[-3, y, 2.2], [-3, y, -2], [3, y, -2], [3, y, 2]], 0.035, M.glow(0xffc917, 2), 24); xray.add(a); floorRuns.push(a);
    const b = tube([[3.2, y + 0.3, -2.2], [0, y + 0.3, -2.2], [0, y + 0.3, 2.3]], 0.03, M.glow(0x4a8bc7, 2.6), 16); xray.add(b); floorRuns.push(b);
  }
  // main DB in the basement
  const db = new THREE.Mesh(new RoundedBoxGeometry(1.2, 1.6, 0.5, 2, 0.05), M.paint(0xe6e9ec)); db.position.set(-3, 1.4, 3.05); bldg.add(db);
  const dbLed = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.02), M.glow(0x57d58e, 0)); dbLed.position.set(-3, 1.9, 3.31); bldg.add(dbLed);

  // transformer + pylon + line
  const tf = new THREE.Group(); tf.position.set(-10, 0, 6); scene.add(tf);
  const tfb = new THREE.Mesh(new RoundedBoxGeometry(2.4, 2.0, 1.8, 2, 0.06), M.paint(0x58717f)); tfb.position.y = 1.1; tf.add(tfb);
  for (let i = 0; i < 8; i++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, 0.6), M.darkSteel()); fin.position.set(-1.1 + i * 0.32, 1.1, 1.15); tf.add(fin); }
  for (let i = 0; i < 3; i++) { const bush = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.7, 12), M.plastic(0x8c5a2b, 0.3)); bush.position.set(-0.6 + i * 0.6, 2.45, 0); tf.add(bush); }
  const warn = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), M.basicGlow(0xffc917)); warn.position.set(0, 1.3, 0.91); tf.add(warn);
  const pylon = new THREE.Group(); pylon.position.set(-24, 0, -6); scene.add(pylon);
  const legM = M.darkSteel();
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 14, 6), legM); l.position.set(x * 0.6, 7, z * 0.6); l.rotation.z = -x * 0.06; l.rotation.x = z * 0.06; pylon.add(l); });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(6, 0.15, 0.15), legM); arm.position.y = 12.5; pylon.add(arm);
  const lineCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-24, 12.4, -6), new THREE.Vector3(-17, 7.5, 0), new THREE.Vector3(-10, 2.8, 6)]);
  const line = new THREE.Mesh(new THREE.TubeGeometry(lineCurve, 40, 0.03, 6), M.darkSteel()); scene.add(line);
  const feedCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-10, 0.2, 6), new THREE.Vector3(-6, 0.15, 5), new THREE.Vector3(-3, 0.15, 3.5), new THREE.Vector3(-3, 1.2, 3.1)]);
  const feed = new THREE.Mesh(new THREE.TubeGeometry(feedCurve, 40, 0.06, 8), M.glow(0xffc917, 1.5)); scene.add(feed);
  const flowA = flowParticles(lineCurve, 26, 0xffd28a, 0.35); scene.add(flowA);
  const flowB = flowParticles(feedCurve, 18, 0xffd28a, 0.3); scene.add(flowB);

  // telecom mast on roof + data pulses
  const mast = new THREE.Group(); mast.position.set(2.6, roofY, 1.6); bldg.add(mast);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 5, 10), M.steel()); pole.position.y = 2.5; mast.add(pole);
  for (let i = 0; i < 3; i++) { const ant = new THREE.Mesh(new RoundedBoxGeometry(0.22, 1.2, 0.1, 2, 0.03), M.plastic(0xeef1f4)); const a = i * Math.PI * 2 / 3; ant.position.set(Math.cos(a) * 0.3, 4.2, Math.sin(a) * 0.3); ant.rotation.y = -a; mast.add(ant); }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 8), M.glow(0xff4a3a, 4)); beacon.position.y = 5.1; mast.add(beacon);
  const rings = [];
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 8, 64), M.basicGlow(0x4a8bc7)); r.rotation.x = Math.PI / 2; r.position.y = 4.6; mast.add(r); rings.push(r); }
  // fibre link to a neighbour block
  const nb = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 5), new THREE.MeshStandardMaterial({ color: 0x141e2a, metalness: .5, roughness: .4, emissive: 0xffffff, emissiveMap: windowTexture(8, 7, 7, 11), emissiveIntensity: 0 }));
  nb.position.set(14, 3.5, -8); scene.add(nb);
  const fibreCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(2.6, roofY + 4.4, 1.6), new THREE.Vector3(8, roofY + 5.5, -3), new THREE.Vector3(14, 7.6, -8)]);
  const fibre = new THREE.Mesh(new THREE.TubeGeometry(fibreCurve, 40, 0.025, 6), M.glow(0x4a8bc7, 2)); scene.add(fibre);
  const data = flowParticles(fibreCurve, 22, 0x9cc8ff, 0.32); scene.add(data);

  // surrounding city: instanced dim blocks
  const city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x0c1622, metalness: .4, roughness: .6, emissive: 0x16283c, emissiveIntensity: .4 }), 70);
  const m4 = new THREE.Matrix4(); let k = 0; let rs = 7;
  const rnd = () => (rs = (rs * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2, r = 26 + rnd() * 50, h = 2 + rnd() * 14, w = 3 + rnd() * 4;
    m4.compose(new THREE.Vector3(Math.cos(a) * r, h / 2, Math.sin(a) * r - 10), new THREE.Quaternion(), new THREE.Vector3(w, h, w)); city.setMatrixAt(k++, m4);
  }
  scene.add(city);
  // star field
  const sg = new THREE.BufferGeometry(); const sp = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i++) { const th = rnd() * Math.PI * 2, ph = rnd() * 0.5 + 0.08; sp.set([Math.cos(th) * 150 * Math.cos(ph), 150 * Math.sin(ph), Math.sin(th) * 150 * Math.cos(ph)], i * 3); }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdce6f0, size: 0.8, map: dotTex(), transparent: true, depthWrite: false, opacity: 0.7 })); scene.add(stars);

  const cam = cameraPath(S.camera, [
    [0.00, [22, 10, 30], [0, 5, 0]],
    [0.16, [-1, 5, 24], [-7, 3, 3]],
    [0.34, [17, 9, 24], [0, 6.5, 0]],
    [0.52, [22, 8, 6], [0, 6.5, 0]],
    [0.72, [10, roofY + 7, 15], [4, roofY + 1, -2]],
    [1.00, [-16, 9, 24], [1, 6, 0]],
  ]);
  const ptr = pointer();
  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    cam(p, ptr.x * 0.8, -ptr.y * 0.4);
    S.camera.position.z = fitZ(S, S.camera.position.z);
    const power = seg(p, 0.1, 0.2), floors = seg(p, 0.18, 0.4), x = seg(p, 0.38, 0.5) * (1 - seg(p, 0.6, 0.72)), link = seg(p, 0.55, 0.68);
    sky.material.uniforms.u.value = p;
    flowA.userData.update(t, 0.18, power); flowB.userData.update(t, 0.3, power);
    feed.material.emissiveIntensity = 0.2 + power * 2;
    warn.material.opacity = 0.3 + power * 0.7;
    dbLed.material.emissiveIntensity = power * 4;
    floorMats.forEach((m, i) => {
      const on = seg(floors, i / FLOORS, (i + 1) / FLOORS);
      m.emissiveIntensity = on * (0.55 + Math.sin(t * 0.7 + i) * 0.03);
      m.opacity = 1 - x * 0.85;
    });
    xray.visible = x > 0.01;
    floorRuns.forEach((r, i) => growTube(r, seg(x, (i / floorRuns.length) * 0.6, (i / floorRuns.length) * 0.6 + 0.4)));
    growTube(riserP, x * 1.2); growTube(riserD, x * 1.2);
    panelMat.emissiveIntensity = 0.1 + floors * 0.4;
    rings.forEach((r, i) => { const u = ((t * 0.5 + i / rings.length) % 1); r.scale.setScalar(0.3 + u * 6); r.material.opacity = link * (1 - u) * 0.9; });
    beacon.material.emissiveIntensity = 1 + Math.abs(Math.sin(t * 3)) * 5;
    fibre.material.emissiveIntensity = link * 2.5;
    data.userData.update(t, 0.6, link);
    nb.material.emissiveIntensity = link * 1.2;
    const hero = seg(p, 0.8, 1);
    S.bloom.strength = 0.6 + hero * 0.25 + power * 0.15;
    stars.rotation.y = t * 0.004;
  });
}
