// PNG and MP4 export
'use strict';

// ---------- export ----------
const cikti = { foto: DOKUNMATIK ? 2160 : 4320, video: DOKUNMATIK ? 1440 : 2160, sure: 0, fps: 30, don: false, is: false, dur: false };
const indir = (b, ad) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = ad;
  document.body.append(a); // some phone browsers ignore a link that is not in the page
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 600000);
};
// Phones only save a file right after a touch, and a rendering takes longer than that. So the finished file
// waits in a window until it is really saved; it is also kept in the browser in case the page is closed
let sonucKapat = null;
function sonuc(b, ad, sakli) {
  sonucKapat?.();
  const f = new File([b], ad, { type: b.type }),
    u = URL.createObjectURL(b),
    gorsel = b.type.startsWith('image'),
    paylas = !!navigator.canShare?.({ files: [f] }),
    k = document.createElement('div');
  k.id = 'sonuc';
  k.setAttribute('role', 'dialog');
  k.setAttribute('aria-label', 'Your file is ready');
  k.innerHTML =
    `<div class="g"><b>${gorsel ? 'Your image is ready' : 'Your video is ready'}</b>` +
    (gorsel ? `<img src="${u}" alt="">` : `<video src="${u}" controls loop muted playsinline autoplay></video>`) +
    `<p class="not">${(b.size / 1e6).toFixed(1)} MB. ${gorsel ? 'You can also hold the picture to save it.' : ''}</p>` +
    (paylas ? '<button class="bas" data-s="paylas">Save to phone / share</button>' : '') +
    `<a class="bas${paylas ? ' iki' : ''}" href="${u}" download="${esc(ad)}">Download</a>` +
    '<button class="bas iki" data-s="kapat">Close</button></div>';
  document.body.append(k);
  if (!sakli) dbIs('readwrite', s => s.put({ b, ad }, 'sonuc')).catch(() => {});
  sonucKapat = () => {
    k.remove();
    sonucKapat = null;
    dbIs('readwrite', s => s.delete('sonuc')).catch(() => {});
    setTimeout(() => URL.revokeObjectURL(u), 600000); // a download may still be reading it
  };
  k.addEventListener('click', async e => {
    const s = e.target.closest('[data-s]')?.dataset.s;
    if (s === 'kapat') sonucKapat?.();
    if (s === 'paylas')
      try {
        await navigator.share({ files: [f] });
      } catch (h) {
        if (h.name !== 'AbortError') toast('Sharing did not work here. Use Download.');
      }
  });
}
// a file from last time that was never saved
const sonucGeri = () =>
  dbIs('readonly', s => s.get('sonuc'))
    .then(o => o?.b && sonuc(o.b, o.ad, true))
    .catch(() => {});
const teslim = (b, ad) => (DOKUNMATIK ? sonuc(b, ad) : indir(b, ad));
// a phone that locks its screen stops drawing: the screen stays on while rendering
async function uyanikTut(is) {
  let kilit = null;
  const al = async () => {
    try {
      if (!document.hidden) kilit = await navigator.wakeLock?.request('screen');
    } catch {
      /* battery saver */
    }
  };
  await al();
  document.addEventListener('visibilitychange', al);
  try {
    return await is();
  } finally {
    document.removeEventListener('visibilitychange', al);
    kilit?.release().catch(() => {});
  }
}
const damga = () => {
  const d = new Date(),
    i = n => String(n).padStart(2, '0');
  return `hayalet-${d.getFullYear()}${i(d.getMonth() + 1)}${i(d.getDate())}-${i(d.getHours())}${i(d.getMinutes())}${i(d.getSeconds())}`;
};
let eskiFov = 0,
  disaPar = null; // buffers that only exist during an export
function boyut(kalite) {
  const k = kadrajKutu(),
    a = k.w / k.h,
    uzun = Math.max(a, 1 / a),
    sinir = Math.min(renderer.capabilities.maxTextureSize, 8192),
    s = Math.min(kalite, Math.floor(sinir / uzun));
  return [2 * Math.round((a >= 1 ? s * a : s) / 2), 2 * Math.round((a >= 1 ? s : s / a) / 2)];
}
const zeminBoy = (w, h, ornek) => {
  const t = floor.getRenderTarget();
  t.samples = ornek;
  t.dispose();
  t.setSize(w, h);
};
function disaKur([w, h]) {
  const k = kadrajKutu();
  cikti.is = true;
  eskiFov = camera.fov;
  camera.fov = (2 * Math.atan((Math.tan((eskiFov * RAD) / 2) * k.h) / (innerHeight * gorus.s))) / RAD;
  camera.aspect = caPass.uniforms.oranti.value = w / h;
  caPass.uniforms.orta.value.set(0.5, 0.5);
  camera.clearViewOffset();
  camera.updateProjectionMatrix();
  tc.getHelper().visible = false;
  fitMedia();
  disaPar = [...parKur(0), new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false })];
  parBoy(disaPar, w, h);
  // the glow keeps the width it has on screen, at any export size
  const p = Math.min(1, (k.h * DPR) / h);
  bloom.setSize(Math.round(w * p), Math.round(h * p));
  gecirgen.olcek = 1;
  gecirgen.ornek = 2; // never 0: glass would read the buffer it is being drawn into and lose its back side
  const z = w * h > 2e7 ? 0.5 : 1; // the soft floor reflection of an 8K picture is drawn at 4K to save memory
  zeminBoy(Math.round(w * z), Math.round(h * z), 0);
  detaySec(h);
}
function disaBitir() {
  camera.fov = eskiFov;
  disaPar?.forEach(t => t.dispose());
  disaPar = null;
  Object.assign(gecirgen, GECIRGEN);
  composer.renderToScreen = true;
  caPass.uniforms.tohum.value = 0;
  cikti.is = false;
  cikti.dur = false;
  renderer._lastT = undefined;
  zeminBoy(1, 1, 2);
  resize();
  tc.getHelper().visible = !!tc.object;
}

// ---------- one export frame: drawn many times with tiny shifts and averaged in linear light ----------
// every pixel is a true average, so edges, sharp glints and fine textures come out clean
const kareSahne = new THREE.Scene(),
  kareKam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  kareMat = frag =>
    new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, k: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 vUv;\n' + frag,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.NoBlending,
    }),
  topla = kareMat(`void main(){ vec3 c = clamp(texture2D(t, vUv).rgb, 0., 1.);
    c = mix(c/12.92, pow((c + .055)/1.055, vec3(2.4)), step(.04045, c)); gl_FragColor = vec4(c*k, 1.); }`),
  // k -1 flips the picture for reading it back; the noise is half a step and hides bands in dark gradients
  bitir = kareMat(`void main(){ vec3 c = clamp(texture2D(t, vec2(vUv.x, k < 0. ? 1. - vUv.y : vUv.y)).rgb, 0., 1.);
    c = mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c));
    vec3 g = fract(sin(vec3(dot(gl_FragCoord.xy, vec2(12.99,78.23)), dot(gl_FragCoord.xy, vec2(39.35,11.14)), dot(gl_FragCoord.xy, vec2(73.16,52.24))))*43758.5453) - .5;
    gl_FragColor = vec4(c + g*.98/255., 1.); }`),
  kareMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), topla);
Object.assign(topla, {
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
});
kareMesh.frustumCulled = false;
kareSahne.add(kareMesh);
function kareGec(mat, doku, k, hedefRT) {
  kareMesh.material = mat;
  mat.uniforms.t.value = doku;
  mat.uniforms.k.value = k;
  renderer.setRenderTarget(hedefRT);
  renderer.render(kareSahne, kareKam);
}
const bekle = ms => new Promise(r => setTimeout(r, ms));
// timers slow down to one per second in a hidden tab, messages do not
const nefes = () =>
  document.hidden
    ? new Promise(r => {
        const m = new MessageChannel();
        m.port1.onmessage = () => r();
        m.port2.postMessage(0);
      })
    : bekle(1);
async function gpuBekle() {
  const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  while (gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED) await nefes();
  gl.deleteSync(f);
}
async function ornekle(n, ilerle) {
  const [ilk, , top] = disaPar,
    { width: w, height: h } = ilk;
  composer.renderToScreen = false;
  renderer.setRenderTarget(top);
  renderer.clear();
  for (let i = 0; i < n; i++) {
    // evenly spread shifts inside one pixel
    camera.setViewOffset(w, h, ((0.5 + (i + 1) * 0.7548776662) % 1) - 0.5, ((0.5 + (i + 1) * 0.569840291) % 1) - 0.5, w, h);
    caPass.uniforms.tohum.value = i * 17.31;
    cizim(disaPar);
    const oto = renderer.autoClear;
    renderer.autoClear = false;
    kareGec(topla, composer.readBuffer.texture, 1 / n, top);
    renderer.autoClear = oto;
    if (ilerle) {
      await gpuBekle(); // the page stays responsive between passes
      ilerle((i + 1) / n);
    }
  }
  camera.clearViewOffset();
  renderer.setRenderTarget(null);
}
async function fotoBlob(ilerle = () => {}) {
  const [w, h] = boyut(cikti.foto);
  let son = null;
  try {
    disaKur([w, h]);
    kare(clock.elapsedTime, true);
    await ornekle(w * h > 2e7 || DOKUNMATIK ? 16 : 32, ilerle);
    son = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
    kareGec(bitir, disaPar[2].texture, -1, son);
    const px = new Uint8Array(w * h * 4);
    await renderer.readRenderTargetPixelsAsync(son, 0, 0, w, h, px);
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0);
    const b = await new Promise(r => cv.toBlob(r, 'image/png'));
    if (!b) throw new Error('not enough memory for this size');
    return b;
  } finally {
    son?.dispose();
    renderer.setRenderTarget(null);
    disaBitir();
  }
}
// a phone without enough memory for this size still gets its picture, one size smaller
async function fotoDene(ilerle) {
  const ist = cikti.foto;
  try {
    for (const k of [ist, ...[2160, 1440, 1080].filter(k => k < ist)])
      try {
        cikti.foto = k;
        const b = await fotoBlob(ilerle);
        if (k < ist) toast(`Not enough memory for the chosen size: saved at ${k}p.`);
        return b;
      } catch (e) {
        if (k <= 1080 || gl.isContextLost()) throw e;
        console.warn(e);
      }
  } finally {
    cikti.foto = ist;
  }
}
// progress with the time that is left
let kalanBas = 0;
function kalan(o) {
  const n = performance.now();
  if (o < 0.02 || !kalanBas) kalanBas = n;
  const s = ((n - kalanBas) / 1000) * (1 / Math.max(o, 0.001) - 1);
  return `${Math.round(o * 100)}%` + (n - kalanBas > 3000 ? (s > 90 ? `, about ${Math.round(s / 60)} min left` : `, about ${Math.ceil(s)} s left`) : '');
}
async function fotoKaydet() {
  kalanBas = 0;
  const yaz = t => {
    if ($('fDur')) $('fDur').textContent = t;
  };
  try {
    const b = await uyanikTut(() => fotoDene(o => yaz(o < 1 ? 'Rendering: ' + kalan(o) : 'Saving…')));
    teslim(b, damga() + '.png');
    if (!DOKUNMATIK) toast('Image downloaded.', 2500);
  } catch (e) {
    console.error(e);
    toast('Could not save image: ' + (e.message || e));
  }
  yaz('');
}
// some phones promise a size and then fail: two frames are really encoded before the long rendering starts
async function kodlarMi(c) {
  let n = 0,
    hata = false,
    sure;
  const e = new VideoEncoder({ output: () => n++, error: () => (hata = true) }),
    k = document.createElement('canvas');
  k.width = c.width;
  k.height = c.height;
  k.getContext('2d').fillRect(0, 0, c.width, c.height);
  try {
    e.configure(c);
    for (let i = 0; i < 2; i++) {
      const f = new VideoFrame(k, { timestamp: i * 33333, duration: 33333 });
      e.encode(f, { keyFrame: !i });
      f.close();
    }
    await Promise.race([e.flush(), new Promise((_, no) => (sure = setTimeout(no, 8000)))]);
  } catch {
    hata = true;
  }
  clearTimeout(sure);
  if (e.state !== 'closed') e.close();
  k.width = k.height = 0; // gives the memory back at once
  return !hata && n > 0;
}
// the best encoder settings this device has; steps down only when a size cannot be encoded at all
async function kodlayici(fps) {
  if (!window.VideoEncoder) return null;
  for (const k of [4320, 2160, 1440, 1080].filter(k => k <= cikti.video)) {
    const [width, height] = boyut(k);
    // H.264 plays everywhere, above 4K only HEVC exists
    for (const codec of ['avc1.64003c', 'avc1.640034', 'avc1.640033', 'avc1.64002a', 'hvc1.1.6.L186.B0', 'hvc1.1.6.L183.B0', 'vp09.00.51.08']) {
      const hevc = codec[0] === 'h',
        vp9 = codec[0] === 'v',
        c = {
          codec,
          width,
          height,
          framerate: fps,
          bitrate: Math.round(sinirla(width * height * fps * (hevc ? 0.2 : 0.32), 2e7, hevc ? 3e8 : 2.2e8)),
          latencyMode: 'quality',
          ...(hevc ? { hevc: { format: 'hevc' } } : vp9 ? {} : { avc: { format: 'avc' } }),
        };
      try {
        if ((await VideoEncoder.isConfigSupported(c)).supported && (await kodlarMi(c))) return c;
      } catch {
        /* next one */
      }
    }
  }
  return null;
}
// packs a finished frame in a worker: the page's own toBlob waits for idle time and takes seconds per frame
function paketci() {
  const u = URL.createObjectURL(
      new Blob([
        `let c; onmessage = async e => { const b = e.data; c ??= new OffscreenCanvas(b.width, b.height);
        c.getContext('2d').drawImage(b, 0, 0); b.close();
        try { postMessage(await c.convertToBlob({ type: 'image/jpeg', quality: 1 })); } catch { postMessage(null); } }`,
      ]),
    ),
    w = new Worker(u);
  return {
    async al() {
      const b = await createImageBitmap(canvas),
        s = await new Promise(r => {
          w.onmessage = e => r(e.data);
          w.onerror = () => r(null);
          w.postMessage(b, [b]);
        });
      return s || new Promise(r => canvas.toBlob(r, 'image/jpeg', 1));
    },
    kapat() {
      w.terminate();
      URL.revokeObjectURL(u);
    },
  };
}
async function videoBlob(sure, ilerle) {
  // encodes frame by frame without stutter; records live if WebCodecs is missing
  const fps = cikti.fps,
    n = Math.max(2, Math.round(sure * fps)),
    F = Math.min(Math.round(fps * 0.8), Math.floor(n / 3)), // frames where the end melts into the start
    v = video,
    vt = v?.currentTime || 0,
    oynuyor = v && !v.paused,
    q0 = controls.q.clone(),
    t0 = clock.elapsedTime;
  const cfg = await kodlayici(fps),
    [w, h] = cfg ? [cfg.width, cfg.height] : boyut(Math.min(cikti.video, 1440));
  if (cfg && Math.min(w, h) < Math.min(...boyut(cikti.video))) toast(`This device can encode video up to ${w} × ${h}.`);
  disaKur([w, h]);
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer._lastT = t0;
  // a one-shot motion only blends its end into its start after the first round
  for (const kl of new Set(hepsi().map(g => g.userData.klip))) {
    const c = kl && hareketler.bul(kl.id);
    if (c && !c.dongu && kl.oyna) kl.t += c.sure - Math.min(0.7, c.sure * 0.3);
  }
  let gecis = DOKUNMATIK ? 4 : 8; // passes per frame; heavy scenes take 4, or a short clip would need many minutes
  const kareKur = async (i, ornek = gecis) => {
    if (cikti.don)
      controls.q
        .copy(q0)
        .premultiply(
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (-i / n) * 2 * Math.PI),
        );
    camera.quaternion.copy(controls.q);
    camera.position.set(0, 0, controls.d).applyQuaternion(controls.q).add(controls.target);
    camera.updateMatrixWorld();
    if (v && media) {
      v.pause();
      const z = (((vt + i / fps) % v.duration) + v.duration) % v.duration;
      if (Math.abs(v.currentTime - z) > 1e-4)
        await new Promise(r => {
          const s = setTimeout(r, 1500);
          v.addEventListener(
            'seeked',
            () => {
              clearTimeout(s);
              r();
            },
            { once: true },
          );
          v.currentTime = z;
        });
      if (panoTex) panoTex.needsUpdate = true;
    }
    kare(t0 + i / fps, true);
    await ornekle(ornek);
    kareGec(bitir, disaPar[2].texture, 1, null);
  };
  try {
    if (cfg) {
      const { Muxer, ArrayBufferTarget } = await import(
          'https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.5/build/mp4-muxer.mjs'
        ),
        mx = new Muxer({
          target: new ArrayBufferTarget(),
          video: { codec: cfg.hevc ? 'hevc' : cfg.avc ? 'avc' : 'vp9', width: w, height: h },
          fastStart: 'in-memory',
        });
      let hata = null;
      const enc = new VideoEncoder({
        output: (c, m) => mx.addVideoChunk(c, m),
        error: e => {
          hata = e;
        },
      });
      enc.configure(cfg);
      // seamless loop: the moments just before the first frame are kept and faded in over the last ones,
      // so the last frame leads straight into the first
      const on = [],
        paket = paketci(),
        kar = document.createElement('canvas'),
        kx = kar.getContext('2d');
      kar.width = w;
      kar.height = h;
      renderer._lastT = t0 - F / fps;
      await ornekle(1); // the first pass also fills the new buffers, so it is not measured
      await gpuBekle();
      const olc = performance.now();
      await ornekle(2);
      await gpuBekle();
      const pay = performance.now() - olc; // time of two passes
      if (pay > 90) gecis = DOKUNMATIK ? 2 : 4;
      for (let i = -F; i < 0 && !cikti.dur; i++) {
        await kareKur(i);
        ilerle?.((i + F) / (n + F));
        on.push(await paket.al());
      }
      paket.kapat();
      for (let i = 0; i < n && !cikti.dur; i++) {
        if (hata) throw hata;
        await kareKur(i);
        const j = i - (n - F);
        if (j >= 0) {
          const im = await createImageBitmap(on[j]);
          kx.globalAlpha = 1;
          kx.drawImage(canvas, 0, 0);
          kx.globalAlpha = yumusat((j + 1) / (F + 1));
          kx.drawImage(im, 0, 0);
          im.close();
          on[j] = null;
        }
        const f = new VideoFrame(j >= 0 ? kar : canvas, {
          timestamp: Math.round((i * 1e6) / fps),
          duration: Math.round(1e6 / fps),
        });
        enc.encode(f, { keyFrame: i % (fps * 2) === 0 });
        f.close();
        while (enc.encodeQueueSize > 3) await nefes();
        await gpuBekle(); // never pile up work: the page stays responsive
        ilerle?.((i + F) / (n + F));
      }
      if (cikti.dur) {
        enc.close();
        return null;
      }
      await enc.flush();
      enc.close();
      mx.finalize();
      return new Blob([mx.target.buffer], { type: 'video/mp4' });
    }
    const tip = ['video/mp4;codecs=avc1.640033', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t =>
      window.MediaRecorder?.isTypeSupported(t),
    );
    if (!tip) throw new Error('This browser cannot record video.');
    const rec = new MediaRecorder(canvas.captureStream(fps), { mimeType: tip, videoBitsPerSecond: 25e6 }),
      par = [];
    rec.ondataavailable = e => par.push(e.data);
    const son = new Promise(r => {
      rec.onstop = r;
    });
    rec.start();
    const b = performance.now();
    for (let i = 0; !cikti.dur && (i = ((performance.now() - b) / 1000) * fps) < n; ) {
      await kareKur(i, 1); // live recording has no time for more
      ilerle?.(i / n);
      await new Promise(requestAnimationFrame);
    }
    rec.stop();
    await son;
    return cikti.dur ? null : new Blob(par, { type: tip });
  } finally {
    controls.q.copy(q0);
    if (v && media) {
      v.currentTime = vt;
      if (oynuyor) v.play().catch(() => {});
    }
    disaBitir();
  }
}
const klipSure = () => {
  const g = hepsi().find(g => g.userData.klip);
  if (!g) return 6;
  const kl = g.userData.klip,
    c = hareketler.bul(kl.id),
    s = (c.dongu ? c.sure : c.sure - Math.min(0.7, c.sure * 0.3)) / kl.hiz;
  return c.dongu ? s * Math.max(1, Math.ceil(5 / s)) : s;
};
// a playing motion must finish whole rounds, or the end cannot meet the start
const donguSure = ist => {
  const g = hepsi().find(g => g.userData.klip?.oyna);
  if (!ist || !g) return ist || klipSure();
  const kl = g.userData.klip,
    c = hareketler.bul(kl.id),
    tur = (c.dongu ? c.sure : c.sure - Math.min(0.7, c.sure * 0.3)) / kl.hiz;
  return tur * Math.max(1, Math.round(ist / tur));
};
async function videoKaydet() {
  kalanBas = 0;
  const b = kart.querySelector('[data-a=video]');
  b.textContent = 'Stop';
  b.classList.add('iki');
  try {
    const bl = await uyanikTut(() =>
      videoBlob(donguSure(cikti.sure), o => {
        if ($('cDur')) $('cDur').textContent = 'Rendering: ' + kalan(o);
      }),
    );
    if (bl && !bl.size) throw new Error('the browser returned an empty file');
    if (bl) {
      teslim(bl, damga() + (bl.type.includes('mp4') ? '.mp4' : '.webm'));
      if (!DOKUNMATIK) toast('Video downloaded.', 3000);
    }
  } catch (e) {
    console.error(e);
    toast('Could not save video: ' + (e.message || e));
  }
  ciz();
}
