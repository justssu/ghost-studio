// PNG and MP4 export
'use strict';

// ---------- export ----------
const cikti = { kalite: DOKUNMATIK ? 1440 : 2160, sure: 0, fps: 30, don: false, is: false, dur: false };
const indir = (b, ad) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = ad;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
const damga = () => {
  const d = new Date(),
    i = n => String(n).padStart(2, '0');
  return `hayalet-${d.getFullYear()}${i(d.getMonth() + 1)}${i(d.getDate())}-${i(d.getHours())}${i(d.getMinutes())}${i(d.getSeconds())}`;
};
let eskiFov = 0;
function disaKur() {
  const k = kadrajKutu(),
    a = k.w / k.h,
    uzun = Math.max(a, 1 / a),
    sinir = Math.min(renderer.capabilities.maxTextureSize, 8192),
    s = Math.min(cikti.kalite, Math.floor(sinir / uzun)),
    w = 2 * Math.round((a >= 1 ? s * a : s) / 2),
    h = 2 * Math.round((a >= 1 ? s : s / a) / 2);
  cikti.is = true;
  eskiFov = camera.fov;
  camera.fov = (2 * Math.atan((Math.tan((eskiFov * RAD) / 2) * k.h) / (innerHeight * gorus.s))) / RAD;
  tc.getHelper().visible = false;
  resize(w, h, 1);
  return [w, h];
}
function disaBitir() {
  camera.fov = eskiFov;
  cikti.is = false;
  cikti.dur = false;
  renderer._lastT = undefined;
  oran = DPR;
  resize();
  tc.getHelper().visible = !!tc.object;
}
async function fotoBlob() {
  disaKur();
  try {
    kare(clock.elapsedTime, true);
    return await new Promise(r => canvas.toBlob(r, 'image/png'));
  } finally {
    disaBitir();
  }
}
async function fotoKaydet() {
  const b = await fotoBlob();
  indir(b, damga() + '.png');
  toast('Image downloaded.', 2500);
}
const bekle = ms => new Promise(r => setTimeout(r, ms));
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
  const [w, h] = disaKur();
  renderer._lastT = t0;
  // a one-shot motion only blends its end into its start after the first round
  for (const kl of new Set(hepsi().map(g => g.userData.klip))) {
    const c = kl && hareketler.bul(kl.id);
    if (c && !c.dongu && kl.oyna) kl.t += c.sure - Math.min(0.7, c.sure * 0.3);
  }
  const kareKur = async i => {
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
  };
  try {
    let cfg = null;
    if (window.VideoEncoder)
      for (const codec of ['avc1.64003c', 'avc1.640034', 'avc1.640033', 'avc1.64002a', 'avc1.4d0028']) {
        const c = {
          codec,
          width: w,
          height: h,
          framerate: fps,
          bitrate: sinirla(w * h * fps * 0.18, 6e6, 8e7),
          avc: { format: 'avc' },
        };
        try {
          if ((await VideoEncoder.isConfigSupported(c)).supported) {
            cfg = c;
            break;
          }
        } catch {
          /* next one */
        }
      }
    if (cfg) {
      const { Muxer, ArrayBufferTarget } = await import(
          'https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.5/build/mp4-muxer.mjs'
        ),
        mx = new Muxer({
          target: new ArrayBufferTarget(),
          video: { codec: 'avc', width: w, height: h },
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
        kar = document.createElement('canvas'),
        kx = kar.getContext('2d');
      kar.width = w;
      kar.height = h;
      renderer._lastT = t0 - F / fps;
      for (let i = -F; i < 0 && !cikti.dur; i++) {
        await kareKur(i);
        on.push(await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.96)));
      }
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
        while (enc.encodeQueueSize > 3) await bekle(4);
        if (i % 3 === 0) {
          ilerle?.(i / n);
          await bekle(0);
        }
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
      await kareKur(i);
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
  const b = kart.querySelector('[data-a=video]');
  b.textContent = 'Stop';
  b.classList.add('iki');
  try {
    const bl = await videoBlob(donguSure(cikti.sure), o => {
      if ($('cDur')) $('cDur').textContent = `Rendering: %${Math.round(o * 100)}`;
    });
    if (bl) {
      indir(bl, damga() + (bl.type.includes('mp4') ? '.mp4' : '.webm'));
      toast('Video downloaded.', 3000);
    }
  } catch (e) {
    console.error(e);
    toast('Could not save video: ' + (e.message || e));
  }
  ciz();
}
