// Renderer, scene and base lights
'use strict';

const $ = id => document.getElementById(id);
const canvas = $('c');

// ---------- renderer and scene ----------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
// sharpest ratio the screen can show; a lost graphics context lowers the cap for this tab
const DOKUNMATIK = matchMedia('(any-pointer: coarse)').matches;
let oranTavan = 3;
try {
  oranTavan = +sessionStorage.getItem('ghost-ratio') || 3;
} catch {
  /* storage blocked */
}
// 21 million pixels covers a 6K display; more only risks running out of memory
const pikselOrani = () =>
  Math.min(
    Math.max(devicePixelRatio || 1, 1),
    oranTavan,
    Math.max(1, Math.sqrt(21e6 / (innerWidth * innerHeight))),
  );
let DPR = pikselOrani();
// where the scene sits on screen: center (x, y), scale s, and the free area (w, h) beside the panel
const gorus = { x: innerWidth / 2, y: innerHeight / 2, s: 1, w: innerWidth, h: innerHeight };
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 2000);
camera.position.set(0.5, 5.2, 12.5);
