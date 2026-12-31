// Character, World and Capture tabs
'use strict';

// ---------- panel ----------
let sekme = 'karakter',
  alt = 'poz',
  pGrup = 'Standing',
  hGrup = 'Ghost',
  aranan = '',
  elYan = 'LR';
$('hayaletUst').innerHTML =
  `<div class="card g sekme" role="tablist">` +
  `<button class="s" data-s="karakter" role="tab">Character</button>` +
  `<button class="s" data-s="evren" role="tab">World</button>` +
  `<button class="s" data-s="cek" role="tab">Capture</button></div>`;
const buyut = document.createElement('button');
buyut.className = 'coll';
buyut.id = 'buyut';
buyut.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6" /></svg>';
const buyukYap = v => {
  document.body.classList.toggle('buyuk', v);
  buyut.setAttribute('aria-label', v ? 'Smaller panel' : 'Taller panel');
  buyut.setAttribute('aria-expanded', v);
};
buyukYap(false);
buyut.addEventListener('click', () => buyukYap(!document.body.classList.contains('buyuk')));
$('hayaletUst').firstChild.append(buyut, $('collapse'));
$('collapse').setAttribute('aria-label', 'Close panel');
const kart = document.createElement('div');
kart.style.display = 'contents';
$('hayaletUst').after(kart);
const dugme = (a, t, on, x = '') => `<button class="cip${on ? ' on' : ''}" data-a="${a}" ${x}>${t}</button>`,
  secenek = (a, L, v) =>
    `<div class="seg">${L.map(([k, t]) => `<button data-a="${a}" data-v="${k}" class="${k === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
const kaydirici = (id, t, a, b, s, v, br = '') =>
  `<div class="kay"><label for="${id}">${t}</label>` +
  `<output id="${id}_o">${(+v).toFixed(s < 1 ? 2 : 0)}${br}</output>` +
  `<input type="range" id="${id}" min="${a}" max="${b}" step="${s}" value="${v}" data-b="${br}"></div>`;
const gruplar = L => {
  const s = [];
  L.forEach(p => s.includes(p.g) || s.push(p.g));
  return s;
};
function izgara() {
  if (alt === 'poz') {
    const L = aranan
      ? pozlar().filter(p =>
          (p.ad + ' ' + p.g).toLocaleLowerCase('en').includes(aranan.toLocaleLowerCase('en')),
        )
      : pozlar().filter(p => p.g === pGrup);
    return (
      L.map(
        p =>
          `<button class="kart" data-a="poz" data-v="${p.id}" title="${esc(p.ad)}">` +
          `${kResim(p.id, p.id[0] + '-' + p.ad)}<span>${esc(p.ad)}</span>${p.g === 'Mine' ? `<em data-a="pozsil" data-v="${p.id}" title="Delete">×</em>` : ''}</button>`,
      ).join('') || '<p class="not" style="grid-column:1/-1">No poses here.</p>'
    );
  }
  const kl = secili()?.userData.klip?.id;
  return hareketler.list
    .filter(c => c.es !== 2 && c.g === hGrup)
    .map(
      c =>
        `<button class="kart${kl === c.id ? ' on' : ''}" data-a="klip" data-v="${esc(c.id)}" title="${esc(c.ad)}">` +
        `${kResim('h:' + c.id, 'h-' + c.id)}<span>${esc(c.ad)}</span></button>`,
    )
    .join('');
}
const POZ_DUGMELERI = [
  ['ayna', 'Mirror'],
  ['sols', 'Left to right'],
  ['sags', 'Right to left'],
  ['yere', 'Ground feet'],
  ['denge', 'Balance'],
];
const SABITLER = [
  ['elL', 'Left hand'],
  ['elR', 'Right hand'],
  ['ayakL', 'Left foot'],
  ['ayakR', 'Right foot'],
];
const satir = (ic, stil = '') => `<div class="hs"${stil && ` style="${stil}"`}>${ic}</div>`;
const kartKutu = ic => `<div class="card g hk">${ic}</div>`;

function hayaletSecici(g) {
  const L = hepsi();
  const adlar = L.map(x => dugme('sec', esc(x.userData.ad), x === g, `data-v="${x.id}"`)).join('');
  const bolum = secenek(
    'alt',
    [
      ['poz', 'Pose'],
      ['har', 'Motion'],
      ['kem', 'Bone'],
      ['gor', 'Look'],
    ],
    alt,
  );
  return kartKutu(
    satir(adlar + dugme('ekle', '+ Ghost') + (L.length > 1 ? dugme('sil', 'Delete') : '')) +
      `<div style="margin-top:12px">${bolum}</div>`,
  );
}

function pozPanel(u) {
  const araclar = POZ_DUGMELERI.map(([a, t]) => dugme(a, t)).join('');
  const sabit = SABITLER.map(([k, t]) => dugme('pin', t, u.pin[k], `data-v="${k}"`)).join('');
  const grup = gruplar(pozlar()).map(x => dugme('pg', x, x === pGrup && !aranan, `data-v="${x}"`));
  return kartKutu(`<section>
      ${satir(araclar + dugme('tab', 'Stool', u.tabure) + dugme('kaydet', 'Save pose'))}
      <p class="not">Pin (stays in place while you pull):</p>
      ${satir(sabit, 'margin-top:6px')}
    </section>
    <section>
      <input class="txt" id="pAra" placeholder="Search poses" aria-label="Search poses" value="${esc(aranan)}">
      ${satir(grup.join(''))}
      <div class="izg">${izgara()}</div>
    </section>`);
}

function hareketPanel(u) {
  const kl = u.klip,
    c = kl && hareketler.bul(kl.id);
  let oynayan = '';
  if (kl) {
    const ilerler = c.dongu && Math.hypot(...c.hiz) > 0.1;
    oynayan = `<section>
      <p class="kemikAd">${esc(c.ad)}</p>
      ${satir(
        dugme('oyna', kl.oyna ? 'Pause' : 'Play', kl.oyna) +
          dugme('bitir', 'Freeze here') +
          (ilerler ? dugme('ilerle', 'Travel', kl.ilerle) : ''),
        'margin:8px 0',
      )}
      ${kaydirici('kT', 'Time', 0, c.sure.toFixed(2), 0.01, kl.t % c.sure, ' s')}
      ${kaydirici('kH', 'Speed', 0.1, 2, 0.05, kl.hiz, '×')}
    </section>`;
  }
  const grup = gruplar(hareketler.list.filter(c => c.es !== 2));
  return kartKutu(`${oynayan}<section>
      ${satir(grup.map(x => dugme('hg', x, x === hGrup, `data-v="${x}"`)).join(''))}
      <div class="izg">${izgara()}</div>
      <p class="not">Recorded human motion. ${DOKUNMATIK ? 'Tap to play.' : 'Hover to preview.'}</p>
    </section>`);
}

function kemikVeEl(g) {
  const yanlar = [
    ['LR', 'Both hands'],
    ['L', 'Left'],
    ['R', 'Right'],
  ];
  const eller = Object.keys(Motor.EL).map(k => dugme('el', EL_AD[k] || k, 0, `data-v="${k}"`));
  const sinir = Motor.LIM.serbest ? '' : 'checked';
  return kartKutu(`<section>${kemikPanel(g)}</section>
    <section>${secenek('elyan', yanlar, elYan)}${satir(eller.join(''), 'margin-top:8px')}</section>
    <section>
      <label class="tg">Real joint limits<input type="checkbox" id="kSinir" ${sinir}></label>
    </section>`);
}

function katmanSatiri(x) {
  const v = `data-v="${x.id}"`;
  return `<div class="katman"><b data-a="ksec" ${v}>${esc(katAd(x))}</b>${
    dugme('kon', 'Forward', 0, v) +
    dugme('kark', 'Back', 0, v) +
    dugme('ksil', '×', 0, v + ' aria-label="Delete"')
  }</div>`;
}

function evrenPanel() {
  const L = art.children.filter(x => x.userData.art && x.userData.kind !== 'hayalet');
  const bos = '<p class="not">Your drawings and images are listed here. They all reflect in the chrome.</p>';
  const resimEkle = `<label class="cip">+ Image layer<input
    type="file" id="rKat" accept="image/*" multiple hidden></label>`;
  return kartKutu(
    '<div class="ptop" style="margin:0 0 8px">Layers</div>' +
      satir(resimEkle + dugme('cizim', 'Draw') + dugme('deniz', 'Sea life', ambient.visible)) +
      (L.map(katmanSatiri).join('') || bos),
  );
}

const BICIMLER = [
  ['0', 'Screen'],
  ['0.5625', '9:16'],
  ['0.8', '4:5'],
  ['1', '1:1'],
  [String(16 / 9), '16:9'],
];
// 8K needs more graphics memory than phones and tablets have
const KALITELER = [['1080', '1080p'], ['1440', '2K'], ['2160', '4K'], ...(DOKUNMATIK ? [] : [['4320', '8K']])];
const SURELER = [
  ['0', 'Motion length'],
  ['5', '5 s'],
  ['10', '10 s'],
  ['20', '20 s'],
];
const AKICILIK = [
  ['30', '30 fps'],
  ['60', '60 fps'],
];
const KUNYE = `<p class="not">Skeleton: “Skeleton” by Diego Luján García,
  <a href="https://creativecommons.org/licenses/by/4.0/deed.en" target="_blank" rel="noopener">CC BY 4.0</a>,
  modified. Motion: CMU Graphics Lab Motion Capture Database
  (mocap.cs.cmu.edu; NSF EIA-0196217) and Mixamo. All:
  <a href="https://github.com/justssu/ghost-studio/blob/main/LICENSES.md"
    target="_blank" rel="noopener">licenses</a>.</p>`;

function cekPanel() {
  const proje = `<label class="cip">Open project<input
    type="file" id="pAc" accept=".json" hidden></label>`;
  return (
    kartKutu(`<section>
      <div class="lab">Format</div>${secenek('or', BICIMLER, String(kadraj || 0))}
    </section>
    <section>
      <div class="lab">Image quality</div>${secenek('kalF', KALITELER, String(cikti.foto))}
      <button class="bas" data-a="foto" style="margin-top:12px">Save image (PNG)</button>
      <p class="not" id="fDur"></p>
    </section>
    <section>
      <div class="lab">Video quality</div>${secenek('kalV', KALITELER, String(cikti.video))}
      <div class="lab">Video length</div>${secenek('sure', SURELER, String(cikti.sure))}
      <div class="lab">Frame rate</div>${secenek('fps', AKICILIK, String(cikti.fps))}
      <label class="tg" style="margin:12px 0">Orbit the camera<input
        type="checkbox" id="cDon" ${cikti.don ? 'checked' : ''}></label>
      <button class="bas" data-a="video">Save video (MP4)</button>
      <p class="not" id="cDur"></p>
    </section>`) +
    kartKutu(
      satir(dugme('yeni', 'New scene') + dugme('indir', 'Download project') + proje) +
        '<p class="not">Your work is saved in this browser automatically.</p>' +
        KUNYE,
    )
  );
}

const gorKart = new Set();
let acikSekme = '';
function ciz() {
  if (acikSekme !== sekme + alt) {
    acikSekme = sekme + alt;
    for (const f of ['fly', 'matFly', 'bgFly']) $(f)?.classList.remove('on');
  } // keep open popups from leaking into another section
  document.body.classList.toggle('cek', sekme === 'cek');
  document.querySelectorAll('.sekme .s').forEach(b => {
    b.classList.toggle('on', b.dataset.s === sekme);
    b.setAttribute('aria-selected', b.dataset.s === sekme);
  });
  const g = secili(),
    u = g?.userData,
    hs = selected?.userData.kind === 'hayalet',
    kr = selected?.userData.kind === 'resim';
  $('bgCard').classList.toggle('gizli', sekme !== 'evren');
  $('sceneCard').classList.toggle('gizli', sekme !== 'evren');
  $('drawCard').classList.toggle('gizli', sekme !== 'evren');
  $('ctrlCard').classList.toggle(
    'gizli',
    kr || (hs ? !(sekme === 'karakter' && alt === 'gor') : sekme !== 'evren'),
  );
  $('ctrlCard').querySelector('.ptop').textContent = hs ? 'Ghost look' : 'Selected object';
  $('rgbCard').classList.toggle('gizli', !(sekme === 'karakter' && alt === 'gor'));
  $('selInfo').hidden = true;
  let h;
  if (sekme === 'karakter') {
    h = hayaletSecici(g);
    if (g && alt === 'poz') h += pozPanel(u);
    if (g && alt === 'har') h += hareketPanel(u);
    if (g && alt === 'kem') h += kemikVeEl(g);
  } else h = sekme === 'evren' ? evrenPanel() : cekPanel();

  const y = $('panel').scrollTop,
    od = document.activeElement?.id,
    sel = document.activeElement?.selectionStart;
  kart.innerHTML = h;
  $('panel').scrollTop = y;
  if (od === 'pAra' && $('pAra')) {
    $('pAra').focus();
    $('pAra').setSelectionRange(sel, sel);
  }
  paintAll();
  kIste();
  onizle = null;
}
const KTUR = { stroke: 'Drawing', text: 'Text', model: '3D model', resim: 'Image' },
  katAd = x =>
    x.userData.ad ||
    (x.userData.kind === 'text'
      ? 'Text: ' + x.userData.text
      : KTUR[x.userData.kind] ||
        document.querySelector(`#fly [data-shape="${x.userData.kind}"]`)?.textContent ||
        'Object');
function kemikPanel(g) {
  const u = g.userData,
    sc = `<select class="sec" id="kSec" aria-label="Pick a bone"><option value="-1">Pick a bone (${KEMIKLER.length} parts)</option>${KEMIKLER.map(
      (k, i) => [k[0], i],
    )
      .sort((a, b) => a[0].localeCompare(b[0], 'en'))
      .map(([a, i]) => `<option value="${i}" ${i === secKemik ? 'selected' : ''}>${esc(a)}</option>`)
      .join('')}</select>`;
  if (secKemik < 0)
    return sc + '<p class="not">Click a bone on the ghost; its name and angles appear here.</p>';
  const j = EKLEMLER[kemikEklem[secKemik]],
    f = j.slice(0, 2),
    S = j.slice(-1),
    kg = Motor.kayGrup(j);
  let h =
    sc +
    `<p class="kemikAd" style="margin-top:12px">${esc(KEMIKLER[secKemik][0])}</p><p class="kemikLat">${esc(KEMIKLER[secKemik][1])}</p>`;
  if (/^(th|ix|mi|ri|pi)[1-3T][LR]$/.test(j))
    return (
      h +
      kaydirici(
        'kP',
        PARMAK[f] + ' curl',
        0,
        100,
        1,
        100 * (u.P['kiv' + S] || Motor.kivOf('rahat'))[PS.indexOf(f)],
        '%',
      )
    );
  if (kg) {
    const [k, s] = kg;
    h +=
      `<div class="lab">${(s === 'L' ? 'Left: ' : s === 'R' ? 'Right: ' : '') + Motor.KAY[k][0]}</div>` +
      Motor.KAY[k][1]
        .map((x, i) => kaydirici('kA' + i, x[0], x[2], x[3], 1, Motor.kayOku(u.P, k, s, i), '°'))
        .join('');
  }
  return h;
}
function kemikSec(i, sessiz) {
  secKemik = i;
  if (sekme === 'karakter' && alt === 'kem') ciz();
  else if (!sessiz) {
    sekme = 'karakter';
    alt = 'kem';
    ciz();
  }
}
function degistir(g, fn) {
  if (!g) return;
  islem([g], () => {
    const u = g.userData;
    cozul(g);
    const P = Motor.kopya(u.gecis?.B || u.P),
      A = Motor.kopya(u.P),
      Q = fn(P) || P;
    u.gecis = { A, B: Q, t: 0, sure: 0.3 };
  });
}
const elVer = (P, S, k) => {
  Motor.parmak(P, S, k);
  P['kiv' + S] = Motor.kivOf(k);
};
const EYLEMLER = {
  sec: v => {
    select(art.getObjectById(+v));
  },
  ekle: () => {
    ekle();
  },
  sil: () => {
    const g = secili();
    if (g) {
      removeObj(g);
      aktif = null;
      select(secili());
      degisti();
    }
  },
  alt: v => {
    alt = v;
    if (v === 'gor' && secili()) select(secili());
    ciz();
    $('panel').scrollTop = 0;
  },
  pg: v => {
    pGrup = v;
    aranan = '';
    ciz();
  },
  hg: v => {
    hGrup = v;
    ciz();
  },
  poz: v => {
    const [P, P2, t] = uret(v);
    pozVer(secili(), P, P2, { tabure: t ? tabureBul(P) : null });
    ciz();
  },
  klip: v => {
    klipVer(secili(), v);
    ciz();
  },
  pozsil: v => {
    const z = +v.slice(1),
      b = benim.find(b => b.z === z);
    benim = benim.filter(b => b.z !== z);
    pozYaz();
    history.push({
      type: 'is',
      geri: () => {
        benim.push(b);
        pozYaz();
        ciz();
      },
      ileri: () => {
        benim = benim.filter(x => x !== b);
        pozYaz();
        ciz();
      },
    });
    ciz();
  },
  ayna: () =>
    degistir(secili(), P => {
      const Q = Motor.ayna(P);
      Q.p[0] = P.p[0];
      [Q.kivL, Q.kivR] = [P.kivR, P.kivL];
      return Q;
    }),
  sols: () =>
    degistir(secili(), P => {
      const Q = Motor.kopyaYan(P, 'L') || P;
      Q.kivL = P.kivL;
      Q.kivR = P.kivL;
      return Q;
    }),
  sags: () =>
    degistir(secili(), P => {
      const Q = Motor.kopyaYan(P, 'R') || P;
      Q.kivL = Q.kivR = P.kivR;
      return Q;
    }),
  yere: () => degistir(secili(), P => Motor.yereBas(P) || P),
  denge: () => degistir(secili(), P => Motor.oturt(P, 40) || P),
  tab: () => {
    const g = secili();
    islem([g], () => tabureKoy(g, g.userData.tabure ? null : tabureBul(g.userData.P)));
    ciz();
  },
  kaydet: () => {
    const g = secili(),
      u = g.userData,
      es = u.cift && hepsi().find(x => x !== g && x.userData.cift === u.cift);
    benim.unshift({
      z: Date.now(),
      ad: 'My pose ' + (benim.length + 1),
      P: yaz(u.P),
      P2: es ? yaz(es.userData.P) : null,
      tab: !!u.tabure,
    });
    pozYaz();
    pGrup = 'Mine';
    aranan = '';
    ciz();
    toast('Pose saved under Mine', 2200);
  },
  pin: v => pinle(secili(), v),
  oyna: () => {
    const k = secili().userData.klip;
    k.oyna = !k.oyna;
    ciz();
  },
  ilerle: () => {
    const k = secili().userData.klip;
    k.ilerle = !k.ilerle;
    ciz();
  },
  bitir: () => {
    const g = secili(),
      k = g.userData.klip,
      L = hepsi().filter(x => x.userData.klip === k);
    islem(L, () =>
      L.forEach(x => {
        x.userData.klip = null;
        x.userData.gecis = null;
      }),
    );
    ciz();
  },
  elyan: v => {
    elYan = v;
    ciz();
  },
  el: v =>
    degistir(secili(), P => {
      for (const S of elYan) elVer(P, S, v);
    }),
  cizim: () => setTool('draw'),
  deniz: () => {
    setSeaLife(!ambient.visible);
    degisti();
    ciz();
  },
  ksec: v => {
    setTool('select');
    select(art.getObjectById(+v));
  },
  kon: v => katman(art.getObjectById(+v), 1),
  kark: v => katman(art.getObjectById(+v), -1),
  ksil: v => {
    removeObj(art.getObjectById(+v));
    degisti();
    ciz();
  },
  or: v => {
    kadraj = +v || null;
    ciz();
  },
  kalF: v => {
    cikti.foto = +v;
    ciz();
  },
  kalV: v => {
    cikti.video = +v;
    ciz();
  },
  sure: v => {
    cikti.sure = +v;
    ciz();
  },
  fps: v => {
    cikti.fps = +v;
    ciz();
  },
  foto: () => fotoKaydet(),
  video: () => (cikti.is ? (cikti.dur = true) : videoKaydet()),
  yeni: () => yeniSahne(),
  indir: () => projeIndir(),
};
const pozYaz = () => {
  try {
    localStorage.setItem('ghost-poses', JSON.stringify(benim));
  } catch {
    toast('The browser did not allow saving.');
  }
};
kart.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || (cikti.is && b.dataset.a !== 'video')) return;
  e.stopPropagation();
  EYLEMLER[b.dataset.a]?.(b.dataset.v);
  if (b.tagName === 'BUTTON') b.blur?.();
});
$('hayaletUst').addEventListener('click', e => {
  const s = e.target.closest('.s')?.dataset.s;
  if (s) git(s);
});
function git(s) {
  sekme = s;
  if (s === 'karakter' && state.tool !== 'poz') setTool('poz');
  if (s !== 'evren' && ['draw', 'shape', 'text'].includes(state.tool)) setTool('poz');
  ciz();
  $('panel').scrollTop = 0;
}
const onizleBirak = () => {
  if (onizle?.el.isConnected) onizle.el.src = onizle.ilk;
};
kart.addEventListener('pointerover', e => {
  if (e.pointerType === 'touch') return; // a scrolling finger is not a hover
  const b = e.target.closest('.kart[data-a=klip]');
  if (!b) {
    onizle = null;
    return;
  }
  const im = b.querySelector('img');
  if (im && onizle?.el !== im) {
    onizleBirak();
    onizle = { el: im, ilk: im.src, c: hareketler.bul(b.dataset.v), t: 0 };
  }
});
kart.addEventListener('pointerleave', () => {
  onizleBirak();
  onizle = null;
});
let kayOnce = null;
kart.addEventListener('input', e => {
  const t = e.target,
    g = secili(),
    u = g?.userData,
    o = $(t.id + '_o');
  if (o) o.textContent = (+t.value).toFixed(+t.step < 1 ? 2 : 0) + t.dataset.b;
  if (t.id === 'pAra') {
    aranan = t.value;
    const z = kart.querySelector('.izg');
    z.innerHTML = izgara();
    kIste();
  } else if (t.id === 'kT') {
    u.klip.oyna = false;
    u.klip.t = +t.value;
  } else if (t.id === 'kH') u.klip.hiz = +t.value;
  else if (/^kA\d|^kP$/.test(t.id)) {
    if (!kayOnce) {
      kayOnce = durumAl(g);
      cozul(g);
      u.gecis = null;
    }
    const P = Motor.kopya(u.P),
      j = EKLEMLER[kemikEklem[secKemik]];
    if (t.id === 'kP') {
      const S = j.slice(-1),
        k = (P['kiv' + S] || Motor.kivOf('rahat')).slice();
      k[PS.indexOf(j.slice(0, 2))] = t.value / 100;
      P['kiv' + S] = k;
      Motor.kivrim(P, S, k);
    } else {
      const [k, s] = Motor.kayGrup(j);
      Motor.kayYaz(P, k, s, +t.id.slice(2), +t.value);
    }
    koy(g, P);
  }
});
kart.addEventListener('change', e => {
  const t = e.target,
    g = secili();
  if (kayOnce && /^kA\d|^kP$/.test(t.id)) {
    const a = kayOnce,
      b = durumAl(g);
    kayOnce = null;
    history.push({
      type: 'is',
      geri: () => {
        durumKoy(g, a);
        ciz();
      },
      ileri: () => {
        durumKoy(g, b);
        ciz();
      },
    });
    degisti();
  } else if (t.id === 'kSec') kemikSec(+t.value);
  else if (t.id === 'kSinir') Motor.LIM.serbest = !t.checked;
  else if (t.id === 'cDon') cikti.don = t.checked;
  else if (t.id === 'rKat') {
    [...t.files].forEach(f => resimKat(f));
  } else if (t.id === 'pAc' && t.files[0]) projeAc(t.files[0]);
});
