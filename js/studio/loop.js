// Resizing and the frame loop
'use strict';

// ---------- loop ----------
function resize() {
  if (hayalet?.mesgul()) return;
  const W = innerWidth,
    H = innerHeight;
  camera.aspect = caPass.uniforms.oranti.value = W / H;
  gorusUygula();
  fitMedia();
  renderer.setPixelRatio(DPR);
  renderer.setSize(W, H);
  parBoy(tamPar.slice(0, 1), W * DPR, H * DPR);
  bloom.setSize(W * DPR, H * DPR);
  floor.getRenderTarget().setSize(Math.round(W * DPR * 0.75), Math.round(H * DPR * 0.75));
  uyan();
}

// ---------- the scene is only drawn when something on it changes ----------
let uyanik = 0,
  basili = false;
const uyan = (ms = 700) => {
  uyanik = Math.max(uyanik, performance.now() + ms);
};
for (const o of ['pointerdown', 'pointerup', 'pointercancel', 'wheel', 'keydown', 'keyup', 'input', 'change', 'click', 'drop', 'focus'])
  addEventListener(
    o,
    () => {
      if (o === 'pointerdown') basili = true;
      if (o === 'pointerup' || o === 'pointercancel') basili = false;
      uyan();
    },
    { capture: true, passive: true },
  );
document.addEventListener('visibilitychange', () => uyan());
const DURGUN = new Set([4, 5, 6, 13]); // backgrounds that never move
let sahneIz = '',
  sonCizim = 0;
// does anything on screen move
function canlilik(t) {
  if (
    basili ||
    performance.now() < uyanik ||
    hayalet?.canli(t) ||
    state.physics ||
    ambient.visible ||
    floaters.visible ||
    (video && media && !video.paused)
  )
    return true;
  for (const g of art.children) {
    const u = g.userData;
    if (u.art && (t - u.born < 0.8 || (state.float && !u.still && g !== selected && !bodies.has(g)))) return true;
  }
  for (const L of glowLights)
    if (Math.abs(L.intensity - (L.userData.obj ? L.userData.isik || 0 : 0)) > 0.02) return true;
  const iz = [tc.axis, scene.environment?.uuid, scene.background?.uuid, art.children.length].join();
  if (iz !== sahneIz) {
    sahneIz = iz;
    return true;
  }
  const u = skyMat.uniforms;
  return (
    sky.visible &&
    !DURGUN.has(u.uMode.value) &&
    !!(u.uMode.value || u.uClouds.value || u.uStars.value || u.uAurora.value || u.uSeaAmt.value)
  );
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
    L.userData.isik = target;
    L.intensity += (target - L.intensity) * 0.08;
    if (g) {
      g.children[0].getWorldPosition(gecici);
      L.position.copy(gecici);
      L.color.set(g.userData.params.color);
    }
  }
}
let first = true;
const ENV_ARA = 0.06; // moving backgrounds: reflections follow in small steps, large ones show as a jump
function kare(t, disa) {
  // one frame; during export the time comes from outside
  skyMat.uniforms.uTime.value = t;
  if (curTheme && curTheme.animEnv && !panoTex && t - envT > (disa ? 0 : ENV_ARA)) {
    envT = t;
    regenEnv();
  }
  if (video && media && (disa || !video.paused) && t - videoT > (disa ? 0 : 0.1)) {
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
  if (disa) return hayalet?.aynaYenile(t, true); // export draws the frame itself
  const an = performance.now();
  // a still scene is refreshed once a second to be safe
  if (canlilik(t) || an - sonCizim > 1000) {
    detaySec();
    hayalet?.aynaYenile(t);
    cizim(tamPar);
    sonCizim = an;
  }
  if (!first && thumbQ.length) nextThumb();
  if (first) first = false;
}
resize();
// one broken frame must never stop the animation: it is logged and the next frame goes on
let kareHata = 0;
renderer.setAnimationLoop(() => {
  if (hayalet?.mesgul() || renderer.getContext().isContextLost()) return;
  try {
    kare(clock.getElapsedTime());
    kareHata = 0;
  } catch (e) {
    if (kareHata++ < 3) console.error(e);
    renderer.setRenderTarget(null);
  }
});
const temaAdi = () => Object.keys(THEMES).find(k => THEMES[k] === curTheme);
