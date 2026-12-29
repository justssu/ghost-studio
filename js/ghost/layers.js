// Image layers and chrome reflections
'use strict';

// ---------- image layers; drawings and images reflected in chrome ----------
function resimMesh(img) {
  const tx = new THREE.Texture(img);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 8;
  tx.needsUpdate = true;
  const a = img.naturalWidth / img.naturalHeight,
    s = Math.sqrt(12);
  return new THREE.Mesh(
    new THREE.PlaneGeometry(s * Math.sqrt(a), s / Math.sqrt(a)),
    new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide, alphaTest: 0.35, fog: false }),
  );
}
const resimOku = blob =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = URL.createObjectURL(blob);
  });
function resimNesne(img, blob, ad) {
  const m = resimMesh(img),
    g = wrap(m, 'resim', { color: '#ffffff', glow: 0 });
  Object.assign(g.userData, { params: null, still: true, sabit: true, born: -10, spin: 0, blob, ad });
  return g;
}
async function resimKat(f) {
  try {
    const g = resimNesne(await resimOku(f), f, f.name.replace(/\.\w+$/, ''));
    art.add(g);
    katman(g, -1, true);
    history.push({ type: 'add', obj: g });
    setTool('select');
    select(g);
    git2('evren');
    degisti();
  } catch {
    toast('Could not open this image.');
  }
}
const git2 = s => {
  sekme = s;
  ciz();
};
function katman(g, yon, sessiz) {
  // yon 1: in front of the ghost, -1: behind
  const s = secili(),
    bas = snap(g),
    b = camera.getWorldDirection(new THREE.Vector3()),
    m = s ? V3(s.userData.W.p[Motor.ix('chest')]).applyMatrix4(s.matrixWorld) : controls.target.clone(),
    uz = yon > 0 ? -2.4 : 2.8;
  if (g.userData.kind === 'resim') {
    g.position.copy(m).addScaledVector(b, uz);
    g.quaternion.copy(camera.quaternion);
    const k = yon > 0 ? 0.45 : 1.5;
    g.scale.setScalar(k);
    if (yon > 0) g.position.add(new THREE.Vector3(1.4, -0.8, 0).applyQuaternion(camera.quaternion));
  } else {
    const d = g.position.clone().sub(m).dot(b),
      y = g.position.clone().addScaledVector(b, uz - d),
      k = y.distanceTo(camera.position) / g.position.distanceTo(camera.position);
    g.position.sub(camera.position).multiplyScalar(k).add(camera.position);
    g.scale.multiplyScalar(k);
  } // position and size on screen stay the same
  if (!sessiz) {
    recordXf(g, bas);
    degisti();
  }
}
const yG = new THREE.Group();
envScene.add(yG);
const medKure = new THREE.Mesh(
  new THREE.SphereGeometry(50, 48, 24),
  new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
);
medKure.scale.z = -1;
medKure.visible = false;
envScene.add(medKure);
const yMerkez = () => {
  const s = secili();
  return s
    ? V3(s.userData.W.p[Motor.ix('spine1')]).applyMatrix4(s.matrixWorld)
    : new THREE.Vector3(0, 2.6, 0);
};
function yansit() {
  for (const m of yG.children) m.material.dispose();
  yG.clear();
  const c = yMerkez(),
    T = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z);
  for (const g of art.children) {
    const u = g.userData,
      m = g.children[0];
    if (!u.art || !m || u.kind === 'hayalet' || !g.visible) continue;
    g.updateMatrixWorld(true);
    const y = new THREE.Mesh(
      m.geometry,
      new THREE.MeshBasicMaterial({
        side: THREE.DoubleSide,
        map: m.material.map || null,
        alphaTest: m.material.map ? 0.35 : 0,
        color: u.params
          ? new THREE.Color(u.params.color).multiplyScalar(1 + 3 * (u.params.glow || 0))
          : 0xffffff,
      }),
    );
    y.matrixAutoUpdate = false;
    y.matrix.multiplyMatrices(T, m.matrixWorld);
    yG.add(y);
  }
}
function medyaCevre(t, pmrem) {
  yansit();
  const L = envScene.children.map(o => [o, o.visible]);
  L.forEach(([o]) => {
    o.visible = o === yG || o === medKure;
  });
  t.mapping = THREE.UVMapping;
  medKure.material.map = t;
  medKure.material.needsUpdate = true;
  const r = pmrem.fromScene(envScene, 0, 0.1, 100);
  L.forEach(([o, v]) => {
    o.visible = v;
  });
  medKure.visible = false;
  medKure.material.map = null;
  return r;
}
// background brightness, sampled at the top and side edges of the screen; sets how dark the outline is
const gl = renderer.getContext(),
  apx = new Uint8Array(4);
let aydin = 0,
  aydinT = 0;
function aydinBak(t) {
  if (t - aydinT > 0.4) {
    aydinT = t;
    let s = 0;
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    renderer.setRenderTarget(null);
    for (const [x, y] of [
      [0.3, 0.95],
      [0.5, 0.97],
      [0.8, 0.95],
      [0.88, 0.7],
      [0.9, 0.45],
      [0.3, 0.7],
    ]) {
      gl.readPixels((x * w) | 0, (y * h) | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, apx);
      s += (apx[0] * 0.3 + apx[1] * 0.59 + apx[2] * 0.11) / 255;
    }
    aydin = sinirla((s / 6 - 0.22) / 0.4, 0, 1);
  }
  const u = glassShared.uAydin;
  u.value += (aydin - u.value) * 0.12;
}
// always full resolution; only a device that cannot keep up gets less while things move, and full again at rest
let oran = DPR,
  hizli = DPR,
  sonDPR = DPR,
  kareS = 1 / 60,
  sonHar = 0,
  oranT = 0;
function akis(dt, t) {
  const c = controls,
    har =
      tut?.basla ||
      c.mode ||
      tc.dragging ||
      c.autoRotate ||
      Math.abs(c.d - c.gD) > 0.02 ||
      c.q.angleTo(c.gQ) > 0.004 ||
      hepsi().some(g => g.userData.gecis || g.userData.klip?.oyna) ||
      (video && !video.paused);
  if (har) sonHar = t;
  if (dt > 0) kareS += (Math.min(dt, 0.1) - kareS) * 0.1;
  if (sonDPR !== DPR) oran = hizli = sonDPR = DPR; // moved to another screen or zoomed
  const taban = Math.min(DPR, 1.5);
  let ist = oran;
  if (t - sonHar > 0.5) ist = DPR;
  else if (har) {
    if (oran > hizli) {
      ist = hizli;
      kareS = 1 / 60;
    } else if (t - oranT > 1 && kareS > 1 / 27 && hizli > taban) {
      hizli = Math.max(taban, hizli * 0.85);
      ist = hizli;
      kareS = 1 / 60;
    }
  }
  if (ist !== oran) {
    oran = ist;
    oranT = t;
    resize(innerWidth, innerHeight, oran);
  }
}
let yImza = '',
  yT = 0;
function yansiBak(t) {
  if (t - yT < 0.5 || tut || tc.dragging) return;
  yT = t;
  const c = yMerkez(),
    s = art.children
      .filter(g => g.userData.art && g.userData.kind !== 'hayalet')
      .map(g => {
        const m = g.children[0];
        return (
          g.id +
          '|' +
          m.geometry.id +
          '|' +
          [...g.position, ...g.quaternion, ...g.scale].map(x => x.toFixed(2)) +
          (g.userData.params?.color || '') +
          (g.userData.params?.glow || '')
        );
      })
      .join(';');
  const im = s && s + [c.x, c.y, c.z].map(x => Math.round(x));
  if (im === yImza) return;
  yImza = im;
  media ? mediaEnv() : regenEnv();
}
