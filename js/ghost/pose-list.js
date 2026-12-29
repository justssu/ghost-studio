// Pose cards and thumbnails
'use strict';

// ---------- thumbnails: every pose is rendered with the real skeleton ----------
const kS = new THREE.Scene(),
  kC = new THREE.PerspectiveCamera(24, 0.75, 0.1, 30),
  kM = new THREE.MeshStandardMaterial({ color: 0xf1ecff, roughness: 0.5 }),
  kM2 = new THREE.MeshStandardMaterial({ color: 0x9db4ff, roughness: 0.5 }),
  kA = MESH3.hayalet(THREE, iskeletGeo, kM),
  kB = MESH3.hayalet(THREE, iskeletGeo, kM2);
kS.add(kA.mesh, kB.mesh, new THREE.HemisphereLight(0xffffff, 0x4a4466, 1.4));
{
  const l = new THREE.DirectionalLight(0xffffff, 3);
  l.position.set(-2, 3, 4);
  kS.add(l);
}
const kW = 264,
  kH = 352,
  kR = new THREE.WebGLRenderTarget(kW, kH, { samples: 4 }),
  kPx = new Uint8Array(kW * kH * 4),
  kCv = document.createElement('canvas'),
  kX = ((kCv.width = kW), (kCv.height = kH), kCv.getContext('2d')),
  GAM = Uint8ClampedArray.from({ length: 256 }, (_, i) => 255 * (i / 255) ** (1 / 2.2));
function kucuk(P, P2, yaw = 0.55) {
  const W = kA.uygula(P);
  kB.mesh.visible = !!P2;
  const L = [...W.p];
  if (P2) L.push(...kB.uygula(P2).p);
  const r = V.norm([Math.cos(yaw), 0, -Math.sin(yaw)]);
  let a = 9,
    b = -9,
    c = 9,
    d = -9;
  for (const p of L) {
    const x = V.dot(p, r);
    a = Math.min(a, x);
    b = Math.max(b, x);
    c = Math.min(c, p[1]);
    d = Math.max(d, p[1]);
  }
  const h = Math.max(d - c + 0.28, (b - a + 0.24) / 0.75, 0.9),
    uz = h / 2 / Math.tan(12 * RAD) + 0.2,
    m = V.mul(r, (a + b) / 2),
    z = [Math.sin(yaw), 0, Math.cos(yaw)],
    or = L.reduce((s, p) => s + V.dot(p, z), 0) / L.length,
    o = V.add(V.add(m, V.mul(z, or)), [0, (c + d) / 2 + 0.03, 0]);
  kC.position.set(o[0] + z[0] * uz, o[1] + uz * 0.1, o[2] + z[2] * uz);
  kC.lookAt(...o);
  const er = renderer.getClearAlpha(),
    ec = renderer.getClearColor(new THREE.Color()),
    tm = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0, 0);
  renderer.setRenderTarget(kR);
  renderer.clear();
  renderer.render(kS, kC);
  renderer.readRenderTargetPixels(kR, 0, 0, kW, kH, kPx);
  renderer.setRenderTarget(null);
  renderer.setClearColor(ec, er);
  renderer.toneMapping = tm;
  const im = kX.createImageData(kW, kH);
  for (let y = 0; y < kH; y++)
    for (let x = 0; x < kW; x++) {
      const i = (y * kW + x) * 4,
        j = ((kH - 1 - y) * kW + x) * 4;
      im.data[i] = GAM[kPx[j]];
      im.data[i + 1] = GAM[kPx[j + 1]];
      im.data[i + 2] = GAM[kPx[j + 2]];
      im.data[i + 3] = kPx[j + 3];
    }
  kX.putImageData(im, 0, 0);
  return kCv.toDataURL('image/webp', 0.85);
}
const kDepo = new Map(),
  kSira = [];
let onizle = null;
const kIste = () => {
  kSira.length = 0;
  document.querySelectorAll('.kart i[data-k]').forEach(i => kSira.push(i));
};
function kIsle() {
  if (onizle && kareNo % 3 === 0 && onizle.el.isConnected) {
    onizle.t += 0.1;
    const c = onizle.c,
      P = HAREKET.poz(c, onizle.t % c.sure),
      P2 = c.es ? HAREKET.poz(hareketler.bul(c.id + '#2'), onizle.t % c.sure) : null;
    onizle.el.src = kucuk(P, P2);
    return;
  }
  for (let n = 0; n < 2 && kSira.length; n++) {
    const el = kSira.shift();
    if (!el.isConnected) {
      n--;
      continue;
    }
    const id = el.dataset.k;
    let u = kDepo.get(id);
    if (!u) {
      const [P, P2] = uret(id);
      u = kucuk(P, P2);
      kDepo.set(id, u);
    }
    const im = new Image();
    im.alt = '';
    im.src = u;
    im.dataset.k = id;
    el.replaceWith(im);
  }
}

// ---------- pose list ----------
let benim = [];
try {
  benim = JSON.parse(localStorage.getItem('ghost-poses') || '[]');
} catch {
  /* empty */
}
const yaz = P => ({
    p: P.p.map(x => +x.toFixed(4)),
    q: P.q.map(q => q.map(x => +x.toFixed(4))),
    kivL: P.kivL,
    kivR: P.kivR,
  }),
  oku = o => ({ p: [...o.p], q: o.q.map(q => V.qn(q)), kivL: o.kivL, kivR: o.kivR });
const POZ = [
  ...Poz.L.map((p, i) => ({ id: 'p' + i, ad: p.ad, g: p.g })),
  ...Poz.L2.map((p, i) => ({ id: 'i' + i, ad: p.ad, g: 'Duo' })),
  ...KARE.map((k, i) => ({ id: 'k' + i, ad: k[2], g: 'From motion' })),
];
const pozlar = () => [...benim.map((b, i) => ({ id: 'b' + b.z, ad: b.ad, g: 'Mine', i })), ...POZ];
function uret(id) {
  // pose from id: [P, P2, stool]
  const n = +id.slice(1);
  if (id[0] === 'p') {
    const p = Poz.L[n],
      P = Poz.kur(p.o);
    return [P, null, p.g === 'Sitting' && p.o.y >= 0.5];
  }
  if (id[0] === 'i') return Poz.kurIkili(Poz.L2[n].o);
  if (id[0] === 'k') {
    const k = KARE[n],
      c = hareketler.bul(k[0]);
    return [HAREKET.poz(c, c.sure * k[1]), null, !!c.t];
  }
  if (id[0] === 'b') {
    const b = benim.find(b => b.z === n);
    return [oku(b.P), b.P2 && oku(b.P2), b.tab];
  }
  const c = hareketler.bul(id.slice(2));
  return [HAREKET.poz(c, c.sure * 0.4), c.es ? HAREKET.poz(hareketler.bul(c.id + '#2'), c.sure * 0.4) : null];
}
