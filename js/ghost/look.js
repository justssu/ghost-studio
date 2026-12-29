// Look section: rendered previews, own looks, RGB blur
'use strict';

// ---------- previews: every look is rendered on the real skull ----------
const LK = 176,
  lS = new THREE.Scene(),
  lC = new THREE.PerspectiveCamera(20, 1, 0.05, 20),
  lM = makeMaterial({ ...PRESETS.Chrome }, true),
  lH = MESH3.hayalet(THREE, iskeletGeo, lM),
  lR = new THREE.WebGLRenderTarget(LK, LK, { samples: 4 }),
  lPx = new Uint8Array(LK * LK * 4),
  lCv = document.createElement('canvas'),
  lX = ((lCv.width = lCv.height = LK), lCv.getContext('2d'));
lS.background = new THREE.Color(0x0b0a10);
lS.add(lH.mesh);
{
  const b = lH.uygula(ilkPoz()).p[Motor.ix('head')];
  lC.position.set(b[0] + 0.33, b[1] + 0.12, b[2] + 0.8);
  lC.lookAt(b[0], b[1] + 0.052, b[2] + 0.03);
}
function lookCiz(p) {
  applyParams(lM, { ...p });
  lS.environment = scene.environment;
  const ay = glassShared.uAydin.value;
  glassShared.uAydin.value = 0;
  renderer.setRenderTarget(lR);
  renderer.clear();
  renderer.render(lS, lC);
  renderer.readRenderTargetPixels(lR, 0, 0, LK, LK, lPx);
  renderer.setRenderTarget(null);
  glassShared.uAydin.value = ay;
  const im = lX.createImageData(LK, LK);
  for (let y = 0; y < LK; y++)
    for (let x = 0; x < LK; x++) {
      const i = (y * LK + x) * 4,
        j = ((LK - 1 - y) * LK + x) * 4;
      for (let n = 0; n < 3; n++) im.data[i + n] = GAM[lPx[j + n]];
      im.data[i + 3] = 255;
    }
  lX.putImageData(im, 0, 0);
  return lCv.toDataURL('image/webp', 0.88);
}

// ---------- own looks ----------
let looklarim = [];
try {
  looklarim = JSON.parse(localStorage.getItem('ghost-looks') || '[]');
} catch {
  /* empty */
}
const lookYaz = () => {
  try {
    localStorage.setItem('ghost-looks', JSON.stringify(looklarim));
  } catch {
    toast('The browser did not allow saving.');
  }
};
const lookBul = k => PRESETS[k] || looklarim.find(l => l.params.name === k)?.params;

// ---------- grids: one for the selected ghost or object, one for new drawings ----------
const LGRUP = [...new Set(Object.values(LOOK_GRUP)), 'Mine'];
const lSira = [];
const lookAd = k => MAD[k] || looklarim.find(l => l.params.name === k)?.ad || '';
function lookIzgara(el, simdi, sec) {
  let grup = LOOK_GRUP[simdi().name] || 'Chrome';
  const ciz = () => {
    const ks =
        grup === 'Mine'
          ? looklarim.map(l => l.params.name)
          : Object.keys(PRESETS).filter(k => LOOK_GRUP[k] === grup),
      ad = simdi().name;
    el.innerHTML =
      `<div class="hs lgrup">${LGRUP.map(g => `<button class="cip${g === grup ? ' on' : ''}" data-lg="${g}">${g}</button>`).join('')}</div>` +
      `<div class="lizg">${ks
        .map(
          k =>
            `<button class="look${k === ad ? ' on' : ''}" data-p="${k}"><b data-look="${k}" style="${lookResim.has(k) ? lookCss({ name: k }) : ''}"></b><span>${esc(lookAd(k))}</span>${
              grup === 'Mine' ? `<em data-lsil="${k}" title="Delete">×</em>` : ''
            }</button>`,
        )
        .join('')}</div>` +
      (ks.length ? '' : '<p class="not">Set the sliders the way you like, then press Save look.</p>');
    el.querySelectorAll('b[data-look]').forEach(b => lookResim.has(b.dataset.look) || lSira.push(b));
  };
  el.addEventListener('click', e => {
    const g = e.target.closest('[data-lg]'),
      s = e.target.closest('[data-lsil]'),
      b = e.target.closest('[data-p]');
    if (g) grup = g.dataset.lg;
    else if (s) {
      looklarim = looklarim.filter(l => l.params.name !== s.dataset.lsil);
      lookYaz();
    } else if (b) sec({ ...lookBul(b.dataset.p) });
    else return;
    ciz();
  });
  ciz();
  return {
    goster: g => {
      grup = g;
      ciz();
    },
    isaret: () => {
      const ad = simdi().name;
      const g = LOOK_GRUP[ad];
      if (g && g !== grup && el.dataset.son !== ad) {
        grup = g;
        ciz();
      }
      el.dataset.son = ad;
      el.querySelectorAll('[data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === ad));
    },
  };
}
const lookSec = lookIzgara($('swatches'), target, p => {
  if (selected) {
    selected.userData.params = p;
    pushToSelection();
  } else params = p;
  syncUI(p);
});
const lookCizim = lookIzgara(
  $('matSw'),
  () => params,
  p => {
    params = p;
    $('dtint').value = p.color;
    $('matSwatch').setAttribute('style', lookCss(p));
    if (!selected) syncUI(p);
  },
);
lookIsaret = () => lookSec.isaret();
// both shaders are built in the background first, so opening the section does not freeze the scene
let lookHazir = false,
  lookIstendi = false;
async function lookIsin() {
  for (const k of ['Clear', 'Chrome']) {
    applyParams(lM, { ...PRESETS[k] });
    lS.environment = scene.environment;
    renderer.setRenderTarget(lR); // previews and the main scene use different output settings
    const s = renderer.compileAsync(lS, lC);
    renderer.setRenderTarget(null);
    await s.catch(() => {});
  }
  lookHazir = true;
}
function lookIsle() {
  if (!lookHazir) {
    if (!lookIstendi && lSira.some(b => b.offsetParent)) {
      lookIstendi = true;
      lookIsin();
    }
    return;
  }
  while (lSira.length) {
    const b = lSira.shift();
    if (!b.isConnected || b.offsetParent === null) {
      if (b.isConnected) bekleyen.add(b);
      continue;
    }
    const k = b.dataset.look;
    if (!lookResim.has(k)) lookResim.set(k, lookCiz(lookBul(k)));
    b.setAttribute('style', lookCss({ name: k }));
    if (k === params.name) $('matSwatch').setAttribute('style', lookCss(params));
    return; // one per frame, the scene stays smooth
  }
  if (kareNo % 20 === 0 && bekleyen.size) {
    // tiles of a closed panel wait until it opens
    for (const b of bekleyen) {
      if (b.isConnected && b.offsetParent === null) continue;
      bekleyen.delete(b);
      lSira.push(b);
    }
  }
}
const bekleyen = new Set();
$('lookKaydet').addEventListener('click', () => {
  const z = Date.now(),
    p = { ...target(), name: 'm' + z };
  let n = 1;
  while (looklarim.some(l => l.ad === 'My look ' + n)) n++;
  looklarim.unshift({ ad: 'My look ' + n, params: p });
  lookYaz();
  target().name = p.name;
  lookSec.goster('Mine');
  toast('Look saved under Mine', 2200);
});
$('lookSifir').addEventListener('click', () => {
  const p = lookBul(target().name);
  if (!p) return;
  Object.assign(target(), p);
  pushToSelection();
  syncUI(target());
});

// ---------- RGB blur ----------
const RGB_YON = { off: 'Off', edges: 'Edges', all: 'Everywhere' };
let rgbMod = 'edges';
const RGB_K = [
  ['ca', 'Amount', 0, 0.05, 0.001, state.ca],
  ['rgbS', 'Softness', 0, 1, 0.01, 0.35],
  ['rgbA', 'Direction', 0, 360, 1, 0],
];
$('rgbAyar').innerHTML =
  `<div class="seg" id="rgbSeg">${Object.entries(RGB_YON)
    .map(([k, t]) => `<button data-v="${k}">${t}</button>`)
    .join('')}</div><div id="rgbSl">${RGB_K.map(s => sliderHTML(...s)).join('')}</div>`;
function rgbKur(m = rgbMod) {
  rgbMod = RGB_YON[m] ? m : 'edges';
  const u = caPass.uniforms,
    a = (+$('s_rgbA').value * Math.PI) / 180;
  u.amount.value = +$('s_ca').value;
  u.yumusak.value = +$('s_rgbS').value;
  u.duz.value = rgbMod === 'all' ? 1 : 0;
  u.yon.value.set(Math.cos(a), Math.sin(a));
  caPass.enabled = rgbMod !== 'off' && u.amount.value > 0;
  $('o_ca').textContent = Math.round($('s_ca').value * 2000) + '%';
  $('o_rgbS').textContent = Math.round($('s_rgbS').value * 100) + '%';
  $('o_rgbA').textContent = $('s_rgbA').value + '°';
  $('rgbSl').hidden = rgbMod === 'off';
  $('s_rgbA').parentElement.hidden = rgbMod !== 'all'; // edges always spread away from the center
  $('rgbSeg')
    .querySelectorAll('button')
    .forEach(b => {
      b.classList.toggle('on', b.dataset.v === rgbMod);
      b.setAttribute('aria-pressed', b.dataset.v === rgbMod);
    });
}
RGB_K.forEach(([k]) => $('s_' + k).addEventListener('input', () => rgbKur()));
$('rgbSeg').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) {
    rgbKur(b.dataset.v);
    paintAll();
  }
});
rgbKur();
syncUI(target());
