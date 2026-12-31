// One material for every look: metal, glass and solid, lit by a studio built into the shader
'use strict';

let params = { ...PRESETS.Liquid };
const WHITE = new THREE.Color(1, 1, 1);
const lookResim = new Map(); // look name: rendered preview
for (const k in PRESETS) if (resimYolu('looks', k)) lookResim.set(k, resimYolu('looks', k));
const lookCss = p =>
  'background:' + (lookResim.has(p.name) ? `url(${lookResim.get(p.name)}) center/cover` : p.color);

// uAydin: how bright the background is, uZaman: scene time
// the real surroundings, all six directions; mirror looks read it. Each mirror ghost gets its own, everything else shares one
const aynaKup = () =>
  new THREE.WebGLCubeRenderTarget(DOKUNMATIK ? 384 : 512, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
const aynaOrtak = aynaKup();
const AKAN = new Set(['water', 'water2', 'ripples', 'mercury']); // textures that flow by themselves
const glassShared = { uGur: { value: gurTx }, uAydin: { value: 0 }, uZaman: skyMat.uniforms.uTime, uIsikZ: isikZaman, uSis: sis.renk, uSisG: sis.guc };
function applyParams(m, p) {
  const g = m.userData.g;
  if (!g) return; // image layer
  tamamla(p);
  // a look whose shader is not built yet waits for it; the ghost keeps its old look until then
  m.userData.bekler = null;
  if (g.uHayalet.value && m.userData.surum && !isindi.has(turu(p) + '+')) {
    m.userData.bekler = p;
    turIsit(turu(p), iskeletGeo).then(() => {
      if (m.userData.bekler !== p) return;
      applyParams(m, p);
      uyan();
    });
    return;
  }
  const tint = new THREE.Color(p.color),
    metal = p.metalness > 0.5;
  m.color.copy(WHITE).lerp(tint, metal || p.transmission < 0.5 ? 1 : 0.15 + p.density * 0.3);
  m.attenuationColor.copy(tint);
  m.attenuationDistance = p.density > 0.001 ? 1.4 / p.density : Infinity;
  const su2 = p.doku === 'water2';
  // Water 2 bends the surroundings itself: no extra passes for the glass behind it
  m.transmission = su2 ? 0 : p.transmission;
  m.side = su2 ? THREE.FrontSide : THREE.DoubleSide;
  // thin bones show what is behind them
  m.thickness = p.thickness * (g.uHayalet.value ? 0.3 : 1);
  m.dispersion = Math.max(0.001, p.dispersion * (g.uHayalet.value ? 0.6 : 1)); // never 0: one shader for all glass
  m.roughness = p.roughness;
  m.ior = p.ior;
  m.metalness = p.metalness;
  m.emissive.copy(tint);
  m.emissiveIntensity = (p.glow || 0) * 2.2;
  g.uGlass.value = metal ? 0 : p.transmission;
  g.uYanar.value = p.iridescence;
  g.uYogun.value = p.density;
  g.uIor.value = p.ior;
  g.uThick.value = p.thickness;
  g.uDisp.value = p.dispersion;
  g.uRough.value = p.roughness;
  g.uRenk.value.copy(tint);
  g.uRenk2.value.set(p.color2);
  g.uGecis.value = p.gecis;
  g.uFilm.value = p.film;
  g.uParE.value = p.glowE;
  g.uRig.value = Math.max(0, RIGS.findIndex(r => r[0] === p.rig));
  g.uStudyo.value = p.studio;
  g.uIsikD.value = (p.isikD * Math.PI) / 180;
  g.uKontrast.value = p.kontrast;
  g.uKenar.value = p.kenar;
  g.uDonus.value = p.donus;
  g.uAynaG.value = p.ayna;
  g.uAkis.value.set(p.akis, 3 + (1 - p.akisB) * 22, p.hiz);
  g.uDoku.value = Math.max(0, DOKULAR.findIndex(d => d[0] === p.doku));
  g.uDokuG.value = p.dokuG;
  g.uDokuB.value = 2 ** ((0.5 - p.dokuB) * 3);
  m.userData.surum = (m.userData.surum || 0) + 1;
  m.needsUpdate = true;
}
// Water 2: height of the running water and its slope. Three wave sizes slide down at their own speed,
// so the surface never repeats and never restarts. The same function moves the vertices and bends the light.
const SU_GLSL = `
float suH(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y)*p.z); }
vec4 suN(vec3 x){ // smooth noise: slope in xyz, value in w
  vec3 i = floor(x), f = fract(x), u = f*f*f*(f*(f*6.-15.)+10.), du = 30.*f*f*(f*(f-2.)+1.);
  float a = suH(i), b = suH(i+vec3(1,0,0)), c = suH(i+vec3(0,1,0)), d = suH(i+vec3(1,1,0)),
    e = suH(i+vec3(0,0,1)), f1 = suH(i+vec3(1,0,1)), g = suH(i+vec3(0,1,1)), h = suH(i+vec3(1,1,1));
  float k1 = b-a, k2 = c-a, k3 = e-a, k4 = a-b-c+d, k5 = a-c-e+g, k6 = a-b-e+f1, k7 = -a+b+c-d+e-f1-g+h;
  return vec4(du*vec3(k1 + k4*u.y + k6*u.z + k7*u.y*u.z, k2 + k5*u.z + k4*u.x + k7*u.z*u.x, k3 + k6*u.x + k5*u.y + k7*u.x*u.y),
    a + k1*u.x + k2*u.y + k3*u.z + k4*u.x*u.y + k5*u.y*u.z + k6*u.z*u.x + k7*u.x*u.y*u.z);
}
vec4 suYuzey(vec3 p, float t, float ince){
  p.xz += .010*vec2(sin(p.y*11. + t*.8 + p.z*14.), cos(p.y*9. - t*.7 + p.x*15.)); // streams wander
  const vec3 A = vec3(17., 6., 17.), B = vec3(46., 12., 46.), C = vec3(105., 34., 105.);
  vec4 a = suN(p*A + vec3(0., t*2., 0.));
  vec4 b = suN(p*B + vec3(3.1, t*5.4 + a.w*1.4, 7.7));
  vec4 r = vec4(a.xyz*A*.010 + 2.*b.w*b.xyz*B*.0085, a.w*.010 + b.w*b.w*.0085);
  if (ince > 0.) { vec4 c = suN(p*C + vec3(b.w*1.6, t*11.5, 1.7)); r += ince*vec4(c.xyz*C, c.w)*.0019*(.35 + b.w); }
  return r;
}
`;
const ISIK_GLSL = `
varying float vKapali; varying vec3 vObj;
uniform float uAydin, uZaman, uIsikZ, uHayalet, uGlass, uYanar, uYogun, uIor, uThick, uDisp, uRough, uGecis, uFilm, uParE,
  uStudyo, uIsikD, uDonus, uAynaG, uKontrast, uKenar, uDokuG, uDokuB;
uniform int uRig, uDoku;
uniform vec3 uRenk, uRenk2, uAkis, uSis; uniform float uSisG; uniform samplerCube uAyna; uniform sampler3D uGur;

float gHash(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float gNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return textureLod(uGur, (i + f + .5)/64., 0.).r; }
vec3 gRast(vec3 c){ return texelFetch(uGur, ivec3(c) & 63, 0).gba; }
float gFbm(vec3 p){ return gNoise(p)*.55 + gNoise(p*2.1+3.7)*.28 + gNoise(p*4.3+9.1)*.17; }
vec2 gHucre(vec3 p){ // nearest and second nearest cell point
  vec3 i = floor(p), f = fract(p); vec2 r = vec2(9.);
  for (int x=-1;x<=1;x++) for (int y=-1;y<=1;y++) for (int z=-1;z<=1;z++) {
    vec3 g = vec3(float(x),float(y),float(z)), c = i + g;
    float l = length(g + gRast(c) - f);
    if (l < r.x) r = vec2(l, r.x); else if (l < r.y) r.y = l;
  }
  return r;
}
float gYakin(vec3 p){ // distance to the nearest cell point, exact below 0.5 and far cheaper than gHucre
  vec3 i = floor(p - .5); float r = 9.;
  for (int n=0;n<8;n++) { vec3 c = i + vec3(float(n&1), float((n>>1)&1), float(n>>2)); r = min(r, length(c + gRast(c) - p)); }
  return r;
}
// light panel seen in direction d: n is where it hangs, b its half size, s how soft its edge is
float gKutu(vec3 d, vec3 n, vec2 b, float s){
  n = normalize(n); float z = dot(d, n); if (z <= .001) return 0.;
  vec3 u = normalize(cross(vec3(0.,1.,0.), n)), v = cross(n, u);
  vec2 q = 1. - smoothstep(max(b - s, 0.), b + s, abs(vec2(dot(d,u), dot(d,v))/z));
  return q.x*q.y;
}
vec3 gTayf(float t){ return .5 + .5*cos(6.28318*(t + vec3(0.,.33,.67))); }
vec3 gStudyo(vec3 d, float s){ // the light rigs
  float y = d.y, az = atan(d.x, d.z);
  vec3 c;
  if (uRig == 1) { // classic airbrushed chrome: bright sky, black horizon, light ground
    float h = y + .16*sin(az*3. + .6) + .05*sin(az*7.);
    vec3 gok = mix(vec3(1.5), vec3(.16,.19,.25), smoothstep(0., .85, h));
    vec3 yer = mix(vec3(.01), vec3(.78,.8,.84), smoothstep(.05, .95, -h));
    c = mix(yer, gok, smoothstep(-s, s, h)) + 1.2*gKutu(d, vec3(-.7,.7,.6), vec2(.25), s);
  } else if (uRig == 2) {
    float f = abs(fract(az*1.2732 + .15) - .5)*2.;
    float k = abs(fract(az*2.5465 + .35) - .5)*2.;
    c = vec3(.02) + (1.7*(1.-smoothstep(.22-s*.5, .22+s*.5, f)) + .5*(1.-smoothstep(.08, .12+s, k)))*(1.-smoothstep(.55,.95,abs(y)))
      + 1.2*smoothstep(.86-s*.3, .9+s*.3, y);
  } else if (uRig == 3) {
    vec3 n = normalize(vec3(d.z < 0. ? .75 : -.75, .4, d.z < 0. ? -.7 : .7)), u = normalize(cross(vec3(0.,1.,0.), n)), v = cross(n, u);
    vec2 p = vec2(dot(d,u), dot(d,v))/max(dot(d,n), .001), a = smoothstep(vec2(.03 - s*.02), vec2(.05 + s), abs(p));
    c = mix(vec3(.05,.05,.06), vec3(.42,.44,.5), smoothstep(-.4, 1., y))
      + vec3(1.9,1.95,2.)*gKutu(d, n, vec2(.5,.62), s)*mix(a.x*a.y, 1., min(1., s*1.6))
      + .7*gKutu(d, vec3(.95,.1,.25), vec2(.1,1.1), s);
  } else if (uRig == 4) {
    float a = acos(clamp(abs(d.z), 0., 1.));
    c = vec3(.03) + 2.*(1.-smoothstep(.05, .07 + s*.6, abs(a - .5))) + .9*(1.-smoothstep(.03, .05 + s*.6, abs(a - 1.15))) + .25*smoothstep(.4, 1., y);
  } else if (uRig == 5) {
    float h = y + .08*sin(az*3.);
    vec3 gok = mix(vec3(1.7,.72,.25), mix(vec3(.95,.25,.5), vec3(.12,.12,.5), smoothstep(.3,.95,h)), smoothstep(0.,.45,h));
    c = mix(mix(vec3(.05,.01,.08), vec3(.5,.16,.4), smoothstep(.1,1.,-h)), gok, smoothstep(-s, s, h)) + vec3(1.8,1.4,.9)*gKutu(d, vec3(-.6,.25,.75), vec2(.2), s);
  } else if (uRig == 6) {
    c = vec3(.015,.01,.03) + vec3(2.,.12,.95)*gKutu(d, vec3(-.9,.1,.42), vec2(.4,1.1), s) + vec3(.08,1.2,2.)*gKutu(d, vec3(.9,.1,.42), vec2(.4,1.1), s)
      + vec3(.7,.2,2.)*gKutu(d, vec3(.2,0.,-1.), vec2(.7,.9), s) + 1.6*gKutu(d, vec3(0.,.8,.6), vec2(.5,.06), s) + vec3(.3,.1,.6)*smoothstep(.2,1.,-y);
  } else if (uRig == 7) {
    float h = y + .15*sin(az*2.);
    c = mix(vec3(.62,.66,.86), mix(vec3(1.15,.86,1.), vec3(.72,.98,1.1), .5+.5*sin(az*2.+y*3.)), smoothstep(-.7,.6,h))
      * mix(.35, 1., smoothstep(0., .25 + s, abs(h + .12))) + .8*gKutu(d, vec3(-.6,.5,.6), vec2(.3), s);
  } else if (uRig == 8) {
    float t = az*.32 + y*.9, b = .5 + .5*sin(az*4. + y*5.);
    c = gTayf(t)*mix(.06, 1.35, smoothstep(.3 - s*.3, .55 + s*.3, b)) + 1.3*gKutu(d, vec3(-.6,.5,.6), vec2(.18,.5), s);
  } else { // big softboxes in a black room
    c = vec3(.015) + 1.9*gKutu(d, vec3(-.85,.3,.55), vec2(.42,.95), s) + 1.5*gKutu(d, vec3(.95,.12,.3), vec2(.16,1.3), s)
      + 1.3*gKutu(d, vec3(.55,.2,-.8), vec2(.5,.8), s) + 1.1*gKutu(d, vec3(-.7,0.,-.75), vec2(.18,1.2), s)
      + 1.5*smoothstep(.78 - s*.4, .82 + s*.4, y) + .5*gKutu(d, vec3(.25,-.35,.9), vec2(.3,.1), s) + .22*smoothstep(.2, 1., -y);
  }
  return pow(max(c, 0.), vec3(mix(.45, 1.75, uKontrast)));
}
vec3 gAkit(vec3 d){ // view direction to world direction, with the liquid flow
  d = inverseTransformDirection(d, viewMatrix);
  if (uAkis.x > 0.) {
    vec3 p = vObj*uAkis.y*mix(.5, 1., uHayalet); float t = uZaman*uAkis.z*2.;
    d += uAkis.x*.75*(sin(p.yzx + 1.7*sin(p.zxy*.8 + t) + t*.6));
  }
  return normalize(d);
}
vec3 gYon(vec3 d){ // the same, turned with the studio lights
  d = gAkit(d); float a = uIsikD + uDonus*uIsikZ, c = cos(a), s = sin(a);
  return vec3(c*d.x - s*d.z, d.y, s*d.x + c*d.z);
}
vec3 gAyna(vec3 r, float s){ // what a polished mirror sees in this direction
  vec3 d = gAkit(r);
  vec3 c = textureCube(uAyna, d, uRough*7. - .4).rgb; c /= 1. + .1*max(c.r, max(c.g, c.b));
  c *= mix(.62, 1.22, smoothstep(.04, .7, dot(c, vec3(.3, .59, .11))));
  // chrome in a bright room needs something dark to reflect: black flags, as in a photo studio
  float az = atan(d.x, d.z) + uDonus*uIsikZ, h = d.y + .1*sin(az*2.) + .04*sin(az*5.);
  float e = .03 + s*.8, bay = smoothstep(-e, e, abs(h + .12) - .17)*smoothstep(-e, e, abs(fract(az*.4775 + .2) - .5) - .13);
  bay *= mix(.45, 1., smoothstep(-.9, -.1, h)); // the floor of the room is darker than its walls
  return c*mix(1., .02 + .9*bay, uAydin);
}
// height of the surface texture in x, second color in y, frequency in z
vec3 gDoku(vec3 p){
  p *= uDokuB;
  if (uDoku == 1) { float a = gHucre(p*24.).x; return vec3(a*a*.0065, 0., 24.); }
  if (uDoku == 2) { float a = gNoise(p*vec3(420.,9.,420.)) + gNoise(p*vec3(190.,5.,190.)+5.); return vec3(a*.00022, clamp((a - .75)*.9, 0., 1.), 200.); }
  if (uDoku == 3) { vec2 a = gHucre(p*16. + gNoise(p*30.)*.35); float k = smoothstep(.015, .09, a.y - a.x); return vec3(k*.0025, k, 16.); }
  if (uDoku == 4) { float a = gFbm(p*9. + 2.2*gFbm(p*7.)); return vec3(0., pow(max(0., 1. - abs(2.*a - 1.)), 7.)*.9 + .25*smoothstep(.55,.8,a), 9.); }
  if (uDoku == 5) { float a = sin(90.*gFbm(p*5. + gNoise(p*11.)*.3)); return vec3(a*.0002, smoothstep(-.35,.35,a), 60.); }
  if (uDoku == 6) return vec3(sin(p.y*130. + 5.*gNoise(p*12.) + uZaman*uAkis.z*4.)*.0022, 0., 60.);
  if (uDoku == 11) { // crumpled foil: every patch is a small flat plane leaning its own way
    vec3 q = p*vec3(19.,13.,19.), i = floor(q - .5), k = vec3(0.); float r = 9.;
    for (int n=0;n<8;n++) { vec3 c = i + vec3(float(n&1), float((n>>1)&1), float(n>>2)), h = gRast(c);
      vec3 f = q - c - h; float l = dot(f, f); if (l < r) { r = l; k = vec3(dot(f, h.zxy - .5), 0., 0.); } }
    return vec3(k.x*.046, 0., 20.);
  }
  if (uDoku == 12) { // mercury: slow heavy swells
    float t = uZaman*uAkis.z*3.; vec3 q = p*22.; q += 1.1*sin(q.yzx*.55 + t*.7);
    return vec3((sin(q.x + t) + sin(q.y*1.1 - t*1.3) + sin(q.z + t*.8) + .5*sin((q.x + q.y - q.z)*1.6 + t*1.7))*.0052, 0., 14.);
  }
  if (uDoku == 8) { // water: a sheet running down the bones, fine ripples, beads sliding on top, light net inside
    float t = uZaman*uAkis.z*2.2;
    vec3 q = vec3(p.x*13., p.y*5. + t, p.z*13.); q.xz += .9*gNoise(q*.8 + 4.);
    float ortu = gFbm(q), ince = gNoise(vec3(p.x*46., p.y*17. + t*3.1, p.z*46.) + 2.*ortu);
    float boncuk = 1. - smoothstep(.05, .42, gYakin(vec3(p.x*30., p.y*13. + t*2.1, p.z*30.)));
    float ag = 1. - abs(2.*gNoise(vec3(p.x*24., p.y*13. + t*1.5, p.z*24.) + 1.6*ortu) - 1.);
    return vec3(ortu*.016 + ince*.0032 + boncuk*boncuk*.0032, pow(max(ag, 0.), 7.), 30.);
  }
  return vec3(gNoise(p*330.)*.0016 + gNoise(p*120.)*.002, 0., 330.);
}
vec3 suDunya(vec3 d, float s){ // what a ray leaving the water sees: the real background plus the studio lights
  vec3 c = vec3(0.);
  #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
    c = textureCubeUV(envMap, envMapRotation*inverseTransformDirection(d, viewMatrix), max(uRough, s*.95 - .02)).rgb*envMapIntensity;
  #endif
  c = c/(1. + .45*max(c.r, max(c.g, c.b))); // huge lamps must not wash the water out
  return c + gStudyo(gYon(d), s)*uStudyo*mix(.8, .12, uAydin);
}
`;
const YUZEY_GLSL = `
  #include <normal_fragment_maps>
  float dMask = 0.;
  if (uDoku == 9) {
    float ince = 1. - smoothstep(.3, .9, length(fwidth(vObj))*60.*uDokuB);
    vec4 su = suYuzey(vObj*uDokuB, uZaman*uAkis.z*2., ince);
    dMask = su.w;
    vec3 sX = dFdx(vViewPosition), sY = dFdy(vViewPosition), r1 = cross(sY, normal), r2 = cross(normal, sX);
    float det = dot(sX, r1), k = mix(1.6, 3., uHayalet)*uDokuG*4.;
    vec3 yn = abs(det)*normal + sign(det)*k*(dot(su.xyz, dFdx(vObj))*r1 + dot(su.xyz, dFdy(vObj))*r2);
    float bn = dot(yn, yn);
    if (bn > 1e-20 && bn < 1e20) {
      yn /= sqrt(bn);
      normal = normalize(mix(normal, yn, smoothstep(-.1, .25, dot(yn, normalize(vViewPosition)))));
    }
  } else if (uDoku == 10) {
    // mirror tiles: inside a tile the curve of the bone is taken out, so each one is a flat little mirror
    float sik = 44.*uDokuB; vec3 q = vObj*sik, c = floor(q) + .5, f = q - c, dx = dFdx(q), dy = dFdy(q);
    float a = dot(dx, dx), b = dot(dx, dy), e = dot(dy, dy), det = a*e - b*b, u = dot(f, dx), v = dot(f, dy);
    vec2 k = det > 1e-9 ? clamp(vec2(e*u - b*v, a*v - b*u)/det, -60., 60.) : vec2(0.);
    vec3 duz = normal - k.x*dFdx(normal) - k.y*dFdy(normal);
    duz += (gRast(floor(q)) - .5)*uDokuG*.95;
    float ince = 1. - smoothstep(.25, .8, length(fwidth(q)));
    if (dot(duz, duz) > 1e-6) normal = normalize(mix(normal, normalize(duz), ince));
    vec3 an = abs(f); float kn = max(an.x, max(an.y, an.z)), y2 = an.x + an.y + an.z - kn - min(an.x, min(an.y, an.z));
    dMask = smoothstep(.40, .47, y2)*ince; // joints between the tiles
  } else if (uDoku > 0) {
    vec3 dk = gDoku(vObj); dMask = dk.y;
    float ince = 1. - smoothstep(.35, 1.1, length(fwidth(vObj))*dk.z*uDokuB); // too fine to draw: fade, no flicker
    vec3 sX = dFdx(vViewPosition), sY = dFdy(vViewPosition), r1 = cross(sY, normal), r2 = cross(normal, sX);
    float det = dot(sX, r1), h = dk.x*mix(1.6, 3., uHayalet)*uDokuG*2.2*ince;
    vec3 yn = abs(det)*normal + sign(det)*(dFdx(h)*r1 + dFdy(h)*r2);
    float bn = dot(yn, yn), eg = dot(normal, normal);
    if (bn > 1e-20 && bn < 1e20 && eg > 0.) { // slivers have no direction: keep the plain normal
      yn /= sqrt(bn);
      if (dot(yn, normal) > .05) normal = yn;
    }
  }
`;
const BOYA_GLSL = `
  {
    vec3 vd = normalize(vViewPosition), nn = normalize(normal);
    float nv = clamp(dot(nn, vd), 0., 1.), kr = 1. - nv, ac = 1. - vKapali, koyu = 1. - uAydin;
    // where a pixel covers a strong curve the reflection is averaged: thin bones do not sparkle
    float egri = min(length(fwidth(nn)), 1.2), s = max(mix(.012, .95, uRough), egri*.45);
    vec3 renk = mix(uRenk, uRenk2, clamp(uGecis*pow(kr, 1.4)*1.5, 0., 1.));
    bool catlak = uDoku == 3;
    if (!catlak && uDoku < 8) renk = mix(renk, uRenk2, dMask*uDokuG);
    vec3 yan = gStudyo(gYon(reflect(-vd, nn)), s); // the studio in the surface
    vec3 gok = gTayf(nv*1.1 + nn.y*.55 + nn.x*.35 + uFilm);
    vec3 isima = totalEmissiveRadiance*mix(.28 + .8*kr*kr, 1.5*pow(kr, 2.2), uParE)*mix(.4, 1., ac);
    float metal = smoothstep(.35, .65, metalnessFactor);
    vec3 sonuc = vec3(0.);

    if (metal > 0.) {
      vec3 f = mix(renk, vec3(1.), .85*pow(kr, 5.));
      vec3 m = mix(outgoingLight - totalEmissiveRadiance, yan*f, uStudyo)*mix(.16, 1.12, ac*ac);
      if (uAynaG > 0.) { // a true mirror shows the place it stands in; only the lamps are added
        vec3 lamba = max(yan - .32, 0.)*uStudyo*mix(1.25, .8, uAydin)*mix(f, vec3(.9), .5*(1. - max(renk.r, max(renk.g, renk.b))));
        vec3 ay = (gAyna(reflect(-vd, nn), egri*.45)*f + lamba)*mix(.22, 1.06, ac);
        if (uDoku == 10) ay *= 1. - .85*dMask;
        m = mix(m, ay, uAynaG);
      }
      m *= mix(1., mix(mix(.05, .3, uAynaG), 1., smoothstep(.1, .8 - .35*uAynaG, nv)), uAydin); // dark outline on bright backgrounds
      sonuc += metal*(m + renk*uKenar*.7*pow(kr, 3.)*ac*koyu);
    }
    if (uDoku == 9 && metal < 1. && uGlass > 0.) {
      // a round body of water: the ray bends on the way in and again on the way out, so the world hangs upside down in it
      vec3 ig = refract(-vd, nn, 1./max(1.01, uIor)); float yol = -dot(nn, ig)*2.;
      vec3 cn = normalize(nn + ig*yol), cik = refract(ig, -cn, uIor);
      if (dot(cik, cik) < .01) cik = reflect(ig, -cn);
      vec3 ic = suDunya(cik, s + .3), yz = suDunya(reflect(-vd, nn), s);
      if (uDisp > .05) { vec3 k = nn*uDisp*.012; ic.r = suDunya(normalize(cik - k), s + .3).r; ic.b = suDunya(normalize(cik + k), s + .3).b; }
      float F = .035 + .965*pow(kr, 4.5);
      float ig0 = dot(ic, vec3(.3, .59, .11)); ic = mix(vec3(ig0), ic, .6);
      ic = mix(ic*ic*.4 + ic*.08, max(ic, vec3(.6)), uAydin);  // in the dark only gathered light shows, the rest stays clear
      yz = mix(vec3(dot(yz, vec3(.3, .59, .11))), yz, .6);
      vec3 em = exp(-(1. - renk*.985)*yol*(.25 + uYogun*4.)); // red light is lost first, thick water turns blue
      float su = smoothstep(.009, .0165, dMask);
      vec3 c = ic*em*(1. - F)*mix(.45, 1., ac) + yz*F*1.15;
      c += max(gStudyo(gYon(reflect(-vd, nn)), s) - .75, 0.)*.75*uStudyo*(1. - uRough);    // sharp glints
      c += renk*em*(vec3(.02,.05,.065) + .12*su*uDokuG)*ac;                                                // light scattered in the wave crests
      c += mix(renk, vec3(1.), .6)*uKenar*.35*pow(kr, 3.5)*ac*koyu;
      sonuc += (1. - metal)*uGlass*c;
    } else if (metal < 1. && uGlass > 0.) {
      // each color bends by its own amount, on the way in and out
      vec3 b = nn*(.35 + uThick*.22); float d = uDisp*.018;
      vec3 iR = refract(-vd, nn, 1./max(1.01, uIor - d*1.5)), iG = refract(-vd, nn, 1./max(1.01, uIor)), iB = refract(-vd, nn, 1./(uIor + d*1.5));
      vec3 ic = gStudyo(gYon(normalize(iG - b)), s + .05);
      #ifndef FLIP_SIDED // the far wall of the glass is only seen through the near one: one color of light is enough there
      if (uDisp > .05) ic = vec3(gStudyo(gYon(normalize(iR - b*(1.-d*2.))), s + .05).r, ic.g, gStudyo(gYon(normalize(iB - b*(1.+d*2.))), s + .05).b);
      #endif
      vec3 boya = mix(vec3(1.), renk, clamp(.12 + uYogun*.95, 0., 1.));
      float F = mix(.05, 1., pow(kr, 2.6));
      vec3 yz = mix(totalSpecular, yan, uStudyo);
      ic *= 1. - .75*uAydin; yan *= 1. - .35*uAydin;
      vec3 c = totalDiffuse*mix(vec3(1.), boya, .5)*mix(1., .5, pow(kr, 3.))      // what is behind
        + ic*boya*uStudyo*(.07 + .3*smoothstep(.15, .85, kr) + .22*uYogun)        // light caught inside
        + yz*F*.85 + max(yan - .9, 0.)*.45*uStudyo*(1. - uRough)                  // clear reflections
        + renk*boya*(uRough*.13 + uYogun*.07)*ac;                                 // frost and color body
      vec3 ken = mix(renk, gTayf(kr*1.6 + nn.y*.3 + .1)*1.3, clamp(uDisp/16., 0., .6));
      c = c*mix(.55, 1., ac) + ken*uKenar*1.1*pow(kr, 2.8)*mix(.5, 1., ac)*koyu;
      if (catlak) c += renk*(1. - dMask)*uDokuG*.45;
      if (uDoku == 8) c += mix(renk, vec3(1.), .5)*dMask*uDokuG*.55*mix(.4, 1., ac);
      c *= mix(1., mix(.04, .93, smoothstep(.05, .95, nv)), uAydin);
      sonuc += (1. - metal)*uGlass*c;
    }
    if (metal < 1. && uGlass < 1.) {
      vec3 nw = gYon(nn);
      float ana = .5 + .5*dot(nw, normalize(vec3(-.55,.65,.55)));
      vec3 yay = mix(vec3(.1,.1,.13), vec3(1.05), ana*ana) + .22*gStudyo(nw, .95);
      vec3 k = catlak ? mix(renk, uRenk2, dMask) : renk;
      if (catlak) isima *= (1. - dMask)*1.8;
      vec3 c = mix(totalDiffuse, k*yay, uStudyo)*mix(.22, 1., ac)
        + mix(totalSpecular, yan, uStudyo)*mix(.045, .8, pow(kr, 4.))*(1. - uRough*.85)*mix(.4, 1., ac)
        + max(yan - .9, 0.)*.4*uStudyo*pow(1. - uRough, 3.)*ac
        + renk*uKenar*pow(kr, 2.6)*ac*koyu;
      sonuc += (1. - metal)*(1. - uGlass)*c;
    }
    if (uYanar > 0.) {
      float l = dot(sonuc, vec3(.299,.587,.114));
      sonuc = mix(sonuc, gok*(l*1.35 + .07*ac) + sonuc*.25, uYanar*.85*mix(1., .3 + .7*kr, uGlass));
    }
    outgoingLight = sonuc + isima;
    // one broken pixel would spread over the whole picture through the bloom
    float top = dot(outgoingLight, vec3(1.));
    if (!(top >= 0. && top < 1e4)) outgoingLight = vec3(0.);
    float uzak = uSisG*vViewPosition.z; outgoingLight = mix(uSis, outgoingLight, exp(-uzak*uzak));
  }
  #include <opaque_fragment>
`;
function makeMaterial(p, hayaletMi) {
  const m = new THREE.MeshPhysicalMaterial({
    side: THREE.DoubleSide,
    specularIntensity: 1,
    envMapIntensity: 1.25,
  });
  const g = (m.userData.g = { uAkis: { value: new THREE.Vector3() } });
  m.customProgramCacheKey = () => 'v2';
  for (const k of ['uRenk', 'uRenk2']) g[k] = { value: new THREE.Color() };
  for (const k of (
    'uGlass uYanar uYogun uIor uThick uDisp uRough uGecis uFilm uParE uRig uStudyo ' +
    'uIsikD uKontrast uKenar uDoku uDokuG uDokuB uDonus uAynaG'
  ).split(' '))
    g[k] = { value: 0 };
  g.uHayalet = { value: hayaletMi ? 1 : 0 };
  g.uAyna = { value: aynaOrtak.texture };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, glassShared, g);
    sh.vertexShader =
      'attribute float kapali; varying float vKapali; varying vec3 vObj;\n' +
      'uniform int uDoku; uniform float uZaman, uDokuG, uDokuB, uHayalet; uniform vec3 uAkis;\n' +
      SU_GLSL +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vKapali = kapali; vObj = position;
        if (uDoku == 8) { // the water surface itself rises and falls as it runs down
          vec3 q = position*uDokuB; float t = uZaman*uAkis.z*2.2;
          float d = sin(q.y*34. + t*7. + 2.*sin(q.x*17. + q.z*13. + t)) + .6*sin(q.y*61. + t*11. + 3.*sin(q.z*29. - q.x*23.));
          transformed += normal*(d*.0022 + .0015)*uDokuG*mix(1.6, 1., uHayalet);
        }
        if (uDoku == 9) transformed += normal*(suYuzey(position*uDokuB, uZaman*uAkis.z*2., 0.).w*1.4 - .003)*uDokuG*mix(1.6, 1., uHayalet);`,
      );
    sh.fragmentShader = sh.fragmentShader
      // lamps that are switched off cost nothing
      .replace(
        '#include <lights_fragment_begin>',
        THREE.ShaderChunk.lights_fragment_begin.replace(/RE_Direct\( directLight/g, 'if ( directLight.visible ) RE_Direct( directLight'),
      )
      // what is behind the glass is drawn at full size now, so one sample is as sharp as the sixteen of three.js and far faster
      .replace(
        '#include <transmission_pars_fragment>',
        THREE.ShaderChunk.transmission_pars_fragment.replace(
          'return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );',
          'return textureLod( transmissionSamplerMap, fragCoord.xy, lod );',
        ),
      )
      .replace('void main() {', SU_GLSL + ISIK_GLSL + '\nvoid main() {')
      .replace('#include <normal_fragment_maps>', YUZEY_GLSL)
      .replace('#include <opaque_fragment>', BOYA_GLSL);
  };
  applyParams(m, p);
  return m;
}

// ---------- shaders are built in the background, so picking another look never freezes the page ----------
// metal and solid looks share one shader, glass has two (its back side is drawn first), Water 2 has its own
const TUR = { opak: 'Chrome', cam: 'Clear', su: 'Water2' };
const turu = p => (p.doku === 'water2' ? 'su' : p.transmission > 0 ? 'cam' : 'opak');
const isinan = new Map(); // kind of look: promise while it is being built
const isindi = new Set();
function turIsit(tur, geo) {
  // geo: the ghost skeleton; its shader differs from the one for drawn objects
  const ad = tur + (geo ? '+' : '');
  if (isinan.has(ad)) return isinan.get(ad);
  const is = (async () => {
    // Chrome runs a shader it has just built up to four times slower than the same shader taken from its cache.
    // So each one is built twice, and everything on screen uses the second copy.
    // On phones and tablets building takes far longer than drawing, so there it happens once.
    for (const surum of DOKUNMATIK ? ['v2'] : ['v1', 'v2']) {
      const G = new THREE.Group();
      for (const yan of tur === 'cam' ? [null, THREE.BackSide] : [null]) {
        const m = makeMaterial({ ...PRESETS[TUR[tur]] }, !!geo);
        m.customProgramCacheKey = () => surum;
        if (yan !== null) m.side = yan;
        G.add(geo ? MESH3.hayalet(THREE, geo, m).mesh : new THREE.Mesh(isitGeo, m));
      }
      const eski = renderer.getRenderTarget();
      renderer.setRenderTarget(tamPar[0]);
      const s = renderer.compileAsync(G, camera, scene);
      renderer.setRenderTarget(eski);
      await s.catch(() => {});
      isitDepo.set(ad + surum, G); // kept, or the finished shaders would be thrown away
    }
    isindi.add(ad);
  })();
  isinan.set(ad, is);
  return is;
}
const isitDepo = new Map(),
  isitGeo = new THREE.BoxGeometry(0.01, 0.01, 0.01);
// the graphics card finishes its part of the work at the first drawing
function turGoster(tur) {
  const m = isitDepo.get(tur + '+v2').children[0];
  scene.add(m);
  cizim(tamPar);
  scene.remove(m);
}
