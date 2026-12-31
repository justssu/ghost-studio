// Glow and the finishing step: glow, RGB blur, tone and color in a single pass over the picture
'use strict';

const gecSahne = new THREE.Scene(),
  gecKam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  gecMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
gecMesh.frustumCulled = false;
gecSahne.add(gecMesh);
function gec(mat, hedefRT) {
  gecMesh.material = mat;
  renderer.setRenderTarget(hedefRT);
  renderer.render(gecSahne, gecKam);
}
const gecMat = (uniforms, frag, ek = {}) =>
  new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'varying vec2 vUv;\n' + frag,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.NoBlending,
    ...ek,
  });

// ---------- glow: the bright parts shrink step by step and are added back while growing again ----------
// share of each step; together they match the wide and narrow glow of the first version
const PARLA_PAY = [0, 0.5, 0.25, 0.4, 0.55, 0.35, 0.6, 0.45];
const parlaKur = () => PARLA_PAY.map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }));
const bloom = {
  enabled: true,
  needsSwap: false,
  clear: false,
  renderToScreen: false,
  strength: curTheme?.bloom ?? 0.28,
  threshold: 0.88,
  L: parlaKur(),
  setSize(w, h) {
    this.L.forEach((t, i) => t.setSize(Math.max(1, Math.round(w / 2 ** (i + 1))), Math.max(1, Math.round(h / 2 ** (i + 1)))));
  },
  render(r, yaz, oku) {
    const oto = r.autoClear,
      L = this.L;
    r.autoClear = false;
    for (let i = 0; i < L.length; i++) {
      const k = i ? L[i - 1] : oku,
        u = kucultMat.uniforms;
      u.t.value = k.texture;
      u.px.value.set(1 / k.width, 1 / k.height);
      u.esik.value = i ? -1 : this.threshold;
      gec(kucultMat, L[i]);
    }
    for (let i = L.length - 1; i > 0; i--) {
      const u = buyutMat.uniforms;
      u.t.value = L[i].texture;
      u.px.value.set(1 / L[i].width, 1 / L[i].height);
      u.k.value = i === L.length - 1 ? PARLA_PAY[i] : 1;
      buyutMat.blendAlpha = PARLA_PAY[i - 1];
      gec(buyutMat, L[i - 1]);
    }
    r.autoClear = oto;
  },
};
const kucultMat = gecMat(
    { t: { value: null }, px: { value: new THREE.Vector2() }, esik: { value: -1 } },
    `uniform sampler2D t; uniform vec2 px; uniform float esik;
    vec3 al(vec2 o){ vec3 c = min(texture2D(t, vUv + o*px).rgb, vec3(60.));
      return esik < 0. ? c : c*smoothstep(esik, esik + .01, dot(c, vec3(.2126, .7152, .0722))); }
    void main(){ // 13 samples: small glints do not flicker
      vec3 c = (al(vec2(-1.,-1.)) + al(vec2(1.,-1.)) + al(vec2(-1.,1.)) + al(vec2(1.,1.)))*.125 + al(vec2(0.))*.125;
      c += (al(vec2(-2.,0.)) + al(vec2(2.,0.)) + al(vec2(0.,-2.)) + al(vec2(0.,2.)))*.0625;
      c += (al(vec2(-2.,-2.)) + al(vec2(2.,-2.)) + al(vec2(-2.,2.)) + al(vec2(2.,2.)))*.03125;
      gl_FragColor = vec4(c, 1.); }`,
  ),
  buyutMat = gecMat(
    { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } },
    `uniform sampler2D t; uniform vec2 px; uniform float k;
    vec3 al(float x, float y){ return texture2D(t, vUv + vec2(x, y)*px).rgb; }
    void main(){ gl_FragColor = vec4(k*(al(0.,0.)*4. + (al(-1.,0.) + al(1.,0.) + al(0.,-1.) + al(0.,1.))*2.
      + al(-1.,-1.) + al(1.,-1.) + al(-1.,1.) + al(1.,1.))/16., 1.); }`,
    {
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.ConstantAlphaFactor,
    },
  );
window.skyBloom = bloom;

// ---------- finish ----------
// red goes one way, blue the other, green stays; softness fills the space between them
const sonMat = gecMat(
    {
      tDiffuse: { value: null },
      tParla: { value: null },
      guc: { value: 0 },
      boy: { value: new THREE.Vector2(1, 1) },
      acik: { value: true },
      amount: { value: 0.012 },
      orta: { value: new THREE.Vector2(0.5, 0.5) },
      yumusak: { value: 0.35 },
      duz: { value: 0 },
      yon: { value: new THREE.Vector2(1, 0) },
      oranti: { value: 1 },
      tohum: { value: 0 },
      toneMappingExposure: { value: 1 },
    },
    `#include <tonemapping_pars_fragment>
    uniform sampler2D tDiffuse, tParla; uniform bool acik;
    uniform float guc, amount, yumusak, duz, oranti, tohum; uniform vec2 orta, yon, boy;
    void main(){
      vec2 d = vUv - orta, o = vec2(0.);
      if (acik) o = mix(d*amount*length(d)*2., vec2(yon.x/oranti, yon.y)*amount*.3, duz)*(1. + yumusak*.6);
      float uz = length(o*boy); // how far the colors part, in pixels
      vec3 c;
      if (uz < .35) c = texture2D(tDiffuse, vUv).rgb;
      else {
        vec3 w = vec3(0.); c = w;
        float gen = mix(.09, 1.1, yumusak), n = clamp(ceil(uz/1.5), 2., 10.);
        float kay = (fract(sin(dot(gl_FragCoord.xy + tohum, vec2(12.9898, 78.233)))*43758.5453) - .5)*smoothstep(.1, .5, yumusak); // hides the steps
        if (gen*n < 1.) { // sharp: three clean copies
          c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
        } else {
          for (float i = -n; i <= n; i++) {
            float t = (i + kay)/n;
            vec3 k = max(vec3(0.), 1. - abs(vec3(t - 1., t, t + 1.))/gen);
            c += texture2D(tDiffuse, vUv + o*t).rgb*k; w += k;
          }
          c /= w;
        }
      }
      if (guc > 0.) c += guc*vec3(texture2D(tParla, vUv + o*.7).r, texture2D(tParla, vUv).g, texture2D(tParla, vUv - o*.7).b);
      gl_FragColor = sRGBTransferOETF(vec4(NeutralToneMapping(c), 1.)); }`,
  ),
  caPass = {
    enabled: true,
    needsSwap: true,
    clear: false,
    renderToScreen: false,
    uniforms: sonMat.uniforms,
    setSize() {},
    render(r, yaz, oku) {
      const u = sonMat.uniforms;
      u.tDiffuse.value = oku.texture;
      u.tParla.value = bloom.L[0].texture;
      u.guc.value = bloom.enabled ? bloom.strength : 0;
      u.boy.value.set(oku.width, oku.height);
      u.toneMappingExposure.value = r.toneMappingExposure;
      gec(sonMat, this.renderToScreen ? null : yaz);
    },
  };

// ---------- buffers: the scene is drawn into the first one with smooth edges, the second is only used by exports ----------
const parKur = ornek => [ornek, 0].map(s => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: s }));
const parBoy = (p, w, h) => p.forEach(t => t.setSize(Math.round(w), Math.round(h)));
let ornekTavan = 4; // edge smoothing; lowered only after the graphics memory ran out
try {
  ornekTavan = +(sessionStorage.getItem('ghost-samples') ?? 4);
} catch {
  /* storage blocked */
}
const ORNEK = Math.min(ornekTavan, DOKUNMATIK ? 2 : 4),
  tamPar = parKur(ORNEK),
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(bloom);
composer.addPass(caPass);
function cizim([ilk, son]) {
  composer.readBuffer = composer.renderTarget2 = ilk;
  composer.writeBuffer = composer.renderTarget1 = son;
  composer.render();
}

// ---------- small pictures (looks, poses, backgrounds): read back and packed without stopping the page ----------
const resimci = (() => {
  if (!window.Worker || !window.OffscreenCanvas) return null;
  try {
    const w = new Worker(
        URL.createObjectURL(
          new Blob([
            `onmessage = async e => { const { n, px, w, h } = e.data, c = new OffscreenCanvas(w, h), x = c.getContext('2d');
              x.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0);
              try { postMessage({ n, b: await c.convertToBlob({ type: 'image/webp', quality: .88 }) }); } catch { postMessage({ n }); } }`,
          ]),
        ),
      ),
      L = new Map();
    let n = 0;
    w.onmessage = e => {
      L.get(e.data.n)(e.data.b);
      L.delete(e.data.n);
    };
    return (px, g, y) => new Promise(r => (L.set(++n, r), w.postMessage({ n, px, w: g, h: y }, [px.buffer])));
  } catch {
    return null; // some browsers allow no workers in a page opened by double click
  }
})();
const GAMMA = Uint8ClampedArray.from({ length: 256 }, (_, i) => 255 * (i / 255) ** (1 / 2.2));
async function resimAl(hedefRT, saydam) {
  // the picture in the target as an address an <img> or a background can show
  const { width: w, height: h } = hedefRT,
    a = new Uint8Array(w * h * 4);
  await renderer.readRenderTargetPixelsAsync(hedefRT, 0, 0, w, h, a);
  const cevir = () => {
    const b = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let i = y * w * 4, j = (h - 1 - y) * w * 4, s = i + w * 4; i < s; i += 4, j += 4) {
        b[i] = GAMMA[a[j]];
        b[i + 1] = GAMMA[a[j + 1]];
        b[i + 2] = GAMMA[a[j + 2]];
        b[i + 3] = saydam ? a[j + 3] : 255;
      }
    return b;
  };
  const blob = resimci && (await resimci(cevir(), w, h));
  if (blob) return URL.createObjectURL(blob);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(cevir().buffer), w, h), 0, 0);
  return c.toDataURL('image/webp', 0.88);
}
