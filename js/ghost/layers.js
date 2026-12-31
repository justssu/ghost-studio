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
  AYDIN_N = [
    [0.3, 0.95],
    [0.5, 0.97],
    [0.8, 0.95],
    [0.88, 0.7],
    [0.9, 0.45],
    [0.3, 0.7],
  ],
  apx = new Uint8Array(AYDIN_N.length * 4),
  aydinB = gl.createBuffer();
gl.bindBuffer(gl.PIXEL_PACK_BUFFER, aydinB);
gl.bufferData(gl.PIXEL_PACK_BUFFER, apx.length, gl.STREAM_READ);
gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
let aydin = 0,
  aydinF = null,
  aydinT = 0,
  aydinIm = '',
  aydinKal = 0;
function aydinBak(t) {
  // every read waits for the graphics card and freezes the picture for a moment,
  // so it only happens after the background or the view has changed and come to rest
  const im = [temaAdi(), media?.src.src, media?.wrap, sky.visible, $('bgTop').value, $('bgBot').value, $('s_exp').value]
    .concat(controls.q.toArray().map(x => x.toFixed(1)))
    .join('|');
  if (im !== aydinIm) {
    aydinIm = im;
    aydinT = t;
    aydinKal = 2; // once soon, once more when a picture or theme has settled
  }
  if (aydinF) {
    const d = gl.clientWaitSync(aydinF, 0, 0);
    if (d !== gl.TIMEOUT_EXPIRED) {
      gl.deleteSync(aydinF);
      aydinF = null;
      if (d !== gl.WAIT_FAILED) {
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, aydinB);
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, apx);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        let s = 0;
        for (let i = 0; i < apx.length; i += 4)
          s += (apx[i] * 0.3 + apx[i + 1] * 0.59 + apx[i + 2] * 0.11) / 255;
        aydin = sinirla((s / AYDIN_N.length - 0.22) / 0.4, 0, 1);
      }
    }
  } else if (aydinKal && t - aydinT > 0.4) {
    aydinT = t;
    aydinKal--;
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    renderer.setRenderTarget(null);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, aydinB);
    AYDIN_N.forEach(([x, y], i) =>
      gl.readPixels((x * w) | 0, (y * h) | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, i * 4),
    );
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    aydinF = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }
  const u = glassShared.uAydin;
  u.value += (aydin - u.value) * 0.12;
}
// full resolution; only a device that cannot keep up gets less while things move, and full again at rest
let kareS = 1 / 60,
  bosS = 1 / 60, // frame time with nothing to draw: battery savers and slow screens cap it, that is not our load
  oranT = 0,
  yuk = '',
  oncekiHar = false;
const akiyor = p => p.hiz > 0 && (p.akis > 0 || p.doku.startsWith('water')); // flowing looks never rest
const canli = () =>
  !!(
    tut?.basla ||
    controls.mode ||
    tc.dragging ||
    controls.autoRotate ||
    Math.abs(controls.d - controls.gD) > 0.002 ||
    controls.target.distanceTo(controls.gT) > 0.001 ||
    controls.q.angleTo(controls.gQ) > 0.0005 ||
    Math.abs(hedef.x - gorus.x) + Math.abs(hedef.y - gorus.y) > 0 ||
    aydinKal ||
    aydinF ||
    Math.abs(aydin - glassShared.uAydin.value) > 0.004 ||
    hepsi().some(g => {
      const u = g.userData;
      return u.gecis || u.klip?.oyna || akiyor(u.params) || u.params.damla;
    })
  );
function akis(dt, t) {
  const y = temaAdi() + hepsi().map(g => g.userData.params.name);
  if (y !== yuk) {
    // another look or background costs a different amount: measure again
    yuk = y;
    kareS = 1 / 60;
    oranT = t + 1;
    if (hizOran !== DPR) {
      hizOran = DPR;
      hizBoy();
    }
  }
  if (!hareketli && !oncekiHar && dt > 0) bosS += (Math.min(dt, 0.05) - bosS) * 0.08;
  if (!hareketli || !oncekiHar) {
    oncekiHar = hareketli;
    oranT = Math.max(oranT, t);
    kareS = 1 / 60;
    return;
  }
  if (dt > 0) kareS += (Math.min(dt, 0.05) - kareS) * 0.08; // one slow frame alone changes nothing
  const taban = Math.min(DPR, 1.25);
  if (t - oranT > 0.8 && kareS > Math.max(1 / 48, bosS * 1.25) && hizOran > taban) {
    hizOran = Math.max(taban, hizOran * Math.max(0.7, Math.sqrt(Math.max(1 / 60, bosS) / kareS)));
    hizBoy();
    kareS = 1 / 60;
    oranT = t;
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
