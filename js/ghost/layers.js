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
const aynaBeyaz = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
aynaBeyaz.needsUpdate = true;
const yG = new THREE.Group();
envScene.add(yG);
const medKure = new THREE.Mesh(
  new THREE.SphereGeometry(50, 48, 24),
  new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: envTx }),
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
const yHavuz = []; // meshes are reused, so their shaders stay ready
let yC = new THREE.Vector3(); // the point the reflections are seen from
function yansit() {
  yG.clear();
  yC = yMerkez();
  const T = new THREE.Matrix4().makeTranslation(-yC.x, -yC.y, -yC.z);
  for (const g of art.children) {
    const u = g.userData,
      m = g.children[0];
    if (!u.art || !m || u.kind === 'hayalet' || !g.visible) continue;
    g.updateMatrixWorld(true);
    const n = yG.children.length,
      y = (yHavuz[n] ??= new THREE.Mesh(
        m.geometry,
        new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: aynaBeyaz, alphaTest: 0.35 }),
      ));
    y.geometry = m.geometry;
    y.material.map = m.material.map || aynaBeyaz;
    y.material.color.set(u.params ? u.params.color : 0xffffff).multiplyScalar(1 + 3 * (u.params?.glow || 0));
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
  const r = pmrem.fromScene(envScene, 0, 0.1, 100);
  L.forEach(([o, v]) => {
    o.visible = v;
  });
  medKure.visible = false;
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
  apx = new Uint8Array(AYDIN_N.length * 4);
let aydinB;
function aydinBuf() {
  aydinB = gl.createBuffer();
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, aydinB);
  gl.bufferData(gl.PIXEL_PACK_BUFFER, apx.length, gl.STREAM_READ);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
}
aydinBuf();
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
  }
  const u = glassShared.uAydin;
  u.value += (aydin - u.value) * 0.12;
}
// reads the edges of the picture that was drawn just now
function aydinOku(t) {
  if (aydinF || !aydinKal || t - aydinT <= 0.4) return;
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
// flowing looks and turning lights never rest
const akiyor = p => (p.donus > 0 && isikHiz > 0) || (p.hiz > 0 && (p.akis > 0 || AKAN.has(p.doku)));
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
