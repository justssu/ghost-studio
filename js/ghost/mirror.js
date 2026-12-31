// Real reflections for the mirror looks: the surroundings of each mirror ghost, seen from its own chest
'use strict';

const aynalar = new Map(), // ghost: its picture of the surroundings
  esler = new Map(), // ghost: the light copy other mirrors see
  aynaKam = new THREE.CubeCamera(0.05, 200, aynaOrtak),
  esG = new THREE.Group();
envScene.add(aynaKam, esG);
// an image or video background at full sharpness; flat ones continue behind the camera as in a mirror room
const aynaMedya = new THREE.Mesh(
  new THREE.SphereGeometry(60, 48, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { t: { value: null }, sar: { value: 0 } },
    vertexShader: 'varying vec3 vY; void main(){ vY = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D t; uniform float sar; varying vec3 vY;
      void main(){ vec3 d = normalize(vY);
        float a = atan(d.x, -d.z)/6.2831853, v = asin(clamp(d.y, -1., 1.))/3.1415927 + .5;
        float u = sar > .5 ? a + .5 : 1. - abs(a)*2.;
        gl_FragColor = vec4(textureLod(t, vec2(u, v), 0.).rgb, 1.); }`,
  }),
);
aynaMedya.visible = false;
envScene.add(aynaMedya);

function esBak(g) {
  // the copy shares the pose of the ghost and costs almost nothing to draw
  let e = esler.get(g);
  const u = g.userData,
    p = u.params;
  if (!e) {
    e = new THREE.SkinnedMesh(iskeletGeo.userData.hafif[1] || iskeletGeo, new THREE.MeshStandardMaterial());
    e.bindMode = 'detached';
    e.bind(u.H.sk, new THREE.Matrix4());
    e.frustumCulled = false;
    e.matrixAutoUpdate = false;
    esG.add(e);
    esler.set(g, e);
  }
  const m = e.material,
    cam = p.transmission > 0.5;
  m.envMap = scene.environment;
  m.envMapIntensity = 1.6;
  m.metalness = Math.max(p.metalness, cam ? 0.7 : 0);
  m.roughness = Math.max(0.12, p.roughness);
  m.color.set(p.color);
  m.emissive.set(p.color).multiplyScalar(0.06 + (p.glow || 0));
  return e;
}
const aynaSil = g => {
  aynaIz.delete(g);
  aynalar.get(g)?.dispose();
  aynalar.delete(g);
  const e = esler.get(g);
  if (e) {
    esG.remove(e);
    e.material.dispose();
    esler.delete(g);
  }
};
const aynaT = new THREE.Matrix4();
function aynaCiz(kup, c, haric) {
  // kup: target, c: the point it is seen from, haric: the ghost that does not see itself
  const L = envScene.children.map(o => [o, o.visible]),
    yer = yG.position.clone();
  aynaMedya.visible = !!media;
  if (media) {
    aynaMedya.material.uniforms.t.value = panoTex;
    aynaMedya.material.uniforms.sar.value = media.wrap ? 1 : 0;
    for (const [o] of L) if (o !== yG && o !== esG && o !== aynaKam && o !== aynaMedya) o.visible = false;
  }
  yG.position.copy(yC).sub(c); // the drawings are stored as seen from yC
  aynaT.makeTranslation(-c.x, -c.y, -c.z);
  for (const e of esG.children) e.visible = false;
  if (haric)
    for (const g of hepsi()) {
      if (g === haric || !g.visible) continue;
      const e = esBak(g);
      e.visible = true;
      e.matrix.multiplyMatrices(aynaT, g.userData.H.mesh.matrixWorld);
      e.matrixWorldNeedsUpdate = true;
    }
  esG.visible = true;
  aynaKam.renderTarget = kup;
  aynaKam.update(renderer, envScene);
  for (const [o, v] of L) o.visible = v;
  aynaMedya.visible = false;
  esG.visible = false; // the blurry reflections of the other looks do not need the copies
  yG.position.copy(yer);
}
let aynaSira = 0;
const aynaIz = new Map(); // ghost: what its surroundings looked like at the last drawing
function aynaImza(g, c) {
  // everything a mirror can see; the same text means the same picture
  const k = DOKUNMATIK ? 2 : 3;
  return [temaAdi(), media?.src.src, media?.wrap, yImza, $('bgTop').value, $('bgBot').value, c.x.toFixed(k), c.y.toFixed(k), c.z.toFixed(k)]
    .concat(
      hepsi()
        .filter(x => x !== g && x.visible)
        .map(x => [x.id, x.userData.H.mesh.material.userData.surum, x.userData.W.p.map(p => p.map(n => n.toFixed(2))), x.matrixWorld.elements.map(n => n.toFixed(2))]),
    )
    .join();
}
function aynaYenile(t, hepsini) {
  for (const g of [...aynalar.keys(), ...esler.keys()]) if (g.parent !== art) aynaSil(g);
  const L = hepsi().filter(g => g.visible && g.userData.params.ayna > 0 && g.userData.params.metalness > 0.35);
  for (const [g, k] of [...aynalar])
    if (!L.includes(g)) {
      g.userData.H.mesh.material.userData.g.uAyna.value = aynaOrtak.texture;
      k.dispose();
      aynalar.delete(g);
    }
  if (art.children.some(g => g.userData.art && !g.userData.H && g.userData.params?.ayna > 0) && (hepsini || kareNo % 8 === 0))
    aynaCiz(aynaOrtak, yMerkez());
  if (!L.length) return;
  aynaSira++;
  L.forEach((g, i) => {
    const yeni = !aynalar.has(g);
    if (yeni) aynalar.set(g, aynaKup());
    // one ghost per frame; with two mirrors they take turns, and phones draw every third frame
    if (!yeni && !hepsini && i !== aynaSira % L.length) return;
    if (!yeni && !hepsini && DOKUNMATIK && aynaSira % 3 !== i % 3) return;
    g.updateMatrixWorld(true);
    const c = V3(g.userData.W.p[Motor.ix('spine1')]).applyMatrix4(g.matrixWorld),
      canliArka = (curTheme?.animEnv && !media) || (video && media),
      iz = aynaImza(g, c);
    if (!yeni && !canliArka && aynaIz.get(g) === iz) return; // nothing around it has changed
    aynaIz.set(g, iz);
    aynaCiz(aynalar.get(g), c, g);
    g.userData.H.mesh.material.userData.g.uAyna.value = aynalar.get(g).texture;
  });
}
// shaders used by the reflections are built behind the loading cover
async function aynaIsit() {
  const g = yap(),
    e = esBak(g);
  esler.delete(g); // the copy stays as a keeper of its shader
  yG.add((yHavuz[0] ??= new THREE.Mesh(isitGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: aynaBeyaz, alphaTest: 0.35 }))));
  esG.visible = e.visible = true;
  renderer.setRenderTarget(aynaOrtak);
  const s = renderer.compileAsync(envScene, camera);
  renderer.setRenderTarget(null);
  await s.catch(() => {});
  e.visible = esG.visible = false;
  esG.remove(e);
  isitDepo.set('es', e);
  aynaCiz(aynaOrtak, new THREE.Vector3(0, 2.6, 0));
}
