/* 3D Zagros hero: a 17-second film at sunrise over the real land and cities of Kurdistan, to the flag on Halgurd
 * (zagros-terrain.js), lit by the same sunrise the page's sky shows, with the 21-ray sun (zagros-sun.js) and the
 * Kurdish flag on the highest peak (zagros-detail.js), all lit by the same shader code. It plays by itself once, after
 * the page's intro; nothing needs scrolling. Loaded only where WebGL 2 works; the drawn SVG mountains stay as the
 * fallback everywhere else, and with reduced motion the film is its last frame, still. */
import * as THREE from 'three';
import { addDetail } from './zagros-detail.js';
import { addSun } from './zagros-sun.js';
import { addTerrain } from './zagros-terrain.js';
import { addPlaces, placeAt, placeName } from './zagros-places.js';
import { pageLang, ui } from '../i18n/ui.js';

// The film: from Derik (Rojava) at night to Jizir (Bakur), Akre, Hawler, Slemani and Halabja (Bashur) and Mahabad (Rojhalat)
// as the sun rises, then over the Qendîl range to rest about 30 km from the highest peak, where the flag flies. Each
// camera spot was chosen on the real elevation (a planner in the session's notes, not kept): beside the route, a few
// units above the ground, seeing its city over the land between. t: the second the camera reaches it (it rests
// there HOLD seconds, then moves on). The other
// towns glow as lights on the way. END.look puts the summit at 65% across, a little below the middle.
const KEYS = [ // the camera's position, the place it looks at (its OpenStreetMap English name, or name), its part, when
  { pos: [-97.24, 4.33, -53.79], at: 'Al-Malikiya', part: 'Rojava', t: 0 },
  { pos: [-104.27, 4.42, -62.65], at: 'Cizre', part: 'Bakur', t: 2.25 },
  { pos: [-19.5, 4.54, -23.04], at: 'Akre', part: 'Bashur', t: 4.4 }, // from the south-west, its mountain behind it
  { pos: [-18.66, 3.84, -6.24], at: 'Erbil', part: 'Bashur', t: 6.15 },
  { pos: [52.67, 5.19, 44.29], at: 'Sulaymaniyah', part: 'Bashur', t: 8.6 },
  { pos: [86.12, 4.84, 70.67], at: 'Halabja', part: 'Bashur', t: 10.75 },
  { pos: [83.56, 6.96, -37.92], at: 'Mahabad', part: 'Rojhalat', t: 13 },
];
const END = { pos: new THREE.Vector3(44.25, 12.5, -17.6), look: new THREE.Vector3(34.41, 10.31, -32.22), t: 15.6 };
const LENGTH = 16.6; // seconds: the last one rests on the flag
const HOLD = 0.55; // seconds the camera rests at each place, its name on screen
// Light and haze at night and at dawn, matched to the CSS sky behind the canvas.
// Golden hour: warm sunlight against cool violet shade.
const NIGHT = { sky: [0.09, 0.11, 0.24], ground: [0.03, 0.03, 0.06], sun: [0, 0, 0], fog: [0.09, 0.12, 0.27], glow: [0, 0, 0] };
const SUN_HEADING = new THREE.Vector3(); // set in resize(): beside the flag in the last view, clear of it
let sunTop = 0.1; // the sun's final height in radians (set in resize(), with SUN_HEADING)
const DAWN = { sky: [0.27, 0.21, 0.38], ground: [0.09, 0.06, 0.09], // sky light fills the shadows, as at real dawn
                sun: [2.1, 1.2, 0.55], fog: [0.50, 0.19, 0.28], glow: [1.0, 0.62, 0.38] };

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mixRGB = (color, a, b, t) => color.setRGB(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);

export async function startHero(stage, { reduce }) {
  const hero = stage.closest('.hero');
  const uniforms = {
    uSunDir: { value: new THREE.Vector3() }, uSunColor: { value: new THREE.Color() },
    uSky: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
    uFogDensity: { value: 0.026 }, uContour: { value: 0 },
  };
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  // full detail with a big screen and a mouse; phones get a quarter of the vertices and passes
  const fine = matchMedia('(pointer: fine)').matches;
  const terrain = await addTerrain(scene, renderer, uniforms, { fine }).catch(err => { renderer.dispose(); throw err; });
  const sun = addSun(scene);
  const detail = addDetail(scene, { uniforms, summit: terrain.summit, faceFrom: END.pos, reduce });
  // The route: the keys smoothed into one curve, each leg flown in its own time (u: 0 at the first key, 1 at END, a key
  // every 1/LAST), kept at least 1.8 above the land around it (lifted early, so the camera rises before a ridge rather
  // than at it). The view turns on the same curve.
  const points = [...KEYS.map(k => new THREE.Vector3(...k.pos)), END.pos];
  const route = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const aims = [...KEYS.map(k => { const [x, z] = placeAt(k.at); return new THREE.Vector3(x, terrain.heightAt(x, z) + 0.3, z); }), END.look];
  // aimed a little above each place, so it sits below the middle with the land around it; tilted down at most 17°,
  // so the horizon stays in the frame (a near place then sits lower still)
  const views = points.map((p, i) => {
    const d = aims[i].clone().sub(p), tilt = Math.atan2(d.y, Math.hypot(d.x, d.z));
    return new THREE.Vector3(Math.atan2(d.x, -d.z), i < KEYS.length ? Math.min(0.06, Math.max(-0.3, tilt + 0.1)) : tilt, 0);
  });
  views.forEach((v, i) => { if (i) v.x = views[i - 1].x + ((v.x - views[i - 1].x + 3 * Math.PI) % (2 * Math.PI) - Math.PI); }); // turn the short way
  const turning = new THREE.CatmullRomCurve3(views); // x: heading (0 = north, clockwise), y: tilt
  const STEPS = 1600, rise = new Float32Array(STEPS + 1), q = new THREE.Vector3();
  for (let i = 0; i <= STEPS; i++) {
    route.getPoint(i / STEPS, q);
    let ground = terrain.heightAt(q.x, q.z);
    for (let a = 0; a < 8; a++) ground = Math.max(ground, terrain.heightAt(q.x + Math.cos(a * Math.PI / 4) * 0.8, q.z + Math.sin(a * Math.PI / 4) * 0.8));
    rise[i] = Math.max(0, ground + 1.8 - q.y);
  }
  const lift = rise.map((_, i) => { let m = 0; for (let j = Math.max(0, i - 24); j <= Math.min(STEPS, i + 24); j++) m = Math.max(m, rise[j] * (1 - Math.abs(i - j) / 25)); return m; });
  await new Promise(r => setTimeout(r)); // let the page breathe between the heavy steps (no long freeze while it loads)
  const places = await addPlaces(scene, { uniforms, terrain, flight: { path: route.getSpacedPoints(400), end: END.pos, look: END.look }, reduce, fine });
  // Where the film is at second t: resting at a place (from its arrival, HOLD seconds), or on the leg to the next one
  // (eased to a stop at both ends), swooping up to 6 units higher on the long legs
  const LAST = points.length - 1, TIMES = [...KEYS.map(k => k.t), END.t];
  const legAt = t => {
    for (let k = 0; k < LAST; k++) {
      const leave = TIMES[k] + HOLD;
      if (t < leave) return { u: k / LAST, swoop: 0 };
      if (t < TIMES[k + 1]) {
        const x = (t - leave) / (TIMES[k + 1] - leave), e = x * x * (3 - 2 * x);
        return { u: (k + e) / LAST, swoop: Math.sin(Math.PI * e) * Math.min(6, points[k].distanceTo(points[k + 1]) * 0.06) };
      }
    }
    return { u: 1, swoop: 0 };
  };
  // each place's name, large, while the camera is there (site.css .film-cap)
  const captions = KEYS.map(({ at, part }) => {
    // the name in the page's language, large, with the Sorani below it on the English and Arabic pages
    const names = placeName(at), lang = pageLang(), el = Object.assign(document.createElement('div'), { className: 'film-cap' });
    el.setAttribute('aria-hidden', 'true');
    el.append(Object.assign(document.createElement('b'), { textContent: lang === 'ckb' ? names.ckb || names.latin : lang === 'ar' ? names.ar : names.latin }));
    if (names.ckb && lang !== 'ckb') el.append(Object.assign(document.createElement('span'), { textContent: names.ckb, lang: 'ckb', dir: 'rtl' }));
    el.append(Object.assign(document.createElement('small'), { textContent: ui().parts[part] }));
    stage.append(el);
    return el;
  });
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
  let aside = 0, endTurn = 0, endTilt = 0; // set in resize(): how far the view turns so the place stands clear of the title, and the last view
  const canvas = renderer.domElement;
  canvas.className = 'terrain';
  canvas.setAttribute('aria-hidden', 'true');
  stage.querySelector('.sun-wrap').after(canvas); // behind the text, in front of the CSS sky and sun

  const look = new THREE.Vector3(), view = new THREE.Vector3();
  const update = (t, px, py) => {
    const p = t / LENGTH, { u, swoop } = legAt(t), dawn = smooth(0, 0.55, p);
    const s = u * STEPS, i = Math.min(STEPS - 1, Math.floor(s));
    route.getPoint(u, camera.position).add(look.set(px * 0.6, swoop + lift[i] + (lift[i + 1] - lift[i]) * (s - i) - py * 0.3, 0));
    turning.getPoint(u, view);
    captions.forEach((el, k) => el.classList.toggle('on', t >= KEYS[k].t - 0.45 && t < Math.min(KEYS[k].t + HOLD + 0.4, TIMES[k + 1] - 0.5)));
    const settle = smooth(TIMES[LAST - 1] + HOLD, END.t, t); // the final view is framed by END.look (mirrored: endTurn)
    const heading = view.x - aside * (1 - settle) + endTurn * settle, tilt = view.y + endTilt * settle;
    camera.lookAt(look.set(Math.sin(heading) * Math.cos(tilt), Math.sin(tilt), -Math.cos(heading) * Math.cos(tilt)).add(camera.position));
    const elevation = THREE.MathUtils.lerp(-0.07, sunTop, dawn); // radians: below the ridges at night, low at dawn
    uniforms.uSunDir.value.set(SUN_HEADING.x * Math.cos(elevation), Math.sin(elevation), SUN_HEADING.z * Math.cos(elevation));
    sun.update(camera, uniforms.uSunDir.value, p, dawn);
    mixRGB(uniforms.uSunColor.value, NIGHT.sun, DAWN.sun, smooth(0.1, 0.6, p));
    mixRGB(uniforms.uSky.value, NIGHT.sky, DAWN.sky, dawn);
    mixRGB(uniforms.uGround.value, NIGHT.ground, DAWN.ground, dawn);
    mixRGB(uniforms.uFog.value, NIGHT.fog, DAWN.fog, dawn);
    mixRGB(uniforms.uGlow.value, NIGHT.glow, DAWN.glow, dawn);
    uniforms.uContour.value = 0.14 * dawn;
    stage.style.setProperty('--night', 1 - dawn); // the CSS night sky fades with the land's (site.css)
  };

  // The film plays once, after the page's intro (site.css: about 2.6 s); "Skip" cuts to its last moments, "Watch
  // again" plays it from the start. With reduced motion: its last frame, still.
  let start = reduce ? -Infinity : Math.max(performance.now(), 2700), raf = 0, slow = 0, visible = true, px = 0, py = 0, tx = 0, ty = 0;
  const filmTime = () => Math.min(LENGTH, Math.max(0, (performance.now() - start) / 1000));
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'film-btn' });
  const mark = t => { // the hero's state for site.css: .film while it plays, .filmed once it rests on the flag
    const done = t >= LENGTH - 0.6;
    hero.classList.toggle('film', !done);
    hero.classList.toggle('filmed', done);
    button.textContent = done ? ui().again : ui().skip;
  };
  button.addEventListener('click', () => {
    start = filmTime() >= LENGTH - 0.6 ? performance.now() : performance.now() - (END.t - 0.9) * 1000;
    request();
  });
  if (!reduce) stage.append(button);
  let frozen = 0; // the wind's clock, held while motion is paused
  const draw = () => {
    raf = 0;
    if (document.querySelector('dialog[open]')) return; // hidden behind a life map: rest until it closes ('motion')
    const paused = document.documentElement.classList.contains('paused'); // "Pause motion" (site.js): the film's last frame, still
    if (paused) start = -Infinity;
    px += (tx - px) * 0.08;
    py += (ty - py) * 0.08;
    const t = filmTime(), p = t / LENGTH;
    update(t, px, py);
    mark(t);
    const now = paused ? frozen : (frozen = performance.now() / 1000);
    const waving = detail.update(now) && !paused;
    // town lights and Newroz fires burn at night and fade at sunrise; hearth smoke rises at dawn; names show mid-flight
    places.update(now, { night: 1 - smooth(0.15, 0.55, p), fire: 1 - smooth(0.25, 0.6, p), smoke: smooth(0.35, 0.75, p), names: 0, quote: smooth(0.9, 0.94, p) }); // the film's captions name the places
    terrain.shade(); // the ridge shadows follow the sun
    renderer.render(scene, camera);
    if (t < LENGTH || Math.abs(tx - px) + Math.abs(ty - py) > 0.002) request(); // the film, or the view following the pointer
    else if (waving) { clearTimeout(slow); slow = setTimeout(request, 25); } // then the flag alone: about 30 frames a second, not every one
  };
  const request = () => { if (!raf && visible) raf = requestAnimationFrame(draw); };
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!renderer.getSize(new THREE.Vector2()).equals(new THREE.Vector2(w, h))) renderer.setSize(w, h, false); // same size: keep the frame on screen
    camera.aspect = w / h;
    const narrow = w / h < 0.8;
    camera.fov = narrow ? 58 : 42; // phones: a wider lens keeps the ranges in frame
    camera.updateProjectionMatrix();
    const halfWidth = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    // The last view, worked out on screen: right to left (the title on the right), it is the mirror of the left-to-right
    // one, the flag's cloth flying toward the middle; it tilts up until the flag stands below the title wherever the two
    // would meet; and the sun goes on the open side of the pole, one sun clear of the flag at the height of the cloth,
    // the view turning further if the sun would leave the screen. Never behind the flag, never on the title.
    const rtl = document.documentElement.dir === 'rtl', side = rtl ? -1 : 1;
    detail.mirror(rtl);
    const scale = narrow ? 0.72 : 1, tanR = Math.tan(sun.radius * scale), tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const rx = tanR / Math.tan(halfWidth), ry = tanR / tanV; // the sun's size on screen, -1..1
    const stageBox = stage.getBoundingClientRect(), titleBox = [...stage.querySelectorAll('h1 .w > span, .h1-ku')].map(el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); });
    const title = { x0: Math.min(...titleBox.map(r => r.left - stageBox.left)) / w * 2 - 1, x1: Math.max(...titleBox.map(r => r.right - stageBox.left)) / w * 2 - 1, y0: 1 - Math.max(...titleBox.map(r => r.bottom - stageBox.top)) / h * 2 };
    const last = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 0.1, 300), lastView = turning.getPoint(1, new THREE.Vector3());
    endTurn = 0;
    endTilt = 0;
    const flagOnScreen = () => {
      route.getPoint(1, last.position).y += lift[STEPS];
      const head = lastView.x + endTurn, tilt = lastView.y + endTilt;
      last.lookAt(look.set(Math.sin(head) * Math.cos(tilt), Math.sin(tilt), -Math.cos(head) * Math.cos(tilt)).add(last.position));
      last.updateMatrixWorld();
      const [foot, top, ...cloth] = detail.outline().map(q => q.project(last)), all = [foot, top, ...cloth];
      return { pole: top.x, x0: Math.min(...all.map(q => q.x)), x1: Math.max(...all.map(q => q.x)), top: Math.max(...all.map(q => q.y)), mid: (cloth[0].y + cloth[2].y) / 2 };
    };
    let f, at;
    const place = () => { f = flagOnScreen(); at = { x: (side > 0 ? f.x1 : f.x0) + side * rx * 1.25, y: f.mid + ry * 0.35 }; };
    place();
    if (rtl) { endTurn = 2 * Math.atan(f.pole * Math.tan(halfWidth)); place(); } // the pole where its mirror image stands
    for (let k = 0; k < 6; k++) {
      const x0 = Math.min(f.x0, at.x - rx), x1 = Math.max(f.x1, at.x + rx), top = Math.max(f.top, at.y + ry);
      if (side * at.x + rx > 0.94) endTurn += side * Math.atan((side * at.x + rx - 0.9) * Math.tan(halfWidth)); // the sun off the edge: turn it back in
      else if (x1 > title.x0 && x0 < title.x1 && top > title.y0 - 0.04) { // flag or sun on the title:
        const room = side > 0 ? 0.9 - title.x1 : title.x0 + 0.9; // the screen beside the title
        if (!narrow && x1 - x0 < room) endTurn -= side * Math.atan((side > 0 ? title.x1 + 0.04 - x0 : x1 - title.x0 + 0.04) * Math.tan(halfWidth)); // turn, so they stand beside it
        else if (narrow && endTilt < 0.3) endTilt = Math.min(endTilt + Math.atan((top - title.y0 + 0.06) * tanV), 0.3); // or, on phones, tilt up until they stand below it
        else break; // never so far that the land leaves the screen
      }
      else break;
      place();
    }
    const dir = new THREE.Vector3(at.x, at.y, 0.5).unproject(last).sub(last.position).normalize();
    SUN_HEADING.set(dir.x, 0, dir.z).normalize();
    sunTop = Math.asin(dir.y);
    sun.setScale(scale);
    aside = narrow ? 0 : side * Math.atan(0.35 * Math.tan(halfWidth)); // the place a third of the way from the middle, away from the title
    // the boxes of the title and the proverb's text (the letters, not their full-width lines), in -1..1, for the
    // place names to keep clear of
    const s = stage.getBoundingClientRect(), box = (...sels) => {
      const rs = sels.flatMap(sel => [...stage.querySelectorAll(sel)]).map(el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); });
      const x0 = Math.min(...rs.map(r => r.left)), x1 = Math.max(...rs.map(r => r.right)), y0 = Math.min(...rs.map(r => r.top)), y1 = Math.max(...rs.map(r => r.bottom));
      return new THREE.Vector4((x0 - s.left) / w * 2 - 1, 1 - (y1 - s.top) / h * 2, (x1 - s.left) / w * 2 - 1, 1 - (y0 - s.top) / h * 2);
    };
    const buffer = renderer.getDrawingBufferSize(new THREE.Vector2());
    places.resize({ width: buffer.x, height: buffer.y, fov: camera.fov, narrow, title: box('h1 .w > span', '.h1-ku', '.lede'), quote: box('.proverb'), route: box('.film-btn') });
    request();
  };

  new ResizeObserver(resize).observe(stage);
  document.fonts.ready.then(resize); // the title measured again once its fonts are in,
  stage.addEventListener('animationend', resize); // and once its words have risen into place
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; request(); }).observe(stage);
  document.addEventListener('motion', request); // paused or played again (site.js), or a life map closed (life-map.js)
  if (!reduce && fine) {
    stage.addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; request(); });
  }

  await renderer.compileAsync(scene, camera).catch(() => {}); // compile the shaders off the main thread where the GPU allows
  resize();
  hero.classList.add('has-3d');
}
