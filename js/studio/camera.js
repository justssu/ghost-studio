// Camera: orbit, pan, zoom
'use strict';

// Free camera: orbit in any direction, pan, zoom and snap to an axis.
class FreeNav {
  constructor(cam, el) {
    this.cam = cam;
    this.el = el;
    this.enabled = true;
    this.left = false;
    this.autoRotate = false;
    this.minDistance = 0.3;
    this.maxDistance = 150;
    this.target = new THREE.Vector3(0, 2.6, 0);
    this.q = new THREE.Quaternion();
    this.d = 12.8;
    this.gT = this.target.clone();
    this.gQ = new THREE.Quaternion();
    this.gD = this.d;
    this.home();
    this.q.copy(this.gQ);
    this.d = this.gD;
    this.ptr = new Map();
    this.mode = null;
    this.sign = 1;
    this.last = performance.now();
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('pointermove', e => this.move(e));
    for (const n of ['pointerup', 'pointercancel'])
      el.addEventListener(n, e => {
        this.ptr.delete(e.pointerId);
        if (!this.ptr.size) this.mode = null;
      });
    el.addEventListener('mousedown', e => {
      if (e.button === 1) e.preventDefault();
    });
    el.addEventListener('wheel', e => this.wheel(e), { passive: false });
  }
  home() {
    this.gT.set(0, 2.6, 0);
    this.gD = 12.8;
    this.setYawPitch(0.04, -0.205);
  }
  setYawPitch(yaw, pitch) {
    this.gQ.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
  }
  // when the view is upside down the horizontal drag flips, so the scene follows the hand
  grabSign() {
    this.sign = new THREE.Vector3(0, 1, 0).applyQuaternion(this.gQ).y >= 0 ? 1 : -1;
  }
  orbit(dx, dy) {
    const k = 0.0075;
    this.gQ.premultiply(
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -dx * k * this.sign),
    );
    this.gQ
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -dy * k))
      .normalize();
  }
  pan(dx, dy) {
    const k = (2 * this.gD * Math.tan((this.cam.fov * Math.PI) / 360)) / (innerHeight * gorus.s);
    this.gT.add(new THREE.Vector3(-dx * k, dy * k, 0).applyQuaternion(this.gQ));
  }
  zoom(f) {
    this.gD = THREE.MathUtils.clamp(this.gD * f, this.minDistance, this.maxDistance);
  }
  down(e) {
    this.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!this.enabled) return;
    this.grabSign();
    if (e.pointerType === 'touch') this.mode = this.left ? 'orbit' : null;
    else if (e.button === 1 || (e.button === 0 && e.altKey))
      this.mode = e.shiftKey ? 'pan' : e.ctrlKey || e.metaKey ? 'zoom' : 'orbit';
    else if (e.button === 2 || (e.button === 0 && this.left)) this.mode = e.shiftKey ? 'pan' : 'orbit';
    else this.mode = null;
    if (this.mode)
      try {
        this.el.setPointerCapture(e.pointerId);
      } catch {}
  }
  move(e) {
    const p = this.ptr.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (this.ptr.size === 2 && this.enabled) {
      const o = [...this.ptr.entries()].find(([id]) => id !== e.pointerId)[1];
      const before = Math.hypot(p.x - o.x, p.y - o.y),
        after = Math.hypot(e.clientX - o.x, e.clientY - o.y);
      if (before > 5 && after > 5) this.zoom(before / after);
      this.left ? this.pan(dx / 2, dy / 2) : this.orbit(dx / 2, dy / 2);
    } else if (this.enabled && this.mode) {
      if (this.mode === 'orbit') this.orbit(dx, dy);
      else if (this.mode === 'pan') this.pan(dx, dy);
      else this.zoom(Math.exp(dy * 0.008));
    }
    p.x = e.clientX;
    p.y = e.clientY;
  }
  wheel(e) {
    e.preventDefault();
    if (!this.enabled) return;
    const now = performance.now();
    // two fingers (orbit) or wheel (zoom): decided once per gesture
    if (now - (this.wheelT || 0) > 250) {
      this.pad =
        e.deltaMode === 0 &&
        (e.deltaX !== 0 ||
          (e.wheelDeltaY !== undefined && e.wheelDeltaY === -3 * e.deltaY) ||
          Math.abs(e.deltaY) < 4);
      this.grabSign();
    }
    this.wheelT = now;
    if (e.ctrlKey || e.metaKey) this.zoom(Math.exp(THREE.MathUtils.clamp(e.deltaY, -40, 40) * 0.01));
    else if (!this.pad)
      this.zoom(
        Math.exp(
          THREE.MathUtils.clamp(e.deltaMode ? e.deltaY * 30 : e.deltaY || e.deltaX, -120, 120) * 0.0015,
        ),
      );
    else if (e.shiftKey) this.pan(-e.deltaX, -e.deltaY);
    else this.orbit(-e.deltaX * 0.7, -e.deltaY * 0.7);
  }
  view(v) {
    const P = Math.PI;
    this.setYawPitch(
      ...{
        front: [0, 0],
        back: [P, 0],
        right: [P / 2, 0],
        left: [-P / 2, 0],
        top: [0, -P / 2],
        bottom: [0, P / 2],
      }[v],
    );
  }
  frame(objs) {
    const box = new THREE.Box3();
    objs.forEach(o => box.expandByObject(o));
    if (box.isEmpty()) return;
    const s = box.getBoundingSphere(new THREE.Sphere()),
      f = Math.atan((Math.tan((this.cam.fov * Math.PI) / 360) * gorus.h) / (innerHeight * hedef.s));
    this.gT.copy(s.center);
    this.gD = THREE.MathUtils.clamp(
      (s.radius * 1.15) / Math.sin(Math.min(f, Math.atan(Math.tan(f) * (gorus.w / gorus.h)))),
      this.minDistance,
      this.maxDistance,
    );
  }
  update() {
    const now = performance.now(),
      dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (this.autoRotate && !this.mode)
      this.gQ.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.063 * dt));
    const k = 1 - Math.exp(-dt * 16);
    this.q.slerp(this.gQ, k);
    this.target.lerp(this.gT, k);
    this.d += (this.gD - this.d) * k;
    this.cam.quaternion.copy(this.q);
    this.cam.position.set(0, 0, this.d).applyQuaternion(this.q).add(this.target);
    this.cam.updateMatrixWorld();
  }
}
const controls = new FreeNav(camera, canvas);
