// Applying poses and motions
'use strict';

// ---------- applying poses and motions ----------
const kaydir = (P, d) => {
  P = Motor.kopya(P);
  P.p = [P.p[0] + d[0], P.p[1], P.p[2] + d[1]];
  return P;
};
const cozul = g => {
  const u = g.userData;
  if (u.klip)
    for (const x of hepsi())
      if (x.userData.klip === u.klip && x !== g) {
        x.userData.klip = null;
      }
  u.klip = null;
};
function pozVer(g, P, P2, { tabure = null, sure = 0.5 } = {}) {
  let yeni = null,
    p = null;
  if (P2) [p, yeni] = esBul(g);
  const gs = p ? [g, p] : [g];
  islem(
    gs,
    () => {
      const u = g.userData,
        o = u.klip?.orta && (P2 || !u.esNo) ? u.klip.orta : [u.P.p[0], u.P.p[2]],
        d = [o[0] - P.p[0], o[1] - P.p[2]];
      cozul(g);
      const ver = (x, Q) => {
        const w = x.userData;
        w.klip = null;
        w.esNo = 0;
        w.gecis = { A: Motor.kopya(w.P), B: kaydir(Q, d), t: 0, sure };
      };
      ver(g, P);
      tabureKoy(g, tabure && { ...tabure, x: tabure.x + d[0], z: tabure.z + d[1] });
      if (p) {
        cozul(p);
        p.position.copy(g.position);
        p.quaternion.copy(g.quaternion);
        p.scale.copy(g.scale);
        tabureKoy(p, null);
        ver(p, P2);
        u.cift = p.userData.cift = ++ciftNo;
        if (yeni) {
          p.userData.gecis = null;
          koy(p, kaydir(P2, d));
        }
      } else u.cift = 0;
    },
    yeni,
  );
}
function klipVer(g, id) {
  const c = hareketler.bul(id);
  if (!c) return;
  let yeni = null,
    p = null;
  if (c.es) [p, yeni] = esBul(g);
  const gs = p ? [g, p] : [g];
  islem(
    gs,
    () => {
      const u = g.userData,
        i0 = [0, 0],
        S = c.dongu && !c.es ? [c] : c.es ? [c, hareketler.bul(id + '#2')] : [c];
      for (const s of S)
        for (let i = 0; i < 12; i++) {
          const q = HAREKET.poz(s, (s.sure * i) / 12).p;
          i0[0] += q[0] / 12 / S.length;
          i0[1] += q[2] / 12 / S.length;
        } // the middle of the motion lands where the ghost stands
      const eski = u.klip,
        orta = eski?.orta && (c.es || !u.esNo) ? [...eski.orta] : [u.P.p[0], u.P.p[2]],
        kay = [orta[0] - i0[0], orta[1] - i0[1]];
      cozul(g); // motions picked one after another stay in place
      const kl = { id, t: 0, hiz: eski?.hiz ?? 1, oyna: true, ilerle: eski?.ilerle ?? false, kay, orta };
      u.klip = kl;
      u.esNo = c.es ? 1 : 0;
      u.gecis = { A: Motor.kopya(u.P), t: 0, sure: 0.5 };
      let tb = null;
      if (c.t) {
        let en = null;
        for (let i = 0; i <= 16; i++) {
          const Q = HAREKET.poz(c, (c.sure * i) / 16.01);
          if (!en || Q.p[1] < en.p[1]) en = Q;
        }
        tb = tabureBul(kaydir(en, kay));
      }
      tabureKoy(g, id === '22_03' || c.es ? null : tb);
      if (p) {
        const w = p.userData;
        cozul(p);
        p.position.copy(g.position);
        p.quaternion.copy(g.quaternion);
        p.scale.copy(g.scale);
        w.gecis = yeni ? null : { A: Motor.kopya(w.P), t: 0, sure: 0.5 };
        w.klip = kl;
        w.esNo = 2;
        tabureKoy(p, null);
        u.cift = w.cift = ++ciftNo;
      } else u.cift = 0;
    },
    yeni,
  );
}
function klipPoz(u) {
  const kl = u.klip,
    c = hareketler.bul(kl.id + (u.esNo === 2 ? '#2' : ''));
  let P,
    t = kl.t;
  if (c.dongu) {
    P = HAREKET.poz(c, t);
    if (kl.ilerle) {
      const v = Math.hypot(c.hiz[0], c.hiz[1]);
      if (v > 0.05) {
        const s = ((((v * t + 3) % 7) + 7) % 7) - 3;
        P.p[0] += (c.hiz[0] / v) * s;
        P.p[2] += (c.hiz[1] / v) * s;
      }
    }
  } else {
    const b = Math.min(0.7, c.sure * 0.3),
      D = c.sure - b,
      k = ((t % D) + D) % D;
    P = HAREKET.poz(c, k);
    if (t >= D && k < b) P = Motor.karis(HAREKET.poz(c, D + k), P, yumusat(k / b));
  }
  P.p[0] += kl.kay[0];
  P.p[2] += kl.kay[1];
  return P;
}
function ilerlet(dt) {
  for (const g of hepsi()) {
    const u = g.userData;
    if (!u.klip && !u.gecis) continue;
    if (u.klip && u.klip.f !== kareNo) {
      u.klip.f = kareNo;
      if (u.klip.oyna) u.klip.t += dt * u.klip.hiz;
    }
    if (u.klip && !u.klip.oyna && !u.gecis && u.sonT === u.klip.t && u.sonK === u.klip) continue;
    let P = u.klip ? klipPoz(u) : null;
    u.sonT = u.klip?.t;
    u.sonK = u.klip;
    if (u.gecis) {
      const s = u.gecis;
      s.t += dt;
      const w = Math.min(1, s.t / s.sure);
      P = Motor.karis(s.A, P || s.B, yumusat(w));
      if (w >= 1) {
        if (!u.klip) P = s.B;
        u.gecis = null;
      }
    }
    koy(g, P);
  }
}
