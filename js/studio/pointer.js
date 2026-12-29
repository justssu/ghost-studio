// Mouse and touch
'use strict';

// ---------- pointer: draw, place, select ----------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const plane = new THREE.Plane();
let pointers = 0,
  downAt = null,
  drag = null;
function setRay(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
function pickArt() {
  const hit = ray.intersectObjects(
    stroke?.group ? art.children.filter(o => o !== stroke.group) : art.children,
    true,
  )[0];
  if (!hit) return null;
  const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
  if (normal.dot(ray.ray.direction) > 0) normal.negate();
  return { obj: hit.object.userData.root, point: hit.point, normal };
}
function setPlane(through) {
  const n = camera.getWorldDirection(new THREE.Vector3());
  const p = through ? through.clone() : controls.target.clone().addScaledVector(n, -state.depth);
  plane.setFromNormalAndCoplanarPoint(n.negate(), p);
}
function hitPlane() {
  const p = new THREE.Vector3();
  return ray.ray.intersectPlane(plane, p) ? p : null;
}

canvas.addEventListener('pointerdown', e => {
  pointers++;
  if (pointers > 1 && stroke && stroke.mode !== 'pen') {
    cancelStroke();
    return;
  }
  if (pointers > 1 && grab) {
    endGrab();
    return;
  }
  if (pointers > 1 && hayalet?.tutuyor()) {
    hayalet.vazgec();
    return;
  }
  if (pointers > 1 && drag) {
    applySnap(drag.obj, drag.before);
    drag = null;
    controls.enabled = true;
    return;
  }
  if (e.button !== 0 || spaceHeld || e.altKey) return;
  setRay(e);
  downAt = { x: e.clientX, y: e.clientY };
  if (state.tool === 'select' && tc.axis !== null) {
    downAt = null;
    return;
  }
  if (state.tool === 'poz') {
    hayalet?.bas(e);
    return;
  }
  if (state.physics) {
    const hit = pickArt();
    if (hit && !hit.obj.userData.sabit) {
      controls.enabled = false;
      if (!bodies.has(hit.obj)) buildBody(hit.obj);
      const b = bodies.get(hit.obj);
      setPlane(hit.point);
      mouseBody.position.set(hit.point.x, hit.point.y, hit.point.z);
      const local = b.pointToLocalFrame(new CANNON.Vec3(hit.point.x, hit.point.y, hit.point.z));
      grab = new CANNON.PointToPointConstraint(
        b,
        local,
        mouseBody,
        new CANNON.Vec3(0, 0, 0),
        60 * b.mass + 20,
      );
      world.addConstraint(grab);
      b.wakeUp();
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture(e.pointerId);
      return;
    }
  }
  if (state.tool === 'select') {
    const hit = e.shiftKey ? null : pickArt();
    if (hit) {
      setPlane(hit.point);
      controls.enabled = false;
      drag = {
        obj: hit.obj,
        off: hit.obj.position.clone().sub(hit.point),
        before: snap(hit.obj),
        moved: false,
      };
      canvas.setPointerCapture(e.pointerId);
    }
    return;
  }
  if (state.tool === 'text') {
    setPlane(null);
    const p = hitPlane();
    if (!p) return;
    const g = addText('hello', p, 0.4 + state.size * 1.1);
    history.push({ type: 'add', obj: g });
    downAt = null;
    setTool('select');
    select(g);
    $('panel').classList.remove('closed');
    $('textSec').classList.remove('shut');
    setTimeout(() => {
      const t = $('textIn');
      t.scrollIntoView({ block: 'nearest' });
      t.focus();
      t.select();
    }, 60);
    return;
  }
  if (state.tool === 'draw') {
    beginStroke(e);
  } else {
    setPlane(null);
    const p = hitPlane();
    if (!p) return;
    const g = addShape(
      state.shape,
      p,
      0.35 + state.size * 1.3,
      params,
      state.shape === 'jelly' ? new THREE.Euler(0.12, Math.random() * 6.28, 0.08) : undefined,
    );
    history.push({ type: 'add', obj: g });
  }
});
canvas.addEventListener('pointermove', e => {
  if (grab) {
    setRay(e);
    const p = hitPlane();
    if (p) mouseBody.position.set(p.x, p.y, p.z);
    return;
  }
  if (drag) {
    if (!drag.moved && downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < (e.pointerType === 'touch' ? 9 : 4))
      return;
    setRay(e);
    const p = hitPlane();
    if (p) {
      drag.obj.position.copy(p).add(drag.off);
      drag.moved = true;
      canvas.style.cursor = 'grabbing';
    }
    return;
  }
  if (stroke) moveStroke(e);
  else if (state.tool === 'poz') hayalet?.oyna(e);
});
function endPointer(e) {
  pointers = Math.max(0, pointers - 1);
  if (state.tool === 'poz') {
    downAt = null;
    hayalet?.birak(e);
    return;
  }
  if (state.tool === 'select' && downAt && e.button === 0 && !spaceHeld) {
    if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < (e.pointerType === 'touch' ? 12 : 5) && tc.axis === null) {
      setRay(e);
      const h = pickArt();
      select(h ? h.obj : null);
    }
  }
  downAt = null;
  endGrab();
  if (drag) {
    if (drag.moved) {
      recordXf(drag.obj, drag.before);
      select(drag.obj);
    }
    drag = null;
    controls.enabled = true;
    canvas.style.cursor = state.tool === 'select' ? 'default' : 'crosshair';
  }
  if (stroke && stroke.mode !== 'pen' && e.button <= 0) finishStroke(e);
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('contextmenu', e => e.preventDefault());
