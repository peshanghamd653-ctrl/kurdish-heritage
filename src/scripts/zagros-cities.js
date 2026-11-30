/* The cities on the 3D Zagros, on their real streets (OpenStreetMap: public/terrain/cities.bin and
 * src/data/zagros-cities.json, built by tools/cities.py):
 * - every street, thin and dark by day, glowing sodium orange at night, with the main roads between the cities;
 * - flat-roofed houses of plaster and concrete along both sides of the streets, a lit window here and there at night;
 * - the built-up ground between them (drawn by the terrain);
 * - the Citadel of Hewlêr: its mound on its real outline, crowded with houses on top.
 * The streets and outlines are real; the houses are laid out by rule along them, so a city has its real shape and
 * grain, not its exact buildings. All of it is lit and hazed by the code the terrain uses (zagros-detail.js). */
import * as THREE from 'three';
import { LIGHT_GLSL } from './zagros-detail.js';
import { SIZE_X, SIZE_Z, Y_PER_M, fetchTwice } from './zagros-terrain.js';
import CITIES from '../data/zagros-cities.json';

const STEP = 250; // cities.bin: Int16 steps per world unit
// The mounds drawn, by their OSM name, and their height above the plain: Hewlêr's 25–32 m (Wikipedia; UNESCO gives
// 20–32 m). Kerkûk's citadel has no outline in OSM, so it is left out rather than guessed.
const MOUND_M = { 'Citadel of Erbil': 28 };
const PLASTER = [[0.74, 0.69, 0.62], [0.9, 0.87, 0.81]]; // plaster and concrete, cream to near white
const rand = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// scene; shared: the scene's light and the terrain's shared uniforms; terrain: from addTerrain; houseMaterial and
// night ({ value: 0–1 }, which zagros-places.js sets as the sun rises): from zagros-places.js; fine: full detail (a big
// screen and a mouse).
export async function addCities(scene, { shared, terrain, houseMaterial, night, fine }) {
  const { heightAt } = terrain;
  const res = await fetchTwice(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/terrain/cities.bin`);
  if (!res.ok) throw new Error(`cities: HTTP ${res.status}`);
  const data = new Int16Array(await res.arrayBuffer());
  const cityOf = (x, z) => CITIES.cities.find(c => Math.hypot(x - c.x, z - c.z) < c.r);

  // ---- the streets: each segment cut into pieces no longer than 0.12 units, so it follows the land ----
  const linePos = [], lineGlow = [], byCity = new Map(CITIES.cities.map(c => [c, []]));
  for (let i = 0; i < data.length;) {
    const count = data[i], kind = data[i + 1], pts = data.subarray(i + 2, i + 2 + 2 * count);
    i += 2 + 2 * count;
    for (let k = 1; k < count; k++) {
      const ax = pts[2 * k - 2] / STEP, az = pts[2 * k - 1] / STEP, bx = pts[2 * k] / STEP, bz = pts[2 * k + 1] / STEP;
      const city = cityOf((ax + bx) / 2, (az + bz) / 2);
      const glow = city ? (kind ? 0.7 : 1) : 0.18; // lit streets in the cities; the roads between them only by their traffic
      const pieces = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.12));
      for (let j = 0; j < pieces; j++) {
        for (const t of [j / pieces, (j + 1) / pieces]) {
          const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
          linePos.push(x, heightAt(x, z), z);
          lineGlow.push(glow);
        }
      }
      if (city) byCity.get(city).push([ax, az, bx, bz, kind]);
    }
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  lineGeo.setAttribute('aGlow', new THREE.Float32BufferAttribute(lineGlow, 1));
  const streets = new THREE.LineSegments(lineGeo, new THREE.ShaderMaterial({
    uniforms: { ...shared, uNight: night },
    vertexShader: /* glsl */ `
      attribute float aGlow;
      varying float vGlow;
      varying vec3 vWorld;
      void main() {
        vGlow = aGlow;
        vWorld = position;
        // drawn a little toward the camera, so the coarser mesh of the land never covers them
        gl_Position = projectionMatrix * viewMatrix * vec4(position + (cameraPosition - position) * 0.006, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${LIGHT_GLSL}
      uniform float uNight;
      varying float vGlow;
      varying vec3 vWorld;
      void main() {
        float d = distance(cameraPosition, vWorld);
        vec3 day = haze(vec3(0.2, 0.18, 0.17) * (uSky + uGround + uSunColor * 0.35), vWorld); // asphalt
        vec3 sodium = vec3(1.0, 0.6, 0.27) * vGlow * 1.3 * exp(-d * 0.012);
        float a = mix(0.6 * (1.0 - smoothstep(18.0, 50.0, d)), 1.0 - smoothstep(60.0, 110.0, d), uNight);
        gl_FragColor = vec4(mix(day, sodium, uNight), a);
      }`,
    transparent: true, depthWrite: false,
  }));
  streets.frustumCulled = false;
  streets.renderOrder = 1;

  // ---- houses along both sides of the streets, about twice life size (or a house would be under a pixel from the
  // camera), one to three storeys, one InstancedMesh per city so only the cities in view are drawn ----
  const total = [...byCity.values()].flat().reduce((sum, [ax, az, bx, bz]) => sum + Math.hypot(bx - ax, bz - az), 0);
  const MAX = fine ? 140000 : 45000, gap = Math.max(0.028, 2 * total / MAX); // world units between houses along a street
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const house = (x, z, angle, w, d, storeys, list) => {
    const ground = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => heightAt(x + u * w / 2, z + v * d / 2));
    const top = Math.max(...ground) + storeys * 0.005, bottom = Math.min(...ground) - 0.01;
    list.push(m.compose(p.set(x, (top + bottom) / 2, z), q.setFromAxisAngle(UP, angle), s.set(w, top - bottom, d)).clone());
  };
  const meshes = [];
  const box = new THREE.BoxGeometry(1, 1, 1), material = houseMaterial(shared, terrain.glsl, night, PLASTER);
  const addHouses = list => {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(box, material, list.length);
    list.forEach((mat, i) => mesh.setMatrixAt(i, mat));
    mesh.computeBoundingSphere(); // three.js r15x+: the instances' bounds, so a city out of view is skipped
    meshes.push(mesh);
  };
  for (const [city, segments] of byCity) {
    await new Promise(r => setTimeout(r)); // let the page breathe between the heavy steps (no long freeze while it loads)
    const list = [];
    for (const [ax, az, bx, bz, kind] of segments) {
      const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, angle = Math.atan2(dx, dz);
      const back = kind ? 0.017 : 0.024; // set back from the street's middle: wider for the main roads
      for (let t = gap / 2; t < len; t += gap) {
        for (const side of [-1, 1]) {
          const r = rand(ax + t * 3.1, az + side), x = ax + dx * t - dz * back * side, z = az + dz * t + dx * back * side;
          house(x, z, angle, 0.014 + 0.01 * r, 0.013 + 0.008 * rand(z, x), 1 + Math.floor(rand(x, z) * 3), list);
        }
      }
    }
    // ---- the citadel: a mound on its real outline, its sides spreading a fifth beyond its top, houses packed on it ----
    for (const { name, ring } of city.citadels.filter(c => MOUND_M[c.name])) {
      const n = ring.length - (ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1] ? 1 : 0);
      const cx = ring.slice(0, n).reduce((a, [x]) => a + x, 0) / n, cz = ring.slice(0, n).reduce((a, [, z]) => a + z, 0) / n;
      const plain = heightAt(cx, cz), top = plain + MOUND_M[name] * Y_PER_M;
      const pos = [];
      for (let k = 0; k < n; k++) { // the slope: a band of quads from the spread foot up to the top's edge
        const [x0, z0] = ring[k], [x1, z1] = ring[(k + 1) % n], foot = (x, z) => [cx + (x - cx) * 1.2, cz + (z - cz) * 1.2];
        const [f0x, f0z] = foot(x0, z0), [f1x, f1z] = foot(x1, z1);
        pos.push(f0x, heightAt(f0x, f0z) - 0.01, f0z, x0, top, z0, f1x, heightAt(f1x, f1z) - 0.01, f1z,
                 f1x, heightAt(f1x, f1z) - 0.01, f1z, x0, top, z0, x1, top, z1);
      }
      const shape = THREE.ShapeUtils.triangulateShape(ring.slice(0, n).map(([x, z]) => new THREE.Vector2(x, z)), []);
      for (const tri of shape) for (const k of tri) pos.push(ring[k][0], top, ring[k][1]);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      const mound = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        uniforms: shared, side: THREE.DoubleSide,
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          varying vec3 vNormal;
          void main() { vWorld = position; vNormal = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          ${LIGHT_GLSL}
          varying vec3 vWorld;
          varying vec3 vNormal;
          void main() {
            vec3 n = normalize(vNormal);
            if (dot(n, cameraPosition - vWorld) < 0.0) n = -n; // the triangles wind either way round
            gl_FragColor = vec4(haze(light(vec3(0.62, 0.52, 0.4), n) + rim(n, vWorld), vWorld), 1.0); // baked brick and earth
          }`,
      }));
      meshes.push(mound);
      // houses packed on top, in the close grid of the old quarters, kept inside the outline
      const inside = (x, z) => { let c = false; for (let a = 0, b = n - 1; a < n; b = a++) { const [xa, za] = ring[a], [xb, zb] = ring[b]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) c = !c; } return c; };
      const xs = ring.map(([x]) => x), zs = ring.map(([, z]) => z);
      for (let x = Math.min(...xs); x < Math.max(...xs); x += 0.014) {
        for (let z = Math.min(...zs); z < Math.max(...zs); z += 0.014) {
          if (!inside(x, z)) continue;
          const w = 0.011 + 0.003 * rand(x, z), d = 0.011 + 0.003 * rand(z, x), h = (1 + Math.floor(rand(x + 2, z) * 2)) * 0.005;
          list.push(m.compose(p.set(x, top + h / 2, z), q.identity(), s.set(w, h, d)).clone());
        }
      }
    }
    addHouses(list);
  }

  await new Promise(r => setTimeout(r));
  // ---- the built-up ground: how close each part of the map is to a city street, for the terrain ----
  const U = 1024, urban = new Float32Array(U * U);
  for (const [ax, az, bx, bz] of [...byCity.values()].flat()) {
    const pieces = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.05);
    for (let j = 0; j <= pieces; j++) {
      const x = ax + (bx - ax) * j / pieces, z = az + (bz - az) * j / pieces;
      const i = Math.round((x / SIZE_X + 0.5) * (U - 1)), k = Math.round((z / SIZE_Z + 0.5) * (U - 1));
      urban[k * U + i] += 1;
    }
  }
  const bytes = new Uint8Array(U * U);
  for (let k = 1; k < U - 1; k++) { // a cell is built up where there are streets in and around it
    for (let i = 1; i < U - 1; i++) {
      let sum = 0;
      for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) sum += urban[(k + dk) * U + i + di];
      bytes[k * U + i] = Math.round(255 * Math.min(1, sum / 14));
    }
  }
  const urbanTexture = new THREE.DataTexture(bytes, U, U, THREE.RedFormat, THREE.UnsignedByteType);
  urbanTexture.magFilter = urbanTexture.minFilter = THREE.LinearFilter;
  urbanTexture.needsUpdate = true;
  terrain.uniforms.uUrban.value = urbanTexture;

  scene.add(streets, ...meshes);
  const houses = meshes.reduce((sum, mesh) => sum + (mesh.count ?? 0), 0);
  console.assert(linePos.length > 300000 && houses > 10000, `cities: expected the streets and houses (${linePos.length / 3} points, ${houses} houses)`);
}
