/* 3D Zagros hero: real elevation of the mountains around Silêmanî, Helebce, Hewraman and Helgurd
 * (AWS Terrain Tiles, SRTM-based; built by the heightmap script into public/terrain/zagros.png),
 * lit by the same sunrise the page's sky shows while you scroll. Loaded only where WebGL 2 works;
 * the drawn SVG mountains stay as the fallback everywhere else. */
import * as THREE from 'three';
import { addMarch } from './peshmerga.js';

const HEIGHTMAP = '/terrain/zagros.png'; // 512×512; metres as uint16: R = high byte, G = low byte; row 0 = north
const SIZE = 100;        // world units across (the area is about 180 km wide, so 1 unit ≈ 1.8 km)
const SEG = 255;         // grid cells per side
const Y_PER_M = 0.0026;  // world units per metre: about 4.7× the real relief, so the folds read
const CONTOUR_M = 100;   // a gold contour line every 100 m

// Camera flight: low in the southern foothills at night, gliding north-west over the ranges, settling about 30 km
// from the highest peak in view, close enough to watch the Peshmerga climb it. END.look puts that summit right of
// centre, below the CSS sun (left 70%, top 50%) and clear of the title on the left; solved for a 16:10 screen.
const START = { pos: new THREE.Vector3(10, 7.5, 40), look: new THREE.Vector3(2, 5.5, -10) };
const END = { pos: new THREE.Vector3(-17, 12.5, -23), look: new THREE.Vector3(-25.26, 9.99, -37.01) };
// Light and haze at night and at dawn, matched to the CSS sky behind the canvas.
// Golden hour: warm sunlight against cool violet shade.
const NIGHT = { sky: [0.09, 0.11, 0.24], ground: [0.03, 0.03, 0.06], sun: [0, 0, 0], fog: [0.09, 0.12, 0.27], glow: [0, 0, 0] };
const DAWN = { sky: [0.19, 0.16, 0.31], ground: [0.06, 0.04, 0.07], sun: [2.1, 1.2, 0.55], fog: [0.50, 0.19, 0.28], glow: [1.0, 0.62, 0.38] };

const vertexShader = /* glsl */ `
  attribute float metres;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vMetres;
  void main() {
    vMetres = metres;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const fragmentShader = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSky;
  uniform vec3 uGround;
  uniform vec3 uFog;
  uniform vec3 uGlow;
  uniform float uFogDensity;
  uniform float uMaxMetres;
  uniform float uContour;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vMetres;

  // valley plum, rose slopes, warm rock, snow on the highest peaks: the site's palette, by altitude
  vec3 ramp(float t) {
    vec3 c = mix(vec3(0.10, 0.08, 0.10), vec3(0.34, 0.22, 0.22), smoothstep(0.0, 0.3, t));
    c = mix(c, vec3(0.55, 0.42, 0.36), smoothstep(0.3, 0.65, t));
    return mix(c, vec3(0.95, 0.92, 0.88), smoothstep(0.8, 0.97, t));
  }

  void main() {
    vec3 n = normalize(vNormal);
    vec3 ambient = mix(uGround, uSky, 0.5 + 0.5 * n.y);
    vec3 col = ramp(vMetres / uMaxMetres) * (ambient + uSunColor * max(dot(n, uSunDir), 0.0));

    // contour lines, one pixel wide at any distance; faded where they would crowd together
    float h = vMetres / ${CONTOUR_M.toFixed(1)};
    float w = max(fwidth(h), 1e-4); // lakes are flat: fwidth is 0 there
    float line = 1.0 - min(abs(fract(h - 0.5) - 0.5) / w, 1.0);
    col += vec3(1.0, 0.72, 0.32) * line * uContour * clamp(1.0 - w * 1.5, 0.0, 1.0);

    // haze, glowing warmer where you look toward the sun
    vec3 toPoint = vWorld - cameraPosition;
    float dist = length(toPoint);
    vec3 haze = mix(uFog, uGlow, pow(max(dot(toPoint / dist, uSunDir), 0.0), 6.0));
    col = mix(col, haze, 1.0 - exp(-pow(uFogDensity * dist, 2.0)));
    gl_FragColor = vec4(col, 1.0);
  }`;

async function loadMetres() {
  const res = await fetch(HEIGHTMAP);
  if (!res.ok) throw new Error(`heightmap: HTTP ${res.status}`);
  const bitmap = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0);
  const px = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
  const n = SEG + 1;
  const out = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = Math.round(i / SEG * (bitmap.width - 1)), y = Math.round(j / SEG * (bitmap.height - 1));
      const k = (y * bitmap.width + x) * 4;
      out[j * n + i] = px[k] * 256 + px[k + 1];
    }
  }
  return out;
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mixRGB = (color, a, b, t) => color.setRGB(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);

export async function startHero(stage, { reduce }) {
  const hero = stage.closest('.hero');
  const metres = await loadMetres();

  // Terrain mesh. After rotateX the first heightmap row (north) lies at -z and the first column (west) at -x.
  const geometry = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  console.assert(pos.count === metres.length, 'heightmap does not match the terrain grid');
  let peak = 0;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, metres[i] * Y_PER_M);
    if (metres[i] > metres[peak]) peak = i;
  }
  geometry.setAttribute('metres', new THREE.BufferAttribute(metres, 1));
  geometry.computeVertexNormals();
  const summit = new THREE.Vector3().fromBufferAttribute(pos, peak); // Helgurd / Cheekha Dar

  const uniforms = {
    uSunDir: { value: new THREE.Vector3() }, uSunColor: { value: new THREE.Color() },
    uSky: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
    uFogDensity: { value: 0.026 }, uMaxMetres: { value: metres[peak] }, uContour: { value: 0 },
  };
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader })));
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);

  // Ground height anywhere on the terrain (bilinear on the heightmap grid), for the marchers' feet.
  const heightAt = (x, z) => {
    const g = v => Math.min(SEG - 1e-4, Math.max(0, (v + SIZE / 2) / SIZE * SEG));
    const gx = g(x), gz = g(z), i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j, n = SEG + 1;
    const m = (a, b) => metres[b * n + a];
    return ((m(i, j) * (1 - u) + m(i + 1, j) * u) * (1 - v) + (m(i, j + 1) * (1 - u) + m(i + 1, j + 1) * u) * v) * Y_PER_M;
  };
  // Peshmerga climb the ridge to the summit (src/scripts/peshmerga.js), lit by the same sunrise and haze as the land.
  const march = addMarch(scene, { heightAt, summit, heading: new THREE.Vector3(-0.63, 0, 0.52) });
  const sky = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight();
  scene.add(sky, sun);
  scene.fog = new THREE.FogExp2(0x000000, uniforms.uFogDensity.value);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className = 'terrain';
  canvas.setAttribute('aria-hidden', 'true');
  stage.querySelector('.sun-wrap').after(canvas); // behind the text, in front of the CSS sky and sun

  const look = new THREE.Vector3(), nudge = new THREE.Vector3();
  const update = (p, px, py) => {
    const fly = smooth(0, 1, p), dawn = smooth(0, 0.55, p); // same 0–55% as the CSS night-to-dawn fade
    camera.position.lerpVectors(START.pos, END.pos, fly).add(nudge.set(px * 1.6, -py * 0.8, 0));
    camera.lookAt(look.lerpVectors(START.look, END.look, fly));
    const elevation = THREE.MathUtils.lerp(-0.06, 0.2, dawn); // radians: below the ridges at night, low at dawn
    uniforms.uSunDir.value.set(Math.cos(elevation) * 0.85, Math.sin(elevation), -Math.cos(elevation) * 0.53).normalize();
    mixRGB(uniforms.uSunColor.value, NIGHT.sun, DAWN.sun, smooth(0.1, 0.6, p));
    mixRGB(uniforms.uSky.value, NIGHT.sky, DAWN.sky, dawn);
    mixRGB(uniforms.uGround.value, NIGHT.ground, DAWN.ground, dawn);
    mixRGB(uniforms.uFog.value, NIGHT.fog, DAWN.fog, dawn);
    mixRGB(uniforms.uGlow.value, NIGHT.glow, DAWN.glow, dawn);
    uniforms.uContour.value = 0.2 * dawn;
    sky.color.copy(uniforms.uSky.value).multiplyScalar(1.8);
    sky.groundColor.copy(uniforms.uGround.value);
    sun.color.copy(uniforms.uSunColor.value).multiplyScalar(0.7);
    sun.position.copy(uniforms.uSunDir.value).multiplyScalar(10);
    scene.fog.color.copy(uniforms.uFog.value);
  };

  // Render only when something changed: scroll, pointer, resize.
  let progress = reduce ? 1 : 0, raf = 0, visible = true, px = 0, py = 0, tx = 0, ty = 0;
  const measure = () => {
    if (reduce) return; // reduced motion: a still dawn, like the CSS sky
    const r = hero.getBoundingClientRect();
    progress = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
  };
  const draw = () => {
    raf = 0;
    px += (tx - px) * 0.08;
    py += (ty - py) * 0.08;
    update(progress, px, py);
    const marching = march.update(progress, reduce ? 0 : performance.now() / 1000);
    renderer.render(scene, camera);
    if (Math.abs(tx - px) + Math.abs(ty - py) > 0.002 || (marching && !reduce)) request(); // the flag keeps waving
  };
  const request = () => { if (!raf && visible) raf = requestAnimationFrame(draw); };
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 58 : 42; // phones: a wider lens keeps the ranges in frame
    camera.updateProjectionMatrix();
    request();
  };

  addEventListener('scroll', () => { measure(); request(); }, { passive: true });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; request(); }).observe(stage);
  if (!reduce && matchMedia('(pointer: fine)').matches) {
    stage.addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; request(); });
  }

  measure();
  resize();
  hero.classList.add('has-3d');
}
