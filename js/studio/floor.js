// Mirror floor
'use strict';

// ---------- mirror floor and grid ----------
const FloorShader = {
  name: 'FloorShader',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uReflect: { value: 1 },
    uGrid: { value: 1 },
  },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 vPos;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main(){ vUv = textureMatrix*vec4(position,1.); vPos = position.xy;
      gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform float uReflect, uGrid; varying vec4 vUv; varying vec2 vPos;
    #include <logdepthbuf_pars_fragment>
    void main(){
      #include <logdepthbuf_fragment>
      vec4 base = texture2DProj(tDiffuse, vUv);
      float r = length(vPos);
      float fade = 1. - smoothstep(5., 21., r);
      vec2 g = abs(fract(vPos - .5) - .5) / fwidth(vPos);
      float line = 1. - min(min(g.x, g.y), 1.);
      vec3 c = mix(vec3(1.), base.rgb*color, uReflect);
      float a = uReflect*.42*fade;
      c = mix(c, vec3(1.), line*.9*uGrid);
      a = max(a, line*.7*fade*uGrid);
      a = max(a, .05*fade);
      gl_FragColor = vec4(c, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};
const floor = new Reflector(new THREE.PlaneGeometry(60, 60), {
  shader: FloorShader,
  color: 0xf3ecff,
  clipBias: 0.003,
  textureWidth: 1,
  textureHeight: 1,
  multisample: 2,
});
floor.material.transparent = true;
floor.material.uniforms.color.value.set(THEMES[DEFAULT_THEME].floor);
window.skyFloor = floor;
floor.material.uniforms.uGrid.value = 0;
floor.material.depthWrite = false;
floor.rotation.x = -Math.PI / 2;
scene.add(floor);
const floorRender = floor.onBeforeRender;
floor.onBeforeRender = (...a) => {
  if (state.mirror) hafifCiz(() => floorRender.apply(floor, a));
};

// ---------- detail: as many bone triangles as the picture can show ----------
const iskeletler = () => art.children.filter(g => g.userData.H);
// error of the two lighter lists in meters, on a ghost 1.8 m tall
const DETAY_HATA = [0.00036, 0.00084];
function detaySec(yuk = (innerHeight * DPR) / gorus.s) {
  // yuk: picture height in pixels
  for (const g of iskeletler()) {
    const m = g.userData.H.mesh,
      s = g.scale.x,
      uz = Math.max(0.3, camera.position.distanceTo(detayV.copy(g.position).setY(g.position.y + 0.9 * s)) - 1.1 * s),
      px = (yuk * s) / (2 * Math.tan((camera.fov * Math.PI) / 360) * uz),
      [yakin, uzak] = iskeletGeo.userData.hafif;
    m.geometry = !yakin || DETAY_HATA[0] * px > 0.7 ? iskeletGeo : DETAY_HATA[1] * px > 0.5 ? yakin : uzak;
  }
}
const detayV = new THREE.Vector3();
// reflections and small pictures use the lightest list
function hafifCiz(is) {
  const L = iskeletler().map(g => g.userData.H.mesh),
    eski = L.map(m => m.geometry),
    h = window.iskeletGeo?.userData.hafif[1];
  if (h) for (const m of L) m.geometry = h;
  is();
  L.forEach((m, i) => (m.geometry = eski[i]));
}
