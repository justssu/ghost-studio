// Sea life
'use strict';

// ---------- jellyfish (scenery: not selectable, never cleared) ----------
const ambient = new THREE.Group();
scene.add(ambient);
const jellyGeo = jellyGeometry();
['Liquid', 'Aqua', 'Liquid', 'Grape', 'Bubble'].forEach((name, i) => {
  const m = new THREE.Mesh(jellyGeo, makeMaterial({ ...PRESETS[name] }));
  m.userData = {
    r: 4.5 + i * 0.85,
    h: 2.6 + ((i * 1.7) % 4.2),
    sp: (0.045 + 0.012 * i) * (i % 2 ? 1 : -1),
    ph: i * 1.3,
    s: 0.55 + 0.22 * (i % 3),
  };
  ambient.add(m);
});
function updateJellies(t) {
  for (const m of ambient.children) {
    const u = m.userData,
      a = t * u.sp + u.ph,
      p = Math.sin(t * 1.6 + u.ph);
    m.position.set(Math.cos(a) * u.r, u.h + Math.sin(t * 0.4 + u.ph) * 0.7 + p * 0.08, Math.sin(a) * u.r - 5);
    m.scale.set(u.s * (1 + 0.06 * p), u.s * (1 - 0.1 * p), u.s * (1 + 0.06 * p));
    m.rotation.set(0.18 * Math.sin(t * 0.3 + u.ph), -a, 0.15 * Math.cos(t * 0.25 + u.ph));
  }
}

// ---------- fish, bubbles, starfish, shells, an anchor ----------
const floaters = new THREE.Group();
scene.add(floaters);
function fishGeometry() {
  const body = new THREE.SphereGeometry(0.5, 36, 22);
  body.scale(1, 0.55, 0.32);
  const tail = new THREE.ConeGeometry(0.34, 0.5, 24);
  tail.scale(1, 1, 0.16);
  tail.rotateZ(-Math.PI / 2);
  tail.translate(-0.66, 0, 0);
  const fin = new THREE.ConeGeometry(0.16, 0.3, 20);
  fin.scale(1, 1, 0.14);
  fin.rotateZ(0.5);
  fin.translate(0, 0.33, 0);
  return mergeGeometries([body, tail, fin]);
}
function anchorGeometry() {
  const shaft = new THREE.CapsuleGeometry(0.07, 1.4, 8, 20);
  const ring = new THREE.TorusGeometry(0.18, 0.05, 16, 40);
  ring.translate(0, 0.92, 0);
  const bar = new THREE.CapsuleGeometry(0.05, 0.7, 8, 16);
  bar.rotateZ(Math.PI / 2);
  bar.translate(0, 0.55, 0);
  const arc = new THREE.TorusGeometry(0.55, 0.07, 16, 48, Math.PI);
  arc.rotateZ(Math.PI);
  arc.translate(0, -0.25, 0);
  const f1 = new THREE.ConeGeometry(0.15, 0.32, 20);
  f1.translate(0.55, -0.1, 0);
  const f2 = f1.clone();
  f2.translate(-1.1, 0, 0);
  return mergeGeometries([shaft, ring, bar, arc, f1, f2]);
}
{
  const add = (geo, preset, data) => {
    const m = new THREE.Mesh(geo, makeMaterial({ ...PRESETS[preset] }));
    m.userData = data;
    floaters.add(m);
    return m;
  };
  const fishGeo = fishGeometry();
  ['Aqua', 'Liquid', 'Peach', 'Aqua', 'Liquid', 'Grape', 'Peach'].forEach((name, i) =>
    add(fishGeo, name, {
      kind: 'fish',
      r: 7.2 + (i % 3) * 0.5,
      h: 4.6 + (i % 4) * 0.45,
      lag: i * 0.11,
      ph: i * 2.1,
      s: 0.5 + 0.12 * (i % 3),
    }),
  );
  const bubGeo = new THREE.SphereGeometry(1, 24, 16);
  for (let i = 0; i < 10; i++)
    add(bubGeo, 'Bubble', {
      kind: 'bubble',
      x: Math.sin(i * 2.4) * 8,
      z: -4 + Math.cos(i * 1.7) * 5,
      sp: 0.25 + 0.05 * (i % 4),
      ph: i * 1.3,
      s: 0.1 + 0.05 * (i % 3),
    });
  const starGeo = starGeometry(),
    shGeo = shellGeometry();
  add(starGeo, 'Candy', { kind: 'drift', p: [-7.5, 1.6, -2.5], s: 0.55, ph: 0.4 });
  add(starGeo, 'Peach', { kind: 'drift', p: [7.2, 6.4, -6.5], s: 0.45, ph: 2.2 });
  add(shGeo, 'Peach', { kind: 'drift', p: [6.8, 1.3, -1.5], s: 0.5, ph: 4.1 });
  add(shGeo, 'Liquid', { kind: 'drift', p: [-6.2, 6.6, -7.5], s: 0.6, ph: 5.3 });
  add(anchorGeometry(), 'Holo', { kind: 'drift', p: [9, 3.2, -10], s: 1.7, ph: 1.1, slow: true });
}
function updateFloaters(t) {
  for (const m of floaters.children) {
    const u = m.userData;
    if (u.kind === 'fish') {
      const a = t * 0.07 - u.lag + 2.4;
      m.position.set(Math.cos(a) * u.r, u.h + Math.sin(t * 0.7 + u.ph) * 0.25, Math.sin(a) * u.r - 5);
      m.rotation.set(0, Math.atan2(-Math.cos(a), -Math.sin(a)) + 0.22 * Math.sin(t * 5 + u.ph), 0);
      m.scale.setScalar(u.s);
    } else if (u.kind === 'bubble') {
      const y = ((t * u.sp + u.ph * 3) % 9.5) - 0.5;
      m.position.set(u.x + Math.sin(t * 0.9 + u.ph) * 0.2, y, u.z);
      m.scale.setScalar(u.s * (0.6 + 0.05 * y));
    } else {
      const k = u.slow ? 0.25 : 1;
      m.position.set(
        u.p[0] + Math.sin(t * 0.2 + u.ph) * 0.4,
        u.p[1] + Math.sin(t * 0.35 + u.ph) * 0.45,
        u.p[2],
      );
      m.rotation.set(
        0.3 * Math.sin(t * 0.22 * k + u.ph),
        t * 0.12 * k + u.ph,
        0.25 * Math.cos(t * 0.18 * k + u.ph),
      );
      m.scale.setScalar(u.s);
    }
  }
}

setSeaLife(false); // sea life can be turned on in the World tab
