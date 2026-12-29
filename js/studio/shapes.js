// 3D shapes for the scene
'use strict';

// ---------- shapes ----------
function tubeGeometry(points, R, radial = 28) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5);
  curve.arcLengthDivisions = Math.max(200, points.length * 10);
  const L = curve.getLength();
  const cap = Math.min(R, L / 2),
    steps = 9;
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((i / steps) * Math.PI) / 2;
    rings.push({ s: cap * (1 - Math.cos(a)), r: R * Math.sin(a), sa: Math.sin(a), ax: -Math.cos(a) });
  }
  const midLen = L - 2 * cap;
  const mid = Math.min(900, Math.max(1, Math.ceil(midLen / (R * 0.45))));
  for (let j = 1; j < mid; j++) rings.push({ s: cap + (midLen * j) / mid, r: R, sa: 1, ax: 0 });
  for (let i = steps; i >= 0; i--) {
    const a = ((i / steps) * Math.PI) / 2;
    rings.push({ s: L - cap * (1 - Math.cos(a)), r: R * Math.sin(a), sa: Math.sin(a), ax: Math.cos(a) });
  }

  const pos = [],
    nor = [],
    uv = [],
    idx = [];
  const P = new THREE.Vector3(),
    T = new THREE.Vector3(),
    N = new THREE.Vector3(),
    B = new THREE.Vector3();
  const prevT = new THREE.Vector3(),
    axis = new THREE.Vector3(),
    dir = new THREE.Vector3(),
    n = new THREE.Vector3();
  rings.forEach((rg, i) => {
    const u = L > 0 ? Math.min(1, Math.max(0, rg.s / L)) : 0;
    curve.getPointAt(u, P);
    curve.getTangentAt(u, T).normalize();
    if (i === 0) {
      const pick = Math.abs(T.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      N.crossVectors(T, pick).normalize();
    } else {
      axis.crossVectors(prevT, T);
      const len = axis.length();
      if (len > 1e-6)
        N.applyAxisAngle(axis.divideScalar(len), Math.acos(THREE.MathUtils.clamp(prevT.dot(T), -1, 1)));
      N.sub(T.clone().multiplyScalar(N.dot(T))).normalize();
    }
    prevT.copy(T);
    B.crossVectors(T, N);
    for (let k = 0; k <= radial; k++) {
      const th = (k / radial) * Math.PI * 2;
      dir.copy(N).multiplyScalar(Math.cos(th)).addScaledVector(B, Math.sin(th));
      pos.push(P.x + dir.x * rg.r, P.y + dir.y * rg.r, P.z + dir.z * rg.r);
      n.copy(dir).multiplyScalar(rg.sa).addScaledVector(T, rg.ax).normalize();
      nor.push(n.x, n.y, n.z);
      uv.push(u, k / radial);
    }
  });
  const W = radial + 1;
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < radial; k++) {
      const a = i * W + k,
        b = (i + 1) * W + k,
        c = b + 1,
        d = a + 1;
      idx.push(a, d, b, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function blobGeometry(seed) {
  let g = new THREE.IcosahedronGeometry(1, 20);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position,
    v = new THREE.Vector3();
  const r1 = seed * 6.1,
    r2 = seed * 3.7;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k =
      1 +
      0.16 * Math.sin(2.6 * v.x + r1) * Math.sin(2.2 * v.y + r2) * Math.sin(2.9 * v.z + 1.3) +
      0.08 * Math.sin(4.5 * v.y + r1 + v.x * 2);
    v.multiplyScalar(k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
const font = new FontLoader().parse(window.FONT_DATA);
function textGeometry(str) {
  const g = new TextGeometry(str || ' ', {
    font,
    size: 1,
    depth: 0.34,
    curveSegments: 10,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.055,
    bevelSegments: 6,
  });
  g.computeBoundingBox();
  const c = g.boundingBox.getCenter(new THREE.Vector3());
  g.translate(-c.x, -c.y, -c.z);
  g.computeBoundingBox();
  return g;
}
function puffy(shape, depth = 0.3, bev = 0.22) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev * 0.8,
    bevelSegments: 10,
    curveSegments: 48,
  });
  g.center();
  return g;
}
function heartGeometry() {
  const h = new THREE.Shape();
  h.moveTo(0, -0.95);
  h.bezierCurveTo(-0.2, -0.72, -1.1, -0.25, -1.0, 0.32);
  h.bezierCurveTo(-0.92, 0.86, -0.28, 1.02, 0, 0.55);
  h.bezierCurveTo(0.28, 1.02, 0.92, 0.86, 1.0, 0.32);
  h.bezierCurveTo(1.1, -0.25, 0.2, -0.72, 0, -0.95);
  return puffy(h, 0.3, 0.26);
}
function starGeometry() {
  const st = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5,
      r = i % 2 ? 0.45 : 1;
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    i ? st.lineTo(x, y) : st.moveTo(x, y);
  }
  return puffy(st, 0.2, 0.24);
}
function gemGeometry() {
  const pts = [
    [0, -1],
    [0.9, 0.12],
    [0.66, 0.46],
    [0, 0.46],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  let g = new THREE.LatheGeometry(pts, 10);
  g = g.toNonIndexed();
  g.computeVertexNormals();
  g.center();
  return g;
}
class FlowerCurve extends THREE.Curve {
  getPoint(t, o = new THREE.Vector3()) {
    const a = t * Math.PI * 2,
      r = 0.82 + 0.16 * Math.sin(a * 6);
    return o.set(Math.cos(a) * r, Math.sin(a) * r, 0.08 * Math.sin(a * 12));
  }
}
function flowerGeometry() {
  const c = new FlowerCurve();
  const g = new THREE.TubeGeometry(c, 360, 0.2, 28, true);
  g.userData = { path: c.getSpacedPoints(30), R: 0.2 };
  return g;
}
function dropGeometry() {
  const pts = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI;
    pts.push(new THREE.Vector2(0.78 * Math.sin(a) * Math.pow(Math.sin(a / 2), 1.3), Math.cos(a) * 1.1));
  }
  const g = new THREE.LatheGeometry(pts.reverse(), 72);
  g.center();
  return g;
}
function springGeometry() {
  const pts = [];
  for (let i = 0; i <= 140; i++) {
    const t = i / 140,
      a = t * Math.PI * 2 * 3.2;
    pts.push(new THREE.Vector3(Math.cos(a) * 0.62, t * 2.1, Math.sin(a) * 0.62));
  }
  const g = tubeGeometry(pts, 0.17);
  g.computeBoundingBox();
  const c = g.boundingBox.getCenter(new THREE.Vector3());
  g.translate(-c.x, -c.y, -c.z);
  const cv = new THREE.CatmullRomCurve3(pts);
  g.userData = { path: cv.getSpacedPoints(36).map(q => q.sub(c)), R: 0.17 };
  return g;
}
function fit(g, size = 2) {
  g.computeBoundingBox();
  const b = g.boundingBox,
    c = b.getCenter(new THREE.Vector3()),
    d = b.getSize(new THREE.Vector3());
  g.translate(-c.x, -c.y, -c.z);
  const k = size / Math.max(d.x, d.y, d.z);
  g.scale(k, k, k);
  if (g.userData.path) g.userData.path = g.userData.path.map(q => q.sub(c).multiplyScalar(k));
  if (g.userData.R) g.userData.R *= k;
  const n = g.attributes.normal;
  if (n)
    for (let i = 0; i < n.count; i++) {
      const x = n.getX(i),
        y = n.getY(i),
        z = n.getZ(i),
        l = Math.hypot(x, y, z);
      if (!isFinite(l) || l < 1e-6) n.setXYZ(i, 0, 1, 0);
    }
  g.computeBoundingSphere();
  return g;
}
function coilGeometry() {
  const turns = 5.5,
    H = 2.0;
  const g = new ParametricGeometry(
    (u, v, t) => {
      const a = u * turns * Math.PI * 2,
        th = v * Math.PI * 2;
      const taper = Math.max(0.06, Math.sqrt(Math.min(1, u * turns * 3, (1 - u) * turns * 3)));
      const R = 0.62 + 0.06 * Math.sin(u * Math.PI * 3);
      const cx = R * Math.cos(a) + 0.28 * Math.sin(u * Math.PI),
        cz = R * Math.sin(a),
        cy = u * H;
      const w = 0.42 * taper,
        h = 0.13 * taper;
      t.set(cx + Math.cos(a) * w * Math.cos(th), cy + h * Math.sin(th), cz + Math.sin(a) * w * Math.cos(th));
    },
    700,
    36,
  );
  return fit(g, 2.3);
}
function jellyGeometry() {
  const prof = [];
  for (let i = 0; i <= 24; i++) {
    const a = ((i / 24) * Math.PI) / 2;
    prof.push(new THREE.Vector2(Math.sin(a), Math.cos(a) * 0.78));
  }
  prof.push(new THREE.Vector2(0.99, -0.07), new THREE.Vector2(0.92, -0.1), new THREE.Vector2(0.84, -0.04));
  for (let i = 24; i >= 0; i--) {
    const a = ((i / 24) * Math.PI) / 2;
    prof.push(new THREE.Vector2(Math.sin(a) * 0.8, Math.cos(a) * 0.56));
  }
  const bell = new THREE.LatheGeometry(prof, 96);
  const bp = bell.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i),
      y = bp.getY(i),
      z = bp.getZ(i),
      th = Math.atan2(z, x);
    const w = 1 - THREE.MathUtils.smoothstep(y, 0, 0.5),
      k = 1 + 0.07 * Math.sin(th * 8) * w;
    bp.setXYZ(i, x * k, y - 0.05 * Math.cos(th * 8) * w, z * k);
  }
  bell.computeVertexNormals();
  const parts = [bell];
  const strand = (r0, th, len, R, wav, ph, radial) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40,
        y = 0.05 - t * len,
        sw = wav * t;
      pts.push(
        new THREE.Vector3(
          Math.cos(th) * r0 * (1 - 0.25 * t) + Math.sin(t * 7 + ph) * sw,
          y,
          Math.sin(th) * r0 * (1 - 0.25 * t) + Math.cos(t * 6 + ph * 1.7) * sw,
        ),
      );
    }
    parts.push(tubeGeometry(pts, R, radial));
  };
  for (let i = 0; i < 10; i++)
    strand(0.86, (i / 10) * Math.PI * 2 + 0.2, 1.7 + 0.5 * Math.sin(i * 2.3), 0.035, 0.16, i * 1.9, 10);
  for (let i = 0; i < 4; i++)
    strand(0.22, (i / 4) * Math.PI * 2, 1.25 + 0.2 * Math.cos(i * 3.1), 0.1, 0.22, i * 2.4 + 1, 16);
  return fit(mergeGeometries(parts), 2.8);
}
function mobiusGeometry() {
  const g = new ParametricGeometry(
    (u, v, t) => {
      const a = u * Math.PI * 2,
        th = v * Math.PI * 2;
      const cs = 0.42 * Math.cos(th),
        sn = 0.09 * Math.sin(th),
        h = a / 2;
      const pr = cs * Math.cos(h) - sn * Math.sin(h),
        pz = cs * Math.sin(h) + sn * Math.cos(h);
      t.set((1 + pr) * Math.cos(a), (1 + pr) * Math.sin(a), pz);
    },
    240,
    28,
  );
  g.userData = {
    path: Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
    }),
    R: 0.3,
  };
  return fit(g, 2.3);
}
function kleinGeometry() {
  return fit(new ParametricGeometry(ParametricGeometries.klein, 160, 64), 2.2);
}
function shellGeometry() {
  const g = new ParametricGeometry(
    (u, v, t) => {
      const U = u * 6 * Math.PI,
        V = v * 2 * Math.PI,
        e6 = Math.exp(U / (6 * Math.PI)),
        c2 = Math.cos(V / 2) ** 2;
      t.set(
        2 * (1 - e6) * Math.cos(U) * c2,
        2 * (-1 + e6) * Math.sin(U) * c2,
        1 - Math.exp(U / (3 * Math.PI)) - Math.sin(V) + e6 * Math.sin(V),
      );
    },
    220,
    48,
  );
  g.rotateX(-Math.PI / 2);
  return fit(g, 2.1);
}
function chainGeometry() {
  const parts = [],
    path = [];
  [
    [-0.78, 0, 0],
    [0, Math.PI / 2, 0],
    [0.78, 0, 0],
  ].forEach(([x, rx]) => {
    const t = new THREE.TorusGeometry(0.55, 0.15, 32, 96);
    t.rotateX(rx);
    t.translate(x, 0, 0);
    parts.push(t);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      path.push(
        new THREE.Vector3(x + Math.cos(a) * 0.55, rx ? 0 : Math.sin(a) * 0.55, rx ? Math.sin(a) * 0.55 : 0),
      );
    }
  });
  const g = mergeGeometries(parts);
  g.userData = { path, R: 0.15 };
  return fit(g, 2.4);
}
function bloomGeometry() {
  const sf = (a, m, n1, n2, n3) =>
    Math.pow(
      Math.pow(Math.abs(Math.cos((m * a) / 4)), n2) + Math.pow(Math.abs(Math.sin((m * a) / 4)), n3),
      -1 / n1,
    );
  const g = new ParametricGeometry(
    (u, v, t) => {
      const th = u * Math.PI * 2 - Math.PI,
        ph = v * Math.PI - Math.PI / 2;
      const r1 = sf(th, 6, 1.2, 1.4, 1.4),
        r2 = sf(ph, 4, 1.6, 1.2, 1.2);
      t.set(r1 * Math.cos(th) * r2 * Math.cos(ph), r2 * Math.sin(ph), r1 * Math.sin(th) * r2 * Math.cos(ph));
    },
    180,
    120,
  );
  return fit(g, 2);
}
function twistGeometry() {
  const sh = new THREE.Shape(),
    r = 0.42,
    w = 0.5;
  sh.moveTo(-w + r, -w);
  sh.lineTo(w - r, -w);
  sh.absarc(w - r, -w + r, r, -Math.PI / 2, 0);
  sh.lineTo(w, w - r);
  sh.absarc(w - r, w - r, r, 0, Math.PI / 2);
  sh.lineTo(-w + r, w);
  sh.absarc(-w + r, w - r, r, Math.PI / 2, Math.PI);
  sh.lineTo(-w, -w + r);
  sh.absarc(-w + r, -w + r, r, Math.PI, Math.PI * 1.5);
  let g = new THREE.ExtrudeGeometry(sh, {
    depth: 2,
    steps: 80,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 6,
    curveSegments: 16,
  });
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const pos = g.attributes.position,
    v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const a = v.z * 1.4;
    pos.setXYZ(i, v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a), v.z);
  }
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return fit(g, 2.2);
}
const SHAPES = {
  sphere: () => new THREE.SphereGeometry(0.9, 72, 48),
  ring: () => new THREE.TorusGeometry(0.85, 0.32, 48, 128),
  cube: () => new RoundedBoxGeometry(1.3, 1.3, 1.3, 6, 0.28),
  capsule: () => new THREE.CapsuleGeometry(0.48, 1.1, 16, 48),
  knot: () => new THREE.TorusKnotGeometry(0.7, 0.24, 240, 36),
  blob: () => blobGeometry(Math.random()),
  heart: heartGeometry,
  star: starGeometry,
  gem: gemGeometry,
  flower: flowerGeometry,
  drop: dropGeometry,
  spring: springGeometry,
  jelly: jellyGeometry,
  coil: coilGeometry,
  mobius: mobiusGeometry,
  klein: kleinGeometry,
  shell: shellGeometry,
  chain: chainGeometry,
  bloom: bloomGeometry,
  twist: twistGeometry,
};
