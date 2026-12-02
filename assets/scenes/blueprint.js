// About: a blueprint of a building draws itself line by line as you scroll the story.
import { stage, THREE, seg, eo, lerp, pointer, fitZ } from './kit.js';

const host = document.getElementById('sceneGL');
const S = stage(host, { bg: 0x06101b, cam: [16, 10, 18], fov: 34, bloomStrength: 0.9, bloomThreshold: 0.3, bloomRadius: 0.6, env: 0 });
if (S) {
  const { scene } = S;
  const sec = host.closest('.about-bp');
  if (window.ScrollTrigger && sec) ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: s => window.NK.emitScene('blueprint', s.progress) });
  S.bind('blueprint', 4);
  const mat = (c, o = 1) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o });
  const groups = [];
  const addEdges = (geo, pos, c = 0x4a8bc7, o = 0.9) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo), mat(c, o)); l.position.set(...pos); scene.add(l); groups.push(l); l.userData.n = l.geometry.attributes.position.count; return l; };
  // grid
  const grid = new THREE.GridHelper(60, 60, 0x1e3a56, 0x10243a); scene.add(grid);
  // podium + tower floors
  addEdges(new THREE.BoxGeometry(14, 1.2, 10), [0, 0.6, 0]);
  for (let f = 0; f < 9; f++) addEdges(new THREE.BoxGeometry(8, 1.1, 6, 6, 1, 4), [-1.5, 1.75 + f * 1.15, -0.5]);
  addEdges(new THREE.BoxGeometry(3, 1, 2), [-2.5, 12.6, -1], 0xffc917);
  // rooftop panels rows
  for (let r = 0; r < 3; r++) addEdges(new THREE.BoxGeometry(4, 0.05, 0.9), [0.5, 12.3, -2 + r * 1.3], 0xffc917);
  // side annex
  addEdges(new THREE.BoxGeometry(5, 3, 6, 4, 2, 4), [6.5, 2.7, 1.5]);
  // mast
  addEdges(new THREE.CylinderGeometry(0.1, 0.18, 6, 6, 4), [1.8, 15.1, 1.5], 0xffc917);
  // dimension lines
  const dims = new THREE.Group(); scene.add(dims);
  const dl = (a, b) => { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]); const l = new THREE.Line(g, mat(0xffc917, 0.7)); dims.add(l); };
  dl([-7, 0, 6.5], [7, 0, 6.5]); dl([-7, -0.3, 6.5], [-7, 0.3, 6.5]); dl([7, -0.3, 6.5], [7, 0.3, 6.5]);
  dl([-8, 0, -6], [-8, 12.2, -6]);
  const ptr = pointer();
  S.frame(({ p, t, dt }) => {
    ptr.update(dt);
    const draw = seg(p, 0, 0.7);
    groups.forEach((g, i) => { const s = seg(draw, i / groups.length * 0.8, i / groups.length * 0.8 + 0.2); g.geometry.setDrawRange(0, Math.floor(g.userData.n * s / 2) * 2); });
    dims.children.forEach(l => l.material.opacity = seg(p, 0.6, 0.8) * 0.7);
    const a = 0.8 + p * 1.6 + ptr.x * 0.08;
    S.camera.position.set(Math.cos(a) * fitZ(S, 26), 10 + p * 6 - ptr.y, Math.sin(a) * fitZ(S, 26));
    S.camera.lookAt(0, 5, 0);
  });
}
