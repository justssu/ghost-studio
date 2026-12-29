// Joint engine: bone rotations, joint limits, hand and foot solving.
// Space: feet at y=0, face +z, the character's LEFT = +x. Rotations are relative to the rest pose (all identity at rest).
(function (root) {
  'use strict';
  const PI = Math.PI,
    RAD = PI / 180;
  // ---------- vector / quaternion ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]),
    dist = (a, b) => len(sub(a, b)),
    mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const norm = a => {
    const l = len(a);
    return l > 1e-9 ? mul(a, 1 / l) : [0, 1, 0];
  };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
    acos = x => Math.acos(clamp(x, -1, 1));
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const orth = (v, n) => mad(v, n, -dot(v, n));
  const I = () => [0, 0, 0, 1];
  const qm = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
  const qc = q => [-q[0], -q[1], -q[2], q[3]];
  const qn = q => {
    const l = Math.hypot(...q) || 1;
    return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
  };
  const qr = (q, v) => {
    const t = mul(cross(q, v), 2);
    return add(add(v, mul(t, q[3])), cross(q, t));
  };
  const qa = (ax, a) => {
    const n = norm(ax),
      s = Math.sin(a / 2);
    return [n[0] * s, n[1] * s, n[2] * s, Math.cos(a / 2)];
  };
  const arc = (a, b) => {
    const d = dot(a, b);
    if (d < -0.99999) {
      const p = Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
      return qa(cross(a, p), PI);
    }
    return qn([...cross(a, b), 1 + d]);
  };
  const slerp = (a, b, t) => {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3],
      s = 1;
    if (d < 0) {
      d = -d;
      s = -1;
    }
    let x, y;
    if (d > 0.9995) {
      x = 1 - t;
      y = t;
    } else {
      const o = Math.acos(d),
        i = 1 / Math.sin(o);
      x = Math.sin((1 - t) * o) * i;
      y = Math.sin(t * o) * i;
    }
    y *= s;
    return qn([a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y, a[3] * x + b[3] * y]);
  };
  const toRV = q => {
    const s = q[3] < 0 ? -1 : 1,
      l = Math.hypot(q[0], q[1], q[2]);
    if (l < 1e-9) return [0, 0, 0];
    const a = (2 * Math.atan2(l, q[3] * s) * s) / l;
    return [q[0] * a, q[1] * a, q[2] * a];
  };
  const fromRV = r => {
    const a = len(r);
    return a < 1e-9 ? I() : qa(r, a);
  };
  const clampRV = (q, lo, hi) => {
    const r = toRV(q);
    return fromRV(r.map((x, i) => clamp(x, lo[i] * RAD, hi[i] * RAD)));
  };
  // rotation taking axis pair a,b to pair A,B (a⊥b, A⊥B unit)
  const map2 = (a, b, A, B) => {
    const q1 = arc(a, A),
      b1 = qr(q1, b);
    return qn(qm(qa(A, Math.atan2(dot(cross(b1, B), A), dot(b1, B))), q1));
  };
  const twistOf = (q, ax) => {
    const p = dot(q, ax);
    return 2 * Math.atan2(p, q[3]);
  };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const euler = (x, y, z) => qm(qa([0, 1, 0], y * RAD), qm(qa([1, 0, 0], x * RAD), qa([0, 0, 1], z * RAD)));

  // ---------- skeleton ----------
  const M = { J: [], ix: {}, par: [], rest: [], off: [], pts: [], nj: 0 };
  const R = {}; // side constants
  function init(meta) {
    M.J = meta.joints.map(j => j[0]);
    M.nj = M.J.length;
    M.J.forEach((n, i) => (M.ix[n] = i));
    M.par = meta.joints.map(j => j[1]);
    M.rest = meta.joints.map(j => j.slice(2));
    M.pts = meta.pts;
    M.off = M.rest.map((p, i) => (M.par[i] < 0 ? p : sub(p, M.rest[M.par[i]])));
    const p = n => M.rest[M.ix[n]];
    for (const S of 'LR') {
      const s = S === 'L' ? 1 : -1,
        r = (R[S] = { s });
      const u0 = norm(sub(p('fore' + S), p('arm' + S))),
        f0 = norm(sub(p('hand' + S), p('fore' + S)));
      r.arm = {
        L1: dist(p('fore' + S), p('arm' + S)),
        L2: dist(p('hand' + S), p('fore' + S)),
        u0,
        f0,
        hu: norm(orth([-1, 0, 0], u0)),
        hf: norm(orth([-1, 0, 0], f0)),
        h0: [-1, 0, 0],
      };
      const u1 = norm(sub(p('shin' + S), p('thigh' + S))),
        f1 = norm(sub(p('foot' + S), p('shin' + S)));
      r.leg = {
        L1: dist(p('shin' + S), p('thigh' + S)),
        L2: dist(p('foot' + S), p('shin' + S)),
        u0: u1,
        f0: f1,
        hu: norm(orth([1, 0, 0], u1)),
        hf: norm(orth([1, 0, 0], f1)),
        h0: [1, 0, 0],
      };
      r.radAx = norm(sub(meta.ulna['rad' + S], p('rad' + S)));
      const F = norm(sub(p('mi1' + S), p('hand' + S))),
        A = norm(orth(sub(p('ix1' + S), p('pi1' + S)), F));
      let N = cross(F, A);
      if (N[0] * s > 0) N = mul(N, -1);
      r.F = F;
      r.A = A;
      r.N = N;
      r.flex = cross(F, N);
      r.palm = mad(lerp(p('hand' + S), p('mi1' + S), 0.72), N, 0.014); // palm center, on the bone surface instead of skin
      r.rf = {};
      for (const f of ['ix', 'mi', 'ri', 'pi']) {
        const c = [1, 2, 3, 'T'].map(k => p(f + k + S)),
          a = [0, 1, 2].map(i => {
            const d = norm(sub(c[i + 1], c[i]));
            return Math.atan2(dot(d, N), dot(d, F)) / RAD;
          });
        r.rf[f] = [a[0], a[1] - a[0], a[2] - a[1]];
      }
      const t = norm(sub(p('th3' + S), p('th2' + S))),
        to = sub(mad(p('ri1' + S), N, 0.03), p('th2' + S));
      r.thAx = norm(cross(t, to));
    }
    return M;
  }
  const ix = n => M.ix[n];
  const yeni = () => ({ p: M.rest[0].slice(), q: M.J.map(I) });
  const kopya = P => ({ p: P.p.slice(), q: P.q.map(q => q.slice()), kivL: P.kivL, kivR: P.kivR });
  // forward kinematics; with upto, only that joint's chain is solved
  function fk(P) {
    const p = [],
      Q = [];
    for (let i = 0; i < M.nj; i++) {
      const a = M.par[i];
      if (a < 0) {
        p.push(P.p.slice());
        Q.push(P.q[i]);
        continue;
      }
      Q.push(qm(Q[a], P.q[i]));
      p.push(add(p[a], qr(Q[a], M.off[i])));
    }
    return { p, Q };
  }
  const chain = (P, n) => {
    let i = ix(n);
    const c = [];
    while (i >= 0) {
      c.push(i);
      i = M.par[i];
    }
    c.reverse();
    let p = P.p,
      q = P.q[c[0]];
    for (let k = 1; k < c.length; k++) {
      p = add(p, qr(q, M.off[c[k]]));
      q = qm(q, P.q[c[k]]);
    }
    return { p, q };
  };
  const pat = P => {
    for (const S of 'LR') P.q[ix('pat' + S)] = slerp(I(), P.q[ix('shin' + S)], 0.5);
  };

  // ---------- joint limits: forbidden cones (axis, degrees) ----------
  const CONE = {
    arm: s => [
      [norm([0, 0.15, -1]), 34],
      [norm([-s, 0.15, -0.35]), 47],
    ],
    leg: s => [
      [norm([0, 0.5, -0.87]), 92],
      [norm([-s, 0.2, 0]), 60],
    ],
  };
  const LIM = { serbest: false };
  function cones(d, list) {
    if (LIM.serbest) return d;
    for (let k = 0; k < 3; k++)
      for (const [ax, deg] of list) {
        const a = acos(dot(d, ax));
        if (a < deg * RAD) {
          let e = orth(d, ax);
          if (len(e) < 1e-4) e = orth([0, -1, 0], ax);
          d = norm(add(mul(ax, Math.cos(deg * RAD)), mul(norm(e), Math.sin(deg * RAD))));
        }
      }
    return d;
  }
  const G = {
    spine: [
      [-38, -40, -38],
      [78, 40, 38],
    ],
    neck: [
      [-60, -78, -42],
      [55, 78, 42],
    ],
    wrist: [
      [-28, -25, -80],
      [28, 25, 80],
    ],
    foot: [
      [-28, -28, -28],
      [75, 28, 28],
    ],
  };
  const setQ = (P, n, q) => {
    P.q[ix(n)] = q;
  };

  // ---------- spine ----------
  const getSpine = P => qm(P.q[ix('spine1')], qm(P.q[ix('spine2')], P.q[ix('chest')]));
  function setSpine(P, q) {
    q = LIM.serbest ? q : clampRV(q, ...G.spine);
    const r = toRV(q);
    for (const [n, k] of [
      ['spine1', 0.36],
      ['spine2', 0.34],
      ['chest', 0.3],
    ])
      setQ(P, n, fromRV(mul(r, k)));
  }
  const getNeck = P => qm(P.q[ix('neck')], P.q[ix('head')]);
  function setNeck(P, q) {
    q = LIM.serbest ? q : clampRV(q, ...G.neck);
    const r = toRV(q);
    setQ(P, 'neck', fromRV(mul(r, 0.5)));
    setQ(P, 'head', fromRV(mul(r, 0.5)));
  }

  // ---------- two-bone limb ----------
  // k: 'arm' | 'leg'. u,f world directions; h: preferred hinge axis for a straight arm (world)
  function limb(P, k, S, u, f, h) {
    const r = R[S],
      c = r[k],
      s = r.s,
      B = k === 'arm' ? chain(P, 'chest') : { p: P.p, q: P.q[0] },
      inv = qc(B.q);
    const uc0 = norm(qr(inv, u)),
      uc = cones(uc0, CONE[k](s));
    if (uc !== uc0) f = qr(B.q, qr(arc(uc0, uc), qr(inv, f)));
    u = qr(B.q, uc);
    const DN = [0, -1, 0],
      ar = arc(DN, uc);
    let hd = h ? orth(h, u) : null;
    if (!hd || len(hd) < 0.05) {
      hd = qr(ar, c.h0);
      if (k === 'arm') {
        const w = smooth(0.35, 0.85, uc[1]);
        if (w > 0) hd = lerp(hd, norm(cross(uc, [-s, 0, 0.25])), w);
      }
      hd = qr(B.q, hd);
    }
    const cr = cross(u, f),
      sn = len(cr),
      w = smooth(0.04, 0.25, sn);
    let H = w > 0 ? add(mul(norm(cr), w), mul(norm(hd), 1 - w)) : hd;
    if (len(orth(H, u)) < 1e-3) H = hd;
    H = norm(orth(H, u));
    const maxE = (k === 'arm' ? 147 : 152) * RAD;
    // limit of the long-axis rotation
    if (!LIM.serbest) {
      const Qr = map2(c.u0, c.hu, uc, norm(orth(qr(inv, H), uc))),
        tw = wrap(twistOf(qm(qc(ar), Qr), DN)),
        out = -s * 1; // + = outward
      const free = k === 'arm' ? smooth(0.1, 0.6, uc[1]) : smooth(-0.1, 0.5, uc[1]),
        mx = (k === 'arm' ? 100 : 58) * RAD + free * PI;
      const t2 = clamp(tw, -mx, mx);
      if (t2 !== tw) H = qr(qa(u, t2 - tw), H);
    }
    const e =
      clamp(Math.atan2(dot(cross(u, f), H), dot(u, f)), 0, maxE) ||
      (sn > 0.3 && dot(cr, H) < 0 ? Math.min(maxE, Math.atan2(sn, dot(u, f))) : 0);
    f = qr(qa(H, e), u);
    if (k === 'arm') {
      // clavicle + scapula rhythm: past 30° of arm raise the shoulder girdle turns too
      const el = acos(-uc[1]) / RAD,
        up = Math.max(0, el - 30),
        lat = clamp(Math.abs(uc[0]) + 0.35, 0, 1),
        fw = clamp(uc[2], -0.6, 1) * smooth(10, 80, el),
        ac = clamp(-uc[0] * s, 0, 1);
      setQ(
        P,
        'clav' + S,
        qm(qa([0, 1, 0], -s * (fw * 10 + ac * 8) * RAD), qa([0, 0, 1], s * Math.min(26, up * 0.17) * RAD)),
      );
      setQ(
        P,
        'scap' + S,
        qm(
          qa([0, 1, 0], -s * (fw * 9 + ac * 6) * RAD),
          qa([0, 0, 1], s * Math.min(26, up * 0.17) * lat * RAD),
        ),
      );
    }
    const pn = k === 'arm' ? chain(P, 'scap' + S).q : P.q[0],
      Qu = map2(c.u0, c.hu, u, H),
      Qf = map2(c.f0, c.hf, f, H);
    const a = k === 'arm' ? 'arm' : 'thigh',
      b = k === 'arm' ? 'fore' : 'shin';
    setQ(P, a + S, qn(qm(qc(pn), Qu)));
    setQ(P, b + S, qn(qm(qc(Qu), Qf)));
    if (k === 'leg') setQ(P, 'pat' + S, slerp(I(), P.q[ix('shin' + S)], 0.5));
    return { u, f, H, Qf, e };
  }
  const kok = (P, k, S) => chain(P, (k === 'arm' ? 'arm' : 'thigh') + S).p,
    uc = (P, k, S) => chain(P, (k === 'arm' ? 'hand' : 'foot') + S).p,
    orta = (P, k, S) => chain(P, (k === 'arm' ? 'fore' : 'shin') + S).p;
  function dogalPole(P, k, S) {
    const s = R[S].s;
    if (k === 'arm') return qr(chain(P, 'chest').q, norm([s * 0.55, -0.75, -0.35]));
    return qr(P.q[0], norm([s * 0.12, 0, 1]));
  }
  // bring the end point to T. pole: where the elbow/knee should face (world)
  function ik(P, k, S, T, pole, n = 5) {
    const c = R[S][k];
    pole = pole || dogalPole(P, k, S);
    let goal = T,
      res;
    const mn = Math.sqrt(c.L1 ** 2 + c.L2 ** 2 - 2 * c.L1 * c.L2 * Math.cos((k === 'arm' ? 34 : 29) * RAD));
    for (let i = 0; i < n; i++) {
      const A = kok(P, k, S),
        v = sub(goal, A),
        d = clamp(len(v), mn, (c.L1 + c.L2) * 0.9995),
        dir = norm(v);
      const a = (c.L1 ** 2 - c.L2 ** 2 + d * d) / (2 * d),
        hh = Math.sqrt(Math.max(0, c.L1 ** 2 - a * a));
      let pr = orth(pole, dir);
      if (len(pr) < 1e-3) pr = orth(dogalPole(P, k, S), dir);
      pr = norm(pr);
      const E = add(mad(A, dir, a), mul(pr, hh)),
        W = mad(A, dir, d);
      // hinge: elbow towards pr → rotation f - u
      const hin = mul(cross(dir, pr), -1);
      res = limb(P, k, S, norm(sub(E, A)), norm(sub(W, E)), hin);
      const er = sub(T, uc(P, k, S));
      if (len(er) < 5e-4) break;
      goal = mad(goal, er, 0.8);
      if (dist(goal, A) > (c.L1 + c.L2) * 1.3) break;
    }
    return res;
  }
  // wrist: split the wanted world rotation into forearm twist (radius) + wrist bend
  function bilek(P, S, Qh) {
    const f = chain(P, 'fore' + S),
      rel = qm(qc(f.q), Qh),
      ax = R[S].radAx;
    let t = wrap(twistOf(rel, ax));
    if (!LIM.serbest) t = clamp(t, -88 * RAD, 88 * RAD);
    const q = qa(ax, t);
    setQ(P, 'rad' + S, q);
    const h = qm(qc(q), rel);
    setQ(P, 'hand' + S, LIM.serbest ? h : clampRV(h, ...G.wrist));
  }
  const elQ = (S, palm, fin) => {
    palm = norm(palm);
    let f = orth(fin, palm);
    if (len(f) < 1e-3) f = orth([0, 1, 0], palm);
    return map2(R[S].N, R[S].F, palm, norm(f));
  };
  function ayak(P, S, Qf) {
    const s = chain(P, 'shin' + S),
      q = qm(qc(s.q), Qf);
    setQ(P, 'foot' + S, LIM.serbest ? q : clampRV(q, ...G.foot));
  }
  // put the palm center on a point: pt point, n outward surface normal, fin finger direction
  function dokun1(P, S, pt, n, fin, pole, kal) {
    const Q = elQ(S, mul(n, -1), fin),
      off = sub(R[S].palm, M.rest[ix('hand' + S)]),
      goalP = mad(pt, norm(n), kal);
    let T = sub(goalP, qr(Q, off)),
      er;
    for (let i = 0; i < 7; i++) {
      ik(P, 'arm', S, T, pole);
      bilek(P, S, Q);
      const h = chain(P, 'hand' + S);
      er = sub(goalP, add(h.p, qr(h.q, off)));
      if (len(er) < 1e-3) break;
      T = mad(T, er, i < 3 ? 0.9 : 0.6);
    }
    const h = chain(P, 'hand' + S);
    return { e: len(sub(goalP, add(h.p, qr(h.q, off)))), a: acos(dot(qr(h.q, R[S].N), mul(norm(n), -1))) };
  }
  // if the first solution misses, swing the elbow and vary the finger direction to find the best contact
  function dokun(P, S, pt, n, fin, pole, kal = 0.004) {
    pole = pole || dogalPole(P, 'arm', S);
    let r = dokun1(P, S, pt, n, fin, pole, kal);
    if (r.e < 0.004 && r.a < 0.3) return r.e;
    const ax = norm(sub(pt, kok(P, 'arm', S))),
      J2 = ['clav', 'scap', 'arm', 'fore', 'rad', 'hand'].map(x => ix(x + S)),
      al = () => J2.map(i => P.q[i]);
    let best = al(),
      bc = r.e * 10 + r.a,
      be = r.e;
    for (const w of [0, 25, -25, 50, -50, 75, -75, 100, -100])
      for (const f of [0, 28, -28, 55, -55]) {
        r = dokun1(P, S, pt, n, qr(qa(n, f * RAD), fin), qr(qa(ax, w * RAD), pole), kal);
        const c = r.e * 10 + r.a + Math.abs(w) * 0.004 + Math.abs(f) * 0.004;
        if (c < bc) {
          bc = c;
          best = al();
          be = r.e;
        }
      }
    J2.forEach((i, k) => {
      P.q[i] = best[k];
    });
    return be;
  }

  // ---------- fingers ----------
  // [mcp, pip, dip] degrees from a flat hand; y: spread; bas: [spread, toward palm, mcp, ip]
  const EL = {
    rahat: { i: [12, 18, 8], o: [18, 24, 12], y: [22, 28, 14], s: [26, 30, 16], a: 2, b: [6, 12, 8, 10] },
    acik: { i: [0, 2, 0], o: [0, 2, 0], y: [0, 2, 0], s: [0, 4, 0], a: 14, b: [38, 5, -4, -4] },
    duz: { i: [0, 2, 0], o: [0, 2, 0], y: [0, 2, 0], s: [0, 2, 0], a: 0, b: [4, 4, 0, 0] },
    yumruk: {
      i: [82, 98, 62],
      o: [86, 100, 64],
      y: [88, 100, 64],
      s: [88, 96, 62],
      a: 0,
      b: [4, 48, 34, 50],
    },
    isaret: { i: [0, 2, 0], o: [82, 98, 62], y: [86, 100, 64], s: [88, 98, 62], a: 0, b: [4, 46, 32, 48] },
    zafer: { i: [0, 2, 0], o: [0, 2, 0], y: [84, 98, 60], s: [86, 98, 60], a: 13, b: [2, 50, 38, 52] },
    begen: {
      i: [82, 98, 62],
      o: [86, 100, 64],
      y: [88, 100, 64],
      s: [88, 98, 62],
      a: 0,
      b: [48, -4, -8, -10],
    },
    tamam: { i: [48, 58, 30], o: [12, 14, 6], y: [8, 10, 4], s: [2, 6, 2], a: 8, b: [10, 46, 14, 26] },
    rock: { i: [0, 2, 0], o: [82, 98, 62], y: [84, 98, 62], s: [0, 4, 0], a: 6, b: [2, 48, 36, 46] },
    ara: { i: [82, 98, 62], o: [86, 100, 64], y: [86, 98, 62], s: [0, 2, 0], a: 8, b: [48, 0, -6, -8] },
    pence: { i: [-8, 68, 42], o: [-6, 70, 44], y: [-4, 70, 44], s: [-2, 66, 42], a: 13, b: [34, 24, 8, 42] },
    tut: { i: [38, 48, 24], o: [42, 52, 26], y: [46, 54, 28], s: [50, 54, 28], a: 4, b: [16, 40, 14, 22] },
    sar: { i: [22, 26, 14], o: [24, 28, 14], y: [26, 28, 14], s: [28, 30, 14], a: 6, b: [26, 26, 6, 10] },
    zarif: { i: [2, 6, 2], o: [22, 18, 8], y: [18, 14, 6], s: [4, 8, 4], a: 5, b: [6, 32, 10, 8] },
    korku: {
      i: [-14, 22, 14],
      o: [-12, 24, 14],
      y: [-12, 24, 14],
      s: [-14, 22, 14],
      a: 17,
      b: [44, 6, -6, 12],
    },
  };
  function parmak(P, S, h) {
    const r = R[S],
      E = typeof h === 'string' ? EL[h] || EL.rahat : h,
      a = E.a || 0;
    [
      ['ix', E.i, 1],
      ['mi', E.o, 0.15],
      ['ri', E.y, -0.7],
      ['pi', E.s, -1.5],
    ].forEach(([f, c, sp]) => {
      c.forEach((d, k) => {
        const q = qa(r.flex, (d - r.rf[f][k]) * RAD); // spreading only at the root joint and on a straight finger
        setQ(
          P,
          f + (k + 1) + S,
          k ? q : qm(qa(cross(r.F, r.A), a * sp * (1 - clamp(d / 90, 0, 1)) * RAD), q),
        );
      });
    });
    const b = E.b;
    setQ(P, 'th1' + S, qm(qa(cross(r.F, r.A), b[0] * RAD), qa(cross(r.A, r.N), b[1] * RAD)));
    setQ(P, 'th2' + S, qa(r.thAx, b[2] * RAD));
    setQ(P, 'th3' + S, qa(r.thAx, b[3] * RAD));
  }

  // reduce a hand shape to 5 curl values / rebuild it (for motion clips): [thumb, index, middle, ring, little] 0 flat, 1 fist
  const kivOf = h => {
    const E = typeof h === 'string' ? EL[h] || EL.rahat : h,
      c = a => clamp((a[0] + a[1]) / 180, 0, 1);
    return [clamp((E.b[2] + E.b[3]) / 84, 0, 1), c(E.i), c(E.o), c(E.y), c(E.s)];
  };
  function kivrim(P, S, k) {
    const c = x => [82 * x, 98 * x, 60 * x];
    parmak(P, S, {
      i: c(k[1]),
      o: c(k[2]),
      y: c(k[3]),
      s: c(k[4]),
      a: 9 * (1 - Math.min(1, k[2] * 2)),
      b: [22 * (1 - k[0]) + 2, 12 + 36 * k[0], 34 * k[0], 48 * k[0]],
    });
  }

  // ---------- grounding, balance, mirroring ----------
  function alt(P, W) {
    W = W || fk(P);
    let m = 9,
      mi = 0;
    for (let i = 0; i < M.nj; i++) {
      const L = M.pts[i],
        q = W.Q[i],
        r0 = M.rest[i],
        y = W.p[i][1];
      for (let k = 0; k < L.length; k += 3) {
        const v = qr(q, [L[k] - r0[0], L[k + 1] - r0[1], L[k + 2] - r0[2]])[1] + y;
        if (v < m) {
          m = v;
          mi = i;
        }
      }
    }
    return { y: m, j: M.J[mi] };
  }
  function altEk(P, names, W) {
    W = W || fk(P);
    let m = 9;
    for (const n of names) {
      const i = ix(n),
        L = M.pts[i];
      for (let k = 0; k < L.length; k += 3)
        m = Math.min(
          m,
          qr(W.Q[i], [L[k] - M.rest[i][0], L[k + 1] - M.rest[i][1], L[k + 2] - M.rest[i][2]])[1] + W.p[i][1],
        );
    }
    return m;
  }
  const yereBas = P => {
    P.p[1] -= alt(P).y;
    return P;
  };
  const MASS = [
    ['pelvis', 0.142, 'spine1', 0.5],
    ['spine2', 0.139, 'chest', 0.5],
    ['chest', 0.216, 'neck', 0.55],
    ['head', 0.081, 'jaw', 0.8],
    ...['L', 'R'].flatMap(S => [
      ['arm' + S, 0.028, 'fore' + S, 0.436],
      ['fore' + S, 0.016, 'hand' + S, 0.43],
      ['hand' + S, 0.006, 'mi1' + S, 0.5],
      ['thigh' + S, 0.1, 'shin' + S, 0.433],
      ['shin' + S, 0.0465, 'foot' + S, 0.433],
      ['foot' + S, 0.0145, 'toes' + S, 0.5],
    ]),
  ];
  function agirlik(P, W) {
    W = W || fk(P);
    let c = [0, 0, 0],
      m = 0;
    for (const [a, k, b, t] of MASS) {
      c = mad(c, lerp(W.p[ix(a)], W.p[ix(b)], t), k);
      m += k;
    }
    return mul(c, 1 / m);
  }
  // points on the floor (y<tol) → support area; how far the center of mass is outside it (m, 0 = balanced)
  function denge(P, tol = 0.025) {
    const W = fk(P),
      c = agirlik(P, W),
      G2 = [];
    for (let i = 0; i < M.nj; i++) {
      const L = M.pts[i];
      for (let k = 0; k < L.length; k += 3) {
        const v = add(qr(W.Q[i], sub([L[k], L[k + 1], L[k + 2]], M.rest[i])), W.p[i]);
        if (v[1] < tol) G2.push([v[0], v[2]]);
      }
    }
    if (!G2.length) return { d: 9, c, m: [0, 0] };
    const pt = [c[0], c[2]];
    let worst = -9,
      dir = [0, 0]; // support function
    for (let a = 0; a < 64; a++) {
      const d = [Math.cos((a / 32) * PI), Math.sin((a / 32) * PI)];
      let h = -9;
      for (const g of G2) h = Math.max(h, g[0] * d[0] + g[1] * d[1]);
      const e = pt[0] * d[0] + pt[1] * d[1] - h;
      if (e > worst) {
        worst = e;
        dir = d;
      }
    }
    return { d: Math.max(0, worst), c, dir, pay: -worst };
  }
  // let an unbalanced body tip over like a rigid body until it finds a second contact point
  function oturt(P, enc = 40) {
    let t = 0,
      st = 1.2,
      son = null;
    for (let i = 0; i < 300; i++) {
      const d = denge(P, 0.009);
      if (d.d < 0.004) break;
      if (son && son[0] * d.dir[0] + son[1] * d.dir[1] < 0) st *= 0.45;
      son = d.dir;
      if (st < 0.04) break;
      if (t + st > enc) break;
      t += st;
      const q = qa([d.dir[1], 0, -d.dir[0]], st * RAD);
      P.q[0] = qn(qm(q, P.q[0]));
      P.p = qr(q, P.p);
      yereBas(P);
    }
    return P;
  }
  const es = n =>
    /[LR]$/.test(n) && ix(n.slice(0, -1) + (n.endsWith('L') ? 'R' : 'L')) !== undefined
      ? n.slice(0, -1) + (n.endsWith('L') ? 'R' : 'L')
      : n;
  const mq = q => [q[0], -q[1], -q[2], q[3]];
  function ayna(P) {
    const o = { p: [-P.p[0], P.p[1], P.p[2]], q: [] };
    M.J.forEach((n, i) => {
      o.q[i] = mq(P.q[ix(es(n))]);
    });
    return o;
  }
  function kopyaYan(P, S) {
    const o = kopya(P);
    M.J.forEach((n, i) => {
      if (n.endsWith(S) && es(n) !== n) o.q[ix(es(n))] = mq(P.q[i]);
    });
    return o;
  } // copy side S to the other side
  function karis(A, B, t) {
    return {
      p: lerp(A.p, B.p, t),
      q: A.q.map((q, i) => slerp(q, B.q[i], t)),
      kivL: (t < 0.5 ? A : B).kivL,
      kivR: (t < 0.5 ? A : B).kivR,
    };
  }
  // when the toes are down and the heel is up, the toes lie flat on the floor
  function parmakUcu(P) {
    for (const S of 'LR') {
      const f = chain(P, 'foot' + S),
        t = qr(f.q, [0, 0, 1]),
        b = chain(P, 'toes' + S).p[1];
      const pit = Math.asin(clamp(-t[1], -1, 1));
      setQ(P, 'toes' + S, b < 0.1 && pit > 0.1 ? qa([1, 0, 0], -Math.min(pit, 62 * RAD)) : I());
    }
  }

  // ---------- grab and pull ----------
  // k: el (hand) dirsek (elbow) omuz (shoulder) kafa (head) gogus (chest) kalca (hips) diz (knee) ayak (foot) uc (toe) parmak (finger) cene (jaw); S: L/R; at: grabbed point (world); pin: {elL,elR,ayakL,ayakR}
  function cekBasla(P, k, S, at, pin = {}, o = {}) {
    const D = { P0: kopya(P), k, S, at, o, pin: {}, son: kopya(P) },
      W = fk(P);
    for (const s of 'LR') {
      const yerde = altEk(P, ['foot' + s, 'toes' + s], W) < 0.03;
      if (pin['ayak' + s] || ((k === 'kalca' || k === 'el') && yerde))
        D.pin['ayak' + s] = { p: W.p[ix('foot' + s)], q: W.Q[ix('foot' + s)] };
      if (pin['el' + s]) D.pin['el' + s] = { p: W.p[ix('hand' + s)], q: W.Q[ix('hand' + s)] };
    }
    if (S) {
      D.uc = W.p[ix((k === 'el' ? 'hand' : 'foot') + S)];
      D.fq = W.Q[ix('foot' + S)];
      D.off = sub(at, W.p[ix((k === 'ayak' || k === 'uc' ? 'foot' : 'hand') + S)]);
    }
    return D;
  }
  // lock the foot to the floor: past the ankle limit the heel lifts and the toes stay down (squat)
  function ayakKilit(P, S, h, pole) {
    const t0 = sub(M.rest[ix('toes' + S)], M.rest[ix('foot' + S)]),
      tp = add(h.p, qr(h.q, t0));
    let q = h.q,
      k = 0;
    const tq = P.q[ix('toes' + S)];
    for (let i = 0; i < 14; i++) {
      ik(P, 'leg', S, sub(tp, qr(q, t0)), pole, 2);
      ayak(P, S, q);
      const e = toRV(qm(qc(chain(P, 'foot' + S).q), q));
      if (Math.abs(e[0]) < 0.012 || k > 1.05) break;
      k = Math.min(1.06, k + Math.max(0.03, Math.abs(e[0]) * 0.8));
      q = qm(h.q, qa([1, 0, 0], k));
    }
    setQ(P, 'toes' + S, k ? qa([1, 0, 0], -k) : tq);
  }
  const dizYonu = (P, k, S) => {
    const e = orta(P, k, S),
      h = sub(e, lerp(kok(P, k, S), uc(P, k, S), 0.5)),
      d = norm(sub(uc(P, k, S), kok(P, k, S))),
      p = orth(h, d),
      n = dogalPole(P, k, S),
      l = len(p);
    return l < 0.015 ? n : norm(add(mul(p, 1 / l), mul(n, 0.12)));
  };
  function pinle(P, D, hangi) {
    for (const n of hangi) {
      const h = D.pin[n];
      if (!h) continue;
      const S = n.slice(-1);
      if (n[0] === 'e') {
        ik(P, 'arm', S, h.p, dizYonu(D.son, 'arm', S));
        bilek(P, S, h.q);
      } else ayakKilit(P, S, h, dizYonu(D.son, 'leg', S));
    }
  }
  const govdeDon = (P, piv, a, b, enc) => {
    // turn the spine around piv from direction a to b
    const q = arc(norm(sub(a, piv)), norm(sub(b, piv))),
      r = toRV(q),
      l = len(r),
      cq = chain(P, 'chest').q,
      q2 = l > enc ? fromRV(mul(r, enc / l)) : q;
    setSpine(P, qm(qc(P.q[0]), qm(q2, cq)));
  };
  function cek(D, T) {
    const P = kopya(D.P0),
      { k, S } = D,
      eller = ['elL', 'elR'],
      ayaklar = ['ayakL', 'ayakR'];
    if (k === 'el') {
      T = sub(T, D.off);
      T = [T[0], Math.max(T[1], 0.03), T[2]];
      const c = R[S].arm,
        L = (c.L1 + c.L2) * 0.985;
      // if the torso cannot reach, bend at the hips and knees; feet stay in place
      const dene = w => {
        const Q = kopya(D.P0);
        if (w) {
          const v = sub(T, Q.p),
            yat = norm([v[0], 0, v[2]]);
          Q.q[0] = qm(qa(norm(cross([0, 1, 0], yat)), 75 * RAD * w), Q.q[0]);
          Q.p = add(Q.p, [yat[0] * -0.1 * w + D.dx, -0.42 * w * w, yat[2] * -0.1 * w]);
        }
        for (let i = 0; i < 4; i++) {
          const A = kok(Q, 'arm', S),
            v = sub(T, A),
            d = len(v);
          if (d <= L) break;
          govdeDon(Q, chain(Q, 'spine1').p, A, mad(A, v, (d - L) / d), 0.35);
        }
        return [Q, dist(kok(Q, 'arm', S), T) - L];
      };
      D.dx = 0;
      const enc = 1 - smooth(0.62, 1.15, T[1]); // bends only when reaching down; reaching up stretches the torso
      if (!D.o.govdesiz && enc > 0.02 && D.pin.ayakL && D.pin.ayakR && dene(0)[1] > 0.004) {
        let a = 0,
          b = enc;
        for (let i = 0; i < 6; i++) {
          const m = (a + b) / 2;
          if (dene(m)[1] > 0.004) a = m;
          else b = m;
        }
        const Q = dene(b)[0];
        P.p = Q.p;
        P.q = Q.q;
        pinle(P, D, ayaklar);
      } else
        for (let i = 0; i < 4 && !D.o.govdesiz; i++) {
          const A = kok(P, 'arm', S),
            v = sub(T, A),
            d = len(v);
          if (d <= L) break;
          govdeDon(P, chain(P, 'spine1').p, A, mad(A, v, (d - L) / d), 0.35);
        }
      pinle(P, D, [S === 'L' ? 'elR' : 'elL']);
      ik(P, 'arm', S, T, dizYonu(D.son, 'arm', S), 6);
      if (D.pin['el' + S]) bilek(P, S, D.pin['el' + S].q); // the wrist follows the forearm direction
    } else if (k === 'dirsek') {
      const A = kok(P, 'arm', S),
        W = fk(P),
        u0 = norm(sub(orta(P, 'arm', S), A)),
        f0 = norm(sub(uc(P, 'arm', S), orta(P, 'arm', S)));
      if (D.pin['el' + S]) {
        const h = D.pin['el' + S];
        ik(P, 'arm', S, h.p, sub(T, lerp(A, h.p, 0.5)), 6);
        bilek(P, S, h.q);
      } else {
        let u;
        for (let i = 0; i < 3; i++) {
          u = norm(sub(T, kok(P, 'arm', S)));
          limb(P, 'arm', S, u, qr(arc(u0, u), f0));
        }
      }
    } else if (k === 'diz') {
      const A = kok(P, 'leg', S),
        u0 = norm(sub(orta(P, 'leg', S), A)),
        f0 = norm(sub(uc(P, 'leg', S), orta(P, 'leg', S))),
        u = norm(sub(T, A));
      if (D.pin['ayak' + S]) {
        const h = D.pin['ayak' + S];
        ik(P, 'leg', S, h.p, sub(T, lerp(A, h.p, 0.5)), 6);
        ayak(P, S, h.q);
      } else {
        // when the knee lifts, the shin hangs down
        const q = arc(u0, u),
          kal = clamp((u[1] - u0[1]) * 1.2, 0, 1),
          f = norm(lerp(qr(q, f0), [0, -1, 0], kal));
        limb(P, 'leg', S, u, f, qr(P.q[0], [1, 0, 0]));
      }
    } else if (k === 'ayak') {
      T = sub(T, D.off);
      T = [T[0], Math.max(T[1], 0.066), T[2]];
      ik(P, 'leg', S, T, dizYonu(D.son, 'leg', S), 6);
      const yw = qr(D.fq, [0, 0, 1]),
        duz = qa([0, 1, 0], Math.atan2(yw[0], yw[2])),
        hav = smooth(0.08, 0.35, T[1]),
        sar = qm(chain(P, 'shin' + S).q, qa([1, 0, 0], 22 * RAD));
      ayak(P, S, slerp(D.P0 && T[1] < 0.08 ? duz : D.fq, sar, hav));
    } else if (k === 'uc') {
      // toe tip: bend the foot
      const s = chain(P, 'foot' + S),
        a = norm(sub(D.at, s.p)),
        b = norm(sub(T, s.p));
      ayak(P, S, qm(arc(a, b), D.fq));
    } else if (k === 'kafa') {
      const nk = chain(P, 'neck').p,
        cq = chain(P, 'chest').q,
        hq = chain(P, 'head').q,
        q = arc(norm(sub(D.at, nk)), norm(sub(T, nk)));
      const ist = qm(qc(cq), qm(q, hq));
      setNeck(P, ist);
      const kalan = len(toRV(qm(qc(getNeck(P)), ist)));
      if (kalan > 0.05) {
        govdeDon(
          P,
          chain(P, 'spine1').p,
          chain(P, 'head').p,
          mad(chain(P, 'head').p, sub(T, D.at), Math.min(0.8, kalan)),
          0.9,
        );
        setNeck(P, ist);
      }
      pinle(P, D, eller);
    } else if (k === 'gogus' || k === 'omuz') {
      govdeDon(P, chain(P, 'spine1').p, D.at, T, 1.2);
      pinle(P, D, eller);
    } else if (k === 'kalca') {
      P.p = add(P.p, sub(T, D.at));
      const kopar = {};
      for (let i = 0; i < 4; i++)
        for (const n of ayaklar) {
          const h = D.pin[n];
          if (!h || kopar[n]) continue;
          const s = n.slice(-1),
            A = kok(P, 'leg', s),
            v = sub(h.p, A),
            d = len(v),
            L = (R[s].leg.L1 + R[s].leg.L2) * 0.9993;
          if (d > L + 0.3) {
            kopar[n] = 1;
            continue;
          }
          if (d > L) P.p = mad(P.p, v, (d - L) / d);
        }
      for (const n of ayaklar) if (!kopar[n]) pinle(P, D, [n]);
      pinle(P, D, eller);
    } else if (k === 'cene') {
      const j = chain(P, 'jaw'),
        d = D.at[1] - T[1];
      setQ(P, 'jaw', qa([1, 0, 0], clamp(toRV(P.q[ix('jaw')])[0] + d * 6, -0.02, 0.5)));
    } else if (k === 'parmak') {
      const f = D.o.f,
        th = f === 'th',
        at = c => {
          if (th) {
            setQ(
              P,
              'th1' + S,
              qm(
                qa(cross(R[S].F, R[S].A), (30 - 26 * c) * RAD),
                qa(cross(R[S].A, R[S].N), (4 + 46 * c) * RAD),
              ),
            );
            setQ(P, 'th2' + S, qa(R[S].thAx, 36 * c * RAD));
            setQ(P, 'th3' + S, qa(R[S].thAx, 52 * c * RAD));
          } else
            [88 * c, 100 * c, 62 * c].forEach((d, i) =>
              setQ(P, f + (i + 1) + S, qa(R[S].flex, (d - R[S].rf[f][i]) * RAD)),
            );
        };
      let b = 9,
        bc = 0;
      for (let c = -0.12; c <= 1.001; c += 0.04) {
        at(c);
        const d = dist(chain(P, f + 'T' + S).p, T);
        if (d < b) {
          b = d;
          bc = c;
        }
      }
      at(bc);
      const kv = (P['kiv' + S] || kivOf('rahat')).slice();
      kv[['th', 'ix', 'mi', 'ri', 'pi'].indexOf(f)] = clamp(bc, 0, 1);
      P['kiv' + S] = kv;
    }
    const y = alt(P).y;
    if (y < -0.002 && k !== 'cene' && k !== 'parmak') {
      if (k === 'kalca') {
        P.p[1] -= y;
        pinle(P, D, ayaklar);
      } else P.p[1] -= y;
    }
    D.son = P;
    return kopya(P);
  }
  // anatomical sliders: [name, axis, min, max, sign]
  const KAY = {
    neck: [
      'Neck and head',
      [
        ['Bend forward / back', 0, -60, 55],
        ['Bend sideways', 2, -42, 42],
        ['Turn right / left', 1, -78, 78],
      ],
    ],
    spine: [
      'Torso',
      [
        ['Bend forward / back', 0, -38, 78],
        ['Bend sideways', 2, -38, 38],
        ['Turn right / left', 1, -40, 40],
      ],
    ],
    pelvis: [
      'Whole body',
      [
        ['Tilt forward / back', 0, -180, 180],
        ['Tilt sideways', 2, -180, 180],
        ['Rotate', 1, -180, 180],
      ],
    ],
    jaw: ['Jaw', [['Open', 0, 0, 28]]],
    arm: [
      'Upper arm',
      [
        ['Forward / back', 0, -180, 180],
        ['Open sideways', 2, -180, 180],
        ['Twist', 1, -100, 100],
      ],
    ],
    fore: [
      'Elbow and forearm',
      [
        ['Bend elbow', 0, -147, 0],
        ['Turn palm', 'rad', -88, 88],
      ],
    ],
    hand: [
      'Wrist',
      [
        ['Bend in / out', 2, -80, 80],
        ['Bend sideways', 0, -28, 28],
      ],
    ],
    thigh: [
      'Thigh',
      [
        ['Forward / back', 0, -128, 30],
        ['Open sideways', 2, -75, 75],
        ['Turn in / out', 1, -58, 58],
      ],
    ],
    shin: ['Knee', [['Bend knee', 0, 0, 152]]],
    foot: [
      'Ankle',
      [
        ['Toe / heel', 0, -28, 75],
        ['Turn in / out', 1, -28, 28],
        ['Tilt sideways', 2, -28, 28],
      ],
    ],
    toes: ['Toes', [['Raise / lower', 0, -62, 30]]],
  };
  const kayGrup = j => {
    const b = j.replace(/[LR]$/, ''),
      S = b !== j ? j.slice(-1) : '';
    if (['neck', 'head'].includes(b)) return ['neck', ''];
    if (['spine1', 'spine2', 'chest'].includes(b)) return ['spine', ''];
    if (['clav', 'scap'].includes(b)) return ['arm', S];
    if (b === 'rad') return ['fore', S];
    if (b === 'pat') return ['shin', S];
    if (KAY[b]) return [b, S];
    return null;
  };
  const kayOku = (P, g, S, i) => {
    const e = KAY[g][1][i][1];
    if (e === 'rad') return (twistOf(P.q[ix('rad' + S)], R[S].radAx) / RAD) * R[S].s;
    const q = g === 'neck' ? getNeck(P) : g === 'spine' ? getSpine(P) : P.q[ix(g + S)],
      v = toRV(q)[e] / RAD;
    return e === 2 ? (S ? v * R[S].s : -v) : e === 1 && S ? v * R[S].s : v;
  };
  function kayYaz(P, g, S, i, d) {
    const [, e] = KAY[g][1][i];
    if (e === 'rad') {
      setQ(P, 'rad' + S, qa(R[S].radAx, d * RAD * R[S].s));
      return P;
    }
    const q = g === 'neck' ? getNeck(P) : g === 'spine' ? getSpine(P) : P.q[ix(g + S)],
      v = toRV(q);
    v[e] = (e === 2 ? (S ? d * R[S].s : -d) : e === 1 && S ? d * R[S].s : d) * RAD;
    const n = fromRV(v);
    if (g === 'neck') setNeck(P, n);
    else if (g === 'spine') setSpine(P, n);
    else setQ(P, g + S, n);
    if (g === 'shin') setQ(P, 'pat' + S, slerp(I(), n, 0.5));
    return P;
  }

  const Motor = {
    cekBasla,
    cek,
    KAY,
    kayGrup,
    kayOku,
    kayYaz,
    init,
    M,
    R,
    ix,
    yeni,
    kopya,
    fk,
    chain,
    limb,
    ik,
    bilek,
    elQ,
    ayak,
    dokun,
    dokun1,
    parmak,
    EL,
    kivOf,
    kivrim,
    alt,
    altEk,
    yereBas,
    agirlik,
    denge,
    oturt,
    ayna,
    kopyaYan,
    karis,
    parmakUcu,
    getSpine,
    setSpine,
    getNeck,
    setNeck,
    setQ,
    es,
    LIM,
    G,
    dogalPole,
    pat,
    kok,
    uc,
    orta,
    cones,
    CONE,
    v: {
      add,
      sub,
      mul,
      dot,
      cross,
      len,
      dist,
      mad,
      norm,
      lerp,
      clamp,
      acos,
      smooth,
      orth,
      qm,
      qc,
      qn,
      qr,
      qa,
      arc,
      slerp,
      toRV,
      fromRV,
      clampRV,
      map2,
      twistOf,
      wrap,
      euler,
      I,
      RAD,
    },
  };
  root.Motor = Motor;
})(window);
