// Skeleton geometry and a single SkinnedMesh (bone matrices come from the engine).
(function (root) {
  'use strict';
  let ham = null;
  async function coz() {
    if (ham) return ham;
    const m = root.ISKELET_META,
      s = atob(root.ISKELET_B64),
      b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    const u = new Uint8Array(
      await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
    );
    const nv = m.nv,
      n = m.nt * 3,
      p = new Int16Array(u.buffer, 0, nv * 3),
      pos = new Float32Array(nv * 3),
      si = new Uint8Array(nv * 4),
      sw = new Uint8Array(nv * 4),
      ix = new Uint32Array(n),
      k = new Uint8Array(nv);
    for (let i = 0; i < nv * 3; i++) pos[i] = p[i] / 16000;
    let o = nv * 6;
    for (let i = 0; i < nv; i++) {
      si[i * 4] = u[o + i * 2];
      si[i * 4 + 1] = u[o + i * 2 + 1];
    }
    o += nv * 2;
    for (let i = 0; i < nv; i++) {
      sw[i * 4 + 1] = u[o + i];
      sw[i * 4] = 255 - u[o + i];
    }
    o += nv;
    let prev = 0;
    for (let i = 0; i < n; i++) {
      prev += u[o + i] | (u[o + n + i] << 8) | (u[o + 2 * n + i] << 16) | (u[o + 3 * n + i] << 24);
      ix[i] = prev;
    }
    m.kemik.forEach((e, j) => k.fill(j, e[2], j + 1 < m.kemik.length ? m.kemik[j + 1][2] : nv));
    return (ham = { pos, si, sw, ix, k });
  }
  async function geometri(THREE) {
    const d = await coz(),
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3));
    g.setIndex(new THREE.BufferAttribute(d.ix, 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(d.si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(d.sw, 4, true));
    g.setAttribute('kemik', new THREE.BufferAttribute(d.k, 1));
    g.computeVertexNormals();
    if (root.GOLGE_B64) {
      const b = Uint8Array.from(atob(root.GOLGE_B64), c => c.charCodeAt(0));
      g.setAttribute(
        'kapali',
        new THREE.BufferAttribute(
          new Uint8Array(
            await new Response(
              new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')),
            ).arrayBuffer(),
          ),
          1,
          true,
        ),
      );
    }
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1.8, 1));
    return g;
  }
  function hayalet(THREE, geo, mat) {
    const M = root.Motor,
      mesh = new THREE.SkinnedMesh(geo, mat),
      bones = M.M.J.map(() => new THREE.Bone()),
      sk = new THREE.Skeleton(
        bones,
        bones.map(() => new THREE.Matrix4()),
      );
    sk.update = () => {};
    mesh.bindMode = 'detached';
    mesh.bind(sk, new THREE.Matrix4());
    mesh.frustumCulled = false;
    mesh.computeBoundingSphere = () => {};
    mesh.boundingSphere = geo.boundingSphere.clone();
    sk.computeBoneTexture();
    function uygula(P, W) {
      W = W || M.fk(P);
      const a = sk.boneTexture.image.data,
        R = M.M.rest;
      for (let i = 0, o = 0; i < W.p.length; i++, o += 16) {
        const [x, y, z, w] = W.Q[i],
          p = W.p[i],
          r = R[i],
          x2 = x + x,
          y2 = y + y,
          z2 = z + z,
          xx = x * x2,
          xy = x * y2,
          xz = x * z2,
          yy = y * y2,
          yz = y * z2,
          zz = z * z2,
          wx = w * x2,
          wy = w * y2,
          wz = w * z2;
        const m0 = 1 - yy - zz,
          m1 = xy + wz,
          m2 = xz - wy,
          m4 = xy - wz,
          m5 = 1 - xx - zz,
          m6 = yz + wx,
          m8 = xz + wy,
          m9 = yz - wx,
          m10 = 1 - xx - yy;
        a[o] = m0;
        a[o + 1] = m1;
        a[o + 2] = m2;
        a[o + 3] = 0;
        a[o + 4] = m4;
        a[o + 5] = m5;
        a[o + 6] = m6;
        a[o + 7] = 0;
        a[o + 8] = m8;
        a[o + 9] = m9;
        a[o + 10] = m10;
        a[o + 11] = 0;
        a[o + 12] = p[0] - m0 * r[0] - m4 * r[1] - m8 * r[2];
        a[o + 13] = p[1] - m1 * r[0] - m5 * r[1] - m9 * r[2];
        a[o + 14] = p[2] - m2 * r[0] - m6 * r[1] - m10 * r[2];
        a[o + 15] = 1;
      }
      sk.boneTexture.needsUpdate = true;
      return W;
    }
    uygula(M.yeni());
    return { mesh, sk, uygula };
  }
  root.MESH3 = { geometri, hayalet, coz };
})(window);
