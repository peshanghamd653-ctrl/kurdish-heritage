/* The Kurdish sun, in the 3D scene: the same 21-ray sun as the rest of the page, rising from behind the real ridges.
 * It sits infinitely far away in the direction the light comes from (uSunDir), so the terrain is lit from exactly where
 * the sun is seen, the ridges hide it until it clears them, and the haze glows around it. Its rays still fill one by
 * one as you scroll (uLit), the hero's progress dial. */
import * as THREE from 'three';

const DIST = 240;        // just inside the camera's far plane, behind every ridge
const RAY_TIP = 0.09;    // angular radius of the ray tips, in radians (about 5°: a stylised sun, large but in the sky)

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

// Quad coordinates run -1..1; the ray tips reach 0.5 and the glow fills the rest.
// Ray shape as on the page's suns: disc 52, rays from 50 to 96 with a base half-width of 7.2 (scaled by 0.5 / 96).
const fragmentShader = /* glsl */ `
  uniform float uLit;      // how many of the 21 rays are lit (0–21, fractional)
  uniform float uBright;   // 0 at night, 1 at dawn
  varying vec2 vUv;
  const float PI = 3.14159265;
  void main() {
    float r = length(vUv);
    float a = atan(vUv.x, vUv.y);                       // 0 at the top, clockwise
    float sector = 2.0 * PI / 21.0;
    float k = floor(mod(a + sector * 0.5 + 2.0 * PI, 2.0 * PI) / sector);   // which ray
    float local = mod(a + sector * 0.5 + 2.0 * PI, sector) - sector * 0.5;  // angle from that ray's centre
    float rDisc = 52.0 / 96.0 * 0.5, rBase = 50.0 / 96.0 * 0.5, rTip = 0.5;
    float hw = 7.2 / 96.0 * 0.5 * (rTip - r) / (rTip - rBase);            // the ray's half-width at this radius
    float aa = fwidth(r) * 1.5;
    float ray = (1.0 - smoothstep(hw - aa, hw + aa, abs(local) * r)) * step(rBase * 0.9, r) * (1.0 - smoothstep(rTip - aa, rTip, r));
    float disc = 1.0 - smoothstep(rDisc - aa, rDisc + aa, r);
    float lit = clamp(uLit - k, 0.0, 1.0);                                  // this ray's share of the progress
    float body = max(disc, ray * mix(0.22, 1.0, lit));
    vec3 gold = vec3(0.996, 0.76, 0.22);
    float glow = exp(-r * 4.2) * 0.85 + exp(-r * 1.6) * 0.25;
    vec3 col = gold * body + vec3(1.0, 0.62, 0.3) * glow * (1.0 - body);
    float alpha = max(body, glow * 0.9) * mix(0.55, 1.0, uBright) * smoothstep(0.0, 0.3, uBright); // none at night, rising with the dawn
    gl_FragColor = vec4(col, alpha);
  }`;

export function addSun(scene) {
  const uniforms = { uLit: { value: 0 }, uBright: { value: 0 } };
  const size = 2 * DIST * Math.tan(RAY_TIP) * 2; // the quad spans twice the ray tips, for the glow
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
    new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, fog: false }));
  sun.renderOrder = 1; // after the terrain, so the ridges in front hide it
  scene.add(sun);
  return {
    radius: RAY_TIP, // angular radius of the ray tips, at scale 1
    setScale(s) { sun.scale.setScalar(s); }, // smaller on narrow screens, where the title fills the sky
    // camera: to keep the sun at infinity and facing it; dir: the sun direction; progress, dawn: 0–1
    update(camera, dir, progress, dawn) {
      sun.position.copy(camera.position).addScaledVector(dir, DIST);
      sun.quaternion.copy(camera.quaternion);
      uniforms.uLit.value = Math.min(21, progress * 21 / 0.95);
      uniforms.uBright.value = dawn;
    },
  };
}
