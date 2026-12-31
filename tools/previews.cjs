// Draws the small pictures of the poses, motions, looks and backgrounds with the studio itself.
// Run it again after adding or changing one of them:  node tools/previews.cjs  (needs the playwright package)
// A pose, look or background without a file still works: the page then draws its picture itself.
'use strict';
const fs = require('fs'),
  path = require('path'),
  http = require('http'),
  { chromium } = require('playwright');

const KOK = path.join(__dirname, '..'),
  KUTUP = process.env.LIBS; // optional: a node_modules folder to use instead of the CDN
const TIP = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };

(async () => {
  const srv = http
    .createServer((q, r) => {
      const y = decodeURIComponent(q.url.split('?')[0]);
      if (y === '/data/previews.js') return r.writeHead(200, { 'content-type': TIP['.js'] }).end(''); // draw all of them
      fs.readFile(path.join(KOK, y === '/' ? 'index.html' : y), (e, d) =>
        e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TIP[path.extname(y || '.html')] || TIP['.html'] }).end(d),
      );
    })
    .listen(0);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    p = await b.newPage({ viewport: { width: 480, height: 320 } });
  if (KUTUP)
    await p.route(/cdn\.jsdelivr\.net/, r => {
      const m = r.request().url().match(/npm\/([^@]+)@[^/]+\/(.*)/);
      r.fulfill({ path: path.join(KUTUP, m[1], m[2]), contentType: TIP['.js'], headers: { 'access-control-allow-origin': '*' } });
    });
  await p.goto(`http://localhost:${srv.address().port}/`);
  await p.waitForFunction(() => document.getElementById('load')?.style.opacity === '0', null, { timeout: 300000 });
  const L = await p.evaluate(async () => {
    for (const t in TUR) await turIsit(t, iskeletGeo);
    renderer.setAnimationLoop(null);
    while (thumbIs || lookCizer || kCizer) await new Promise(r => setTimeout(r, 20));
    const L = { poses: {}, looks: {}, backgrounds: {} };
    const koy = async (tur, ad, u) => {
      const f = resimAd(ad);
      if (L[tur][f]) throw new Error('two ' + tur + ' share the file name ' + f);
      const b = await (await fetch(u)).blob();
      L[tur][f] = await new Promise(r => {
        const o = new FileReader();
        o.onload = () => r(o.result.split(',')[1]);
        o.readAsDataURL(b);
      });
    };
    for (const z of POZ) {
      const [P, P2] = uret(z.id);
      await koy('poses', z.id[0] + '-' + z.ad, await kucuk(P, P2));
    }
    for (const c of hareketler.list.filter(c => c.es !== 2)) {
      const [P, P2] = uret('h:' + c.id);
      await koy('poses', 'h-' + c.id, await kucuk(P, P2));
    }
    lR.setSize(264, 264);
    for (const k in PRESETS) await koy('looks', k, await lookCiz(PRESETS[k]));
    thumbRT.setSize(264, 264);
    for (const k in THEMES) {
      if (k === 'Custom' || k === 'Prism void') continue; // these two keep their drawn css
      thumbQ.length = 0;
      thumbQ.push(k);
      nextThumb();
      while (thumbIs) await new Promise(r => setTimeout(r, 5));
      await koy('backgrounds', k, THEMES[k].css.match(/url\((.*?)\)/)[1]);
    }
    return L;
  });
  const liste = {};
  for (const tur in L) {
    const d = path.join(KOK, 'img', tur);
    fs.rmSync(d, { recursive: true, force: true });
    fs.mkdirSync(d, { recursive: true });
    for (const f in L[tur]) fs.writeFileSync(path.join(d, f + '.webp'), Buffer.from(L[tur][f], 'base64'));
    liste[tur] = Object.keys(L[tur]);
    console.log(tur, liste[tur].length);
  }
  fs.writeFileSync(
    path.join(KOK, 'data/previews.js'),
    '// Ready pictures in img/, made by tools/previews.cjs\nwindow.ONIZLEME = ' + JSON.stringify(liste) + ';\n',
  );
  await b.close();
  srv.close();
})().catch(e => {
  console.error(e);
  process.exit(1);
});
