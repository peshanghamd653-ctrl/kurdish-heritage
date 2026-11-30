/* The 3D Zagros terrain: real elevation of southern Kurdistan, from Zakho and Duhok to Hewlêr, Kerkûk, Silêmanî,
 * Helebce, Mehabad and Helgurd, drawn at the full resolution of the data (public/terrain/zagros.webp, cells about
 * 170 × 125 m, built by tools/heightmap.py from AWS Terrain
 * Tiles, SRTM-based). The shape is never invented: light, ridge shadows and how much sky each valley sees are worked
 * out from the heights themselves, and the lakes and rivers come from the same data. What lies on the surface (bedded
 * limestone, scree, oak woods, fields, snow) is placed by real height, slope, aspect and hollows. Lit and hazed by the
 * code every surface in the scene shares (zagros-detail.js). */
import * as THREE from 'three';
import { LIGHT_GLSL } from './zagros-detail.js';

const HEIGHTMAP = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/terrain/zagros.webp`; // R, G: metres (high, low byte); B: water 0–255; row 0 = north
// The area (as in tools/heightmap.py and tools/places.py): lon 41.95–46.4 E, lat 35.0–37.45 N, in Web Mercator, so
// places keep their real shape. 1 unit ≈ 1.8 km; x from west to east, z from north to south, 0 in the middle.
const LON0 = 41.95, LON1 = 46.4, LAT0 = 35.0, LAT1 = 37.45;
const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
export const SIZE_X = (LON1 - LON0) * 50, SIZE_Z = SIZE_X * (merc(LAT1) - merc(LAT0)) / ((LON1 - LON0) * Math.PI / 180);
export const toWorld = (lon, lat) => [(lon - LON0) / (LON1 - LON0) * SIZE_X - SIZE_X / 2, (merc(LAT1) - merc(lat)) / (merc(LAT1) - merc(LAT0)) * SIZE_Z - SIZE_Z / 2];
const SUMMIT = [44.92, 36.77]; // Cheekha Dar / Helgurd, where the flag stands: the highest point near here
export const Y_PER_M = 0.0026;   // world units per metre: about 4.7× the real relief, so the folds read
const CONTOUR_M = 100;    // a gold contour line every 100 m
const f = x => x.toFixed(6);

// fetch(), tried once more past the cache if the network drops it (a dropped download should not cost the 3D hero)
export const fetchTwice = url => fetch(url).catch(() => fetch(url, { cache: 'reload' }));

async function loadData() {
  const res = await fetchTwice(HEIGHTMAP);
  if (!res.ok) throw new Error(`heightmap: HTTP ${res.status}`);
  const bitmap = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const n = bitmap.width;
  const ctx = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0);
  const px = ctx.getImageData(0, 0, n, n).data;
  const metres = new Float32Array(n * n), water = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) { metres[i] = px[4 * i] * 256 + px[4 * i + 1]; water[i] = px[4 * i + 2]; }
  return { n, metres, water };
}

// Shared by every pass: the map's cells, and the height (world units) anywhere on it, as the texture filters it.
const common = n => /* glsl */ `
  uniform sampler2D uHeight;   // metres / the highest point, 0–1
  uniform float uMaxY;         // the highest point, in world units
  const float N = ${f(n)}, CELL = ${f(SIZE_X / (n - 1))};    // CELL: a cell's width; CELLS: its width and depth
  const vec2 SIZE = vec2(${f(SIZE_X)}, ${f(SIZE_Z)}), HALF = SIZE * 0.5, CELLS = SIZE / (N - 1.0);
  vec2 cell(vec2 u, float m) { return (u * (m - 1.0) + 0.5) / m; } // 0–1 across the map to the centre of its cell
  float height(vec2 xz) { return texture2D(uHeight, cell((xz + HALF) / SIZE, N)).r * uMaxY; }`;

const passVertex = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// each pass writes one value per point of a uSize × uSize grid over the map
const passPoint = /* glsl */ `
  uniform float uSize;
  vec3 point() {
    vec2 xz = (gl_FragCoord.xy - 0.5) / (uSize - 1.0) * SIZE - HALF;
    return vec3(xz.x, height(xz), xz.y);
  }`;

// Ridge shadows: march from each point toward the sun, out to about 35 km; any ridge above the ray shades it, softly
// at a distance. Run again only when the sun moves.
const shadowFragment = n => /* glsl */ `
  ${common(n)}
  ${passPoint}
  uniform vec3 uSunDir;
  void main() {
    vec3 p0 = point() + vec3(0.0, 0.005, 0.0);
    float lit = 0.0;
    if (uSunDir.y > 0.0) {
      lit = 1.0;
      float t = CELL;
      for (int i = 0; i < 56; i++) {
        vec3 p = p0 + uSunDir * t;
        if (p.y > uMaxY || abs(p.x) > HALF.x || abs(p.z) > HALF.y) break;
        lit = min(lit, clamp(6.0 * (p.y - height(p.xz)) / t + 0.5, 0.0, 1.0));
        t *= 1.1;
      }
    }
    gl_FragColor = vec4(lit, 0.0, 0.0, 1.0);
  }`;

// How much of the sky each point sees over the land around it (12 directions, out to about 20 km): deep valleys
// and gorges get less of the sky's light. Worked out once.
const skyFragment = n => /* glsl */ `
  ${common(n)}
  ${passPoint}
  void main() {
    vec3 p0 = point();
    float sky = 0.0;
    for (int d = 0; d < 12; d++) {
      float a = (float(d) + 0.5) * 0.5235988;
      vec2 dir = vec2(cos(a), sin(a));
      float slope = 0.0, t = CELL;
      for (int i = 0; i < 18; i++) {
        slope = max(slope, (height(p0.xz + dir * t) - p0.y) / t);
        t *= 1.3;
      }
      sky += 1.0 - slope / sqrt(1.0 + slope * slope); // 1 − the sine of the horizon's angle
    }
    gl_FragColor = vec4(sky / 12.0, 0.0, 0.0, 1.0);
  }`;

const terrainVertex = n => /* glsl */ `
  ${common(n)}
  varying vec3 vWorld;
  varying vec2 vU;             // 0–1 across the map; north at vU.y = 0
  void main() {
    vU = (position.xz + HALF) / SIZE;
    vWorld = vec3(position.x, texture2D(uHeight, cell(vU, N)).r * uMaxY, position.z);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }`;

const terrainFragment = n => /* glsl */ `
  ${LIGHT_GLSL}
  ${common(n)}
  uniform sampler2D uShadow;   // ridge shadows (shadowFragment)
  uniform sampler2D uSkyView;  // sky seen (skyFragment)
  uniform sampler2D uWater;    // lakes and rivers, 0–1, softened: water above 0.45
  uniform float uPassSize;
  uniform float uMaxMetres;
  uniform float uContour;
  uniform sampler2D uFarms;   // how close the villages are, 0–1 (zagros-places.js)
  uniform sampler2D uUrban;   // how built-up each part of the cities is, 0–1 (zagros-cities.js)
  varying vec3 vWorld;
  varying vec2 vU;

  // valley plum, rose slopes, warm rock up high: the site's palette, by altitude
  vec3 ramp(float t) {
    vec3 c = mix(vec3(0.10, 0.08, 0.10), vec3(0.34, 0.22, 0.22), smoothstep(0.0, 0.3, t));
    c = mix(c, vec3(0.55, 0.42, 0.36), smoothstep(0.3, 0.65, t));
    return mix(c, vec3(0.62, 0.55, 0.5), smoothstep(0.8, 0.97, t));
  }
  float hash(vec2 p) { // no sin(): cheap on every GPU
    vec3 p3 = fract(p.xyx * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  // value noise and its slope (x: value; y, z: slope), the slope for bumps finer than the data
  vec3 noised(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
    float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0)), k = a - b - c + d;
    return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, du * vec2(b - a + k * u.y, c - a + k * u.x));
  }
  float vnoise(vec2 p) { return noised(p).x; }

  void main() {
    vec2 uv = cell(vU, N);
    float e = 1.0 / N;
    float hC = texture2D(uHeight, uv).r, hW = texture2D(uHeight, uv - vec2(e, 0.0)).r, hE = texture2D(uHeight, uv + vec2(e, 0.0)).r;
    float hN = texture2D(uHeight, uv - vec2(0.0, e)).r, hS = texture2D(uHeight, uv + vec2(0.0, e)).r;
    // the real surface at the data's full resolution, however coarse the mesh
    vec3 n = normalize(vec3((hW - hE) * uMaxY / CELLS.x, 2.0, (hN - hS) * uMaxY / CELLS.y));
    float t = hC, metres = hC * uMaxMetres;
    float hollow = (hW + hE + hN + hS - 4.0 * hC) * uMaxMetres; // metres: > 0 in hollows and gullies, < 0 on crests
    vec2 xz = vWorld.xz;
    float dist = distance(vWorld, cameraPosition), near = 1.0 - smoothstep(6.0, 34.0, dist);
    float steep = 1.0 - smoothstep(0.5, 0.8, n.y);

    // relief finer than the data (about 100–200 m), only up close: broken rock on the faces, softer on the flats
    float streaks = 0.5;
    vec2 sx = mat2(0.6, 0.8, -0.8, 0.6) * xz; // turned off the noise's grid, so the streaks never line up
    if (near > 0.0) {
      n = normalize(n - vec3(noised(xz * 9.0).yz * 0.22 + noised(xz * 27.0).yz * 0.08, 0.0).xzy * (0.4 + steep) * near);
      streaks = vnoise(sx * 34.0) * 0.6 + vnoise(sx * 11.0) * 0.4;
    }

    vec3 base = ramp(t);
    // limestone on the steep faces, in beds about 60 m thick, arched by folds whose axes run north-west to
    // south-east as the Zagros folds do, and streaked downhill by rain (on a steep face the map's noise runs down it)
    float fold = sin(dot(xz, vec2(0.707, -0.707)) * 0.9 + vnoise(xz * 0.3) * 2.0) * 500.0;
    float beds = sin((metres + fold + 60.0 * vnoise(xz * 1.5)) * 0.105);
    vec3 rock = vec3(0.57, 0.48, 0.43) * (0.8 + 0.2 * smoothstep(-0.6, 0.6, beds)) * mix(1.0, 0.65 + 0.6 * streaks, near);
    base = mix(base, rock, steep * (1.0 - smoothstep(0.85, 0.97, t)) * 0.75);
    // scree fans: pale broken stone gathered in the hollows under the cliffs
    float scree = smoothstep(0.55, 0.68, n.y) * (1.0 - smoothstep(0.82, 0.92, n.y)) * smoothstep(3.0, 18.0, hollow) * smoothstep(900.0, 1500.0, metres);
    if (scree > 0.0) base = mix(base, vec3(0.6, 0.55, 0.5) * (0.8 + 0.4 * vnoise(xz * 70.0)), scree * 0.55);
    // dry khaki steppe on the low flats, and farmland on the level valley floors: a patchwork of plots about
    // 300 m across, ripe wheat, stubble and green, faded out before the plots shrink below a pixel
    float low = 1.0 - smoothstep(0.1, 0.28, t);
    base = mix(base, vec3(0.34, 0.29, 0.21), low * smoothstep(0.9, 0.98, n.y) * 0.35);
    vec2 q = mat2(0.8, -0.6, 0.6, 0.8) * xz * 6.0;
    vec2 plot = floor(vec2(q.x, q.y + floor(q.x) * 0.37));
    vec3 field = mix(vec3(0.45, 0.37, 0.2), vec3(0.22, 0.29, 0.13), step(0.62, hash(plot))) * (0.75 + 0.35 * hash(plot + 7.3));
    base = mix(base, field, low * smoothstep(0.975, 0.995, n.y) * (1.0 - smoothstep(10.0, 26.0, dist)) * 0.55);
    // farms around the real villages: fields on their gentler ground, orchards in rows on the slopes above
    float farm = texture2D(uFarms, vU).r * (1.0 - smoothstep(10.0, 26.0, dist));
    base = mix(base, field, farm * smoothstep(0.82, 0.93, n.y) * 0.5);
    float orchard = farm * smoothstep(0.55, 0.7, n.y) * (1.0 - smoothstep(0.82, 0.93, n.y)) * (1.0 - smoothstep(6.0, 18.0, dist));
    if (orchard > 0.0) base = mix(base, vec3(0.12, 0.17, 0.08), orchard * step(0.6, vnoise(mat2(0.8, 0.6, -0.6, 0.8) * xz * 90.0)) * 0.6);
    // the cities: dusty concrete and plaster between their streets, the farms and woods cleared away
    float urban = texture2D(uUrban, vU).r;
    base = mix(base, vec3(0.74, 0.69, 0.62) * (0.8 + 0.35 * vnoise(xz * 45.0)), urban * 0.85); // pale, as concrete and plaster look from the air
    // oak woodland (Quercus brantii, the tree of the Zagros) in the mid-mountain belt, about 850–2350 m, on gentler
    // slopes, in clumps; up close it breaks into single crowns, each lit on its sunward side
    float belt = smoothstep(850.0, 1150.0, metres) * (1.0 - smoothstep(2000.0, 2350.0, metres));
    float clump = smoothstep(0.38, 0.58, vnoise(xz * 0.55) * 0.7 + vnoise(xz * 2.1) * 0.3);
    float wood = belt * smoothstep(0.42, 0.62, n.y) * clump * (1.0 - urban); // gentle for real: the relief is drawn 4.7× steeper
    if (wood > 0.0) {
      vec3 crown = noised(xz * 34.0);
      base = mix(base, vec3(0.13, 0.19, 0.09) * (0.7 + 0.6 * mix(0.5, smoothstep(0.35, 0.8, crown.x), 1.0 - smoothstep(10.0, 40.0, dist))), wood * 0.9);
      n = normalize(n - vec3(crown.yz, 0.0).xzy * 0.04 * wood * (1.0 - smoothstep(4.0, 18.0, dist)));
    }
    // snow on the high ground: lower on north-facing slopes (north is −z) and in hollows, gone from crests and from
    // the steepest cliffs (a face drawn at 80° is about 50° for real)
    float line = 2750.0 + 200.0 * n.z - 10.0 * hollow + 150.0 * (vnoise(xz * 4.0) - 0.5);
    float snow = smoothstep(line, line + 450.0, metres) * smoothstep(0.12, 0.3, n.y);
    base = mix(base, vec3(0.95, 0.93, 0.9), snow);
    // fine grain, faded with distance so it never shimmers
    if (dist < 55.0) base *= 1.0 + (vnoise(xz * 7.0) * 0.6 + vnoise(xz * 23.0) * 0.4 - 0.5) * 0.24 * (1.0 - smoothstep(14.0, 55.0, dist));

    vec2 pass = cell(vU, uPassSize);
    float lit = texture2D(uShadow, pass).r, sky = texture2D(uSkyView, pass).r;
    vec3 col = lightShadowed(base, n, lit, mix(0.35, 1.0, sky)) + rim(n, vWorld) * lit;

    // lakes and rivers mirror the dawn sky, with a glint of the sun on their ripples
    float wv = texture2D(uWater, uv).r, fw = fwidth(wv);
    float water = smoothstep(0.45 - fw, 0.45 + fw, wv);
    vec3 v = normalize(cameraPosition - vWorld);
    if (water > 0.0) {
      vec3 wn = normalize(vec3((noised(xz * 60.0).yz) * 0.012, 1.0).xzy);
      vec3 r = reflect(-v, wn);
      float fresnel = 0.03 + 0.97 * pow(1.0 - max(dot(wn, v), 0.0), 5.0);
      vec3 mirror = mix(uFog * 1.3, uGlow, pow(max(dot(r, uSunDir), 0.0), 4.0));
      vec3 glint = uSunColor * pow(max(dot(r, uSunDir), 0.0), 400.0) * 6.0 * lit;
      col = mix(col, mix(vec3(0.02, 0.05, 0.06) * (uSky + uGround), mirror, fresnel) + glint, water);
    }

    // contour lines, one pixel wide at any distance; faded where they would crowd together
    float h = metres / ${f(CONTOUR_M)};
    float w = max(fwidth(h), 1e-4); // lakes are flat: fwidth is 0 there
    float line100 = 1.0 - min(abs(fract(h - 0.5) - 0.5) / w, 1.0);
    col += vec3(1.0, 0.72, 0.32) * line100 * uContour * clamp(1.0 - w * 1.5, 0.0, 1.0) * (1.0 - water);

    // mist lying in the low valleys, thicker with distance, lit like the haze
    float mist = (1.0 - smoothstep(0.7, 1.6, vWorld.y)) * (1.0 - exp(-dist * 0.03)) * 0.4;
    col = mix(col, mix(uFog, uGlow, pow(max(dot(-v, uSunDir), 0.0), 6.0)) * 1.1, mist);

    gl_FragColor = vec4(haze(col, vWorld), 1.0); // haze, glowing warmer where you look toward the sun
  }`;

// renderer: for the passes; uniforms: the light shared by the scene; fine: full detail (a big screen and a mouse).
// Returns the summit (where the flag stands) and shade(), which redoes the ridge shadows after the sun has moved.
export async function addTerrain(scene, renderer, uniforms, { fine }) {
  const { n, metres, water } = await loadData();
  await new Promise(r => setTimeout(r)); // let the page breathe between the heavy steps (no long freeze while it loads)
  let maxMetres = 0, peak = 0;
  for (let k = 0; k < metres.length; k++) maxMetres = Math.max(maxMetres, metres[k]);
  const [sx, sz] = toWorld(...SUMMIT), si = Math.round((sx / SIZE_X + 0.5) * (n - 1)), sj = Math.round((sz / SIZE_Z + 0.5) * (n - 1));
  for (let j = sj - 60; j <= sj + 60; j++) for (let i = si - 60; i <= si + 60; i++) if (metres[j * n + i] > metres[peak]) peak = j * n + i;
  console.assert(metres[peak] > 3500 && metres[peak] < 3700, `heightmap: Cheekha Dar should be 3500–3700 m, not ${metres[peak]} m`);

  const texture = (data, type) => {
    const t = new THREE.DataTexture(data, n, n, THREE.RedFormat, type);
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  // the heights, filtered smoothly: full floats where the GPU can filter them, half floats (about 2 m steps) elsewhere
  const floats = renderer.extensions.has('OES_texture_float_linear');
  const heights = floats ? new Float32Array(n * n) : new Uint16Array(n * n);
  for (let k = 0; k < n * n; k++) heights[k] = floats ? metres[k] / maxMetres : THREE.DataUtils.toHalfFloat(metres[k] / maxMetres);
  const heightUniforms = { uHeight: { value: texture(heights, floats ? THREE.FloatType : THREE.HalfFloatType) }, uMaxY: { value: maxMetres * Y_PER_M } };

  // the passes: one value per point of a grid over the map, drawn into a texture (at most 1024², or the ridge
  // shadows, redrawn while the sun rises, cost too much)
  const PASS = Math.min(fine ? 1024 : 512, n);
  const target = () => new THREE.WebGLRenderTarget(PASS, PASS, {
    format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: false,
    magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const passScene = new THREE.Scene().add(quad), passCamera = new THREE.Camera();
  const run = (fragmentShader, extra, into) => {
    quad.material = new THREE.ShaderMaterial({ uniforms: { ...heightUniforms, uSize: { value: PASS }, ...extra }, vertexShader: passVertex, fragmentShader });
    const draw = () => { renderer.setRenderTarget(into); renderer.render(passScene, passCamera); renderer.setRenderTarget(null); };
    draw();
    return draw;
  };
  const shadow = target(), skyView = target();
  run(skyFragment(n), {}, skyView);
  quad.material.dispose();
  const drawShadow = run(shadowFragment(n), { uSunDir: uniforms.uSunDir }, shadow);

  // The mesh: as many vertices as a grid of SEG cells, gathered around the summit (up to 2.5× as dense, about one
  // per data cell there), where the camera comes close to the land at the end, and sparser far away. The light's
  // detail comes from the full-resolution heights wherever the vertices are. A full million vertices halves the
  // frame rate on a laptop's built-in graphics.
  const SEG = fine ? 640 : 448, SEG_Z = Math.round(SEG * SIZE_Z / SIZE_X);
  const pu = peak % n / (n - 1), pv = Math.floor(peak / n) / (n - 1); // the summit, 0–1 across the map
  const gather = (centre, seg) => { // seg + 1 positions from 0 to 1, closest together at centre
    const steps = 4096, cdf = new Float64Array(steps + 1), out = new Float64Array(seg + 1);
    for (let i = 1; i <= steps; i++) cdf[i] = cdf[i - 1] + 1 + 1.5 * Math.exp(-((((i - 0.5) / steps - centre) / 0.15) ** 2));
    for (let k = 0, i = 0; k <= seg; k++) {
      const target = k / seg * cdf[steps];
      while (i < steps - 1 && cdf[i + 1] < target) i++;
      out[k] = (i + Math.min(1, (target - cdf[i]) / (cdf[i + 1] - cdf[i]))) / steps;
    }
    return out;
  };
  const xs = gather(pu, SEG), zs = gather(pv, SEG_Z);
  const geometry = new THREE.PlaneGeometry(SIZE_X, SIZE_Z, SEG, SEG_Z).rotateX(-Math.PI / 2); // vertex k = row j (north first), column i
  const pos = geometry.attributes.position;
  for (let j = 0, k = 0; j <= SEG_Z; j++) for (let i = 0; i <= SEG; i++, k++) pos.setXYZ(k, xs[i] * SIZE_X - SIZE_X / 2, 0, zs[j] * SIZE_Z - SIZE_Z / 2);
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: {
      ...uniforms, ...heightUniforms, uShadow: { value: shadow.texture }, uSkyView: { value: skyView.texture },
      uWater: { value: texture(water, THREE.UnsignedByteType) }, uPassSize: { value: PASS }, uMaxMetres: { value: maxMetres }, uFarms: { value: null }, uUrban: { value: null },
    },
    vertexShader: terrainVertex(n), fragmentShader: terrainFragment(n),
  }));
  mesh.frustumCulled = false; // the heights are added on the GPU, so the flat plane's bounds would be wrong
  scene.add(mesh);

  // The summit (Helgurd / Cheekha Dar) as the mesh draws it, so the flag stands on the ground: the highest mesh
  // vertex near the highest data cell, read the way the texture filters it.
  const at = (u, v) => {
    const x = u * (n - 1), y = v * (n - 1), i = Math.min(Math.floor(x), n - 2), j = Math.min(Math.floor(y), n - 2), a = x - i, b = y - j, k = j * n + i;
    return (metres[k] * (1 - a) + metres[k + 1] * a) * (1 - b) + (metres[k + n] * (1 - a) + metres[k + n + 1] * a) * b;
  };
  const nearPeak = (positions, c) => [...positions.keys()].filter(i => Math.abs(positions[i] - c) < 3 / (n - 1));
  const summit = new THREE.Vector3();
  let top = -1;
  for (const j of nearPeak(zs, pv)) {
    for (const i of nearPeak(xs, pu)) {
      const h = at(xs[i], zs[j]);
      if (h > top) { top = h; summit.set(xs[i] * SIZE_X - SIZE_X / 2, h * Y_PER_M, zs[j] * SIZE_Z - SIZE_Z / 2); }
    }
  }
  console.assert(top > 0, 'terrain: no mesh vertex near the summit');

  const sunWas = new THREE.Vector3();
  return {
    summit,
    uniforms: mesh.material.uniforms,
    // for things placed on the land (zagros-places.js): its height anywhere, as drawn, and its shaders' shared parts
    heightAt: (x, z) => at(Math.min(1, Math.max(0, x / SIZE_X + 0.5)), Math.min(1, Math.max(0, z / SIZE_Z + 0.5))) * Y_PER_M,
    glsl: common(n),
    shared: { ...heightUniforms, uShadow: { value: shadow.texture }, uPassSize: { value: PASS } },
    shade() {
      if (sunWas.equals(uniforms.uSunDir.value)) return;
      sunWas.copy(uniforms.uSunDir.value);
      drawShadow();
    },
  };
}
