// Mirror floor and post-processing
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
  textureWidth: (innerWidth * DPR) / 2,
  textureHeight: (innerHeight * DPR) / 2,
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
  if (state.mirror) floorRender.apply(floor, a);
};

// ---------- post-processing: bloom, color fringe ----------
const rt = new THREE.WebGLRenderTarget(innerWidth * DPR, innerHeight * DPR, {
  type: THREE.HalfFloatType,
  samples: 4,
});
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.28, 0.55, 0.88);
window.skyBloom = bloom;
bloom.strength = curTheme?.bloom ?? 0.28;
composer.addPass(bloom);
const caPass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, amount: { value: 0.012 }, orta: { value: new THREE.Vector2(0.5, 0.5) },
    yumusak: { value: 0.35 }, duz: { value: 0 }, yon: { value: new THREE.Vector2(1, 0) }, oranti: { value: 1 }, tohum: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  // red goes one way, blue the other, green stays; softness fills the space between them
  fragmentShader: `uniform sampler2D tDiffuse; uniform float amount, yumusak, duz, oranti, tohum; uniform vec2 orta, yon; varying vec2 vUv;
    void main(){ vec2 d = vUv - orta;
      vec2 o = mix(d*amount*length(d)*2., vec2(yon.x/oranti, yon.y)*amount*.3, duz);
      vec3 c = vec3(0.), w = vec3(0.); float gen = mix(.09, 1.1, yumusak);
      float kay = (fract(sin(dot(gl_FragCoord.xy + tohum, vec2(12.9898, 78.233)))*43758.5453) - .5)*smoothstep(.1, .5, yumusak); // hides the steps
      for (int i = -8; i <= 8; i++) {
        float t = (float(i) + kay)/8.;
        vec3 k = max(vec3(0.), 1. - abs(vec3(t - 1., t, t + 1.))/gen);
        c += texture2D(tDiffuse, vUv + o*t*(1. + yumusak*.6)).rgb*k; w += k;
      }
      gl_FragColor = vec4(c/w, texture2D(tDiffuse, vUv).a); }`,
});
composer.addPass(caPass);
composer.addPass(new OutputPass());

// ---------- buffers: only the first one needs smooth edges, the second just carries finished pixels ----------
const parKur = ornek => [ornek, 0].map(s => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: s }));
const parBoy = (p, w, h) => p.forEach(t => t.setSize(Math.round(w), Math.round(h)));
// two sets, so switching between moving and resting quality allocates nothing and never stutters
const ORNEK = DOKUNMATIK ? 2 : 4,
  tamPar = parKur(ORNEK),
  hizPar = parKur(ORNEK);
rt.dispose();
composer.renderTarget2.dispose();
function cizim([ilk, son]) {
  composer.readBuffer = composer.renderTarget2 = ilk;
  composer.writeBuffer = composer.renderTarget1 = son;
  composer.render();
}
