// Thumbnails and the view gizmo
'use strict';

// ---------- background thumbnails ----------
const thumbQ = Object.keys(THEMES).filter(k => k !== 'Prism void' && k !== 'Custom' && !resimYolu('backgrounds', k));
const thumbRT = new THREE.WebGLRenderTarget(132, 132),
  thumbCam = new THREE.PerspectiveCamera(84, 1, 0.1, 200),
  thumbScene = new THREE.Scene();
thumbCam.rotation.x = 0.12;
thumbScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat));
let thumbIs = false;
function nextThumb() {
  if (thumbIs) return;
  const k = thumbQ.shift(),
    T = THEMES[k],
    t = skyMat.uniforms.uTime.value;
  thumbIs = true;
  applySky(T);
  skyMat.uniforms.uTime.value = 8;
  renderer.setRenderTarget(thumbRT);
  renderer.render(thumbScene, thumbCam);
  renderer.setRenderTarget(null);
  applySky(curTheme);
  skyMat.uniforms.uTime.value = t;
  resimAl(thumbRT)
    .then(u => {
      T.css = `url(${u}) center/cover`;
      document.querySelector(`#bgs [data-bg="${k}"] b`).style.background = T.css;
      if (curTheme === T && !panoTex) $('bgSwatch').style.background = T.css;
    })
    .catch(() => {})
    .finally(() => (thumbIs = false));
}

// ---------- view gizmo ----------
let uiOff = false;
function toggleUI() {
  uiOff = !uiOff;
  document.body.classList.toggle('clean', uiOff);
  document.activeElement?.blur?.();
  tc.enabled = !uiOff;
  if (uiOff) tc.axis = null;
  tc.getHelper().visible = !uiOff && !!tc.object;
}
function frameView() {
  controls.frame(selected ? [selected] : art.children.filter(o => o.userData.art));
}
const axC = $('axes'),
  axG = axC.getContext('2d');
let axBalls = [],
  axDrag = null;
const axQ = new THREE.Quaternion(9, 9, 9, 9);
function drawAxes() {
  const kat = Math.max(2, DPR);
  if (axC.width !== Math.round(104 * kat)) axC.width = axC.height = Math.round(104 * kat);
  else if (axQ.equals(camera.quaternion)) return;
  axQ.copy(camera.quaternion);
  const inv = camera.quaternion.clone().invert();
  axBalls = [
    ['x', 1, 'right'],
    ['x', -1, 'left'],
    ['y', 1, 'top'],
    ['y', -1, 'bottom'],
    ['z', 1, 'front'],
    ['z', -1, 'back'],
  ]
    .map(([a, s, v]) => {
      const p = AXES[a].clone().multiplyScalar(s).applyQuaternion(inv);
      return { a, s, v, x: 52 + p.x * 38, y: 52 - p.y * 38, z: p.z };
    })
    .sort((m, n) => m.z - n.z);
  axG.setTransform(kat, 0, 0, kat, 0, 0);
  axG.clearRect(0, 0, 104, 104);
  for (const b of axBalls) {
    const col = '#' + AXCOL[b.a].toString(16).padStart(6, '0');
    axG.globalAlpha = 0.6 + (0.4 * (b.z + 1)) / 2;
    axG.strokeStyle = axG.fillStyle = col;
    axG.lineWidth = 2.5;
    if (b.s > 0) {
      axG.beginPath();
      axG.moveTo(52, 52);
      axG.lineTo(b.x, b.y);
      axG.stroke();
    }
    axG.beginPath();
    axG.arc(b.x, b.y, b.s > 0 ? 10 : 7.5, 0, 7);
    if (b.s > 0) {
      axG.fill();
      axG.fillStyle = '#111';
      axG.font = '800 12px Manrope,sans-serif';
      axG.textAlign = 'center';
      axG.textBaseline = 'middle';
      axG.fillText(b.a.toUpperCase(), b.x, b.y + 0.5);
    } else {
      axG.fillStyle = '#17181c';
      axG.fill();
      axG.lineWidth = 2;
      axG.stroke();
    }
  }
  axG.globalAlpha = 1;
}
axC.addEventListener('pointerdown', e => {
  axDrag = { x: e.clientX, y: e.clientY, n: 0 };
  controls.grabSign();
  axC.setPointerCapture(e.pointerId);
});
axC.addEventListener('pointermove', e => {
  if (!axDrag) return;
  const dx = e.clientX - axDrag.x,
    dy = e.clientY - axDrag.y;
  axDrag.n += Math.hypot(dx, dy);
  if (axDrag.n > 3) controls.orbit(dx * 1.6, dy * 1.6);
  axDrag.x = e.clientX;
  axDrag.y = e.clientY;
});
axC.addEventListener('pointerup', e => {
  if (axDrag && axDrag.n <= 3) {
    const r = axC.getBoundingClientRect(),
      kat = 104 / r.width,
      x = (e.clientX - r.left) * kat,
      y = (e.clientY - r.top) * kat;
    const b = [...axBalls].reverse().find(b => Math.hypot(b.x - x, b.y - y) < (e.pointerType === 'touch' ? 17 : 12));
    if (b) controls.view(b.v);
  }
  axDrag = null;
});
axC.addEventListener('pointercancel', () => {
  axDrag = null;
});
function setGizmo(m) {
  tc.setMode({ move: 'translate', rotate: 'rotate', scale: 'scale' }[m]);
  document.querySelectorAll('[data-xf]').forEach(b => b.classList.toggle('on', b.dataset.xf === m));
}
document.querySelectorAll('[data-xf]').forEach(b =>
  b.addEventListener('click', () => {
    setGizmo(b.dataset.xf);
    if (state.tool !== 'select') setTool('select');
  }),
);
setGizmo('move');
$('dupBtn').addEventListener('click', duplicate);
$('frameBtn').addEventListener('click', frameView);
$('homeBtn').addEventListener('click', () => controls.home());
function kisayollar(ac) {
  $('keys').hidden = !ac;
  $('keysBtn').setAttribute('aria-expanded', ac);
}
$('keysBtn').addEventListener('click', () => kisayollar($('keys').hidden));
$('keysClose').addEventListener('click', () => kisayollar(false));
canvas.addEventListener('pointerdown', () => kisayollar(false), true);
