// Fits the interface and the scene to any screen
'use strict';

// the same two conditions are used in css/layout.css
const SAYFA = matchMedia('(max-width: 560px), (max-width: 760px) and (min-height: 561px)'), // panel is a bottom sheet
  KISA = matchMedia('(max-height: 560px) and (min-width: 560.02px)'); // phone held sideways
const AZ_HAREKET = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- the scene is centered in the area the panel leaves free ----------
const hedef = { x: gorus.x, y: gorus.y, s: 1 };
let gorusT = 0;
function alanOlc() {
  const p = $('panel'),
    acik = !p.classList.contains('closed') && !document.body.classList.contains('clean'),
    r = p.getBoundingClientRect(),
    sol = acik && !SAYFA.matches ? r.right : 0,
    alt = acik && SAYFA.matches ? innerHeight - p.offsetTop : 0;
  gorus.w = Math.max(80, innerWidth - sol);
  gorus.h = Math.max(80, innerHeight - alt);
  hedef.x = sol + gorus.w / 2;
  hedef.y = gorus.h / 2;
  hedef.s = Math.min(1, (gorus.h / innerHeight) * 1.3); // a short area shows the ghost a little closer
  const k = document.documentElement.style;
  k.setProperty('--sl', sol + 'px');
  k.setProperty('--cx', hedef.x + 'px');
  k.setProperty('--cy', hedef.y + 'px');
  document.body.classList.toggle('acik', acik);
}
function gorusUygula(kx = 0, ky = 0) {
  // kx, ky: a shift by part of a point, used for the sharp picture at rest
  const W = innerWidth,
    H = innerHeight,
    s = gorus.s;
  camera.setViewOffset(W, H, W / 2 - (gorus.x - kx) / s, H / 2 - (gorus.y - ky) / s, W / s, H / s);
  caPass.uniforms.orta.value.set(gorus.x / W, 1 - gorus.y / H); // the lens stays sharp where the ghost is
  tc.setSize((DOKUNMATIK ? 1.15 : 0.85) / s);
}
function gorusAdim() {
  const n = performance.now(),
    k = AZ_HAREKET.matches || !gorusT ? 1 : 1 - Math.exp(-Math.min(0.1, (n - gorusT) / 1000) * 14);
  gorusT = n;
  const uzak =
    Math.abs(hedef.x - gorus.x) + Math.abs(hedef.y - gorus.y) + Math.abs(hedef.s - gorus.s) * innerHeight;
  if (!uzak) return;
  for (const a of ['x', 'y', 's']) gorus[a] = uzak < 0.5 ? hedef[a] : gorus[a] + (hedef[a] - gorus[a]) * k;
  gorusUygula();
}

// ---------- popups open next to their button and never leave the screen ----------
const UCANLAR = ['fly', 'matFly', 'bgFly', 'selMatFly'];
function flyKapat() {
  for (const id of UCANLAR) {
    $(id).classList.remove('on');
    $(id).style.left = $(id).style.top = $(id).style.bottom = '';
  }
}
function flyAc(f, dugme, yukari) {
  const acikti = f.classList.contains('on');
  flyKapat();
  if (acikti) return;
  f.classList.add('on');
  if (SAYFA.matches) return;
  const z = parseFloat(getComputedStyle(f).zoom) || 1,
    r = dugme.getBoundingClientRect(),
    b = f.getBoundingClientRect(),
    sigdir = (v, boy, ekran) => Math.max(8, Math.min(v, ekran - boy - 8)) / z + 'px';
  f.style.bottom = 'auto';
  f.style.left = sigdir(
    yukari ? r.left + r.width / 2 - b.width / 2 : $('panel').getBoundingClientRect().right + 8,
    b.width,
    innerWidth,
  );
  f.style.top = sigdir(yukari ? r.top - b.height - 14 : r.top - 10, b.height, innerHeight);
}

// ---------- window size, rotation, screen change, keyboard ----------
let sonGen = innerWidth;
function ekranDegisti() {
  DPR = pikselOrani();
  if (sonGen !== innerWidth) flyKapat();
  sonGen = innerWidth;
  alanOlc();
  resize();
}
addEventListener('resize', ekranDegisti);
(function oranIzle() {
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener?.(
    'change',
    () => {
      ekranDegisti();
      oranIzle();
    },
    { once: true },
  );
})();
new ResizeObserver(alanOlc).observe($('panel'));
if (window.visualViewport) {
  const klavye = () => {
    const v = visualViewport,
      k = v.scale > 1.01 ? 0 : innerHeight - v.height - v.offsetTop;
    document.documentElement.style.setProperty('--kb', (k > 80 ? k : 0) + 'px');
  };
  visualViewport.addEventListener('resize', klavye);
  visualViewport.addEventListener('scroll', klavye);
}
// Safari ignores touch-action for its own page pinch
document.addEventListener('gesturestart', e => e.preventDefault());

// ---------- coming back from another tab, a locked phone or a call: everything goes on by itself ----------
function geriGel() {
  if (document.hidden) return;
  uyan();
  if (video?.paused && !hayalet?.mesgul()) video.play().catch(() => {});
}
document.addEventListener('visibilitychange', geriGel);
addEventListener('pageshow', geriGel);
addEventListener('focus', geriGel);
// iPhones in low power mode only start a video after a touch
addEventListener('pointerdown', () => video?.paused && geriGel(), true);

// ---------- the graphics card was reset: the picture is rebuilt where it was, without reloading ----------
let kayipNo = 0;
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  kayipNo++;
  hayalet?.sakla();
  if (kayipNo > 1)
    try {
      // happened again: smoother edges need the most memory, the resolution stays
      sessionStorage.setItem('ghost-samples', ORNEK > 2 ? 2 : 0);
    } catch {
      /* storage blocked */
    }
  const n = kayipNo;
  (function bekle() {
    // normally it comes back by itself; if not, the saved scene is opened again
    setTimeout(() => {
      if (n !== kayipNo || !renderer.getContext().isContextLost()) return;
      document.hidden ? bekle() : location.reload();
    }, 4000);
  })();
});
canvas.addEventListener('webglcontextrestored', () => {
  // three.js uploads models and pictures again; what was drawn on the card itself is drawn anew
  hayalet?.yenidenKur();
  media ? mediaEnv() : regenEnv();
  resize();
});
