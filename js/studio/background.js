// Image and video backgrounds
'use strict';

// Image or video background: flat, or wrapped 360° around the scene. Glass reflects both.
const envCv = document.createElement('canvas');
envCv.width = 512;
envCv.height = 256;
// 360° media is mapped on a real sphere, video keeps playing there
const domeMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthWrite: false, fog: false }),
  dome = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32), domeMat);
dome.scale.z = -1;
dome.renderOrder = -10;
dome.visible = false;
scene.add(dome);
window.skyDome = dome;
function mediaEnv() {
  const x = envCv.getContext('2d'),
    s = media.src;
  if (media.wrap) x.drawImage(s, 0, 0, 512, 256);
  else {
    x.drawImage(s, 0, 0, 256, 256);
    x.save();
    x.translate(512, 0);
    x.scale(-1, 1);
    x.drawImage(s, 0, 0, 256, 256);
    x.restore();
  }
  const t = new THREE.CanvasTexture(envCv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.mapping = THREE.EquirectangularReflectionMapping;
  const old = envRT;
  envRT = hayalet ? hayalet.medyaCevre(t, pmrem) : pmrem.fromEquirectangular(t);
  scene.environment = envRT.texture;
  if (old) old.dispose();
  t.dispose();
}
function fitMedia() {
  if (!media) return;
  const t = panoTex,
    a = media.w / media.h,
    s = camera.aspect;
  if (media.wrap) {
    t.repeat.set(1, 1);
    t.offset.set(0, 0);
  } else if (a > s) {
    t.repeat.set(s / a, 1);
    t.offset.set((1 - s / a) / 2, 0);
  } else {
    t.repeat.set(1, a / s);
    t.offset.set(0, (1 - a / s) / 2);
  }
}
function setMedia(src, w, h, wrap) {
  if (panoTex) panoTex.dispose();
  media = { src, w, h, wrap };
  panoTex = src === video ? new THREE.VideoTexture(src) : new THREE.Texture(src);
  panoTex.colorSpace = THREE.SRGBColorSpace;
  panoTex.needsUpdate = true;
  panoTex.mapping = THREE.UVMapping;
  fitMedia();
  scene.background = wrap ? null : panoTex;
  sky.visible = false;
  domeMat.map = wrap ? panoTex : null;
  domeMat.needsUpdate = true;
  dome.visible = wrap;
  scene.fog = null;
  mediaEnv();
  videoT = clock.elapsedTime;
  $('wrapRow').hidden = false;
  $('wrap360').checked = wrap;
  document.querySelectorAll('#bgs button').forEach(x => x.classList.remove('on'));
  $('bgSwatch').style.background = `url(${envCv.toDataURL('image/jpeg', 0.7)}) center/cover`;
}
$('wrap360').addEventListener('change', e => {
  if (media) setMedia(media.src, media.w, media.h, e.target.checked);
});
function toast(t, ms = 5000) {
  const m = $('modelMsg');
  m.hidden = false;
  m.textContent = t;
  clearTimeout(m._t);
  m._t = setTimeout(() => {
    m.hidden = true;
  }, ms);
}
const cevreSar = (w, h) => Math.abs(w / h - 2) < 0.02; // a 2:1 file is almost always a 360° shot
function resimArka(blob, wrap) {
  return new Promise(ok => {
    const img = new Image();
    img.onload = () => {
      stopVideo();
      setMedia(
        img,
        img.naturalWidth,
        img.naturalHeight,
        wrap ?? cevreSar(img.naturalWidth, img.naturalHeight),
      );
      medya = { tur: 'resim', blob };
      ok(true);
    };
    img.onerror = () => {
      toast('Could not open this image.');
      ok(false);
    };
    img.src = URL.createObjectURL(blob);
  });
}
function videoArka(blob, wrap) {
  return new Promise(ok => {
    const v = document.createElement('video');
    v.muted = v.loop = v.playsInline = true;
    v.preload = 'auto';
    toast('Loading video…');
    v.onloadeddata = () => {
      v.onloadeddata = null;
      stopVideo();
      video = v;
      setMedia(v, v.videoWidth, v.videoHeight, wrap ?? cevreSar(v.videoWidth, v.videoHeight));
      medya = { tur: 'video', blob };
      v.play().catch(() => toast('Click the scene to start the video.'));
      $('modelMsg').hidden = true;
      ok(true);
    };
    v.onerror = () => {
      if (v.getAttribute('src')) toast('This video does not play here. Try MP4 (H.264) or WebM.');
      ok(false);
    };
    v.src = URL.createObjectURL(blob);
  });
}
$('pano').addEventListener('change', e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) resimArka(f);
});
$('vid').addEventListener('change', e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) videoArka(f);
});
$('swatches').innerHTML = Object.keys(PRESETS)
  .map(
    k =>
      `<button data-p="${k}" class="${k === presetName ? 'on' : ''}" aria-label="${MAD[k]}"><b style="background:${SWATCH_CSS[k]}"></b>${MAD[k]}</button>`,
  )
  .join('');
