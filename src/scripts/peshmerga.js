/* Peshmerga marching up the ridge to the summit in the 3D hero, the leader carrying the Kurdish flag.
 * Built from simple shapes at heroic scale (about 1.5 world units, roughly 2.7 km: far larger than life, so they
 * read from the camera). They walk the real ridge line; their steps follow the scroll; the flag ripples in the wind. */
import * as THREE from 'three';

const HEIGHT = 1.5;   // figure height in world units
const COUNT = 5;      // marchers
const GAP = 1.0;      // spacing along the route
const STRIDE = 0.5;   // world units per full step cycle
const UP = new THREE.Vector3(0, 1, 0);

// The flag as a texture: red, white, green and the 21-ray sun (same proportions as the page's flags).
function flagTexture() {
  const c = Object.assign(document.createElement('canvas'), { width: 300, height: 200 });
  const g = c.getContext('2d');
  [['#ED2024', 0], ['#ffffff', 67], ['#278E43', 133]].forEach(([col, y]) => { g.fillStyle = col; g.fillRect(0, y, 300, 67); });
  g.fillStyle = '#FEBD11';
  g.translate(150, 100);
  for (let i = 0; i < 21; i++) {
    g.save(); g.rotate(i * 2 * Math.PI / 21);
    g.beginPath(); g.moveTo(-2.45, -17); g.lineTo(2.45, -17); g.lineTo(0, -32.6); g.fill();
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, 17.7, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// One marcher, 2 units tall before scaling: feet at the origin, facing +z.
// Jamana head wrap with its fringe tail, jacket, wide sash, baggy şal trousers, a rifle slung across the back.
function marcher(mats, bearer) {
  const root = new THREE.Group();
  const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const limb = (r1, r2, len) => new THREE.CylinderGeometry(r1, r2, len, 8).translate(0, -len / 2, 0); // hangs from its joint
  const legs = [-1, 1].map(s => {
    const hip = new THREE.Group();
    hip.position.set(s * 0.12, 0.98, 0);
    root.add(hip);
    add(limb(0.15, 0.08, 0.62), mats.cloth, 0, 0, 0, hip);
    add(limb(0.075, 0.06, 0.34), mats.cloth, 0, -0.6, 0, hip);
    add(new THREE.BoxGeometry(0.11, 0.07, 0.24), mats.dark, 0, -0.95, 0.05, hip);
    return hip;
  });
  const body = new THREE.Group();
  root.add(body);
  add(new THREE.CylinderGeometry(0.27, 0.25, 0.17, 12), mats.sash, 0, 1.02, 0, body);
  add(new THREE.CylinderGeometry(0.23, 0.25, 0.56, 10), mats.cloth, 0, 1.38, 0, body);
  add(new THREE.SphereGeometry(0.12, 12, 10), mats.skin, 0, 1.78, 0.02, body);
  add(new THREE.CylinderGeometry(0.15, 0.14, 0.13, 12), mats.wrap, 0, 1.86, 0, body);
  const tail = add(new THREE.BoxGeometry(0.07, 0.3, 0.02), mats.wrap, 0.05, 1.74, -0.15, body);
  tail.rotation.x = 0.35;
  const arms = [-1, 1].map(s => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.3, 1.6, 0);
    body.add(shoulder);
    add(limb(0.065, 0.05, 0.62), mats.cloth, 0, 0, 0, shoulder);
    return shoulder;
  });
  add(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 6), mats.dark, 0.05, 1.33, -0.21, body).rotation.z = 0.7;
  let cloth = null;
  if (bearer) {
    arms.forEach(a => { a.rotation.x = -2.5; }); // both hands up on the pole
    add(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 6), mats.pole, 0, 2.4, 0.38, body);
    cloth = add(new THREE.PlaneGeometry(1.8, 1.2, 24, 12).translate(0.9, -0.6, 0), mats.flag, 0, 4.08, 0.38, body);
    cloth.rotation.y = Math.PI / 2; // streams out behind the bearer
    cloth.userData.rest = cloth.geometry.attributes.position.array.slice();
  }
  root.scale.setScalar(HEIGHT / 2);
  return { root, legs, arms, body, tail, cloth };
}

// The route: from the summit, follow the ridge down (always the highest ground near the heading), then reverse it
// so the column climbs to the top.
function ridgeRoute(heightAt, summit, heading, steps = 14, step = 0.45) {
  const pts = [summit.clone()];
  let p = summit.clone(), dir = heading.clone().normalize();
  for (let k = 0; k < steps; k++) {
    let best = null;
    for (let a = -0.9; a <= 0.91; a += 0.15) {
      const d = dir.clone().applyAxisAngle(UP, a);
      const q = p.clone().addScaledVector(d, step);
      q.y = heightAt(q.x, q.z);
      const score = q.y - Math.abs(a) * 0.3; // stay on the ridge, keep roughly to the heading
      if (!best || score > best.score) best = { q, d, score };
    }
    p = best.q; dir = best.d;
    pts.push(p);
  }
  return new THREE.CatmullRomCurve3(pts.reverse());
}

export function addMarch(scene, { heightAt, summit, heading }) {
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });
  const mats = {
    cloth: std('#545038'), sash: std('#3b2a20'), wrap: std('#d9d1bd'), skin: std('#7a4e33'), dark: std('#1a1714'),
    pole: std('#c8b88f', { roughness: 0.5 }), flag: std('#ffffff', { map: flagTexture(), side: THREE.DoubleSide, roughness: 0.75 }),
  };
  const column = Array.from({ length: COUNT }, (_, i) => marcher(mats, i === 0));
  column.forEach(m => scene.add(m.root));
  const route = ridgeRoute(heightAt, summit, heading);
  const length = route.getLength();
  const at = new THREE.Vector3(), tangent = new THREE.Vector3();
  console.assert(route.points.at(-1).equals(summit), 'the march must end on the summit');

  return {
    length,
    // p: hero scroll progress (0–1); t: seconds, for the wind
    update(p, t) {
      const march = Math.min(1, Math.max(0, (p - 0.83) / 0.15)); // once the camera has settled, clear of the title: 83–98%
      column.forEach((m, i) => {
        const s = march * length - i * GAP;
        m.root.visible = s > 0;
        if (!m.root.visible) return;
        route.getPointAt(s / length, at);
        route.getTangentAt(s / length, tangent);
        m.root.position.set(at.x, heightAt(at.x, at.z), at.z);
        m.root.rotation.y = Math.atan2(tangent.x, tangent.z);
        const swing = Math.sin(s / STRIDE * Math.PI * 2) * (march < 1 ? 1 : 0); // they stand still once at the top
        m.legs[0].rotation.x = swing * 0.6;
        m.legs[1].rotation.x = -swing * 0.6;
        if (!m.cloth) { m.arms[0].rotation.x = -swing * 0.45; m.arms[1].rotation.x = swing * 0.45; }
        m.body.position.y = Math.abs(swing) * 0.04;
        m.body.rotation.x = 0.12; // leaning into the climb
        m.tail.rotation.x = 0.35 + Math.sin(t * 9 + i) * 0.25;
        if (m.cloth) {
          const pos = m.cloth.geometry.attributes.position, rest = m.cloth.userData.rest;
          for (let k = 0; k < pos.count; k++) {
            const x = rest[k * 3], y = rest[k * 3 + 1];
            pos.setZ(k, (Math.sin(x * 3.4 - t * 7) * 0.16 + Math.sin(y * 2.5 + t * 4) * 0.05) * (x / 1.8));
          }
          pos.needsUpdate = true;
          m.cloth.geometry.computeVertexNormals();
        }
      });
      return march > 0; // the wind keeps moving while anyone is in view
    },
  };
}
