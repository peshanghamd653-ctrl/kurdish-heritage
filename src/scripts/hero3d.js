/* 3D Zagros hero: a camera flight at sunrise over the real land and cities of southern Kurdistan, to Helgurd
 * (zagros-terrain.js), lit by the same sunrise the page's sky shows while you scroll, with the 21-ray sun
 * (zagros-sun.js) and the Kurdish flag on the highest peak (zagros-detail.js), all lit by the same shader code.
 * Loaded only where WebGL 2 works; the drawn SVG mountains stay as the fallback everywhere else. */
import * as THREE from 'three';
import { addDetail } from './zagros-detail.js';
import { addSun } from './zagros-sun.js';
import { addTerrain } from './zagros-terrain.js';
import { addPlaces, placeAt, placeName } from './zagros-places.js';

// Camera flight over cities in all four parts of Kurdistan: Derik (Rojava) and Jizir (Bakur) in the north-west at
// night, then Zakho, Duhok, Bardarash, Akre, Soran, Hawler, Karkuk, Koya, Dukan, Slemani and Halabja (Bashur), Mariwan, Bana and Mahabad
// (Rojhalat), Qaladze and Ranya as the sun rises, then over the Qendîl range to rest about 30 km from the
// highest peak, where the flag flies. Each key was chosen on the real elevation (a planner in the session's notes, not
// kept): beside the route and a little ahead, at the city's radius plus 4–8 units, high enough for an overview (at
// least 3 above the ground around it) and to see the city over the land between, on the same side of the route as the
// last key where it can, so the view does not swing from side to side. END.look puts the summit at 65% across, a little below the middle.
const KEYS = [ // the camera's position, the place it looks at (its OpenStreetMap English name, or name) and its part
  { pos: [-97.24, 4.33, -53.79], at: 'Al-Malikiya', part: 'Rojava' },
  { pos: [-104.27, 4.42, -62.65], at: 'Cizre', part: 'Bakur' },
  { pos: [-82.49, 5.61, -54.05], at: 'Zakho', part: 'Bashur' },
  { pos: [-68.49, 4.14, -36.31], at: 'Duhok', part: 'Bashur' },
  { pos: [-33.95, 3.85, -11.99], at: 'Bardarash', part: 'Bashur' },
  { pos: [-17.79, 4.67, -24.5], at: 'Akre', part: 'Bashur' },
  { pos: [11.09, 7.49, -29.34], at: 'Soran', part: 'Bashur' },
  { pos: [-18.66, 3.84, -6.24], at: 'Erbil', part: 'Bashur' },
  { pos: [2.48, 3.66, 55.0], at: 'Kirkuk', part: 'Bashur' },
  { pos: [23.88, 4.65, 16.42], at: 'Koy Sanjaq', part: 'Bashur' },
  { pos: [33.09, 4.68, 20.66], at: 'Dukan', part: 'Bashur' },
  { pos: [52.67, 5.19, 44.29], at: 'Sulaymaniyah', part: 'Bashur' },
  { pos: [86.12, 4.84, 70.67], at: 'Halabja', part: 'Bashur' },
  { pos: [106.56, 6.93, 47.88], at: 'Marivan', part: 'Rojhalat' },
  { pos: [94.86, 7.48, 38.75], at: 'Penjwen', part: 'Bashur' },
  { pos: [92.04, 7.94, 17.88], at: 'Baneh', part: 'Rojhalat' },
  { pos: [83.56, 6.96, -37.92], at: 'Mahabad', part: 'Rojhalat' },
  { pos: [47.21, 5.22, -3.59], at: 'Qaladiza', part: 'Bashur' },
  { pos: [41.89, 4.8, 1.85], at: 'Ranya', part: 'Bashur' },
];
const END = { pos: new THREE.Vector3(44.25, 12.5, -17.6), look: new THREE.Vector3(34.41, 10.31, -32.22), at: 'Hallgurd mountain', part: 'Bashur' };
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

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mixRGB = (color, a, b, t) => color.setRGB(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);

// glide(y, seconds): scrolls the page to y in one eased move, smoothly where motion is allowed (site.js)
export async function startHero(stage, { reduce, glide }) {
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
  // The route: the keys smoothed into one curve, flown at an even speed, kept at least 1.8 above the land around it
  // (lifted early, so the camera rises before a ridge rather than at it). The view turns on the same curve.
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
  const STEPS = Math.ceil(route.getLength() / 0.25), rise = new Float32Array(STEPS + 1), q = new THREE.Vector3();
  for (let i = 0; i <= STEPS; i++) {
    route.getPointAt(i / STEPS, q);
    let ground = terrain.heightAt(q.x, q.z);
    for (let a = 0; a < 8; a++) ground = Math.max(ground, terrain.heightAt(q.x + Math.cos(a * Math.PI / 4) * 0.8, q.z + Math.sin(a * Math.PI / 4) * 0.8));
    rise[i] = Math.max(0, ground + 1.8 - q.y);
  }
  const lift = rise.map((_, i) => { let m = 0; for (let j = Math.max(0, i - 40); j <= Math.min(STEPS, i + 40); j++) m = Math.max(m, rise[j] * (1 - Math.abs(i - j) / 41)); return m; });
  await new Promise(r => setTimeout(r)); // let the page breathe between the heavy steps (no long freeze while it loads)
  const places = await addPlaces(scene, { uniforms, terrain, flight: { path: route.getSpacedPoints(400), end: END.pos, look: END.look }, reduce, fine });
  // The route, written on the page beside the flight: every stop in order, the one the camera is at marked. Shown
  // only with the 3D view (site.css), as the flight is.
  const lengths = route.getLengths(4000), stopAt = points.map((_, i) => lengths[Math.round(i / (points.length - 1) * 4000)] / lengths[4000]);
  // Every stop gets the same share of the scroll, however far apart the places are; between two stops the camera
  // moves at an even pace (the eased glides below give each move its start and stop).
  const LAST = points.length - 1;
  const flyAt = p => {
    const u = p * LAST, i = Math.min(LAST - 1, Math.floor(u));
    return stopAt[i] + (stopAt[i + 1] - stopAt[i]) * (u - i);
  };
  const scrollFor = i => { const r = hero.getBoundingClientRect(); return scrollY + r.top + i / LAST * (r.height - innerHeight); }; // stop i's scroll
  const list = Object.assign(document.createElement('ol'), { className: 'route' });
  list.setAttribute('aria-label', 'The flight, city by city');
  list.append(...[...KEYS, END].map(({ at, part }, i) => {
    // each stop is a button that flies there
    const li = document.createElement('li'), b = Object.assign(document.createElement('button'), { type: 'button', textContent: placeName(at).latin });
    b.append(Object.assign(document.createElement('small'), { textContent: part }));
    b.addEventListener('click', () => {
      if (!story) return; // no flight without the scroll story: a still dawn
      stopPlaying();
      flyTo(i);
    });
    li.append(b);
    return li;
  }));
  stage.append(list);
  const stops = [...list.children];
  let marked = -1;
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
  let aside = 0; // set in resize(): how far the view turns left, so the place it looks at stands right of the title
  const canvas = renderer.domElement;
  canvas.className = 'terrain';
  canvas.setAttribute('aria-hidden', 'true');
  stage.querySelector('.sun-wrap').after(canvas); // behind the text, in front of the CSS sky and sun

  const look = new THREE.Vector3(), view = new THREE.Vector3();
  const update = (p, px, py) => {
    const fly = flyAt(p), dawn = smooth(0, 0.55, p); // same 0–55% as the CSS night-to-dawn fade
    const s = fly * STEPS, i = Math.min(STEPS - 1, Math.floor(s));
    route.getPointAt(fly, camera.position).add(look.set(px * 0.6, lift[i] + (lift[i + 1] - lift[i]) * (s - i) - py * 0.3, 0));
    turning.getPoint(route.getUtoTmapping(fly), view);
    const stop = Math.round(p * LAST);
    if (stop !== marked) {
      stops[marked]?.removeAttribute('aria-current');
      stops[stop].setAttribute('aria-current', 'location');
      marked = stop;
    }
    list.style.opacity = 1 - smooth(0.9, 0.96, p); // gone with the names, before the flag
    const heading = view.x - aside * (1 - smooth(0.85, 1, p)); // the final view is framed by END.look alone
    camera.lookAt(look.set(Math.sin(heading) * Math.cos(view.y), Math.sin(view.y), -Math.cos(heading) * Math.cos(view.y)).add(camera.position));
    const elevation = THREE.MathUtils.lerp(-0.07, sunTop, dawn); // radians: below the ridges at night, low at dawn
    uniforms.uSunDir.value.set(SUN_HEADING.x * Math.cos(elevation), Math.sin(elevation), SUN_HEADING.z * Math.cos(elevation));
    sun.update(camera, uniforms.uSunDir.value, p, dawn);
    mixRGB(uniforms.uSunColor.value, NIGHT.sun, DAWN.sun, smooth(0.1, 0.6, p));
    mixRGB(uniforms.uSky.value, NIGHT.sky, DAWN.sky, dawn);
    mixRGB(uniforms.uGround.value, NIGHT.ground, DAWN.ground, dawn);
    mixRGB(uniforms.uFog.value, NIGHT.fog, DAWN.fog, dawn);
    mixRGB(uniforms.uGlow.value, NIGHT.glow, DAWN.glow, dawn);
    uniforms.uContour.value = 0.14 * dawn;
  };

  // Render when something changed (scroll, pointer, resize), and every frame while the flag is flying on screen.
  // The scroll story runs only where site.css gives the hero its view timeline (motion allowed, scroll-driven
  // animations supported). Everywhere else: a still dawn, like the CSS sky there.
  const story = getComputedStyle(hero).viewTimelineName === '--hero';
  let progress = story ? 0 : 1, raf = 0, visible = true, px = 0, py = 0, tx = 0, ty = 0;

  // One gesture, one city. While the hero is on screen, a wheel flick, a swipe, an arrow key, Page Up/Down or the space
  // bar moves exactly one stop: the page glides there (the scroll drives the flight, so the camera, the sky and the
  // text move together) in one eased move of 1.4–2.8 s by the distance, and input during the move is ignored, so no
  // city can be scrolled past. At the last stop (or the first) the next gesture scrolls the page on as usual.
  let moving = false, playing = false, playTimer = 0, lastWheel = 0, touchY = null;
  const flyTo = (i, then) => {
    i = Math.max(0, Math.min(LAST, i));
    const seconds = Math.min(2.8, 1.4 + Math.abs(stopAt[i] - flyAt(progress)) * lengths[4000] / 40);
    moving = true;
    glide(scrollFor(i), seconds);
    setTimeout(() => { moving = false; then?.(); }, seconds * 1000 + 60);
  };
  const pinned = () => { const r = hero.getBoundingClientRect(); return story && r.top <= 1 && r.bottom >= innerHeight - 1; };
  const between = () => Math.abs(progress * LAST - Math.round(progress * LAST)) > 0.02;
  const releases = dir => !between() && (dir > 0 ? Math.round(progress * LAST) >= LAST : Math.round(progress * LAST) <= 0);
  const gesture = dir => {
    stopPlaying();
    if (moving) return;
    const u = progress * LAST;
    flyTo(between() ? (dir > 0 ? Math.ceil(u) : Math.floor(u)) : Math.round(u) + dir);
  };
  // captured before Lenis (site.js) sees the wheel; a new gesture starts after 180 ms without wheel events, so a
  // trackpad's long momentum or a quick spin of the wheel is one gesture
  addEventListener('wheel', e => {
    const fresh = e.timeStamp - lastWheel > 180;
    lastWheel = e.timeStamp;
    const dir = Math.sign(e.deltaY);
    if (!dir || !pinned() || releases(dir)) return;
    e.preventDefault();
    e.stopPropagation();
    if (fresh) gesture(dir);
  }, { passive: false, capture: true });
  addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => {
    if (touchY === null || !pinned()) return;
    const dy = touchY - e.touches[0].clientY, dir = Math.sign(dy);
    if (!dir || releases(dir)) return;
    e.preventDefault();
    if (Math.abs(dy) > 30) { touchY = null; gesture(dir); }
  }, { passive: false });
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea, select, [contenteditable]') || (e.key === ' ' && e.target.closest?.('button, a'))) return;
    const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!dir || !pinned() || releases(dir)) return;
    e.preventDefault();
    gesture(dir);
  });

  // Play the flight: the same moves, one after another with a breath at each place, to the flag. Any gesture or a
  // click on a stop ends it.
  const play = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Play the flight' });
  play.setAttribute('aria-pressed', 'false');
  const stopPlaying = () => {
    if (!playing) return;
    playing = false;
    clearTimeout(playTimer);
    play.setAttribute('aria-pressed', 'false');
    play.textContent = 'Play the flight';
  };
  const advance = () => {
    if (!playing) return;
    if (Math.round(progress * LAST) >= LAST) return stopPlaying();
    flyTo(Math.round(progress * LAST) + 1, () => { playTimer = setTimeout(advance, 1200); });
  };
  play.addEventListener('click', () => {
    if (playing) return stopPlaying();
    playing = true;
    play.setAttribute('aria-pressed', 'true');
    play.textContent = 'Stop the flight';
    if (!pinned()) scrollTo({ top: scrollFor(0) }); // from above the hero: start at the first stop
    advance();
  });
  if (story) { const li = Object.assign(document.createElement('li'), { className: 'play' }); li.append(play); list.prepend(li); }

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
    const now = performance.now() / 1000, p = progress;
    const waving = detail.update(now);
    // town lights and Newroz fires burn at night and fade at sunrise; hearth smoke rises at dawn; names show mid-flight
    places.update(now, { night: 1 - smooth(0.15, 0.55, p), fire: 1 - smooth(0.25, 0.6, p), smoke: smooth(0.35, 0.75, p), names: smooth(0.015, 0.06, p) * (1 - smooth(0.9, 0.96, p)), quote: smooth(0.9, 0.94, p) });
    terrain.shade(); // the ridge shadows follow the sun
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
    aside = narrow ? 0 : Math.atan(0.35 * Math.tan(halfWidth)); // the place a third of the way right of the middle
    // the boxes of the title and the proverb's text (the letters, not their full-width lines), in -1..1, for the
    // place names to keep clear of
    const s = stage.getBoundingClientRect(), box = (...sels) => {
      const rs = sels.flatMap(sel => [...stage.querySelectorAll(sel)]).map(el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); });
      const x0 = Math.min(...rs.map(r => r.left)), x1 = Math.max(...rs.map(r => r.right)), y0 = Math.min(...rs.map(r => r.top)), y1 = Math.max(...rs.map(r => r.bottom));
      return new THREE.Vector4((x0 - s.left) / w * 2 - 1, 1 - (y1 - s.top) / h * 2, (x1 - s.left) / w * 2 - 1, 1 - (y0 - s.top) / h * 2);
    };
    const buffer = renderer.getDrawingBufferSize(new THREE.Vector2());
    places.resize({ width: buffer.x, height: buffer.y, fov: camera.fov, narrow, title: box('h1 .w > span', '.h1-ku', '.lede'), quote: box('.proverb'), route: box('.route') });
    request();
  };

  // Scrolling into the hero from outside carries momentum the hero never saw: catch it at the first stop on that side
  let wasPinned = pinned();
  addEventListener('scroll', () => {
    measure();
    request();
    const now = pinned();
    if (now && !wasPinned && !moving) flyTo(progress > 0.5 ? LAST : 0); // also stops the momentum where it is
    wasPinned = now;
  }, { passive: true });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; request(); }).observe(stage);
  if (!reduce && fine) {
    stage.addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; request(); });
  }

  await renderer.compileAsync(scene, camera).catch(() => {}); // compile the shaders off the main thread where the GPU allows
  measure();
  resize();
  hero.classList.add('has-3d');
}
