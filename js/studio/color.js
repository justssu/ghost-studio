// Color picker for every color in the studio, quick colors, and undo for looks
'use strict';

const RENKLER = [
  '#ffffff', '#c9ced6', '#7d828c', '#24262d', '#ff2438', '#ff6a1f', '#ffb52e', '#ffe94a', '#b4ff2e', '#19d36b',
  '#12d6c5', '#2fb4ff', '#1f5dff', '#6a3dff', '#a23bff', '#ff3dd0', '#ff6fb5', '#ff9d8f', '#8a4b2a', '#0b4d3a',
];
const renkDepo = { son: [], benim: [] };
try {
  Object.assign(renkDepo, JSON.parse(localStorage.getItem('ghost-colors') || '{}'));
} catch {
  /* empty */
}
const renkYaz = () => {
  try {
    localStorage.setItem('ghost-colors', JSON.stringify(renkDepo));
  } catch {
    /* storage blocked: the colors stay until the page closes */
  }
};
function hexOku(s) {
  // #abc, abc, #aabbcc
  s = s.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(s)) s = [...s].map(c => c + c).join('');
  return /^[0-9a-f]{6}$/.test(s) ? '#' + s : null;
}
function hsvHex(h, s, v) {
  const f = n => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return '#' + [f(5), f(3), f(1)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function hexHsv(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255),
    v = Math.max(r, g, b),
    d = v - Math.min(r, g, b);
  let h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, v ? d / v : 0, v];
}

// ---------- the picker ----------
const rP = document.createElement('div');
rP.id = 'renkSec';
rP.className = 'g';
rP.setAttribute('role', 'dialog');
rP.setAttribute('aria-label', 'Color picker');
rP.hidden = true;
rP.innerHTML = `<div class="rAlan" tabindex="0" role="slider" aria-label="Saturation and brightness"><i></i></div>
  <input type="range" class="rTon" min="0" max="360" step="1" aria-label="Hue">
  <div class="rHex"><b></b><input type="text" spellcheck="false" autocomplete="off" maxlength="7" aria-label="Color code">${
    window.EyeDropper ? '<button data-r="al" title="Pick from screen" aria-label="Pick from screen"><svg viewBox="0 0 24 24"><path d="M14 6l4 4M12 8l4 4-8 8H4v-4zM15 5a2.800 2.800 0 0 1 4 4l-2 2-4-4z"/></svg></button>' : ''
  }<button data-r="sakla">Save</button><button data-r="kapat" aria-label="Close">×</button></div>
  <div class="rL"></div>`;
document.body.append(rP);
const rAlan = rP.querySelector('.rAlan'),
  rTon = rP.querySelector('.rTon'),
  rHex = rP.querySelector('.rHex input'),
  rL = rP.querySelector('.rL');
let rGir = null, // the color field being edited
  rH = 0,
  rS = 0,
  rV = 1;
const rDugme = (c, sil) =>
  `<button class="rk" data-c="${c}" style="--c:${c}" aria-label="Color ${c}">${sil ? `<em data-sil="${c}" title="Delete">×</em>` : ''}</button>`;
function rListe() {
  rL.innerHTML =
    (renkDepo.benim.length ? `<p>Saved</p><div>${renkDepo.benim.map(c => rDugme(c, true)).join('')}</div>` : '') +
    (renkDepo.son.length ? `<p>Recent</p><div>${renkDepo.son.map(c => rDugme(c)).join('')}</div>` : '') +
    `<p>Ready</p><div>${RENKLER.map(c => rDugme(c)).join('')}</div>`;
}
function rCiz(hexYaz = true) {
  const c = hsvHex(rH, rS, rV);
  rP.style.setProperty('--ton', hsvHex(rH, 1, 1));
  rP.style.setProperty('--c', c);
  rP.style.setProperty('--x', rS * 100 + '%');
  rP.style.setProperty('--y', (1 - rV) * 100 + '%');
  rTon.value = rH;
  rAlan.setAttribute('aria-valuetext', c);
  if (hexYaz) rHex.value = c;
  return c;
}
function rVer(hexYaz) {
  const c = rCiz(hexYaz);
  if (!rGir || rGir.value === c) return;
  rGir.value = c;
  rGir.dispatchEvent(new Event('input', { bubbles: true }));
}
function rBitti() {
  // a chosen color joins the recent ones
  if (!rGir) return;
  const c = rGir.value;
  rGir.dispatchEvent(new Event('change', { bubbles: true }));
  if (renkDepo.son[0] === c) return;
  renkDepo.son = [c, ...renkDepo.son.filter(x => x !== c)].slice(0, 14);
  renkYaz();
  rListe();
  renkSerit();
}
function renkAc(gir) {
  if (rGir === gir && !rP.hidden) return renkKapat();
  rGir = gir;
  [rH, rS, rV] = hexHsv(gir.value);
  rP.hidden = false;
  rListe();
  rCiz();
  rYer();
}
function rYer() {
  // beside the panel and inside the window, also after the saved colors grow
  if (rP.hidden || !rGir) return;
  if (SAYFA.matches) {
    rP.style.left = rP.style.top = rP.style.maxHeight = '';
    return;
  }
  const z = parseFloat(getComputedStyle(rP).zoom) || 1,
    r = rGir.getBoundingClientRect(),
    p = $('panel').getBoundingClientRect();
  rP.style.maxHeight = (innerHeight - 16) / z + 'px';
  const b = rP.getBoundingClientRect();
  rP.style.left = Math.max(8, Math.min(Math.max(p.right, r.right) + 8, innerWidth - b.width - 8)) / z + 'px';
  rP.style.top = Math.max(8, Math.min(r.top - 60, innerHeight - b.height - 8)) / z + 'px';
}
new ResizeObserver(rYer).observe(rP);
addEventListener('resize', rYer);
function renkKapat() {
  rP.hidden = true;
  rGir = null;
}
// every color field opens this picker instead of the one of the system
document.addEventListener(
  'click',
  e => {
    const g = e.target.closest?.('input[type=color]');
    if (g) {
      e.preventDefault();
      renkAc(g);
    }
  },
  true,
);
document.addEventListener(
  'pointerdown',
  e => {
    if (!rP.hidden && !rP.contains(e.target) && !e.target.closest?.('input[type=color], label')) renkKapat();
  },
  true,
);
addEventListener(
  'keydown',
  e => {
    if (rP.hidden) return;
    if (e.key === 'Escape') {
      e.stopPropagation();
      renkKapat();
    } else if (rP.contains(e.target)) e.stopPropagation(); // typing a code must not trigger shortcuts
  },
  true,
);
function rSuruk(e) {
  const b = rAlan.getBoundingClientRect();
  rS = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width));
  rV = 1 - Math.max(0, Math.min(1, (e.clientY - b.top) / b.height));
  rVer();
}
rAlan.addEventListener('pointerdown', e => {
  rAlan.setPointerCapture(e.pointerId);
  rSuruk(e);
});
rAlan.addEventListener('pointermove', e => rAlan.hasPointerCapture(e.pointerId) && rSuruk(e));
rAlan.addEventListener('pointerup', rBitti);
rAlan.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (!d) return;
  e.preventDefault();
  rS = Math.max(0, Math.min(1, rS + d[0] * 0.02));
  rV = Math.max(0, Math.min(1, rV + d[1] * 0.02));
  rVer();
});
rTon.addEventListener('input', () => {
  rH = +rTon.value % 360;
  rVer();
});
rTon.addEventListener('change', rBitti);
rHex.addEventListener('input', () => {
  const c = hexOku(rHex.value);
  if (!c) return;
  [rH, rS, rV] = hexHsv(c);
  rVer(false);
});
rHex.addEventListener('change', () => {
  rCiz();
  rBitti();
});
const rKoy = c => {
  [rH, rS, rV] = hexHsv(c);
  rVer();
};
rP.addEventListener('click', async e => {
  const s = e.target.closest('[data-sil]'),
    c = e.target.closest('[data-c]'),
    d = e.target.closest('[data-r]')?.dataset.r;
  if (s) {
    renkDepo.benim = renkDepo.benim.filter(x => x !== s.dataset.sil);
    renkYaz();
    rListe();
    renkSerit();
  } else if (c) {
    rKoy(c.dataset.c);
    rBitti();
  } else if (d === 'kapat') renkKapat();
  else if (d === 'sakla') {
    const c = hsvHex(rH, rS, rV);
    renkDepo.benim = [c, ...renkDepo.benim.filter(x => x !== c)].slice(0, 28);
    renkYaz();
    rListe();
    renkSerit();
  } else if (d === 'al')
    try {
      rKoy((await new EyeDropper().open()).sRGBHex);
      rBitti();
    } catch {
      /* cancelled */
    }
});

// ---------- quick colors in the look section ----------
renkSerit = () => {
  const el = $('renkSerit');
  if (!el) return;
  const simdi = target().color,
    L = [...new Set([...renkDepo.benim, ...renkDepo.son.slice(0, 6), ...RENKLER])],
    im = L.join() + simdi;
  if (el.dataset.im === im) return;
  el.dataset.im = im;
  el.innerHTML =
    '<button class="rk rTum" aria-label="All colors"></button>' +
    L.map(c => `<button class="rk${c === simdi ? ' on' : ''}" data-c="${c}" style="--c:${c}" aria-label="Color ${c}"></button>`).join('');
};
$('renkSerit').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (!b.dataset.c) return renkAc($('tint'));
  $('tint').value = b.dataset.c;
  $('tint').dispatchEvent(new Event('input', { bubbles: true }));
});
renkSerit();

// ---------- undo for looks and colors ----------
let gorAn = null; // {g, s}: the look before the user touched it
const gorSnap = () => (selected?.userData.params && !(selected.userData.kind === 'resim') ? { g: selected, s: JSON.stringify(tamamla(selected.userData.params)) } : null);
function gorKoy(g, s) {
  g.userData.params = JSON.parse(s);
  applyParams(g.children[0].material, g.userData.params);
  if (selected === g) syncUI(g.userData.params);
  gorAn = gorSnap();
}
function gorBak() {
  const y = gorSnap(),
    e = gorAn;
  gorAn = y;
  if (!e || !y || e.g !== y.g || e.s === y.s) return;
  history.push({ type: 'is', geri: () => gorKoy(e.g, e.s), ileri: () => gorKoy(e.g, y.s) });
  hayalet?.degisti();
}
for (const o of ['pointerdown', 'keydown'])
  document.addEventListener(o, () => (!gorAn || gorAn.g !== selected) && (gorAn = gorSnap()), true);
for (const o of ['change', 'click', 'keyup']) document.addEventListener(o, () => setTimeout(gorBak));
