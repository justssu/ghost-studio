// Background themes and the sky shader
'use strict';

// ---------- noise table: the random numbers behind clouds, lava, marble and water, worked out once ----------
// red: value at a grid point; green, blue, alpha: the point inside each cell
const gurTx = (() => {
  const N = 64,
    f = Math.fround,
    kes = x => x - Math.floor(x),
    h = (x, y, z) => {
      const p = [x, y, z].map(v => f(f(kes(f(f(v * f(0.3183099)) + f(0.1)))) * 17));
      return kes(f(f(f(p[0] * p[1]) * p[2]) * f(f(p[0] + p[1]) + p[2])));
    },
    d = new Uint16Array(N ** 3 * 4),
    y16 = THREE.DataUtils.toHalfFloat;
  for (let z = 0, o = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++, o += 4) {
        const c = [x, y, z].map(v => (v < N / 2 ? v : v - N));
        [0, 1.3, 7.7, 13.1].forEach((k, n) => (d[o + n] = y16(h(c[0] + k, c[1] + k, c[2] + k))));
      }
  const t = new THREE.Data3DTexture(d, N, N, N);
  t.format = THREE.RGBAFormat;
  t.type = THREE.HalfFloatType;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
})();

// ---------- sky ----------
const skyFrag = `
uniform sampler3D uGur;
uniform float uTime; uniform vec3 uZen,uMid,uHor,uCdark,uClit,uSea; uniform float uClouds,uStars,uAurora,uSeaAmt,uPlanet,uMode; varying vec3 vDir;
float h3(vec3 p){ p=fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return textureLod(uGur, (i + f + .5)/64., 0.).r; }
float n3k(vec3 x){ // exact mixing, for patterns that magnify the noise strongly
  ivec3 i=ivec3(floor(x)); vec3 f=fract(x); f=f*f*(3.-2.*f); ivec2 o=ivec2(1,0);
  #define gG(d) texelFetch(uGur, (i + d) & 63, 0).r
  return mix(mix(mix(gG(o.yyy),gG(o.xyy),f.x),mix(gG(o.yxy),gG(o.xxy),f.x),f.y),mix(mix(gG(o.yyx),gG(o.xyx),f.x),mix(gG(o.yxx),gG(o.xxx),f.x),f.y),f.z); }
float fbm(vec3 p){ float v=0., a=.5; for(int i=0;i<6;i++){ v+=a*n3(p); p=p*2.02+vec3(1.7,9.2,3.1); a*=.5; } return v; }
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
vec3 lava(vec3 d){
  float t = uTime*.05; vec3 q = d*1.3;
  float a = fbm(q + vec3(t,-t*.8,t*.5));
  float b = fbm(q*1.2 + vec3(a*1.6, t*1.2, -t));
  float c = fbm(q*.9 + vec3(-t, b*1.4, t*.7));
  vec3 col = mix(uZen, uMid, smoothstep(.35,.65,a));
  col = mix(col, uHor, smoothstep(.42,.68,b));
  return mix(col, uSea, smoothstep(.5,.72,c));
}
vec3 city(vec3 d){
  float y = d.y, t = uTime;
  vec3 col = mix(vec3(.30,.12,.36), vec3(.02,.02,.08), smoothstep(0.,.55,y));
  col += vec3(.9,.35,.55)*.22*exp(-max(y,0.)*9.);
  float az = atan(d.z, d.x);
  for (int L = 0; L < 2; L++) {
    float fl = float(L), k = 70. + fl*50.;
    float id = floor(az*k/6.2831);
    float h = (.025 + .12*pow(h3(vec3(id, fl, 3.)), 2.)) * (1. + fl*.35);
    if (y > 0. && y < h) {
      vec3 bc = mix(vec3(.04,.03,.10), vec3(.12,.08,.22), fl);
      vec2 w = vec2(az*k*6./6.2831, y*280.); vec2 wi = floor(w), wf = fract(w);
      float on = step(.6, h3(vec3(wi, fl + 7.))) * step(.25,wf.x)*step(wf.x,.75)*step(.3,wf.y)*step(wf.y,.7);
      vec3 wc = mix(vec3(1.,.75,.4), vec3(.6,.85,1.), h3(vec3(wi, 2.)));
      col = bc + wc*on*(1. - fl*.45);
      break;
    }
  }
  if (y < 0.) {
    vec2 p = d.xz/max(-y,.01)*2.;
    vec2 g = abs(fract(p) - .5);
    float street = smoothstep(.07,.0,min(g.x,g.y));
    vec2 bi = floor(p*4.);
    float lt = step(.8, h3(vec3(bi,5.))) * smoothstep(.35,.0,length(fract(p*4.)-.5));
    vec3 gc = vec3(.03,.02,.07) + vec3(1.,.6,.3)*street*.55 + mix(vec3(1.,.8,.5), vec3(.5,.8,1.), h3(vec3(bi,9.)))*lt*.8;
    col = mix(vec3(.32,.14,.34), gc, smoothstep(0.,.28,-y));
  }
  vec3 bp = d*5.; vec3 bi3 = floor(bp); vec3 bf = fract(bp) - .5;
  float hb = h3(bi3 + 11.);
  if (hb > .55) {
    vec3 o = (vec3(h3(bi3+1.), h3(bi3+2.), h3(bi3+3.)) - .5)*.4;
    vec3 v = bf - o; float r = length(v - d*dot(v, d));
    float sz = .1 + .16*h3(bi3 + 4.);
    float disc = smoothstep(sz, sz - .025, r), rim = smoothstep(sz - .05, sz, r)*disc;
    vec3 bc2 = mix(mix(vec3(1.,.3,.6), vec3(.3,.8,1.), h3(bi3+5.)), vec3(1.,.75,.35), step(.7, h3(bi3+6.)));
    col += bc2*(disc*.22 + rim*.28)*(.75 + .25*sin(t*.8 + hb*30.))*smoothstep(-.05,.1,y);
  }
  return col;
}
float caus(vec2 uv, float time){
  vec2 p = mod(uv*6.28318, 6.28318) - 250.;
  vec2 i = p; float c = 1., inten = .005;
  for (int n = 0; n < 4; n++) {
    float tt = time*(1. - (3.5/float(n+1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1./length(vec2(p.x/(sin(i.x + tt)/inten), p.y/(cos(i.y + tt)/inten)));
  }
  c /= 4.; c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.), 0., 2.);
}
float y_(vec3 d){ return d.y; }
vec3 whiteRoom(vec3 d){
  float y = d.y;
  vec3 col = mix(vec3(.90,.90,.92), vec3(1.), smoothstep(-.15,.55,y));
  return col - vec3(.05)*exp(-abs(y)*18.);
}
vec3 diamonds(vec3 d){
  float az = atan(d.z, d.x), el = asin(clamp(d.y, -1., 1.));
  vec2 p = vec2(az*8./3.14159, el*8./3.14159);
  vec2 q = vec2(p.x + p.y, p.x - p.y);
  vec2 f = abs(fract(q) - .5);
  float alt = mod(floor(q.x) + floor(q.y), 2.);
  vec3 col = mix(vec3(1.,1.,1.), vec3(.90,.88,.97), alt);
  float edge = smoothstep(.47,.5,max(f.x, f.y));
  col = mix(col, vec3(.80,.77,.92), edge*.8);
  return col * mix(.94, 1., smoothstep(-.6,.4,y_(d)));
}
vec3 under(vec3 d){
  float y = d.y, t = uTime*.6;
  vec3 col = mix(vec3(.02,.17,.30), vec3(.05,.42,.55), smoothstep(-.4,.2,y));
  col = mix(col, vec3(.45,.9,.92), smoothstep(.2,.95,y));
  if (y > 0.) col += vec3(.6,1.,1.)*caus(d.xz/y*.8, t)*.45*smoothstep(.1,.7,y);
  vec2 hd = normalize(d.xz + 1e-5);
  float ray = n3(vec3(hd*9., t*.12)) * n3(vec3(hd*23., t*.08 + 3.));
  col += vec3(.6,.95,1.)*pow(ray, 2.)*.7*smoothstep(-.15,.5,y)*(1. - smoothstep(.6,1.,y));
  if (y < 0.) {
    vec2 fp = d.xz/max(-y,.02)*.9;
    float sand = .5 + .5*n3(vec3(fp*3., 0.));
    vec3 sc = mix(vec3(.72,.66,.5), vec3(.92,.86,.66), sand)*.7 + vec3(.6,1.,.95)*caus(fp, t)*.55;
    col = mix(col, sc, smoothstep(0.,.35,-y)*.9);
  }
  float az = atan(d.z, d.x);
  vec2 bu = vec2(az*14., y*14. - uTime*.8); vec2 bi = floor(bu), bf = fract(bu) - .5;
  if (h3(vec3(bi,3.)) > .8) {
    float r = length(bf - vec2((h3(vec3(bi,4.)) - .5)*.5, 0.)), sz = .08 + .12*h3(vec3(bi,5.));
    col += vec3(.8,1.,1.)*(smoothstep(sz, sz-.03, r) - smoothstep(sz-.04, sz-.07, r))*.7*smoothstep(-.3,.2,y);
  }
  return col;
}
float starf(vec3 d, float k){ vec3 s = d*k; float h = h3(floor(s)); return step(.97,h)*smoothstep(.25,.0,length(fract(s)-.5))*(.6+.4*sin(uTime*2.+h*60.)); }
vec3 synth(vec3 d){
  float y = d.y;
  vec3 col = mix(vec3(1.,.32,.62), vec3(.30,.07,.45), smoothstep(0.,.28,y));
  col = mix(col, vec3(.05,.02,.16), smoothstep(.2,.7,y)) + starf(d,150.)*smoothstep(.15,.4,y);
  if (d.z < 0.) {
    vec2 p = vec2(d.x, d.y)/-d.z - vec2(0.,.26); float R = length(p);
    col += vec3(1.,.35,.55)*.45*exp(-max(R-.34,0.)*5.);
    float cut = p.y < .08 ? step(.12 + (.08-p.y)*1.1, fract(p.y*17.)) : 1.;
    col = mix(col, mix(vec3(1.,.22,.58), vec3(1.,.86,.35), smoothstep(-.3,.3,p.y)), smoothstep(.34,.333,R)*cut);
  }
  if (y < 0.) {
    float q = max(-y,.004); vec2 p = d.xz/q*1.6; p.y -= uTime*.5;
    vec2 g = .5 - abs(fract(p)-.5); float w = .03 + .010/q;
    float ln = max(smoothstep(w,0.,g.x), smoothstep(w,0.,g.y));
    col = mix(vec3(1.,.32,.62), vec3(.06,.02,.14) + vec3(.2,.85,1.)*ln, smoothstep(0.,.12,-y));
  }
  return col;
}
vec3 peaks(vec3 d){
  float y = d.y; vec2 h = normalize(d.xz + 1e-5);
  vec3 col = mix(vec3(1.,.78,.62), vec3(.55,.66,.92), smoothstep(0.,.45,y)); col = mix(col, vec3(.25,.38,.74), smoothstep(.4,1.,y));
  col += vec3(1.,.75,.45)*.6*pow(max(dot(d, normalize(vec3(-.5,.16,-.85))),0.),60.);
  for (int i = 0; i < 4; i++) {
    float f = float(i), n = fbm(vec3(h*(2.6+f*1.1), f*7.3));
    float top = .34 - f*.085 + (n-.5)*(.55-f*.07);
    vec3 m = mix(vec3(.70,.68,.86), vec3(.10,.15,.30), f/3.);
    float snow = (1.-f*.3)*smoothstep(.10,.02,top-y)*smoothstep(.12,.3,top);
    m = mix(m, vec3(1.,.95,.95), clamp(snow,0.,1.)*.8);
    m = mix(m, vec3(1.,.80,.70), smoothstep(.2,-.05,y)*(.45-f*.12));
    col = mix(col, m, smoothstep(.003,-.003,y-top));
  }
  return mix(col, vec3(.07,.10,.21), smoothstep(-.02,-.5,y));
}
vec3 holo(vec3 d){
  float t = uTime*.06; vec3 q = d*1.1;
  float a = fbm(q + vec3(t,0.,-t)), b = fbm(q*1.6 + a*2.2 + vec3(0.,t,0.));
  vec3 c = .5 + .5*cos(6.2831*(b*1.5 + a*.6 + vec3(0.,.33,.67)));
  c = mix(vec3(.90,.88,.98), c, .42);
  return c + vec3(.18)*pow(.5+.5*sin(b*26.), 6.);
}
vec3 nebula(vec3 d){
  float t = uTime*.01; float a = fbm(d*1.8 + t), b = fbm(d*3.4 + a*2.4), c = fbm(d*2.3 + vec3(5.,b*1.8,1.));
  vec3 col = vec3(.015,.01,.05);
  col += vec3(.85,.18,.60)*smoothstep(.45,.85,b)*1.2; col += vec3(.16,.35,1.)*smoothstep(.42,.8,c)*1.0;
  col += vec3(1.,.65,.35)*smoothstep(.55,.85,a*.5+b*.55)*.9;
  col *= .35 + .9*smoothstep(.3,.65,a);
  return col + starf(d,110.)*1.2 + starf(d.zxy,210.)*.8;
}
vec3 tunnel(vec3 d){
  float r = length(d.xy), z = abs(d.z)/max(r,.001), a = atan(d.y,d.x);
  float s = z*2.2 - uTime*.35*sign(-d.z), id = floor(s), f = abs(fract(s)-.5);
  float w = .05 + z*.012, ring = smoothstep(w,0.,f), halo = exp(-f*9.);
  vec3 c = .5 + .5*cos(6.2831*(id*.13 + vec3(0.,.33,.67)) + a);
  c = mix(c, vec3(1.,.25,.75), .25);
  return (vec3(.02,.015,.05) + c*ring*1.1 + c*halo*.28)*smoothstep(14.,3.,z) + vec3(.05,.02,.10);
}
vec3 dunes(vec3 d){
  float y = d.y; vec2 h = normalize(d.xz + 1e-5);
  vec3 col = mix(vec3(1.,.82,.58), vec3(.38,.70,.86), smoothstep(0.,.5,y));
  float s = dot(d, normalize(vec3(.45,.32,-.83)));
  col = mix(col, vec3(1.,.98,.88), smoothstep(.9965,.9975,s)); col += vec3(1.,.8,.5)*.4*pow(max(s,0.),40.);
  for (int i = 0; i < 4; i++) {
    float f = float(i), n = n3(vec3(h*(1.8+f*.5), f*5.1)), top = .16 - f*.12 + (n-.5)*.30;
    float lit = smoothstep(.35,.65,n3(vec3(h*(3.6+f), f*5.1 + y*2.)));
    vec3 m = mix(vec3(.72,.36,.24), vec3(.98,.70,.42), lit); m = mix(vec3(1.,.80,.60), m, .45+f*.18);
    m *= .97 + .03*sin(y*260. + n*40.);
    col = mix(col, m, smoothstep(.003,-.003,y-top));
  }
  return col;
}
vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c*p.x - s*p.y, s*p.x + c*p.y); }
vec3 pal(float t){ return .5 + .5*cos(6.2831*(t + vec3(0.,.33,.67))); }
vec4 voro(vec3 p){ // two nearest distances, cell hash, height in the cell
  vec3 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.; vec3 en = i;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(float(x),float(y),float(z)), c = i + g;
    vec3 o = texelFetch(uGur, ivec3(c) & 63, 0).gba; float l = length(g + o - f);
    if (l < a) { b = a; a = l; en = c; } else if (l < b) b = l;
  }
  id = h3(en+21.);
  return vec4(a, b, id, 0.);
}
vec3 blackhole(vec3 d){
  vec3 C = normalize(vec3(0.,.12,-1.)), rt = normalize(cross(C, vec3(0.,1.,0.))), vu = cross(rt, C);
  float z = dot(d,C); vec2 q = vec2(dot(d,rt), dot(d,vu))/max(z,.02); float R = length(q) + 1e-4;
  vec3 sd = z > 0. ? normalize(d - (rt*q.x + vu*q.y)/R*.03/max(R-.16,.03)) : d;
  float nb = fbm(sd*2.2);
  vec3 col = starf(sd,120.)*vec3(1.,.95,.9) + starf(sd.yzx,220.)*.7 + mix(vec3(.02,.01,.05), vec3(.28,.09,.22), smoothstep(.45,.8,nb));
  if (z <= 0.) return col;
  col *= smoothstep(.215,.235,R);
  vec2 k = rot(q,.22); vec2 e2 = vec2(k.x, k.y/.17); float e = length(e2), a = atan(e2.y,e2.x) - uTime*.25;
  float st = n3(vec3(cos(a)*2.5, sin(a)*2.5, e*26.))*.7 + n3(vec3(cos(a)*7., sin(a)*7., e*60.))*.5;
  float disk = smoothstep(.30,.36,e)*smoothstep(1.35,.45,e)*(.35+st);
  float dop = clamp(1. - .75*k.x/max(e,.1), .2, 2.);
  vec3 hot = mix(vec3(1.,.28,.06), vec3(1.,.93,.75), smoothstep(1.,.34,e));
  if (k.y < 0. || R > .225) col += hot*disk*dop*1.5;
  col += vec3(1.,.72,.42)*exp(-abs(R-.262)*38.)*(.6+.5*dop)*.8 + vec3(1.,.95,.85)*exp(-abs(R-.228)*160.);
  return col + vec3(1.,.35,.12)*.14*exp(-R*2.2);
}
vec3 chrome(vec3 d){
  float t = uTime*.06; vec3 p = d*1.7;
  p += 1.5*(vec3(n3k(p+t), n3k(p+vec3(5.2,t,1.3)), n3k(p+vec3(9.1,2.7,-t)))-.5);
  p += 1.1*(vec3(n3k(p*1.6+3.), n3k(p*1.6+vec3(7.,-t,2.)), n3k(p*1.6+vec3(1.,8.,t)))-.5);
  float m = n3k(p*1.15), v = .5 + .5*sin(m*30.), w = .5 + .5*sin(m*30. + 1.1);
  vec3 c = mix(vec3(.015,.02,.045), vec3(.60,.66,.78), smoothstep(.12,.62,v));
  c = mix(c, vec3(1.), smoothstep(.80,.97,v));
  return mix(c, pal(m*2.2 + .55), .26*w*(1.-v) + .05);
}
vec3 thunder(vec3 d){
  float y = d.y, t = uTime; vec3 q = d*vec3(2.4,4.2,2.4) + vec3(t*.02,0.,0.);
  float c = fbm(q), c2 = fbm(q + vec3(0.,.3,0.)); float sh = clamp(.45+(c-c2)*3.,0.,1.);
  vec3 col = mix(vec3(.05,.06,.13), vec3(.30,.31,.46), sh*smoothstep(.3,.7,c));
  col = mix(vec3(.34,.22,.48), col, smoothstep(0.,.25,abs(y)));
  for (int i = 0; i < 4; i++) {
    float f = float(i), az = atan(d.x, -d.z) - (-1.15 + f*.72 + .2*sin(f*9.));
    float fl = .18 + .82*pow(.5 + .5*sin(t*.55 + f*1.9), 10.);
    float wob = (n3(vec3(y*9., f*7., 1.))-.5)*.30 + (n3(vec3(y*34., f*3., 2.))-.5)*.08;
    float l = abs(az - wob), br = abs(az - wob*1.2 - (.32-y)*.5*step(y,.32));
    float m = smoothstep(-.01,.03,y)*smoothstep(.62,.35,y);
    col += (vec3(.75,.80,1.)*smoothstep(.007,.001,l)*1.6 + vec3(.50,.36,1.)*.011/(l+.012) + vec3(.6,.6,1.)*smoothstep(.004,.0,br)*step(y,.32)*.8)*m*fl;
    col += vec3(.36,.30,.75)*exp(-az*az*5.)*smoothstep(.1,.5,y)*c*fl*.8;
  }
  if (y < 0.) { vec2 p = d.xz/max(-y,.02); float w = n3(vec3(p*2.2, t*.5)); col = mix(col, vec3(.04,.05,.12) + vec3(.40,.34,.80)*pow(w,4.)*1.3, smoothstep(0.,.12,-y)); }
  return col;
}
vec3 magma(vec3 d){
  float t = uTime*.06; vec3 p = d*3.2; p += .35*(fbm(p + t) - .5);
  vec4 v = voro(p), w = voro(p*2.7 + 5.); float e = v.y - v.x, e2 = w.y - w.x;
  float heat = .55 + .45*sin(uTime*.5 + v.z*6.28) + .5*fbm(d*2. - t);
  vec3 rock = mix(vec3(.035,.02,.03), vec3(.17,.10,.10), fbm(p*4.))*(.6+.6*v.z);
  vec3 glow = mix(vec3(1.,.16,.02), vec3(1.,.88,.45), smoothstep(.10,.0,e));
  vec3 c = rock + glow*(smoothstep(.16,.02,e)*1.1 + exp(-e*7.)*.35)*heat;
  return c + vec3(1.,.30,.05)*smoothstep(.07,.0,e2)*.55*heat;
}
vec3 kaleido(vec3 d){
  vec2 p = d.xy/(.35 + abs(d.z))*1.1; float t = uTime*.07, r0 = length(p);
  float a = atan(p.y,p.x), s = 6.2831/10.; a = abs(mod(a, s) - s*.5); p = r0*vec2(cos(a), sin(a));
  vec3 c = vec3(.04,.01,.09);
  for (int i = 0; i < 6; i++) {
    float f = float(i); p = abs(p) - vec2(.34 + .08*sin(t*1.7), .16); p = rot(p, t + f*.35)*1.32;
    float l = min(abs(p.x), abs(length(p) - .42));
    c += pal(f*.14 + r0*.5 + t)*(.012/(l + .014))*(.42 - f*.035);
  }
  return c*2.1/(1. + c*.55);
}
vec3 crystals(vec3 d){
  vec3 p = d*2.6 + vec3(0.,uTime*.01,0.); vec4 v = voro(p), w = voro(p*2.3 + 9.); float e = v.y - v.x;
  float lit = .5 + .5*sin(v.z*40. + dot(d, vec3(5.,3.,4.)) + uTime*.25);
  vec3 c = mix(vec3(.09,.03,.28), mix(vec3(.30,.65,1.), vec3(1.,.42,.88), v.z), lit*.8);
  c *= .45 + .75*smoothstep(0.,.8,v.x) + .35*w.z;
  c += vec3(.75,.92,1.)*smoothstep(.05,.0,e)*.9 + vec3(.8,.6,1.)*smoothstep(.03,.0,w.y-w.x)*.28;
  return c + vec3(1.)*pow(lit,18.)*.45;
}
vec3 warpspeed(vec3 d){
  float r = acos(clamp(abs(d.z),0.,1.)), a = atan(d.y,d.x)/6.2831 + .5; vec3 c = mix(vec3(.02,.03,.12), vec3(.01,.005,.03), smoothstep(0.,1.2,r));
  for (int i = 0; i < 4; i++) {
    float f = float(i), n = 70. + f*55., id = floor(a*n), h = h3(vec3(id, f*3., 1.)), g = abs(fract(a*n)-.5);
    float z = fract(.22/tan(max(r,.02))*(.6+h) + h*7. + uTime*(.25+.5*h)*(d.z < 0. ? 1. : -1.));
    float s = pow(z, 7.)*smoothstep(.5,.05,g)*step(.35,h)*smoothstep(.03,.4,r);
    c += s*mix(vec3(.35,.60,1.), mix(vec3(1.,.5,.95), vec3(1.), h3(vec3(id,f,4.))), h)*1.5;
  }
  return c + vec3(.65,.80,1.)*(exp(-r*9.)*1.2 + exp(-r*2.6)*.22);
}
vec3 digital(vec3 d){
  vec3 c = vec3(0.,.025,.02); float el = asin(clamp(d.y,-1.,1.)), az = atan(d.z,d.x)/6.2831 + .5;
  for (int i = 0; i < 2; i++) {
    float f = float(i), n = 110. + f*90.; vec2 g = vec2(az*n, el*n/6.2831*.72), id = floor(g), q = fract(g);
    float h = h3(vec3(id.x, f*5., 2.)), head = fract(id.y*(.028 + .03*h) + uTime*(.10+.16*h) + h*9.);
    float tr = pow(head, 5.), ch = floor(uTime*(1.+3.*h3(vec3(id,f))) + h*20.);
    vec2 px = floor(q*vec2(6.,7.)); float in_ = step(1.,px.x)*step(px.x,4.)*step(1.,px.y)*step(px.y,5.);
    float gl = step(.46, h3(vec3(px + id*7., ch + f)))*in_;
    c += gl*(vec3(.10,1.,.45)*tr + vec3(.75,1.,.85)*smoothstep(.965,1.,head))*(1. - f*.55);
  }
  c += vec3(0.,.22,.12)*exp(-abs(d.y)*5.)*.6;
  return c*smoothstep(1.,.8,abs(d.y)) ;
}
vec3 galaxy(vec3 d){
  float nb = fbm(d*2.4 + 3.); vec3 c = vec3(.012,.012,.04) + vec3(.10,.06,.20)*smoothstep(.4,.8,nb) + starf(d,120.) + starf(d.yzx,230.)*.6;
  vec3 N = normalize(vec3(.28,.78,.56)), O = vec3(0.,1.15,-3.6); float dn = dot(d,N);
  float t = dot(O,N)/(abs(dn) < .001 ? .001 : dn);
  if (t > 0.) {
    vec3 u = normalize(cross(N, vec3(0.,0.,1.))), v = cross(N,u), P = d*t - O; vec2 p = vec2(dot(P,u), dot(P,v))/1.9;
    float r = length(p) + 1e-4, a = atan(p.y,p.x), tw = a*2. + log(r)*5.2 + uTime*.12;
    float n = fbm(vec3(rot(p, -uTime*.03)*4.5, 2.)), arm = pow(.5 + .5*cos(tw + (n-.5)*2.6), 2.2);
    float fade = exp(-r*1.5)*smoothstep(2.2,1.1,r);
    c += (mix(vec3(.28,.48,1.), vec3(1.,.45,.82), smoothstep(.3,.75,n))*arm*1.9*(.4+n) + vec3(.32,.22,.5)*.35)*fade;
    c += vec3(1.,.55,.75)*step(.955,h3(vec3(floor(p*46.),3.)))*arm*fade*1.3; c += vec3(1.,.86,.62)*(exp(-r*9.)*1.6 + exp(-r*3.6)*.5);
  }
  return c;
}
vec3 inferno(vec3 d){
  float y = d.y, t = uTime*.45; vec2 h = normalize(d.xz + 1e-5);
  vec3 q = vec3(h*3.0, y*2.4 - t*1.6); float n = fbm(q + fbm(q*1.5 + t*.3)*1.1);
  float f = clamp((n-.5)*3.1 + .52 - max(y,0.)*1.0 - max(-y,0.)*.45, 0., 1.3);
  vec3 c = mix(vec3(.045,.008,.012), vec3(.75,.06,.01), smoothstep(.12,.42,f)); c = mix(c, vec3(1.,.42,.03), smoothstep(.38,.66,f)); c = mix(c, vec3(1.,.90,.45), smoothstep(.64,.98,f));
  vec3 s = vec3(h*16., y*14. - uTime*1.3), si = floor(s); float sk = step(.965,h3(si))*smoothstep(.22,.0,length(fract(s)-.5));
  return c + vec3(1.,.6,.2)*sk*smoothstep(-.1,.2,y)*1.5;
}
vec3 extreme(vec3 d){
  return uMode < 14.5 ? blackhole(d) : uMode < 15.5 ? chrome(d) : uMode < 16.5 ? thunder(d) : uMode < 17.5 ? magma(d) : uMode < 18.5 ? kaleido(d)
    : uMode < 19.5 ? crystals(d) : uMode < 20.5 ? warpspeed(d) : uMode < 21.5 ? digital(d) : uMode < 22.5 ? galaxy(d) : inferno(d);
}
void main(){
  vec3 d = normalize(vDir);
  if (uMode > .5) { vec3 sc = uMode < 1.5 ? lava(d) : uMode < 2.5 ? city(d) : uMode < 3.5 ? under(d) : uMode < 4.5 ? whiteRoom(d) : uMode < 5.5 ? diamonds(d) : uMode < 6.5 ? vec3(0.) : uMode < 7.5 ? synth(d) : uMode < 8.5 ? peaks(d) : uMode < 9.5 ? holo(d) : uMode < 10.5 ? nebula(d) : uMode < 11.5 ? tunnel(d) : uMode < 12.5 ? dunes(d) : uMode < 13.5 ? mix(uHor, uZen, smoothstep(-.55,.65,d.y)) : extreme(d); sc = max(sc, vec3(0.)); gl_FragColor = vec4(lin(sc), 1.); return; }
  float y = d.y; float t = uTime*0.004;
  vec3 zen = uZen, mid = uMid, hor = uHor;
  vec3 sky = mix(hor, mid, smoothstep(.0,.22,y)); sky = mix(sky, zen, smoothstep(.18,.85,y));
  // puffy clouds above, denser toward the horizon
  vec3 q = d*vec3(2.3,5.0,2.3) + vec3(t,0.,t*.5);
  float c = 0., c2 = 0.;
  if (y > -.02 && uClouds > 0.) { c = fbm(q); c2 = fbm(q + vec3(0.,.22,0.)); }
  float low = 1. - smoothstep(.0,.55,y);
  float cov = mix(.64,.40,low);
  float m = smoothstep(cov, cov+.2, c) * smoothstep(-.02,.06,y) * uClouds;
  vec3 sp = d*160.; float sh = h3(floor(sp));
  sky += uStars * step(.965, sh) * smoothstep(.22,.0,length(fract(sp)-.5)) * smoothstep(.0,.25,y) * (.6+.4*sin(uTime*2.+sh*60.));
  if (uAurora > 0. && y > 0.) {
  float af = fbm(vec3(d.x*1.6, uTime*.03, d.z*1.6));
  float cur = exp(-pow((y - .28 - af*.22)*7.,2.)) * smoothstep(.0,.1,y) * (.5+.8*fbm(vec3(d.xz*9., uTime*.05)));
  sky += uAurora * cur * mix(vec3(.2,1.,.65), vec3(1.,.35,.8), smoothstep(.2,.55,y+af*.2)) * .8;
  }
  float lit = clamp(.62 + (c-c2)*3.2, 0., 1.);
  vec3 cloud = mix(uCdark, uClit, lit);
  cloud = mix(cloud, hor, low*.3);
  if (uPlanet > 0.) {
    vec3 P = normalize(vec3(-.17,.13,-.95));
    vec3 rt = normalize(cross(P, vec3(0.,1.,0.))), vu = cross(rt, P);
    float z = dot(d, P);
    if (z > 0.) {
      vec2 q = vec2(dot(d, rt), dot(d, vu)) / z / .13;
      float ca = cos(.38), sa = sin(.38);
      vec2 qr = vec2(ca*q.x - sa*q.y, sa*q.x + ca*q.y);
      float rr = length(vec2(qr.x, qr.y/.26));
      float ring = smoothstep(1.32,1.38,rr) * (1. - smoothstep(2.22,2.32,rr));
      ring *= clamp(.55 + .3*sin(rr*40.) + .35*(n3(vec3(rr*24.,1.,1.)) - .5), 0., 1.);
      ring *= 1. - .7*smoothstep(1.86,1.9,rr)*(1. - smoothstep(1.94,1.98,rr));
      vec3 rc = mix(vec3(1.,.84,.92), vec3(.82,.80,1.), smoothstep(1.4,2.2,rr));
      float pr = length(q);
      vec3 c0 = sky + vec3(1.,.8,.95)*.14*exp(-max(pr-1.,0.)*2.5)*step(1.,pr);
      if (qr.y > 0.) c0 = mix(c0, rc, ring*.9);
      if (pr < 1.) {
        vec3 n = vec3(q, sqrt(1. - pr*pr));
        float band = sin(q.y*8. + fbm(vec3(q*2.2, 2.))*3.2);
        vec3 pc = mix(vec3(1.,.70,.84), vec3(.76,.72,1.), band*.5+.5);
        pc = mix(pc, vec3(1.,.92,.82), smoothstep(.55,1.,sin(q.y*21.+1.))*.4);
        float dif = clamp(dot(n, normalize(vec3(-.45,.5,.75))), 0., 1.);
        float shadow = 1. - .35*smoothstep(.1,.0,abs(qr.y + .12)) * step(0., -qr.y + .2);
        pc *= (.42 + .72*dif) * shadow;
        pc += vec3(1.,.82,.95) * pow(1. - n.z, 3.) * .55;
        c0 = mix(c0, pc, smoothstep(1., .985, pr));
      }
      if (qr.y <= 0.) c0 = mix(c0, rc, ring*.9);
      sky = mix(sky, c0, uPlanet);
    }
  }
  vec3 up = mix(sky, cloud, m);
  // cloud sea below with ocean blue in the gaps
  float ny = max(-y, .015);
  vec2 p = d.xz/ny*.55 + vec2(t*6., t*3.);
  float s = 0., s2 = 0.;
  if (y < .02 && uSeaAmt > 0.) { s = fbm(vec3(p*.9, 1.3)); s2 = fbm(vec3(p*.9 + vec2(.06,.06), 1.3)); }
  float gap = smoothstep(.33,.43,s);
  float slit = clamp(.6 + (s - s2)*3.5, 0., 1.);
  vec3 sea = mix(uSea, mix(uCdark, uClit, slit), gap*uClouds);
  sea = mix(sea, mix(hor, mid*.55, smoothstep(.0,.7,-y)), 1. - uSeaAmt);
  sea = mix(sea, hor, 1. - smoothstep(.0,.32,-y));
  vec3 col = mix(sea, up, smoothstep(-.02,.02,y));
  col += hor*.15*exp(-abs(y)*14.);
  gl_FragColor = vec4(lin(col), 1.);
}`;
const skyVert = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const THEMES = {
  'Aurora night': {
    zen: [0.02, 0.03, 0.1],
    mid: [0.06, 0.07, 0.2],
    hor: [0.22, 0.15, 0.38],
    cd: [0.09, 0.09, 0.2],
    cl: [0.34, 0.32, 0.55],
    sea: [0.03, 0.07, 0.18],
    clouds: 0.65,
    stars: 1.4,
    aurora: 1,
    seaAmt: 1,
    envInt: 1.5,
    lights: [
      [0x3dffb0, 5, -18, 16, -22, 8],
      [0xff5ec8, 5, 22, 12, -12, 7],
      [0x8fa4ff, 2.5, 0, -22, 20, 10],
      [0xffffff, 4, -20, 26, 20, 3],
    ],
    floor: 0xb9b2ff,
    css: 'linear-gradient(#060a22,#16245a 45%,#3be3a6 62%,#ff5ec8)',
  },
  Studio: {
    zen: [0.07, 0.06, 0.11],
    mid: [0.15, 0.13, 0.21],
    hor: [0.33, 0.28, 0.42],
    cd: [0, 0, 0],
    cl: [0, 0, 0],
    sea: [0, 0, 0],
    clouds: 0,
    stars: 0,
    aurora: 0,
    seaAmt: 0,
    envInt: 1.4,
    lights: [
      [0xffffff, 7, -20, 18, 16, 7],
      [0xffd6ec, 5, 22, 10, -18, 5],
      [0xffffff, 3, 0, 32, 0, 9],
      [0xb9a6ff, 1.6, 18, -10, 18, 8],
    ],
    floor: 0xd8d0ff,
    css: 'radial-gradient(circle at 50% 70%,#55487a,#120e1e 75%)',
  },
  'Lava lamp': {
    mode: 1,
    zen: [0.3, 0.1, 0.64],
    mid: [1, 0.3, 0.62],
    hor: [1, 0.62, 0.26],
    sea: [0.2, 0.72, 1],
    cd: [0, 0, 0],
    cl: [0, 0, 0],
    clouds: 0,
    stars: 0,
    aurora: 0,
    seaAmt: 0,
    grid: 0.45,
    animEnv: true,
    lights: [
      [0xffffff, 5, -20, 28, 18, 3],
      [0xffc2e0, 2.5, 22, 8, -16, 5],
    ],
    floor: 0xffffff,
    css: 'radial-gradient(circle at 30% 35%,#ff5aa0,transparent 45%),radial-gradient(circle at 72% 68%,#38b8ff,transparent 50%),radial-gradient(circle at 70% 25%,#ffa040,transparent 40%),#4a1aa0',
  },
  'City night': {
    mode: 2,
    zen: [0, 0, 0],
    mid: [0, 0, 0],
    hor: [0, 0, 0],
    sea: [0, 0, 0],
    cd: [0, 0, 0],
    cl: [0, 0, 0],
    clouds: 0,
    stars: 0,
    aurora: 0,
    seaAmt: 0,
    grid: 0.35,
    envInt: 1.5,
    lights: [
      [0xff3d9a, 7, -26, 6, -8, 6],
      [0x3dd6ff, 7, 26, 7, -4, 6],
      [0xffa64d, 3, 0, -30, 6, 16],
      [0xffffff, 3.5, -10, 28, 22, 3],
      [0xb06bff, 3, 0, 10, -30, 6],
    ],
    floor: 0xc8b8ff,
    css: 'radial-gradient(circle at 25% 30%,#ff5c9a 0 7%,transparent 8%),radial-gradient(circle at 70% 38%,#5ccfff 0 9%,transparent 10%),radial-gradient(circle at 52% 22%,#ffc061 0 5%,transparent 6%),linear-gradient(#070818 35%,#3a1844 62%,#ffb25a 64%,#120a1e 68%)',
  },
  Underwater: {
    mode: 3,
    zen: [0, 0, 0],
    mid: [0, 0, 0],
    hor: [0, 0, 0],
    sea: [0, 0, 0],
    cd: [0, 0, 0],
    cl: [0, 0, 0],
    clouds: 0,
    stars: 0,
    aurora: 0,
    seaAmt: 0,
    grid: 0,
    fog: [0x1d7891, 0.03],
    animEnv: true,
    envInt: 1.4,
    lights: [
      [0xb8fbff, 6, 0, 34, 0, 16],
      [0xffffff, 4, -16, 26, 14, 4],
      [0x5ce0d0, 2, 0, -24, 0, 14],
    ],
    floor: 0xbff4ff,
    css: 'radial-gradient(ellipse 30% 60% at 40% 0,rgba(220,255,255,.7),transparent),linear-gradient(#7fe3ea,#1d7d99 55%,#d9c99a)',
  },
  White: {
    mode: 4,
    zen: [0, 0, 0],
    mid: [0, 0, 0],
    hor: [0, 0, 0],
    sea: [0, 0, 0],
    cd: [0, 0, 0],
    cl: [0, 0, 0],
    clouds: 0,
    stars: 0,
    aurora: 0,
    seaAmt: 0,
    grid: 0,
    envInt: 1.1,
    lights: [
      [0xffffff, 5, -20, 22, 16, 6],
      [0xffffff, 3, 22, 14, -14, 5],
      [0x000000, 0, 0, 2, -32, 13],
      [0x000000, 0, 32, -4, 6, 9],
      [0x000000, 0, -30, 6, -6, 7],
    ],
    floor: 0xffffff,
    css: 'linear-gradient(#ffffff,#e8e8ee)',
  },
  Diamonds: {
    mode: 5,
    zen: [0, 0, 0],
    mid: [0, 0, 0],
    hor: [0, 0, 0],
    sea: [0, 0, 0],
    cd: [0, 0, 0],
    cl: [0, 0, 0],
    clouds: 0,
    stars: 0,
    aurora: 0,
    seaAmt: 0,
    grid: 0,
    envInt: 1.1,
    lights: [
      [0xffffff, 5, -20, 24, 16, 5],
      [0xe6dcff, 2.5, 22, 12, -16, 5],
      [0x2a2340, 1, 0, 0, -32, 9],
    ],
    floor: 0xf1ecff,
    css: 'repeating-conic-gradient(from 45deg,#ffffff 0 25%,#e2daf7 0 50%) 0 0/14px 14px',
  },
  'Prism void': {
    mode: 6,
    zen: [0, 0, 0],
    mid: [0, 0, 0],
    hor: [0, 0, 0],
    sea: [0, 0, 0],
    cd: [0, 0, 0],
    cl: [0, 0, 0],
    clouds: 0,
    stars: 0,
    aurora: 0,
    seaAmt: 0,
    grid: 0,
    bloom: 0.08,
    envInt: 1.2,
    envBlur: 0.09,
    lights: [
      [0xffffff, 8, 24.4, 6, 8.9, 9, 20, 1],
      [0x2a55ff, 4.5, 11.0, 2, 23.6, 9, 20, 1],
      [0xffffff, 6, -8.9, -3, 24.4, 9, 20, 1],
      [0xffa98a, 2.5, -23.6, 8, 11.0, 9, 20, 1],
      [0xffffff, 7, -24.4, 0, -8.9, 9, 20, 1],
      [0x6a55ff, 4, -11.0, -5, -23.6, 9, 20, 1],
      [0xffffff, 6, 8.9, 4, -24.4, 9, 20, 1],
      [0x5fd0ff, 3.5, 23.6, 1, -11.0, 9, 20, 1],
      [0xffffff, 4, 0, 28, 0, 16, 1, 10],
    ],
    floor: 0x9aa4ff,
    css: 'linear-gradient(90deg,#000 20%,#1f4dff 24%,#000 28%,#000 48%,#ff2bd6 52%,#000 56%,#000 72%,#2ee6ff 76%,#000 80%)',
  },
  'Mint dream': {
    zen: [0.5, 0.84, 0.86],
    mid: [0.85, 0.95, 0.9],
    hor: [1, 0.95, 0.84],
    cd: [0.68, 0.84, 0.84],
    cl: [1, 1, 0.97],
    sea: [0.42, 0.84, 0.78],
    clouds: 1,
    stars: 0,
    aurora: 0,
    seaAmt: 1,
    floor: 0xe6fff6,
    css: 'linear-gradient(#7fd6db,#dcf3e6 55%,#fff1d6)',
  },
};
{
  const O = [0, 0, 0],
    base = {
      zen: O,
      mid: O,
      hor: O,
      sea: O,
      cd: O,
      cl: O,
      clouds: 0,
      stars: 0,
      aurora: 0,
      seaAmt: 0,
      floor: 0xffffff,
    };
  const key = [
    [0xffffff, 6, -20, 26, 16, 5],
    [0xffffff, 3, 24, 10, -14, 5],
  ];
  Object.assign(THEMES, {
    'Blue sky': {
      ...base,
      zen: [0.16, 0.42, 0.86],
      mid: [0.42, 0.7, 0.97],
      hor: [0.86, 0.95, 1],
      cd: [0.66, 0.77, 0.92],
      cl: [1, 1, 1],
      sea: [0.2, 0.52, 0.84],
      clouds: 1,
      seaAmt: 1,
      css: 'radial-gradient(ellipse at 35% 62%,#fff 0 22%,transparent 24%),radial-gradient(ellipse at 62% 68%,#fff 0 20%,transparent 22%),linear-gradient(#2a6bdb,#bfe4ff)',
    },
    Sunset: {
      ...base,
      zen: [0.22, 0.16, 0.46],
      mid: [0.9, 0.38, 0.46],
      hor: [1, 0.74, 0.4],
      cd: [0.5, 0.22, 0.44],
      cl: [1, 0.7, 0.52],
      sea: [0.4, 0.18, 0.42],
      clouds: 0.9,
      seaAmt: 1,
      floor: 0xffe0d0,
      lights: [
        [0xffb060, 8, -22, 6, -20, 5],
        [0xff6f9a, 3, 22, 14, 14, 6],
        [0xffffff, 4, 0, 30, 10, 4],
      ],
      css: 'linear-gradient(#38297a,#e66175 55%,#ffbd66)',
    },
    'Cotton candy': {
      ...base,
      zen: [0.6, 0.62, 0.98],
      mid: [0.97, 0.72, 0.92],
      hor: [1, 0.9, 0.94],
      cd: [0.84, 0.66, 0.9],
      cl: [1, 0.95, 0.98],
      sea: [0.7, 0.72, 1],
      clouds: 1,
      planet: 1,
      seaAmt: 1,
      floor: 0xffeafa,
      css: 'linear-gradient(#999efa,#f8b8eb 55%,#ffe6f0)',
    },
    'Deep space': {
      ...base,
      zen: [0.01, 0.01, 0.04],
      mid: [0.03, 0.03, 0.1],
      hor: [0.1, 0.07, 0.22],
      stars: 1.6,
      planet: 1,
      envInt: 1.5,
      lights: key,
      floor: 0xb9b2ff,
      css: 'radial-gradient(circle at 50% 52%,#ffb3d6 0 22%,transparent 24%),linear-gradient(155deg,transparent 46%,#d9c8ff 47% 52%,transparent 53%),#080818',
    },
    Nebula: {
      ...base,
      mode: 10,
      envInt: 1.6,
      lights: key,
      floor: 0xc8b8ff,
      css: 'radial-gradient(circle at 35% 40%,#e0489f,transparent 50%),radial-gradient(circle at 70% 65%,#3a6bff,transparent 50%),#080414',
    },
    Synthwave: {
      ...base,
      mode: 7,
      envInt: 1.5,
      lights: [
        [0xff5aa8, 6, 0, 8, -26, 8],
        [0x3dd6ff, 5, 22, 4, 16, 6],
        [0xffffff, 4, -14, 28, 12, 4],
      ],
      floor: 0xd8b8ff,
      css: 'radial-gradient(circle at 50% 50%,#ffc25a 0 24%,transparent 26%),linear-gradient(#1a0838,#ff529e 62%,#33d9ff 63% 66%,#14062c 67%)',
    },
    'Neon tunnel': {
      ...base,
      mode: 11,
      envInt: 1.6,
      animEnv: true,
      lights: key,
      floor: 0xc8c0ff,
      css: 'repeating-radial-gradient(circle,#0a0616 0 4px,#ff48c0 5px,#0a0616 7px 9px,#3dd6ff 10px,#0a0616 12px)',
    },
    Hologram: {
      ...base,
      mode: 9,
      animEnv: true,
      envInt: 1.2,
      lights: [...key, [0x2a2340, 1, 0, 0, -32, 8]],
      css: 'conic-gradient(from 40deg,#ffd0ec,#cfdcff,#c4fff2,#fff5c4,#ffd0ec)',
    },
    Mountains: {
      ...base,
      mode: 8,
      lights: [
        [0xffd0a0, 7, -18, 8, -26, 5],
        [0xffffff, 4, 10, 30, 12, 5],
      ],
      floor: 0xdfe6ff,
      css: 'linear-gradient(145deg,transparent 58%,#26345f 59%),linear-gradient(215deg,transparent 52%,#8f8fc0 53%),linear-gradient(#6f8fdc,#ffc9a0)',
    },
    Desert: {
      ...base,
      mode: 12,
      lights: [
        [0xfff0d0, 8, 14, 11, -26, 4],
        [0xffffff, 3, -18, 26, 14, 6],
      ],
      floor: 0xffe8cc,
      css: 'radial-gradient(circle at 68% 30%,#fff8dc 0 10%,transparent 12%),linear-gradient(165deg,transparent 55%,#e0935a 56%),linear-gradient(#62b2da,#ffd194)',
    },
    'Black hole': {
      ...base,
      mode: 14,
      animEnv: true,
      envInt: 1.7,
      lights: [
        [0xff9a50, 7, 0, 5, -28, 8],
        [0xffffff, 5, -22, 22, 14, 5],
        [0x6a8cff, 3, 24, 6, 10, 6],
      ],
      floor: 0xffd8c0,
      css: '#120a14',
    },
    'Liquid chrome': {
      ...base,
      mode: 15,
      animEnv: true,
      envInt: 1.3,
      floor: 0xe8ecff,
      css: 'linear-gradient(120deg,#111,#eef 40%,#223 60%,#fff)',
    },
    Thunderstorm: {
      ...base,
      mode: 16,
      animEnv: true,
      envInt: 1.7,
      lights: [
        [0xb9a8ff, 7, -10, 14, -24, 5],
        [0xffffff, 5, 16, 26, 12, 4],
      ],
      floor: 0xc8c4ff,
      css: '#2a2848',
    },
    Magma: { ...base, mode: 17, animEnv: true, envInt: 1.6, lights: key, floor: 0xffc8a8, css: '#b8320a' },
    Kaleidoscope: { ...base, mode: 18, animEnv: true, envInt: 1.4, lights: key, css: '#a03ad0' },
    'Crystal cave': {
      ...base,
      mode: 19,
      animEnv: true,
      envInt: 1.4,
      lights: key,
      floor: 0xd8d0ff,
      css: '#5a6ae0',
    },
    'Warp speed': {
      ...base,
      mode: 20,
      animEnv: true,
      envInt: 1.7,
      lights: key,
      floor: 0xc8d8ff,
      css: '#1a2a68',
    },
    'Digital rain': {
      ...base,
      mode: 21,
      animEnv: true,
      envInt: 1.6,
      lights: [
        [0x6dffb0, 5, -20, 20, 14, 5],
        [0xffffff, 5, 20, 24, 10, 4],
      ],
      floor: 0xb8ffd8,
      css: '#063a20',
    },
    Galaxy: { ...base, mode: 22, animEnv: true, envInt: 1.7, lights: key, floor: 0xc8c8ff, css: '#3a2a70' },
    Inferno: {
      ...base,
      mode: 23,
      animEnv: true,
      envInt: 1.5,
      lights: [
        [0xffb060, 6, 0, -10, -24, 9],
        [0xffffff, 4, -16, 26, 14, 4],
      ],
      floor: 0xffc090,
      css: '#e05010',
    },
    Custom: {
      ...base,
      mode: 13,
      zen: [0.227, 0.11, 0.561],
      hor: [1, 0.561, 0.722],
      css: 'linear-gradient(#3a1c8f,#ff8fb8)',
    },
  });
}
for (const k in THEMES) if (resimYolu('backgrounds', k)) THEMES[k].css = `url(${resimYolu('backgrounds', k)}) center/cover`;
const skyMat = new THREE.ShaderMaterial({
  uniforms: {
    uGur: { value: gurTx },
    uTime: { value: 0 },
    uZen: { value: new THREE.Vector3() },
    uMid: { value: new THREE.Vector3() },
    uHor: { value: new THREE.Vector3() },
    uCdark: { value: new THREE.Vector3() },
    uClit: { value: new THREE.Vector3() },
    uSea: { value: new THREE.Vector3() },
    uClouds: { value: 1 },
    uPlanet: { value: 0 },
    uMode: { value: 0 },
    uStars: { value: 0 },
    uAurora: { value: 0 },
    uSeaAmt: { value: 1 },
  },
  vertexShader: skyVert,
  fragmentShader: skyFrag,
  side: THREE.BackSide,
  depthWrite: false,
  toneMapped: true,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32), skyMat);
sky.renderOrder = -10;
scene.add(sky);

// environment map from the same sky, for reflection and refraction
const pmrem = new THREE.PMREMGenerator(renderer);
{
  // three.js makes a new reflection texture every time; one that is filled again and again causes no pauses
  const yeni = pmrem._allocateTargets.bind(pmrem);
  let hedef = null;
  pmrem._allocateTargets = () => (hedef ??= yeni());
}
const envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 64, 32), skyMat));
const envLights = new THREE.Group();
envScene.add(envLights);
// [color, power, x, y, z, size]: bright shapes baked into the reflections, the light sources of the scene
const DEFAULT_LIGHTS = [
  [0xfff2f6, 6, -20, 30, 18, 3],
  [0xcdbbff, 2, 25, 12, -20, 4],
];
const isikMat = []; // kept for reuse: a disposed material throws its shader away
function setEnvLights(list) {
  for (const m of [...envLights.children]) {
    envLights.remove(m);
    m.geometry.dispose();
  }
  for (const [c, i, x, y, z, r, sy, sz] of list || DEFAULT_LIGHTS) {
    const geo = sy ? new THREE.BoxGeometry(r, sy, sz) : new THREE.SphereGeometry(r, 24, 16);
    const n = envLights.children.length,
      m = new THREE.Mesh(geo, (isikMat[n] ??= new THREE.MeshBasicMaterial()));
    m.material.color.set(c).multiplyScalar(i);
    m.position.set(x, y, z);
    m.lookAt(0, y, 0);
    envLights.add(m);
  }
}
let hayalet = null; // ghost layer, connected at startup
let medya = null; // background file (kept for saving)
let video = null,
  videoT = 0,
  media = null,
  envRT = null,
  panoTex = null,
  curTheme = null,
  envT = 0;
function regenEnv() {
  hayalet?.yansit();
  envRT = pmrem.fromScene(envScene, curTheme?.envBlur ?? 0.02, 0.1, 100);
  scene.environment = envRT.texture;
}
function applySky(T) {
  const u = skyMat.uniforms;
  u.uZen.value.fromArray(T.zen);
  u.uMid.value.fromArray(T.mid);
  u.uHor.value.fromArray(T.hor);
  u.uCdark.value.fromArray(T.cd);
  u.uClit.value.fromArray(T.cl);
  u.uSea.value.fromArray(T.sea);
  u.uClouds.value = T.clouds;
  u.uStars.value = T.stars;
  u.uAurora.value = T.aurora;
  u.uSeaAmt.value = T.seaAmt;
  u.uPlanet.value = T.planet || 0;
  u.uMode.value = T.mode || 0;
}
function stopVideo() {
  if (!video) return;
  video.pause();
  URL.revokeObjectURL(video.src);
  video.removeAttribute('src');
  video.load();
  video = null;
}
function setTheme(name) {
  const T = THEMES[name];
  applySky(T);
  stopVideo();
  curTheme = T;
  if (window.skyBloom) window.skyBloom.strength = T.bloom ?? 0.28;
  setEnvLights(T.lights);
  scene.environmentIntensity = T.envInt ?? 1.15;
  sisKur(T.fog);
  if (window.skyFloor) window.skyFloor.material.uniforms.uGrid.value = window.skyGrid ? 0.12 : 0;
  sky.visible = true;
  scene.background = null;
  if (panoTex) {
    panoTex.dispose();
    panoTex = null;
  }
  media = null;
  medya = null;
  if (window.skyDome) window.skyDome.visible = false;
  if ($('wrapRow')) $('wrapRow').hidden = true;
  regenEnv();
  if (window.skyFloor) window.skyFloor.material.uniforms.color.value.set(T.floor);
}
const DEFAULT_THEME = 'Prism void';
setTheme(DEFAULT_THEME);
scene.environmentIntensity = 1.15;
