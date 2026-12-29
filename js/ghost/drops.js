// Drops that gather on the bones, fall and spread on the floor
'use strict';

const DAMLA_EN = 110,
  damlaGeo = new THREE.LatheGeometry(
    new THREE.SplineCurve(
      [
        [0, -0.5],
        [0.3, -0.42],
        [0.46, -0.16],
        [0.36, 0.14],
        [0.13, 0.5],
        [0, 0.8],
      ].map(p => new THREE.Vector2(...p)),
    ).getPoints(14),
    14,
  ),
  damlaM = new THREE.Matrix4(),
  damlaQ = new THREE.Quaternion(),
  damlaS = new THREE.Vector3(),
  damlaP = new THREE.Vector3(),
  damlalar = new Map(); // ghost: its drops
// Water 2 drops are calm water: same light, no waves
const damlaMat = p => (p.doku === 'water2' ? { ...p, dokuG: 0 } : { ...p, doku: 'smooth' });
function damlaKur(g) {
  const m = new THREE.InstancedMesh(damlaGeo, makeMaterial(damlaMat(g.userData.params)), DAMLA_EN);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = false;
  scene.add(m);
  const d = { m, surum: 0, L: Array.from({ length: DAMLA_EN }, () => ({ t: -Math.random() * 1.6 })) };
  damlalar.set(g, d);
  return d;
}
function damlaSil(g) {
  const d = damlalar.get(g);
  scene.remove(d.m);
  d.m.material.dispose();
  d.m.dispose();
  damlalar.delete(g);
}
function damlat(dt) {
  for (const g of damlalar.keys()) if (g.parent !== art || !g.userData.params.damla) damlaSil(g);
  for (const g of hepsi()) {
    const u = g.userData,
      n = Math.round(u.params.damla * DAMLA_EN);
    if (!n) continue;
    const d = damlalar.get(g) || damlaKur(g),
      s = g.scale.x,
      yuvar = u.params.doku === 'water2',
      surum = u.H.mesh.material.userData.surum;
    if (d.surum !== surum) {
      d.surum = surum;
      applyParams(d.m.material, damlaMat(u.params));
    }
    g.updateMatrixWorld();
    for (let i = 0; i < n; i++) {
      const o = d.L[i];
      o.t += dt;
      if (o.t >= 0 && !o.boy) {
        // a new drop gathers under a random spot of a random bone
        o.j = (Math.random() * u.W.p.length) | 0;
        o.k = [0.03, 0.02, 0.03].map(r => (Math.random() - 0.5) * r);
        o.boy = (0.007 + 0.011 * Math.random() ** 2) * s;
        o.as = 0.35 + Math.random() * 0.8;
        o.v = 0;
        o.son = 0;
      }
      let b = 0,
        uz = 1;
      if (o.boy && o.t < o.as) {
        const p = u.W.p[o.j],
          k = o.t / o.as;
        o.p = damlaP
          .set(p[0] + o.k[0], p[1] - 0.012 + o.k[1] - 0.012 * k * k, p[2] + o.k[2])
          .applyMatrix4(g.matrixWorld)
          .toArray();
        b = o.boy * yumusat(k);
        uz = 1 + 0.5 * k;
      } else if (o.boy && !o.son) {
        o.v += 5.5 * s * dt;
        o.p[1] -= o.v * dt;
        b = o.boy;
        // real falling water pulls itself round and wobbles; the older look keeps its long drops
        uz = yuvar
          ? 0.8 + 0.12 * Math.exp(-3 * (o.t - o.as)) * Math.sin((o.t - o.as) * 38) + Math.min(0.35, (o.v / s) * 0.1)
          : 1.3 + Math.min(1.1, (o.v / s) * 0.35);
        if (o.p[1] <= 0.02) {
          o.son = o.t;
          o.p[1] = 0.012;
        }
      }
      if (o.son) {
        const k = (o.t - o.son) / 0.55;
        if (k >= 1) {
          o.boy = o.son = 0;
          o.t = -Math.random() * 0.8;
          b = 0;
        } else {
          b = o.boy * (1 + 3.4 * Math.sqrt(k));
          uz = 0.16 * (1 - k);
        }
      }
      d.m.setMatrixAt(
        i,
        damlaM.compose(damlaP.fromArray(o.p || [0, -99, 0]), damlaQ, damlaS.set(b, b * uz, b)),
      );
    }
    d.m.count = n;
    d.m.instanceMatrix.needsUpdate = true;
  }
}
