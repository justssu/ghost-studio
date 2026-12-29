// Ghost object, state and undo
'use strict';

// ---------- ghost object ----------
let ciftNo = 1,
  kareNo = 0;
const hepsi = () => art.children.filter(g => g.userData.kind === 'hayalet');
function yap({ P, params, ad, olcek = 3 } = {}) {
  const p = { ...(params || PRESETS.Chrome) },
    mat = makeMaterial(p),
    H = MESH3.hayalet(THREE, iskeletGeo, mat),
    g = wrap(H.mesh, 'hayalet', p),
    u = g.userData;
  mat.userData.g.uKenar.value = 1;
  applyParams(mat, p);
  if (!ad) {
    const v = hepsi().map(x => x.userData.ad);
    let n = 1;
    while (v.includes('Ghost ' + n)) n++;
    ad = 'Ghost ' + n;
  }
  g.scale.setScalar(olcek);
  Object.assign(u, {
    still: true,
    sabit: true,
    born: -10,
    spin: 0,
    H,
    ad,
    pin: {},
    klip: null,
    esNo: 0,
    cift: 0,
    tabure: null,
  });
  H.mesh.raycast = (rc, hits) => {
    const im = H.mesh.matrixWorld.clone().invert(),
      o = rc.ray.origin.clone().applyMatrix4(im),
      d = rc.ray.direction.clone().transformDirection(im),
      h = isin(u.W, dizi(o), dizi(d));
    if (!h) return;
    const w = V3(h.p).applyMatrix4(H.mesh.matrixWorld);
    hits.push({
      distance: w.distanceTo(rc.ray.origin),
      point: w,
      object: H.mesh,
      face: { normal: V3(h.n) },
      kemik: h.kemik,
    });
  };
  H.mesh.computeBoundingBox = () => {
    const b = (H.mesh.boundingBox = new THREE.Box3());
    u.W.p.forEach(q => b.expandByPoint(V3(q)));
    b.expandByScalar(0.1);
  };
  koy(g, P || ilkPoz());
  return g;
}
const ilkPoz = () => Poz.kur((Poz.L.find(p => p.ad === 'Contrapposto') || Poz.L[0]).o);
function koy(g, P) {
  const u = g.userData;
  u.P = P;
  u.W = u.H.uygula(P);
  u.H.mesh.boundingBox = null;
}
function tabureKoy(g, t) {
  // t: {x,z,h} or null
  const u = g.userData;
  if (JSON.stringify(u.tabure) === JSON.stringify(t || null)) return;
  u.tabure = t || null;
  if (u.tab) {
    g.remove(u.tab);
    u.tab.geometry.dispose();
    u.tab = null;
  }
  if (!t) return;
  const h = t.h,
    pr = [
      [0, 0],
      [0.16, 0],
      [0.172, 0.012],
      [0.16, 0.024],
      [0.05, 0.04],
      [0.026, 0.07],
      [0.026, h - 0.09],
      [0.06, h - 0.055],
      [0.17, h - 0.045],
      [0.185, h - 0.025],
      [0.17, h - 0.004],
      [0, h],
    ].map(p => new THREE.Vector2(...p));
  u.tab = new THREE.Mesh(
    new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(60), 72),
    u.H.mesh.material,
  );
  u.tab.position.set(t.x, 0, t.z);
  u.tab.userData.root = g;
  g.add(u.tab);
}
const tabureBul = P => {
  const h = Motor.altEk(P, ['pelvis']);
  return { x: P.p[0], z: P.p[2] - 0.02, h: Math.max(0.12, h) };
};

// ---------- state snapshot and undo ----------
const durumAl = g => {
  const u = g.userData;
  return {
    P: Motor.kopya(u.gecis && !u.klip ? u.gecis.B : u.P),
    klip: u.klip,
    kt: u.klip && { ...u.klip },
    esNo: u.esNo,
    cift: u.cift,
    tabure: u.tabure,
    xf: snap(g),
    pin: { ...u.pin },
  };
};
function durumKoy(g, h) {
  const u = g.userData;
  u.gecis = null;
  u.klip = h.klip;
  if (h.klip) Object.assign(h.klip, h.kt, { t: h.klip.t });
  u.esNo = h.esNo;
  u.cift = h.cift;
  u.pin = { ...h.pin };
  applySnap(g, h.xf);
  tabureKoy(g, h.tabure);
  koy(g, Motor.kopya(h.P));
}
function islem(gs, fn, yeni) {
  const a = gs.map(durumAl);
  fn();
  const b = gs.map(durumAl);
  history.push({
    type: 'is',
    geri() {
      gs.forEach((g, i) => durumKoy(g, a[i]));
      if (yeni) {
        if (selected === yeni) select(null);
        art.remove(yeni);
      }
    },
    ileri() {
      if (yeni) art.add(yeni);
      gs.forEach((g, i) => durumKoy(g, b[i]));
    },
  });
  degisti();
}
let aktif = null;
const secili = () => (aktif && aktif.parent === art ? aktif : (aktif = hepsi()[0] || null));
function ekle(o = {}) {
  const g = yap(o);
  art.add(g);
  if (!o.sessiz) {
    const L = hepsi().filter(x => x !== g);
    if (L.length) {
      const s = secili() || L[0];
      g.position.copy(s.position).add(new THREE.Vector3(2.4, 0, 0).applyQuaternion(controls.gQ).setY(0));
    }
    history.push({ type: 'add', obj: g });
    select(g);
    degisti();
  }
  return g;
}
function esBul(g) {
  const u = g.userData,
    L = hepsi().filter(x => x !== g);
  let p = (u.cift && L.find(x => x.userData.cift === u.cift)) || L[0],
    yeni = null;
  if (!p) {
    const cam = g.userData.params.metalness > 0.5;
    p = yeni = yap({ params: cam ? PRESETS.Liquid : PRESETS.Chrome, olcek: g.scale.x });
    art.add(p);
  }
  return [p, yeni];
}
