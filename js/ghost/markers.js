// On-screen markers
'use strict';

// ---------- on-screen markers (never exported) ----------
const cv = document.createElement('canvas');
cv.id = 'tutCv';
canvas.after(cv);
const cx = cv.getContext('2d');
let kadraj = null; // {a: aspect} or null
const kadrajKutu = () => {
  if (!kadraj) return { w: innerWidth * gorus.s, h: innerHeight * gorus.s };
  const h = Math.min(gorus.h * 0.94, (gorus.w * 0.94) / kadraj);
  return { w: h * kadraj, h };
};
function isaretler() {
  const r = DPR;
  if (cv.width !== Math.round(innerWidth * r) || cv.height !== Math.round(innerHeight * r)) {
    cv.width = Math.round(innerWidth * r);
    cv.height = Math.round(innerHeight * r);
  }
  cx.setTransform(r, 0, 0, r, 0, 0);
  cx.clearRect(0, 0, innerWidth, innerHeight);
  if (uiOff) return;
  if (sekme === 'cek' && kadraj) {
    const k = kadrajKutu(),
      x = gorus.x - k.w / 2,
      y = gorus.y - k.h / 2;
    cx.fillStyle = 'rgba(8,8,12,.62)';
    cx.beginPath();
    cx.rect(0, 0, innerWidth, innerHeight);
    cx.rect(x, y, k.w, k.h);
    cx.fill('evenodd');
    cx.strokeStyle = 'rgba(255,255,255,.8)';
    cx.lineWidth = 1.5;
    cx.strokeRect(x, y, k.w, k.h);
    return;
  }
  if (state.tool !== 'poz' || sekme === 'cek') {
    canvas.dataset.uz = '';
    return;
  }
  if (fare && !tut) {
    setRay(fare.e);
    uzer = document.elementFromPoint(fare.x, fare.y) === canvas ? bak(fare.x, fare.y, fare.e) : null;
    canvas.style.cursor = uzer ? 'grab' : 'default';
  } else if (tut) canvas.style.cursor = 'grabbing';
  const g = selected?.userData.kind === 'hayalet' ? selected : null,
    H = tut && !tut.bos ? tut : uzer;
  const daire = (s, a, dolu, ren = '#fff') => {
    cx.beginPath();
    cx.arc(s.x, s.y, a, 0, 7);
    cx.fillStyle = dolu;
    cx.fill();
    cx.lineWidth = 1.5;
    cx.strokeStyle = ren;
    cx.stroke();
  };
  if (g) {
    const u = g.userData,
      h = halka(g);
    if (onde(g, [u.W.p[0][0], 0, u.W.p[0][2]])) {
      const z = H?.g === g && H.zemin;
      for (const [w, c] of [
        [4, 'rgba(0,0,0,.35)'],
        [z === 'tasi' ? 3 : 1.6, z === 'tasi' ? '#fff' : 'rgba(255,255,255,.6)'],
      ]) {
        cx.beginPath();
        h.L.forEach((s, i) => (i ? cx.lineTo(s.x, s.y) : cx.moveTo(s.x, s.y)));
        cx.closePath();
        cx.lineWidth = w;
        cx.strokeStyle = c;
        cx.stroke();
      }
      daire(h.top, z === 'don' ? 8 : 6, '#fff', 'rgba(0,0,0,.6)');
    }
    for (const n of NOKTA) {
      const p = yer(u.W, n);
      if (!onde(g, p)) continue;
      const s = ekran(g, p),
        b = H && H.g === g && H.k === n[0] && H.S === n[1],
        pin = u.pin[n[0] + n[1]];
      daire(
        s,
        b ? 7.5 : pin ? 6.5 : 4.5,
        pin ? '#ffcf4a' : b ? '#fff' : 'rgba(255,255,255,.55)',
        'rgba(0,0,0,.65)',
      );
    }
  }
  if (H && H.k) {
    const u = H.g.userData,
      yan = H.S === 'L' ? 'Left ' : H.S === 'R' ? 'Right ' : '',
      p = tut
        ? tut.n
          ? yer(u.W, tut.n)
          : V.add(
              u.W.p[kemikEklem[H.kemik]],
              V.qr(u.W.Q[kemikEklem[H.kemik]], V.sub(orta[H.kemik], Motor.M.rest[kemikEklem[H.kemik]])),
            )
        : H.at,
      s = ekran(H.g, p);
    const a = H.kemik >= 0 && !H.n ? KEMIKLER[H.kemik][0] : yan + NOKTA_AD[H.k],
      b =
        H.kemik >= 0 && !H.n
          ? KEMIKLER[H.kemik][1]
          : (H.k === 'el' || H.k === 'ayak') && !tut
            ? (DOKUNMATIK ? 'double tap: pin' : 'double click: pin')
            : '';
    cx.font = '700 13px Manrope,sans-serif';
    const w1 = cx.measureText(a).width;
    cx.font = '500 12px Manrope,sans-serif';
    const w = Math.max(w1, b ? cx.measureText(b).width : 0) + 20,
      hh = b ? 42 : 27,
      x = sinirla(s.x + 16, 8, innerWidth - w - 8),
      y = sinirla(s.y - hh - 10, 8, innerHeight - hh - 8);
    cx.fillStyle = 'rgba(20,20,26,.9)';
    cx.beginPath();
    cx.roundRect(x, y, w, hh, 9);
    cx.fill();
    cx.fillStyle = '#fff';
    cx.font = '700 13px Manrope,sans-serif';
    cx.fillText(a, x + 10, y + 18);
    if (b) {
      cx.fillStyle = '#b9bcc4';
      cx.font = '500 12px Manrope,sans-serif';
      cx.fillText(b, x + 10, y + 34);
    }
  }
}
