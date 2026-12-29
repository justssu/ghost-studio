// Physics
'use strict';

// ---------- physics ----------
const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -12, 0) });
world.broadphase = new CANNON.SAPBroadphase(world);
world.defaultContactMaterial.friction = 0.3;
world.defaultContactMaterial.restitution = 0.55;
const WALL = 12;
[
  [0, 0, 0, -Math.PI / 2, 0, 0],
  [-WALL, 0, 0, 0, Math.PI / 2, 0],
  [WALL, 0, 0, 0, -Math.PI / 2, 0],
  [0, 0, -WALL, 0, 0, 0],
  [0, 0, WALL, 0, Math.PI, 0],
  [0, 16, 0, Math.PI / 2, 0, 0],
].forEach(([x, y, z, rx, ry, rz]) => {
  const b = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() });
  b.position.set(x, y, z);
  b.quaternion.setFromEuler(rx, ry, rz);
  world.addBody(b);
});
const mouseBody = new CANNON.Body({ type: CANNON.Body.KINEMATIC });
world.addBody(mouseBody);
const bodies = new Map();
let grab = null;
const scaleKey = g => g.scale.x.toFixed(3) + ',' + g.scale.y.toFixed(3) + ',' + g.scale.z.toFixed(3);
function buildBody(g) {
  const old = bodies.get(g);
  if (old) world.removeBody(old);
  const m = g.children[0],
    u = g.userData,
    s = g.scale,
    sm = Math.max(s.x, s.y, s.z);
  g.quaternion.multiply(m.quaternion);
  m.quaternion.identity();
  m.position.set(0, 0, 0);
  const b = new CANNON.Body({ mass: 1, linearDamping: 0.04, angularDamping: 0.08 });
  const sph = (r, x = 0, y = 0, z = 0) =>
    b.addShape(new CANNON.Sphere(r * sm), new CANNON.Vec3(x * s.x, y * s.y, z * s.z));
  const box = (hx, hy, hz) => b.addShape(new CANNON.Box(new CANNON.Vec3(hx * s.x, hy * s.y, hz * s.z)));
  let mass = sm ** 3;
  if (u.path && u.kind !== 'stroke') {
    u.path.forEach(q => sph(u.R, q.x, q.y, q.z));
    mass = Math.min(4, u.path.length * u.R ** 3 * 8) * sm ** 3;
  } else
    switch (u.kind) {
      case 'sphere':
        sph(0.9);
        break;
      case 'blob':
        sph(0.95);
        break;
      case 'cube':
        box(0.65, 0.65, 0.65);
        break;
      case 'capsule':
        [-0.55, 0, 0.55].forEach(y => sph(0.48, 0, y, 0));
        break;
      case 'ring':
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          sph(0.32, Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0);
        }
        break;
      case 'knot':
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * Math.PI * 2,
            cs = Math.cos(1.5 * a);
          sph(0.24, 0.35 * (2 + cs) * Math.cos(a), 0.35 * (2 + cs) * Math.sin(a), 0.35 * Math.sin(1.5 * a));
        }
        break;
      case 'text':
        box(u.bbox.x / 2, u.bbox.y / 2, u.bbox.z / 2);
        mass *= u.bbox.x * 0.5;
        break;
      case 'stroke':
      case 'spring':
      case 'flower':
        u.path.forEach(q => sph(u.R, q.x, q.y, q.z));
        mass = u.path.length * u.R ** 3 * 8 * sm ** 3;
        break;
      case 'heart':
        sph(0.52, -0.46, 0.3, 0);
        sph(0.52, 0.46, 0.3, 0);
        sph(0.45, 0, -0.25, 0);
        sph(0.25, 0, -0.68, 0);
        break;
      case 'star':
        sph(0.48);
        for (let i = 0; i < 5; i++) {
          const a = Math.PI / 2 + (i * Math.PI * 2) / 5;
          sph(0.26, Math.cos(a) * 0.7, Math.sin(a) * 0.7 - 0.03, 0);
        }
        break;
      case 'gem':
        sph(0.72, 0, 0.05, 0);
        sph(0.3, 0, -0.55, 0);
        break;
      case 'drop':
        sph(0.62, 0, -0.3, 0);
        sph(0.4, 0, 0.3, 0);
        sph(0.2, 0, 0.75, 0);
        break;
      case 'twist':
        [-0.7, -0.35, 0, 0.35, 0.7].forEach(y => sph(0.42, 0, y * 1.1, 0));
        break;
      default: {
        const gm = m.geometry;
        if (!gm.boundingSphere) gm.computeBoundingSphere();
        sph(gm.boundingSphere.radius * 0.72);
      }
    }
  b.mass = THREE.MathUtils.clamp(mass, 0.15, 8);
  b.updateMassProperties();
  b.position.copy(g.position);
  b.quaternion.copy(g.quaternion);
  world.addBody(b);
  bodies.set(g, b);
  u.bodyScale = scaleKey(g);
  u.bodyDirty = false;
}
function setPhysics(on) {
  state.physics = on;
  $('physics').checked = on;
  $('physBtn')?.classList.toggle('on', on);
  if (!on) {
    endGrab();
    for (const b of bodies.values()) world.removeBody(b);
    bodies.clear();
  }
}
function shake() {
  if (!state.physics) setPhysics(true);
  for (const g of art.children) if (g.userData.art && !g.userData.sabit && !bodies.has(g)) buildBody(g);
  for (const b of bodies.values()) {
    const r = () => Math.random() - 0.5;
    b.applyImpulse(new CANNON.Vec3(r() * 6, 7 + Math.random() * 5, r() * 6).scale(b.mass));
    b.angularVelocity.set(r() * 8, r() * 8, r() * 8);
  }
}
function endGrab() {
  if (grab) {
    controls.enabled = true;
    world.removeConstraint(grab);
    grab = null;
    canvas.style.cursor = state.tool === 'select' ? 'default' : 'crosshair';
  }
}
function physicsStep(dt) {
  for (const g of art.children)
    if (
      g.userData.art &&
      !g.userData.sabit &&
      (!bodies.has(g) || g.userData.bodyDirty || g.userData.bodyScale !== scaleKey(g))
    )
      buildBody(g);
  for (const [g, b] of bodies)
    if (g.parent !== art) {
      world.removeBody(b);
      bodies.delete(g);
    }
  const held = (tc.dragging || modal) && selected ? bodies.get(selected) : null;
  if (held) {
    held.position.copy(selected.position);
    held.quaternion.copy(selected.quaternion);
    held.velocity.setZero();
    held.angularVelocity.setZero();
  }
  world.step(1 / 60, Math.min(dt, 0.05), 4);
  for (const [g, b] of bodies) {
    if (b === held) continue;
    if (b.position.y < -20) {
      b.position.set(0, 8, 0);
      b.velocity.setZero();
    }
    g.position.copy(b.position);
    g.quaternion.copy(b.quaternion);
  }
}
