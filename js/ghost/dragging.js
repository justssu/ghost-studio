// Grab a bone and pull
'use strict';

// ---------- grab and pull ----------
const NOKTA = [
  ['el', 'L', 'handL'],
  ['el', 'R', 'handR'],
  ['dirsek', 'L', 'foreL'],
  ['dirsek', 'R', 'foreR'],
  ['omuz', 'L', 'armL'],
  ['omuz', 'R', 'armR'],
  ['diz', 'L', 'shinL'],
  ['diz', 'R', 'shinR'],
  ['ayak', 'L', 'footL'],
  ['ayak', 'R', 'footR'],
  ['kafa', '', 'head', [0, 0.09, 0.02]],
  ['gogus', '', 'chest', [0, 0, 0.1]],
  ['kalca', '', 'pelvis', [0, 0, 0.06]],
];
const NOKTA_AD = {
  el: 'hand',
  dirsek: 'elbow',
  omuz: 'shoulder',
  diz: 'knee',
  ayak: 'foot',
  kafa: 'Head',
  gogus: 'Chest',
  kalca: 'Hips: whole body',
  uc: 'toe tip',
  cene: 'Jaw',
  parmak: '',
};
const yer = (W, n) => {
  const j = Motor.ix(n[2]);
  return n[3] ? V.add(W.p[j], V.qr(W.Q[j], n[3])) : W.p[j];
};
const ekran = (g, p) => toScreen(V3(p).applyMatrix4(g.matrixWorld));
function neresi(u, i, p) {
  // grabbed bone → [k, side, options]
  const ad = EKLEMLER[kemikEklem[i]],
    S = /[LR]$/.test(ad) ? ad.slice(-1) : '',
    b = S ? ad.slice(0, -1) : ad,
    W = u.W,
    oran = (a, c) => {
      const x = W.p[Motor.ix(a)],
        y = W.p[Motor.ix(c)],
        v = V.sub(y, x);
      return V.dot(V.sub(p, x), v) / V.dot(v, v);
    };
  if (/^(th|ix|mi|ri|pi)[1-3T]$/.test(b)) return ['parmak', S, { f: b.slice(0, 2) }];
  if (b === 'hand') return ['el', S];
  if (b === 'fore' || b === 'rad') return [oran('fore' + S, 'hand' + S) > 0.5 ? 'el' : 'dirsek', S];
  if (b === 'arm') return [oran('arm' + S, 'fore' + S) > 0.35 ? 'dirsek' : 'omuz', S];
  if (b === 'clav' || b === 'scap') return ['omuz', S];
  if (b === 'head' || b === 'neck') return ['kafa', ''];
  if (b === 'jaw') return ['cene', ''];
  if (b === 'pelvis') return ['kalca', ''];
  if (b === 'thigh' || b === 'pat') return ['diz', S];
  if (b === 'shin') return [oran('shin' + S, 'foot' + S) > 0.5 ? 'ayak' : 'diz', S];
  if (b === 'foot') return ['ayak', S];
  if (b === 'toes') return ['uc', S];
  return ['gogus', ''];
}
let tut = null,
  uzer = null,
  sonBas = null,
  fare = null,
  fareYeni = false,
  secKemik = -1;
const halka = g => {
  const W = g.userData.W,
    p = W.p[0],
    c = [p[0], (-g.position.y / g.scale.y) * 0, p[2]],
    f = V.qr(W.Q[0], [0, 0, 1]),
    a = Math.atan2(f[0], f[2]),
    r = 0.42,
    L = [];
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * 2 * Math.PI;
    L.push(ekran(g, [c[0] + Math.sin(t) * r, 0, c[2] + Math.cos(t) * r]));
  }
  return { c, a, L, top: ekran(g, [c[0] + Math.sin(a) * r, 0, c[2] + Math.cos(a) * r]) };
};
const onde = (g, p) => V3(p).applyMatrix4(g.matrixWorld).project(camera).z < 1;
// without an exact hit, take the nearest bone around (between fingers, thin bones)
function yakala(x, y, m) {
  const L = hepsi(),
    vur = () =>
      ray
        .intersectObjects(L, false)
        .concat(
          L.length
            ? ray.intersectObjects(
                L.map(g => g.children[0]),
                false,
              )
            : [],
        )
        .filter(h => h.kemik !== undefined)
        .sort((a, b) => a.distance - b.distance)[0],
    h = vur();
  if (h) return h;
  if (
    !L.some(g =>
      g.userData.W.p.some(p => {
        const s = ekran(g, p);
        return Math.hypot(s.x - x, s.y - y) < 50;
      }),
    )
  )
    return null;
  for (const r of [m * 0.55, m * 1.1])
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * Math.PI;
      setRay({ clientX: x + Math.cos(a) * r, clientY: y + Math.sin(a) * r });
      const k = vur();
      if (k) {
        setRay({ clientX: x, clientY: y });
        return k;
      }
    }
  setRay({ clientX: x, clientY: y });
  return null;
}
function bak(x, y, e) {
  // what is under the pointer
  const g = selected?.userData.kind === 'hayalet' ? selected : null,
    m = e.pointerType === 'touch' ? 22 : 12;
  if (g) {
    let en = null;
    for (const n of NOKTA) {
      const p = yer(g.userData.W, n);
      if (!onde(g, p)) continue;
      const s = ekran(g, p),
        d = Math.hypot(s.x - x, s.y - y);
      if (d < m && (!en || d < en.d)) en = { d, g, k: n[0], S: n[1], at: p, n };
    }
    if (en) return en;
    const h = halka(g);
    if (Math.hypot(h.top.x - x, h.top.y - y) < m + 2) return { g, zemin: 'don' };
    const hit = yakala(x, y, m);
    if (hit) return kemikHit(hit);
    for (let i = 0; i < 48; i++) {
      const a = h.L[i],
        b = h.L[(i + 1) % 48],
        vx = b.x - a.x,
        vy = b.y - a.y,
        t = sinirla(((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1), 0, 1);
      if (Math.hypot(a.x + vx * t - x, a.y + vy * t - y) < m - 3) return { g, zemin: 'tasi' };
    }
    return null;
  }
  const hit = yakala(x, y, m);
  return hit ? kemikHit(hit) : null;
}
function kemikHit(h) {
  const g = h.object.userData.root,
    at = dizi(g.worldToLocal(h.point.clone())),
    [k, S, o] = neresi(g.userData, h.kemik, at);
  return { g, k, S, o, at, kemik: h.kemik };
}
function bas(e) {
  setRay(e);
  const h = bak(e.clientX, e.clientY, e),
    z = performance.now();
  const parmak = e.pointerType === 'touch';
  const cift =
    sonBas &&
    z - sonBas.z < (parmak ? 450 : 380) &&
    Math.hypot(e.clientX - sonBas.x, e.clientY - sonBas.y) < (parmak ? 24 : 6);
  sonBas = { z, x: e.clientX, y: e.clientY, bos: !h };
  if (!h) return;
  controls.enabled = false;
  canvas.setPointerCapture(e.pointerId);
  if (selected !== h.g) select(h.g);
  if (h.kemik === undefined && h.n) h.kemik = kemikEklem.indexOf(Motor.ix(h.n[2]));
  if (h.kemik !== undefined) kemikSec(h.kemik, true);
  if (cift && (h.k === 'el' || h.k === 'ayak')) {
    pinle(h.g, h.k + h.S);
    tut = { bos: 1 };
    return;
  }
  tut = { ...h, x: e.clientX, y: e.clientY, bx: e.clientX, by: e.clientY };
  if (h.at) {
    tut.dunya = V3(h.at).applyMatrix4(h.g.matrixWorld);
    setPlane(tut.dunya);
    tut.kay = new THREE.Vector3();
    const p = hitPlane();
    tut.off = p ? tut.dunya.clone().sub(p) : new THREE.Vector3();
  }
}
const zeminNok = g => {
  const r = ray.ray,
    t = (g.position.y - r.origin.y) / r.direction.y;
  return t > 0 && t < 400 ? r.at(t, new THREE.Vector3()) : null;
};
const ciftler = g => {
  const c = g.userData.cift;
  return c ? hepsi().filter(x => x.userData.cift === c) : [g];
};
function oyna(e) {
  fare = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY, e };
  fareYeni = true;
  if (!tut || tut.bos) return;
  setRay(e);
  const g = tut.g,
    u = g.userData;
  if (!tut.basla) {
    if (Math.hypot(e.clientX - tut.x, e.clientY - tut.y) < (e.pointerType === 'touch' ? 7 : 3)) return;
    tut.basla = 1;
    tut.gs = tut.zemin ? ciftler(g) : [g];
    if (!tut.zemin && u.klip) {
      const L = hepsi().filter(x => x.userData.klip === u.klip);
      tut.gs = L;
    }
    tut.once = tut.gs.map(durumAl);
    if (tut.zemin) {
      tut.z0 = zeminNok(g);
      tut.xf = tut.gs.map(snap);
      tut.piv = V3([u.W.p[0][0], 0, u.W.p[0][2]]).applyMatrix4(g.matrixWorld);
    } else {
      cozul(g);
      if (u.gecis) {
        u.gecis = null;
      }
      tut.D = Motor.cekBasla(Motor.kopya(u.P), tut.k, tut.S, tut.at, u.pin, tut.o || {});
    }
  }
  if (tut.zemin) {
    const p = zeminNok(g);
    if (!p || !tut.z0) return;
    if (tut.zemin === 'tasi') {
      const d = p.sub(tut.z0);
      tut.gs.forEach((x, i) => {
        x.position.copy(tut.xf[i].p).add(d);
      });
    } else {
      const a = v => Math.atan2(v.x - tut.piv.x, v.z - tut.piv.z),
        q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a(p) - a(tut.z0));
      tut.gs.forEach((x, i) => {
        x.position.copy(tut.xf[i].p).sub(tut.piv).applyQuaternion(q).add(tut.piv);
        x.quaternion.copy(q).multiply(tut.xf[i].q);
      });
    }
    return;
  }
  if (e.shiftKey) {
    const n = camera.getWorldDirection(new THREE.Vector3()),
      b = (2 * controls.d * Math.tan((camera.fov * Math.PI) / 360)) / (innerHeight * gorus.s);
    tut.kay.addScaledVector(n, -(e.clientY - tut.by) * b);
    tut.off.addScaledVector(n, 0);
    tut.x0 = 1;
  }
  tut.bx = e.clientX;
  tut.by = e.clientY;
  let p;
  if (e.shiftKey) p = tut.sonP || tut.dunya.clone();
  else {
    p = hitPlane();
    if (!p) return;
    p.add(tut.off);
    if (tut.kilit) {
      tut.off.add(tut.kilit.clone().sub(p));
      p.copy(tut.kilit);
      tut.kilit = null;
    }
  }
  if (e.shiftKey) tut.kilit = p.clone();
  tut.sonP = p.clone();
  koy(g, Motor.cek(tut.D, dizi(g.worldToLocal(p.clone().add(tut.kay)))));
}
function birak() {
  controls.enabled = true;
  if (!tut) {
    if (sonBas?.bos && fare && Math.hypot(fare.x - sonBas.x, fare.y - sonBas.y) < 3) {
      select(null);
    }
    return;
  }
  const T = tut;
  tut = null;
  if (T.basla) {
    const b = T.gs.map(durumAl),
      gs = T.gs,
      a = T.once;
    history.push({
      type: 'is',
      geri: () => gs.forEach((g, i) => durumKoy(g, a[i])),
      ileri: () => gs.forEach((g, i) => durumKoy(g, b[i])),
    });
    degisti();
  }
}
function vazgec() {
  if (tut?.basla) tut.gs.forEach((g, i) => durumKoy(g, tut.once[i]));
  tut = null;
  controls.enabled = true;
}
function pinle(g, n) {
  const p = g.userData.pin;
  p[n] = !p[n];
  toast(p[n] ? 'Pinned: it stays in place.' : 'Unpinned.', 1800);
  ciz();
  degisti();
}
