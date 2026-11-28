/* 3D Zagros hero: real elevation of the mountains around Silêmanî, Helebce, Hewraman and Helgurd
 * (AWS Terrain Tiles, SRTM-based; built by the heightmap script into public/terrain/zagros.png),
 * lit by the same sunrise the page's sky shows while you scroll, with oak woods and limestone painted into the surface
 * and the Kurdish flag on the highest peak (zagros-detail.js), all lit by the same shader code. Loaded only where WebGL 2 works;
 * the drawn SVG mountains stay as the fallback everywhere else. */
import * as THREE from 'three';
import { LIGHT_GLSL, addDetail } from './zagros-detail.js';
import { addSun } from './zagros-sun.js';

const HEIGHTMAP = '/terrain/zagros.png'; // 512×512; metres as uint16: R = high byte, G = low byte; row 0 = north
const SIZE = 100;        // world units across (the area is about 180 km wide, so 1 unit ≈ 1.8 km)
const SEG = 255;         // grid cells per side
const Y_PER_M = 0.0026;  // world units per metre: about 4.7× the real relief, so the folds read
const CONTOUR_M = 100;   // a gold contour line every 100 m

// Camera flight: low in the southern foothills at night, gliding north-west over the ranges, settling about 30 km
// from the highest peak, where the flag flies. Both aims keep that summit right of the title for the whole flight
// (on a 16:10 screen and on phones); END.look puts it at 65% across, a little below the middle.
const START = { pos: new THREE.Vector3(10, 7.5, 40), look: new THREE.Vector3(-20, 7.5, -10) };
const END = { pos: new THREE.Vector3(-17, 12.5, -23), look: new THREE.Vector3(-26.84, 10.31, -36.12) };
// Light and haze at night and at dawn, matched to the CSS sky behind the canvas.
// Golden hour: warm sunlight against cool violet shade.
const NIGHT = { sky: [0.09, 0.11, 0.24], ground: [0.03, 0.03, 0.06], sun: [0, 0, 0], fog: [0.09, 0.12, 0.27], glow: [0, 0, 0] };
// The sun rises just to the right of the summit as seen from where the camera comes to rest, so it is in the frame
// at the end and lights the land from where it is seen (zagros-sun.js draws it).
const END_FORWARD = END.look.clone().sub(END.pos).setY(0).normalize();
const END_RIGHT = new THREE.Vector3(-END_FORWARD.z, 0, END_FORWARD.x);
const SUN_HEADING = new THREE.Vector3(); // set in resize(): far enough right to clear the title, never off a narrow screen
let sunTop = 0.1; // the sun's final height in radians; lower on phones, below the title
const DAWN = { sky: [0.27, 0.21, 0.38], ground: [0.09, 0.06, 0.09], // sky light fills the shadows, as at real dawn
                sun: [2.1, 1.2, 0.55], fog: [0.50, 0.19, 0.28], glow: [1.0, 0.62, 0.38] };

const vertexShader = /* glsl */ `
  attribute float metres;
  uniform vec3 uSunDir;
  uniform sampler2D uHeight;   // the terrain's heights, 0–1 of the highest point, for shadows
  uniform float uMaxY;         // that highest point, in world units
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vMetres;
  varying float vLit;          // 0 in a ridge's shadow, 1 in the sun

  // march from this point toward the sun over the heightmap; any ridge above the ray casts a (soft) shadow
  float sunLit(vec3 p0) {
    if (uSunDir.y <= 0.0) return 0.0;
    float lit = 1.0, t = 0.25;
    for (int i = 0; i < 40; i++) {
      vec3 p = p0 + uSunDir * t;
      if (p.y > uMaxY) break;
      vec2 uv = (p.xz + ${(SIZE / 2).toFixed(1)}) / ${SIZE.toFixed(1)};
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break;
      uv = (uv * ${SEG.toFixed(1)} + 0.5) / ${(SEG + 1).toFixed(1)}; // texel centres
      float h = texture2D(uHeight, uv).r * uMaxY;
      lit = min(lit, clamp(6.0 * (p.y - h) / t + 0.5, 0.0, 1.0));
      t *= 1.12;
    }
    return lit;
  }

  void main() {
    vMetres = metres;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vLit = sunLit(world.xyz + vNormal * 0.03);
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const fragmentShader = /* glsl */ `
  ${LIGHT_GLSL}
  uniform float uMaxMetres;
  uniform float uContour;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vMetres;
  varying float vLit;

  // valley plum, rose slopes, warm rock, snow on the highest peaks: the site's palette, by altitude
  vec3 ramp(float t) {
    vec3 c = mix(vec3(0.10, 0.08, 0.10), vec3(0.34, 0.22, 0.22), smoothstep(0.0, 0.3, t));
    c = mix(c, vec3(0.55, 0.42, 0.36), smoothstep(0.3, 0.65, t));
    return mix(c, vec3(0.95, 0.92, 0.88), smoothstep(0.8, 0.97, t));
  }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  void main() {
    vec3 n = normalize(vNormal);
    float t = vMetres / uMaxMetres;
    vec3 base = ramp(t);
    // bare grey limestone on steep faces (below the snow), dry khaki steppe on the low flats
    base = mix(base, vec3(0.56, 0.47, 0.42), (1.0 - smoothstep(0.55, 0.8, n.y)) * (1.0 - smoothstep(0.8, 0.95, t)) * 0.45);
    base = mix(base, vec3(0.34, 0.29, 0.21), (1.0 - smoothstep(0.1, 0.28, t)) * smoothstep(0.9, 0.98, n.y) * 0.35);
    // oak woodland (Quercus brantii, the tree of the Zagros) in the mid-mountain belt, about 850–2350 m, on gentler
    // slopes, in clumps; up close it breaks into single crowns
    float dist = distance(vWorld, cameraPosition);
    float belt = smoothstep(850.0, 1150.0, vMetres) * (1.0 - smoothstep(2000.0, 2350.0, vMetres));
    float clump = smoothstep(0.38, 0.58, vnoise(vWorld.xz * 0.55) * 0.7 + vnoise(vWorld.xz * 2.1) * 0.3);
    float crowns = mix(0.5, smoothstep(0.35, 0.8, vnoise(vWorld.xz * 34.0)), 1.0 - smoothstep(10.0, 40.0, dist));
    float wood = belt * smoothstep(0.42, 0.62, n.y) * clump; // gentle for real: the relief is drawn 4.7× steeper
    base = mix(base, vec3(0.13, 0.19, 0.09) * (0.7 + 0.6 * crowns), wood * 0.9);
    // fine grain, faded with distance so it never shimmers
    float grain = vnoise(vWorld.xz * 7.0) * 0.6 + vnoise(vWorld.xz * 23.0) * 0.4;
    base *= 1.0 + (grain - 0.5) * 0.24 * (1.0 - smoothstep(14.0, 55.0, dist));
    vec3 col = lightShadowed(base, n, vLit) + rim(n, vWorld) * vLit;

    // contour lines, one pixel wide at any distance; faded where they would crowd together
    float h = vMetres / ${CONTOUR_M.toFixed(1)};
    float w = max(fwidth(h), 1e-4); // lakes are flat: fwidth is 0 there
    float line = 1.0 - min(abs(fract(h - 0.5) - 0.5) / w, 1.0);
    col += vec3(1.0, 0.72, 0.32) * line * uContour * clamp(1.0 - w * 1.5, 0.0, 1.0);

    gl_FragColor = vec4(haze(col, vWorld), 1.0); // haze, glowing warmer where you look toward the sun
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

  const uniforms = {
    uSunDir: { value: new THREE.Vector3() }, uSunColor: { value: new THREE.Color() },
    uSky: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
    uFogDensity: { value: 0.026 }, uMaxMetres: { value: metres[peak] }, uContour: { value: 0 },
  };
  // the heights as a texture, for the shadows
  const heights = new Uint8Array(metres.length);
  for (let i = 0; i < metres.length; i++) heights[i] = Math.round(metres[i] / metres[peak] * 255);
  const heightTexture = new THREE.DataTexture(heights, SEG + 1, SEG + 1, THREE.RedFormat, THREE.UnsignedByteType);
  heightTexture.magFilter = heightTexture.minFilter = THREE.LinearFilter;
  heightTexture.needsUpdate = true;
  const terrainUniforms = { ...uniforms, uHeight: { value: heightTexture }, uMaxY: { value: metres[peak] * Y_PER_M } };
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms: terrainUniforms, vertexShader, fragmentShader })));
  const summit = new THREE.Vector3().fromBufferAttribute(pos, peak); // Helgurd / Cheekha Dar
  const sun = addSun(scene);
  const detail = addDetail(scene, { uniforms, summit, faceFrom: END.pos, reduce });
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 300);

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
    const elevation = THREE.MathUtils.lerp(-0.07, sunTop, dawn); // radians: below the ridges at night, low at dawn
    uniforms.uSunDir.value.set(SUN_HEADING.x * Math.cos(elevation), Math.sin(elevation), SUN_HEADING.z * Math.cos(elevation));
    sun.update(camera, uniforms.uSunDir.value, p, dawn);
    mixRGB(uniforms.uSunColor.value, NIGHT.sun, DAWN.sun, smooth(0.1, 0.6, p));
    mixRGB(uniforms.uSky.value, NIGHT.sky, DAWN.sky, dawn);
    mixRGB(uniforms.uGround.value, NIGHT.ground, DAWN.ground, dawn);
    mixRGB(uniforms.uFog.value, NIGHT.fog, DAWN.fog, dawn);
    mixRGB(uniforms.uGlow.value, NIGHT.glow, DAWN.glow, dawn);
    uniforms.uContour.value = 0.2 * dawn;
  };

  // Render when something changed (scroll, pointer, resize), and every frame while the flag is flying on screen.
  // The scroll story runs only where site.css gives the hero its view timeline (motion allowed, scroll-driven
  // animations supported). Everywhere else: a still dawn, like the CSS sky there.
  const story = getComputedStyle(hero).viewTimelineName === '--hero';
  let progress = story ? 0 : 1, raf = 0, visible = true, px = 0, py = 0, tx = 0, ty = 0;
  const measure = () => {
    if (!story) return;
    const r = hero.getBoundingClientRect();
    progress = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
  };
  const draw = () => {
    raf = 0;
    px += (tx - px) * 0.08;
    py += (ty - py) * 0.08;
    update(progress, px, py);
    const waving = detail.update(performance.now() / 1000);
    renderer.render(scene, camera);
    if (waving || Math.abs(tx - px) + Math.abs(ty - py) > 0.002) request(); // the flag keeps flying while the hero is on screen
  };
  const request = () => { if (!raf && visible) raf = requestAnimationFrame(draw); };
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const narrow = w / h < 0.8;
    camera.fov = narrow ? 58 : 42; // phones: a wider lens keeps the ranges in frame
    camera.updateProjectionMatrix();
    const halfWidth = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    SUN_HEADING.copy(END_FORWARD).addScaledVector(END_RIGHT, Math.tan(Math.min(0.4, halfWidth * 0.6))).normalize();
    sunTop = narrow ? 0.03 : 0.065;
    sun.setScale(narrow ? 0.72 : 1);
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
