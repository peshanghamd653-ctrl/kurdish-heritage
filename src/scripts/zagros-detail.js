/* The Kurdish flag on the highest peak of the 3D Zagros, and the shader code every surface in the scene shares.
 * The flag, its pole and the cairn at its foot are lit and hazed by the same code as the terrain (LIGHT_GLSL),
 * with the same uniforms, so they belong to the landscape instead of sitting on top of it.
 * (The oak woods and the rock are painted into the terrain surface itself, in hero3d.js.) */
import * as THREE from 'three';

// Shared by every surface in the scene: sky and ground light, the sun, and the haze that glows toward the sun.
export const LIGHT_GLSL = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSky;
  uniform vec3 uGround;
  uniform vec3 uFog;
  uniform vec3 uGlow;
  uniform float uFogDensity;
  // lit: 0 in a ridge's shadow, 1 in the sun; sky: how much of the sky the point sees (less in deep valleys)
  // The ambient light is the sky's: from above, cool from the open sky opposite the low sun and warm from the glow
  // around it, so slopes the sun does not reach still show their shape.
  vec3 lightShadowed(vec3 base, vec3 n, float lit, float sky) {
    vec3 away = normalize(vec3(-uSunDir.x, 0.4, -uSunDir.z)), toward = normalize(vec3(uSunDir.x, 0.4, uSunDir.z));
    vec3 ambient = (mix(uGround, uSky, 0.5 + 0.5 * n.y) + uSky * 0.9 * max(dot(n, away), 0.0) + uGlow * 0.3 * max(dot(n, toward), 0.0)) * sky;
    return base * (ambient + uSunColor * max(dot(n, uSunDir), 0.0) * lit);
  }
  vec3 light(vec3 base, vec3 n) { return lightShadowed(base, n, 1.0, 1.0); }
  // backlight: edges seen against the sun catch a warm rim, as ridges do at sunrise
  vec3 rim(vec3 n, vec3 world) {
    vec3 v = normalize(cameraPosition - world);
    float edge = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    return uSunColor * 0.35 * edge * pow(max(dot(-v, uSunDir), 0.0), 2.0);
  }
  vec3 haze(vec3 col, vec3 world) {
    vec3 toPoint = world - cameraPosition;
    float dist = length(toPoint);
    vec3 h = mix(uFog, uGlow, pow(max(dot(toPoint / dist, uSunDir), 0.0), 6.0));
    return mix(col, h, 1.0 - exp(-pow(uFogDensity * dist, 2.0)));
  }`;

const propVertex = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  void main() {
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = m * instanceMatrix;
    #endif
    vec4 world = m * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(m) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const propFragment = /* glsl */ `
  ${LIGHT_GLSL}
  uniform vec3 uColor;
  varying vec3 vWorld;
  varying vec3 vNormal;
  void main() {
    vec3 n = normalize(vNormal);
    gl_FragColor = vec4(haze(light(uColor, n) + rim(n, vWorld), vWorld), 1.0);
  }`;

// The flag: cloth hanging from the top of the pole (x = 0) and flying out along +x, rippling in the wind.
const flagVertex = /* glsl */ `
  uniform float uTime;
  uniform float uWidth;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float fly = p.x / uWidth;                     // 0 at the pole, 1 at the free end
    float a = p.x * 2.4 - uTime * 5.5, b = p.y * 2.2 + uTime * 3.1;
    p.z = (sin(a) * 0.17 + sin(b) * 0.05) * fly;
    p.y -= (1.0 - cos(a * 0.5)) * 0.05 * fly;     // the fly end sags and lifts a little
    float dzdx = cos(a) * 2.4 * 0.17 * fly + (sin(a) * 0.17 + sin(b) * 0.05) / uWidth;
    float dzdy = cos(b) * 2.2 * 0.05 * fly;
    vNormal = normalize(mat3(modelMatrix) * normalize(vec3(-dzdx, -dzdy, 1.0)));
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const flagFragment = /* glsl */ `
  ${LIGHT_GLSL}
  uniform sampler2D uMap;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vUv;
  void main() {
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 cloth = texture2D(uMap, vUv).rgb * 0.95;
    // sunlight glowing through the cloth when the sun is behind it, strongest looking toward the sun
    vec3 v = normalize(cameraPosition - vWorld);
    float through = max(dot(-n, uSunDir), 0.0) * (0.22 + 0.4 * pow(max(dot(-v, uSunDir), 0.0), 4.0));
    vec3 lit = light(cloth, n) + cloth * uSunColor * through;
    gl_FragColor = vec4(mix(lit, haze(lit, vWorld), 0.15), 1.0);
  }`;

// The Kurdish flag, 2:3: three equal stripes, red, white, green, and the golden sun with 21 rays in the centre
// (the same ray shape as the page's suns: base half-width 7.2 and tip 96, on a disc of 52).
function flagTexture() {
  const c = Object.assign(document.createElement('canvas'), { width: 600, height: 400 });
  const g = c.getContext('2d');
  [['#ED2024', 0], ['#FFFFFF', 400 / 3], ['#278E43', 800 / 3]].forEach(([col, y]) => { g.fillStyle = col; g.fillRect(0, y, 600, 400 / 3 + 1); });
  g.fillStyle = '#FEBD11';
  g.translate(300, 200);
  const k = 0.68; // sun size: rays reach 96 × 0.68 ≈ 65 px, about a third of the flag's height
  for (let i = 0; i < 21; i++) {
    g.save();
    g.rotate(i * 2 * Math.PI / 21);
    g.beginPath(); g.moveTo(-7.2 * k, -50 * k); g.lineTo(7.2 * k, -50 * k); g.lineTo(0, -96 * k); g.closePath(); g.fill();
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, 52 * k, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; // the terrain's colours are display values too
  t.anisotropy = 4;
  return t;
}

export function addDetail(scene, { uniforms, summit, faceFrom, reduce }) {
  const material = color => new THREE.ShaderMaterial({ uniforms: { ...uniforms, uColor: { value: new THREE.Color(...color) } }, vertexShader: propVertex, fragmentShader: propFragment });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();

  const rockGeo = new THREE.DodecahedronGeometry(1, 0); // already flat-shaded: no shared vertices

  // the flag on the highest peak, turned so it flies across the view from where the camera comes to rest
  const W = 3.0, H = W * 2 / 3, POLE = 4.8; // the flag's proportions are 2:3
  const flag = new THREE.Group();
  flag.position.set(summit.x, summit.y - 0.15, summit.z);
  const toCam = faceFrom.clone().sub(summit).setY(0).normalize();
  const across = new THREE.Vector3(-toCam.z, 0, toCam.x);     // perpendicular to the view: the flag shows its full face
  flag.rotation.y = Math.atan2(-across.z, across.x);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, POLE, 10).translate(0, POLE / 2, 0), material([0.72, 0.62, 0.46]));
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10).translate(0, POLE + 0.05, 0), material([0.95, 0.72, 0.25]));
  const flagUniforms = { ...uniforms, uMap: { value: flagTexture() }, uTime: { value: 0 }, uWidth: { value: W } };
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 40, 26).translate(W / 2, -H / 2, 0),
    new THREE.ShaderMaterial({ uniforms: flagUniforms, vertexShader: flagVertex, fragmentShader: flagFragment, side: THREE.DoubleSide }));
  cloth.position.set(0.03, POLE - 0.04, 0);
  // a cairn of stones around the foot of the pole
  const cairn = new THREE.InstancedMesh(rockGeo, material([0.6, 0.54, 0.5]), 9);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.28, r = 0.06 + (i % 3) * 0.025;
    cairn.setMatrixAt(i, m.compose(p.set(Math.cos(a) * 0.13, 0.08 + (i % 3) * 0.035, Math.sin(a) * 0.13), q.setFromEuler(new THREE.Euler(a, a * 2, a * 3)), s.set(r, r * 0.6, r)));
  }
  flag.add(pole, finial, cloth, cairn);
  scene.add(flag);

  return {
    // t: seconds, for the wind. Returns true while the flag needs new frames.
    update(t) {
      flagUniforms.uTime.value = reduce ? 0 : t;
      return !reduce;
    },
    // mirrored: the cloth flies to the other side of the pole (right-to-left pages mirror the last view)
    mirror(on) { cloth.scale.x = on ? -1 : 1; cloth.position.x = on ? -0.03 : 0.03; },
    // where the flag is, in the world: the pole's foot and top, and the cloth's corners (for keeping the sun clear)
    outline() {
      flag.updateMatrixWorld(true);
      return [[0, 0], [0, POLE + 0.13]].map(([x, y]) => flag.localToWorld(new THREE.Vector3(x, y, 0)))
        .concat([[0, 0], [W, 0], [W, -H], [0, -H]].map(([x, y]) => cloth.localToWorld(new THREE.Vector3(x, y, 0))));
    },
  };
}
