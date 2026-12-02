// Home: a modern white solar home from noon to night. Scroll moves the sun down and the moon up;
// gold current runs from the roof to the inverter, into the battery and out to every room.
import { stage, M, THREE, RoundedBoxGeometry, cellTexture, seg, lerp, clamp, pointer, flowParticles } from './kit.js';

const el = document.getElementById('dayCanvas');
const S = stage(el, { bg: 0x86bdea, cam: [20, 8, 24], fov: 30, bloomStrength: 0.5, bloomRadius: 0.55, bloomThreshold: 0.88, env: 0.55, exposure: 0.95, shadows: true });
const hud = k => document.querySelector(`[data-dh="${k}"]`);

if (S) {
  const { scene } = S;
  S.bind('dayhome', 5);
  scene.fog = new THREE.Fog(0x86bdea, 55, 150);

  /* ---------- light rig ---------- */
  const hemi = new THREE.HemisphereLight(0xdcecff, 0x4a5a36, 0.95); scene.add(hemi);
  const sunL = new THREE.DirectionalLight(0xfff1d6, 2.8); sunL.castShadow = !S.mobile; scene.add(sunL); scene.add(sunL.target);
  sunL.shadow.mapSize.set(2048, 2048); Object.assign(sunL.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 140 }); sunL.shadow.bias = -0.0004; sunL.shadow.normalBias = 0.02;
  const moonL = new THREE.DirectionalLight(0x9db8ff, 0); moonL.position.set(25, 22, 10); scene.add(moonL);
  const inLow = new THREE.PointLight(0xffc98a, 0, 18, 1.5); inLow.position.set(-1, 2.4, 1.5); scene.add(inLow);
  const inUp = new THREE.PointLight(0xffc98a, 0, 16, 1.5); inUp.position.set(-1, 5.5, 1.5); scene.add(inUp);
  const porch = new THREE.PointLight(0xffc98a, 0, 9, 1.8); porch.position.set(0, 3.0, 5.4); scene.add(porch);

  /* ---------- sky: sun, moon, stars, clouds ---------- */
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.4, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff2c4, toneMapped: false, fog: false })); scene.add(sun);
  const halo = sprite('255,214,140', 26); scene.add(halo);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 32, 16), new THREE.MeshBasicMaterial({ color: 0xeef2ff, toneMapped: false, fog: false })); scene.add(moon);
  const mhalo = sprite('170,195,255', 15); scene.add(mhalo);
  const starG = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 800; i++) { const a = Math.random() * Math.PI * 2, e = 0.06 + Math.random() * 1.3, r = 120; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: 0xffffff, size: 0.5, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(stars);
  const clouds = [];
  [[-30, 30, -70, 26], [10, 36, -80, 34], [42, 28, -66, 22], [-55, 24, -60, 18]].forEach(([x, y, z, s]) => { const c = sprite('255,255,255', s, 0.55); c.scale.y = s * 0.38; c.position.set(x, y, z); c.material.blending = THREE.NormalBlending; scene.add(c); clouds.push(c); });

  /* ---------- site ---------- */
  const lawnM = new THREE.MeshStandardMaterial({ color: 0x5f9a3e, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(110, 64), lawnM); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const pave = M.concrete(0xdedad3);
  const drive = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 16), M.concrete(0xc9c6c0)); drive.position.set(4.8, 0.03, 12); drive.receiveShadow = true; scene.add(drive);
  for (let i = 0; i < 11; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 0.55), pave); st.position.set(0, 0.04, 5.3 + i * 0.95); st.receiveShadow = true; scene.add(st); }
  const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 1.2), pave); step.position.set(0, 0.12, 4.6); step.receiveShadow = true; scene.add(step);
  const hedgeM = new THREE.MeshStandardMaterial({ color: 0x2f5a2a, roughness: 0.95 });
  [[-4.3, 5.0], [-1.95, 1.2]].forEach(([x, w]) => { const h = new THREE.Mesh(new RoundedBoxGeometry(w === 1.2 ? 1.2 : 4.6, 0.75, 0.8, 3, 0.25), hedgeM); h.position.set(x, 0.38, 4.75); h.castShadow = true; scene.add(h); });
  [[1.9, 4.8], [-6.9, 4.9], [2.7, 4.75]].forEach(([x, z]) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), hedgeM); b.position.set(x, 0.5, z); b.castShadow = true; scene.add(b); });
  const palm = (x, z, s = 1, rot = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = rot; scene.add(g);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.15, 2.5, 0), new THREE.Vector3(0.45, 5.2, 0)]);
    const tr = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.16, 8), M.plastic(0x8b7558, 0.9)); tr.castShadow = true; g.add(tr);
    const leafM = new THREE.MeshStandardMaterial({ color: 0x3e7a34, roughness: 0.8, side: THREE.DoubleSide });
    for (let i = 0; i < 9; i++) {
      const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.6, 1, 4), leafM);
      const pos = lf.geometry.attributes.position; for (let k = 0; k < pos.count; k++) { const yy = pos.getY(k) + 1.3; pos.setZ(k, -yy * yy * 0.12); }
      lf.geometry.translate(0, 1.3, 0); lf.geometry.computeVertexNormals();
      const piv = new THREE.Group(); piv.position.set(0.45, 5.2, 0); piv.rotation.y = i / 9 * Math.PI * 2; g.add(piv);
      lf.rotation.x = -1.05 - Math.random() * 0.3; lf.castShadow = true; piv.add(lf);
    }
  };
  palm(-9.6, 4.5, 1.05, 0.3); palm(-11.2, 1.0, 0.85, 1.4); palm(12.5, -2.5, 0.95, 2.2);
  const treeM = new THREE.MeshStandardMaterial({ color: 0x3d6a33, roughness: 0.9 });
  [[-14, -8, 1.6], [13, -9, 1.8], [-4, -12, 1.4], [6, -13, 1.5], [18, 2, 1.2]].forEach(([x, z, s]) => { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2, 1), treeM); c.position.set(x, 2.2 * s, z); c.scale.set(s, s * 1.2, s); c.castShadow = true; scene.add(c); });

  /* ---------- house ---------- */
  const H = new THREE.Group(); scene.add(H);
  const white = new THREE.MeshStandardMaterial({ color: 0xf6f5f1, roughness: 0.6, metalness: 0.02 });
  const inner = M.paint(0xeee6d8), floorM = M.plastic(0xb99d7c, 0.6), black = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.45, metalness: 0.4 });
  const box = (w, h, d, x, y, z, m, sh = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); if (sh) { b.castShadow = true; b.receiveShadow = true; } H.add(b); return b; };
  const W = 14, D = 8, ZF = 4; // front face at z = 4
  // openings on the front façade [x0, x1, y0, y1, cols, rows]
  const OPEN = [
    [-6.4, -3.1, 0.55, 3.0, 3, 2], [-2.6, -1.5, 0.55, 3.0, 1, 2],   // ground left
    [-1.05, 1.05, 0.3, 3.0, 2, 1],                                   // entrance doors
    [1.5, 2.6, 0.55, 3.0, 1, 2],                                     // ground right
    [-6.4, -3.1, 3.75, 5.95, 3, 2], [-2.6, -1.5, 3.75, 5.95, 1, 2],   // upper left
    [-1.05, 1.05, 3.75, 5.95, 2, 2], [1.5, 2.6, 3.75, 5.95, 1, 2],   // upper middle
    [3.2, 6.4, 3.75, 5.95, 3, 2],                                    // upper over garage
  ];
  const GAR = [3.2, 6.4, 0.3, 2.85];
  const fs = new THREE.Shape(); fs.moveTo(-W / 2, 0.25); fs.lineTo(W / 2, 0.25); fs.lineTo(W / 2, 6.25); fs.lineTo(-W / 2, 6.25); fs.closePath();
  [...OPEN, GAR].forEach(([a, b, c, d]) => { const h = new THREE.Path(); h.moveTo(a, c); h.lineTo(a, d); h.lineTo(b, d); h.lineTo(b, c); h.closePath(); fs.holes.push(h); });
  const front = new THREE.Mesh(new THREE.ExtrudeGeometry(fs, { depth: 0.3, bevelEnabled: false }), white); front.position.z = ZF - 0.3; front.castShadow = front.receiveShadow = true; H.add(front);
  box(W, 6, 0.3, 0, 3.25, -D / 2 + 0.15, white);          // back wall
  box(0.3, 6, D, -W / 2 + 0.15, 3.25, 0, white);          // left wall
  box(0.3, 6, D, W / 2 - 0.15, 3.25, 0, white);           // right wall
  box(W, 0.25, D, 0, 0.125, 0, white);                    // plinth
  box(W - 0.6, 0.05, D - 0.6, 0, 0.27, 0, floorM, false); // ground floor
  box(W - 0.6, 0.3, D - 0.6, 0, 3.3, 0, white, false);    // first-floor slab
  box(W - 0.6, 0.04, D - 0.6, 0, 3.47, 0, floorM, false);
  box(W - 0.6, 5.9, 0.05, 0, 3.25, -D / 2 + 0.33, inner, false); // warm inner back face
  [-2.9, 3.0].forEach(x => { box(0.14, 2.9, D - 0.7, x, 1.75, 0, inner, false); box(0.14, 2.5, D - 0.7, x, 4.75, 0, inner, false); });
  // portico frame around the entrance bay
  box(0.45, 6.3, 0.7, -1.35, 3.2, ZF + 0.3, white); box(0.45, 6.3, 0.7, 1.35, 3.2, ZF + 0.3, white);
  box(3.15, 0.5, 0.7, 0, 6.1, ZF + 0.3, white);
  box(3.15, 0.18, 1.4, 0, 3.25, ZF + 0.55, white);        // canopy
  // fascia band + hip roof
  box(W + 1.4, 0.4, D + 1.4, 0, 6.45, 0, white);
  const RY0 = 6.65, RY1 = 8.35, EX = W / 2 + 0.7, EZ = D / 2 + 0.7, RX = 3.6;
  const rv = [[-EX, RY0, EZ], [EX, RY0, EZ], [RX, RY1, 0], [-RX, RY1, 0], [-EX, RY0, -EZ], [EX, RY0, -EZ]];
  const tri = [0, 1, 2, 0, 2, 3, 5, 4, 3, 5, 3, 2, 1, 5, 2, 4, 0, 3];
  const rg = new THREE.BufferGeometry(); const rp = []; tri.forEach(i => rp.push(...rv[i])); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.computeVertexNormals();
  const roof = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.75, metalness: 0.15, side: THREE.DoubleSide })); roof.castShadow = roof.receiveShadow = true; H.add(roof);
  // windows: tinted glass + black grid frames
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0x2a3a4a, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false, envMapIntensity: 1.4 });
  const frameGrid = (x0, x1, y0, y1, cols, rows) => {
    const w = x1 - x0, h = y1 - y0, t = 0.07;
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(w, 0); sh.lineTo(w, h); sh.lineTo(0, h); sh.closePath();
    const cw = (w - t * (cols + 1)) / cols, ch = (h - t * (rows + 1)) / rows;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const a = t + c * (cw + t), b = t + r * (ch + t); const p = new THREE.Path(); p.moveTo(a, b); p.lineTo(a, b + ch); p.lineTo(a + cw, b + ch); p.lineTo(a + cw, b); p.closePath(); sh.holes.push(p); }
    const f = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }), black); f.position.set(x0, y0, ZF - 0.12); H.add(f);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassM); g.position.set((x0 + x1) / 2, (y0 + y1) / 2, ZF - 0.1); H.add(g);
  };
  OPEN.forEach(o => frameGrid(...o));
  // garage door with panels
  const gd = box(GAR[1] - GAR[0], GAR[3] - GAR[2], 0.08, (GAR[0] + GAR[1]) / 2, (GAR[2] + GAR[3]) / 2, ZF - 0.2, new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.5, metalness: 0.5 }), false);
  for (let i = 1; i < 6; i++) box(GAR[1] - GAR[0] - 0.1, 0.025, 0.02, gd.position.x, GAR[2] + i * (GAR[3] - GAR[2]) / 6, ZF - 0.15, black, false);
  // wall lights by the door
  const sconceM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false, transparent: true, opacity: 0.2 });
  [-1.35, 1.35].forEach(x => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 0.1), sconceM); s.position.set(x, 2.2, ZF + 0.7); H.add(s); });
  // interior furniture (seen through the glass)
  const furn = M.plastic(0x6a7078, 0.7), wood = M.plastic(0x8a6a4c, 0.6);
  box(2.6, 0.5, 0.95, -4.8, 0.55, -2.6, furn, false); box(1.2, 0.35, 0.8, -4.8, 0.45, -0.9, wood, false);
  box(1.4, 0.95, 2.4, -0.2, 0.75, -1.2, M.plastic(0xe9ecef, 0.3), false);
  box(2.4, 0.45, 2.2, -4.6, 3.75, -2.2, M.plastic(0xd9d4cc, 0.8), false); box(2.0, 0.45, 2.0, 4.8, 3.75, -2.3, M.plastic(0xd9d4cc, 0.8), false);
  const car = new THREE.Mesh(new RoundedBoxGeometry(1.9, 1.2, 4.2, 4, 0.35), M.paint(0x30363e)); car.position.set(4.8, 0.85, -0.6); H.add(car);
  // pendant lamps (glow when power reaches each room)
  const lampM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false, transparent: true, opacity: 0.2 });
  const lamps = [[-4.7, 2.7, 0.6], [-2.05, 2.7, 0.8], [0, 2.7, 0.8], [2.05, 2.7, 0.8], [-4.7, 5.6, 0.6], [-2.05, 5.6, 0.8], [0, 5.6, 0.8], [2.05, 5.6, 0.8], [4.8, 5.6, 0.6]]
    .map(([x, y, z]) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 8), lampM.clone()); l.position.set(x, y, z); H.add(l); return l; });
  const warm = new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const wl1 = new THREE.Mesh(new THREE.PlaneGeometry(W - 1, 2.8), warm); wl1.position.set(0, 1.75, -D / 2 + 0.37); H.add(wl1);
  const wl2 = wl1.clone(); wl2.position.y = 4.85; H.add(wl2);

  /* ---------- solar array on the front roof slope ---------- */
  const pm = new THREE.MeshStandardMaterial({ map: cellTexture(6, 10), metalness: 0.65, roughness: 0.16 });
  const slope = new THREE.Vector3(0, RY1 - RY0, -EZ).normalize(), n = new THREE.Vector3(0, EZ, RY1 - RY0).normalize();
  const L = Math.hypot(EZ, RY1 - RY0), ang = Math.atan2(RY1 - RY0, EZ);
  const onRoof = (x, v, off = 0.09) => new THREE.Vector3(x, RY0, EZ).addScaledVector(slope, v * L).addScaledVector(n, off);
  const pg = new RoundedBoxGeometry(1.02, 0.05, 1.62, 2, 0.015);
  [[0.06, 0.39], [0.42, 0.75]].forEach(([v0, v1]) => {
    const half = lerp(EX, RX, v1) - 0.35, cols = Math.floor(half * 2 / 1.06);
    for (let c = 0; c < cols; c++) {
      const x = -((cols - 1) * 1.06) / 2 + c * 1.06, p = new THREE.Mesh(pg, pm);
      p.position.copy(onRoof(x, (v0 + v1) / 2)); p.rotation.x = -ang; p.castShadow = true; H.add(p);
    }
  });

  /* ---------- plant: inverter, battery, board on the right wall ---------- */
  const XW = W / 2;
  const inv = new THREE.Mesh(new RoundedBoxGeometry(0.24, 1.0, 0.72, 2, 0.04), M.plastic(0xf4f6f8, 0.35)); inv.position.set(XW + 0.12, 1.9, 2.3); inv.castShadow = true; H.add(inv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.2), new THREE.MeshBasicMaterial({ color: 0x57d58e, toneMapped: false })); scr.rotation.y = Math.PI / 2; scr.position.set(XW + 0.25, 2.08, 2.3); H.add(scr);
  const bat = new THREE.Mesh(new RoundedBoxGeometry(0.42, 1.55, 0.85, 2, 0.05), M.plastic(0x2a3038, 0.5)); bat.position.set(XW + 0.21, 0.98, 1.0); bat.castShadow = true; H.add(bat);
  const batBar = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 1.15), new THREE.MeshBasicMaterial({ color: 0x57d58e, toneMapped: false })); batBar.rotation.y = Math.PI / 2; batBar.position.set(XW + 0.43, 0.98, 1.0); H.add(batBar);
  const db = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.7, 0.55, 2, 0.03), M.plastic(0xc9cfd6, 0.4)); db.position.set(XW + 0.08, 1.9, -0.4); H.add(db);

  /* ---------- current: wires + flowing particles ---------- */
  const flows = {};
  const wire = (k, pts, color = 0xffc917, n = 22, size = 0.42) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)), false, 'catmullrom', 0.05);
    const wm = new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity: 0.2 });
    H.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.06, 6, false), wm));
    const f = flowParticles(curve, n, color, size); H.add(f);
    flows[k] = { wm, f, amt: 0, len: curve.getLength() };
  };
  const r0 = onRoof(0, 0.04, 0.16), r1 = onRoof(0, 0.405, 0.16);
  wire('roofA', [[-6.3, r0.y, r0.z], [6.8, r0.y, r0.z], [XW + 0.75, RY0 - 0.1, EZ - 0.3], [XW + 0.2, 6.2, 2.6], [XW + 0.2, 2.45, 2.4]], 0xffc917, 30);
  wire('roofB', [[-4.6, r1.y, r1.z], [5.2, r1.y, r1.z], [XW + 0.6, RY0 + 0.1, 2.4], [XW + 0.25, 6.0, 2.3], [XW + 0.25, 2.45, 2.25]], 0xffc917, 26);
  wire('charge', [[XW + 0.25, 1.35, 2.2], [XW + 0.45, 1.5, 1.6], [XW + 0.45, 1.7, 1.0]], 0x57d58e, 8, 0.36);
  wire('discharge', [[XW + 0.45, 1.7, 1.0], [XW + 0.45, 1.5, 1.6], [XW + 0.25, 1.35, 2.2]], 0x57d58e, 8, 0.36);
  wire('toDb', [[XW + 0.26, 1.9, 1.9], [XW + 0.26, 1.9, -0.1]], 0xffc917, 8);
  wire('lowRun', [[XW + 0.05, 2.2, -0.4], [XW - 0.4, 2.55, -0.4], [XW - 0.6, 2.55, 1.6], [-XW + 0.5, 2.55, 1.6]], 0xffc917, 34);
  wire('upRun', [[XW - 0.4, 2.55, -0.4], [XW - 0.5, 3.6, -0.4], [XW - 0.5, 5.45, -0.4], [XW - 0.6, 5.45, 1.6], [-XW + 0.5, 5.45, 1.6]], 0xffc917, 34);
  wire('grid', [[XW + 6, 4.5, -3], [XW + 2.5, 3.8, -1.6], [XW + 0.1, 2.0, -0.6]], 0x6fa8ff, 10, 0.32);

  /* ---------- timeline ---------- */
  const C = h => new THREE.Color(h);
  const SKY = [[0, C(0x7fb8ea)], [0.3, C(0x98c2e6)], [0.42, C(0xf2b273)], [0.52, C(0xd8735d)], [0.62, C(0x3a3b66)], [0.76, C(0x0d1630)], [1, C(0x060b18)]];
  const LAWN = [[0, C(0x5f9a3e)], [0.45, C(0x7b8a42)], [0.65, C(0x253420)], [1, C(0x0f1a10)]];
  const SUNC = [[0, C(0xfff4dc)], [0.38, C(0xffd29a)], [0.52, C(0xff8a4a)], [0.6, C(0xff6a3a)]];
  const ramp = (stops, p, out) => { let i = 0; while (i < stops.length - 2 && p > stops[i + 1][0]) i++; const [a, ca] = stops[i], [b, cb] = stops[i + 1]; return out.copy(ca).lerp(cb, clamp((p - a) / (b - a))); };
  const pw = (p, keys) => { let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++; const [a, va] = keys[i], [b, vb] = keys[i + 1]; return lerp(va, vb, clamp((p - a) / (b - a))); };
  const sky = new THREE.Color(), tmp = new THREE.Color(), look = new THREE.Vector3();
  const ptr = pointer();
  let lastHud = '';

  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    ramp(SKY, p, sky); scene.background = sky; scene.fog.color.copy(sky);
    ramp(LAWN, p, lawnM.color);
    const night = seg(p, 0.48, 0.72), dusk = seg(p, 0.36, 0.56);
    // sun sets behind-left; moon rises on the right
    const s = seg(p, 0, 0.6), sa = lerp(0.85, -0.08, s), sz = lerp(0.35, 2.3, s);
    sun.position.set(Math.cos(sz) * 75, Math.sin(sa) * 70 - 2, -Math.sin(sz) * 30 - 55);
    halo.position.copy(sun.position); sun.visible = halo.visible = sun.position.y > -3;
    ramp(SUNC, p, sun.material.color); halo.material.opacity = 0.5 + dusk * 0.45;
    sunL.position.copy(sun.position).multiplyScalar(0.45); sunL.position.y = Math.max(sunL.position.y, 2);
    sunL.color.copy(sun.material.color); sunL.intensity = 2.9 * (1 - seg(p, 0.42, 0.62));
    const m = seg(p, 0.55, 1);
    moon.position.set(lerp(85, 40, m), lerp(-6, 34, m), -70); mhalo.position.copy(moon.position);
    moon.visible = mhalo.visible = moon.position.y > -4; mhalo.material.opacity = 0.6 * night;
    moonL.intensity = 0.6 * night;
    stars.material.opacity = seg(p, 0.62, 0.85) * 0.9; stars.rotation.y = t * 0.004;
    clouds.forEach((c, i) => { c.material.opacity = 0.55 * (1 - night) ; c.material.color.copy(tmp.set(0xffffff).lerp(C(0xffb48a), dusk)); c.position.x += dt * (0.3 + i * 0.1); });
    hemi.intensity = lerp(0.95, 0.14, night); hemi.color.copy(tmp.copy(sky).lerp(C(0xffffff), 0.45));
    S.renderer.toneMappingExposure = lerp(0.95, 1.0, night);
    // lights inside and out
    const lit = clamp(seg(p, 0.4, 0.6));
    lamps.forEach((l, i) => { l.material.opacity = 0.2 + 0.8 * clamp(lit * 1.6 - i * 0.07); });
    warm.opacity = 0.55 * night; sconceM.opacity = 0.2 + 0.8 * night;
    inLow.intensity = 3 * night; inUp.intensity = 3 * night; porch.intensity = 5 * night;
    glassM.opacity = lerp(0.55, 0.22, night);
    // energy flows
    const solar = 1 - seg(p, 0.3, 0.56), chg = clamp(1 - seg(p, 0.2, 0.42)), dis = seg(p, 0.42, 0.58);
    const want = { roofA: solar, roofB: solar, charge: chg, discharge: dis, toDb: 1, lowRun: 0.55 + 0.45 * lit, upRun: 0.45 + 0.55 * lit, grid: 0.35 * (1 - seg(p, 0.6, 0.66)) * seg(p, 0.5, 0.56) };
    for (const k in flows) {
      const o = flows[k]; o.amt += (want[k] - o.amt) * Math.min(1, (dt || 0.016) * 4);
      o.f.userData.update(t, 1.1 / Math.max(1, o.len * 0.3), o.amt); o.wm.opacity = 0.1 + o.amt * 0.55;
    }
    batBar.scale.y = pw(p, [[0, 0.62], [0.4, 1], [0.55, 0.97], [1, 0.58]]); batBar.position.y = 0.98 - (1 - batBar.scale.y) * 0.575;
    // camera: slow orbit from the front-right corner toward the front
    const wide = S.aspect > 1.2, tall = S.aspect < 0.8;
    const th = lerp(0.62, 0.22, p) + ptr.x * 0.04, r = tall ? 62 : wide ? 42 : 48;
    S.camera.position.set(Math.sin(th) * r, lerp(16, 11, p) - ptr.y * 0.5 + (tall ? 6 : 0), Math.cos(th) * r);
    look.set(wide ? -7.5 : 0.5, tall ? 1.5 : 3.2, 0); S.camera.lookAt(look);
    // read-out
    const hr = pw(p, [[0, 12], [0.42, 17.4], [0.6, 19.2], [0.75, 21], [1, 23.5]]);
    const kw = 8.2 * Math.pow(solar, 1.2), load = pw(p, [[0, 1.4], [0.45, 2.2], [0.62, 2.9], [0.8, 1.8], [1, 0.9]]);
    const soc = Math.round(batBar.scale.y * 100);
    const src = p < 0.32 ? 'Solar' : p < 0.5 ? 'Solar + battery' : p < 0.66 ? 'Battery' : 'Battery · grid off';
    const H2 = Math.floor(hr), Mi = Math.floor((hr - H2) * 60 / 5) * 5;
    const str = `${String(H2).padStart(2, '0')}:${String(Mi).padStart(2, '0')}|${kw.toFixed(1)}|${soc}|${load.toFixed(1)}|${src}`;
    if (str !== lastHud) {
      lastHud = str; const [a, b, c2, d, e] = str.split('|');
      const set = (k, v) => { const nn = hud(k); if (nn) nn.textContent = v; };
      set('t', a); set('solar', b + ' kW'); set('bat', c2 + '%'); set('load', d + ' kW'); set('src', e);
      const bb = document.querySelector('[data-dh-bar]'); if (bb) bb.style.transform = `scaleX(${c2 / 100})`;
    }
  });
}

function sprite(rgb, s, op = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, `rgba(${rgb},.9)`); r.addColorStop(0.3, `rgba(${rgb},.4)`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: op, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  sp.scale.set(s, s, 1); return sp;
}
