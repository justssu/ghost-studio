// State, move, rotate, scale
'use strict';

// ---------- state and transforms ----------
const state = {
  shape: 'sphere',
  tool: 'draw',
  float: true,
  mirror: true,
  size: 0.55,
  depth: 0,
  ca: 0.012,
  physics: false,
};
const clock = new THREE.Clock();
let selected = null,
  stroke = null;

const tc = new TransformControls(camera, canvas);
tc.setSize(0.85);
scene.add(tc.getHelper());
let tcBefore = null;
tc.addEventListener('dragging-changed', e => {
  controls.enabled = !e.value;
  if (e.value) tcBefore = snap(selected);
  else if (tcBefore && selected) {
    recordXf(selected, tcBefore);
    tcBefore = null;
  }
});
// every move, rotate or scale is a single undo step
const snap = g => ({ p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone() });
function applySnap(g, s) {
  g.position.copy(s.p);
  g.quaternion.copy(s.q);
  g.scale.copy(s.s);
  g.userData.bodyDirty = true;
}
function recordXf(g, before) {
  const after = snap(g);
  if (before.p.equals(after.p) && before.q.equals(after.q) && before.s.equals(after.s)) return;
  g.userData.still = true;
  g.userData.bodyDirty = true;
  history.push({ type: 'xf', obj: g, before, after });
}

// transform with G / R / S; X Y Z lock an axis, digits give an exact value
const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const AXCOL = { x: 0xff4d5e, y: 0x7ddc3a, z: 0x4d9bff };
const ptrAt = { x: innerWidth / 2, y: innerHeight / 2 };
let modal = null;
const axisLine = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-500, 0, 0), new THREE.Vector3(500, 0, 0)]),
  new THREE.LineBasicMaterial({
    transparent: true,
    opacity: 0.9,
    depthTest: false,
    fog: false,
    toneMapped: false,
  }),
);
axisLine.visible = false;
axisLine.renderOrder = 50;
axisLine.frustumCulled = false;
scene.add(axisLine);
function toScreen(v) {
  const p = v.clone().project(camera);
  return { x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight };
}
function startModal(mode) {
  if (!selected || tc.dragging || grab) return;
  if (modal) {
    if (modal.mode === 'rotate' && mode === 'rotate') {
      modal.ball = !modal.ball;
      modal.axis = null;
    } else {
      applySnap(selected, modal.before);
      modal.mode = mode;
      modal.axis = null;
      modal.ball = false;
    }
    modal.num = '';
  } else {
    modal = { mode, before: snap(selected), axis: null, num: '', ball: false };
    tc.detach();
    controls.enabled = false;
  }
  modal.sx = modal.lx = ptrAt.x;
  modal.sy = modal.ly = ptrAt.y;
  modal.turn = 0;
  modal.fine = 0;
  updateModal();
}
function planePoint(x, y, through) {
  setRay({ clientX: x, clientY: y });
  setPlane(through);
  return hitPlane();
}
function updateModal() {
  if (!modal || !selected) return;
  const M = modal,
    g = selected,
    b = M.before,
    c = toScreen(b.p),
    x = ptrAt.x,
    y = ptrAt.y;
  const typed = M.num !== '' && M.num !== '-' && M.num !== '.' && isFinite(+M.num) ? +M.num : null;
  applySnap(g, b);
  let label = '';
  if (M.mode === 'move') {
    const d = new THREE.Vector3();
    if (typed !== null) d.copy(AXES[M.axis || 'x']).multiplyScalar(typed);
    else if (M.axis) {
      const e = toScreen(b.p.clone().addScaledVector(AXES[M.axis], 0.1)),
        ux = (e.x - c.x) * 10,
        uy = (e.y - c.y) * 10,
        l2 = ux * ux + uy * uy;
      if (l2 > 4) d.copy(AXES[M.axis]).multiplyScalar(((x - M.sx) * ux + (y - M.sy) * uy) / l2);
    } else {
      const p1 = planePoint(x, y, b.p),
        p0 = planePoint(M.sx, M.sy, b.p);
      if (p0 && p1) d.subVectors(p1, p0);
    }
    g.position.copy(b.p).add(d);
    label = `Move  X ${d.x.toFixed(2)}  Y ${d.y.toFixed(2)}  Z ${d.z.toFixed(2)}`;
  } else if (M.mode === 'rotate') {
    const view = camera.getWorldDirection(new THREE.Vector3()).negate(),
      q = new THREE.Quaternion();
    if (M.ball && typed === null) {
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion),
        up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      const ax = up.multiplyScalar(x - M.sx).addScaledVector(right, y - M.sy),
        l = ax.length();
      if (l > 0) q.setFromAxisAngle(ax.divideScalar(l), l * 0.01);
      label = 'Free rotate';
    } else {
      const a0 = Math.atan2(c.y - M.ly, M.lx - c.x),
        a1 = Math.atan2(c.y - y, x - c.x);
      M.turn += Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
      M.lx = x;
      M.ly = y;
      const ax = M.axis ? AXES[M.axis] : view,
        ang = typed !== null ? (typed * Math.PI) / 180 : M.turn * (ax.dot(view) >= 0 ? 1 : -1);
      q.setFromAxisAngle(ax, ang);
      label = `Rotate  ${((ang * 180) / Math.PI).toFixed(1)}°`;
    }
    g.quaternion.copy(b.q).premultiply(q);
  } else {
    const r0 = Math.max(12, Math.hypot(M.sx - c.x, M.sy - c.y)),
      k0 = typed !== null ? typed : Math.hypot(x - c.x, y - c.y) / r0;
    const k = Math.max(0.01, Math.abs(k0));
    if (M.axis) g.scale[M.axis] = b.s[M.axis] * k;
    else g.scale.multiplyScalar(k);
    label = `Scale  ${k.toFixed(2)}`;
  }
  axisLine.visible = !!M.axis;
  if (M.axis) {
    axisLine.position.copy(b.p);
    axisLine.material.color.set(AXCOL[M.axis]);
    const dir = AXES[M.axis].clone();
    if (M.mode === 'scale') dir.applyQuaternion(b.q);
    axisLine.quaternion.setFromUnitVectors(AXES.x, dir);
  }
  $('modalMsg').hidden = false;
  $('modalMsg').textContent =
    label +
    (M.axis ? `  ·  ${M.axis.toUpperCase()} ekseni` : '') +
    (M.num ? `  ·  [${M.num}]` : '') +
    '  —  X Y Z: axis, click: confirm, Esc: cancel';
}
function endModal(ok) {
  if (!modal) return;
  const b = modal.before,
    g = selected;
  modal = null;
  axisLine.visible = false;
  $('modalMsg').hidden = true;
  controls.enabled = true;
  if (!g) return;
  if (ok) recordXf(g, b);
  else applySnap(g, b);
  tc.attach(g);
}
function modalKey(e) {
  const k = e.key.toLowerCase();
  if (e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  if (k === 'escape') endModal(false);
  else if (k === 'enter' || k === ' ') endModal(true);
  else if (AXES[k]) {
    modal.axis = modal.axis === k ? null : k;
    modal.ball = false;
    modal.turn = 0;
    modal.lx = modal.sx;
    modal.ly = modal.sy;
    updateModal();
  } else if (k === 'g') startModal('move');
  else if (k === 'r') startModal('rotate');
  else if (k === 's') startModal('scale');
  else if (k === 'backspace') {
    modal.num = modal.num.slice(0, -1);
    updateModal();
  } else if (k === '-') {
    modal.num = modal.num.startsWith('-') ? modal.num.slice(1) : '-' + modal.num;
    updateModal();
  } else if (/^[0-9.,]$/.test(k)) {
    modal.num += k === ',' ? '.' : k;
    updateModal();
  }
}
addEventListener(
  'pointermove',
  e => {
    ptrAt.x = e.clientX;
    ptrAt.y = e.clientY;
    if (modal) updateModal();
  },
  true,
);
addEventListener(
  'pointerdown',
  e => {
    ptrAt.x = e.clientX;
    ptrAt.y = e.clientY;
    if (!modal) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.pointerType === 'touch') return;
    endModal(e.button !== 2);
  },
  true,
);
function duplicate() {
  if (!selected || modal) return;
  if (hayalet?.cogalt(selected)) return;
  const s = selected,
    u = s.userData,
    m = s.children[0];
  const geo = m.geometry.clone();
  geo.computeBoundingBox();
  const mesh = new THREE.Mesh(geo, makeMaterial(u.params));
  mesh.position.copy(m.position);
  mesh.quaternion.copy(m.quaternion);
  const g = new THREE.Group();
  g.add(mesh);
  mesh.userData.root = g;
  g.userData = { ...u, params: { ...u.params }, born: -10, bodyDirty: true };
  if (u.stroke) g.userData.stroke = { lines: u.stroke.lines, o: { ...u.stroke.o } };
  g.position.copy(s.position);
  g.quaternion.copy(s.quaternion);
  g.scale.copy(s.scale);
  art.add(g);
  history.push({ type: 'add', obj: g });
  select(g);
  startModal('move');
}
