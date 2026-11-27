import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { heartSprite, petalSprite, glowSprite, glintSprite, HEART_TINTS, GOLD_TINTS } from './sprites.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeInCubic = (t) => t * t * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const gauss = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const heartbeat = (t) => { const p = t % 1.25; return 0.05 * gauss(p, 0.1, 0.055) + 0.028 * gauss(p, 0.33, 0.065); };

/* ------------------------------------------------------------------ */
/* An "inflated" heart: the classic heart curve swept through a       */
/* superellipse profile so it reads as a soft, puffy, glossy solid.   */
/* ------------------------------------------------------------------ */
function buildHeartGeometry(T = 200, A = 84) {
  const D = 7.4, e = 0.7, cx = 0, cy = -2.4;
  const curve = [];
  for (let i = 0; i <= T; i++) {
    const t = (i / T) * Math.PI * 2;
    curve.push([16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]);
  }
  // thin the solid toward the bottom tip and the top cleft so they stay crisp
  const thin = [];
  for (let i = 0; i <= T; i++) {
    const t = (i / T) * Math.PI * 2;
    thin.push(1 - 0.55 * gauss(t, Math.PI, 1.0));
  }
  const row = T + 1;
  const pos = new Float32Array(row * (A + 1) * 3);
  let k = 0;
  for (let j = 0; j <= A; j++) {
    const a = (j / A) * Math.PI;
    const s = Math.sin(a), c = Math.cos(a);
    const r = Math.pow(Math.abs(s), e);
    const z = Math.sign(c) * Math.pow(Math.abs(c), e) * D;
    for (let i = 0; i <= T; i++) {
      const [px, py] = curve[i];
      pos[k++] = cx + (px - cx) * r;
      pos[k++] = cy + (py - cy) * r;
      pos[k++] = z * lerp(1, thin[i], r * r);
    }
  }
  const idx = [];
  for (let j = 0; j < A; j++) {
    for (let i = 0; i < T; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  // Make sure normals face outward (front cap must point toward +z).
  const n = geo.attributes.normal;
  const probe = Math.floor(A / 4) * row + Math.floor(T / 4);
  if (n.getZ(probe) < 0) {
    for (let q = 0; q < idx.length; q += 3) { const tmp = idx[q + 1]; idx[q + 1] = idx[q + 2]; idx[q + 2] = tmp; }
    geo.setIndex(idx);
    geo.computeVertexNormals();
  }
  // Weld the seam and the two poles.
  const nn = geo.attributes.normal;
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let j = 0; j <= A; j++) {
    const i0 = j * row, i1 = j * row + T;
    v.fromBufferAttribute(nn, i0).add(w.fromBufferAttribute(nn, i1)).normalize();
    nn.setXYZ(i0, v.x, v.y, v.z);
    nn.setXYZ(i1, v.x, v.y, v.z);
  }
  for (let i = 0; i <= T; i++) { nn.setXYZ(i, 0, 0, 1); nn.setXYZ(A * row + i, 0, 0, -1); }
  nn.needsUpdate = true;

  geo.scale(1 / 16, 1 / 16, 1 / 16);
  geo.computeBoundingBox();
  const ctr = new THREE.Vector3();
  geo.boundingBox.getCenter(ctr);
  geo.translate(-ctr.x, -ctr.y, -ctr.z);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function tex(c) {
  const t = new THREE.CanvasTexture(c);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

const PARTICLE_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uFlipOn;
  varying float vA;
  varying float vRot;
  varying float vFlip;
  varying vec3 vColor;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float c = cos(vRot), s = sin(vRot);
    uv = mat2(c, s, -s, c) * uv;
    uv.x /= mix(1.0, max(abs(cos(vFlip)), 0.18), uFlipOn);
    uv += 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
    vec4 t = texture2D(uMap, vec2(uv.x, 1.0 - uv.y));
    float a = t.a * vA;
    if (a < 0.004) discard;
    gl_FragColor = vec4(t.rgb * vColor, a);
  }
`;

const BURST_VERT = /* glsl */ `
  uniform float uT, uLife, uGrav, uSpeed, uProj, uFlutter;
  attribute vec3 aVel;
  attribute float aSeed, aSize, aSpin;
  attribute vec3 aColor;
  varying float vA, vRot, vFlip;
  varying vec3 vColor;
  void main() {
    float t = max(uT, 0.0);
    float life = uLife * (0.65 + 0.35 * aSeed);
    vec3 p = aVel * uSpeed * (1.0 - exp(-2.1 * t));
    p.x += sin(t * 1.2 + aSeed * 31.0) * uFlutter * min(t, 3.0) * 0.12;
    p.y += uGrav * t * (0.6 + 0.6 * aSeed);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vA = step(0.0, uT) * smoothstep(0.0, 0.07, t) * (1.0 - smoothstep(life * 0.45, life, t));
    vRot = aSeed * 6.2831 + t * aSpin * 0.6;
    vFlip = aSeed * 9.0 + t * aSpin * 1.6;
    vColor = aColor;
    gl_PointSize = vA <= 0.0 ? 0.0 : aSize * uProj / -mv.z * (0.55 + 0.45 * smoothstep(0.0, 0.35, t));
  }
`;

const AMBIENT_VERT = /* glsl */ `
  uniform float uTime, uProj, uFade;
  attribute float aSeed, aSize, aSpeed;
  attribute vec3 aColor;
  varying float vA, vRot, vFlip;
  varying vec3 vColor;
  void main() {
    vec3 p = position;
    p.y = mod(position.y + 1.0 + uTime * aSpeed, 2.0) - 1.0;
    p.x += sin(uTime * 0.45 + aSeed * 20.0) * 0.06;
    float edge = smoothstep(-1.0, -0.6, p.y) * (1.0 - smoothstep(0.55, 1.0, p.y));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vA = edge * uFade * (0.35 + 0.45 * aSeed);
    vRot = sin(uTime * 0.6 + aSeed * 12.0) * 0.45;
    vFlip = 0.0;
    vColor = aColor;
    gl_PointSize = aSize * uProj / -mv.z;
  }
`;

const SPARK_VERT = /* glsl */ `
  uniform float uTime, uProj, uOpacity;
  attribute float aSeed, aSize;
  varying float vA, vRot, vFlip;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.5 + 0.5 * sin(uTime * (0.9 + aSeed * 2.2) + aSeed * 40.0);
    tw = pow(tw, 4.0);
    vA = tw * uOpacity;
    vRot = aSeed * 3.0 + uTime * 0.25;
    vFlip = 0.0;
    vColor = vec3(1.0, 0.93, 0.82);
    gl_PointSize = aSize * uProj / -mv.z * (0.5 + 0.7 * tw);
  }
`;

function particleMaterial(vert, map, uniforms, additive) {
  return new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: PARTICLE_FRAG,
    uniforms: { uMap: { value: map }, uFlipOn: { value: 0 }, uProj: { value: 500 }, ...uniforms },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

function burstSystem({ count, map, palette, sizeMin, sizeMax, speed, grav, life, flutter = 1, flip = 0, additive = false, zScale = 0.55 }) {
  const g = new THREE.BufferGeometry();
  const vel = new Float32Array(count * 3), seed = new Float32Array(count), size = new Float32Array(count);
  const spin = new Float32Array(count), col = new Float32Array(count * 3), pos = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    // random direction, flattened toward the screen plane, slightly biased upward
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    const m = 0.35 + Math.pow(Math.random(), 0.7) * 0.85;
    vel[i * 3] = Math.sin(ph) * Math.cos(th) * m;
    vel[i * 3 + 1] = Math.sin(ph) * Math.sin(th) * m * 0.9 + 0.08;
    vel[i * 3 + 2] = Math.cos(ph) * m * zScale + 0.15;
    seed[i] = Math.random();
    size[i] = lerp(sizeMin, sizeMax, Math.random() ** 1.6);
    spin[i] = (Math.random() * 2 - 1) * 3;
    c.set(palette[i % palette.length]);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aVel', new THREE.BufferAttribute(vel, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aSpin', new THREE.BufferAttribute(spin, 1));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
  const mat = particleMaterial(BURST_VERT, map, {
    uT: { value: -1 }, uLife: { value: life }, uGrav: { value: grav }, uSpeed: { value: speed }, uFlutter: { value: flutter },
  }, additive);
  mat.uniforms.uFlipOn.value = flip;
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.userData.life = life;
  return pts;
}

export function createHeart3D(container, { RM = false, onLayout, onLost } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const canvasEl = renderer.domElement;
  const lost = (e) => { e.preventDefault(); onLost && onLost(); };
  canvasEl.addEventListener('webglcontextlost', lost, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  scene.environment = envTex;
  pmrem.dispose();

  /* ---------- the heart ---------- */
  const heartGeo = buildHeartGeometry();
  const rim = { uRim: { value: new THREE.Color('#ff4f7d') }, uRimStrength: { value: 0.0 } };
  const heartMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#78041f'),
    roughness: 0.2,
    metalness: 0.0,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    sheen: 0.25,
    sheenColor: new THREE.Color('#ff7aa0'),
    sheenRoughness: 0.4,
    specularIntensity: 1,
    specularColor: new THREE.Color('#ffd8c4'),
    envMapIntensity: 0.55,
    emissive: new THREE.Color('#40000f'),
    emissiveIntensity: 0.5,
  });
  heartMat.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = rim.uRim;
    sh.uniforms.uRimStrength = rim.uRimStrength;
    sh.fragmentShader = 'uniform vec3 uRim;\nuniform float uRimStrength;\n' + sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float fr = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.4);
       totalEmissiveRadiance += uRim * fr * uRimStrength;`
    );
  };
  const heart = new THREE.Mesh(heartGeo, heartMat);
  const heartGroup = new THREE.Group();
  heartGroup.add(heart);
  scene.add(heartGroup);
  const heartBox = heartGeo.boundingBox;

  /* ---------- lights ---------- */
  const key = new THREE.DirectionalLight('#ffe4cc', 2.2); key.position.set(-2.4, 3.2, 4);
  const rimL = new THREE.DirectionalLight('#ff5a8c', 3.4); rimL.position.set(3.2, 1.2, -3);
  const rimL2 = new THREE.DirectionalLight('#ffc27a', 1.6); rimL2.position.set(-3.4, -1.4, -2.5);
  const fill = new THREE.PointLight('#ff8fae', 7, 0, 2); fill.position.set(0.4, -2.2, 2.6);
  scene.add(key, rimL, rimL2, fill);
  const lights = [[key, 2.2], [rimL, 3.4], [rimL2, 1.6], [fill, 4]];

  /* ---------- halo ---------- */
  const haloTex = tex(glowSprite(256, [[0, 'rgba(255,170,190,0.9)'], [0.25, 'rgba(255,110,150,0.45)'], [0.55, 'rgba(230,60,110,0.12)'], [1, 'rgba(200,40,90,0)']]));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, opacity: 0 }));
  halo.position.set(0, 0, -1.2);
  halo.renderOrder = -2;
  const coreTex = tex(glowSprite(256));
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: coreTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0, color: new THREE.Color('#ffe6d0') }));
  flash.position.set(0, 0, 0.6);
  flash.renderOrder = 5;
  scene.add(halo, flash);

  /* ---------- sparkles around the heart ---------- */
  const glintTex = tex(glintSprite(128));
  const SPARK_N = RM ? 50 : 140;
  const spGeo = new THREE.BufferGeometry();
  const spPos = new Float32Array(SPARK_N * 3), spSeed = new Float32Array(SPARK_N), spSize = new Float32Array(SPARK_N);
  for (let i = 0; i < SPARK_N; i++) {
    const th = Math.random() * Math.PI * 2, r = 1.15 + Math.pow(Math.random(), 0.8) * 2.6;
    spPos.set([Math.cos(th) * r, Math.sin(th) * r * 1.25, (Math.random() - 0.5) * 2.2 - 0.4], i * 3);
    spSeed[i] = Math.random();
    spSize[i] = 0.05 + Math.random() ** 2 * 0.16;
  }
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute('aSeed', new THREE.BufferAttribute(spSeed, 1));
  spGeo.setAttribute('aSize', new THREE.BufferAttribute(spSize, 1));
  const spMat = particleMaterial(SPARK_VERT, glintTex, { uTime: { value: 0 }, uOpacity: { value: 0 } }, true);
  spMat.depthTest = true;
  const sparkles = new THREE.Points(spGeo, spMat);
  sparkles.frustumCulled = false;
  scene.add(sparkles);

  /* ---------- the burst ---------- */
  const heartTex = tex(heartSprite(128));
  const petalTex = tex(petalSprite(128));
  const goldTex = tex(glowSprite(64));
  const k = RM ? 0.25 : 1;
  const bursts = [
    burstSystem({ count: Math.round(70 * k), map: heartTex, palette: HEART_TINTS, sizeMin: 0.1, sizeMax: 0.34, speed: RM ? 1.2 : 2.8, grav: 0.16, life: 7.5, flutter: 1.2 }),
    burstSystem({ count: Math.round(56 * k), map: petalTex, palette: ['#ffffff', '#ffe9ee', '#f7d3dc', '#ffd9cf'], sizeMin: 0.16, sizeMax: 0.36, speed: RM ? 1.1 : 2.6, grav: -0.2, life: 7, flutter: 2.4, flip: 1 }),
    burstSystem({ count: Math.round(260 * k), map: goldTex, palette: GOLD_TINTS, sizeMin: 0.025, sizeMax: 0.09, speed: RM ? 1.4 : 3.4, grav: 0.05, life: 4.5, flutter: 0.6, additive: true }),
  ];
  bursts.forEach((b) => { b.renderOrder = 3; scene.add(b); });

  /* ---------- tiny hearts drifting behind the name ---------- */
  const AMB_N = RM ? 10 : 26;
  const amGeo = new THREE.BufferGeometry();
  const amPos = new Float32Array(AMB_N * 3), amSeed = new Float32Array(AMB_N), amSize = new Float32Array(AMB_N), amSpeed = new Float32Array(AMB_N), amCol = new Float32Array(AMB_N * 3);
  const cc = new THREE.Color();
  for (let i = 0; i < AMB_N; i++) {
    amPos.set([(Math.random() * 2 - 1) * 0.95, Math.random() * 2 - 1, -1.4 - Math.random() * 2.2], i * 3);
    amSeed[i] = Math.random();
    amSize[i] = 0.07 + Math.random() * 0.12;
    amSpeed[i] = RM ? 0.008 : 0.035 + Math.random() * 0.045;
    cc.set(HEART_TINTS[i % HEART_TINTS.length]);
    amCol.set([cc.r, cc.g, cc.b], i * 3);
  }
  amGeo.setAttribute('position', new THREE.BufferAttribute(amPos, 3));
  amGeo.setAttribute('aSeed', new THREE.BufferAttribute(amSeed, 1));
  amGeo.setAttribute('aSize', new THREE.BufferAttribute(amSize, 1));
  amGeo.setAttribute('aSpeed', new THREE.BufferAttribute(amSpeed, 1));
  amGeo.setAttribute('aColor', new THREE.BufferAttribute(amCol, 3));
  const amMat = particleMaterial(AMBIENT_VERT, heartTex, { uTime: { value: 0 }, uFade: { value: 0 } }, false);
  const ambient = new THREE.Points(amGeo, amMat);
  ambient.frustumCulled = false;
  ambient.renderOrder = -1;
  scene.add(ambient);

  const allPointMats = [spMat, amMat, ...bursts.map((b) => b.material)];

  /* ---------- layout ---------- */
  let camDist = 6, W = 1, H = 1;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  function resize() {
    W = container.clientWidth || window.innerWidth;
    H = container.clientHeight || window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const hw = heartBox.max.x - heartBox.min.x, hh = heartBox.max.y - heartBox.min.y;
    camDist = Math.max(hw / (0.62 * 2 * tanHalf * camera.aspect), hh / (0.4 * 2 * tanHalf));
    camera.position.set(0, 0, camDist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const proj = (renderer.getDrawingBufferSize(new THREE.Vector2()).y) / (2 * tanHalf);
    allPointMats.forEach((m) => { m.uniforms.uProj.value = proj; });
    // ambient hearts fill the view at their depth
    const d = camDist + 2.5;
    ambient.scale.set(tanHalf * d * camera.aspect, tanHalf * d, 1);
    // tell the page where the bottom of the heart lands, for the hint line
    const bottom = new THREE.Vector3(0, heartBox.min.y * 1.06, 0).project(camera);
    onLayout && onLayout({ heartBottom: (1 - bottom.y) / 2 * H });
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  /* ---------- timeline ---------- */
  let mode = 'intro', tMode = 0, time = 0, burstT = -1, raf = 0, last = performance.now(), alive = true;
  let frozenIdle = null;

  function idle(t) {
    return { y: Math.sin(t * 1.15) * 0.055, ry: Math.sin(t * 0.5) * 0.3, rx: Math.sin(t * 0.8 + 1) * 0.06, beat: RM ? 0 : heartbeat(t) };
  }

  // The scene timeline runs on the wall clock so it stays in sync with the CSS text animations
  // even if the phone drops frames.
  let modeStart = performance.now(), burstStart = 0;
  function update(dt, now) {
    time += dt;
    tMode = (now - modeStart) / 1000;
    let s = 1, z = 0, ry = 0, rx = 0, y = 0, exposure = 0.95, haloO = 0.9, haloS = 1, spark = 1, rimS = 0.55, flashO = 0, lightK = 1;
    const id = idle(time);

    if (mode === 'intro') {
      const d = RM ? 1.6 : 4.2;
      const p = clamp(tMode / d);
      const e = easeOutCubic(easeInOut(p) * 0.35 + p * 0.65);
      if (!RM) {
        z = lerp(-11, 0, e);
        s = lerp(0.45, 1, e);
        ry = lerp(-Math.PI * 1.35, 0, easeOutCubic(p));
        y = lerp(-0.35, 0, e);
      }
      lightK = easeInOut(clamp((tMode - 0.2) / (d * 0.75)));
      exposure = lerp(0.05, 0.95, lightK);
      haloO = 0.9 * easeInOut(clamp((tMode - 0.8) / 2.2));
      spark = easeInOut(clamp((tMode - 1.4) / 2));
      rimS = 0.55 * lightK + 0.6 * gauss(p, 0.55, 0.25) * (RM ? 0 : 1);
      const w = RM ? 1 : easeInOut(clamp((p - 0.55) / 0.45));
      y += id.y * w; ry += id.ry * w; rx += id.rx * w; s *= 1 + id.beat * w;
      haloS = 1 + id.beat * 2 * w;
      frozenIdle = { y: id.y * w, ry: id.ry * w, rx: id.rx * w, beat: id.beat * w };
    } else {
      const r = tMode;
      const f = frozenIdle || { y: 0, ry: 0, rx: 0, beat: 0 };
      const settle = easeOutCubic(clamp(r / 0.4));
      y = f.y * (1 - settle); rx = f.rx * (1 - settle); ry = f.ry * (1 - settle);
      let pulse;
      const P0 = RM ? 0 : 0.16, P1 = RM ? 0.25 : 0.44, V = RM ? 0.9 : 0.75;
      if (r < P0) pulse = lerp(1 + f.beat, 0.9, easeOutCubic(r / P0));
      else if (r < P1) pulse = lerp(RM ? 1 : 0.9, RM ? 1.05 : 1.22, easeOutBack((r - P0) / (P1 - P0)));
      else pulse = (RM ? 1.05 : 1.22) * (1 - easeInCubic(clamp((r - P1) / V)));
      if (r >= P1 && burstT < 0) { burstT = 0; burstStart = modeStart + P1 * 1000; }
      const vanish = clamp((r - P1) / V);
      s = pulse;
      ry += easeInCubic(vanish) * Math.PI * (RM ? 0 : 1.4);
      z = -easeInCubic(vanish) * (RM ? 0 : 1.2);
      rimS = 0.55 + gauss(r, P1, 0.18) * 1.1;
      const fl = gauss(r, P1 + 0.06, RM ? 0.3 : 0.16);
      flashO = fl * (RM ? 0.3 : 0.7);
      haloO = lerp(0.9, 0.55, easeInOut(clamp((r - P1) / 2.5))) + fl * 0.5;
      haloS = 1 + fl * 0.9 + easeInOut(clamp((r - P1) / 3)) * 0.45 + Math.sin(time * 0.9) * 0.025;
      spark = lerp(1, 0.75, clamp(r / 3));
      amMat.uniforms.uFade.value = easeInOut(clamp((r - 1.4) / 2.5));
    }

    if (burstT >= 0 && burstT < 90) burstT = (now - burstStart) / 1000;
    bursts.forEach((b) => { b.material.uniforms.uT.value = burstT; b.visible = burstT >= 0 && burstT < b.userData.life + 0.2; });

    heartGroup.position.set(0, y, z);
    heartGroup.rotation.set(rx, ry, 0);
    heartGroup.scale.setScalar(Math.max(s, 0.0001));
    heart.visible = s > 0.002;
    rim.uRimStrength.value = rimS;
    renderer.toneMappingExposure = exposure;
    lights.forEach(([l, base]) => { l.intensity = base * (0.15 + 0.85 * lightK); });

    const vh = 2 * tanHalf * camDist;
    halo.material.opacity = clamp(haloO, 0, 1.4);
    halo.scale.setScalar(vh * 0.95 * haloS);
    flash.material.opacity = clamp(flashO, 0, 1);
    flash.scale.setScalar(vh * (0.5 + flashO * 0.6));

    spMat.uniforms.uOpacity.value = spark;
    spMat.uniforms.uTime.value = time;
    sparkles.rotation.z = time * 0.02;
    amMat.uniforms.uTime.value = time;

    // gentle camera drift keeps the final scene alive
    camera.position.x = Math.sin(time * 0.21) * 0.06 * (RM ? 0 : 1);
    camera.position.y = Math.cos(time * 0.17) * 0.04 * (RM ? 0 : 1);
    camera.lookAt(0, 0, 0);
  }

  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    update(dt, now);
    renderer.render(scene, camera);
  }

  let hiddenAt = 0;
  function onVis() {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; hiddenAt = performance.now(); }
    else if (!raf && alive) {
      const now = performance.now();
      if (hiddenAt && mode === 'intro') modeStart += now - hiddenAt;
      last = now;
      raf = requestAnimationFrame(frame);
    }
  }
  document.addEventListener('visibilitychange', onVis);

  // Compile shaders up front so the first tap doesn't hitch.
  renderer.compile(scene, camera);

  return {
    intro() {
      mode = 'intro'; tMode = 0; burstT = -1; frozenIdle = null;
      amMat.uniforms.uFade.value = 0;
      last = modeStart = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    },
    reveal({ skip = false } = {}) {
      mode = 'reveal';
      modeStart = performance.now() - (skip ? 6000 : 0);
      if (skip) burstT = 99;
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvasEl.removeEventListener('webglcontextlost', lost);
      renderer.dispose();
      canvasEl.remove();
    },
  };
}
