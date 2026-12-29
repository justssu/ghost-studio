// Brush engine
'use strict';

// ---------- brush: every stroke keeps its points and settings so it can change later ----------
const BRUSH0 = {
  type: 'tube',
  size: 0.2,
  smooth: 0.3,
  taperIn: 0,
  taperOut: 0,
  dyn: 0,
  twist: 0,
  closed: false,
};
const superE = (a, n) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [Math.sign(c) * Math.abs(c) ** (2 / n), Math.sign(s) * Math.abs(s) ** (2 / n)];
};
const PROFILE = {
  tube: a => [Math.cos(a), Math.sin(a)],
  ribbon: a => {
    const [x, y] = superE(a, 3.2);
    return [x * 1.5, y * 0.2];
  },
  calli: a => {
    const [x, y] = superE(a, 2.6);
    return [x, y * 0.24];
  },
  square: a => {
    const [x, y] = superE(a, 6);
    return [x * 0.88, y * 0.88];
  },
  star: a => {
    const k = 0.86 + 0.26 * Math.cos(5 * a);
    return [Math.cos(a) * k, Math.sin(a) * k];
  },
};
function samplePath(line, o) {
  const pts = [],
    w = [];
  line.pts.forEach((p, i) => {
    if (!pts.length || p.distanceTo(pts[pts.length - 1]) > 1e-4) {
      pts.push(p);
      w.push(line.w?.[i] ?? 1);
    }
  });
  let closed = o.closed && pts.length > 2;
  if (closed && pts[0].distanceTo(pts[pts.length - 1]) < o.size * 0.5) {
    pts.pop();
    w.pop();
    closed = pts.length > 2;
  }
  if (pts.length < 2) return null;
  const cv = new THREE.CatmullRomCurve3(pts, closed, 'centripetal', 0.5);
  cv.arcLengthDivisions = Math.max(200, pts.length * 6);
  const len = cv.getLength(),
    n = THREE.MathUtils.clamp(Math.ceil(len / (o.size * 0.35)), 10, 800);
  let P = cv.getSpacedPoints(n);
  if (closed) P.pop();
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
  let j = 0;
  const W = P.map((_, i) => {
    const s = (i / n) * (acc[acc.length - 1] || 1);
    while (j < acc.length - 2 && acc[j + 1] < s) j++;
    const t = THREE.MathUtils.clamp((s - acc[j]) / Math.max(1e-6, acc[j + 1] - acc[j]), 0, 1),
      v = w[j] + (w[j + 1] - w[j]) * t;
    return 1 - o.dyn * (1 - v) * 0.88;
  });
  const N = P.length;
  for (let k = Math.round(o.smooth ** 1.6 * 90); k > 0; k--) {
    const Q = P.map(p => p.clone());
    for (let i = closed ? 0 : 1; i < (closed ? N : N - 1); i++)
      P[i]
        .addVectors(Q[(i + N - 1) % N], Q[(i + 1) % N])
        .multiplyScalar(0.25)
        .addScaledVector(Q[i], 0.5);
  }
  if (!closed)
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1),
        a = o.taperIn * 0.5,
        b = o.taperOut * 0.5;
      let k = 1;
      if (a > 0 && u < a) k = Math.min(k, (u / a) ** 0.75);
      if (b > 0 && 1 - u < b) k = Math.min(k, ((1 - u) / b) ** 0.75);
      W[i] *= Math.max(0.03, k);
    }
  return { P, W, closed };
}
function pathFrames(P, closed, flat) {
  const n = P.length,
    T = [],
    N = [],
    B = [],
    S = [0],
    ax = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = P[closed ? (i + n - 1) % n : Math.max(0, i - 1)],
      b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)],
      t = b.clone().sub(a);
    T.push(t.lengthSq() > 1e-12 ? t.normalize() : (T[i - 1] || new THREE.Vector3(1, 0, 0)).clone());
    if (i) S.push(S[i - 1] + P[i].distanceTo(P[i - 1]));
  }
  const step = (v, t0, t1) => {
    ax.crossVectors(t0, t1);
    const l = ax.length();
    if (l > 1e-6) v.applyAxisAngle(ax.divideScalar(l), Math.acos(THREE.MathUtils.clamp(t0.dot(t1), -1, 1)));
    return v.addScaledVector(t1, -v.dot(t1)).normalize();
  };
  for (let i = 0; i < n; i++) {
    let v;
    if (flat) {
      v = new THREE.Vector3().crossVectors(flat, T[i]);
      if (v.lengthSq() < 0.01)
        v = i
          ? step(N[i - 1].clone(), T[i - 1], T[i])
          : new THREE.Vector3().crossVectors(T[0], new THREE.Vector3(0.3, 0.9, 0.2));
      v.normalize();
    } else if (!i)
      v = new THREE.Vector3()
        .crossVectors(T[0], Math.abs(T[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0))
        .normalize();
    else v = step(N[i - 1].clone(), T[i - 1], T[i]);
    N.push(v);
  }
  if (closed && !flat) {
    // spread the leftover twist so a closed stroke joins cleanly
    const e = step(N[n - 1].clone(), T[n - 1], T[0]),
      a = Math.atan2(new THREE.Vector3().crossVectors(e, N[0]).dot(T[0]), e.dot(N[0]));
    N.forEach((v, i) => v.applyAxisAngle(T[i], (a * i) / n));
  }
  N.forEach((v, i) => B.push(new THREE.Vector3().crossVectors(T[i], v)));
  return { T, N, B, S };
}
// sweep the section along the path; width(i) thickness, spin(s) rotation, rounded ends
function sweep(out, P, F, closed, R, prof, radial, width, spin, capK = 1, wide) {
  const base = out.pos.length / 3,
    shape = Array.from({ length: radial }, (_, k) => prof((k / radial) * Math.PI * 2));
  let rings = 0;
  const ring = (i, off, k) => {
    const p = P[i],
      r0 = R * width(i),
      a = spin ? spin(F.S[i]) : 0,
      c = Math.cos(a),
      s = Math.sin(a),
      wd = wide ? wide(i) : 1,
      T = F.T[i],
      N = F.N[i],
      B = F.B[i];
    for (const [x0, y0] of shape) {
      const X = x0 * wd * r0 * k,
        Y = y0 * r0 * k,
        x = X * c - Y * s,
        y = X * s + Y * c;
      out.pos.push(
        p.x + T.x * off + N.x * x + B.x * y,
        p.y + T.y * off + N.y * x + B.y * y,
        p.z + T.z * off + N.z * x + B.z * y,
      );
    }
    rings++;
  };
  const n = P.length,
    C = 7;
  if (!closed)
    for (let j = 0; j < C; j++) {
      const a = ((j / C) * Math.PI) / 2;
      ring(0, -R * width(0) * capK * Math.cos(a), Math.sin(a));
    }
  for (let i = 0; i < n; i++) ring(i, 0, 1);
  if (!closed)
    for (let j = C - 1; j >= 0; j--) {
      const a = ((j / C) * Math.PI) / 2;
      ring(n - 1, R * width(n - 1) * capK * Math.cos(a), Math.sin(a));
    }
  for (let i = 0; i < (closed ? rings : rings - 1); i++)
    for (let k = 0; k < radial; k++) {
      const i1 = (i + 1) % rings,
        k1 = (k + 1) % radial,
        a = base + i * radial + k,
        b = base + i1 * radial + k,
        c = base + i1 * radial + k1,
        d = base + i * radial + k1;
      out.idx.push(a, d, b, b, d, c);
    }
}
let beadGeo = null;
function brushGeometry(lines, o) {
  const out = { pos: [], idx: [] },
    solids = [],
    path = [],
    R = o.size;
  for (const line of lines) {
    const solid = o.type === 'solid' && line.pts.length > 2,
      s = samplePath(line, solid ? { ...o, closed: true, taperIn: 0, taperOut: 0 } : o);
    if (!s) continue;
    const { P, W, closed } = s,
      n = P.length,
      wd = i => W[i];
    path.push(...P);
    if (solid) {
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), o.n),
        qi = q.clone().invert(),
        c = P[0],
        st = Math.max(1, Math.ceil(n / 220));
      const sh = new THREE.Shape(
        P.filter((_, i) => i % st === 0).map(p => {
          const v = p.clone().sub(c).applyQuaternion(qi);
          return new THREE.Vector2(v.x, v.y);
        }),
      );
      const g = new THREE.ExtrudeGeometry(sh, {
        depth: R * 0.9,
        bevelEnabled: true,
        bevelThickness: R * 0.6,
        bevelSize: R * 0.45,
        bevelSegments: 8,
        curveSegments: 1,
      });
      g.translate(0, 0, -R * 0.45);
      g.applyQuaternion(q);
      g.translate(c.x, c.y, c.z);
      g.deleteAttribute('uv');
      solids.push(g);
      continue;
    }
    const flat = o.type === 'calli' || o.type === 'ribbon' ? o.n : null,
      F = pathFrames(P, closed, flat),
      L = F.S[n - 1];
    const turn =
        o.twist > 0
          ? closed
            ? (Math.max(1, Math.round((L * o.twist) / (R * 9))) * Math.PI * 2) /
              (L + P[0].distanceTo(P[n - 1]))
            : (o.twist * 2.2) / (R * 3)
          : 0,
      spin = turn ? x => x * turn : null;
    if (o.type === 'rope') {
      const full = L + (closed ? P[0].distanceTo(P[n - 1]) : 0),
        rate = closed
          ? (Math.max(1, Math.round((full * (0.16 + o.twist * 0.2)) / R)) * Math.PI * 2) / full
          : (1 + o.twist * 1.3) / R;
      for (let k = 0; k < 3; k++) {
        const Q = P.map((p, i) => {
          const a = F.S[i] * rate + (k * Math.PI * 2) / 3,
            r0 = R * 0.52 * W[i];
          return p
            .clone()
            .addScaledVector(F.N[i], Math.cos(a) * r0)
            .addScaledVector(F.B[i], Math.sin(a) * r0);
        });
        sweep(out, Q, pathFrames(Q, closed), closed, R * 0.54, PROFILE.tube, 16, wd);
      }
    } else if (o.type === 'coil') {
      const pitch = Math.max(R * (1.25 - o.twist * 0.75), L / 170),
        m = Math.ceil((L / pitch) * 15),
        Q = [],
        WQ = [];
      let j = 0;
      for (let i = 0; i <= m; i++) {
        const x = (L * i) / m;
        while (j < n - 2 && F.S[j + 1] < x) j++;
        const t = THREE.MathUtils.clamp((x - F.S[j]) / Math.max(1e-6, F.S[j + 1] - F.S[j]), 0, 1),
          a = (x / pitch) * Math.PI * 2,
          w = W[j] + (W[j + 1] - W[j]) * t,
          r0 = R * w;
        Q.push(
          P[j]
            .clone()
            .lerp(P[j + 1], t)
            .addScaledVector(F.N[j].clone().lerp(F.N[j + 1], t), Math.cos(a) * r0)
            .addScaledVector(F.B[j].clone().lerp(F.B[j + 1], t), Math.sin(a) * r0),
        );
        WQ.push(w);
      }
      if (Q.length > 2) sweep(out, Q, pathFrames(Q, false), false, R * 0.24, PROFILE.tube, 10, i => WQ[i]);
    } else if (o.type === 'beads') {
      if (!beadGeo) {
        let g = new THREE.IcosahedronGeometry(1, 6);
        g.deleteAttribute('normal');
        g.deleteAttribute('uv');
        beadGeo = mergeVertices(g, 1e-4);
      }
      const bp = beadGeo.attributes.position.array,
        bi = beadGeo.index.array;
      let next = 0,
        count = 0;
      for (let i = 0; i < n && count < 200; i++) {
        if (F.S[i] < next) continue;
        const r0 = R * W[i],
          b = out.pos.length / 3,
          p = P[i];
        for (let v = 0; v < bp.length; v += 3)
          out.pos.push(p.x + bp[v] * r0, p.y + bp[v + 1] * r0, p.z + bp[v + 2] * r0);
        for (const v of bi) out.idx.push(b + v);
        next = F.S[i] + Math.max(r0 * 1.95, R * 0.2, L / 190);
        count++;
      }
    } else if (o.type === 'calli') {
      const nib = o.nib;
      sweep(
        out,
        P,
        F,
        closed,
        R,
        PROFILE.calli,
        28,
        wd,
        null,
        0.3,
        i => 0.22 + 1.35 * Math.abs(F.N[i].dot(nib)),
      );
    } else {
      const t = PROFILE[o.type] ? o.type : 'tube';
      sweep(out, P, F, closed, R, PROFILE[t], t === 'star' ? 50 : 30, wd, spin, t === 'ribbon' ? 0.3 : 1);
    }
  }
  let g;
  if (solids.length) g = mergeGeometries(solids);
  else {
    if (!out.idx.length) return null;
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
    g.setIndex(out.idx);
    g.computeVertexNormals();
  }
  const st = Math.max(1, Math.ceil(path.length / 60));
  g.userData = {
    path: path.filter((_, i) => i % st === 0),
    R: R * (o.type === 'ribbon' || o.type === 'calli' ? 0.6 : 1),
  };
  return g;
}
function addBrush(lines, o, p = params) {
  let geo = brushGeometry(lines, o);
  if (!geo) return null;
  geo.computeBoundingBox();
  const c = geo.boundingBox.getCenter(new THREE.Vector3());
  const local = lines.map(l => ({ pts: l.pts.map(q => q.clone().sub(c)), w: l.w && [...l.w] }));
  geo.translate(-c.x, -c.y, -c.z);
  const g = wrap(new THREE.Mesh(geo, makeMaterial(p)), 'stroke', p),
    u = g.userData;
  g.position.copy(c);
  u.spin = 0;
  u.stroke = { lines: local, o: { ...o } };
  u.path = geo.userData.path.map(q => q.clone().sub(c));
  u.R = geo.userData.R;
  art.add(g);
  return g;
}
function regenStroke(g) {
  const u = g.userData,
    geo = brushGeometry(u.stroke.lines, u.stroke.o);
  if (!geo) return;
  const m = g.children[0];
  m.geometry.dispose();
  m.geometry = geo;
  u.path = geo.userData.path;
  u.R = geo.userData.R;
  u.bodyDirty = true;
}
