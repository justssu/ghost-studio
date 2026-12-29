// Bone picking by ray
'use strict';

// ---------- bone picking: the ray is tested in each bone's own rest space ----------
const konumlar = iskeletGeo.attributes.position.array,
  kemikNo = iskeletGeo.attributes.kemik.array,
  ucgenler = iskeletGeo.index.array,
  ucgenSayisi = ucgenler.length / 3;
const bas0 = new Uint32Array(KEMIKLER.length + 1),
  sira = new Uint32Array(ucgenSayisi),
  kutu = KEMIKLER.map(() => [9, 9, 9, -9, -9, -9]);
for (let t = 0; t < ucgenSayisi; t++) bas0[kemikNo[ucgenler[t * 3]] + 1]++;
for (let i = 0; i < KEMIKLER.length; i++) bas0[i + 1] += bas0[i];
{
  const o = bas0.slice();
  for (let t = 0; t < ucgenSayisi; t++) sira[o[kemikNo[ucgenler[t * 3]]]++] = t;
  for (let i = 0; i < kemikNo.length; i++) {
    const b = kutu[kemikNo[i]];
    for (let a = 0; a < 3; a++) {
      const v = konumlar[i * 3 + a];
      if (v < b[a]) b[a] = v;
      if (v > b[a + 3]) b[a + 3] = v;
    }
  }
}
const orta = kutu.map(b => [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2]);
function isin(W, o, d) {
  let best = 1e9,
    out = null;
  const aday = [];
  for (let i = 0; i < KEMIKLER.length; i++) {
    const j = kemikEklem[i],
      q = V.qc(W.Q[j]),
      a = V.add(V.qr(q, V.sub(o, W.p[j])), Motor.M.rest[j]),
      b = V.qr(q, d),
      c = kutu[i];
    let t0 = 0,
      t1 = 1e9;
    for (let k = 0; k < 3; k++) {
      const iv = 1 / (b[k] || 1e-12);
      let x = (c[k] - 0.002 - a[k]) * iv,
        y = (c[k + 3] + 0.002 - a[k]) * iv;
      if (x > y) [x, y] = [y, x];
      if (x > t0) t0 = x;
      if (y < t1) t1 = y;
    }
    if (t0 <= t1) aday.push([t0, i, a, b]);
  }
  aday.sort((x, y) => x[0] - y[0]);
  for (const [t0, i, a, b] of aday) {
    if (t0 > best) break;
    for (let s = bas0[i]; s < bas0[i + 1]; s++) {
      const t = sira[s] * 3,
        A = ucgenler[t] * 3,
        B = ucgenler[t + 1] * 3,
        C = ucgenler[t + 2] * 3,
        ax = konumlar[A],
        ay = konumlar[A + 1],
        az = konumlar[A + 2],
        ex = konumlar[B] - ax,
        ey = konumlar[B + 1] - ay,
        ez = konumlar[B + 2] - az,
        fx = konumlar[C] - ax,
        fy = konumlar[C + 1] - ay,
        fz = konumlar[C + 2] - az;
      const px = b[1] * fz - b[2] * fy,
        py = b[2] * fx - b[0] * fz,
        pz = b[0] * fy - b[1] * fx,
        det = ex * px + ey * py + ez * pz;
      if (det > -1e-14 && det < 1e-14) continue;
      const iv = 1 / det,
        tx = a[0] - ax,
        ty = a[1] - ay,
        tz = a[2] - az,
        u = (tx * px + ty * py + tz * pz) * iv;
      if (u < 0 || u > 1) continue;
      const qx = ty * ez - tz * ey,
        qy = tz * ex - tx * ez,
        qz = tx * ey - ty * ex,
        v = (b[0] * qx + b[1] * qy + b[2] * qz) * iv;
      if (v < 0 || u + v > 1) continue;
      const w = (fx * qx + fy * qy + fz * qz) * iv;
      if (w > 1e-6 && w < best) {
        best = w;
        out = { t: w, kemik: i, n: [ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx] };
      }
    }
  }
  if (out) {
    out.p = V.mad(o, d, best);
    out.n = V.norm(V.qr(W.Q[kemikEklem[out.kemik]], out.n));
  }
  return out;
}
