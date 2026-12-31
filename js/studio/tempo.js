// Keeps every device smooth: never more than one frame waiting on the graphics card, a resolution that
// follows the measured speed while something moves (touch devices only), and an extra sharp picture at rest
'use strict';

const HEDEF_MS = 12, // graphics time one frame may take; leaves room for the browser itself to scroll at 60 fps
  EN_AZ = Math.min(1, Math.max(0.4, 1.3 / DPR)), // never coarser than 1.3 pixels per point
  INCE_N = 8; // drawings averaged into the picture at rest
const tempo = {
  olcek: DOKUNMATIK ? Math.max(EN_AZ, 0.7) : 1, // share of the full resolution while moving
  ms: 0, // measured graphics time per frame
  bekler: null, // the frame the graphics card is still drawing
  say: 0, // frames measured at this resolution
  degisti: 0,
  yukari: 2000, // how long to wait before trying a higher resolution again
  sonYukari: 0,
};
try {
  const o = +localStorage.getItem('ghost-tempo'); // start at the speed this device had last time
  if (DOKUNMATIK && o) tempo.olcek = Math.min(1, Math.max(EN_AZ, o));
} catch {
  /* storage blocked */
}

// ---------- two sets of buffers: full resolution, and the one used while moving ----------
const hizliPar = DOKUNMATIK ? parKur(ORNEK) : null,
  hizliParla = DOKUNMATIK ? parlaKur() : null,
  tamParla = bloom.L;
let hizliBoy = 0,
  zeminOlcek = 0;
function tempoBoy() {
  // after a new screen size: the canvas is empty and has to be drawn at once
  tempo.bekler = null;
  hizliBoy = zeminOlcek = 0;
  inceSifir();
}
function zeminOlc(k) {
  // the floor reflection is soft: three quarters of the picture is enough
  if (zeminOlcek === k) return;
  zeminOlcek = k;
  floor.getRenderTarget().setSize(Math.round(innerWidth * DPR * 0.75 * k), Math.round(innerHeight * DPR * 0.75 * k));
}
function ekranCiz(hareketli) {
  const k = hareketli ? tempo.olcek : 1;
  zeminOlc(k);
  if (k === 1) {
    detaySec();
    return cizim(tamPar);
  }
  const w = innerWidth * DPR * k,
    h = innerHeight * DPR * k;
  bloom.L = hizliParla;
  if (hizliBoy !== k) {
    hizliBoy = k;
    parBoy(hizliPar.slice(0, 1), w, h);
    bloom.setSize(w, h);
  }
  detaySec((innerHeight * DPR * k * 0.6) / gorus.s); // moving bones hide differences below a pixel
  cizim(hizliPar);
  bloom.L = tamParla;
}

// ---------- the graphics card is asked when it is done; until then nothing new is sent to it ----------
const cizer = renderer.getContext();
function olcBasla(olculur) {
  const f = cizer.fenceSync(cizer.SYNC_GPU_COMMANDS_COMPLETE, 0),
    t = performance.now();
  cizer.flush();
  if (!f) return;
  tempo.bekler = f;
  (function bak() {
    if (tempo.bekler !== f) return;
    const gecen = performance.now() - t,
      d = cizer.isContextLost() ? cizer.WAIT_FAILED : cizer.clientWaitSync(f, 0, 0);
    if (d === cizer.TIMEOUT_EXPIRED && gecen < 3000) return void setTimeout(bak, 2);
    cizer.deleteSync(f);
    tempo.bekler = null;
    if (olculur) ayarla(gecen);
  })();
}
function ayarla(ms) {
  if (!DOKUNMATIK || document.hidden) return;
  const T = tempo,
    n = performance.now();
  if (++T.say <= 3) return; // the first frames also set up new buffers
  ms = Math.min(ms, 120); // a single pause is not the speed of the device
  T.ms = T.say === 4 ? ms : T.ms + (ms - T.ms) * 0.15;
  if (T.say < 10) return;
  // a quarter of the time does not depend on the number of pixels
  const uygun = Math.sqrt(Math.max(0.02, (HEDEF_MS - 0.25 * T.ms) / (0.75 * T.ms))) * T.olcek;
  let yeni = T.olcek;
  if (T.ms > HEDEF_MS * 1.3) {
    yeni = Math.min(T.olcek - 0.05, uygun);
    if (n - T.sonYukari < 4000) T.yukari = Math.min(60000, T.yukari * 2); // the last step up was too much
  } else if (T.olcek < 1 && uygun > T.olcek + 0.05 && n - T.degisti > T.yukari) {
    yeni = Math.min(uygun, T.olcek + 0.15);
    T.sonYukari = n;
  }
  yeni = Math.min(1, Math.max(EN_AZ, Math.round(yeni * 20) / 20));
  if (yeni === T.olcek) return;
  T.olcek = yeni;
  T.degisti = n;
  T.say = 0;
  try {
    localStorage.setItem('ghost-tempo', yeni);
  } catch {
    /* storage blocked */
  }
}

// ---------- at rest: full resolution, then the average of several drawings shifted by parts of a pixel ----------
let ince = 0, // drawings already in the picture
  incePar = null; // [finished drawing, average]
const inceMat = (frag, ek) =>
    gecMat({ t: { value: null } }, 'uniform sampler2D t;\nvoid main(){ vec3 c = clamp(texture2D(t, vUv).rgb, 0., 1.);\n' + frag + '}', ek),
  inceTopla = inceMat('gl_FragColor = vec4(mix(c/12.92, pow((c + .055)/1.055, vec3(2.4)), step(.04045, c)), 1.);', {
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.ConstantAlphaFactor,
    blendDst: THREE.OneMinusConstantAlphaFactor,
  }),
  inceGoster = inceMat('gl_FragColor = vec4(mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)), 1.);');
function inceSifir() {
  ince = 0;
}
function inceAdim() {
  // one drawing per call, so a touch never has to wait for more than one
  if (ince >= INCE_N) return false;
  const w = tamPar[0].width,
    h = tamPar[0].height;
  incePar ??= [0, THREE.HalfFloatType].map(
    type => new THREE.WebGLRenderTarget(1, 1, { type: type || THREE.UnsignedByteType, depthBuffer: false }),
  );
  for (const p of incePar) if (p.width !== w || p.height !== h) p.setSize(w, h);
  const kay = i => (ince ? ((0.5 + ince * i) % 1) - 0.5 : 0);
  gorusUygula(kay(0.7548776662) / DPR, kay(0.569840291) / DPR);
  const son = tamPar[1];
  tamPar[1] = incePar[0];
  composer.renderToScreen = false;
  try {
    ekranCiz(false);
  } finally {
    composer.renderToScreen = true;
    tamPar[1] = son;
    gorusUygula();
  }
  const oto = renderer.autoClear;
  renderer.autoClear = false;
  inceTopla.uniforms.t.value = incePar[0].texture;
  inceTopla.blendAlpha = 1 / (ince + 1);
  gec(inceTopla, incePar[1]);
  inceGoster.uniforms.t.value = incePar[1].texture;
  gec(inceGoster, null);
  renderer.autoClear = oto;
  ince++;
  return true;
}

// ---------- fingers and scrolling come first ----------
let sonDokunus = 0,
  sonKayma = -1e4,
  parmak = 0;
for (const o of ['pointerdown', 'pointerup', 'pointercancel', 'keydown', 'wheel'])
  addEventListener(
    o,
    () => {
      sonDokunus = performance.now();
      if (o === 'pointerdown') parmak = 1;
      else if (o === 'pointerup' || o === 'pointercancel') parmak = 0;
    },
    { capture: true, passive: true },
  );
addEventListener('scroll', () => (sonKayma = performance.now()), { capture: true, passive: true });

// ---------- slowly turning lamps ----------
// a device that cannot draw them at full resolution lets them come to rest, so the picture becomes perfectly sharp;
// the next touch starts them again
const isikZaman = { value: 0 };
let isikHiz = 1;
function isikAdim(dt, disa) {
  const dur = !disa && DOKUNMATIK && tempo.olcek < 1 && performance.now() - sonDokunus > 2500;
  if (disa) isikHiz = 1;
  else isikHiz += ((dur ? 0 : 1) - isikHiz) * Math.min(1, dt * 3);
  if (dur && isikHiz < 0.02) isikHiz = 0;
  isikZaman.value += Math.max(0, dt) * isikHiz;
}
