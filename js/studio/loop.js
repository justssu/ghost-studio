// Resizing and the frame loop
'use strict';

// ---------- loop ----------
function resize(W, H, oran = DPR) {
  // also called with another size during export
  const disa = typeof W === 'number';
  if (!disa) {
    if (hayalet?.mesgul()) return;
    W = innerWidth;
    H = innerHeight;
  }
  camera.aspect = W / H;
  caPass.uniforms.oranti.value = W / H;
  if (hayalet?.mesgul()) {
    camera.clearViewOffset();
    caPass.uniforms.orta.value.set(0.5, 0.5);
    camera.updateProjectionMatrix();
  } else gorusUygula();
  fitMedia();
  // phones: 2 samples are enough on very dense screens and halve the memory
  const ornek = DOKUNMATIK && W * H * oran * oran > 3e6 ? 2 : 4;
  composer.renderTarget1.samples = composer.renderTarget2.samples = ornek;
  renderer.setPixelRatio(oran);
  composer.setPixelRatio(oran);
  renderer.setSize(W, H, !disa);
  composer.setSize(W, H);
  floor.getRenderTarget().setSize(W * Math.min(oran, 2), H * Math.min(oran, 2));
}

const glowLights = [];
for (let i = 0; i < 6; i++) {
  const L = new THREE.PointLight(0xffffff, 0, 7, 2);
  L.userData.obj = null;
  scene.add(L);
  glowLights.push(L);
}
const gecici = new THREE.Vector3();
function updateGlowLights() {
  const list = [];
  for (const g of art.children) {
    const gl = g.userData.params?.glow || 0;
    if (g.userData.art && gl > 0.01) list.push([gl * g.scale.x, g]);
  }
  list.sort((a, b) => b[0] - a[0] || a[1].id - b[1].id);
  const want = list.slice(0, glowLights.length).map(e => e[1]);
  // keep each light on the object it follows, so it never jumps between objects
  const free = [];
  glowLights.forEach(L => {
    if (!want.includes(L.userData.obj)) {
      L.userData.obj = null;
      free.push(L);
    }
  });
  want.forEach(g => {
    if (!glowLights.some(L => L.userData.obj === g)) {
      const L = free.shift();
      if (L) {
        L.userData.obj = g;
        L.intensity = 0;
      }
    }
  });
  for (const L of glowLights) {
    const g = L.userData.obj;
    const target = g ? g.userData.params.glow * 14 * Math.min(1.6, Math.max(0.5, g.scale.x)) : 0;
    L.intensity += (target - L.intensity) * 0.08;
    if (g) {
      g.children[0].getWorldPosition(gecici);
      L.position.copy(gecici);
      L.color.set(g.userData.params.color);
    }
  }
}
let first = true;
const ENV_ARA = 0.12; // moving backgrounds: reflections follow in small steps, large ones show as a jump
function kare(t, disa) {
  // one frame; during export the time comes from outside
  skyMat.uniforms.uTime.value = t;
  if (curTheme && curTheme.animEnv && !panoTex && t - envT > ENV_ARA) {
    envT = t;
    regenEnv();
  }
  if (video && media && (disa || !video.paused) && t - videoT > 0.4) {
    videoT = t;
    mediaEnv();
  }
  sky.position.copy(camera.position);
  dome.position.copy(camera.position);
  rebuildLiveStroke();
  const dt = t - (renderer._lastT ?? t);
  renderer._lastT = t;
  if (state.physics) physicsStep(dt);
  for (const g of art.children) {
    const m = g.children[0],
      u = g.userData;
    if (!m || !u.art) continue;
    const age = t - u.born;
    const pop = age < 0.6 ? 1 + Math.sin((age / 0.6) * Math.PI) * 0.18 * (1 - age / 0.6) : 1;
    m.scale.setScalar(age < 0 ? 1 : Math.min(1, age / 0.25) * pop || 0.001);
    if (state.float && !u.still && g !== selected && !bodies.has(g) && g !== drag?.obj) {
      m.position.y = Math.sin(t * 0.8 + u.phase) * 0.12;
      m.rotation.y += u.spin * 0.01;
    }
  }
  if (ambient.visible) updateJellies(t);
  if (floaters.visible) updateFloaters(t);
  hayalet?.guncelle(disa ? Math.max(0, dt) : Math.min(dt, 0.1), t, disa);
  updateGlowLights();
  if (!disa) {
    gorusAdim();
    controls.update();
    drawAxes();
  }
  if (uiOff) tc.getHelper().visible = false;
  composer.render();
  if (disa) return;
  if (!first && thumbQ.length) nextThumb();
  if (first) first = false;
}
renderer.setAnimationLoop(() => {
  if (!hayalet?.mesgul()) kare(clock.getElapsedTime());
});
const temaAdi = () => Object.keys(THEMES).find(k => THEMES[k] === curTheme);
