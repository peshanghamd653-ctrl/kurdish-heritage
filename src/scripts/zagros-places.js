/* Life on the 3D Zagros, at real places (OpenStreetMap: src/data/zagros-places.json, built by tools/places.py):
 * - every town and village of the area as a warm light at night, fading as the sun rises;
 * - near the camera's path, villages of flat-roofed stone houses stepped down the slope as in Hewraman, with fields
 *   and orchards around them (drawn by the terrain) and thin hearth smoke rising at dawn;
 * - Newroz fires on the highest peaks at night, after the custom of lighting fires on the heights;
 * - the names of a few places in Kurdish, Latin and Sorani, standing above them;
 * - clouds drifting around the high peaks, lit by the sunrise.
 * Positions and names are real; each village's houses are laid out by rule around its real position.
 * All of it is lit and hazed by the code the terrain uses (zagros-detail.js). */
import * as THREE from 'three';
import { LIGHT_GLSL } from './zagros-detail.js';
import { SIZE_X, SIZE_Z, toWorld } from './zagros-terrain.js';
import { addCities } from './zagros-cities.js';
import PLACES from '../data/zagros-places.json';

const rand = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }; // stable per place
const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 p3 = fract(p.xyx * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }`;
// A camera-facing quad that stays upright (for smoke and clouds): the camera's right, flattened.
const UPRIGHT = /* glsl */ `vec3 cameraRight() { return normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); }`;

// Houses as instanced boxes, lit and shadowed like the land, with a lit window at night. shared: the scene's light
// and the terrain's shadows; glsl: the terrain's shader parts; night: { value: 0–1 }; stone: two colours (r, g, b)
// that each house's wall lies between.
export const LIMESTONE = [[0.78, 0.7, 0.6], [0.9, 0.83, 0.72]]; // pale limestone, as in Hewraman
export const houseMaterial = (shared, glsl, night, stone) => new THREE.ShaderMaterial({
    uniforms: { ...shared, uNight: night, uStone0: { value: new THREE.Color(...stone[0]) }, uStone1: { value: new THREE.Color(...stone[1]) } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vTone;
      void main() {
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormal = normalize(mat3(instanceMatrix) * normal); // boxes: every face's normal stays on its axis
        vTone = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      ${LIGHT_GLSL}
      ${glsl}
      uniform sampler2D uShadow;
      uniform float uPassSize, uNight;
      uniform vec3 uStone0, uStone1;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vTone;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 stone = mix(uStone0, uStone1, vTone);
        vec3 base = n.y > 0.5 ? stone * 0.85 : stone; // the flat earth roofs a little darker than the walls
        float lit = texture2D(uShadow, cell((vWorld.xz + HALF) / SIZE, uPassSize)).r; // the ridges' shadows fall on them too
        vec3 col = lightShadowed(base, n, lit, 1.0) + rim(n, vWorld) * lit * 0.5;
        col += vec3(1.0, 0.68, 0.32) * 0.4 * uNight * step(0.55, fract(vTone * 7.0)) * step(n.y, 0.5); // a lit window, at night
        gl_FragColor = vec4(haze(col, vWorld), 1.0);
      }`,
});

// The names shown: found by their OpenStreetMap English name (or name, where it has none), written as Sorani is said,
// in plain English letters (the owner's list), with the Sorani script below from OSM name:ckb.
const NAMES = [ // ar: the name in Arabic (a draft, for the owner to review)
  ['towns', 'Al-Malikiya', { latin: 'Derik', ar: 'ديريك' }], ['towns', 'Cizre', { latin: 'Jizir', ckb: 'جزیر', ar: 'جزيرة' }], ['towns', 'Zakho', { latin: 'Zakho', ar: 'زاخو' }],
  ['towns', 'Duhok', { latin: 'Duhok', ar: 'دهوك' }], ['towns', 'Bardarash', { latin: 'Bardarash', ckb: 'بەردەڕەش', ar: 'بردرش' }], ['towns', 'Akre', { latin: 'Akre', ar: 'عقرة' }],
  ['towns', 'Soran', { latin: 'Soran', ar: 'سوران' }], ['towns', 'Erbil', { latin: 'Hawler', ar: 'أربيل' }],
  ['towns', 'Kirkuk', { latin: 'Karkuk', ar: 'كركوك' }], ['towns', 'Koy Sanjaq', { latin: 'Koya', ar: 'كويه' }], ['towns', 'Dukan', { latin: 'Dukan', ar: 'دوكان' }],
  ['towns', 'Sulaymaniyah', { latin: 'Slemani', ar: 'السليمانية' }], ['towns', 'Halabja', { latin: 'Halabja', ar: 'حلبجة' }], ['towns', 'Marivan', { latin: 'Mariwan', ar: 'مريوان' }],
  ['towns', 'Penjwen', { latin: 'Penjwen', ar: 'بنجوين' }], ['towns', 'Baneh', { latin: 'Bana', ar: 'بانه' }], ['towns', 'Mahabad', { latin: 'Mahabad', ar: 'مهاباد' }],
  ['towns', 'Qaladiza', { latin: 'Qaladze', ar: 'قلعة دزه' }], ['towns', 'Ranya', { latin: 'Ranya', ar: 'رانية' }],
  // OSM's point for the lake is the middle of its bounds, which falls on the shore; Wikipedia's is on the water as drawn
  ['lakes', 'Lake Dukan', { latin: 'Dukan Lake', ar: 'بحيرة دوكان', lon: 44.9167, lat: 36.1333 }],
  ['peaks', 'Hallgurd mountain', { latin: 'Halgurd', ckb: 'هەڵگورد', ar: 'هلكورد' }], // OSM's Sorani name reads "peak of Mount Helgurd"
];
// where a named place stands (x, z), as its name is drawn; the hero's camera aims at the same spots
export const placeAt = english => {
  const [list, , own] = NAMES.find(n => n[1] === english), pl = PLACES[list].find(x => (x['name:en'] ?? x.name) === english);
  return own?.lon ? toWorld(own.lon, own.lat) : [pl.x, pl.z];
};
// a named place's name: { latin, ckb, ar } (Sorani may be empty)
export const placeName = english => {
  const [list, , own] = NAMES.find(n => n[1] === english), pl = PLACES[list].find(x => (x['name:en'] ?? x.name) === english);
  return { latin: own.latin, ckb: own.ckb ?? pl['name:ckb'] ?? '', ar: own.ar };
};

// scene: where everything goes; uniforms: the shared light; terrain: from addTerrain; flight: { path, end, look }: points
// along the camera's route, where it ends and what it looks at there; reduce: reduced motion (everything stands still);
// fine: full detail (a big screen and a mouse).
export async function addPlaces(scene, { uniforms, terrain, flight, reduce, fine }) {
  const { heightAt } = terrain;
  const shared = { ...uniforms, ...terrain.shared, uTime: { value: 0 } };
  const view = { uScale: { value: 1 }, uViewport: { value: new THREE.Vector2(1, 1) }, uTitle: { value: new THREE.Vector4(2, 2, 2, 2) }, uQuote: { value: new THREE.Vector4(2, 2, 2, 2) }, uRoute: { value: new THREE.Vector4(2, 2, 2, 2) }, uQuoteOn: { value: 0 } };
  const toEnd = flight.end.clone().setY(0);
  const forward = flight.look.clone().sub(flight.end).setY(0).normalize();
  const fromPath = (x, z) => { // distance from the camera's route over the ground (flight.path: points along it, in order)
    let best = Infinity;
    for (let i = 1; i < flight.path.length; i++) {
      const a = flight.path[i - 1], abx = flight.path[i].x - a.x, abz = flight.path[i].z - a.z;
      const t = Math.min(1, Math.max(0, ((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz || 1)));
      best = Math.min(best, Math.hypot(x - a.x - abx * t, z - a.z - abz * t));
    }
    return best;
  };

  // ---- town and village lights: the city and towns spread over their extent, a village is one light ----
  const lightPos = [], lightSize = [];
  for (const [x, z, k] of PLACES.settlements) {
    const count = [1, 1, 8, 60][k], spread = [0, 0, 0.3, 1.3][k];
    for (let i = 0; i < count; i++) {
      const a = rand(x + i, z) * 6.283, r = i ? Math.sqrt(rand(z + i, x)) * spread : 0;
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      lightPos.push(px, heightAt(px, pz) + 0.03, pz);
      lightSize.push(k >= 2 ? 0.07 : 0.045 + 0.03 * rand(x, z));
    }
  }
  const lightGeo = new THREE.BufferGeometry();
  lightGeo.setAttribute('position', new THREE.Float32BufferAttribute(lightPos, 3));
  lightGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(lightSize, 1));
  const night = { value: 0 };
  const lights = new THREE.Points(lightGeo, new THREE.ShaderMaterial({
    uniforms: { ...view, uNight: night },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uScale, uNight;
      varying float vGlow;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float px = aSize * uScale / -mv.z;
        gl_PointSize = clamp(px, 1.0, 9.0);
        vGlow = uNight * exp(mv.z * 0.018) * clamp(px, 0.5, 1.0); // fainter far away
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vGlow;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        gl_FragColor = vec4(vec3(1.0, 0.72, 0.38) * exp(-dot(c, c) * 16.0) * vGlow * 1.4, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  lights.renderOrder = 2;

  // ---- villages near the flight: stone houses in rows along the slope, each row a step below the last. Drawn
  // about 2.7 times life size (as the heights are exaggerated), or a village would be a single pixel from the camera ----
  const near = ([x, z, k]) => k > 0 && (fromPath(x, z) < 6 || Math.hypot(x - toEnd.x, z - toEnd.z) < 12);
  const matrices = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  for (const [x, z, k] of PLACES.settlements.filter(near)) {
    const e = 0.03;
    let dx = heightAt(x - e, z) - heightAt(x + e, z), dz = heightAt(x, z - e) - heightAt(x, z + e); // downhill
    const len = Math.hypot(dx, dz);
    if (len < 1e-5) { const a = rand(x, z) * 6.283; dx = Math.cos(a); dz = Math.sin(a); } else { dx /= len; dz /= len; }
    const count = [0, 9, 20, 60][k], perRow = [0, 3, 5, 10][k];
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / perRow), col = i % perRow - (perRow - 1) / 2;
      const along = col * 0.046 + (row % 2) * 0.022 + (rand(x + i, z) - 0.5) * 0.016, down = row * 0.043 + (rand(z, x + i) - 0.5) * 0.01;
      const hx = x - dz * along + dx * down, hz = z + dx * along + dz * down;
      const w = 0.03 + 0.011 * rand(hx, hz), d = 0.027 + 0.008 * rand(hz, hx), h = 0.015 + 0.005 * rand(hx + 1, hz);
      const ground = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => heightAt(hx + u * w / 2, hz + v * d / 2));
      const top = Math.max(...ground) + h, bottom = Math.min(...ground) - 0.02; // the downhill wall reaches the lower ground
      matrices.push(m.compose(p.set(hx, (top + bottom) / 2, hz), q.setFromAxisAngle(UP, Math.atan2(dx, dz)), s.set(w, top - bottom, d)).clone());
    }
  }
  const houses = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), houseMaterial(shared, terrain.glsl, night, LIMESTONE), matrices.length);
  matrices.forEach((mat, i) => houses.setMatrixAt(i, mat));
  houses.frustumCulled = false;
  await new Promise(r => setTimeout(r)); // let the page breathe between the heavy steps (no long freeze while it loads)
  // the cities are one layer of the scene: if their streets cannot be loaded, the rest still shows
  await addCities(scene, { shared, terrain, houseMaterial, night, fine }).catch(err => console.warn('cities unavailable:', err));

  // ---- hearth smoke at dawn from the villages in front of the camera at the end ----
  const smokers = PLACES.settlements.filter(([x, z, k]) => {
    const dx = x - toEnd.x, dz = z - toEnd.z, dist = Math.hypot(dx, dz);
    return k > 0 && dist > 3 && dist < 18 && (dx * forward.x + dz * forward.z) / dist > 0.7;
  }).sort((a, b) => Math.hypot(a[0] - toEnd.x, a[1] - toEnd.z) - Math.hypot(b[0] - toEnd.x, b[1] - toEnd.z)).slice(0, 40);
  const plume = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0));
  plume.instanceCount = smokers.length;
  plume.setAttribute('aBase', new THREE.InstancedBufferAttribute(new Float32Array(smokers.flatMap(([x, z]) => [x, heightAt(x, z), z])), 3));
  plume.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(smokers.map(([x, z]) => rand(x, z))), 1));
  const smokeAmount = { value: 0 };
  const smoke = new THREE.Mesh(plume, new THREE.ShaderMaterial({
    uniforms: { ...shared, uSmoke: smokeAmount },
    vertexShader: /* glsl */ `
      ${UPRIGHT}
      attribute vec3 aBase;
      attribute float aSeed;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vSeed;
      void main() {
        vUv = uv;
        vSeed = aSeed;
        float y = position.y; // 0 at the roofs, 1 at the top; the plume widens and leans with the wind as it rises
        vWorld = aBase + cameraRight() * position.x * 0.04 * (0.5 + y) + vec3(0.06, 0.24, 0.02) * vec3(y * y, y, y * y);
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${LIGHT_GLSL}
      ${NOISE}
      uniform float uTime, uSmoke;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vSeed;
      void main() {
        float x = vUv.x - 0.5, y = vUv.y;
        float n = vnoise(vec2(x * 3.0 + vSeed * 7.0, y * 4.0 - uTime * 0.5 + vSeed * 13.0)) * 0.6 + vnoise(vec2(x * 6.0, y * 8.0 - uTime * 0.9)) * 0.4;
        float a = (1.0 - smoothstep(0.1, 0.5, abs(x) * (1.6 - y))) * smoothstep(0.0, 0.08, y) * (1.0 - y) * n * uSmoke * 0.5;
        gl_FragColor = vec4(haze(uSky * 1.6 + uGround + uSunColor * 0.3, vWorld), a);
      }`,
    transparent: true, depthWrite: false,
  }));
  smoke.frustumCulled = false;
  smoke.renderOrder = 5;

  // ---- Newroz fires on the highest named peaks, at least 9 units apart (none on the flag's summit) ----
  const fires = [];
  for (const pk of PLACES.peaks) {
    if (!pk.ele || pk.ele < 2200 || Math.hypot(pk.x - terrain.summit.x, pk.z - terrain.summit.z) < 1.5) continue;
    if (!fires.some(f => Math.hypot(f.x - pk.x, f.z - pk.z) < 9)) fires.push(pk);
    if (fires.length === 10) break;
  }
  const fireGeo = new THREE.BufferGeometry();
  fireGeo.setAttribute('position', new THREE.Float32BufferAttribute(fires.flatMap(f => [f.x, heightAt(f.x, f.z) + 0.04, f.z]), 3));
  fireGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(fires.map(f => rand(f.x, f.z)), 1));
  const fireAmount = { value: 0 };
  const fireLights = new THREE.Points(fireGeo, new THREE.ShaderMaterial({
    uniforms: { ...view, uTime: shared.uTime, uFire: fireAmount },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uScale, uFire;
      varying float vSeed, vGlow;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(0.35 * uScale / -mv.z, 7.0, 64.0);
        vSeed = aSeed;
        vGlow = uFire * exp(mv.z * 0.012);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying float vSeed, vGlow;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5, 0.62);
        c.y = -c.y; // up
        float flicker = 0.85 + 0.15 * sin(uTime * 9.0 + vSeed * 20.0) * sin(uTime * 5.3 + vSeed * 7.0);
        float flame = smoothstep(0.3, 0.0, length(vec2(c.x * (1.4 + c.y * 3.0), (c.y - 0.05) * 0.7))) * flicker; // a teardrop
        float glow = exp(-dot(c, c) * 9.0) * 0.6;
        gl_FragColor = vec4(mix(vec3(1.0, 0.35, 0.08), vec3(1.0, 0.85, 0.45), flame) * (flame + glow) * vGlow, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  fireLights.renderOrder = 3;

  // ---- place names: Latin above Sorani in the site's typefaces, standing on a fine line above each place ----
  await Promise.all([document.fonts.load('600 44px "Fraunces Variable"'), document.fonts.load('600 36px "Noto Naskh Arabic Variable"', 'سلێمانی')]).catch(() => {});
  const namesShown = { value: 0 }, labelScale = { value: 1 };
  const labels = new THREE.Group(), stems = [];
  for (const [list, english] of NAMES) {
    if (!PLACES[list].some(x => (x['name:en'] ?? x.name) === english)) continue;
    const { latin, ckb } = placeName(english);
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    const fonts = ['600 44px "Fraunces Variable", serif', '600 36px "Noto Naskh Arabic Variable", serif'];
    g.font = fonts[0];
    const w1 = g.measureText(latin).width;
    g.font = fonts[1];
    const w2 = g.measureText(ckb).width;
    canvas.width = Math.ceil(Math.max(w1, w2) + 28);
    canvas.height = ckb ? 112 : 64;
    Object.assign(g, { textAlign: 'center', shadowColor: 'rgba(8, 6, 6, 0.9)', shadowBlur: 10 });
    g.font = fonts[0];
    g.fillStyle = '#f4ead8';
    g.fillText(latin, canvas.width / 2, 48);
    if (ckb) {
      g.font = fonts[1];
      g.direction = 'rtl';
      g.fillStyle = '#f2b632';
      g.fillText(ckb, canvas.width / 2, 100);
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.NoColorSpace; // the scene's colours are display values
    const [x, z] = placeAt(english), ground = heightAt(x, z), anchor = new THREE.Vector3(x, ground + 0.55, z);
    stems.push(x, ground + 0.02, z, anchor.x, anchor.y, anchor.z);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      uniforms: { ...view, ...terrain.shared, uMap: { value: map }, uAnchor: { value: anchor }, uSize: { value: new THREE.Vector2(canvas.width, canvas.height) }, uShow: namesShown, uLabelScale: labelScale },
      vertexShader: /* glsl */ `
        ${terrain.glsl}
        uniform vec3 uAnchor;
        uniform vec2 uSize, uViewport;
        uniform float uLabelScale;
        varying vec2 vUv, vNdc;
        varying float vDist, vSeen;
        void main() {
          vUv = uv;
          // is the name's own spot, just above its place, in sight? a ridge between it and the camera hides the whole
          // name, not a slice of it
          vSeen = 1.0;
          for (int i = 1; i < 24; i++) {
            vec3 p = mix(cameraPosition, uAnchor, float(i) / 24.0);
            vSeen = min(vSeen, smoothstep(-0.05, 0.05, p.y - height(p.xz)));
          }
          vec4 clip = projectionMatrix * viewMatrix * vec4(uAnchor, 1.0); // a fixed size on screen, standing on its place
          vec2 offset = vec2(position.x, position.y + 0.5) * uSize * 0.5 * uLabelScale / (uViewport * 0.5);
          gl_Position = clip + vec4(offset * clip.w, 0.0, 0.0);
          vNdc = clip.xy / clip.w;
          vDist = clip.w;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec4 uTitle, uQuote, uRoute;
        uniform float uShow, uQuoteOn;
        varying vec2 vUv, vNdc;
        varying float vDist, vSeen;
        float inside(vec4 b) { // within a box of the page's text (x0, y0, x1, y1), with a soft margin
          return smoothstep(b.x - 0.1, b.x, vNdc.x) * (1.0 - smoothstep(b.z, b.z + 0.1, vNdc.x)) * smoothstep(b.y - 0.1, b.y, vNdc.y) * (1.0 - smoothstep(b.w, b.w + 0.1, vNdc.y));
        }
        void main() {
          vec4 t = texture2D(uMap, vUv);
          // out of the way of the title and the proverb, and only at a readable distance
          float clear = (1.0 - inside(uTitle)) * (1.0 - inside(uRoute)) * (1.0 - inside(uQuote) * uQuoteOn);
          gl_FragColor = vec4(t.rgb, t.a * uShow * clear * vSeen * smoothstep(75.0, 50.0, vDist) * smoothstep(2.0, 5.0, vDist));
        }`,
      transparent: true, depthWrite: false, depthTest: false,
    }));
    label.frustumCulled = false;
    label.renderOrder = 6;
    labels.add(label);
  }
  const stemGeo = new THREE.BufferGeometry();
  stemGeo.setAttribute('position', new THREE.Float32BufferAttribute(stems, 3));
  labels.add(new THREE.LineSegments(stemGeo, new THREE.ShaderMaterial({
    uniforms: { ...view, uShow: namesShown },
    vertexShader: /* glsl */ `
      varying vec2 vNdc;
      varying float vDist;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vNdc = gl_Position.xy / gl_Position.w;
        vDist = gl_Position.w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec4 uTitle, uQuote, uRoute;
      uniform float uShow, uQuoteOn;
      varying vec2 vNdc;
      varying float vDist;
      float inside(vec4 b) { return step(b.x, vNdc.x) * step(vNdc.x, b.z) * step(b.y, vNdc.y) * step(vNdc.y, b.w); }
      void main() {
        float clear = (1.0 - inside(uTitle)) * (1.0 - inside(uRoute)) * (1.0 - inside(uQuote) * uQuoteOn);
        gl_FragColor = vec4(0.96, 0.92, 0.85, 0.4 * uShow * clear * smoothstep(75.0, 50.0, vDist) * smoothstep(2.0, 5.0, vDist));
      }`,
    transparent: true, depthWrite: false,
  })));

  // ---- clouds around the high peaks, never between the camera's last view and the summit ----
  const sightline = (x, z) => { // distance from the line the camera looks along at the end
    const a = toEnd, b = terrain.summit, abx = b.x - a.x, abz = b.z - a.z;
    const t = Math.min(1, Math.max(0, ((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz)));
    return Math.hypot(x - a.x - abx * t, z - a.z - abz * t);
  };
  const cloudAt = [];
  for (const pk of PLACES.peaks) {
    if (!pk.ele || pk.ele < 2500 || sightline(pk.x, pk.z) < 5 || fromPath(pk.x, pk.z) < 7 || cloudAt.some(c => Math.hypot(c.x - pk.x, c.z - pk.z) < 6)) continue;
    cloudAt.push(pk);
    if (cloudAt.length === 10) break;
  }
  const puffs = cloudAt.flatMap(c => { // each bank: five overlapping puffs of different sizes, so it has no single outline
    const cx = c.x + (rand(c.x, c.z) - 0.5) * 3, cz = c.z + (rand(c.z, c.x) - 0.5) * 3, cy = heightAt(c.x, c.z) + (rand(c.x + 1, c.z) - 0.6);
    const span = 3 + 3 * rand(c.x, c.z + 1);
    return [0, 1, 2, 3, 4].map(i => {
      const r = rand(cx + i, cz), w = span * (0.45 + 0.3 * r);
      return { x: cx + (i - 2) * span * 0.22 + (r - 0.5) * 0.6, y: cy + (rand(cz, cx + i) - 0.5) * 0.5, z: cz + (rand(cx, cz + i) - 0.5) * 0.8, w, seed: rand(cx + i, cz + i) };
    });
  });
  const bank = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  bank.instanceCount = puffs.length;
  bank.setAttribute('aCentre', new THREE.InstancedBufferAttribute(new Float32Array(puffs.flatMap(f => [f.x, f.y, f.z])), 3));
  bank.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(puffs.flatMap(f => [f.w, f.w * 0.5])), 2));
  bank.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(puffs.map(f => f.seed)), 1));
  const clouds = new THREE.Mesh(bank, new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: /* glsl */ `
      ${UPRIGHT}
      attribute vec3 aCentre;
      attribute vec2 aSize;
      attribute float aSeed;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vSeed;
      void main() {
        vUv = uv;
        vSeed = aSeed;
        vec3 c = aCentre + vec3(sin(uTime * 0.02 + aSeed * 6.0) * 1.2, 0.0, cos(uTime * 0.015 + aSeed * 4.0) * 0.6); // drifting
        vWorld = c + cameraRight() * position.x * aSize.x + vec3(0.0, position.y * aSize.y, 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${LIGHT_GLSL}
      ${terrain.glsl}
      ${NOISE}
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vSeed;
      float fbm(vec2 p) { float f = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { f += a * vnoise(p); p *= 2.03; a *= 0.5; } return f; }
      void main() {
        // a puff whose edge the noise eats away, so no two share an outline; the noise itself warped, and drifting
        float r = length((vUv - 0.5) * vec2(1.0, 2.0));
        vec2 warp = vec2(vnoise(vUv * 3.0 + vSeed * 9.0), vnoise(vUv * 3.0 + vSeed * 5.0 + 3.1));
        float f = fbm(vUv * vec2(3.5, 2.0) + warp * 1.5 + vSeed * 17.0 + vec2(uTime * 0.01, 0.0));
        float light = clamp(length(uGlow) * 0.8 + length(uSunColor) * 0.2, 0.0, 1.0); // faint at night, lit at dawn
        float a = smoothstep(0.0, 0.35, f - r * 1.1 + 0.15) * 0.7 * (0.2 + 0.8 * light)
                * smoothstep(0.0, 0.8, vWorld.y - height(vWorld.xz))          // soft where it meets the mountainside
                * smoothstep(2.0, 7.0, distance(cameraPosition, vWorld));      // and when the camera comes close
        vec3 col = uSky * 1.2 + uGround * 0.5 + (vec3(0.55, 0.5, 0.48) + uSunColor * 0.12 + uGlow * 0.2) * light * (0.4 + 0.6 * vUv.y); // white, warm on top
        gl_FragColor = vec4(haze(col, vWorld), a);
      }`,
    transparent: true, depthWrite: false,
  }));
  clouds.frustumCulled = false;
  clouds.renderOrder = 4;

  // ---- the farms: how near each part of the map is to a village, for the terrain's fields and orchards ----
  const F = 512, farm = new Uint8Array(F * F);
  for (const [x, z, k] of PLACES.settlements) {
    const r = [0.35, 0.6, 1.2, 2.5][k], rx = r / SIZE_X * (F - 1), rz = r / SIZE_Z * (F - 1), cx = (x / SIZE_X + 0.5) * (F - 1), cz = (z / SIZE_Z + 0.5) * (F - 1);
    for (let j = Math.max(0, Math.floor(cz - rz)); j <= Math.min(F - 1, Math.ceil(cz + rz)); j++) {
      for (let i = Math.max(0, Math.floor(cx - rx)); i <= Math.min(F - 1, Math.ceil(cx + rx)); i++) {
        const v = 1 - ((i - cx) / rx) ** 2 - ((j - cz) / rz) ** 2;
        if (v > 0) farm[j * F + i] = Math.max(farm[j * F + i], Math.round(v * 255));
      }
    }
  }
  const farmTexture = new THREE.DataTexture(farm, F, F, THREE.RedFormat, THREE.UnsignedByteType);
  farmTexture.magFilter = farmTexture.minFilter = THREE.LinearFilter;
  farmTexture.needsUpdate = true;
  terrain.uniforms.uFarms.value = farmTexture;

  scene.add(lights, houses, smoke, fireLights, labels, clouds);
  console.assert(matrices.length > 1000 && fires.length > 3 && labels.children.length > 8, 'zagros places: expected villages, fires and names');

  return {
    // t: seconds; night, fire, smoke, names, quote (the proverb showing): 0–1, from the sunrise
    update(t, { night: n, fire, smoke: sm, names, quote }) {
      view.uQuoteOn.value = quote;
      shared.uTime.value = reduce ? 0 : t;
      night.value = n;
      fireAmount.value = fire;
      smokeAmount.value = sm;
      namesShown.value = names;
      lights.visible = n > 0.002;
      fireLights.visible = fire > 0.002;
      smoke.visible = sm > 0.002;
      labels.visible = names > 0.002;
    },
    // width, height: the drawing buffer's, in pixels; fov: the camera's, degrees; title, quote: the boxes of the
    // page's title, proverb and route list in -1..1 (x0, y0, x1, y1), which the names keep clear of
    resize({ width, height, fov, title, quote, route, narrow }) {
      view.uScale.value = height / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
      view.uViewport.value.set(width, height);
      view.uTitle.value.copy(title);
      view.uQuote.value.copy(quote);
      view.uRoute.value.copy(route);
      labelScale.value = (narrow ? 0.8 : 1) * height / 1000 * 1.1;
    },
  };
}
