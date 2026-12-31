// Autosave and project file
'use strict';

// ---------- storage ----------
let kirli = false,
  kirliT = 0,
  hazir = false;
const degisti = () => {
  kirli = true;
  kirliT = performance.now();
  uyan();
};
for (const n of ['pointerup', 'keyup', 'input', 'change']) addEventListener(n, () => degisti(), true);
const xfYaz = g => ({ p: g.position.toArray(), q: g.quaternion.toArray(), s: g.scale.toArray() }),
  xfOku = (g, x) => {
    g.position.fromArray(x.p);
    g.quaternion.fromArray(x.q);
    g.scale.fromArray(x.s);
  };
const duzle = o =>
  o && o.isVector3
    ? { x: o.x, y: o.y, z: o.z }
    : Array.isArray(o)
      ? o.map(duzle)
      : o && typeof o === 'object' && Object.getPrototypeOf(o) === Object.prototype
        ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, duzle(v)]))
        : o;
const vekle = o =>
  Array.isArray(o)
    ? o.map(vekle)
    : o && typeof o === 'object' && Object.getPrototypeOf(o) === Object.prototype
      ? 'x' in o && 'y' in o && 'z' in o
        ? new THREE.Vector3(o.x, o.y, o.z)
        : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, vekle(v)]))
      : o;
function durum() {
  const kl = [];
  const no = k => {
    let i = kl.indexOf(k);
    if (i < 0) i = kl.push(k) - 1;
    return i;
  };
  return {
    v: 1,
    hayalet: hepsi().map(g => {
      const u = g.userData,
        h = durumAl(g);
      return {
        ad: u.ad,
        P: yaz(h.P),
        params: { ...u.params },
        xf: xfYaz(g),
        pin: { ...u.pin },
        cift: u.cift,
        esNo: u.esNo,
        tabure: u.tabure,
        klip: u.klip ? no(u.klip) : -1,
      };
    }),
    klipler: kl.map(({ f, ...k }) => ({ ...k, kay: [...k.kay] })),
    secili: hepsi().indexOf(secili()),
    nesne: art.children
      .filter(g => g.userData.art && g.userData.kind !== 'hayalet')
      .map(g => {
        const u = g.userData,
          m = g.children[0],
          o = { kind: u.kind, params: u.params && { ...u.params }, xf: xfYaz(g), still: !!u.still };
        if (u.kind === 'resim') {
          o.blob = u.blob;
          o.ad = u.ad;
        } else if (u.stroke) o.stroke = duzle(u.stroke);
        else if (u.kind === 'text') o.text = u.text;
        else if (u.kind === 'model' || u.kind === 'blob') {
          o.poz = m.geometry.attributes.position.array.slice();
          o.ix = m.geometry.index ? Uint32Array.from(m.geometry.index.array) : null;
        }
        return o;
      }),
    arka: {
      tema: temaAdi(),
      ust: $('bgTop').value,
      alt: $('bgBot').value,
      medya: medya && { ...medya, wrap: !!media?.wrap },
    },
    sahne: {
      mirror: $('mirror').checked,
      grid: $('grid').checked,
      bloom: $('bloom').checked,
      ca: $('s_ca').value,
      rgbS: $('s_rgbS').value,
      rgbA: $('s_rgbA').value,
      rgbM: rgbMod,
      exp: $('s_exp').value,
      deniz: ambient.visible,
    },
    kam: { t: controls.gT.toArray(), q: controls.gQ.toArray(), d: controls.gD },
    cik: { foto: cikti.foto, video: cikti.video, sure: cikti.sure, fps: cikti.fps, don: cikti.don, kadraj, surum: 3 },
  };
}
async function yukle(D) {
  select(null);
  for (const g of [...art.children]) art.remove(g);
  history.length = 0;
  const kl = (D.klipler || []).map(k => ({ ...k }));
  for (const h of D.hayalet) {
    const g = yap({ P: oku(h.P), params: h.params, ad: h.ad }),
      u = g.userData;
    xfOku(g, h.xf);
    Object.assign(u, { pin: h.pin || {}, cift: h.cift, esNo: h.esNo });
    tabureKoy(g, h.tabure);
    const k = kl[h.klip];
    if (k && hareketler.bul(k.id)) u.klip = k;
    art.add(g);
    ciftNo = Math.max(ciftNo, h.cift || 0);
  }
  for (const o of D.nesne || [])
    try {
      let g;
      if (o.kind === 'resim') g = resimNesne(await resimOku(o.blob), o.blob, o.ad);
      else {
        let ge;
        if (o.poz) {
          ge = new THREE.BufferGeometry();
          ge.setAttribute('position', new THREE.BufferAttribute(o.poz, 3));
          if (o.ix) ge.setIndex(new THREE.BufferAttribute(o.ix, 1));
          ge.computeVertexNormals();
        } else
          ge = o.stroke
            ? new THREE.BufferGeometry()
            : o.kind === 'text'
              ? textGeometry(o.text)
              : SHAPES[o.kind]();
        g = wrap(new THREE.Mesh(ge, makeMaterial(o.params)), o.kind, o.params);
        const u = g.userData;
        u.born = -10;
        u.still = o.still;
        if (o.stroke) {
          u.stroke = vekle(o.stroke);
          u.spin = 0;
          regenStroke(g);
        }
        if (o.kind === 'text') {
          u.text = o.text;
          u.spin = 0;
          u.bbox = ge.boundingBox.getSize(new THREE.Vector3());
        }
        if (o.kind === 'model') u.spin = 0;
        if (ge.userData.path) {
          u.path = ge.userData.path;
          u.R = ge.userData.R;
        }
      }
      xfOku(g, o.xf);
      art.add(g);
    } catch (e) {
      console.warn('could not open object', o.kind, e);
    }
  const A = D.arka || {};
  if (A.ust) {
    $('bgTop').value = A.ust;
    $('bgBot').value = A.alt;
  }
  if (A.tema === 'Custom') customBg();
  else if (THEMES[A.tema]) {
    document.querySelector(`#bgs [data-bg="${A.tema}"]`)?.click();
  }
  if (A.medya) await (A.medya.tur === 'video' ? videoArka : resimArka)(A.medya.blob, A.medya.wrap);
  const S = D.sahne || {};
  for (const k of ['mirror', 'grid', 'bloom'])
    if (k in S && $(k).checked !== S[k]) {
      $(k).checked = S[k];
      $(k).dispatchEvent(new Event('change'));
    }
  for (const k of ['ca', 'rgbS', 'rgbA', 'exp'])
    if (S[k]) {
      $('s_' + k).value = S[k];
      $('s_' + k).dispatchEvent(new Event('input'));
    }
  if (S.rgbM) rgbKur(S.rgbM);
  setSeaLife(!!S.deniz);
  if (D.kam) {
    controls.gT.fromArray(D.kam.t);
    controls.gQ.fromArray(D.kam.q);
    controls.gD = D.kam.d;
    controls.target.copy(controls.gT);
    controls.q.copy(controls.gQ);
    controls.d = controls.gD;
  }
  if (D.cik) {
    const { kadraj: k, surum, kalite, ...c } = D.cik; // older saves hold one lower quality for both: start at the best
    Object.assign(cikti, c);
    kadraj = k;
  }
  aktif = hepsi()[D.secili] || hepsi()[0] || null;
  if (aktif) select(aktif);
  yImza = '-';
  ciz();
}
const db = () =>
  new Promise((ok, no) => {
    const r = indexedDB.open('ghost-studio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('k');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
const dbIs = async (m, f) => {
  const d = await db();
  try {
    return await new Promise((ok, no) => {
      const t = d.transaction('k', m),
        r = f(t.objectStore('k'));
      t.oncomplete = () => ok(r.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  } finally {
    d.close();
  }
};
let medyaYazili = null;
let kayitta = false,
  kayitHata = false;
async function sakla() {
  if (!hazir || kayitta || cikti.is) return;
  kayitta = true;
  kirli = false;
  try {
    const d = durum(),
      b = d.arka.medya?.blob;
    if (b) {
      // a background video can be large: it is written once, not at every change
      if (b !== medyaYazili) await dbIs('readwrite', s => s.put(b, 'medya'));
      medyaYazili = b;
      delete d.arka.medya.blob;
    }
    await dbIs('readwrite', s => s.put(d, 'otomatik'));
  } catch (e) {
    console.warn('autosave', e);
    if (!kayitHata) {
      kayitHata = true;
      toast('Autosave is not working. Download the project to keep it.');
    }
  }
  kayitta = false;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && kirli) sakla();
});
const b64 = b =>
  new Promise(r => {
    const f = new FileReader();
    f.onload = () => r(f.result);
    f.readAsDataURL(b);
  });
async function paketle(o) {
  if (o instanceof Blob) return { __b: await b64(o) };
  if (o instanceof Float32Array || o instanceof Uint32Array)
    return { __t: o instanceof Float32Array ? 'f' : 'u', d: (await b64(new Blob([o]))).split(',')[1] || '' };
  if (Array.isArray(o)) return Promise.all(o.map(paketle));
  if (o && typeof o === 'object')
    return Object.fromEntries(
      await Promise.all(Object.entries(o).map(async ([k, v]) => [k, await paketle(v)])),
    );
  return o;
}
const cozB = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function acPaket(o) {
  if (o?.__b) {
    const [h, d] = o.__b.split(',');
    return new Blob([cozB(d)], { type: h.match(/:(.*?);/)?.[1] || '' });
  }
  if (o?.__t) {
    const b = cozB(o.d).buffer;
    return o.__t === 'f' ? new Float32Array(b) : new Uint32Array(b);
  }
  if (Array.isArray(o)) return o.map(acPaket);
  if (o && typeof o === 'object')
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, acPaket(v)]));
  return o;
}
async function projeIndir() {
  indir(new Blob([JSON.stringify(await paketle(durum()))], { type: 'application/json' }), damga() + '.json');
  toast('Project downloaded.', 2500);
}
async function projeAc(f) {
  try {
    const D = acPaket(JSON.parse(await f.text()));
    if (!D.hayalet) throw new Error('This is not a ghost project.');
    await yukle(D);
    degisti();
    toast('Project opened.', 2500);
  } catch (e) {
    toast('Could not open project: ' + (e.message || e));
  }
}
let onceki = null;
async function yeniSahne() {
  onceki = durum();
  await yukle({ hayalet: [], nesne: [] });
  ekle({ sessiz: true });
  select(secili());
  controls.home();
  history.push({
    type: 'is',
    geri: () => {
      const o = onceki;
      yukle(o);
    },
    ileri: () => {},
  });
  degisti();
  ciz();
  toast('New scene. Undo brings the old one back.', 3500);
}

$('selMatBtn').after($('selMatFly')); // materials are always visible inside the panel
