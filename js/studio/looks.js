// Ready looks: chrome, glass, metal, color and special
'use strict';

// studio light rigs and surface textures; the order is the number the shader gets
const RIGS = [
  ['soft', 'Softbox'],
  ['horizon', 'Horizon'],
  ['strips', 'Strips'],
  ['window', 'Window'],
  ['ring', 'Ring'],
  ['sunset', 'Sunset'],
  ['neon', 'Neon'],
  ['pearl', 'Pearl'],
  ['spectrum', 'Spectrum'],
];
const DOKULAR = [
  ['smooth', 'Smooth'],
  ['hammered', 'Hammered'],
  ['brushed', 'Brushed'],
  ['cracked', 'Cracked'],
  ['marble', 'Marble'],
  ['damascus', 'Damascus'],
  ['ripples', 'Ripples'],
  ['grain', 'Grain'],
  ['water', 'Water'],
  ['water2', 'Water 2'],
  ['tiles', 'Mirror tiles'],
  ['foil', 'Foil'],
  ['mercury', 'Mercury'],
];
const TEMEL = {
  color: '#ffffff',
  color2: '#ffffff',
  transmission: 0,
  metalness: 0,
  roughness: 0.03,
  glow: 0,
  glowE: 0, // glow gathers at the edges
  thickness: 1.2,
  ior: 1.45,
  dispersion: 0,
  density: 0,
  rig: 'soft',
  studio: 0.9, // 1: only the studio lights, 0: only the background
  isikD: 0, // turns the lights around the ghost
  kontrast: 0.5,
  kenar: 0.3,
  akis: 0, // liquid reflections
  akisB: 0.5,
  hiz: 0,
  donus: 0.1, // the studio lights travel around the ghost
  ayna: 0, // true mirror: background, pictures, drawings and the other ghost
  damla: 0, // falling drops
  gecis: 0, // how much of the second color shows
  iridescence: 0,
  film: 0,
  doku: 'smooth',
  dokuG: 0.5,
  dokuB: 0.5,
};
const krom = o => ({ ...TEMEL, metalness: 1, thickness: 0.5, ior: 1.5, rig: 'horizon', donus: 0.2, ...o }),
  cam = o => ({ ...TEMEL, transmission: 1, donus: 0.12, dispersion: 3, density: 0.05, kenar: 0.5, ...o }),
  ayna = o => krom({ roughness: 0, ayna: 1, studio: 0.6, kontrast: 0.65, kenar: 0.1, rig: 'soft', donus: 0.25, ...o }),
  mat_ = o => ({ ...TEMEL, roughness: 0.35, studio: 0.85, ...o });

// key: [name shown, group, settings]. Sea life and old projects use the keys, so they never change.
const LOOKS = {
  PureMirror: ['Pure mirror', 'Mirror', ayna({ studio: 0.55 })],
  BlackMirror: ['Black mirror', 'Mirror', ayna({ color: '#33353d', color2: '#aeb9d6', gecis: 0.35, ayna: 0.9, rig: 'strips', studio: 0.8, kontrast: 0.8, kenar: 0.35 })],
  Mercury: ['Liquid mirror', 'Mirror', ayna({ color: '#e3e8f2', doku: 'mercury', dokuG: 0.7, akis: 0.45, akisB: 0.35, hiz: 0.35, studio: 0.5, rig: 'horizon' })],
  GoldMirror: ['Gold mirror', 'Mirror', ayna({ color: '#ffb52e', color2: '#fff0b0', gecis: 0.35 })],
  RoseMirror: ['Rose mirror', 'Mirror', ayna({ color: '#ff9d8f', color2: '#ffe4dc', gecis: 0.35, rig: 'window' })],
  BlueMirror: ['Blue mirror', 'Mirror', ayna({ color: '#1f5dff', color2: '#b9d4ff', gecis: 0.35, rig: 'horizon', studio: 0.4 })],
  VioletMirror: ['Violet mirror', 'Mirror', ayna({ color: '#a23bff', color2: '#f0c8ff', gecis: 0.35, rig: 'ring' })],
  Chameleon: ['Chameleon', 'Mirror', ayna({ color: '#f4ecff', iridescence: 0.85, film: 0.15, rig: 'strips' })],
  DiscoMirror: ['Mirror tiles', 'Mirror', ayna({ doku: 'tiles', dokuG: 0.6, dokuB: 0.5, studio: 0.8, donus: 0.45 })],
  FoilMirror: ['Crumpled foil', 'Mirror', ayna({ doku: 'foil', dokuG: 0.55, dokuB: 0.5, rig: 'strips' })],

  Chrome: ['Classic chrome', 'Chrome', krom({ roughness: 0.02, kontrast: 0.6 })],
  LiquidChrome: ['Liquid chrome', 'Chrome', krom({ rig: 'soft', akis: 0.55, akisB: 0.45, hiz: 0.2, kontrast: 0.6 })],
  StudioChrome: ['Studio chrome', 'Chrome', krom({ rig: 'soft', kontrast: 0.55 })],
  Y2K: ['Y2K chrome', 'Chrome', krom({ color: '#dfe9ff', color2: '#6f8dff', gecis: 0.7, akis: 0.25, kontrast: 0.65 })],
  BlackChrome: ['Black chrome', 'Chrome', krom({ color: '#4a4d57', color2: '#c9d2e8', gecis: 0.5, rig: 'strips', kontrast: 0.7, kenar: 0.5 })],
  SatinChrome: ['Satin chrome', 'Chrome', krom({ color: '#e8eaf0', roughness: 0.38, rig: 'soft' })],
  BlueChrome: ['Blue chrome', 'Chrome', krom({ color: '#4d86ff', color2: '#d4e4ff', gecis: 0.4, kontrast: 0.6 })],
  PinkChrome: ['Pink chrome', 'Chrome', krom({ color: '#ff6fb5', color2: '#ffe0f0', gecis: 0.4, kontrast: 0.6 })],
  RedChrome: ['Red chrome', 'Chrome', krom({ color: '#ff2438', color2: '#ffb199', gecis: 0.3, rig: 'soft', kontrast: 0.6 })],
  AcidChrome: ['Acid chrome', 'Chrome', krom({ color: '#b4ff2e', color2: '#f3ffd0', gecis: 0.4, akis: 0.3, kontrast: 0.65 })],
  SunsetChrome: ['Sunset chrome', 'Chrome', krom({ rig: 'sunset', akis: 0.12, kontrast: 0.5 })],
  NeonChrome: ['Neon chrome', 'Chrome', krom({ rig: 'neon', kontrast: 0.5 })],
  Holo: ['Holo chrome', 'Chrome', krom({ color: '#efe2ff', roughness: 0.08, iridescence: 0.9, rig: 'pearl' })],
  OilChrome: ['Oil slick', 'Chrome', krom({ color: '#9a96b8', rig: 'spectrum', akis: 0.6, akisB: 0.35, hiz: 0.15, iridescence: 0.35, kontrast: 0.6 })],
  HammerChrome: ['Hammered', 'Chrome', krom({ rig: 'soft', doku: 'hammered', dokuG: 0.55, dokuB: 0.5 })],

  Clear: ['Clear crystal', 'Glass', cam({ roughness: 0, ior: 1.52, dispersion: 1, density: 0, kenar: 0.4 })],
  Liquid: ['Liquid glass', 'Glass', cam({ ior: 1.33, dispersion: 5, akis: 0.3, akisB: 0.4, hiz: 0.15, kenar: 0.6 })],
  Prism: ['Prism', 'Glass', cam({ thickness: 2.2, ior: 1.8, dispersion: 12, density: 0, rig: 'strips' })],
  Diamond: ['Diamond', 'Glass', cam({ roughness: 0, thickness: 2.6, ior: 2.33, dispersion: 9, density: 0, rig: 'strips', kontrast: 0.7, kenar: 0.35 })],
  Frosted: ['Frosted', 'Glass', cam({ color: '#f4ecff', roughness: 0.45, ior: 1.5, dispersion: 1, density: 0.1 })],
  Bubble: ['Soap bubble', 'Glass', cam({ thickness: 0.08, roughness: 0, ior: 1.12, dispersion: 1.5, iridescence: 0.9, density: 0, rig: 'window', kenar: 0.6 })],
  Smoke: ['Smoked glass', 'Glass', cam({ color: '#59606e', density: 0.8, ior: 1.5, dispersion: 0.5, kenar: 0.45, color2: '#cfd8ea' })],
  Ice: ['Ice', 'Glass', cam({ color: '#cfeaff', color2: '#8fd0ff', gecis: 0.4, roughness: 0.14, ior: 1.31, density: 0.25, doku: 'cracked', dokuG: 0.55, dokuB: 0.5, dispersion: 1 })],
  Aqua: ['Water', 'Glass', cam({ color: '#5fcfff', color2: '#e8fbff', gecis: 0.35, ior: 1.33, density: 0.3, dispersion: 2, akis: 0.12, akisB: 0.5, hiz: 0.5, damla: 0.5, doku: 'water', dokuG: 0.6 })],
  Water2: ['Water 2', 'Glass', cam({ color: '#bfeaf7', color2: '#ffffff', ior: 1.333, roughness: 0, density: 0.22, dispersion: 1, studio: 1, kontrast: 0.6, kenar: 0.35, hiz: 0.5, damla: 0.6, doku: 'water2', dokuG: 0.6 })],
  Candy: ['Candy', 'Glass', cam({ color: '#ff3d97', thickness: 1.6, ior: 1.42, density: 0.75, dispersion: 2 })],
  Peach: ['Peach', 'Glass', cam({ color: '#ff9a52', thickness: 1.8, roughness: 0.08, density: 0.65, dispersion: 2 })],
  Grape: ['Grape', 'Glass', cam({ color: '#8a5cff', ior: 1.5, density: 0.75, dispersion: 3 })],
  Emerald: ['Emerald', 'Glass', cam({ color: '#06c270', color2: '#b6ffd9', gecis: 0.4, thickness: 2, ior: 1.58, density: 0.9, dispersion: 2, rig: 'window' })],
  Ruby: ['Ruby', 'Glass', cam({ color: '#f0102f', color2: '#ffb0a0', gecis: 0.3, thickness: 2, ior: 1.76, density: 0.95, dispersion: 2, rig: 'window' })],
  Sapphire: ['Sapphire', 'Glass', cam({ color: '#1746ff', color2: '#9fc6ff', gecis: 0.4, thickness: 2, ior: 1.76, density: 0.95, dispersion: 2, rig: 'window' })],

  Gold: ['Gold', 'Metal', krom({ color: '#ffc145', color2: '#fff0b8', gecis: 0.4, rig: 'soft', kontrast: 0.45 })],
  RoseGold: ['Rose gold', 'Metal', krom({ color: '#f2a08a', color2: '#ffe3d8', gecis: 0.4, rig: 'soft', roughness: 0.1, kontrast: 0.45 })],
  Silver: ['Silver', 'Metal', krom({ color: '#f3f0ea', rig: 'window', roughness: 0.12, kontrast: 0.45 })],
  Copper: ['Copper', 'Metal', krom({ color: '#e87a4a', color2: '#ffd2b0', gecis: 0.35, rig: 'soft', roughness: 0.14 })],
  Bronze: ['Old bronze', 'Metal', krom({ color: '#a5713a', color2: '#4fae9a', rig: 'soft', roughness: 0.32, doku: 'marble', dokuG: 0.6, dokuB: 0.6 })],
  Titanium: ['Titanium', 'Metal', krom({ color: '#a9a5b8', color2: '#5a7dff', gecis: 0.8, rig: 'soft', roughness: 0.2, iridescence: 0.2 })],
  Steel: ['Brushed steel', 'Metal', krom({ color: '#c9ced6', rig: 'soft', roughness: 0.24, color2: '#5b616c', doku: 'brushed', dokuG: 0.9 })],
  Damascus: ['Damascus', 'Metal', krom({ color: '#d6dae2', color2: '#5a606c', rig: 'soft', roughness: 0.24, doku: 'damascus', dokuG: 0.9 })],
  Iron: ['Cast iron', 'Metal', krom({ color: '#6c6f78', rig: 'window', roughness: 0.42, doku: 'grain', dokuG: 0.6 })],

  Porcelain: ['Porcelain', 'Solid', mat_({ color: '#fbfaf6', roughness: 0.05, rig: 'window', kenar: 0.1 })],
  Bone: ['Real bone', 'Solid', mat_({ color: '#e9dcc0', color2: '#a98a5c', roughness: 0.55, doku: 'marble', dokuG: 0.35, dokuB: 0.7, kenar: 0.05 })],
  Marble: ['Marble', 'Solid', mat_({ color: '#f4f2ef', color2: '#4b4e5a', roughness: 0.08, doku: 'marble', dokuG: 0.85, dokuB: 0.4, kenar: 0.1 })],
  Jade: ['Jade', 'Solid', mat_({ color: '#3fa878', color2: '#c8ffd8', gecis: 0.6, roughness: 0.14, kenar: 0.45 })],
  Obsidian: ['Obsidian', 'Solid', mat_({ color: '#0c0c12', color2: '#6c7bb0', gecis: 0.4, roughness: 0.02, kenar: 0.35 })],
  Pearl: ['Pearl', 'Solid', mat_({ color: '#f6eef4', roughness: 0.16, rig: 'pearl', iridescence: 0.3, kenar: 0.3 })],
  Plastic: ['Glossy plastic', 'Solid', mat_({ color: '#ff5a3c', roughness: 0.08, kenar: 0.15 })],
  Clay: ['Clay', 'Solid', mat_({ color: '#c9775a', roughness: 0.95, doku: 'grain', dokuG: 0.35, kenar: 0.05 })],
  Lacquer: ['Black lacquer', 'Solid', mat_({ color: '#141318', roughness: 0.03, rig: 'window', kenar: 0.2 })],

  Neon: ['Neon', 'Light', cam({ color: '#ff3d9a', color2: '#ffc2e2', gecis: 0.4, density: 0.35, glow: 0.6, glowE: 0.35 })],
  Glow: ['Glow', 'Light', cam({ color: '#4fe6ff', color2: '#d6faff', gecis: 0.4, density: 0.3, glow: 0.55, glowE: 0.35 })],
  XRay: ['X-ray', 'Light', cam({ color: '#6fb4ff', color2: '#dff0ff', gecis: 0.5, density: 0.2, studio: 0.35, kontrast: 0.8, dispersion: 0, glow: 0.6, glowE: 1, kenar: 0.8 })],
  Spirit: ['Spirit', 'Light', cam({ color: '#a8ffdf', color2: '#ffffff', gecis: 0.5, roughness: 0.3, density: 0.2, glow: 0.3, glowE: 0.9, akis: 0.5, hiz: 0.5, kenar: 0.7 })],
  Ember: ['Ember', 'Light', mat_({ color: '#ff4a12', color2: '#1a0d0a', roughness: 0.6, doku: 'cracked', dokuG: 1, dokuB: 0.45, glow: 0.7, kenar: 0.1 })],
  Aurora: ['Aurora', 'Light', cam({ color: '#c0a8ff', rig: 'spectrum', akis: 0.6, akisB: 0.3, hiz: 0.4, iridescence: 0.7, dispersion: 6, density: 0.1 })],
};
const PRESETS = {},
  MAD = {},
  LOOK_GRUP = {};
for (const [k, [ad, g, p]] of Object.entries(LOOKS)) {
  PRESETS[k] = { ...p, name: k };
  MAD[k] = ad;
  LOOK_GRUP[k] = g;
}
// settings that older projects do not have yet
function tamamla(p) {
  const v = PRESETS[p.name] || TEMEL;
  for (const k in TEMEL) p[k] ??= v[k];
  return p;
}
