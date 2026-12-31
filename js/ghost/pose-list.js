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
  kR = new THREE.WebGLRenderTarget(kW, kH, { samples: 4 });
for (const k of [kA, kB]) k.mesh.geometry = iskeletGeo.userData.hafif[1] || iskeletGeo;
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
  renderer.setRenderTarget(null);
  renderer.setClearColor(ec, er);
  renderer.toneMapping = tm;
  return resimAl(kR, true);
}
const kDepo = new Map(),
  kSira = [];
let onizle = null;
// a card's picture: a ready file if there is one (tools/previews.cjs makes them), otherwise it is drawn here
const kResim = (id, ad) => {
  const d = id[0] === 'b' ? '' : resimYolu('poses', ad);
  return d
    ? `<img data-k="${esc(id)}" src="${d}" width="${kW}" height="${kH}" alt="" loading="lazy" decoding="async">`
    : `<i data-k="${esc(id)}"></i>`;
};
const kIste = () => {
  kSira.length = 0;
  document.querySelectorAll('.kart i[data-k]').forEach(i => kSira.push(i));
};
let kCizer = false; // one picture at a time
function kIsle() {
  if (onizle && kareNo % 3 === 0) onizle.t += 0.1;
  if (kCizer) return;
  const bitti = () => (kCizer = false);
  if (onizle?.el.isConnected) {
    const o = onizle,
      c = o.c,
      P = HAREKET.poz(c, o.t % c.sure),
      P2 = c.es ? HAREKET.poz(hareketler.bul(c.id + '#2'), o.t % c.sure) : null;
    kCizer = true;
    kucuk(P, P2)
      .then(u => {
        const eski = o.url;
        if (o === onizle) o.el.src = o.url = u;
        if (eski?.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(eski), 200);
      })
      .catch(() => {})
      .finally(bitti);
    return;
  }
  const el = kSira.shift();
  if (!el) return;
  if (!el.isConnected) return kIsle();
  const id = el.dataset.k,
    koy = u => {
      kDepo.set(id, u);
      const im = new Image();
      im.alt = '';
      im.decoding = 'async';
      im.src = u;
      im.dataset.k = id;
      el.replaceWith(im);
    };
  if (kDepo.has(id)) {
    koy(kDepo.get(id));
    return kIsle();
  }
  kCizer = true;
  const [P, P2] = uret(id);
  kucuk(P, P2).then(koy).catch(() => {}).finally(bitti);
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
