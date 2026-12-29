// Shared names and helpers for the ghost
'use strict';

const esc = s =>
  String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const EL_AD = {
  rahat: 'Relaxed',
  acik: 'Open',
  duz: 'Flat',
  yumruk: 'Fist',
  isaret: 'Point',
  zafer: 'Victory',
  begen: 'Thumbs up',
  tamam: 'OK',
  rock: 'Rock',
  ara: 'Phone',
  pence: 'Claw',
  tut: 'Grip',
  sar: 'Wrap',
  zarif: 'Graceful',
  korku: 'Fear',
};
const PARMAK = {
    th: 'Thumb',
    ix: 'Index finger',
    mi: 'Middle finger',
    ri: 'Ring finger',
    pi: 'Little finger',
  },
  PS = Object.keys(PARMAK);
// pose frames taken from real recordings: [clip, time ratio, name]
const KARE = [
  ['05_05', 0.35, 'Back arabesque'],
  ['05_18', 0.85, 'High leg'],
  ['05_16', 0.6, 'Jeté'],
  ['49_12', 0.6, 'Forward glide'],
  ['111_39', 0.1, 'Tree'],
  ['111_39', 0.85, 'Warrior'],
  ['90_05', 0.62, 'Flying kick'],
  ['49_06', 0.6, 'Cartwheel'],
  ['54_10', 0.1, 'Flying arms'],
  ['m:Falling', 0.35, 'In the void'],
  ['13_04', 0.85, 'Thinking on a stool'],
  ['55_01', 0.85, 'Spin'],
  ['93_06', 0.35, 'Lindy hop'],
  ['90_28', 0.62, 'Floor dance'],
  ['m:Shooting Arrow', 0.6, 'Drawing a bow'],
  ['49_18', 0.6, 'One foot'],
];

const V = Motor.v,
  RAD = V.RAD,
  META = window.ISKELET_META;
const V3 = a => new THREE.Vector3(a[0], a[1], a[2]),
  dizi = v => [v.x, v.y, v.z],
  sinirla = THREE.MathUtils.clamp,
  yumusat = t => t * t * (3 - 2 * t);
const KEMIKLER = META.kemik,
  EKLEMLER = Motor.M.J,
  kemikEklem = KEMIKLER.map(k => (typeof k[3] === 'number' ? k[3] : Motor.ix(k[3])));
