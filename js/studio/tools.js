// Tools, panel events, shortcuts, undo
'use strict';

function target() {
  return selected ? selected.userData.params : params;
}
function paintRange(el) {
  el.style.setProperty('--v', `calc(5px + ${(el.value - el.min) / (el.max - el.min)} * (100% - 10px))`);
}
function paintAll() {
  document.querySelectorAll('input[type=range]').forEach(paintRange);
}
document.addEventListener('input', e => {
  if (e.target.type === 'range') paintRange(e.target);
});
function syncUI(p) {
  MAT_SLIDERS.forEach(([k]) => {
    $('s_' + k).value = p[k];
    $('o_' + k).textContent = (+p[k]).toFixed(2);
  });
  $('tint').value = p.color;
  $('selMatSwatch').setAttribute('style', 'background:' + (SWATCH_CSS[p.name] || '#888'));
  document
    .querySelectorAll('#swatches button')
    .forEach(x => x.classList.toggle('on', x.dataset.p === p.name));
  $('s_bthick').value = p.thickness;
  $('o_bthick').textContent = (+p.thickness).toFixed(2);
  paintAll();
}
// glass and metal replace each other: raising transparency lowers metal and the other way round
function camMetal(k, v) {
  const p = target(),
    o = k === 'transmission' ? 'metalness' : k === 'metalness' ? 'transmission' : null;
  if (!o || p[o] <= 1 - v) return;
  p[o] = 1 - v;
  $('s_' + o).value = p[o];
  $('o_' + o).textContent = p[o].toFixed(2);
  paintRange($('s_' + o));
}
function pushToSelection() {
  if (selected?.userData.params) applyParams(selected.children[0].material, selected.userData.params);
}
MAT_SLIDERS.forEach(([k]) =>
  $('s_' + k).addEventListener('input', e => {
    const v = +e.target.value;
    target()[k] = v;
    camMetal(k, v);
    $('o_' + k).textContent = v.toFixed(2);
    pushToSelection();
  }),
);
$('tint').addEventListener('input', e => {
  target().color = e.target.value;
  pushToSelection();
});
$('swatches').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  presetName = b.dataset.p;
  document.querySelectorAll('#swatches button').forEach(x => x.classList.toggle('on', x === b));
  const p = { ...PRESETS[presetName] };
  if (selected) {
    selected.userData.params = p;
    pushToSelection();
  } else params = p;
  syncUI(p);
});
$('s_bthick').addEventListener('input', e => {
  const t = $('s_thickness');
  t.value = e.target.value;
  t.dispatchEvent(new Event('input', { bubbles: true }));
  $('o_bthick').textContent = (+e.target.value).toFixed(2);
});
$('s_thickness').addEventListener('input', e => {
  const b = $('s_bthick');
  b.value = e.target.value;
  $('o_bthick').textContent = (+e.target.value).toFixed(2);
  paintRange(b);
});
$('brushBtn').addEventListener('click', () => {
  const open = state.tool === 'draw' && !$('panel').classList.contains('closed');
  setTool('draw');
  $('panel').classList.toggle('closed', open);
});
$('matSw').innerHTML = Object.keys(PRESETS)
  .map(
    k =>
      `<button data-p="${k}" class="${k === presetName ? 'on' : ''}" aria-label="${MAD[k]}"><b style="background:${SWATCH_CSS[k]}"></b>${MAD[k]}</button>`,
  )
  .join('');
$('matSwatch').setAttribute('style', 'background:' + SWATCH_CSS[presetName]);
$('bgSwatch').style.background = THEMES[DEFAULT_THEME].css;
$('selMatBtn').addEventListener('click', e => {
  const f = $('selMatFly'),
    r = e.currentTarget.getBoundingClientRect();
  if (innerWidth > 760) {
    f.style.left = $('panel').getBoundingClientRect().right + 8 + 'px';
    f.style.bottom = 'auto';
    f.style.top = Math.max(16, r.top - 10) + 'px';
  }
  f.classList.toggle('on');
});
$('bgBtn').addEventListener('click', e => {
  const f = $('bgFly'),
    r = e.currentTarget.getBoundingClientRect();
  if (innerWidth > 760) {
    f.style.left = $('panel').getBoundingClientRect().right + 8 + 'px';
    f.style.bottom = 'auto';
    f.style.top = Math.max(16, r.top - 10) + 'px';
  }
  f.classList.toggle('on');
});
$('matBtn').addEventListener('click', e => {
  const f = $('matFly'),
    r = e.currentTarget.getBoundingClientRect();
  if (innerWidth > 760) {
    f.style.left = $('panel').getBoundingClientRect().right + 8 + 'px';
    f.style.bottom = 'auto';
    f.style.top = Math.max(16, Math.min(r.top - 10, innerHeight - 330)) + 'px';
  }
  f.classList.toggle('on');
});
$('matSw').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  params = { ...PRESETS[b.dataset.p] };
  $('dtint').value = params.color;
  document.querySelectorAll('#matSw button').forEach(x => x.classList.toggle('on', x === b));
  $('matSwatch').setAttribute('style', 'background:' + SWATCH_CSS[b.dataset.p]);
  if (!selected) syncUI(params);
});
$('s_depth').addEventListener('input', e => {
  state.depth = +e.target.value;
  $('o_depth').textContent = state.depth.toFixed(2);
});
$('s_ca').addEventListener('input', e => {
  caPass.uniforms.amount.value = +e.target.value;
  $('o_ca').textContent = (+e.target.value).toFixed(3);
});
$('s_exp').addEventListener('input', e => {
  renderer.toneMappingExposure = +e.target.value;
  $('o_exp').textContent = (+e.target.value).toFixed(2);
});
$('mirror').addEventListener('change', e => {
  state.mirror = e.target.checked;
  floor.material.uniforms.uReflect.value = state.mirror ? 1 : 0;
});
$('grid').addEventListener('change', e => {
  window.skyGrid = e.target.checked;
  floor.material.uniforms.uGrid.value = e.target.checked ? 0.12 : 0;
});
$('bloom').addEventListener('change', e => (bloom.enabled = e.target.checked));
$('autorot').addEventListener('change', e => (controls.autoRotate = e.target.checked));
$('s_bounce').addEventListener('input', e => {
  world.defaultContactMaterial.restitution = +e.target.value;
  $('o_bounce').textContent = (+e.target.value).toFixed(2);
});
$('physics').addEventListener('change', e => setPhysics(e.target.checked));
$('physBtn')?.addEventListener('click', () => setPhysics(!state.physics));
$('zerog').addEventListener('change', e => world.gravity.set(0, e.target.checked ? 0 : -12, 0));
$('textIn').addEventListener('input', e => {
  if (selected && selected.userData.kind === 'text') {
    const m = selected.children[0],
      str = e.target.value || ' ';
    m.geometry.dispose();
    m.geometry = textGeometry(str);
    selected.userData.text = str;
    selected.userData.bbox = m.geometry.boundingBox.getSize(new THREE.Vector3());
    selected.userData.bodyDirty = true;
  }
});
$('importBtn').addEventListener('click', () => $('modelIn').click());
$('modelIn').addEventListener('change', async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const msg = $('modelMsg');
  msg.hidden = false;
  msg.textContent = f.name + ' loading…';
  clearTimeout(msg._t);
  try {
    const ext = f.name.split('.').pop().toLowerCase();
    let root;
    if (ext === 'obj') root = new OBJLoader().parse(await f.text());
    else if (ext === 'stl') root = new THREE.Mesh(new STLLoader().parse(await f.arrayBuffer()));
    else root = (await new GLTFLoader().parseAsync(await f.arrayBuffer(), '')).scene;
    root.updateMatrixWorld(true);
    const chunks = [],
      v = new THREE.Vector3();
    let total = 0;
    root.traverse(o => {
      if (!o.isMesh || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position,
        idx = o.geometry.index,
        n = idx ? idx.count : pos.count;
      total += n;
      if (total > 4500000)
        throw new Error('This model is too detailed. Try one under 1.5 million triangles.');
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld);
        arr[i * 3] = v.x;
        arr[i * 3 + 1] = v.y;
        arr[i * 3 + 2] = v.z;
      }
      chunks.push(arr);
    });
    if (!total) throw new Error('No model found in this file.');
    const all = new Float32Array(total * 3);
    let off = 0;
    for (const c of chunks) {
      all.set(c, off);
      off += c.length;
    }
    let geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(all, 3));
    geo = mergeVertices(geo, 1e-5);
    geo.computeVertexNormals();
    fit(geo, 2.6);
    const g = wrap(new THREE.Mesh(geo, makeMaterial(params)), 'model', params);
    g.userData.spin = 0;
    g.position.copy(controls.target);
    g.scale.setScalar(0.35 + state.size * 1.3);
    art.add(g);
    history.push({ type: 'add', obj: g });
    msg.textContent = f.name + ' added. Move, rotate and scale it with the Select tool.';
  } catch (err) {
    msg.textContent = 'Could not open this file: ' + (err.message || err);
  }
  msg._t = setTimeout(() => {
    msg.hidden = true;
  }, 6000);
});
$('toggleP').addEventListener('click', () => $('panel').classList.toggle('closed'));
$('collapse').addEventListener('click', () => $('panel').classList.add('closed'));
if (innerWidth < 760) $('panel').classList.add('closed');
document.querySelectorAll('.panel h3').forEach(h => {
  h.tabIndex = 0;
  h.setAttribute('role', 'button');
  const tog = () => h.parentElement.classList.toggle('shut');
  h.addEventListener('click', tog);
  h.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tog();
    }
  });
});

function select(g) {
  selected = g;
  $('textSec').hidden = !(g && g.userData.kind === 'text');
  const st = g?.userData.stroke;
  $('strokeSec').hidden = !st;
  editBase = st ? { ...st.o } : null;
  if (st) syncEdit();
  $('ctrlCard').hidden = !g;
  hayalet?.secildi(g);
  if (g) {
    if (state.tool === 'select') tc.attach(g);
    else tc.detach();
    if (g.userData.params) syncUI(g.userData.params);
    if (g.userData.kind === 'text') $('textIn').value = g.userData.text;
    $('selInfo').innerHTML = `G move · R rotate · S scale · Delete removes`;
  } else {
    tc.detach();
    syncUI(params);
    $('selInfo').textContent = 'Applies to new objects';
  }
}
function setTool(t) {
  state.tool = t;
  document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
  if (stroke) cancelStroke();
  if (t === 'select' && selected) tc.attach(selected);
  else if (t === 'poz' && selected?.userData.kind === 'hayalet') tc.detach();
  else if (t !== 'select') select(null);
  hayalet?.arac(t);
  $('drawCard').hidden = t !== 'draw';
  $('symMark').hidden = !(t === 'draw' && drawSet.sym !== '0');
  $('brushCur').style.display = 'none';
  updateOrbitButtons();
  canvas.style.cursor = t === 'select' || t === 'poz' ? 'default' : 'crosshair';
  if (t === 'text') $('panel').classList.remove('closed');
}
let spaceHeld = false;
function updateOrbitButtons() {
  const orbitLeft = state.tool === 'select' || state.tool === 'poz' || spaceHeld;
  controls.left = orbitLeft;
}
const SHAPE_LIST = [
  ['sphere', 'Sphere', '<circle cx="12" cy="12" r="8"/><path d="M8.5 9a4 4 0 0 1 3-2"/>'],
  [
    'heart',
    'Heart',
    '<path d="M12 20s-8-5-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15 12 20 12 20z"/>',
  ],
  ['star', 'Star', '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'],
  ['gem', 'Gem', '<path d="M6 4h12l3 5-9 11L3 9z"/><path d="M3 9h18M9 4l3 16 3-16"/>'],
  ['ring', 'Ring', '<ellipse cx="12" cy="12" rx="9" ry="6"/><ellipse cx="12" cy="12" rx="3.5" ry="2"/>'],
  [
    'flower',
    'Flower',
    '<path d="M12 4c2 0 2 3 4 3s3-1 4 1-1 3-1 4 2 2 1 4-3 1-4 2-1 3-4 3-2-3-4-3-3 1-4-1 1-3 1-4-2-2-1-4 3-1 4-2 1-3 4-3z"/>',
  ],
  ['drop', 'Drop', '<path d="M12 3c3 5 6 8 6 12a6 6 0 0 1-12 0c0-4 3-7 6-12z"/>'],
  ['spring', 'Spring', '<path d="M7 5h10M7 5c0 2 10 1 10 3S7 9 7 11s10 1 10 3-10 1-10 3 10 1 10 3"/>'],
  ['knot', 'Knot', '<path d="M12 4c4 0 6 3 4 6s-8 3-8 7 6 4 8 1M12 4C8 4 6 7 8 10s8 3 8 7-6 4-8 1"/>'],
  ['cube', 'Cube', '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>'],
  ['capsule', 'Capsule', '<rect x="8" y="3" width="8" height="18" rx="4"/>'],
  ['blob', 'Blob', '<path d="M6 8c2-5 9-5 12-1s1 6 1 8-4 6-8 5-7-2-7-6 0-4 2-6z"/>'],
  [
    'coil',
    'Coil',
    '<ellipse cx="12" cy="5" rx="7" ry="2"/><ellipse cx="12" cy="10" rx="7" ry="2"/><ellipse cx="12" cy="15" rx="7" ry="2"/><ellipse cx="12" cy="20" rx="6" ry="1.6"/>',
  ],
  [
    'mobius',
    'Möbius',
    '<path d="M12 12c-2-3-4-5-7-5a5 5 0 0 0 0 10c3 0 5-2 7-5s4-5 7-5a5 5 0 0 1 0 10c-3 0-5-2-7-5z"/>',
  ],
  ['klein', 'Klein', '<path d="M9 21c-4 0-5-4-3-8s2-7 0-9M9 21c4 0 6-3 6-7V8a3 3 0 0 1 6 0c0 3-4 3-6 3"/>'],
  ['shell', 'Shell', '<path d="M12 12a2 2 0 1 1 2 2 4 4 0 1 1-4-4 6 6 0 1 1-2 8 8 8 0 1 1 12-6"/>'],
  [
    'chain',
    'Chain',
    '<rect x="2" y="9" width="9" height="6" rx="3"/><rect x="13" y="9" width="9" height="6" rx="3"/><path d="M9 12h6"/>',
  ],
  [
    'bloom',
    'Bloom',
    '<path d="M12 3c2 3 2 5 0 7-2-2-2-4 0-7zM21 12c-3 2-5 2-7 0 2-2 4-2 7 0zM12 21c-2-3-2-5 0-7 2 2 2 4 0 7zM3 12c3-2 5-2 7 0-2 2-4 2-7 0z"/>',
  ],
  ['twist', 'Twist', '<path d="M8 3h8M8 21h8M9 3c0 5 6 4 6 9s-6 4-6 9M15 3c0 5-6 4-6 9s6 4 6 9"/>'],
];
$('fly').innerHTML = SHAPE_LIST.map(
  ([k, n, ic], i) =>
    `<button role="menuitem" data-shape="${k}" title="${n}${i < 9 ? ' (' + (i + 1) + ')' : ''}"><svg viewBox="0 0 24 24">${ic}</svg>${n}</button>`,
).join('');
function pickShape(k) {
  state.shape = k;
  $('shapeIcon').innerHTML = SHAPE_LIST.find(x => x[0] === k)[2];
  document.querySelectorAll('#fly button').forEach(b => b.classList.toggle('on', b.dataset.shape === k));
  $('fly').classList.remove('on');
  setTool('shape');
}
pickShape('sphere');
setTool('select');
syncBrush();
for (const k of ['mode', 'on', 'sym']) setDraw(k, drawSet[k]);
$('fly').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) pickShape(b.dataset.shape);
});
$('rail').addEventListener('click', e => {
  const b = e.target.closest('[data-tool]');
  if (!b) return;
  if (b.dataset.tool === 'shape') {
    const f = $('fly'),
      r = b.getBoundingClientRect();
    if (innerWidth > 760) {
      f.style.left = Math.max(12, r.left - 90) + 'px';
      f.style.bottom = innerHeight - r.top + 14 + 'px';
    }
    $('matFly').classList.remove('on');
    f.classList.toggle('on');
    if (state.tool !== 'shape') setTool('shape');
    return;
  }
  $('fly').classList.remove('on');
  setTool(b.dataset.tool);
});
canvas.addEventListener(
  'pointerdown',
  () => {
    $('fly').classList.remove('on');
    $('matFly').classList.remove('on');
    $('bgFly').classList.remove('on');
    $('selMatFly').classList.remove('on');
  },
  true,
);

function removeObj(g, record = true) {
  if (selected === g) select(null);
  art.remove(g);
  if (record) history.push({ type: 'remove', obj: g });
}
function setSeaLife(on) {
  ambient.visible = on;
  floaters.visible = on;
}
const redoStack = [];
let redoing = false;
{
  const push = history.push.bind(history);
  history.push = h => {
    if (!redoing) redoStack.length = 0;
    return push(h);
  };
}
function undo() {
  const h = history.pop();
  if (!h) return;
  if (h.type === 'add') {
    if (selected === h.obj) select(null);
    art.remove(h.obj);
  } else if (h.type === 'remove') art.add(h.obj);
  else if (h.type === 'is') h.geri();
  else if (h.type === 'xf') applySnap(h.obj, h.before);
  else if (h.type === 'brush') applyBrush(h.obj, h.before);
  else if (h.type === 'clear') {
    h.objs.forEach(o => art.add(o));
    setSeaLife(h.amb);
  }
  redoStack.push(h);
  hayalet?.degisti();
}
function redo() {
  const h = redoStack.pop();
  if (!h) return;
  if (h.type === 'add') art.add(h.obj);
  else if (h.type === 'is') h.ileri();
  else if (h.type === 'xf') applySnap(h.obj, h.after);
  else if (h.type === 'brush') applyBrush(h.obj, h.after);
  else if (h.type === 'remove') {
    if (selected === h.obj) select(null);
    art.remove(h.obj);
  } else if (h.type === 'clear') {
    select(null);
    h.objs.forEach(o => art.remove(o));
    setSeaLife(false);
  }
  redoing = true;
  history.push(h);
  redoing = false;
  hayalet?.degisti();
}
$('undo').addEventListener('click', undo);
$('redo').addEventListener('click', redo);
$('clear').addEventListener('click', () => {
  const objs = [...art.children],
    amb = ambient.visible;
  if (!objs.length && !amb) return;
  select(null);
  objs.forEach(o => art.remove(o));
  setSeaLife(false);
  history.push({ type: 'clear', objs, amb });
});

addEventListener('keydown', e => {
  if (
    (e.target.tagName === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox') ||
    e.target.tagName === 'SELECT'
  )
    return;
  if (hayalet?.tus(e)) return;
  if (modal) {
    modalKey(e);
    return;
  }
  if (stroke?.mode === 'pen') {
    if (e.key === 'Enter') {
      e.preventDefault();
      finishStroke();
      return;
    }
    if (e.key === 'Escape') {
      cancelStroke();
      return;
    }
    if (e.key === 'Backspace' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z')) {
      e.preventDefault();
      stroke.pts.pop();
      stroke.w.pop();
      stroke.dirty = true;
      if (!stroke.pts.length) cancelStroke();
      return;
    }
  }
  if (state.tool === 'draw' && !e.metaKey && !e.ctrlKey) {
    if ('[]'.includes(e.key)) {
      brush.size = THREE.MathUtils.clamp(brush.size * (e.key === ']' ? 1.12 : 1 / 1.12), 0.02, 0.8);
      syncBrush();
      return;
    }
    if (/^Digit[1-9]$/.test(e.code)) {
      brush.type = BRUSHES[+e.code[5] - 1][0];
      syncBrush();
      return;
    }
  }
  const k = e.key.toLowerCase();
  const np = { Numpad1: ['front', 'back'], Numpad3: ['right', 'left'], Numpad7: ['top', 'bottom'] }[e.code];
  if (np) {
    e.preventDefault();
    controls.view(np[e.ctrlKey || e.metaKey ? 1 : 0]);
    return;
  }
  const turn =
    { Numpad4: [26, 0], Numpad6: [-26, 0], Numpad8: [0, 26], Numpad2: [0, -26] }[e.code] ||
    (e.target.tagName !== 'INPUT' &&
      { ArrowLeft: [26, 0], ArrowRight: [-26, 0], ArrowUp: [0, 26], ArrowDown: [0, -26] }[e.key]);
  if (turn) {
    e.preventDefault();
    controls.grabSign();
    controls.orbit(...turn);
    return;
  }
  if (e.code === 'NumpadDecimal' || (k === 'f' && !e.metaKey && !e.ctrlKey)) {
    frameView();
    return;
  }
  if (e.code.startsWith('Numpad')) return;
  if (e.shiftKey && k === 'd' && !e.metaKey && !e.ctrlKey) {
    e.preventDefault();
    duplicate();
    return;
  }
  if (selected && !e.metaKey && !e.ctrlKey && 'grs'.includes(k)) {
    e.preventDefault();
    startModal({ g: 'move', r: 'rotate', s: 'scale' }[k]);
    return;
  }
  if ((e.metaKey || e.ctrlKey) && (k === 'y' || (k === 'z' && e.shiftKey))) {
    e.preventDefault();
    redo();
    return;
  }
  if ((e.metaKey || e.ctrlKey) && k === 'z') {
    e.preventDefault();
    undo();
    return;
  }
  if (e.code === 'Space') {
    if (!spaceHeld) {
      spaceHeld = true;
      updateOrbitButtons();
    }
    e.preventDefault();
    return;
  }
  if (k === 'b') setTool('draw');
  else if (k === 'v') setTool('select');
  else if (k === 'q') setTool('poz');
  else if (k === 't') setTool('text');
  else if (k === 'p') setPhysics(!state.physics);
  else if (k === 'c' && !e.metaKey && !e.ctrlKey && !e.repeat) toggleUI();
  else if ('123456789'.includes(k) && k) pickShape(SHAPE_LIST[+k - 1][0]);
  else if (selected && (k === 'delete' || k === 'backspace' || (k === 'x' && !e.metaKey && !e.ctrlKey)))
    removeObj(selected);
  else if (k === 'escape') select(null);
});
addEventListener('keyup', e => {
  if (e.code === 'Space') {
    spaceHeld = false;
    updateOrbitButtons();
  }
});
