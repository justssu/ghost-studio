// Drawing in space
'use strict';

// ---------- drawing ----------
const UP = new THREE.Vector3(0, 1, 0);
function beginStroke(e) {
  if (stroke?.mode === 'pen') {
    const a = toScreen(stroke.pts[0]);
    if (stroke.pts.length > 2 && Math.hypot(a.x - e.clientX, a.y - e.clientY) < 14) {
      stroke.o.closed = true;
      finishStroke();
      return;
    }
    const p = drawPoint(e);
    if (p) {
      stroke.pts.push(p);
      stroke.w.push(1);
      stroke.hover = null;
      stroke.dirty = true;
    }
    return;
  }
  const hit = drawSet.on === 'view' || drawSet.on === 'surface' ? pickArt() : null,
    view = camera.getWorldDirection(new THREE.Vector3()).negate();
  if (drawSet.on === 'floor') plane.setFromNormalAndCoplanarPoint(UP, new THREE.Vector3(0, brush.size, 0));
  else if (drawSet.on === 'wall')
    plane.setFromNormalAndCoplanarPoint(
      new THREE.Vector3(0, 0, view.z < 0 ? -1 : 1),
      controls.target.clone().setZ(controls.target.z + state.depth),
    );
  else setPlane(hit ? hit.point : null);
  const n = drawSet.on === 'surface' ? view : plane.normal.clone(),
    right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion),
    up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  right.addScaledVector(n, -right.dot(n)).normalize();
  const v = new THREE.Vector3().crossVectors(n, right);
  if (v.dot(up) < 0) v.negate();
  stroke = {
    mode: drawSet.mode,
    pts: [],
    w: [],
    o: { ...brush, n, nib: right.clone().add(v).normalize() },
    right,
    v,
    center: controls.target.clone(),
    group: null,
    dirty: true,
    anchor: null,
    t: e.timeStamp,
    x: e.clientX,
    y: e.clientY,
    pr: 0.6,
  };
  const p = drawPoint(e);
  if (!p) {
    stroke = null;
    return;
  }
  stroke.pts.push(p);
  stroke.w.push(e.pointerType === 'pen' ? e.pressure : 0.6);
  stroke.smooth = p.clone();
  stroke.raw = p.clone();
  stroke.start = p.clone();
  if (stroke.mode === 'pen') {
    $('modalMsg').hidden = false;
    $('modalMsg').textContent =
      'Click to add a point  ·  click the first point to close  ·  Enter or double click: finish  ·  Esc: cancel';
  } else canvas.setPointerCapture(e.pointerId);
}
function drawPoint(e) {
  setRay(e);
  let p = null;
  if (drawSet.on === 'surface') {
    const hit = pickArt();
    if (hit) p = hit.point.addScaledVector(hit.normal, stroke.o.size * 0.55);
    else if (stroke.raw) setPlane(stroke.raw);
  }
  p ||= hitPlane();
  if (!p || p.distanceTo(camera.position) > 80) return null;
  if (drawSet.snap) {
    const s = 0.25;
    p.set(Math.round(p.x / s) * s, Math.round(p.y / s) * s, Math.round(p.z / s) * s);
    if (drawSet.on === 'floor') p.y = stroke.o.size;
  }
  return p;
}
function moveStroke(e) {
  const S = stroke;
  if (S.mode === 'pen') {
    const p = drawPoint(e);
    if (p) {
      S.hover = p;
      S.dirty = true;
    }
    return;
  }
  if (S.mode === 'line') {
    const p = drawPoint(e);
    if (!p) return;
    if (e.shiftKey) {
      const d = p.clone().sub(S.start),
        x = d.dot(S.right),
        y = d.dot(S.v),
        l = Math.hypot(x, y),
        st = Math.PI / 12,
        a = Math.round(Math.atan2(y, x) / st) * st;
      p.copy(S.start)
        .addScaledVector(S.right, Math.cos(a) * l)
        .addScaledVector(S.v, Math.sin(a) * l);
    }
    S.pts = [S.start, p];
    S.w = [1, 1];
    S.dirty = true;
    return;
  }
  if (S.mode === 'circle') {
    const p = drawPoint(e);
    if (!p) return;
    const d = p.clone().sub(S.start),
      rx = e.shiftKey ? Math.abs(d.dot(S.right)) : d.length(),
      ry = e.shiftKey ? Math.abs(d.dot(S.v)) : rx;
    S.pts = [];
    S.w = [];
    S.r = Math.max(rx, ry);
    S.o.closed = true;
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      S.pts.push(
        S.start
          .clone()
          .addScaledVector(S.right, Math.cos(a) * rx)
          .addScaledVector(S.v, Math.sin(a) * ry),
      );
      S.w.push(1);
    }
    S.dirty = true;
    return;
  }
  const evs = drawSet.on === 'surface' ? [e] : e.getCoalescedEvents?.() || [];
  if (!evs.length) evs.push(e);
  for (const ev of evs) {
    const p = drawPoint(ev);
    if (!p) continue;
    S.raw.copy(p);
    // pen pressure if there is a pen, otherwise slow = thick, fast = thin
    const dt = Math.max(1, ev.timeStamp - S.t),
      sp = Math.hypot(ev.clientX - S.x, ev.clientY - S.y) / dt;
    S.t = ev.timeStamp;
    S.x = ev.clientX;
    S.y = ev.clientY;
    S.pr +=
      ((ev.pointerType === 'pen' ? ev.pressure : THREE.MathUtils.clamp(1.05 - sp * 0.5, 0.05, 1)) - S.pr) *
      0.18;
    if (e.shiftKey) {
      S.anchor ??= S.pts.length;
      S.pts.length = S.w.length = S.anchor;
      S.pts.push(p);
      S.w.push(S.pr);
      S.smooth.copy(p);
      S.dirty = true;
      continue;
    }
    S.anchor = null;
    S.smooth.lerp(p, 1 - drawSet.stab * 0.94);
    if (S.pts[S.pts.length - 1].distanceTo(S.smooth) > S.o.size * 0.22) {
      S.pts.push(S.smooth.clone());
      S.w.push(S.pr);
      S.dirty = true;
    }
  }
}
function strokeLines(S) {
  const pts = S.hover ? [...S.pts, S.hover] : S.pts,
    w = S.hover ? [...S.w, 1] : S.w,
    out = [{ pts: pts.map(p => p.clone()), w: [...w] }];
  if (drawSet.sym === 'm')
    out.push({
      pts: pts.map(p => p.clone().addScaledVector(S.right, -2 * p.clone().sub(S.center).dot(S.right))),
      w: [...w],
    });
  else
    for (let k = 1; k < +drawSet.sym; k++)
      out.push({
        pts: pts.map(p =>
          p
            .clone()
            .sub(S.center)
            .applyAxisAngle(S.o.n, (k / +drawSet.sym) * Math.PI * 2)
            .add(S.center),
        ),
        w: [...w],
      });
  return out;
}
function dropLive() {
  if (stroke?.group) {
    art.remove(stroke.group);
    disposeObj(stroke.group);
    stroke.group = null;
  }
}
function cancelStroke() {
  dropLive();
  stroke = null;
  $('modalMsg').hidden = true;
}
function finishStroke() {
  const S = stroke;
  dropLive();
  S.hover = null;
  $('modalMsg').hidden = true;
  if (S.mode === 'free' && S.anchor === null && S.pts[S.pts.length - 1].distanceTo(S.raw) > S.o.size * 0.3) {
    S.pts.push(S.raw.clone());
    S.w.push(S.pr);
  }
  let len = 0;
  for (let i = 1; i < S.pts.length; i++) len += S.pts[i].distanceTo(S.pts[i - 1]);
  let g = null;
  if (len < S.o.size * 0.8) {
    if (S.mode === 'free') g = addShape('sphere', S.pts[0], S.o.size * 1.6, params);
  } else g = addBrush(strokeLines(S), S.o);
  stroke = null;
  if (g) {
    g.userData.born = clock.elapsedTime - 1;
    history.push({ type: 'add', obj: g });
  }
}
canvas.addEventListener('dblclick', () => {
  if (stroke?.mode === 'pen') finishStroke();
});
function rebuildLiveStroke() {
  if (editDirty) {
    const g = editDirty;
    editDirty = null;
    regenStroke(g);
  }
  if (!stroke || !stroke.dirty) return;
  stroke.dirty = false;
  const geo = brushGeometry(strokeLines(stroke), stroke.o);
  if (!geo) return;
  if (!stroke.group) {
    stroke.group = new THREE.Group();
    stroke.group.add(new THREE.Mesh(geo, makeMaterial(params)));
    art.add(stroke.group);
  } else {
    const m = stroke.group.children[0];
    m.geometry.dispose();
    m.geometry = geo;
  }
}
canvas.addEventListener('pointermove', e => {
  const c = $('brushCur');
  if (state.tool !== 'draw' || e.pointerType === 'touch') return;
  const d = (brush.size * innerHeight * gorus.s) / (controls.d * Math.tan((camera.fov * Math.PI) / 360));
  c.style.display = 'block';
  c.style.width = c.style.height = d + 'px';
  c.style.transform = `translate(${e.clientX - d / 2}px,${e.clientY - d / 2}px)`;
});
canvas.addEventListener('pointerleave', () => {
  $('brushCur').style.display = 'none';
});
