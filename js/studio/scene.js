// Renderer, scene and base lights
'use strict';

const $ = id => document.getElementById(id);
const canvas = $('c');
// small pictures made ahead of time, so the graphics card does not have to draw hundreds of them
const resimAd = ad => ad.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-'),
  resimYolu = (tur, ad) => (window.ONIZLEME?.[tur].includes(resimAd(ad)) ? `img/${tur}/${resimAd(ad)}.webp` : '');

// ---------- renderer and scene ----------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false, // the scene is smoothed in its own buffers; doing it twice only costs memory and speed
  depth: false,
  powerPreference: 'high-performance',
});
const DOKUNMATIK = matchMedia('(any-pointer: coarse)').matches;
// always the screen's own resolution, moving or not. Only above 21 million pixels (more than a 6K display)
// the picture would not fit into the memory of a browser tab
const pikselOrani = () => Math.min(Math.max(devicePixelRatio || 1, 1), Math.max(1, Math.sqrt(21e6 / (innerWidth * innerHeight))));
let DPR = pikselOrani();
// where the scene sits on screen: center (x, y), scale s, and the free area (w, h) beside the panel
const gorus = { x: innerWidth / 2, y: innerHeight / 2, s: 1, w: innerWidth, h: innerHeight };
renderer.debug.checkShaderErrors = false; // asking for errors stops the page until a shader is finished
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
// fog color and density, read by our own materials: the built-in fog makes glass four times slower to draw
// and rebuilds every shader when it is switched on or off
const sis = { renk: { value: new THREE.Color() }, guc: { value: 0 } };
const sisKur = f => {
  sis.renk.value.set(f ? f[0] : 0x000000);
  sis.guc.value = f ? f[1] : 0;
};
// the picture bent inside glass (the ghost itself is always full size); full size for export
const GECIRGEN = { olcek: 0.6, ornek: 2 },
  gecirgen = { ...GECIRGEN };
{
  const eski = THREE.WebGLRenderTarget.prototype.setSize;
  THREE.WebGLRenderTarget.prototype.setSize = function (w, h, d) {
    // three.js makes this target itself and offers no setting for it
    this._gecirgen ??=
      this.width === 1 && this.samples === 4 && this.texture.generateMipmaps && this.texture.type === THREE.HalfFloatType;
    if (!this._gecirgen) return eski.call(this, w, h, d);
    if (this.samples !== gecirgen.ornek) {
      this.samples = gecirgen.ornek;
      this.dispose();
    }
    return eski.call(this, Math.ceil(w * gecirgen.olcek), Math.ceil(h * gecirgen.olcek), d);
  };
}
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 2000);
camera.position.set(0.5, 5.2, 12.5);
