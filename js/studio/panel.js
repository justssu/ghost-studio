// Panel sliders and brush settings
'use strict';

// [key, label, min, max, step, group]
const MAT_SLIDERS = [
  ['transmission', 'Transparency', 0, 1, 0.01, 'Material'],
  ['metalness', 'Metal', 0, 1, 0.01, 'Material'],
  ['roughness', 'Frost', 0, 1, 0.01, 'Material'],
  ['glow', 'Glow', 0, 1, 0.01, 'Material'],
  ['glowE', 'Glow at edges', 0, 1, 0.01, 'Material'],
  ['gecis', 'Edge color', 0, 1, 0.01, 'Color'],
  ['iridescence', 'Rainbow', 0, 1, 0.01, 'Color'],
  ['film', 'Rainbow tone', 0, 1, 0.01, 'Color'],
  ['ior', 'Refraction', 1, 2.33, 0.01, 'Glass'],
  ['thickness', 'Thickness', 0, 4, 0.05, 'Glass'],
  ['dispersion', 'Color split', 0, 12, 0.1, 'Glass'],
  ['density', 'Color depth', 0, 1, 0.01, 'Glass'],
  ['ayna', 'Mirror', 0, 1, 0.01, 'Light and reflection'],
  ['studio', 'Studio light', 0, 1, 0.01, 'Light and reflection'],
  ['isikD', 'Turn lights', 0, 360, 1, 'Light and reflection'],
  ['donus', 'Moving lights', 0, 1, 0.01, 'Light and reflection'],
  ['kontrast', 'Contrast', 0, 1, 0.01, 'Light and reflection'],
  ['kenar', 'Edge light', 0, 1, 0.01, 'Light and reflection'],
  ['akis', 'Flow', 0, 1, 0.01, 'Liquid'],
  ['akisB', 'Flow size', 0, 1, 0.01, 'Liquid'],
  ['hiz', 'Flow speed', 0, 1, 0.01, 'Liquid'],
  ['damla', 'Falling drops', 0, 1, 0.01, 'Liquid'],
  ['dokuG', 'Strength', 0, 1, 0.01, 'Surface'],
  ['dokuB', 'Size', 0, 1, 0.01, 'Surface'],
];
const matYaz = (k, v) => (k === 'isikD' ? Math.round(v) + '°' : (+v).toFixed(2));
function sliderHTML(id, label, min, max, step, val) {
  return `<div class="row"><label for="s_${id}">${label}</label><output id="o_${id}">${(+val).toFixed(2)}</output><input type="range" id="s_${id}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
}
const secenekler = (k, L) =>
    `<div class="hs" data-sec="${k}">${L.map(([v, t]) => `<button class="cip" data-v="${v}">${t}</button>`).join('')}</div>`,
  GRUP_EK = {
    Color:
      '<div class="row"><label for="tint">Color</label><input type="color" id="tint" value="#ffffff" /></div><div class="renkSerit" id="renkSerit"></div>' +
      '<div class="row"><label for="tint2">Second color</label><input type="color" id="tint2" value="#ffffff" /></div>',
    'Light and reflection': secenekler('rig', RIGS),
    Surface: secenekler('doku', DOKULAR),
  };
$('matSliders').innerHTML = [...new Set(MAT_SLIDERS.map(s => s[5]))]
  .map(
    g =>
      `<section data-grup="${g}"><h3>${g}</h3>${GRUP_EK[g] || ''}${MAT_SLIDERS.filter(s => s[5] === g)
        .map(s => sliderHTML(s[0], s[1], s[2], s[3], s[4], params[s[0]]))
        .join('')}</section>`,
  )
  .join('');
$('brushSliders').innerHTML = sliderHTML('bthick', 'Thickness', 0, 4, 0.05, params.thickness);
$('drawSliders').innerHTML =
  sliderHTML('stab', 'Steady hand', 0, 1, 0.01, 0.4) + sliderHTML('depth', 'Depth', -5, 5, 0.1, state.depth);
const brush = { ...BRUSH0 },
  drawSet = { mode: 'free', on: 'view', sym: '0', stab: 0.4, snap: false };
const BRUSHES = [
  ['tube', 'Tube', '<path d="M5 17C9 5 14 20 19 7" stroke-width="5"/>'],
  ['ribbon', 'Ribbon', '<path d="M4 15c5-9 8 5 16-5v5c-8 10-11-4-16 5z"/>'],
  ['calli', 'Ink', '<path d="M4 18C8 4 12 20 20 6c-5 18-11 4-16 12z" fill="currentColor"/>'],
  [
    'square',
    'Square',
    '<rect x="4" y="9" width="11" height="11" rx="1"/><path d="M4 9l5-5h11l-5 5M20 4v11l-5 5"/>',
  ],
  [
    'star',
    'Star',
    '<path d="M12 3l2.6 6 6.4.6-4.800 4.300 1.400 6.300L12 17l-5.600 3.200 1.400-6.300L3 9.600 9.400 9z"/>',
  ],
  ['rope', 'Rope', '<path d="M4 8c5 0 4 8 8 8s3-8 8-8M4 16c5 0 4-8 8-8s3 8 8 8"/>'],
  ['coil', 'Coil', '<path d="M3 15c0-9 6-9 6 0 0 5-4 4-3-1 2-8 8-8 8 1 0 5-4 4-3-1 2-8 8-8 8 1"/>'],
  [
    'beads',
    'Beads',
    '<circle cx="5" cy="15" r="3"/><circle cx="12" cy="11" r="3"/><circle cx="19" cy="8" r="3"/>',
  ],
  ['solid', 'Solid', '<path d="M6 7c4-5 14-3 13 4s-5 4-7 8-9 0-8-5 0-5 2-7z" fill="currentColor"/>'],
];
const BRUSH_SL = [
  ['size', 'Thickness', 0.02, 0.8, 0.01],
  ['smooth', 'Smoothing', 0, 1, 0.01],
  ['taperIn', 'Start taper', 0, 1, 0.01],
  ['taperOut', 'End taper', 0, 1, 0.01],
  ['dyn', 'Pressure', 0, 1, 0.01],
  ['twist', 'Twist', 0, 1, 0.01],
];
// the same brush controls serve the next stroke and the selected one
function brushUI(el, pre, get, changed) {
  el.innerHTML =
    `<div class="brs">${BRUSHES.map(([k, n, ic]) => `<button data-b="${k}" aria-label="${n} brush"><svg viewBox="0 0 24 24">${ic}</svg>${n}</button>`).join('')}</div>` +
    BRUSH_SL.map(s => sliderHTML(pre + s[0], s[1], s[2], s[3], s[4], BRUSH0[s[0]])).join('') +
    `<label class="tg">Join the ends<input type="checkbox" id="${pre}closed"></label>`;
  const sync = () => {
    const o = get();
    if (!o) return;
    el.querySelectorAll('[data-b]').forEach(b => b.classList.toggle('on', b.dataset.b === o.type));
    BRUSH_SL.forEach(([k]) => {
      $('s_' + pre + k).value = o[k];
      $('o_' + pre + k).textContent = (+o[k]).toFixed(2);
      paintRange($('s_' + pre + k));
    });
    $(pre + 'closed').checked = o.closed;
  };
  el.querySelector('.brs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) {
      get().type = b.dataset.b;
      changed(true);
      sync();
    }
  });
  BRUSH_SL.forEach(([k]) => {
    $('s_' + pre + k).addEventListener('input', e => {
      get()[k] = +e.target.value;
      $('o_' + pre + k).textContent = (+e.target.value).toFixed(2);
      changed(false);
    });
    $('s_' + pre + k).addEventListener('change', () => changed(true));
  });
  $(pre + 'closed').addEventListener('change', e => {
    get().closed = e.target.checked;
    changed(true);
  });
  return sync;
}
const syncBrush = brushUI(
  $('drawBrush'),
  'd_',
  () => brush,
  () => {
    state.size = THREE.MathUtils.clamp((brush.size - 0.04) / 0.32, 0.1, 1);
  },
);
let editBase = null,
  editDirty = null;
const syncEdit = brushUI(
  $('editBrush'),
  'e_',
  () => selected?.userData.stroke?.o,
  done => {
    const g = selected;
    if (!g) return;
    editDirty = g;
    if (done && editBase) {
      history.push({ type: 'brush', obj: g, before: editBase, after: { ...g.userData.stroke.o } });
      editBase = { ...g.userData.stroke.o };
    }
  },
);
function applyBrush(g, o) {
  g.userData.stroke.o = { ...o };
  regenStroke(g);
  if (selected === g) {
    editBase = { ...o };
    syncEdit();
  }
}
function setDraw(k, v) {
  drawSet[k] = v;
  if (k === 'mode' && stroke) cancelStroke();
  document.querySelectorAll(`.seg[data-set="${k}"] button`).forEach(b => {
    b.classList.toggle('on', b.dataset.v === v);
    b.setAttribute('aria-pressed', b.dataset.v === v);
  });
  $('symMark').hidden = !(state.tool === 'draw' && drawSet.sym !== '0');
}
document.querySelectorAll('.seg').forEach(s =>
  s.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) setDraw(s.dataset.set, b.dataset.v);
  }),
);
$('s_stab').addEventListener('input', e => {
  drawSet.stab = +e.target.value;
  $('o_stab').textContent = drawSet.stab.toFixed(2);
});
$('snapGrid').addEventListener('change', e => {
  drawSet.snap = e.target.checked;
});
$('dtint').addEventListener('input', e => {
  params.color = e.target.value;
});
$('sceneSliders').innerHTML =
  sliderHTML('exp', 'Exposure', 0.6, 1.6, 0.01, 1);
$('physSliders').innerHTML = sliderHTML('bounce', 'Bounce', 0, 0.95, 0.01, 0.55);
const BGAD = {
  'Aurora night': 'Aurora',
  Studio: 'Studio',
  'Lava lamp': 'Lava',
  'City night': 'City night',
  Underwater: 'Underwater',
  White: 'White',
  Diamonds: 'Diamonds',
  'Prism void': 'Prism',
  'Mint dream': 'Mint',
  'Blue sky': 'Sky',
  Sunset: 'Sunset',
  'Cotton candy': 'Cotton candy',
  'Deep space': 'Space',
  Nebula: 'Nebula',
  Synthwave: 'Retro',
  'Neon tunnel': 'Tunnel',
  Hologram: 'Hologram',
  Mountains: 'Mountains',
  Desert: 'Desert',
  'Black hole': 'Black hole',
  'Liquid chrome': 'Liquid chrome',
  Thunderstorm: 'Storm',
  Magma: 'Magma',
  Kaleidoscope: 'Kaleidoscope',
  'Crystal cave': 'Crystal',
  'Warp speed': 'Warp speed',
  'Digital rain': 'Digital',
  Galaxy: 'Galaxy',
  Inferno: 'Inferno',
  Custom: 'My colors',
};
$('bgs').innerHTML = Object.keys(THEMES)
  .map(
    k =>
      `<button data-bg="${k}" class="${k === DEFAULT_THEME ? 'on' : ''}" aria-label="${BGAD[k] || k}"><b style="background:${THEMES[k].css}"></b>${BGAD[k] || k}</button>`,
  )
  .join('');
$('bgs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  document.querySelectorAll('#bgs button').forEach(x => x.classList.toggle('on', x === b));
  setTheme(b.dataset.bg);
  $('bgSwatch').style.background = THEMES[b.dataset.bg].css;
});
function customBg() {
  const T = THEMES.Custom,
    rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255),
    a = $('bgTop').value,
    b = $('bgBot').value;
  T.zen = rgb(a);
  T.hor = rgb(b);
  T.css = `linear-gradient(${a},${b})`;
  setTheme('Custom');
  document.querySelectorAll('#bgs button').forEach(x => {
    const on = x.dataset.bg === 'Custom';
    x.classList.toggle('on', on);
    if (on) x.firstChild.style.background = T.css;
  });
  $('bgSwatch').style.background = T.css;
}
['bgTop', 'bgBot'].forEach(i => $(i).addEventListener('input', customBg));
