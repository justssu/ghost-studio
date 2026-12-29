// Unpacks the motion clips; gives the pose at any moment of a clip (smooth in-betweens)
(function (root) {
  'use strict';
  let hazir = null;
  async function coz() {
    if (hazir) return hazir;
    const M = root.Motor,
      m = root.HAREKET_META,
      s = atob(root.HAREKET_B64),
      b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    const u = new Uint8Array(
        await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
      ),
      T = u.length / 2,
      ne = m.ek.length,
      ch = 3 + ne * 4 + 10,
      ek = m.ek.map(M.ix);
    let o = 0;
    const k = m.list.map(c => {
      const a = new Int16Array(c.n * ch);
      for (let q = 0; q < ch; q++) {
        let p = 0,
          p2 = 0;
        for (let i = 0; i < c.n; i++, o++) {
          const v = (((((u[o] | (u[T + o] << 8)) << 16) >> 16) + (i > 1 ? 2 * p - p2 : p)) << 16) >> 16;
          a[i * ch + q] = v;
          p2 = p;
          p = v;
        }
      }
      return { ...c, a, sure: c.n / m.fps };
    });
    return (hazir = { list: k, fps: m.fps, ch, ek, ne, bul: id => k.find(c => c.id === id) });
  }
  // t in seconds; in a loop the last frame connects to the first
  function poz(c, t, P) {
    const M = root.Motor,
      H = hazir,
      n = c.n,
      f = Math.max(0, c.dongu ? (((t * H.fps) % n) + n) % n : Math.min(n - 1, t * H.fps)),
      i = Math.min(n - 1, Math.floor(f)),
      j = c.dongu ? (i + 1) % n : Math.min(n - 1, i + 1),
      w = f - i,
      a = c.a,
      A = i * H.ch,
      B = j * H.ch;
    P = P || M.yeni();
    for (let k = 0; k < 3; k++) P.p[k] = (a[A + k] + (a[B + k] - a[A + k]) * w) / 4000;
    for (let e = 0; e < H.ne; e++) {
      const x = A + 3 + e * 4,
        y = B + 3 + e * 4;
      let d = 0;
      for (let k = 0; k < 4; k++) d += a[x + k] * a[y + k];
      const s = d < 0 ? -1 : 1,
        q = P.q[H.ek[e]];
      let l = 0;
      for (let k = 0; k < 4; k++) {
        q[k] = a[x + k] + (a[y + k] * s - a[x + k]) * w;
        l += q[k] * q[k];
      }
      l = 1 / Math.sqrt(l);
      for (let k = 0; k < 4; k++) q[k] *= l;
    }
    const ko = A + 3 + H.ne * 4;
    ['L', 'R'].forEach((S, h) => {
      const v = [];
      for (let k = 0; k < 5; k++)
        v.push((a[ko + h * 5 + k] + (a[B + 3 + H.ne * 4 + h * 5 + k] - a[ko + h * 5 + k]) * w) / 100);
      P['kiv' + S] = v;
      M.kivrim(P, S, v);
    });
    M.pat(P);
    return P;
  }
  root.HAREKET = { coz, poz };
})(window);
