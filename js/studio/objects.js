// Adding and removing objects
'use strict';

// ---------- objects ----------
const art = new THREE.Group();
scene.add(art);
const history = [];
let rand = Math.random;
function wrap(mesh, kind, p) {
  const g = new THREE.Group();
  g.add(mesh);
  g.userData = {
    art: true,
    kind,
    params: { ...p },
    phase: rand() * Math.PI * 2,
    spin: (rand() - 0.5) * 0.5,
    born: clock.elapsedTime,
  };
  mesh.userData.root = g;
  return g;
}
function addShape(kind, at, scale, p = params, rot) {
  const geo = SHAPES[kind]();
  const mesh = new THREE.Mesh(geo, makeMaterial(p));
  const g = wrap(mesh, kind, p);
  if (geo.userData.path) {
    g.userData.path = geo.userData.path;
    g.userData.R = geo.userData.R;
  }
  g.position.copy(at);
  g.scale.setScalar(scale);
  if (rot) g.rotation.copy(rot);
  else g.rotation.set((rand() - 0.5) * 1.2, rand() * Math.PI, (rand() - 0.5) * 1.2);
  art.add(g);
  return g;
}
function addText(str, at, scale, p = params, quat = camera.quaternion) {
  const geo = textGeometry(str);
  const g = wrap(new THREE.Mesh(geo, makeMaterial(p)), 'text', p);
  g.userData.text = str;
  g.userData.spin = 0;
  g.userData.bbox = geo.boundingBox.getSize(new THREE.Vector3());
  g.position.copy(at);
  g.quaternion.copy(quat);
  g.scale.setScalar(scale);
  art.add(g);
  return g;
}
function addStroke(points, R, p = params) {
  const geo = tubeGeometry(points, R);
  geo.computeBoundingBox();
  const c = geo.boundingBox.getCenter(new THREE.Vector3());
  geo.translate(-c.x, -c.y, -c.z);
  const g = wrap(new THREE.Mesh(geo, makeMaterial(p)), 'stroke', p);
  g.position.copy(c);
  g.userData.spin = 0;
  const cv = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5);
  const n = THREE.MathUtils.clamp(Math.ceil(cv.getLength() / (R * 1.1)), 2, 60);
  g.userData.path = cv.getSpacedPoints(n).map(q => q.sub(c));
  g.userData.R = R;
  g.userData.stroke = {
    lines: [{ pts: points.map(q => q.clone().sub(c)) }],
    o: { ...BRUSH0, size: R, smooth: 0, n: new THREE.Vector3(0, 0, 1), nib: new THREE.Vector3(0.7, 0.7, 0) },
  };
  art.add(g);
  return g;
}
function disposeObj(g) {
  g.traverse(o => {
    if (o.isMesh) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
}
