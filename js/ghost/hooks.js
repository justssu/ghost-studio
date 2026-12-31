// Connects the studio and the ghost
'use strict';

// ---------- functions the studio calls ----------
let listeImza = '';
hayalet = {
  bas,
  oyna,
  birak,
  vazgec,
  yansit,
  medyaCevre,
  degisti,
  tutuyor: () => !!tut,
  mesgul: () => cikti.is,
  canli,
  aynaYenile,
  cizildi: aydinOku,
  isaret(yeni) {
    // the markers are drawn together with the scene, or when the mouse has moved
    if (!yeni && !fareYeni) return;
    fareYeni = false;
    isaretler();
  },
  sakla: () => hazir && sakla(),
  yenidenKur() {
    aydinBuf();
    aydinF = null;
    for (const [g] of aynalar) aynaSil(g);
    aynaCiz(aynaOrtak, yMerkez());
    for (const g of hepsi()) g.userData.H.sk.boneTexture.needsUpdate = true;
  },
  arac(t) {
    if (['draw', 'shape', 'text'].includes(t)) {
      if (sekme !== 'evren') {
        sekme = 'evren';
        ciz();
      }
    } else if (t === 'poz') {
      if (sekme === 'evren') {
        sekme = 'karakter';
        ciz();
      }
      queueMicrotask(() => {
        if (!selected && secili()) select(secili());
      });
    }
  },
  secildi(g) {
    if (g?.userData.kind === 'hayalet') aktif = g;
    queueMicrotask(ciz);
  },
  cogalt(g) {
    const u = g.userData;
    if (u.kind === 'hayalet') {
      const y = yap({ P: Motor.kopya(u.P), params: u.params, olcek: g.scale.x });
      y.position.copy(g.position).add(new THREE.Vector3(2.2, 0, 0).applyQuaternion(controls.gQ).setY(0));
      y.quaternion.copy(g.quaternion);
      tabureKoy(y, u.tabure);
      if (u.klip && !u.esNo) y.userData.klip = { ...u.klip, kay: [...u.klip.kay] };
      art.add(y);
      history.push({ type: 'add', obj: y });
      select(y);
      degisti();
      return true;
    }
    if (u.kind === 'resim') {
      resimOku(u.blob).then(i => {
        const y = resimNesne(i, u.blob, u.ad);
        xfOku(y, xfYaz(g));
        y.position.add(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion));
        art.add(y);
        history.push({ type: 'add', obj: y });
        select(y);
        degisti();
      });
      return true;
    }
    return false;
  },
  tus(e) {
    if (e.code === 'Space' && state.tool === 'poz' && !e.metaKey) {
      e.preventDefault();
      const k = secili()?.userData.klip;
      if (k && !e.repeat) {
        k.oyna = !k.oyna;
        ciz();
      }
      return true;
    }
    return false;
  },
  guncelle(dt, t, disa) {
    kareNo++;
    ilerlet(dt);
    damlat(dt);
    if (disa) return;
    aydinBak(t);
    kIsle();
    lookIsle();
    yansiBak(t);
    const im = art.children
      .filter(g => g.userData.art)
      .map(g => g.id)
      .join();
    if (im !== listeImza) {
      listeImza = im;
      if (sekme !== 'cek') ciz();
    }
    const k = secili()?.userData.klip;
    if (k?.oyna && $('kT') && document.activeElement !== $('kT') && kareNo % 6 === 0) {
      const c = hareketler.bul(k.id);
      $('kT').value = k.t % c.sure;
      $('kT_o').textContent = (k.t % c.sure).toFixed(2) + ' s';
      $('kT').style.setProperty('--v', `calc(5px + ${(k.t % c.sure) / c.sure} * (100% - 10px))`);
    }
    if (kirli && performance.now() - kirliT > 1200 && !tut) sakla();
  },
  async basla() {
    let D = null;
    try {
      D = await dbIs('readonly', s => s.get('otomatik'));
      const m = D?.arka?.medya;
      if (m && !m.blob) {
        m.blob = await dbIs('readonly', s => s.get('medya'));
        if (m.blob) medyaYazili = m.blob;
        else delete D.arka.medya;
      }
    } catch {
      /* first launch */
    }
    // every ghost shader is built and drawn once behind the loading cover: no freeze later.
    // Phones only wait for the looks in this scene; the others follow in the background
    const gerek = new Set((D?.hayalet?.length ? D.hayalet.map(h => tamamla({ ...h.params })) : [PRESETS.Chrome]).map(turu));
    for (const t in TUR) {
      if (DOKUNMATIK && !gerek.has(t)) continue;
      await turIsit(t, iskeletGeo);
      turGoster(t);
      await new Promise(r => setTimeout(r));
    }
    await aynaIsit();
    if (D?.hayalet?.length)
      try {
        await yukle(D);
      } catch (e) {
        console.warn('could not open the save', e);
        D = null;
      }
    if (!D?.hayalet?.length) {
      ekle({ sessiz: true });
      select(secili());
    }
    setTool('poz');
    select(secili());
    ciz();
    hazir = true;
    if (DOKUNMATIK) sonucGeri();
    (async () => {
      if (DOKUNMATIK) await bekle(1500); // the first touches come first
      for (const t in TUR) await turIsit(t, iskeletGeo);
      for (const t in TUR) await turIsit(t); // drawings and shapes
    })();
  },
};
