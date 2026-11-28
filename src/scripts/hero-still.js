/* The opening's last shot: a painting of Peshmerga reaching a Zagros summit at sunrise (an AI-generated illustration,
 * credited on screen and in the footer), given depth so it stays 3D. A depth map (white = near) pushes the painting
 * out into a relief: the ridge and climbers near, the hazy ranges behind, the sky far. A slow camera move through it
 * gives real parallax, and only the flag ripples in the wind, so it belongs to the painting. */
import * as THREE from 'three';
import paintingUrl from '../assets/hero/zagros-dawn-march.webp?url';
import depthUrl from '../assets/hero/zagros-dawn-march-depth.png?url';

const FOV = 32;
const RELIEF = 0.1;             // how far the nearest point stands out, in plane heights (the plane is 3 × 2): subtle, so nothing smears
const FOCUS = [0.72, 0.79];     // horizontal point of interest (the climbers), wide and narrow screens: phones centre on the leader
const FLAG = { u0: 0.69, u1: 0.86, v0: 0.70, v1: 0.89 }; // the flag's box in texture coordinates (pole on the right)

const vertexShader = /* glsl */ `
  uniform sampler2D uDepth;
  uniform float uRelief;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z += texture2D(uDepth, uv).r * uRelief;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv;
    // the flag: a ripple that grows from the pole (right) to the fly end (left), faded out at the box edges
    vec2 f = vec2((uv.x - ${FLAG.u0}) / ${(FLAG.u1 - FLAG.u0).toFixed(3)}, (uv.y - ${FLAG.v0}) / ${(FLAG.v1 - FLAG.v0).toFixed(3)});
    float inside = smoothstep(0.0, 0.12, f.x) * smoothstep(1.0, 0.9, f.x) * smoothstep(0.0, 0.15, f.y) * smoothstep(1.0, 0.85, f.y);
    float fly = clamp(1.0 - f.x, 0.0, 1.0);
    uv.y += sin(f.x * 13.0 + uTime * 5.5) * 0.0035 * fly * inside;
    uv.x += sin(f.y * 9.0 + uTime * 4.0) * 0.0015 * fly * inside;
    gl_FragColor = texture2D(uMap, uv);
    #include <colorspace_fragment>
  }`;

export function createStill() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  const load = (url, colorSpace) => { const t = new THREE.TextureLoader().load(url); t.colorSpace = colorSpace; t.anisotropy = 4; return t; };
  const uniforms = {
    uMap: { value: load(paintingUrl, THREE.SRGBColorSpace) },
    uDepth: { value: load(depthUrl, THREE.NoColorSpace) },
    uRelief: { value: RELIEF * 2 },
    uTime: { value: 0 },
  };
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(3, 2, 300, 200), new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader }));
  scene.add(plane);

  let distance = 4, aspect = 1;
  const at = new THREE.Vector3();
  return {
    scene,
    camera,
    resize(w, h) {
      aspect = w / h;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      // cover the screen with room to move: the plane fills the view with 20% to spare
      const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      const viewH = 2 * distance * tan, viewW = viewH * aspect;
      const s = Math.max(viewW / 3, viewH / 2) * 1.2;
      plane.scale.setScalar(s);
      const room = (3 * s - viewW) / 2 - 0.35; // narrow screens: slide the climbers to the middle, keeping room for the drift
      plane.position.x = -THREE.MathUtils.clamp((FOCUS[aspect < 0.8 ? 1 : 0] - 0.5) * 3 * s, -room, room);
      plane.position.y = -Math.max(0, (2 * s - viewH) / 2 - 0.12); // lower the picture so the flag clears the navigation bar
    },
    // q: 0–1 through the last shot; t: seconds, for the flag
    update(q, t) {
      uniforms.uTime.value = t;
      const e = 1 - (1 - q) ** 3; // eases to a stop
      camera.position.set(0.25 - 0.5 * e, 0.1 - 0.16 * e, distance * (1.15 - 0.15 * e)); // a slow drift and push-in
      camera.lookAt(at.set(0, 0, 0));
    },
  };
}
