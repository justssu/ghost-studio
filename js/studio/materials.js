// Glass, holo, chrome and the other materials
'use strict';

// ---------- materials ----------
const PRESETS = {
  Liquid: {
    color: '#ffffff',
    transmission: 1,
    thickness: 1.2,
    roughness: 0.03,
    ior: 1.33,
    dispersion: 7,
    iridescence: 0,
    metalness: 0,
    density: 0.05,
  },
  Candy: {
    color: '#ff3d97',
    transmission: 1,
    thickness: 1.6,
    roughness: 0.06,
    ior: 1.42,
    dispersion: 4,
    iridescence: 0.15,
    metalness: 0,
    density: 0.75,
  },
  Bubble: {
    color: '#ffffff',
    transmission: 1,
    thickness: 0.08,
    roughness: 0,
    ior: 1.12,
    dispersion: 1.5,
    iridescence: 1,
    metalness: 0,
    density: 0,
  },
  Peach: {
    color: '#ff9a52',
    transmission: 1,
    thickness: 1.8,
    roughness: 0.1,
    ior: 1.45,
    dispersion: 3,
    iridescence: 0.1,
    metalness: 0,
    density: 0.6,
  },
  Aqua: {
    color: '#3fc6ff',
    transmission: 1,
    thickness: 1.5,
    roughness: 0.04,
    ior: 1.33,
    dispersion: 5,
    iridescence: 0.3,
    metalness: 0,
    density: 0.55,
  },
  Grape: {
    color: '#8a5cff',
    transmission: 1,
    thickness: 1.4,
    roughness: 0.05,
    ior: 1.5,
    dispersion: 6,
    iridescence: 0.35,
    metalness: 0,
    density: 0.7,
  },
  Frosted: {
    color: '#f4ecff',
    transmission: 1,
    thickness: 1.2,
    roughness: 0.42,
    ior: 1.5,
    dispersion: 2,
    iridescence: 0.1,
    metalness: 0,
    density: 0.1,
  },
  Holo: {
    color: '#efe2ff',
    transmission: 0,
    thickness: 0.5,
    roughness: 0.08,
    ior: 1.5,
    dispersion: 0,
    iridescence: 0.95,
    metalness: 1,
    density: 0,
  },
  Prism: {
    color: '#ffffff',
    transmission: 1,
    thickness: 2.2,
    roughness: 0.03,
    ior: 1.8,
    dispersion: 12,
    iridescence: 0.4,
    metalness: 0,
    density: 0,
  },
  Neon: {
    color: '#ff3d9a',
    transmission: 1,
    thickness: 1.2,
    roughness: 0.05,
    ior: 1.45,
    dispersion: 4,
    iridescence: 0.1,
    metalness: 0,
    density: 0.35,
    glow: 0.75,
  },
  Chrome: {
    color: '#ffffff',
    transmission: 0,
    thickness: 0.5,
    roughness: 0.03,
    ior: 1.5,
    dispersion: 0,
    iridescence: 0,
    metalness: 1,
    density: 0,
  },
  Glow: {
    color: '#4fe6ff',
    transmission: 1,
    thickness: 1.2,
    roughness: 0.05,
    ior: 1.45,
    dispersion: 4,
    iridescence: 0.2,
    metalness: 0,
    density: 0.3,
    glow: 0.7,
  },
};
const SWATCH_CSS = {
  Liquid: 'radial-gradient(circle at 30% 28%,#fff 0 14%,#e6f1ff 35%,#b9c8ff 70%,#ffd4ea)',
  Candy: 'radial-gradient(circle at 30% 28%,#fff 0 12%,#ff9ccb 35%,#ff3d97 70%,#c01868)',
  Bubble:
    'radial-gradient(circle at 30% 28%,#fff 0 12%,rgba(255,255,255,.4) 40%,#b8f0ff 62%,#ffb3e6 80%,#fff2a8)',
  Peach: 'radial-gradient(circle at 30% 28%,#fff 0 12%,#ffd0a8 35%,#ff9a52 70%,#e0652a)',
  Aqua: 'radial-gradient(circle at 30% 28%,#fff 0 12%,#a8e8ff 35%,#3fc6ff 70%,#1c7fc4)',
  Grape: 'radial-gradient(circle at 30% 28%,#fff 0 12%,#c9b1ff 35%,#8a5cff 70%,#5a2fd0)',
  Frosted: 'radial-gradient(circle at 30% 28%,#fdfbff 0 25%,#e8def8 60%,#cbbde6)',
  Holo: 'conic-gradient(from 40deg,#ffc6e9,#c7d7ff,#b8fff0,#fff3b0,#ffc6e9)',
  Prism:
    'radial-gradient(circle at 38% 34%,#fff 0 8%,transparent 20%),conic-gradient(from 200deg,#1f4dff,#2ee6ff,#fff,#ff2bd6,#6a3dff,#1f4dff);box-shadow:inset 0 0 0 6px #000',
  Neon: 'radial-gradient(circle at 40% 38%,#fff 0 10%,#ffb0d6 28%,#ff3d9a 60%,#ff3d9a);box-shadow:0 0 14px 3px rgba(255,61,154,.7)',
  Chrome: 'linear-gradient(160deg,#fff 8%,#8d97a8 34%,#1c2230 50%,#dfe6f2 56%,#7b8496 80%,#fff)',
  Glow: 'radial-gradient(circle at 40% 38%,#fff 0 10%,#b8f6ff 28%,#4fe6ff 60%,#4fe6ff);box-shadow:0 0 14px 3px rgba(79,230,255,.7)',
};
Object.entries(PRESETS).forEach(([k, p]) => {
  p.glow ??= 0;
  p.name = k;
});
const MAD = {
  Liquid: 'Liquid glass',
  Candy: 'Candy',
  Bubble: 'Bubble',
  Peach: 'Peach',
  Aqua: 'Water',
  Grape: 'Grape',
  Frosted: 'Frosted',
  Holo: 'Holo',
  Prism: 'Prism',
  Neon: 'Neon',
  Chrome: 'Chrome',
  Glow: 'Glow',
};
let params = { ...PRESETS.Liquid };
let presetName = 'Liquid';
const WHITE = new THREE.Color(1, 1, 1);

// Soft glass. On backgrounds with envMix (Prism void) the glass also bends the lights around it,
// so it fills with soft color instead of thin edge reflections.
const glassShared = { uEnvMix: { value: curTheme?.envMix ?? 0 }, uAydin: { value: 0 } }; // uAydin: how bright the background is
window.skyGlass = glassShared;
function applyParams(m, p) {
  const tint = new THREE.Color(p.color),
    g = m.userData.g;
  if (!g) return; // image layer
  m.color.copy(WHITE).lerp(tint, p.metalness > 0.5 ? 1 : 0.3 + p.density * 0.35);
  m.attenuationColor.copy(tint);
  m.attenuationDistance = p.density > 0.001 ? 1.4 / p.density : Infinity;
  m.transmission = p.transmission;
  m.thickness = p.thickness;
  m.roughness = p.roughness;
  m.ior = p.ior;
  m.dispersion = p.dispersion;
  m.iridescence = p.iridescence;
  m.metalness = p.metalness;
  g.uGlass.value = p.metalness > 0.5 ? 0 : p.transmission;
  g.uYanar.value = p.iridescence;
  g.uYogun.value = p.density;
  if (g.uKenar.value) {
    m.thickness = p.thickness * 0.3;
    m.dispersion = p.dispersion * 0.6;
  } // let thin bones show what is behind them
  g.uIor.value = p.ior;
  g.uThick.value = p.thickness;
  g.uDisp.value = p.dispersion;
  g.uRough.value = p.roughness;
  g.uTint.value.copy(WHITE).lerp(tint, Math.min(1, 0.15 + p.density * 1.1));
  m.emissive.set(p.color);
  m.emissiveIntensity = (p.glow || 0) * 2.2;
  m.needsUpdate = true;
}
function makeMaterial(p) {
  const m = new THREE.MeshPhysicalMaterial({
    side: THREE.DoubleSide,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    specularIntensity: 1,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [120, 720],
    envMapIntensity: 1.25,
  });
  m.userData.g = {
    uKenar: { value: 0 },
    uYanar: { value: 0 },
    uYogun: { value: 0 },
    uGlass: { value: 1 },
    uIor: { value: 1.5 },
    uThick: { value: 1 },
    uDisp: { value: 0 },
    uRough: { value: 0 },
    uTint: { value: new THREE.Color(1, 1, 1) },
  };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, glassShared, m.userData.g);
    sh.vertexShader =
      'attribute float kapali; varying float vKapali;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKapali = kapali;');
    sh.fragmentShader =
      'varying float vKapali; uniform float uAydin, uKenar, uYanar, uYogun; uniform float uGlass, uIor, uThick, uDisp, uRough, uEnvMix; uniform vec3 uTint;\n' +
      sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      #ifdef ENVMAP_TYPE_CUBE_UV
      if (uGlass * uEnvMix > 0.0 && gl_FrontFacing) {
        vec3 vd = normalize(vViewPosition), nn = normalize(normal);
        float f = 1.0 - clamp(abs(dot(nn, vd)), 0.0, 1.0);
        vec3 I = -vd, bend = nn * (0.5 + uThick * 0.3);
        float er = max(uRough, 0.12), d = 0.22 + uDisp * 0.03;
        vec3 rg = refract(I, nn, 1.0 / uIor);
        vec3 dR = envMapRotation * inverseTransformDirection(normalize(rg - bend * (1.0 - d)), viewMatrix);
        vec3 dG = envMapRotation * inverseTransformDirection(normalize(rg - bend), viewMatrix);
        vec3 dB = envMapRotation * inverseTransformDirection(normalize(rg - bend * (1.0 + d)), viewMatrix);
        vec3 envR = vec3(textureCubeUV(envMap, dR, er).r, textureCubeUV(envMap, dG, er).g, textureCubeUV(envMap, dB, er).b) * envMapIntensity;
        float F = 0.04 + 0.96 * pow(f, 5.0);
        outgoingLight += envR * uTint * (1.0 - F) * uGlass * uEnvMix * 0.75;
      }
      #endif
      if (uKenar > 0.0) { // ghost only: shading between bones, outline, real glass and hologram
        vec3 hn = normalize(normal); float nv = clamp(abs(dot(hn, normalize(vViewPosition))), 0.0, 1.0), ac = 1.0 - vKapali, kr = 1.0 - nv, koyu = 1.0 - uAydin;
        vec3 gok = 0.5 + 0.5 * cos(6.28318 * (nv * 1.1 + hn.y * 0.55 + hn.x * 0.35 + vec3(0.0, 0.33, 0.67)));
        float met = smoothstep(0.35, 0.65, metalnessFactor);
        vec3 krom = outgoingLight * mix(0.22, 1.35, ac * ac) * mix(1.0, mix(0.04, 1.0, smoothstep(0.12, 0.92, nv)), uAydin) + diffuseColor.rgb * vec3(0.8, 0.86, 1.0) * (0.05 + 0.4 * kr * kr * kr) * ac * koyu;
        vec3 kr3 = pow(kr, 2.4) * mix(vec3(0.86, 0.93, 1.0), gok * 1.25, clamp(uDisp / 14.0, 0.0, 0.75)); // dispersion splits at the edges
        vec3 camR = outgoingLight * mix(mix(1.0, mix(1.55, 0.42, clamp(uEnvMix, 0.0, 1.0)), uGlass * koyu), 1.1, kr * kr) * mix(0.65, 1.0, ac) * mix(1.0, mix(0.3, 1.0, smoothstep(0.02, 0.7, nv)), uAydin);
        camR = mix(camR, camR * uTint * mix(1.7, 0.75, kr) + uTint * 0.05 * ac * ac, min(1.0, uYogun)) + kr3 * uTint * 0.75 * mix(0.45, 1.0, ac) * koyu;
        outgoingLight = mix(camR, krom, met);
        float lum = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
        outgoingLight = mix(outgoingLight, gok * (lum * 1.15 + mix(0.34, 0.16, uGlass) * mix(0.4, 1.0, ac)) + outgoingLight * 0.25, uYanar * 0.85 * mix(1.0, 0.25 + 0.75 * kr, uGlass));
      }
      #include <opaque_fragment>`,
      );
  };
  applyParams(m, p);
  return m;
}
